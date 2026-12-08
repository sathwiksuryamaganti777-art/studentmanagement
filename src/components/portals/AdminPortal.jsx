import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../utils/api";

const DEMO_VOTES = [
  { candidate: "Maya Johnson", votes: 42, color: "#5b67e8" },
  { candidate: "Ethan Brooks", votes: 31, color: "#35a68a" },
  { candidate: "Sofia Patel", votes: 26, color: "#f0a548" },
];

const DEMO_ACTIVITY = [
  ["Aria Nakamura", "Maya Johnson", "Today, 10:42 AM"],
  ["Marcus Osei", "Ethan Brooks", "Today, 10:18 AM"],
  ["Priya Sharma", "Maya Johnson", "Today, 9:56 AM"],
  ["Leo Fischer", "Sofia Patel", "Today, 9:31 AM"],
];

function VotingDemo() {
  const total = DEMO_VOTES.reduce((sum, item) => sum + item.votes, 0);
  return (
    <div className="admin-content fade-in">
      <div className="page-heading"><div><div className="eyebrow">CAMPUS ELECTION</div><h2>Voting overview</h2><p>Sample election results retained from the portal demo.</p></div><span className="live-tag"><span /> DEMO DATA</span></div>
      <div className="metric-grid">
        <article className="metric-card"><span className="metric-icon purple">🗳️</span><div><strong>{total}</strong><span>Total votes</span></div></article>
        <article className="metric-card"><span className="metric-icon green">✅</span><div><strong>{total}</strong><span>Verified ballots</span></div></article>
        <article className="metric-card"><span className="metric-icon amber">🏆</span><div><strong>Maya Johnson</strong><span>Leading candidate</span></div></article>
        <article className="metric-card"><span className="metric-icon blue">📊</span><div><strong>83%</strong><span>Demo participation</span></div></article>
      </div>
      <div className="vote-grid">
        <section className="panel results-panel">
          <div className="panel-heading"><div><h3>Election results</h3><p>Student President · Spring 2025</p></div><span className="subtle-pill">Final tally</span></div>
          <div className="results-list">{DEMO_VOTES.map((result, index) => {
            const percent = Math.round((result.votes / total) * 100);
            return <div className="result-row" key={result.candidate}>
              <div className="result-label"><span className="candidate-rank">{index + 1}</span><div><strong>{result.candidate}</strong><small>Student President</small></div><b>{result.votes}</b></div>
              <div className="result-track"><div style={{ width: `${percent}%`, background: result.color }} /></div>
              <div className="result-percent">{percent}% of votes</div>
            </div>;
          })}</div>
        </section>
        <section className="panel election-card"><div className="election-decoration" aria-hidden="true">✦</div><div className="eyebrow">CURRENT POLL</div><h3>Student Council Election</h3><p>Illustrative results from the frontend-only voting demo. No live votes are collected.</p><div className="election-meta">📅 Spring 2025 <span className="meta-divider" /> 👥 120 eligible voters</div><div className="election-status"><span /> Voting closed</div></section>
      </div>
      <section className="panel activity-panel">
        <div className="panel-heading"><div><h3>Recent vote activity</h3><p>Sample ballot activity for this demo poll</p></div></div>
        <div className="table-wrap"><table className="portal-table"><thead><tr><th>Voter</th><th>Selected candidate</th><th>Submitted</th><th>Status</th></tr></thead><tbody>
          {DEMO_ACTIVITY.map(([voter, candidate, time]) => <tr key={voter}><td><strong>{voter}</strong></td><td>{candidate}</td><td>{time}</td><td><span className="vote-status">Counted</span></td></tr>)}
        </tbody></table></div>
        <p className="demo-disclaimer">Demo records only — no real votes are collected or stored.</p>
      </section>
    </div>
  );
}

