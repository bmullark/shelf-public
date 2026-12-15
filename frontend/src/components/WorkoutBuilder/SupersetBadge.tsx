import styles from './SupersetBadge.module.css';

interface SupersetBadgeProps {
  group?: number;
}

export const SupersetBadge = ({ group }: SupersetBadgeProps) => (
  <span className={styles.badge}>SS{group}</span>
);
