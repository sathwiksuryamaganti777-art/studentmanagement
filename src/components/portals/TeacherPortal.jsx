import { useEffect, useState } from "react";
import { apiRequest, downloadCsv } from "../../utils/api";
import { getLocalDateString } from "../../utils/helpers";

const STATUSES = ["Present", "Absent", "Late", "Excused"];

export function TeacherPortal({ toast }) {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState("");
  const [roster, setRoster] = useState([]);
  const [attendance, setAttendance] = useState([]);
  const [requests, setRequests] = useState([]);
  const [date, setDate] = useState(getLocalDateString);
  const [loadingClasses, setLoadingClasses] = useState(true);
  const [loadingClass, setLoadingClass] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest("/teacher/classes"), apiRequest("/teacher/requests")])
      .then(([assignedClasses, classRequests]) => {
        if (!active) return;
        setClasses(assignedClasses);
        setRequests(classRequests);
        setClassId((current) => current || assignedClasses[0]?.id || "");
      })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoadingClasses(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!classId || !date) return undefined;
    let active = true;
    setLoadingClass(true);
    Promise.all([
      apiRequest(`/teacher/classes/${classId}/students`),
      apiRequest(`/teacher/classes/${classId}/attendance?date=${encodeURIComponent(date)}`),
    ])
      .then(([classRoster, entries]) => {
        if (!active) return;
        setRoster(classRoster);
        setAttendance(entries);
        setError("");
      })
      .catch((requestError) => { if (active) { setError(requestError.message); setRoster([]); setAttendance([]); } })
      .finally(() => { if (active) setLoadingClass(false); });
    return () => { active = false; };
  }, [classId, date]);

  const setEntry = (studentId, field, value) => {
    setAttendance((current) => current.map((entry) => entry.studentId === studentId ? { ...entry, [field]: value } : entry));
  };

  const saveAttendance = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const result = await apiRequest(`/teacher/classes/${classId}/attendance`, {
        method: "PUT",
        body: { date, entries: attendance.map(({ studentId, status, remarks }) => ({ studentId, status, remarks })) },
      });
      setAttendance((current) => current.map((entry) => ({ ...entry, saved: true })));
      toast(`Attendance saved for ${result.saved} students.`, "success");
      const classRoster = await apiRequest(`/teacher/classes/${classId}/students`);
      setRoster(classRoster);
    } catch (requestError) { toast(requestError.message, "error"); }
    finally { setSaving(false); }
  };

  const exportReport = async () => {
    const selected = classes.find((classroom) => classroom.id === classId);
    try { await downloadCsv(`/teacher/classes/${classId}/export.csv`, `${selected?.section || "class"}-attendance.csv`); }
    catch (requestError) { toast(requestError.message, "error"); }
  };

  const updateRequest = async (request, status) => {
    try {
      await apiRequest(`/teacher/requests/${request.id}`, { method: "PATCH", body: { status } });
      setRequests((current) => current.map((item) => item.id === request.id ? { ...item, status } : item));
      toast("Student request updated.", "success");
    } catch (requestError) { toast(requestError.message, "error"); }
  };

  const selectedClass = classes.find((classroom) => classroom.id === classId);

  if (loadingClasses) return <div className="portal-content"><div className="panel panel-message">Loading assigned classes…</div></div>;
  if (error && !classes.length) return <div className="portal-content"><div className="panel error-panel" role="alert">{error}</div></div>;

  return <main className="portal-content teacher-content fade-in">
    <div className="page-heading"><div><div className="eyebrow">TEACHER WORKSPACE</div><h2>Attendance & classes</h2><p>Only classes assigned to your teacher account are shown here.</p></div></div>
    {error && <div className="inline-error" role="alert">{error}</div>}
    {!classes.length ? <div className="panel empty-panel">No classes are assigned to your account yet. Ask an administrator to assign a class.</div> : <>
      <div className="assigned-class-grid">{classes.map((classroom) => <button key={classroom.id} type="button" className={`assigned-class-card${classId === classroom.id ? " active" : ""}`} onClick={() => setClassId(classroom.id)}><span className="assigned-class-icon">📚</span><span className="assigned-class-copy"><strong>{classroom.name}</strong><small>{classroom.section}</small></span><span className="assigned-class-count"><b>{classroom.studentCount}</b><small>STUDENTS</small></span></button>)}</div>
      {selectedClass && <section className="panel teacher-attendance-panel">
        <div className="panel-heading teacher-tools-heading"><div><h3>{selectedClass.name} <span className="class-section-tag">{selectedClass.section}</span></h3><p>Roster attendance percentages are calculated from the stored class history.</p></div><div className="teacher-toolbar"><label>Attendance date<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><button className="btn btn-secondary" type="button" onClick={exportReport}>⇩ Export CSV</button></div></div>
        {loadingClass ? <div className="panel-message">Loading class roster…</div> : <form onSubmit={saveAttendance}>
          <div className="table-wrap"><table className="portal-table attendance-table"><thead><tr><th>Student</th><th>Attendance</th><th>Today’s status</th><th>Remarks (optional)</th></tr></thead><tbody>
            {roster.map((student) => {
              const entry = attendance.find((item) => item.studentId === student.id);
              return <tr key={student.id}><td><strong>{student.firstName} {student.lastName}</strong><small className="table-subtitle">{student.id} · {student.email}</small></td><td><span className={`attendance-percent${student.attendanceRate < 75 ? " attendance-critical" : student.attendanceRate < 80 ? " attendance-warning" : ""}`}>{student.attendanceRate}%</span></td><td><select className="attendance-status-select" aria-label={`Attendance status for ${student.firstName} ${student.lastName}`} value={entry?.status || "Present"} onChange={(event) => setEntry(student.id, "status", event.target.value)}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></td><td><input className="input attendance-remarks" aria-label={`Remarks for ${student.firstName} ${student.lastName}`} value={entry?.remarks || ""} maxLength="500" onChange={(event) => setEntry(student.id, "remarks", event.target.value)} placeholder="Add a note…" /></td></tr>;
            })}
          </tbody></table></div>
          <div className="attendance-form-footer"><span>Selected date: <strong>{date}</strong> · {attendance.filter((entry) => entry.saved).length ? "Previously saved entries can be edited." : "New day defaults to Present."}</span><button className="btn btn-primary" type="submit" disabled={saving || loadingClass}>{saving ? "Saving…" : "Save attendance"}</button></div>
        </form>}
      </section>}
      <section className="panel admin-table-panel teacher-requests-panel"><div className="panel-heading"><div><h3>Student leave & correction requests</h3><p>Requests from students in your assigned classes.</p></div><span className="subtle-pill">{requests.filter((request) => request.status === "open").length} open</span></div>
        {!requests.length ? <div className="empty-panel">No student requests yet.</div> : <div className="table-wrap"><table className="portal-table"><thead><tr><th>Student</th><th>Class</th><th>Date</th><th>Type & note</th><th>Status</th><th>Action</th></tr></thead><tbody>{requests.map((request) => {
          const classroom = classes.find((item) => item.id === request.classId);
          return <tr key={request.id}><td><strong>{request.studentName}</strong></td><td>{classroom?.section || request.classId}</td><td>{request.date}</td><td><strong>{request.type === "leave" ? "Leave note" : "Correction"}</strong><small className="table-subtitle">{request.message}</small></td><td><span className={`request-status request-${request.status}`}>{request.status}</span></td><td>{request.status === "open" ? <button className="btn btn-secondary btn-sm" onClick={() => updateRequest(request, "reviewed")}>Mark reviewed</button> : request.status === "reviewed" ? <button className="btn btn-primary btn-sm" onClick={() => updateRequest(request, "resolved")}>Resolve</button> : "—"}</td></tr>;
        })}</tbody></table></div>}
      </section>
    </>}
  </main>;
}
