import { createHmac, timingSafeEqual } from "node:crypto";
import process from "node:process";
import express from "express";
import { attendanceRate, getStudentClasses, getTeacherClass, nextId, publicAccount, store } from "./store.js";

const app = express();
const ATTENDANCE_STATUSES = new Set(["Present", "Absent", "Late", "Excused"]);
const STUDENT_STATUSES = new Set(["active", "inactive", "probation"]);
const SESSION_SECRET = process.env.SESSION_SECRET || "campus-portal-demo-session-secret";
const TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

app.use(express.json({ limit: "2mb" }));

function fail(res, status, message) {
  return res.status(status).json({ error: message });
}

function signToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      exp: Date.now() + TOKEN_TTL_MS,
    }),
    "utf8"
  ).toString("base64url");
  const signature = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyToken(token) {
  if (!token || store.revokedTokens.has(token)) return null;
  const cached = store.sessions.get(token);
  if (cached) return cached;

  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payload, signature] = parts;
  const expected = createHmac("sha256", SESSION_SECRET).update(payload).digest("base64url");
  const sigBuf = Buffer.from(signature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded?.id || !decoded?.role || typeof decoded.exp !== "number" || decoded.exp <= Date.now()) {
      return null;
    }
    const liveAccount = accountForId(decoded.id);
    return liveAccount
      ? publicAccount(liveAccount)
      : { id: decoded.id, role: decoded.role, name: decoded.name, email: decoded.email };
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const token = req.get("authorization")?.replace(/^Bearer\s+/i, "");
  const user = verifyToken(token);
  if (!user) return fail(res, 401, "Sign in to continue.");
  req.user = user;
  req.token = token;
  next();
}

function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) return fail(res, 403, "Your account cannot access this resource.");
    next();
  };
}

function isEmail(value) {
  return typeof value === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function emailInUse(email, exceptId) {
  const normalized = email.trim().toLowerCase();
  return store.accounts.some((account) => account.id !== exceptId && account.email.toLowerCase() === normalized);
}

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function parseCsv(input) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < input.length; index += 1) {
    const character = input[index];
    if (quoted && character === '"' && input[index + 1] === '"') {
      field += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (!quoted && character === ",") {
      row.push(field.trim());
      field = "";
    } else if (!quoted && (character === "\n" || character === "\r")) {
      if (character === "\r" && input[index + 1] === "\n") index += 1;
      row.push(field.trim());
      if (row.some(Boolean)) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (quoted) throw new Error("CSV contains an unclosed quoted field.");
  row.push(field.trim());
  if (row.some(Boolean)) rows.push(row);
  if (rows.length < 2) throw new Error("CSV must include a header row and at least one student.");
  const headers = rows[0].map((header) => header.toLowerCase());
  return rows.slice(1).map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""])));
}

function accountForId(id) {
  return store.accounts.find((account) => account.id === id);
}

function createStudent(data) {
  const id = nextId("student");
  const student = {
    id,
    firstName: data.firstName.trim(),
    lastName: data.lastName.trim(),
    email: data.email.trim().toLowerCase(),
    phone: data.phone || "",
    major: data.major || "Undeclared",
    year: data.year || "Freshman",
    gpa: Number(data.gpa) || 0,
    credits: Number(data.credits) || 0,
    status: STUDENT_STATUSES.has(data.status) ? data.status : "active",
    advisor: "",
    enrollment: new Date().toISOString().slice(0, 10),
    dob: "",
    address: "",
    notes: "",
    classIds: [],
  };
  store.students.push(student);
  store.accounts.push({ id, role: "student", name: `${student.firstName} ${student.lastName}`, email: student.email, password: data.password || "student123" });
  return student;
}

function studentStats(student, classId) {
  return attendanceRate(store.attendance.filter((record) => record.studentId === student.id && (!classId || record.classId === classId)));
}

app.get("/api/health", (_req, res) => res.json({ status: "ok", storage: "in-memory" }));

app.post("/api/auth/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const account = store.accounts.find((candidate) => candidate.email.toLowerCase() === email && candidate.password === password);
  if (!account) return fail(res, 401, "Email or password is incorrect.");
  const user = publicAccount(account);
  const token = signToken(user);
  store.sessions.set(token, user);
  res.json({ token, user });
});

app.get("/api/auth/session", requireAuth, (req, res) => res.json({ user: req.user }));

