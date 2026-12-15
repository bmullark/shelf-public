import { deepMerge, DeepPartial, scaleSpacing, Theme, useThemeController } from '@indy-kitty/theme';
import { accentRoles } from './colour';
import { ColourInput, Group, Pick, Slider } from './Controls';
import { FONT_OPTIONS, fontByStack } from './fontOptions';

const BASE_SPACE_LG = 16;

/** Sliders and pickers that write overrides on top of the chosen preset. */
export const LabControls = () => {
  const { theme, overrides, setOverrides } = useThemeController();
  const patch = (p: DeepPartial<Theme>) => setOverrides(deepMerge(overrides ?? {}, p));
  const { roles: r, shape: s, fonts: f } = theme;
  const mode = theme.meta.mode;
  const density = Math.round((theme.spacing.lg / BASE_SPACE_LG) * 100) / 100;

  const setFont = (key: 'body' | 'heading', stack: string) => {
    const other = key === 'body' ? f.heading : f.body;
    const google = [fontByStack(stack)?.google, fontByStack(other)?.google].filter(Boolean) as string[];
    setOverrides({ ...deepMerge(overrides ?? {}, { fonts: { [key]: stack } }), fonts: { ...overrides?.fonts, [key]: stack, googleFonts: google } });
  };
  const fontOptions = FONT_OPTIONS.map((o) => ({ value: o.stack, label: o.label }));
  const withCurrent = (stack: string) =>
    fontByStack(stack) ? fontOptions : [{ value: stack, label: 'Preset font' }, ...fontOptions];

  return (
    <>
      <Group title="Colour">
        <ColourInput label="Accent" value={r.accent} onChange={(v) => patch({ roles: accentRoles(v, mode) })} />
        <ColourInput label="Page" value={r.bg} onChange={(v) => patch({ roles: { bg: v } })} />
        <ColourInput label="Card" value={r.surface} onChange={(v) => patch({ roles: { surface: v } })} />
        <ColourInput label="Raised" value={r.surfaceRaised} onChange={(v) => patch({ roles: { surfaceRaised: v } })} />
        <ColourInput label="Text" value={r.text} onChange={(v) => patch({ roles: { text: v } })} />
        <ColourInput label="Muted text" value={r.textMuted} onChange={(v) => patch({ roles: { textMuted: v } })} />
        <ColourInput label="Border" value={r.border} onChange={(v) => patch({ roles: { border: v } })} />
        <ColourInput label="Danger" value={r.danger} onChange={(v) => patch({ roles: { danger: v } })} />
        <ColourInput label="Success" value={r.success} onChange={(v) => patch({ roles: { success: v } })} />
      </Group>
      <Group title="Corners and borders">
        <Slider label="Buttons, inputs" value={s.radiusControl} min={0} max={24} onChange={(v) => patch({ shape: { radiusControl: v } })} />
        <Slider label="Cards" value={s.radiusCard} min={0} max={32} onChange={(v) => patch({ shape: { radiusCard: v } })} />
        <Slider label="Chips" value={Math.min(s.radiusChip, 24)} min={0} max={24} onChange={(v) => patch({ shape: { radiusChip: v >= 24 ? 9999 : v } })} />
        <Slider label="Dialogs" value={s.radiusModal} min={0} max={32} onChange={(v) => patch({ shape: { radiusModal: v } })} />
        <Slider label="Border" value={s.borderWidth} min={0} max={3} onChange={(v) => patch({ shape: { borderWidth: v } })} />
        <Slider label="Emphasis border" value={s.borderWidthStrong} min={1} max={4} onChange={(v) => patch({ shape: { borderWidthStrong: v } })} />
      </Group>
      <Group title="Size and spacing">
        <Slider label="Density" value={density} min={0.75} max={1.3} step={0.05} unit="×" onChange={(v) => patch({ spacing: scaleSpacing(v) })} />
        <Slider label="Control height" value={s.controlHeightMd} min={32} max={56} onChange={(v) => patch({ shape: { controlHeightSm: v - 8, controlHeightMd: v, controlHeightLg: v + 8 } })} />
        <Slider label="Button padding" value={s.controlPaddingX} min={8} max={28} onChange={(v) => patch({ shape: { controlPaddingX: v } })} />
        <Slider label="Card padding" value={s.cardPadding} min={8} max={32} onChange={(v) => patch({ shape: { cardPadding: v } })} />
        <Slider label="Glass blur" value={theme.elevation.glassBlur} min={0} max={30} onChange={(v) => patch({ elevation: { glassBlur: v } })} />
      </Group>
      <Group title="Type">
        <Pick label="Body font" value={f.body} options={withCurrent(f.body)} onChange={(v) => setFont('body', v)} />
        <Pick label="Heading font" value={f.heading} options={withCurrent(f.heading)} onChange={(v) => setFont('heading', v)} />
        <Pick
          label="Heading weight"
          value={f.headingWeight}
          options={[400, 500, 600, 700, 800].map((w) => ({ value: w, label: String(w) }))}
          onChange={(v) => patch({ fonts: { headingWeight: v } })}
        />
        <Pick
          label="Heading case"
          value={f.headingCase}
          options={[
            { value: 'none', label: 'As written' },
            { value: 'uppercase', label: 'UPPERCASE' },
          ]}
          onChange={(v) => patch({ fonts: { headingCase: v } })}
        />
        <Pick
          label="Heading cap height"
          value={f.headingSizeAdjust}
          options={['none', 'cap-height 0.65', 'cap-height 0.7', 'cap-height 0.75'].map((v) => ({ value: v, label: v === 'none' ? 'Font default' : v.replace('cap-height ', '') }))}
          onChange={(v) => patch({ fonts: { headingSizeAdjust: v } })}
        />
        <Pick
          label="Body x-height"
          value={f.bodySizeAdjust}
          options={['none', 'ex-height 0.5', 'ex-height 0.53', 'ex-height 0.56'].map((v) => ({ value: v, label: v === 'none' ? 'Font default' : v.replace('ex-height ', '') }))}
          onChange={(v) => patch({ fonts: { bodySizeAdjust: v } })}
        />
        <Slider label="Tracking" value={f.headingTracking} min={-0.04} max={0.1} step={0.01} unit="em" onChange={(v) => patch({ fonts: { headingTracking: v } })} />
        <Slider label="Text size" value={f.scale} min={0.85} max={1.2} step={0.05} unit="×" onChange={(v) => patch({ fonts: { scale: v } })} />
      </Group>
    </>
  );
};
