/**
 * Puts server-side validation errors ({ details: [{ field, message }] }) onto the matching form fields.
 * Returns true if at least one field error was applied.
 */
export function applyServerErrors(err, setError, fields) {
  const details = (err.details || []).filter((d) => fields.includes(d.field));
  details.forEach((d) => setError(d.field, { type: 'server', message: d.message }));
  return details.length > 0;
}

/** Turns "" from an empty <select> into null, which the API reads as "none". */
export const emptyToNull = (value) => (value === '' || value === undefined ? null : value);
