import { CHEER_EMOJIS, type CheerEmoji } from '@indy-kitty/shared';
import { cx } from '../ui';
import styles from './Circle.module.css';

interface CheerButtonsProps {
  /** What the cheer is for, read out with each emoji ("Cheer Sam's day 👏"). */
  label: string;
  /** The emoji you already sent; another click changes it. */
  selected?: CheerEmoji | null;
  onCheer: (emoji: CheerEmoji) => void;
}

/** One-click cheers: 👏 🔥 💪 ❤️ 🎉. */
export const CheerButtons = ({ label, selected, onCheer }: CheerButtonsProps) => (
  <div className={styles.cheers} role="group" aria-label={label}>
    {CHEER_EMOJIS.map((emoji) => (
      <button
        key={emoji}
        type="button"
        aria-label={`${label} ${emoji}`}
        aria-pressed={emoji === selected}
        className={cx(styles.cheer, emoji === selected && styles.cheerOn, selected && emoji !== selected && styles.cheerOff)}
        onClick={() => onCheer(emoji)}
      >
        {emoji}
      </button>
    ))}
  </div>
);