function AnalyticsPanel({ teachers, classes, toast }) {
  const [classId, setClassId] = useState("");
  const [teacherId, setTeacherId] = useState("");
  const [analytics, setAnalytics] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const query = new URLSearchParams();
    if (classId) query.set("classId", classId);
    if (teacherId) query.set("teacherId", teacherId);
    apiRequest(`/admin/analytics${query.size ? `?${query}` : ""}`)
      .then((result) => { setAnalytics(result); setError(""); })
      .catch((requestError) => { setError(requestError.message); toast(requestError.message, "error"); });
  }, [classId, teacherId, toast]);

  return (
    <div className="admin-content fade-in">
      <div className="page-heading"><div><div className="eyebrow">GLOBAL OVERVIEW</div><h2>Attendance analytics</h2><p>Attendance rates across classes, with students under 75% flagged.</p></div></div>
      <div className="admin-filters">
        <label>Filter by class<select value={classId} onChange={(event) => setClassId(event.target.value)}><option value="">All classes</option>{classes.map((classroom) => <option key={classroom.id} value={classroom.id}>{classroom.name} · {classroom.section}</option>)}</select></label>
        <label>Filter by teacher<select value={teacherId} onChange={(event) => setTeacherId(event.target.value)}><option value="">All teachers</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>
      </div>
      {error && <div className="inline-error" role="alert">{error}</div>}
      {!analytics ? <div className="panel panel-message">Loading attendance analytics…</div> : <>
        <div className="metric-grid">
          <article className="metric-card"><span className="metric-icon purple">🏫</span><div><strong>{analytics.summary.classes}</strong><span>Classes</span></div></article>
          <article className="metric-card"><span className="metric-icon green">👥</span><div><strong>{analytics.summary.students}</strong><span>Enrolled students</span></div></article>
          <article className="metric-card"><span className="metric-icon blue">📚</span><div><strong>{analytics.summary.teachers}</strong><span>Assigned teachers</span></div></article>
          <article className="metric-card"><span className="metric-icon amber">📊</span><div><strong>{analytics.summary.attendanceRate}%</strong><span>Overall attendance</span></div></article>
        </div>
        <section className="panel admin-table-panel"><div className="panel-heading"><div><h3>Attendance by class</h3><p>Present and late count as attended; excused entries are excluded.</p></div></div>
          <div className="table-wrap"><table className="portal-table"><thead><tr><th>Class</th><th>Teacher</th><th>Students</th><th>Attendance</th></tr></thead><tbody>
            {analytics.classes.map((classroom) => <tr key={classroom.id}><td><strong>{classroom.name}</strong><small className="table-subtitle">{classroom.section}</small></td><td>{classroom.teacher}</td><td>{classroom.studentCount}</td><td><span className={`attendance-percent${classroom.attendanceRate < 75 ? " attendance-critical" : ""}`}>{classroom.attendanceRate}%</span></td></tr>)}
          </tbody></table></div>
        </section>
        <section className="panel admin-table-panel low-attendance-panel"><div className="panel-heading"><div><h3>Students below 75%</h3><p>Students needing attendance follow-up.</p></div><span className="alert-count">{analytics.lowAttendanceStudents.length}</span></div>
          {analytics.lowAttendanceStudents.length ? <div className="table-wrap"><table className="portal-table"><thead><tr><th>Student</th><th>Class</th><th>Attendance</th></tr></thead><tbody>{analytics.lowAttendanceStudents.map((student) => <tr key={`${student.id}-${student.classId}`}><td><strong>{student.name}</strong><small className="table-subtitle">{student.id}</small></td><td>{student.className}</td><td><span className="attendance-percent attendance-critical">{student.attendanceRate}%</span></td></tr>)}</tbody></table></div> : <div className="empty-panel">No low-attendance students in this filter.</div>}
        </section>
      </>}
    </div>
  );
}

