import { useState } from 'react';
import { getPreset, useThemeController } from '@indy-kitty/theme';
import { Button, PageHeader } from '../../components/ui';
import { ThemePicker } from '../../components/ThemePicker';
import { shareUrl } from '../../theme';
import { Gallery } from './Gallery';
import { LabControls } from './LabControls';
import styles from './ThemeLab.module.css';

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Try looks live: pick a preset, tweak it, and the whole app follows (the
 * choice is saved in this browser). Share a link to collect feedback, or copy
 * the JSON to turn a tweak into a preset in packages/theme/src/presets.ts.
 */
export const ThemeLab = () => {
  const { presetId, overrides, setOverrides } = useThemeController();
  const [note, setNote] = useState('');
  const flash = (ok: boolean, what: string) => {
    setNote(ok ? `${what} copied` : `Couldn't copy ${what.toLowerCase()}`);
    window.setTimeout(() => setNote(''), 2500);
  };

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow="Appearance"
        title="Theme lab"
        subtitle={`Starting from ${getPreset(presetId).name}${overrides ? ', with your tweaks' : ''}. Changes apply to the whole app.`}
        actions={
          <>
            <span className={styles.note} role="status">
              {note}
            </span>
            <Button variant="secondary" size="sm" disabled={!overrides} onClick={() => setOverrides(undefined)}>
              Reset tweaks
            </Button>
            <Button variant="secondary" size="sm" onClick={async () => flash(await copy(JSON.stringify({ presetId, overrides }, null, 2)), 'JSON')}>
              Copy JSON
            </Button>
            <Button size="sm" onClick={async () => flash(await copy(shareUrl({ presetId, overrides })), 'Link')}>
              Copy share link
            </Button>
          </>
        }
      />
      <ThemePicker />
      <div className={styles.layout}>
        <aside className={styles.controls} aria-label="Theme controls">
          <LabControls />
        </aside>
        <Gallery />
      </div>
    </div>
  );
};

export default ThemeLab;
