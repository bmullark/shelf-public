// Cell-value normalisers for coaching spreadsheets. In these sheets a trailing
// double-quote means seconds (`15"`), `X` is an explosive tempo, and rest cells on
// continuation rows hold annotations like `before A2` rather than durations.

const EQUIPMENT_TOKENS = [
  [/\bDB\b|dumbbell/i, 'dumbbell'],
  [/\bBB\b|barbell/i, 'barbell'],
  [/\bKB\b|kettlebell/i, 'kettlebell'],
  [/\bSB\b|swiss ball/i, 'swiss ball'],
  [/trap bar/i, 'trap bar'],
  [/landmine/i, 'landmine'],
  [/foam roll/i, 'foam roller'],
];

function clean(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

function parseSets(value) {
  const nums = clean(value).match(/\d+/g);
  return nums ? Math.max(...nums.map(Number)) : null;
}

function normaliseReps(value) {
  return clean(value).replace(/(\d+)\s*"/g, '$1s');
}

function parseRestSeconds(value) {
  const text = clean(value);
  const seconds = text.match(/^(\d+)\s*("|s\b|sec)/i);
  if (seconds) return parseInt(seconds[1], 10);
  const minutes = text.match(/^(\d+(?:\.\d+)?)\s*('|m\b|min)/i);
  if (minutes) return Math.round(parseFloat(minutes[1]) * 60);
  if (/^\d+$/.test(text)) return parseInt(text, 10);
  return null;
}

function isTimedReps(reps) {
  return /\d+\s*s\b|\bmin\b|\bhold\b/i.test(reps);
}

function parseTempoBreakdown(tempo) {
  if (!/^[\dX]{4}$/i.test(tempo)) return null;
  const part = (ch) => (/\d/.test(ch) ? parseInt(ch, 10) : 0);
  return {
    eccentric: part(tempo[0]),
    bottomPause: part(tempo[1]),
    concentric: part(tempo[2]),
    topPause: part(tempo[3]),
  };
}

function inferEquipment(name) {
  const found = EQUIPMENT_TOKENS.find(([pattern]) => pattern.test(name));
  return found ? found[1] : null;
}

// "Chin ups" and the seeded "Chin-ups" are the same movement.
function exerciseKey(name) {
  return clean(name).toLowerCase().replace(/[^a-z0-9]/g, '');
}

// "DAY 1" → "Day 1", "TISSUE RELEASE" → "Tissue Release"
function titleCase(value) {
  return clean(value)
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase());
}

// Collapses per-set values: identical → "8", varying → "12/10/8".
function summarise(values) {
  const present = values.filter(Boolean);
  if (present.length === 0) return null;
  return new Set(present).size === 1 ? present[0] : present.join('/');
}

module.exports = {
  clean,
  parseSets,
  normaliseReps,
  parseRestSeconds,
  isTimedReps,
  parseTempoBreakdown,
  inferEquipment,
  exerciseKey,
  titleCase,
  summarise,
};