app.post("/api/auth/logout", requireAuth, (req, res) => {
  store.sessions.delete(req.token);
  store.revokedTokens.add(req.token);
  res.status(204).end();
});

app.get("/api/admin/teachers", requireAuth, requireRole("admin"), (_req, res) => {
  res.json(store.teachers.map((teacher) => ({
    ...teacher,
    assignedClasses: store.classes.filter((classroom) => classroom.teacherId === teacher.id).map(({ id, name, section }) => ({ id, name, section })),
  })));
});

app.post("/api/admin/teachers", requireAuth, requireRole("admin"), (req, res) => {
  const { name, email, subject = "", password = "teacher123" } = req.body || {};
  if (!name?.trim() || !isEmail(email)) return fail(res, 400, "A teacher name and valid email are required.");
  if (emailInUse(email)) return fail(res, 409, "That email is already in use.");
  if (typeof password !== "string" || password.length < 6) return fail(res, 400, "Password must contain at least 6 characters.");
  const id = nextId("teacher");
  const teacher = { id, name: name.trim(), email: email.trim().toLowerCase(), subject };
  store.teachers.push(teacher);
  store.accounts.push({ id, role: "teacher", name: teacher.name, email: teacher.email, password });
  res.status(201).json(teacher);
});

app.patch("/api/admin/teachers/:id", requireAuth, requireRole("admin"), (req, res) => {
  const teacher = store.teachers.find((item) => item.id === req.params.id);
  if (!teacher) return fail(res, 404, "Teacher not found.");
  const { name, email, subject, password } = req.body || {};
  if (name !== undefined && !name.trim()) return fail(res, 400, "Teacher name cannot be empty.");
  if (email !== undefined && !isEmail(email)) return fail(res, 400, "Enter a valid email address.");
  if (password !== undefined && (typeof password !== "string" || password.length < 6)) return fail(res, 400, "Password must contain at least 6 characters.");
  const account = accountForId(teacher.id);
  if (email && emailInUse(email, teacher.id)) return fail(res, 409, "That email is already in use.");
  if (name !== undefined) teacher.name = name.trim();
  if (email !== undefined) teacher.email = email.trim().toLowerCase();
  if (subject !== undefined) teacher.subject = subject;
  if (account) {
    account.name = teacher.name;
    account.email = teacher.email;
    if (password) account.password = password;
  }
  res.json(teacher);
});

app.delete("/api/admin/teachers/:id", requireAuth, requireRole("admin"), (req, res) => {
  const teacher = store.teachers.find((item) => item.id === req.params.id);
  if (!teacher) return fail(res, 404, "Teacher not found.");
  if (store.classes.some((classroom) => classroom.teacherId === teacher.id)) return fail(res, 409, "Unassign this teacher from all classes before deleting the account.");
  store.teachers = store.teachers.filter((item) => item.id !== teacher.id);
  store.accounts = store.accounts.filter((account) => account.id !== teacher.id);
  res.status(204).end();
});

app.get("/api/admin/students", requireAuth, requireRole("admin"), (_req, res) => res.json(store.students));

app.post("/api/admin/students", requireAuth, requireRole("admin"), (req, res) => {
  const data = req.body || {};
  if (!data.firstName?.trim() || !data.lastName?.trim() || !isEmail(data.email)) return fail(res, 400, "First name, last name, and a valid email are required.");
  if (emailInUse(data.email)) return fail(res, 409, "That email is already in use.");
  if (data.gpa !== undefined && (!Number.isFinite(Number(data.gpa)) || Number(data.gpa) < 0 || Number(data.gpa) > 4)) return fail(res, 400, "GPA must be between 0 and 4.");
  if (data.credits !== undefined && (!Number.isInteger(Number(data.credits)) || Number(data.credits) < 0)) return fail(res, 400, "Credits must be a non-negative integer.");
  if (data.status !== undefined && !STUDENT_STATUSES.has(data.status)) return fail(res, 400, "Choose a valid student status.");
  if (data.password !== undefined && (typeof data.password !== "string" || data.password.length < 6)) return fail(res, 400, "Password must contain at least 6 characters.");
  const student = createStudent(data);
  res.status(201).json(student);
});

