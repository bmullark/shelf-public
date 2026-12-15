import { ReactNode } from 'react';
import { Button } from './Button';
import { cx } from './cx';
import styles from './Surface.module.css';

interface EmptyStateProps {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}

export const EmptyState = ({ title, children, action }: EmptyStateProps) => (
  <div className={styles.empty}>
    <h3 className={styles.emptyTitle}>{title}</h3>
    {children && <div>{children}</div>}
    {action}
  </div>
);

export const Spinner = ({ label = 'Loading' }: { label?: string }) => (
  <span className={styles.spinner} role="status" aria-label={label} />
);

export const LoadingState = ({ message = 'Loading…' }: { message?: string }) => (
  <div className={styles.state}>
    <Spinner label={message} />
    <p>{message}</p>
  </div>
);

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorState = ({ message = 'Something went wrong.', onRetry }: ErrorStateProps) => (
  <div className={cx(styles.state, styles.error)} role="alert">
    <p>{message}</p>
    {onRetry && (
      <Button variant="secondary" size="sm" onClick={onRetry}>
        Try again
      </Button>
    )}
  </div>
);
