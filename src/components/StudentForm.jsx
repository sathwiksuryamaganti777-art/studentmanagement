import { useState } from "react";
import { MAJORS, YEARS, STATUSES, EMPTY_FORM, validateForm } from "../utils/helpers";

function Field({ name, label, type = "text", opts, form, errors, touched, set, submitting }) {
  return (
    <div className="form-group">
      <label htmlFor={name}>{label}</label>
      {opts ? (
        <select
          id={name}
          className={errors[name] && touched[name] ? "error" : ""}
          value={form[name]}
          onChange={(e) => set(name, e.target.value)}
          disabled={submitting}
        >
          <option value="">Select…</option>
          {opts.map((option) => <option key={option}>{option}</option>)}
        </select>
      ) : (
        <input
          id={name}
          type={type}
          className={`input${errors[name] && touched[name] ? " error" : ""}`}
          value={form[name]}
          onChange={(e) => set(name, e.target.value)}
          disabled={submitting}
        />
      )}
      {errors[name] && touched[name] && (
        <span className="field-error">{errors[name]}</span>
      )}
    </div>
  );
}

/**
 * StudentForm — controlled form for adding or editing a student.
 *
 * Props:
 *   initial    {Object|null} - Existing data for edit; null for add
 *   onSubmit   {Function}    - Called with valid form data
 *   onCancel   {Function}    - Closes the form
 *   submitting {boolean}     - Shows saving state
 */
export function StudentForm({ initial, onSubmit, onCancel, submitting }) {
  const [form, setForm] = useState(() =>
    initial
      ? { ...initial, gpa: String(initial.gpa), credits: String(initial.credits) }
      : EMPTY_FORM
  );
  const [errors,  setErrors]  = useState({});
  const [touched, setTouched] = useState({});

  const set = (field, value) => {
    setForm((f) => ({ ...f, [field]: value }));
    setTouched((t) => ({ ...t, [field]: true }));
    setErrors((e) => { const n = { ...e }; delete n[field]; return n; });
  };

  const handleSubmit = () => {
    const errs = validateForm(form);
    if (Object.keys(errs).length) {
      setErrors(errs);
      setTouched(Object.fromEntries(Object.keys(errs).map((k) => [k, true])));
      return;
    }
    onSubmit({ ...form, gpa: parseFloat(form.gpa), credits: parseInt(form.credits) });
  };

  const fieldProps = { form, errors, touched, set, submitting };

  return (
    <>
      <div className="form-grid">
        <Field {...fieldProps} name="firstName" label="First Name" />
        <Field {...fieldProps} name="lastName" label="Last Name" />
        <Field {...fieldProps} name="email" label="Email" type="email" />
        <Field {...fieldProps} name="phone" label="Phone" />
        <Field {...fieldProps} name="major" label="Major" opts={MAJORS} />
        <Field {...fieldProps} name="year" label="Year" opts={YEARS} />
        <Field {...fieldProps} name="gpa" label="GPA (0–4)" />
        <Field {...fieldProps} name="credits" label="Credits" />
        <Field {...fieldProps} name="status" label="Status" opts={STATUSES} />
      </div>
      <div className="modal-footer">
        <button className="btn btn-secondary" onClick={onCancel} disabled={submitting}>Cancel</button>
        <button className="btn btn-primary"   onClick={handleSubmit} disabled={submitting}>
          {submitting ? "Saving…" : initial ? "Save Changes" : "Add Student"}
        </button>
      </div>
    </>
  );
}