app.patch("/api/admin/students/:id", requireAuth, requireRole("admin"), (req, res) => {
  const student = store.students.find((item) => item.id === req.params.id);
  if (!student) return fail(res, 404, "Student not found.");
  const { firstName, lastName, email, phone, major, year, gpa, credits, status } = req.body || {};
  if (email !== undefined && !isEmail(email)) return fail(res, 400, "Enter a valid email address.");
  if (firstName !== undefined && !firstName.trim()) return fail(res, 400, "First name cannot be empty.");
  if (lastName !== undefined && !lastName.trim()) return fail(res, 400, "Last name cannot be empty.");
  if (email !== undefined && emailInUse(email, student.id)) return fail(res, 409, "That email is already in use.");
  if (status !== undefined && !STUDENT_STATUSES.has(status)) return fail(res, 400, "Choose a valid student status.");
  if (gpa !== undefined && (!Number.isFinite(Number(gpa)) || Number(gpa) < 0 || Number(gpa) > 4)) return fail(res, 400, "GPA must be between 0 and 4.");
  if (credits !== undefined && (!Number.isInteger(Number(credits)) || Number(credits) < 0)) return fail(res, 400, "Credits must be a non-negative integer.");
  if (firstName !== undefined) student.firstName = firstName.trim();
  if (lastName !== undefined) student.lastName = lastName.trim();
  if (email !== undefined) student.email = email.trim().toLowerCase();
  if (phone !== undefined) student.phone = phone;
  if (major !== undefined) student.major = major;
  if (year !== undefined) student.year = year;
  if (gpa !== undefined) student.gpa = Number(gpa);
  if (credits !== undefined) student.credits = Number(credits);
  if (status !== undefined) student.status = status;
  const account = accountForId(student.id);
  if (account) {
    account.name = `${student.firstName} ${student.lastName}`;
    account.email = student.email;
  }
  res.json(student);
});

app.delete("/api/admin/students/:id", requireAuth, requireRole("admin"), (req, res) => {
  const student = store.students.find((item) => item.id === req.params.id);
  if (!student) return fail(res, 404, "Student not found.");
  store.students = store.students.filter((item) => item.id !== student.id);
  store.accounts = store.accounts.filter((account) => account.id !== student.id);
  store.classes.forEach((classroom) => { classroom.studentIds = classroom.studentIds.filter((id) => id !== student.id); });
  store.attendance = store.attendance.filter((record) => record.studentId !== student.id);
  store.requests = store.requests.filter((request) => request.studentId !== student.id);
  res.status(204).end();
});

app.post("/api/admin/import/students", requireAuth, requireRole("admin"), (req, res) => {
  let rows;
  try {
    rows = parseCsv(String(req.body?.csv || ""));
  } catch (error) {
    return fail(res, 400, error.message);
  }
  const seenEmails = new Set();
  for (const [index, row] of rows.entries()) {
    if (!row.firstname?.trim() || !row.lastname?.trim() || !isEmail(row.email)) {
      return fail(res, 400, `CSV row ${index + 2} needs firstName, lastName, and a valid email.`);
    }
    const email = row.email.trim().toLowerCase();
    if (emailInUse(email) || seenEmails.has(email)) {
      return fail(res, 409, `CSV row ${index + 2} uses an email that already exists.`);
    }
    if (row.status && !STUDENT_STATUSES.has(row.status)) return fail(res, 400, `CSV row ${index + 2} has an invalid status.`);
    if (row.gpa && (!Number.isFinite(Number(row.gpa)) || Number(row.gpa) < 0 || Number(row.gpa) > 4)) return fail(res, 400, `CSV row ${index + 2} has an invalid GPA.`);
    if (row.credits && (!Number.isInteger(Number(row.credits)) || Number(row.credits) < 0)) return fail(res, 400, `CSV row ${index + 2} has invalid credits.`);
    seenEmails.add(email);
  }
  const imported = rows.map((row) => createStudent({
      firstName: row.firstname,
      lastName: row.lastname,
      email: row.email,
      phone: row.phone,
      major: row.major,
      year: row.year,
      gpa: row.gpa,
      credits: row.credits,
      status: row.status,
    }));
  res.status(201).json({ imported: imported.length, students: imported });
});

app.get("/api/admin/classes", requireAuth, requireRole("admin"), (_req, res) => {
  res.json(store.classes.map((classroom) => ({
    ...classroom,
    teacher: store.teachers.find((teacher) => teacher.id === classroom.teacherId) || null,
    students: classroom.studentIds.map((id) => store.students.find((student) => student.id === id)).filter(Boolean),
  })));
});

