import { INITIAL_STUDENTS } from "../src/constants/data.js";

const DEMO_DATES = [
  "2026-11-23",
  "2026-11-24",
  "2026-11-25",
  "2026-11-26",
  "2026-11-27",
  "2026-11-30",
  "2026-12-01",
  "2026-12-02",
  "2026-12-03",
  "2026-12-04",
];

const ATTENDANCE_PATTERNS = {
  "STU-001": ["Present", "Present", "Absent", "Present", "Excused", "Present", "Absent", "Present", "Present", "Present"],
  "STU-002": ["Present", "Absent", "Absent", "Present", "Present", "Present", "Late", "Present", "Absent", "Present"],
  "STU-003": ["Absent", "Absent", "Present", "Absent", "Absent", "Present", "Absent", "Present", "Absent", "Absent"],
  "STU-004": ["Present", "Present", "Present", "Present", "Late", "Present", "Present", "Present", "Present", "Present"],
  "STU-005": ["Present", "Absent", "Present", "Present", "Excused", "Present", "Absent", "Present", "Present", "Present"],
  "STU-006": ["Present", "Present", "Present", "Absent", "Present", "Present", "Present", "Present", "Late", "Present"],
};

const teachers = [
  { id: "TCH-001", name: "Alex Morgan", email: "teacher@demo.school", subject: "Computer Science" },
  { id: "TCH-002", name: "Taylor Reed", email: "teacher2@demo.school", subject: "Mathematics" },
];

const students = INITIAL_STUDENTS.map((student) => ({ ...student, classIds: [] }));

const classes = [
  { id: "CLS-101", name: "Computer Science", section: "CS-101 A", teacherId: "TCH-001", studentIds: ["STU-001", "STU-002", "STU-003"] },
  { id: "CLS-201", name: "Data Lab", section: "DS-201 A", teacherId: "TCH-001", studentIds: ["STU-001", "STU-004", "STU-005"] },
  { id: "CLS-301", name: "Cybersecurity", section: "CY-301 B", teacherId: "TCH-002", studentIds: ["STU-002", "STU-006"] },
];

for (const student of students) {
  student.classIds = classes.filter((classroom) => classroom.studentIds.includes(student.id)).map((classroom) => classroom.id);
}

const attendance = classes.flatMap((classroom) =>
  classroom.studentIds.flatMap((studentId) =>
    DEMO_DATES.map((date, index) => ({
      id: `${classroom.id}-${studentId}-${date}`,
      classId: classroom.id,
      studentId,
      date,
      status: ATTENDANCE_PATTERNS[studentId][index],
      remarks: "",
      markedByTeacherId: classroom.teacherId,
    }))
  )
);

export const store = {
  teachers,
  students,
  classes,
  attendance,
  requests: [],
  sessions: new Map(),
  revokedTokens: new Set(),
  accounts: [
    { id: "ADM-001", role: "admin", name: "Campus Administrator", email: "admin@demo.school", password: "admin123" },
    { id: "TCH-001", role: "teacher", name: "Alex Morgan", email: "teacher@demo.school", password: "teacher123" },
    { id: "TCH-002", role: "teacher", name: "Taylor Reed", email: "teacher2@demo.school", password: "teacher123" },
    { id: "STU-001", role: "student", name: "Aria Nakamura", email: "student@demo.school", password: "student123" },
  ],
  counters: { teacher: 3, student: 7, class: 4, request: 1 },
};

export function nextId(kind) {
  const prefix = { teacher: "TCH", student: "STU", class: "CLS", request: "REQ" }[kind];
  const next = store.counters[kind]++;
  return `${prefix}-${String(next).padStart(3, "0")}`;
}

export function publicAccount(account) {
  const user = { ...account };
  delete user.password;
  return user;
}

export function getTeacherClass(teacherId, classId) {
  return store.classes.find((classroom) => classroom.id === classId && classroom.teacherId === teacherId);
}

export function getStudentClasses(studentId) {
  return store.classes.filter((classroom) => classroom.studentIds.includes(studentId));
}

export function attendanceRate(records) {
  const counted = records.filter((record) => record.status !== "Excused");
  if (!counted.length) return 0;
  const present = counted.filter((record) => record.status === "Present" || record.status === "Late").length;
  return Math.round((present / counted.length) * 100);
}
