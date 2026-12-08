import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../../utils/api";
import { getLocalDateString } from "../../utils/helpers";

export function StudentPortal({ toast }) {
  const [profile, setProfile] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ classId: "", date: getLocalDateString(), type: "leave", message: "" });
  const [submitting, setSubmitting] = useState(false);

  const refresh = useCallback(async () => {
    const [student, history, studentRequests] = await Promise.all([
      apiRequest("/student/profile"),
      apiRequest("/student/attendance"),
      apiRequest("/student/requests"),
    ]);
    setProfile(student);
    setAttendance(history);
    setRequests(studentRequests);
    setForm((current) => ({ ...current, classId: current.classId || student.classDetails[0]?.id || "" }));
  }, []);

  useEffect(() => {
    refresh()
      .catch((requestError) => { setError(requestError.message); toast(requestError.message, "error"); })
      .finally(() => setLoading(false));
  }, [refresh, toast]);

  const submitRequest = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest("/student/requests", { method: "POST", body: form });
      toast("Your request was sent to your class teacher.", "success");
      setForm((current) => ({ ...current, message: "" }));
      await refresh();
    } catch (requestError) { toast(requestError.message, "error"); }
    finally { setSubmitting(false); }
  };

  if (loading) return <div className="portal-content"><div className="panel panel-message">Loading your profile and attendance…</div></div>;
  if (error || !profile) return <div className="portal-content"><div className="panel error-panel" role="alert">{error || "Profile unavailable."}<button className="btn btn-secondary btn-sm" onClick={() => refresh().catch((requestError) => { setError(requestError.message); toast(requestError.message, "error"); })}>Retry</button></div></div>;

  const rate = profile.overallAttendanceRate;
  const alertState = rate < 75 ? "critical" : rate < 80 ? "warning" : "good";
  const summary = attendance.reduce((counts, record) => {
    if (record.status === "Present" || record.status === "Late") counts.attended += 1;
    if (record.status === "Absent") counts.absent += 1;
    return counts;
  }, { attended: 0, absent: 0 });

  return <main className="portal-content student-content fade-in">
    <div className="page-heading"><div><div className="eyebrow">STUDENT WORKSPACE</div><h2>My attendance & profile</h2><p>Your information, enrolled classes, and attendance history.</p></div><span className="private-tag">🔒 PRIVATE ACCOUNT</span></div>
    <section className={`attendance-alert attendance-alert-${alertState}`} role="status"><span className="attendance-alert-icon">{alertState === "critical" ? "⚠️" : alertState === "warning" ? "🔔" : "✅"}</span><div><strong>{alertState === "critical" ? "Critical attendance alert" : alertState === "warning" ? "Attendance needs attention" : "Attendance is on track"}</strong><p>{alertState === "critical" ? "Your attendance is below 75%. Please contact your teacher to discuss support." : alertState === "warning" ? "Your attendance is below 80%. Keep track of missed classes and contact your teacher if needed." : "Your attendance is currently at or above 80%."}</p></div><b>{rate}%</b></section>
    <section className="student-profile-card panel">
      <div className="student-profile-header"><div className="student-profile-avatar">{profile.firstName[0]}{profile.lastName[0]}</div><div><div className="eyebrow">STUDENT PROFILE</div><h3>{profile.firstName} {profile.lastName}</h3><p>{profile.id} · {profile.major} · {profile.year}</p></div><span className={`badge badge-${profile.status}`}>{profile.status}</span></div>
      <div className="student-profile-details"><div><small>Email</small><strong>{profile.email}</strong></div><div><small>Phone</small><strong>{profile.phone || "—"}</strong></div><div><small>GPA</small><strong>{Number(profile.gpa).toFixed(2)}</strong></div><div><small>Credits</small><strong>{profile.credits}</strong></div></div>
    </section>
    <div className="metric-grid student-attendance-metrics">
      <article className="metric-card"><span className="metric-icon purple">📈</span><div><strong>{rate}%</strong><span>Overall attendance</span></div></article>
      <article className="metric-card"><span className="metric-icon green">✅</span><div><strong>{summary.attended}</strong><span>Present or late records</span></div></article>
      <article className="metric-card"><span className="metric-icon amber">📅</span><div><strong>{summary.absent}</strong><span>Absences recorded</span></div></article>
      <article className="metric-card"><span className="metric-icon blue">🏫</span><div><strong>{profile.classDetails.length}</strong><span>Enrolled classes</span></div></article>
    </div>
    <section className="panel student-classes-panel"><div className="panel-heading"><div><h3>My classes</h3><p>Your enrolled classes and assigned teachers.</p></div></div>
      {!profile.classDetails.length ? <div className="empty-panel">You are not enrolled in a class yet.</div> : <div className="student-class-list">{profile.classDetails.map((classroom) => <article className="student-class-row" key={classroom.id}><span className="student-class-icon">📘</span><span className="student-class-name"><strong>{classroom.name}</strong><small>{classroom.section} · Teacher: {classroom.teacher}</small></span><span className={`attendance-percent${classroom.attendanceRate < 75 ? " attendance-critical" : classroom.attendanceRate < 80 ? " attendance-warning" : ""}`}>{classroom.attendanceRate}%</span><small className="class-rate-caption">attendance</small></article>)}</div>}
    </section>
    <section className="panel student-history-panel"><div className="panel-heading"><div><h3>Attendance history</h3><p>Date-wise status for your enrolled classes. Excused records are excluded from attendance rate.</p></div></div>
      {!attendance.length ? <div className="empty-panel">No attendance records have been added.</div> : <div className="table-wrap"><table className="portal-table"><thead><tr><th>Date</th><th>Class</th><th>Status</th><th>Teacher note</th></tr></thead><tbody>{attendance.map((record) => <tr key={record.id}><td>{record.date}</td><td>{record.className}</td><td><span className={`attendance-status status-${record.status.toLowerCase()}`}>{record.status}</span></td><td>{record.remarks || "—"}</td></tr>)}</tbody></table></div>}
    </section>
    <div className="student-request-grid">
      <section className="panel student-request-form"><div className="panel-heading"><div><h3>Send a leave or correction request</h3><p>Your request is visible to the teacher for the selected class.</p></div></div>
        {!profile.classDetails.length ? <div className="empty-panel">You need an enrolled class to send a request.</div> : <form className="student-request-body" onSubmit={submitRequest}>
          <label>Class<select value={form.classId} onChange={(event) => setForm((current) => ({ ...current, classId: event.target.value }))} required>{profile.classDetails.map((classroom) => <option value={classroom.id} key={classroom.id}>{classroom.name} · {classroom.section}</option>)}</select></label>
          <label>Date<input className="input" type="date" value={form.date} onChange={(event) => setForm((current) => ({ ...current, date: event.target.value }))} required /></label>
          <label>Request type<select value={form.type} onChange={(event) => setForm((current) => ({ ...current, type: event.target.value }))}><option value="leave">Absence / leave note</option><option value="correction">Attendance correction</option></select></label>
          <label>Message<textarea value={form.message} onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))} maxLength="1000" required placeholder="Add context for your teacher…" /></label>
          <button className="btn btn-primary" type="submit" disabled={submitting}>{submitting ? "Sending…" : "Send request"}</button>
        </form>}
      </section>
      <section className="panel student-request-history"><div className="panel-heading"><div><h3>My requests</h3><p>Follow the status of your submitted notes.</p></div></div>
        {!requests.length ? <div className="empty-panel">You have not sent a request.</div> : <div className="student-request-list">{requests.map((request) => <article key={request.id}><div><strong>{request.type === "leave" ? "Leave note" : "Correction request"}</strong><small>{request.date} · {profile.classDetails.find((classroom) => classroom.id === request.classId)?.section}</small></div><span className={`request-status request-${request.status}`}>{request.status}</span><p>{request.message}</p></article>)}</div>}
      </section>
    </div>
    <p className="student-privacy-note">This account can only read its own profile, attendance, and requests.</p>
  </main>;
}