app.post("/api/admin/classes", requireAuth, requireRole("admin"), (req, res) => {
  const { name, section, teacherId = null } = req.body || {};
  if (!name?.trim() || !section?.trim()) return fail(res, 400, "Class name and section are required.");
  if (teacherId && !store.teachers.some((teacher) => teacher.id === teacherId)) return fail(res, 400, "Choose an existing teacher.");
  const classroom = { id: nextId("class"), name: name.trim(), section: section.trim(), teacherId, studentIds: [] };
  store.classes.push(classroom);
  res.status(201).json(classroom);
});

app.patch("/api/admin/classes/:id", requireAuth, requireRole("admin"), (req, res) => {
  const classroom = store.classes.find((item) => item.id === req.params.id);
  if (!classroom) return fail(res, 404, "Class not found.");
  const { name, section, teacherId } = req.body || {};
  if (name !== undefined && !name.trim()) return fail(res, 400, "Class name cannot be empty.");
  if (section !== undefined && !section.trim()) return fail(res, 400, "Section cannot be empty.");
  if (teacherId !== undefined && teacherId !== null && !store.teachers.some((teacher) => teacher.id === teacherId)) return fail(res, 400, "Choose an existing teacher.");
  if (name !== undefined) classroom.name = name.trim();
  if (section !== undefined) classroom.section = section.trim();
  if (teacherId !== undefined) classroom.teacherId = teacherId;
  res.json(classroom);
});

app.put("/api/admin/classes/:id/teacher", requireAuth, requireRole("admin"), (req, res) => {
  const classroom = store.classes.find((item) => item.id === req.params.id);
  const { teacherId } = req.body || {};
  if (!classroom) return fail(res, 404, "Class not found.");
  if (teacherId !== null && !store.teachers.some((teacher) => teacher.id === teacherId)) return fail(res, 400, "Choose an existing teacher or null to unassign.");
  classroom.teacherId = teacherId;
  res.json(classroom);
});

app.put("/api/admin/classes/:id/students", requireAuth, requireRole("admin"), (req, res) => {
  const classroom = store.classes.find((item) => item.id === req.params.id);
  const { studentIds } = req.body || {};
  if (!classroom) return fail(res, 404, "Class not found.");
  if (!Array.isArray(studentIds) || studentIds.some((id) => !store.students.some((student) => student.id === id))) return fail(res, 400, "Provide valid student IDs.");
  const nextIds = [...new Set(studentIds)];
  const removedIds = classroom.studentIds.filter((id) => !nextIds.includes(id));
  classroom.studentIds = nextIds;
  store.students.forEach((student) => {
    student.classIds = student.classIds.filter((id) => id !== classroom.id);
    if (nextIds.includes(student.id)) student.classIds.push(classroom.id);
  });
  store.attendance = store.attendance.filter((record) => record.classId !== classroom.id || !removedIds.includes(record.studentId));
  res.json({ classId: classroom.id, studentIds: classroom.studentIds });
});

app.delete("/api/admin/classes/:id", requireAuth, requireRole("admin"), (req, res) => {
  const classroom = store.classes.find((item) => item.id === req.params.id);
  if (!classroom) return fail(res, 404, "Class not found.");
  store.classes = store.classes.filter((item) => item.id !== classroom.id);
  store.students.forEach((student) => { student.classIds = student.classIds.filter((id) => id !== classroom.id); });
  store.attendance = store.attendance.filter((record) => record.classId !== classroom.id);
  store.requests = store.requests.filter((request) => request.classId !== classroom.id);
  res.status(204).end();
});

