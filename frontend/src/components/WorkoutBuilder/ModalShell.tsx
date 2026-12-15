import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import styles from './ModalShell.module.css';

interface ModalShellProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}

/** Reusable overlay + panel with a titled header, shared by the builder modals. */
export const ModalShell = ({ title, onClose, children, footer }: ModalShellProps) => (
  <div className={styles.overlay} onClick={onClose}>
    <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
      <div className={styles.header}>
        <h2 className={styles.title}>{title}</h2>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <X size={22} />
        </button>
      </div>
      <div className={styles.body}>{children}</div>
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  </div>
);
