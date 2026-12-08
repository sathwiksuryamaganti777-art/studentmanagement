// ─── FORM VALIDATION ────────────────────────────────────────────────────────

/**
 * Validates student form data.
 * @param {Object} data - Form field values
 * @returns {Object} errors - Map of field name → error message
 */
export function validateStudentForm(data) {
  const errors = {};

  if (!data.firstName?.trim()) errors.firstName = "Required";
  if (!data.lastName?.trim()) errors.lastName = "Required";

  if (!data.email?.trim()) {
    errors.email = "Required";
  } else if (!data.email.includes("@") || !data.email.includes(".")) {
    errors.email = "Valid email required";
  }

  if (!data.major) errors.major = "Required";
  if (!data.year) errors.year = "Required";
  if (!data.status) errors.status = "Required";

  const gpa = parseFloat(data.gpa);
  if (data.gpa === "" || isNaN(gpa)) {
    errors.gpa = "Required";
  } else if (gpa < 0 || gpa > 4) {
    errors.gpa = "Must be between 0.00 and 4.00";
  }

  const credits = parseInt(data.credits);
  if (data.credits === "" || isNaN(credits)) {
    errors.credits = "Required";
  } else if (credits < 0) {
    errors.credits = "Must be ≥ 0";
  }

  return errors;
}

/**
 * Generates a new student ID based on current count.
 * @param {number} count
 * @returns {string}
 */
export function generateStudentId(count) {
  return `STU-${String(count + 1).padStart(3, "0")}`;
}