app.get("/api/admin/analytics", requireAuth, requireRole("admin"), (req, res) => {
  const { classId, teacherId } = req.query;
  const filteredClasses = store.classes.filter((classroom) =>
    (!classId || classroom.id === classId) && (!teacherId || classroom.teacherId === teacherId)
  );
  const classIds = new Set(filteredClasses.map((classroom) => classroom.id));
  const records = store.attendance.filter((record) => classIds.has(record.classId));
  const classSummaries = filteredClasses.map((classroom) => {
    const classRecords = records.filter((record) => record.classId === classroom.id);
    const roster = classroom.studentIds.map((id) => store.students.find((student) => student.id === id)).filter(Boolean);
    return {
      id: classroom.id,
      name: classroom.name,
      section: classroom.section,
      teacher: store.teachers.find((teacher) => teacher.id === classroom.teacherId)?.name || "Unassigned",
      studentCount: roster.length,
      attendanceRate: attendanceRate(classRecords),
    };
  });
  const lowAttendanceStudents = filteredClasses.flatMap((classroom) =>
    classroom.studentIds.map((id) => store.students.find((student) => student.id === id)).filter(Boolean).map((student) => ({
      id: student.id,
      name: `${student.firstName} ${student.lastName}`,
      classId: classroom.id,
      className: classroom.name,
      teacherId: classroom.teacherId,
      attendanceRate: studentStats(student, classroom.id),
    }))
  ).filter((student) => student.attendanceRate < 75);
  res.json({
    summary: {
      classes: filteredClasses.length,
      students: new Set(filteredClasses.flatMap((classroom) => classroom.studentIds)).size,
      teachers: new Set(filteredClasses.map((classroom) => classroom.teacherId).filter(Boolean)).size,
      attendanceRate: attendanceRate(records),
    },
    classes: classSummaries,
    lowAttendanceStudents,
  });
});

app.get("/api/teacher/classes", requireAuth, requireRole("teacher"), (req, res) => {
  res.json(store.classes.filter((classroom) => classroom.teacherId === req.user.id).map((classroom) => ({
    id: classroom.id,
    name: classroom.name,
    section: classroom.section,
    studentCount: classroom.studentIds.length,
  })));
});

app.get("/api/teacher/classes/:classId/students", requireAuth, requireRole("teacher"), (req, res) => {
  const classroom = getTeacherClass(req.user.id, req.params.classId);
  if (!classroom) return fail(res, 404, "Assigned class not found.");
  res.json(classroom.studentIds.map((id) => store.students.find((student) => student.id === id)).filter(Boolean).map((student) => ({
    ...student,
    attendanceRate: studentStats(student, classroom.id),
  })));
});

app.get("/api/teacher/classes/:classId/attendance", requireAuth, requireRole("teacher"), (req, res) => {
  const classroom = getTeacherClass(req.user.id, req.params.classId);
  const { date } = req.query;
  if (!classroom) return fail(res, 404, "Assigned class not found.");
  if (!validDate(date)) return fail(res, 400, "Provide a date in YYYY-MM-DD format.");
  res.json(classroom.studentIds.map((studentId) => {
    const student = store.students.find((item) => item.id === studentId);
    const record = store.attendance.find((item) => item.classId === classroom.id && item.studentId === studentId && item.date === date);
    return { studentId, name: `${student.firstName} ${student.lastName}`, status: record?.status || "Present", remarks: record?.remarks || "", saved: Boolean(record) };
  }));
});

app.put("/api/teacher/classes/:classId/attendance", requireAuth, requireRole("teacher"), (req, res) => {
  const classroom = getTeacherClass(req.user.id, req.params.classId);
  const { date, entries } = req.body || {};
  if (!classroom) return fail(res, 404, "Assigned class not found.");
  if (!validDate(date)) return fail(res, 400, "Provide a date in YYYY-MM-DD format.");
  if (!Array.isArray(entries) || entries.length !== classroom.studentIds.length) return fail(res, 400, "Submit one attendance entry for every student in this class.");
  const ids = new Set();
  for (const entry of entries) {
    if (!classroom.studentIds.includes(entry.studentId) || ids.has(entry.studentId)) return fail(res, 400, "Attendance entries must match the selected class roster.");
    if (!ATTENDANCE_STATUSES.has(entry.status)) return fail(res, 400, "Attendance status must be Present, Absent, Late, or Excused.");
    if (typeof (entry.remarks || "") !== "string" || (entry.remarks || "").length > 500) return fail(res, 400, "Remarks must be 500 characters or fewer.");
    ids.add(entry.studentId);
  }
  const saved = entries.map((entry) => {
    let record = store.attendance.find((item) => item.classId === classroom.id && item.studentId === entry.studentId && item.date === date);
    if (!record) {
      record = { id: `${classroom.id}-${entry.studentId}-${date}`, classId: classroom.id, studentId: entry.studentId, date };
      store.attendance.push(record);
    }
    Object.assign(record, { status: entry.status, remarks: entry.remarks || "", markedByTeacherId: req.user.id });
    return record;
  });
  res.json({ saved: saved.length, date, entries: saved });
});