function TeacherManager({ teachers, refresh, toast }) {
  const [editing, setEditing] = useState("");
  const [form, setForm] = useState({ name: "", email: "", subject: "", password: "" });
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const edit = (teacher) => { setEditing(teacher.id); setForm({ name: teacher.name, email: teacher.email, subject: teacher.subject || "", password: "" }); };
  const reset = () => { setEditing(""); setForm({ name: "", email: "", subject: "", password: "" }); };
  const submit = async (event) => {
    event.preventDefault();
    const payload = { ...form };
    if (!payload.password) delete payload.password;
    try {
      await apiRequest(`/admin/teachers${editing ? `/${editing}` : ""}`, { method: editing ? "PATCH" : "POST", body: payload });
      toast(editing ? "Teacher updated." : "Teacher added.", "success");
      reset();
      await refresh();
    } catch (error) { toast(error.message, "error"); }
  };
  const remove = async (teacher) => {
    if (!window.confirm(`Delete ${teacher.name}?`)) return;
    try { await apiRequest(`/admin/teachers/${teacher.id}`, { method: "DELETE" }); toast("Teacher deleted.", "success"); await refresh(); }
    catch (error) { toast(error.message, "error"); }
  };

  return <div className="admin-content fade-in">
    <div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h2>Teachers</h2><p>Create and manage teacher accounts. Assign teachers to classes in Class management.</p></div></div>
    <section className="panel admin-form-panel"><div className="panel-heading"><div><h3>{editing ? "Edit teacher" : "Add a teacher"}</h3><p>New demo accounts use the password shown in the help text.</p></div></div>
      <form className="admin-form-row" onSubmit={submit}>
        <label>Name<input className="input" value={form.name} onChange={(event) => update("name", event.target.value)} required /></label>
        <label>Email<input className="input" type="email" value={form.email} onChange={(event) => update("email", event.target.value)} required /></label>
        <label>Subject<input className="input" value={form.subject} onChange={(event) => update("subject", event.target.value)} /></label>
        <label>{editing ? "New password (optional)" : "Password"}<input className="input" type="password" value={form.password} onChange={(event) => update("password", event.target.value)} placeholder={editing ? "Leave blank to keep current" : "Default: teacher123"} /></label>
        <div className="admin-form-actions"><button className="btn btn-primary" type="submit">{editing ? "Save teacher" : "Add teacher"}</button>{editing && <button className="btn btn-secondary" type="button" onClick={reset}>Cancel</button>}</div>
      </form>
    </section>
    <section className="panel admin-table-panel"><div className="panel-heading"><div><h3>Teacher accounts</h3><p>{teachers.length} teachers</p></div></div><div className="table-wrap"><table className="portal-table"><thead><tr><th>Name</th><th>Email</th><th>Subject</th><th>Assigned classes</th><th>Actions</th></tr></thead><tbody>{teachers.map((teacher) => <tr key={teacher.id}><td><strong>{teacher.name}</strong><small className="table-subtitle">{teacher.id}</small></td><td>{teacher.email}</td><td>{teacher.subject || "—"}</td><td>{teacher.assignedClasses?.map((classroom) => classroom.section).join(", ") || "Unassigned"}</td><td><div className="actions"><button className="btn btn-secondary btn-sm" onClick={() => edit(teacher)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => remove(teacher)}>Delete</button></div></td></tr>)}</tbody></table></div></section>
  </div>;
}

