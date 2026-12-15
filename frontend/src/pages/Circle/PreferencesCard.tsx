import {
  CIRCLE_RECEIVE_OPTIONS,
  DEFAULT_QUIET_HOURS,
  QUIET_HOUR_PRESETS,
  useUpdateCirclePreferencesMutation,
  type CirclePreferences,
} from '@indy-kitty/shared';
import { Card, Checkbox, ChipGroup, uiStyles } from '../../components/ui';
import styles from './Circle.module.css';

/** What the circle may send me, the Sunday recap, and when pushes stay quiet. */
export const PreferencesCard = ({ preferences }: { preferences: CirclePreferences }) => {
  const [update] = useUpdateCirclePreferencesMutation();
  const quiet = preferences.quietHours ?? DEFAULT_QUIET_HOURS;
  const preset = QUIET_HOUR_PRESETS.find((p) => p.start === quiet.start && p.end === quiet.end);

  return (
    <Card title="What I receive">
      <div className={styles.stack}>
        {CIRCLE_RECEIVE_OPTIONS.map(({ key, label }) => (
          <Checkbox key={key} label={label} checked={preferences.receive?.[key] !== false} onChange={(e) => update({ receive: { [key]: e.target.checked } })} />
        ))}
        <Checkbox label="Sunday recap: a private note of the week’s cheers" checked={preferences.weeklyRecap !== false} onChange={(e) => update({ weeklyRecap: e.target.checked })} />
      </div>
      <p className={uiStyles.muted}>Quiet hours: no pushes, it waits in the app</p>
      <ChipGroup
        label="Quiet hours"
        options={QUIET_HOUR_PRESETS.map((p) => ({ value: p.label, label: p.label }))}
        value={preset?.label ?? null}
        onChange={(label) => {
          const p = QUIET_HOUR_PRESETS.find((q) => q.label === label);
          if (p) update({ quietHours: { start: p.start, end: p.end } });
        }}
      />
    </Card>
  );
};
