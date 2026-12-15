import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { cx } from '../ui';
import { searchCommands } from './commandSearch';
import { useCommandItems } from './useCommandItems';
import styles from './CommandPalette.module.css';

/** ⌘K: type to jump to a page, list or group; ↑↓ to move, Enter to go. */
export const CommandPalette = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const navigate = useNavigate();
  const commands = useCommandItems();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const results = searchCommands(commands, query);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  if (!open) return null;

  const go = (index: number) => {
    const target = results[index];
    if (!target) return;
    onClose();
    navigate(target.to);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') setActive((a) => Math.min(a + 1, results.length - 1));
    else if (e.key === 'ArrowUp') setActive((a) => Math.max(a - 1, 0));
    else if (e.key === 'Enter') go(active);
    else if (e.key === 'Escape') onClose();
    else return;
    e.preventDefault();
  };

  return createPortal(
    <div className={styles.scrim} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={styles.panel} role="dialog" aria-modal="true" aria-label="Jump to">
        <div className={styles.inputRow}>
          <Search size={16} />
          <input
            ref={inputRef}
            className={styles.input}
            value={query}
            placeholder="Jump to a page, list or group…"
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded
            aria-controls="command-results"
            aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
          />
        </div>
        <ul id="command-results" className={styles.results} role="listbox">
          {results.length === 0 && <li className={styles.empty}>Nothing matches “{query}”</li>}
          {results.map((r, i) => (
            <li
              key={r.id}
              id={`cmd-${r.id}`}
              role="option"
              aria-selected={i === active}
              className={cx(styles.result, i === active && styles.activeResult)}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault();
                go(i);
              }}
            >
              <span className={styles.resultLabel}>{r.label}</span>
              <span className={styles.hint}>{r.hint}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
};
