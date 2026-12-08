export const MAJORS   = ["Computer Science", "Data Science", "Software Engineering", "Mathematics", "Cybersecurity"];
export const YEARS    = ["Freshman", "Sophomore", "Junior", "Senior"];
export const STATUSES = ["active", "inactive", "probation"];

export const AVATAR_COLORS = ["#1e40af", "#15803d", "#b45309", "#7c3aed", "#0e7490",
  "#be123c", "#0f766e", "#c2410c", "#4338ca", "#0369a1"];

export function getAvatarColor(id) {
  const num = parseInt(id.replace(/\D/g, "")) || 0;
  return AVATAR_COLORS[num % AVATAR_COLORS.length];
}

export function getGpaClass(gpa) {
  if (gpa >= 3.5) return "gpa-high";
  if (gpa >= 2.5) return "gpa-mid";
  return "gpa-low";
}

export function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function validateForm(data) {
  const errors = {};
  if (!data.firstName?.trim()) errors.firstName = "Required";
  if (!data.lastName?.trim())  errors.lastName  = "Required";
  if (!data.email?.includes("@")) errors.email  = "Valid email required";
  if (!data.major)  errors.major  = "Required";
  if (!data.year)   errors.year   = "Required";
  if (!data.status) errors.status = "Required";
  const gpa = parseFloat(data.gpa);
  if (isNaN(gpa) || gpa < 0 || gpa > 4) errors.gpa = "0.00 – 4.00";
  const credits = parseInt(data.credits);
  if (isNaN(credits) || credits < 0) errors.credits = "Must be ≥ 0";
  return errors;
}

export const EMPTY_FORM = {
  firstName: "", lastName: "", email: "", phone: "",
  major: "", year: "", gpa: "", credits: "", status: "active",
};
