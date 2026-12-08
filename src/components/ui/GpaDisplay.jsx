/**
 * GpaDisplay — renders GPA with color coding.
 *   ≥ 3.5 → green (high)
 *   ≥ 2.5 → orange (mid)
 *   < 2.5 → red (low)
 *
 * Props:
 *   gpa {number}
 */
export function GpaDisplay({ gpa }) {
  const cls =
    gpa >= 3.5 ? "gpa-high" : gpa >= 2.5 ? "gpa-mid" : "gpa-low";
  return <span className={`gpa ${cls}`}>{Number(gpa).toFixed(2)}</span>;
}
