import { Modal } from '../ui';
import type { NavItem } from './navItems';
import styles from './AppShell.module.css';

/** `?`: the keyboard cheat-sheet. */
export const ShortcutsHelp = ({ open, onClose, items }: { open: boolean; onClose: () => void; items: NavItem[] }) => {
  const rows: [string[], string][] = [
    [['⌘', 'K'], 'Jump to a page, list or group'],
    ...items.filter((i) => i.jump).map((i): [string[], string] => [['g', i.jump as string], i.label]),
    [['?'], 'Show these shortcuts'],
  ];
  return (
    <Modal open={open} onClose={onClose} title="Keyboard shortcuts" size="sm">
      <dl className={styles.shortcuts}>
        {rows.map(([keys, label]) => (
          <div key={label} className={styles.shortcutRow}>
            <dt>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </dt>
            <dd>{label}</dd>
          </div>
        ))}
      </dl>
    </Modal>
  );
};
