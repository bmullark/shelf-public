import { useState, type ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cx } from '../ui';
import styles from './Sidebar.module.css';

interface CollapsibleGroupProps {
  label: ReactNode;
  icon?: ReactNode;
  count?: number;
  defaultOpen?: boolean;
  children: ReactNode;
}

/** A sidebar row that expands to nested links. */
export const CollapsibleGroup = ({ label, icon, count, defaultOpen = false, children }: CollapsibleGroupProps) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button type="button" className={styles.link} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className={cx(styles.icon, styles.chevron, open && styles.chevronOpen)}>
          <ChevronRight size={14} />
        </span>
        {icon && <span className={styles.icon}>{icon}</span>}
        <span className={styles.label}>{label}</span>
        {count !== undefined && <span className={styles.trailing}>{count}</span>}
      </button>
      {open && <div className={styles.nestedList}>{children}</div>}
    </div>
  );
};
