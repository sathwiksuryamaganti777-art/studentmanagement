import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import app from "./app.js";
import { store } from "./store.js";

let server;
let baseUrl;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

async function request(path, { token, method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  return {
    status: response.status,
    body: response.status === 204 ? null : await response.json(),
  };
}

async function login(email, password) {
  const response = await request("/api/auth/login", { method: "POST", body: { email, password } });
  assert.equal(response.status, 200);
  return response.body.token;
}

test("enforces role boundaries and limits teacher/student records to their assignment", async () => {
  const adminToken = await login("admin@demo.school", "admin123");
  const teacherToken = await login("teacher@demo.school", "teacher123");
  const otherTeacherToken = await login("teacher2@demo.school", "teacher123");
  const studentToken = await login("student@demo.school", "student123");

  assert.equal((await request("/api/admin/teachers")).status, 401);
  assert.equal((await request("/api/admin/teachers", { token: studentToken })).status, 403);

  const teacherClasses = await request("/api/teacher/classes", { token: teacherToken });
  assert.equal(teacherClasses.status, 200);
  assert.deepEqual(teacherClasses.body.map((classroom) => classroom.id), ["CLS-101", "CLS-201"]);
  assert.equal((await request("/api/teacher/classes/CLS-301/students", { token: teacherToken })).status, 404);
  assert.equal((await request("/api/admin/teachers", { token: teacherToken })).status, 403);

  const ownProfile = await request("/api/student/profile", { token: studentToken });
  assert.equal(ownProfile.status, 200);
  assert.equal(ownProfile.body.id, "STU-001");
  assert.equal((await request("/api/student/attendance", { token: otherTeacherToken })).status, 403);
  assert.equal((await request("/api/student/requests", {
    token: studentToken,
    method: "POST",
    body: { classId: "CLS-301", date: "2026-12-05", type: "leave", message: "Not my class" },
  })).status, 404);

  const entries = [
    { studentId: "STU-001", status: "Present", remarks: "" },
    { studentId: "STU-002", status: "Late", remarks: "Arrived after the bell" },
    { studentId: "STU-003", status: "Absent", remarks: "" },
  ];
  const saved = await request("/api/teacher/classes/CLS-101/attendance", {
    token: teacherToken,
    method: "PUT",
    body: { date: "2026-12-05", entries },
  });
  assert.equal(saved.status, 200);
  assert.equal(saved.body.saved, 3);
  assert.equal((await request("/api/teacher/classes/CLS-101/attendance", {
    token: otherTeacherToken,
    method: "PUT",
    body: { date: "2026-12-05", entries },
  })).status, 404);

  const analytics = await request("/api/admin/analytics", { token: adminToken });
  assert.equal(analytics.status, 200);
  assert.equal(analytics.body.summary.classes, 3);
});

test("admin CRUD and class mappings update only the intended in-memory records", async () => {
  const adminToken = await login("admin@demo.school", "admin123");
  const teacherToken = await login("teacher2@demo.school", "teacher123");

  const student = await request("/api/admin/students", {
    token: adminToken,
    method: "POST",
    body: { firstName: "Demo", lastName: "New", email: "demo.new@demo.school", gpa: 3.1, credits: 20 },
  });
  assert.equal(student.status, 201);
  const updatedStudent = await request(`/api/admin/students/${student.body.id}`, {
    token: adminToken,
    method: "PATCH",
    body: { credits: 21 },
  });
  assert.equal(updatedStudent.body.firstName, "Demo");
  assert.equal(updatedStudent.body.email, "demo.new@demo.school");
  assert.equal(updatedStudent.body.credits, 21);

  const classroom = await request("/api/admin/classes", {
    token: adminToken,
    method: "POST",
    body: { name: "Demo Class", section: "DM-101", teacherId: "TCH-002" },
  });
  assert.equal(classroom.status, 201);
  const mapping = await request(`/api/admin/classes/${classroom.body.id}/students`, {
    token: adminToken,
    method: "PUT",
    body: { studentIds: [student.body.id] },
  });
  assert.deepEqual(mapping.body.studentIds, [student.body.id]);
  const assignedClasses = await request("/api/teacher/classes", { token: teacherToken });
  assert.ok(assignedClasses.body.some((item) => item.id === classroom.body.id));
  assert.equal((await request(`/api/teacher/classes/${classroom.body.id}/students`, { token: teacherToken })).body[0].id, student.body.id);

  const csvImport = await request("/api/admin/import/students", {
    token: adminToken,
    method: "POST",
    body: { csv: "firstName,lastName,email,major,year,gpa,credits,status\nCSV,Demo,csv.demo@demo.school,Physics,Senior,3.2,90,active" },
  });
  assert.equal(csvImport.status, 201);
  assert.equal(csvImport.body.imported, 1);
  const duplicateImport = await request("/api/admin/import/students", {
    token: adminToken,
    method: "POST",
    body: { csv: "firstName,lastName,email\nSecond,Demo,new.person@demo.school\nDuplicate,Demo,student@demo.school" },
  });
  assert.equal(duplicateImport.status, 409);

  assert.equal((await request(`/api/admin/classes/${classroom.body.id}`, { token: adminToken, method: "DELETE" })).status, 204);
  assert.equal((await request(`/api/admin/students/${student.body.id}`, { token: adminToken, method: "DELETE" })).status, 204);
});

test("signed session tokens work across cleared memory and revoke on logout", async () => {
  const token = await login("admin@demo.school", "admin123");
  store.sessions.clear();

  const sessionRes = await request("/api/auth/session", { token });
  assert.equal(sessionRes.status, 200);
  assert.equal(sessionRes.body.user.role, "admin");

  const logoutRes = await request("/api/auth/logout", { token, method: "POST" });
  assert.equal(logoutRes.status, 204);

  const afterLogout = await request("/api/auth/session", { token });
  assert.equal(afterLogout.status, 401);
});
