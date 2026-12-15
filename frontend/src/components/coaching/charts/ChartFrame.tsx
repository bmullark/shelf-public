import { useState, type ReactNode } from 'react';
import { Card, uiStyles as ui } from '../../ui';
import styles from './Charts.module.css';

interface ChartFrameProps {
  title: string;
  subtitle?: string;
  controls?: ReactNode;
  chart: ReactNode;
  table: ReactNode;
}

/** Card with a title, a row of filters above the plot, and a chart/table toggle. */
export const ChartFrame = ({ title, subtitle, controls, chart, table }: ChartFrameProps) => {
  const [showTable, setShowTable] = useState(false);
  return (
    <Card
      title={title}
      action={
        <button type="button" className={ui.linkButton} aria-pressed={showTable} onClick={() => setShowTable((v) => !v)}>
          {showTable ? 'Show chart' : 'Show table'}
        </button>
      }
    >
      {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
      {controls && <div className={styles.controls}>{controls}</div>}
      {showTable ? <div className={styles.tableWrap}>{table}</div> : chart}
    </Card>
  );
};
