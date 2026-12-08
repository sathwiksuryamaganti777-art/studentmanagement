import { AVATAR_COLORS } from "../../constants/data";

/**
 * Avatar — displays colored initials for a student.
 * Color is derived deterministically from the student ID.
 *
 * Props:
 *   student {Object} - must have id, firstName, lastName
 *   size    {string} - "" | "sm"  (applies .avatar-sm class)
 */
export function Avatar({ student, size = "" }) {
  const initials = `${student.firstName[0]}${student.lastName[0]}`;
  const color =
    AVATAR_COLORS[parseInt(student.id.replace(/\D/g, "")) % AVATAR_COLORS.length];

  return (
    <div
      className={`avatar${size === "sm" ? " avatar-sm" : ""}`}
      style={{ background: color }}
    >
      {initials}
    </div>
  );
}
