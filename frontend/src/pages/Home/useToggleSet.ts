import { useCallback, useState } from 'react';

/** A set of open ids (expanded accordions) with a toggle. */
export const useToggleSet = () => {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = useCallback((id: string) => {
    setOpen((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);
  return { open, toggle };
};
