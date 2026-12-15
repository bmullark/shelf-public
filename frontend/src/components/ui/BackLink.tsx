import { MouseEvent, ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { cx } from './cx';
import styles from './Surface.module.css';

interface BackLinkProps {
  /** Where to go when there's no page to go back to (opened from a link, a refresh, a new tab). */
  fallback: string;
  /** Names the fallback page, e.g. "Lists". Shown only when going there instead of back. */
  fallbackLabel: ReactNode;
  className?: string;
}

/**
 * "‹ Back" to the page the user came from, like the browser's back button. When the page was
 * opened directly there's nothing to go back to, so it becomes "‹ Lists" (the fallback).
 * Modified clicks (new tab) always open the fallback.
 */
export const BackLink = ({ fallback, fallbackLabel, className }: BackLinkProps) => {
  const navigate = useNavigate();
  const canGoBack = useLocation().key !== 'default';

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!canGoBack || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(-1);
  };

  return (
    <Link to={fallback} onClick={onClick} className={cx(styles.backLink, className)}>
      <ChevronLeft size={16} aria-hidden />
      {canGoBack ? 'Back' : fallbackLabel}
    </Link>
  );
};
