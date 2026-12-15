import styles from './Charts.module.css';

interface DataTableProps {
  caption: string;
  columns: string[];
  rows: (string | number)[][];
}

/** Accessible table view of a chart's data. */
export const DataTable = ({ caption, columns, rows }: DataTableProps) => (
  <table className={styles.table}>
    <caption className={styles.srOnly}>{caption}</caption>
    <thead>
      <tr>
        {columns.map((c) => (
          <th key={c} scope="col">
            {c}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((row, i) => (
        <tr key={i}>
          {row.map((cell, j) => (
            <td key={j}>{cell}</td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);
