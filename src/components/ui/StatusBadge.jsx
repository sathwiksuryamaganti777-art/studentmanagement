/**
 * StatusBadge — renders a styled pill for student enrollment status.
 *
 * Props:
 *   status {string} - "active" | "inactive" | "probation"
 */
export function StatusBadge({ status }) {
  return (
    <span className={`status status-${status}`}>
      {status}
    </span>
  );
}
