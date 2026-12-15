/** The id of a Mongo ref, whether the API sent it as an id or populated it. */
export const idOf = (ref: unknown): string | null => {
  if (!ref) return null;
  if (typeof ref === 'string') return ref;
  return (ref as { _id?: string })._id ?? null;
};
