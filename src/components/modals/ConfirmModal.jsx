/**
 * ConfirmModal — destructive action confirmation dialog.
 *
 * Props:
 *   student    {Object}    - Student to be deleted
 *   onConfirm  {Function}  - Proceeds with deletion
 *   onCancel   {Function}  - Dismisses the dialog
 *   loading    {boolean}   - Shows "Deleting…" state
 */
export function ConfirmModal({ student, onConfirm, onCancel, loading }) {
  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
      role="alertdialog"
      aria-modal="true"
      aria-label="Confirm deletion"
    >
      <div className="modal fade-in">
        <div className="modal-header">
          <h2>Confirm Deletion</h2>
          <button className="btn btn-sm" onClick={onCancel} aria-label="Cancel">✕</button>
        </div>

        <div className="modal-body" style={{ textAlign: "center", padding: "2rem" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "0.5rem" }}>🗑</div>
          <strong>
            Delete {student.firstName} {student.lastName}?
          </strong>
          <p style={{ color: "var(--muted)", fontSize: "0.82rem", marginTop: "0.4rem" }}>
            This action cannot be undone. All data for{" "}
            <strong>{student.id}</strong> will be permanently removed.
          </p>
        </div>

        <div className="modal-footer">
          <button className="btn" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? "Deleting…" : "Yes, Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
