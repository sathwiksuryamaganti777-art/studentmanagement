import { useState, useCallback } from "react";

/**
 * useAsync — wraps any async function with loading / error / data state.
 *
 * @param {Function} asyncFn - The async function to wrap
 * @returns {{ loading, error, data, execute }}
 *
 * @example
 * const { loading, error, execute } = useAsync(fetchStudents);
 * useEffect(() => { execute(seedData).then(data => dispatch(...)); }, []);
 */
export function useAsync(asyncFn) {
  const [state, setState] = useState({
    loading: false,
    error: null,
    data: null,
  });

  const execute = useCallback(
    (...args) => {
      setState({ loading: true, error: null, data: null });
      return asyncFn(...args)
        .then((data) => {
          setState({ loading: false, error: null, data });
          return data;
        })
        .catch((err) => {
          setState({ loading: false, error: err.message, data: null });
          throw err;
        });
    },
    [asyncFn]
  );

  return { ...state, execute };
}
