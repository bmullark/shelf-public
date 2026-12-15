export interface FontOption {
  label: string;
  stack: string;
  /** Google Fonts family spec, when the font has to be fetched */
  google?: string;
}

const SYSTEM = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";

export const FONT_OPTIONS: FontOption[] = [
  { label: 'System', stack: SYSTEM },
  { label: 'Orbitron', stack: `'Orbitron', ${SYSTEM}` },
  { label: 'Geist', stack: `'Geist', ${SYSTEM}`, google: 'Geist:wght@400;500;600;700;800' },
  { label: 'Jersey 10', stack: `'Jersey 10', 'Jersey 25', ${SYSTEM}`, google: 'Jersey 10' },
  { label: 'Jersey 15', stack: `'Jersey 15', ${SYSTEM}`, google: 'Jersey 15' },
  { label: 'Jersey 20', stack: `'Jersey 20', 'Jersey 25', ${SYSTEM}`, google: 'Jersey 20' },
  { label: 'Jersey 25 (light)', stack: `'Jersey 25', ${SYSTEM}`, google: 'Jersey 25' },
  { label: 'Inter', stack: `'Inter', ${SYSTEM}`, google: 'Inter:wght@400;500;600;700' },
  { label: 'DM Sans', stack: `'DM Sans', ${SYSTEM}`, google: 'DM Sans:wght@400;500;600;700' },
  { label: 'Work Sans', stack: `'Work Sans', ${SYSTEM}`, google: 'Work Sans:wght@400;500;600;700' },
  { label: 'Nunito', stack: `'Nunito', ${SYSTEM}`, google: 'Nunito:wght@400;600;700;800' },
  { label: 'Space Grotesk', stack: `'Space Grotesk', ${SYSTEM}`, google: 'Space Grotesk:wght@400;500;600;700' },
  { label: 'IBM Plex Sans', stack: `'IBM Plex Sans', ${SYSTEM}`, google: 'IBM Plex Sans:wght@400;500;600;700' },
  { label: 'IBM Plex Mono', stack: "'IBM Plex Mono', ui-monospace, Menlo, monospace", google: 'IBM Plex Mono:wght@500;600' },
  { label: 'Fraunces (serif)', stack: "'Fraunces', Georgia, serif", google: 'Fraunces:opsz,wght@9..144,400;9..144,600' },
  { label: 'Georgia (serif)', stack: "Georgia, 'Iowan Old Style', serif" },
];

export const fontByStack = (stack: string): FontOption | undefined =>
  FONT_OPTIONS.find((f) => f.stack === stack);
