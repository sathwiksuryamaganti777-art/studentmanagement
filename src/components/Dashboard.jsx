import { useMemo } from "react";
import { GpaDisplay } from "./ui/GpaDisplay";
import { YEARS } from "../constants/data";

/**
 * StatCard — individual summary metric card.
 */
function StatCard({ value, label, sub, color }) {
  return (
    <div className="stat-card">
      <div className="stat-card-value" style={{ color: color || "var(--ink)" }}>
        {value}
      </div>
      <div className="stat-card-label">{label}</div>
      {sub && <div className="stat-card-sub">{sub}</div>}
    </div>
  );
}

/**
 * Dashboard — summary statistics and GPA distribution chart.
 *
 * Props:
 *   students {Array} - Full list of student objects
 */
export function Dashboard({ students }) {
  const stats = useMemo(() => {
    const active = students.filter((s) => s.status === "active").length;
    const probation = students.filter((s) => s.status === "probation").length;
    const avgGpa =
      students.length
        ? (students.reduce((sum, s) => sum + s.gpa, 0) / students.length).toFixed(2)
        : "—";

    const byMajor = students.reduce((acc, s) => {
      acc[s.major] = (acc[s.major] || 0) + 1;
      return acc;
    }, {});
    const topMajor = Object.entries(byMajor).sort((a, b) => b[1] - a[1])[0];

    return { total: students.length, active, probation, avgGpa, topMajor };
  }, [students]);

  // Per-year average GPA for the bar chart
  const yearStats = useMemo(() =>
    YEARS.map((year) => {
      const group = students.filter((s) => s.year === year);
      const avg = group.length
        ? group.reduce((sum, s) => sum + s.gpa, 0) / group.length
        : 0;
      return { year, avg, count: group.length };
    }),
    [students]
  );

  return (
    <div className="fade-in">
      {/* Summary Cards */}
      <div className="dashboard-grid">
        <StatCard value={stats.total} label="Total Students" sub="All enrolled" />
        <StatCard
          value={stats.active}
          label="Active"
          sub="Currently enrolled"
          color="var(--accent2)"
        />
        <StatCard
          value={stats.probation}
          label="On Probation"
          sub="Need support"
          color="var(--accent)"
        />
        <StatCard value={stats.avgGpa} label="Average GPA" sub="Across all students" />
        {stats.topMajor && (
          <StatCard
            value={stats.topMajor[1]}
            label={stats.topMajor[0]}
            sub="Most popular major"
            color="var(--accent)"
          />
        )}
      </div>

      {/* GPA Distribution by Year */}
      <div className="card">
        <div className="card-header">
          <h2>GPA Distribution by Year</h2>
        </div>
        <div className="card-body">
          {yearStats.map(({ year, avg, count }) => {
            const pct = (avg / 4) * 100;
            const barColor =
              avg >= 3.5
                ? "var(--accent2)"
                : avg >= 2.5
                ? "var(--accent)"
                : "var(--error)";
            return (
              <div key={year} style={{ marginBottom: "1.2rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.78rem",
                    marginBottom: "0.35rem",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontFamily: "'Syne', sans-serif", fontWeight: 600 }}>
                    {year}
                  </span>
                  <span style={{ display: "flex", gap: "1rem", color: "var(--muted)" }}>
                    <span>{count} student{count !== 1 ? "s" : ""}</span>
                    <GpaDisplay gpa={avg} />
                  </span>
                </div>
                <div
                  style={{
                    background: "var(--cream)",
                    borderRadius: 2,
                    height: 12,
                    border: "1px solid var(--border)",
                  }}
                >
                  <div
                    style={{
                      background: barColor,
                      height: "100%",
                      width: `${pct}%`,
                      borderRadius: 2,
                      transition: "width 0.6s ease",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Major Breakdown */}
      <div className="card" style={{ marginTop: "1rem" }}>
        <div className="card-header">
          <h2>Students by Major</h2>
        </div>
        <div className="card-body">
          {Object.entries(
            students.reduce((acc, s) => {
              acc[s.major] = (acc[s.major] || 0) + 1;
              return acc;
            }, {})
          )
            .sort((a, b) => b[1] - a[1])
            .map(([major, count]) => (
              <div
                key={major}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.55rem 0",
                  borderBottom: "1px solid var(--cream)",
                  fontSize: "0.82rem",
                }}
              >
                <span>{major}</span>
                <span
                  style={{
                    fontFamily: "'DM Serif Display', serif",
                    fontSize: "1.1rem",
                    color: "var(--accent)",
                  }}
                >
                  {count}
                </span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
