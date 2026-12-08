/**
 * Toast — renders a stack of transient notification messages.
 *
 * Props:
 *   toasts {Array<{ id, msg, type }>}
 *     type: "success" | "error" | "info"
 */
export function Toast({ toasts }) {
  const icon = { success: "✓", error: "✕", info: "ℹ" };

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{icon[t.type] ?? "ℹ"}</span>
          {t.msg}
        </div>
      ))}
    </div>
  );
}
