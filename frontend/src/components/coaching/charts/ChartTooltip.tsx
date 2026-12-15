import type { TooltipProps } from 'recharts';
import styles from './Charts.module.css';

interface ChartTooltipProps extends TooltipProps<number, string> {
  formatLabel: (label: string) => string;
  formatValue?: (value: number) => string;
  /** Several labelled values from the hovered datum (e.g. weight + reps). */
  formatRows?: (datum: Record<string, unknown>) => { label: string; value: string }[];
}

export const ChartTooltip = ({ active, payload, label, formatLabel, formatValue, formatRows }: ChartTooltipProps) => {
  if (!active || !payload?.length) return null;
  const rows = formatRows
    ? formatRows(payload[0].payload as Record<string, unknown>)
    : [{ label: '', value: formatValue ? formatValue(Number(payload[0].value)) : String(payload[0].value) }];
  return (
    <div className={styles.tooltip}>
      <div className={styles.tooltipLabel}>{formatLabel(String(label))}</div>
      {rows.map((row) => (
        <div key={row.label} className={styles.tooltipValue}>
          <span className={styles.swatch} aria-hidden />
          {row.label && <span className={styles.tooltipRowLabel}>{row.label}</span>}
          {row.value}
        </div>
      ))}
    </div>
  );
};
