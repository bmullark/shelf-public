import { HTMLAttributes, ReactNode } from 'react';
import { cx } from './cx';
import styles from './Surface.module.css';

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title?: ReactNode;
  action?: ReactNode;
  /** No inner padding, for cards that hold full-bleed rows */
  flush?: boolean;
  /** Hover feedback for clickable cards */
  interactive?: boolean;
  as?: 'section' | 'div' | 'article' | 'li';
}

export const Card = ({ title, action, flush, interactive, as: Tag = 'section', className, children, ...rest }: CardProps) => (
  <Tag className={cx(styles.card, flush && styles.flush, interactive && styles.interactive, className)} {...rest}>
    {(title || action) && (
      <div className={styles.cardHeader}>
        {title && <h2 className={styles.cardTitle}>{title}</h2>}
        {action}
      </div>
    )}
    {children}
  </Tag>
);