function StudentManager({ students, classes, refresh, toast }) {
  const empty = { firstName: "", lastName: "", email: "", phone: "", major: "", year: "Freshman", gpa: "0", credits: "0", status: "active", password: "" };
  const [editing, setEditing] = useState("");
  const [form, setForm] = useState(empty);
  const [importing, setImporting] = useState(false);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const edit = (student) => {
    setEditing(student.id);
    setForm({ firstName: student.firstName, lastName: student.lastName, email: student.email, phone: student.phone || "", major: student.major, year: student.year, gpa: String(student.gpa), credits: String(student.credits), status: student.status, password: "" });
  };
  const reset = () => { setEditing(""); setForm(empty); };
  const submit = async (event) => {
    event.preventDefault();
    const payload = { ...form, gpa: Number(form.gpa), credits: Number(form.credits) };
    if (!payload.password) delete payload.password;
    try {
      await apiRequest(`/admin/students${editing ? `/${editing}` : ""}`, { method: editing ? "PATCH" : "POST", body: payload });
      toast(editing ? "Student updated." : "Student added.", "success");
      reset();
      await refresh();
    } catch (error) { toast(error.message, "error"); }
  };
  const remove = async (student) => {
    if (!window.confirm(`Delete ${student.firstName} ${student.lastName}? This also removes their attendance records.`)) return;
    try { await apiRequest(`/admin/students/${student.id}`, { method: "DELETE" }); toast("Student and associated demo records removed.", "success"); await refresh(); }
    catch (error) { toast(error.message, "error"); }
  };
  const importFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const csv = await file.text();
      const result = await apiRequest("/admin/import/students", { method: "POST", body: { csv } });
      toast(`Imported ${result.imported} students.`, "success");
      await refresh();
    } catch (error) { toast(error.message, "error"); }
    finally { setImporting(false); event.target.value = ""; }
  };

  return <div className="admin-content fade-in">
    <div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h2>Students</h2><p>Manage student accounts and enrollment records.</p></div></div>
    <section className="panel admin-form-panel"><div className="panel-heading"><div><h3>{editing ? "Edit student" : "Add a student"}</h3><p>Student demo accounts default to password student123.</p></div></div>
      <form className="admin-form-row student-admin-form" onSubmit={submit}>
        <label>First name<input className="input" value={form.firstName} onChange={(event) => update("firstName", event.target.value)} required /></label>
        <label>Last name<input className="input" value={form.lastName} onChange={(event) => update("lastName", event.target.value)} required /></label>
        <label>Email<input className="input" type="email" value={form.email} onChange={(event) => update("email", event.target.value)} required /></label>
        <label>Phone<input className="input" value={form.phone} onChange={(event) => update("phone", event.target.value)} /></label>
        <label>Major<input className="input" value={form.major} onChange={(event) => update("major", event.target.value)} /></label>
        <label>Year<select value={form.year} onChange={(event) => update("year", event.target.value)}>{["Freshman", "Sophomore", "Junior", "Senior"].map((year) => <option key={year}>{year}</option>)}</select></label>
        <label>GPA<input className="input" type="number" min="0" max="4" step="0.01" value={form.gpa} onChange={(event) => update("gpa", event.target.value)} /></label>
        <label>Credits<input className="input" type="number" min="0" step="1" value={form.credits} onChange={(event) => update("credits", event.target.value)} /></label>
        <label>Status<select value={form.status} onChange={(event) => update("status", event.target.value)}>{["active", "inactive", "probation"].map((status) => <option key={status}>{status}</option>)}</select></label>
        {!editing && <label>Password<input className="input" type="password" value={form.password} onChange={(event) => update("password", event.target.value)} placeholder="Default: student123" /></label>}
        <div className="admin-form-actions"><button className="btn btn-primary" type="submit">{editing ? "Save student" : "Add student"}</button>{editing && <button className="btn btn-secondary" type="button" onClick={reset}>Cancel</button>}</div>
      </form>
    </section>
    <section className="panel admin-table-panel"><div className="panel-heading"><div><h3>Bulk import</h3><p>CSV headers: firstName,lastName,email,phone,major,year,gpa,credits,status</p></div><label className="btn btn-secondary csv-upload-button">{importing ? "Importing…" : "Import CSV"}<input type="file" accept=".csv,text/csv" onChange={importFile} disabled={importing} /></label></div></section>
    <section className="panel admin-table-panel"><div className="panel-heading"><div><h3>Student directory</h3><p>{students.length} student records · {classes.length} classes</p></div></div><div className="table-wrap"><table className="portal-table"><thead><tr><th>Student</th><th>Email</th><th>Major</th><th>Enrolled classes</th><th>Actions</th></tr></thead><tbody>{students.map((student) => <tr key={student.id}><td><strong>{student.firstName} {student.lastName}</strong><small className="table-subtitle">{student.id}</small></td><td>{student.email}</td><td>{student.major}</td><td>{classes.filter((classroom) => classroom.studentIds.includes(student.id)).map((classroom) => classroom.section).join(", ") || "None"}</td><td><div className="actions"><button className="btn btn-secondary btn-sm" onClick={() => edit(student)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => remove(student)}>Delete</button></div></td></tr>)}</tbody></table></div></section>
  </div>;
}

