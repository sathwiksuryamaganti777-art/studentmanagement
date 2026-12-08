// ─── STUDENTS REDUCER ───────────────────────────────────────────────────────
// Manages all student state updates immutably.

export const ACTION_TYPES = {
  SET_STUDENTS: "SET_STUDENTS",
  ADD_STUDENT: "ADD_STUDENT",
  UPDATE_STUDENT: "UPDATE_STUDENT",
  DELETE_STUDENT: "DELETE_STUDENT",
};

/**
 * @param {Array} state - Current list of students
 * @param {{ type: string, payload?: any, id?: string }} action
 * @returns {Array}
 */
export function studentsReducer(state, action) {
  switch (action.type) {
    case ACTION_TYPES.SET_STUDENTS:
      return action.payload;

    case ACTION_TYPES.ADD_STUDENT:
      return [action.payload, ...state];

    case ACTION_TYPES.UPDATE_STUDENT:
      return state.map((s) =>
        s.id === action.payload.id ? { ...s, ...action.payload } : s
      );

    case ACTION_TYPES.DELETE_STUDENT:
      return state.filter((s) => s.id !== action.id);

    default:
      return state;
  }
}
