import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';

const CHORD_MS = 1200;

/** Path for a `g` + key chord, or null. */
export const chordTarget = (prev: string | null, key: string, targets: Record<string, string>): string | null =>
  prev === 'g' ? targets[key] ?? null : null;

const isTyping = (target: EventTarget | null): boolean => {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
};

interface ShortcutHandlers {
  targets: Record<string, string>;
  onPalette: () => void;
  onHelp: () => void;
}

/** ⌘K / Ctrl K opens the palette anywhere; `g x` jumps and `?` shows help outside text fields. */
export function useShortcuts({ targets, onPalette, onHelp }: ShortcutHandlers) {
  const navigate = useNavigate();
  const last = useRef<{ key: string; at: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onPalette();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return;
      if (e.key === '?') {
        onHelp();
        return;
      }
      const prev = last.current && Date.now() - last.current.at < CHORD_MS ? last.current.key : null;
      const to = chordTarget(prev, e.key.toLowerCase(), targets);
      last.current = { key: e.key.toLowerCase(), at: Date.now() };
      if (to) {
        last.current = null;
        navigate(to);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navigate, targets, onPalette, onHelp]);
}