app.get("/api/teacher/classes/:classId/export.csv", requireAuth, requireRole("teacher"), (req, res) => {
  const classroom = getTeacherClass(req.user.id, req.params.classId);
  if (!classroom) return fail(res, 404, "Assigned class not found.");
  const records = store.attendance.filter((record) => record.classId === classroom.id);
  const lines = [["Date", "Section", "Student ID", "Student", "Status", "Remarks", "Marked by"]];
  for (const record of records) {
    const student = store.students.find((item) => item.id === record.studentId);
    const teacher = store.teachers.find((item) => item.id === record.markedByTeacherId);
    lines.push([record.date, classroom.section, record.studentId, `${student.firstName} ${student.lastName}`, record.status, record.remarks, teacher?.name || ""]);
  }
  res.type("text/csv").attachment(`${classroom.section.replace(/[^a-z0-9-_]/gi, "_")}-attendance.csv`).send(lines.map((line) => line.map(csvEscape).join(",")).join("\r\n"));
});

app.get("/api/teacher/requests", requireAuth, requireRole("teacher"), (req, res) => {
  const classIds = new Set(store.classes.filter((classroom) => classroom.teacherId === req.user.id).map((classroom) => classroom.id));
  res.json(store.requests.filter((request) => classIds.has(request.classId)).map((request) => ({
    ...request,
    studentName: `${store.students.find((student) => student.id === request.studentId)?.firstName || ""} ${store.students.find((student) => student.id === request.studentId)?.lastName || ""}`.trim(),
  })));
});

app.patch("/api/teacher/requests/:id", requireAuth, requireRole("teacher"), (req, res) => {
  const request = store.requests.find((item) => item.id === req.params.id);
  if (!request || !getTeacherClass(req.user.id, request.classId)) return fail(res, 404, "Request not found.");
  if (!["reviewed", "resolved"].includes(req.body?.status)) return fail(res, 400, "Request status must be reviewed or resolved.");
  request.status = req.body.status;
  request.reviewedByTeacherId = req.user.id;
  res.json(request);
});

app.get("/api/student/profile", requireAuth, requireRole("student"), (req, res) => {
  const student = store.students.find((item) => item.id === req.user.id);
  if (!student) return fail(res, 404, "Student profile not found.");
  const classesForStudent = getStudentClasses(student.id).map((classroom) => ({
    id: classroom.id,
    name: classroom.name,
    section: classroom.section,
    teacher: store.teachers.find((teacher) => teacher.id === classroom.teacherId)?.name || "Unassigned",
    attendanceRate: studentStats(student, classroom.id),
  }));
  res.json({ ...student, classDetails: classesForStudent, overallAttendanceRate: studentStats(student) });
});

app.get("/api/student/attendance", requireAuth, requireRole("student"), (req, res) => {
  const classIds = new Set(getStudentClasses(req.user.id).map((classroom) => classroom.id));
  res.json(store.attendance.filter((record) => record.studentId === req.user.id && classIds.has(record.classId)).map((record) => ({
    ...record,
    className: store.classes.find((classroom) => classroom.id === record.classId)?.name || "Class",
  })).sort((a, b) => b.date.localeCompare(a.date)));
});

app.get("/api/student/requests", requireAuth, requireRole("student"), (req, res) => {
  res.json(store.requests.filter((request) => request.studentId === req.user.id));
});

app.post("/api/student/requests", requireAuth, requireRole("student"), (req, res) => {
  const { classId, date, type, message } = req.body || {};
  const classroom = store.classes.find((item) => item.id === classId && item.studentIds.includes(req.user.id));
  if (!classroom) return fail(res, 404, "Enrolled class not found.");
  if (!validDate(date)) return fail(res, 400, "Provide a date in YYYY-MM-DD format.");
  if (!["leave", "correction"].includes(type)) return fail(res, 400, "Choose a leave note or attendance correction.");
  if (typeof message !== "string" || !message.trim() || message.length > 1000) return fail(res, 400, "Add a message of 1–1000 characters.");
  const request = { id: nextId("request"), studentId: req.user.id, classId, date, type, message: message.trim(), status: "open", createdAt: new Date().toISOString() };
  store.requests.unshift(request);
  res.status(201).json(request);
});

app.use("/api", (_req, res) => fail(res, 404, "API endpoint not found."));

app.use((error, _req, res, next) => {
  void next;
  console.error(error);
  fail(res, 500, "The server could not complete this request.");
});

export default app;