function ClassManager({ teachers, students, classes, refresh, toast }) {
  const empty = { name: "", section: "", teacherId: "", studentIds: [] };
  const [editing, setEditing] = useState("");
  const [form, setForm] = useState(empty);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const edit = (classroom) => { setEditing(classroom.id); setForm({ name: classroom.name, section: classroom.section, teacherId: classroom.teacherId || "", studentIds: classroom.studentIds }); };
  const reset = () => { setEditing(""); setForm(empty); };
  const submit = async (event) => {
    event.preventDefault();
    try {
      const payload = { name: form.name, section: form.section, teacherId: form.teacherId || null };
      const saved = await apiRequest(`/admin/classes${editing ? `/${editing}` : ""}`, { method: editing ? "PATCH" : "POST", body: payload });
      await apiRequest(`/admin/classes/${editing || saved.id}/students`, { method: "PUT", body: { studentIds: form.studentIds } });
      toast(editing ? "Class and roster updated." : "Class created.", "success");
      reset();
      await refresh();
    } catch (error) { toast(error.message, "error"); }
  };
  const remove = async (classroom) => {
    if (!window.confirm(`Delete ${classroom.section} and its attendance records?`)) return;
    try { await apiRequest(`/admin/classes/${classroom.id}`, { method: "DELETE" }); toast("Class deleted.", "success"); await refresh(); }
    catch (error) { toast(error.message, "error"); }
  };

  return <div className="admin-content fade-in">
    <div className="page-heading"><div><div className="eyebrow">ADMINISTRATION</div><h2>Class management</h2><p>Assign teachers and enroll students. Each teacher can be assigned multiple classes.</p></div></div>
    <section className="panel admin-form-panel"><div className="panel-heading"><div><h3>{editing ? "Edit class & roster" : "Create a class"}</h3><p>Unassign a teacher by selecting “Unassigned”.</p></div></div>
      <form className="admin-form-row class-admin-form" onSubmit={submit}>
        <label>Class name<input className="input" value={form.name} onChange={(event) => update("name", event.target.value)} required /></label>
        <label>Section<input className="input" value={form.section} onChange={(event) => update("section", event.target.value)} placeholder="e.g. CS-101 A" required /></label>
        <label>Assigned teacher<select value={form.teacherId} onChange={(event) => update("teacherId", event.target.value)}><option value="">Unassigned</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>
        <label className="class-roster-select">Enrolled students<select multiple value={form.studentIds} onChange={(event) => update("studentIds", Array.from(event.target.selectedOptions, (option) => option.value))}>{students.map((student) => <option key={student.id} value={student.id}>{student.firstName} {student.lastName} · {student.id}</option>)}</select><small>Use Ctrl/⌘ to select multiple students.</small></label>
        <div className="admin-form-actions"><button className="btn btn-primary" type="submit">{editing ? "Save class" : "Create class"}</button>{editing && <button className="btn btn-secondary" type="button" onClick={reset}>Cancel</button>}</div>
      </form>
    </section>
    <section className="panel admin-table-panel"><div className="panel-heading"><div><h3>Classes and enrollment</h3><p>{classes.length} classes</p></div></div><div className="table-wrap"><table className="portal-table"><thead><tr><th>Class</th><th>Teacher</th><th>Students</th><th>Enrolled roster</th><th>Actions</th></tr></thead><tbody>{classes.map((classroom) => <tr key={classroom.id}><td><strong>{classroom.name}</strong><small className="table-subtitle">{classroom.section}</small></td><td>{classroom.teacher?.name || "Unassigned"}</td><td>{classroom.studentIds.length}</td><td>{classroom.students.map((student) => `${student.firstName} ${student.lastName}`).join(", ") || "No students"}</td><td><div className="actions"><button className="btn btn-secondary btn-sm" onClick={() => edit(classroom)}>Edit</button><button className="btn btn-danger btn-sm" onClick={() => remove(classroom)}>Delete</button></div></td></tr>)}</tbody></table></div></section>
  </div>;
}

export function AdminPortal({ toast }) {
  const [section, setSection] = useState("Analytics");
  const [data, setData] = useState({ teachers: [], students: [], classes: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    try {
      const [teachers, students, classes] = await Promise.all([
        apiRequest("/admin/teachers"),
        apiRequest("/admin/students"),
        apiRequest("/admin/classes"),
      ]);
      setData({ teachers, students, classes });
      setError("");
    } catch (requestError) {
      setError(requestError.message);
      throw requestError;
    } finally { setLoading(false); }
  }, []);

  useEffect(() => {
    refresh().catch((requestError) => toast(requestError.message, "error"));
  }, [refresh, toast]);

  const nav = ["Analytics", "Teachers", "Students", "Classes", "Voting"];
  return <div className="admin-portal">
    <nav className="role-tabs" aria-label="Administrator sections">{nav.map((item) => <button key={item} className={section === item ? "role-tab selected" : "role-tab"} onClick={() => setSection(item)}>{item === "Voting" ? "🗳️ Voting" : item}</button>)}</nav>
    {loading && <div className="panel panel-message">Loading administrator workspace…</div>}
    {!loading && error && <div className="panel error-panel" role="alert">{error}<button className="btn btn-secondary btn-sm" onClick={() => refresh().catch((requestError) => toast(requestError.message, "error"))}>Retry</button></div>}
    {!loading && !error && section === "Analytics" && <AnalyticsPanel teachers={data.teachers} classes={data.classes} toast={toast} />}
    {!loading && !error && section === "Teachers" && <TeacherManager teachers={data.teachers} refresh={refresh} toast={toast} />}
    {!loading && !error && section === "Students" && <StudentManager students={data.students} classes={data.classes} refresh={refresh} toast={toast} />}
    {!loading && !error && section === "Classes" && <ClassManager teachers={data.teachers} students={data.students} classes={data.classes} refresh={refresh} toast={toast} />}
    {!loading && !error && section === "Voting" && <VotingDemo />}
  </div>;
}
