const {
  clean,
  parseSets,
  normaliseReps,
  parseRestSeconds,
  isTimedReps,
  parseTempoBreakdown,
  inferEquipment,
  titleCase,
  summarise,
} = require('./parseValues');

// Pure parser: plain sheets ({ name, rows: [[{ text, hyperlink } | null]] }) →
// a programme draft. Works on the trainer coaching-sheet layout documented in
// docs/features/trainer-portal.md#recognised-sheet-format. No DB, no ExcelJS.

const SESSION_MARKER = /^(program|programme|tissue release)$/i;
const COLUMN_NAMES = {
  exercise: /^exercise$/i,
  sets: /^sets$/i,
  reps: /^reps$/i,
  tempo: /^tempo$/i,
  rest: /^rest$/i,
  rpe: /^rpe$/i,
  notes: /^notes$/i,
};

const text = (row, col) => (col === undefined || col < 0 ? '' : clean(row[col]?.text));

function findSessionMarker(rows) {
  for (let r = 0; r < rows.length; r++) {
    const cell = (rows[r] || []).find((c) => c && SESSION_MARKER.test(clean(c.text)));
    if (cell) return { rowIndex: r, marker: clean(cell.text) };
  }
  return null;
}

function readHeader(row) {
  const columns = {};
  row.forEach((cell, col) => {
    const value = clean(cell?.text);
    for (const [key, pattern] of Object.entries(COLUMN_NAMES)) {
      if (pattern.test(value) && columns[key] === undefined) columns[key] = col;
    }
  });
  if (columns.exercise === undefined) return null;

  const label = row
    .slice(0, columns.exercise)
    .map((c) => clean(c?.text))
    .find(Boolean) || '';
  return { columns, label, idCol: columns.exercise - 1 };
}

function sectionFor(label, marker) {
  if (/warm/i.test(label)) return { section: 'warmup', setGroup: null };
  const set = label.match(/^set\s+([A-Z])$/i);
  if (set) return { section: 'main', setGroup: set[1].toUpperCase() };
  if (/cool|tissue|release|mobility|stretch/i.test(label)) return { section: 'cooldown', setGroup: null };
  if (/tissue release/i.test(marker)) return { section: 'cooldown', setGroup: null };
  return { section: 'main', setGroup: null };
}

function startExercise(row, header, sectionInfo) {
  const { columns, idCol } = header;
  const nameCell = row[columns.exercise];
  const name = clean(nameCell?.text);
  const reps = normaliseReps(text(row, columns.reps));
  const tempo = text(row, columns.tempo).toUpperCase();
  const restRaw = text(row, columns.rest);
  const restSeconds = parseRestSeconds(restRaw);
  const note = text(row, columns.notes);

  return {
    name,
    section: sectionInfo.section,
    exerciseId: text(row, idCol),
    setGroup: sectionInfo.setGroup,
    sets: parseSets(text(row, columns.sets)),
    reps,
    tempo: tempo || null,
    tempoBreakdown: parseTempoBreakdown(tempo),
    rest: restSeconds !== null ? restRaw : null,
    restSeconds,
    rpe: text(row, columns.rpe) || null,
    perSet: [{ reps: reps || null, tempo: tempo || null, rpe: text(row, columns.rpe) || null }],
    notes: note ? [note] : [],
    videoUrl: nameCell?.hyperlink || null,
    equipment: inferEquipment(name),
    isTimed: isTimedReps(reps),
  };
}

function addContinuation(exercise, row, header) {
  const { columns } = header;
  const nameText = text(row, columns.exercise);
  if (nameText.startsWith('-')) {
    const note = nameText.replace(/^-\s*/, '');
    if (note) exercise.notes.push(note);
  }
  const reps = normaliseReps(text(row, columns.reps));
  const tempo = text(row, columns.tempo).toUpperCase();
  const rpe = text(row, columns.rpe);
  if (reps || rpe) exercise.perSet.push({ reps: reps || null, tempo: tempo || null, rpe: rpe || null });
}

function finaliseExercise(exercise) {
  const perSet = exercise.perSet;
  const varies = perSet.length > 1;
  const sets = exercise.sets || perSet.length || 1;
  // Continuation reps omit the "per side" suffix: summarise the bare counts
  // ("12/10/8") and re-append it once.
  const suffix = (exercise.reps.match(/\s+(per side.*)$/i) || [])[1];
  const bare = perSet.map((s) => (s.reps && suffix ? s.reps.replace(suffix, '').trim() : s.reps));
  const summary = summarise(bare);
  const reps = varies && summary ? (suffix ? `${summary} ${suffix}` : summary) : exercise.reps;

  return {
    ...exercise,
    sets,
    reps: reps || '',
    rpe: varies ? summarise(perSet.map((s) => s.rpe)) : exercise.rpe,
    perSet: varies ? perSet : [],
  };
}

function parseSessionSheet(sheet, markerInfo) {
  const exercises = [];
  let header = null;
  let sectionInfo = null;
  let current = null;
  const flush = () => {
    if (current) exercises.push(finaliseExercise(current));
    current = null;
  };

  for (const row of sheet.rows.slice(markerInfo.rowIndex + 1)) {
    if (!row || row.every((c) => !clean(c?.text))) continue;

    const maybeHeader = readHeader(row);
    if (maybeHeader) {
      flush();
      header = maybeHeader;
      sectionInfo = sectionFor(header.label, markerInfo.marker);
      continue;
    }
    if (!header) continue;

    const id = text(row, header.idCol);
    const name = text(row, header.columns.exercise);
    if (id && name && !name.startsWith('-')) {
      flush();
      current = startExercise(row, header, sectionInfo);
    } else if (current) {
      addContinuation(current, row, header);
    }
  }
  flush();
  return exercises;
}

function parseProgrammeSheets(sheets) {
  const sessions = [];
  const skippedSheets = [];

  for (const sheet of sheets) {
    const markerInfo = findSessionMarker(sheet.rows || []);
    if (!markerInfo) {
      skippedSheets.push(sheet.name);
      continue;
    }
    const exercises = parseSessionSheet(sheet, markerInfo);
    if (exercises.length === 0) {
      skippedSheets.push(sheet.name);
      continue;
    }
    sessions.push({ title: titleCase(sheet.name), sheetName: sheet.name, exercises });
  }

  return { sessions, skippedSheets };
}

module.exports = { parseProgrammeSheets };
