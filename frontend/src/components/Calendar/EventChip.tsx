import { forwardRef, type ButtonHTMLAttributes } from 'react';
import styles from './EventChip.module.css';

export type CalendarItemKind = 'event' | 'project' | 'list' | 'task';

export interface EventChipProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'color'> {
  label: string;
  kind: CalendarItemKind;
  /** Background colour (from the list's colour index); tasks fall back to a dot. */
  color?: string;
  timeLabel?: string;
}

const KIND_MARK: Record<CalendarItemKind, string> = {
  event: '●',
  project: '◆',
  list: '●',
  task: '○',
};

export const EventChip = forwardRef<HTMLButtonElement, EventChipProps>(({ label, kind, color, timeLabel, className, ...rest }, ref) => (
  <button
    ref={ref}
    type="button"
    className={[styles.chip, styles[kind], className].filter(Boolean).join(' ')}
    style={color ? { backgroundColor: `color-mix(in srgb, ${color} 22%, var(--surface))`, borderLeft: `3px solid ${color}` } : undefined}
    title={timeLabel ? `${timeLabel} · ${label}` : label}
    {...rest}
  >
    <span className={styles.mark} aria-hidden>{KIND_MARK[kind]}</span>
    {timeLabel && <span className={styles.time}>{timeLabel}</span>}
    <span className={styles.label}>{label}</span>
  </button>
));
EventChip.displayName = 'EventChip';
