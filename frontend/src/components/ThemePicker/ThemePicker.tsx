import { ThemePreset, useThemeController } from '@indy-kitty/theme';
import { Badge } from '../ui';
import styles from './ThemePicker.module.css';

/** A thumbnail drawn in the preset's own colours, shape and heading font. */
const Swatch = ({ preset }: { preset: ThemePreset }) => {
  const { roles: r, shape, fonts } = preset.theme;
  return (
    <div className={styles.preview} style={{ background: r.bg, fontFamily: fonts.heading }}>
      <div
        className={styles.previewCard}
        style={{
          background: r.surface,
          borderColor: r.border,
          borderWidth: shape.borderWidth,
          borderRadius: Math.min(shape.radiusCard, 14),
        }}
      >
        <span className={styles.lines}>
          <span className={styles.line} style={{ background: r.text }} />
          <span className={styles.line} style={{ background: r.textSubtle, width: 36 }} />
        </span>
        <span className={styles.pill} style={{ background: r.accent, borderRadius: Math.min(shape.radiusControl, 7) }} />
      </div>
    </div>
  );
};

/** Pick one of the theme presets. Changes apply app-wide straight away. */
export const ThemePicker = () => {
  const { presets, presetId, overrides, setPreset } = useThemeController();
  return (
    <div className={styles.grid} role="radiogroup" aria-label="Theme">
      {presets.map((p) => (
        <button
          key={p.id}
          type="button"
          role="radio"
          aria-checked={p.id === presetId}
          className={styles.option}
          onClick={() => setPreset(p.id)}
        >
          <Swatch preset={p} />
          <span className={styles.meta}>
            <span className={styles.name}>
              {p.name}
              {p.id === presetId && overrides && <Badge tone="accent">tweaked</Badge>}
            </span>
            <p className={styles.description}>{p.description}</p>
          </span>
        </button>
      ))}
    </div>
  );
};
