import type { SessionSetLog } from '@indy-kitty/shared';
import styles from './Session.module.css';

const cell = (v: number | null, unit = '') => (v === null || v === undefined ? '—' : `${v}${unit}`);

export const SetsTable = ({ name, sets }: { name: string; sets: SessionSetLog[] }) => (
  <table className={styles.sets}>
    <caption className={styles.srOnly}>Sets logged for {name}</caption>
    <thead>
      <tr>
        <th scope="col">Set</th>
        <th scope="col">Weight</th>
        <th scope="col">Reps</th>
        <th scope="col">RPE</th>
      </tr>
    </thead>
    <tbody>
      {sets.map((s) => (
        <tr key={s.setNumber} className={s.completed ? undefined : styles.setIncomplete}>
          <td>{s.setNumber}</td>
          <td>{cell(s.weight, ' kg')}</td>
          <td>{cell(s.reps)}</td>
          <td>{cell(s.rpe)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);
