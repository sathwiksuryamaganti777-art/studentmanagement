import { StudentForm } from "../StudentForm";

/**
 * StudentModal — modal wrapper for the Add / Edit student form.
 *
 * Props:
 *   mode       {string}    - "add" | "edit"
 *   student    {Object}    - Current student data (edit mode only)
 *   onSubmit   {Function}  - Called with validated form data
 *   onClose    {Function}  - Closes the modal
 *   submitting {boolean}
 */
export function StudentModal({ mode, student, onSubmit, onClose, submitting }) {
  const title =
    mode === "add"
      ? "Add New Student"
      : `Edit — ${student?.firstName} ${student?.lastName}`;

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="modal fade-in">
        <div className="modal-header">
          <h2>{title}</h2>
          <button
            className="btn btn-sm"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close modal"
          >
            ✕
          </button>
        </div>
        <div className="modal-body">
          <StudentForm
            initial={mode === "edit" ? student : null}
            onSubmit={onSubmit}
            onCancel={onClose}
            submitting={submitting}
          />
        </div>
      </div>
    </div>
  );
}
