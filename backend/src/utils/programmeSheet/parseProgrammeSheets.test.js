const { parseProgrammeSheets } = require('./parseProgrammeSheets');

// Builds a 0-based row from { col: value } (1-based columns, like the sheet).
const row = (cells) => {
  const out = [];
  for (const [col, value] of Object.entries(cells)) {
    out[Number(col) - 1] = typeof value === 'object' ? value : { text: String(value), hyperlink: null };
  }
  return Array.from(out, (c) => c || null);
};
const link = (text, hyperlink) => ({ text, hyperlink });

const SET_HEADER = (label) =>
  row({ 2: label, 4: 'Exercise', 5: 'Sets', 6: 'Reps', 7: 'Tempo', 8: 'Rest', 9: 'RPE', 11: 'Weight' });

const daySheet = {
  name: 'DAY 1',
  rows: [
    row({ 6: 'Abbreviations' }),
    row({ 9: 'Tempo', 10: 'explanation' }),
    row({ 2: 'PROGRAM' }),
    row({ 2: 'Warm-up', 4: 'Exercise', 5: 'Sets', 6: 'Reps', 7: 'Notes' }),
    row({ 3: 1, 4: link('Cat-cow', 'https://drive/1'), 5: 1, 6: '10 per side' }),
    row({ 3: 2, 4: 'Hip flexor stretch', 5: 2, 6: '30"' }),
    SET_HEADER('Set A'),
    row({ 3: 'A1', 4: link('BB Reverse lunge', 'https://yt/a1'), 5: 3, 6: '5 per side', 7: 2010, 8: '15"', 9: 8 }),
    row({ 6: 5, 7: 2010, 8: 'before A2', 9: 9 }),
    row({ 6: 5, 7: 2010, 9: 10 }),
    row({ 3: 'A2', 4: 'Hop', 5: 3, 6: '5 per side', 7: 'X', 8: '90"', 9: 8 }),
    SET_HEADER('Set B'),
    row({ 3: 'B1', 4: 'DB Bench press', 5: 3, 6: 12, 7: 4011, 8: '60"', 9: 8 }),
    row({ 4: '- slow lowering', 6: 10, 7: 4011, 8: 'before B2', 9: 9 }),
    row({ 4: '- add weight', 6: 8, 7: 4011, 9: 10 }),
    row({ 3: 'B2', 4: 'SL Hip thrust', 5: 3, 6: '12 per side', 7: 4011, 8: '60"', 9: 8 }),
    row({ 6: 10, 7: 4011, 9: 9 }),
    row({ 6: 8, 7: 4011, 9: 10 }),
  ],
};

const tissueSheet = {
  name: 'TISSUE RELEASE',
  rows: [
    row({ 2: 'TISSUE RELEASE' }),
    row({ 4: 'Exercise', 5: 'Sets', 6: 'Reps', 7: 'Notes' }),
    row({ 3: 1, 4: 'Foam roll quads', 5: 1, 6: '3 min per side' }),
  ],
};

const nutritionSheet = { name: 'NUTRITION & LIFESTYLE', rows: [row({ 2: 'Nutrition' })] };

describe('parseProgrammeSheets', () => {
  const result = parseProgrammeSheets([nutritionSheet, daySheet, tissueSheet]);
  const day = result.sessions[0];
  const byName = (name) => day.exercises.find((e) => e.name === name);

  it('treats sheets with a PROGRAM / TISSUE RELEASE marker as sessions and skips the rest', () => {
    expect(result.sessions.map((s) => s.title)).toEqual(['Day 1', 'Tissue Release']);
    expect(result.skippedSheets).toEqual(['NUTRITION & LIFESTYLE']);
  });

  it('maps warm-up rows to the warmup section, keeping the video hyperlink', () => {
    const ex = byName('Cat-cow');
    expect(ex).toMatchObject({ section: 'warmup', exerciseId: '1', sets: 1, reps: '10 per side', setGroup: null });
    expect(ex.videoUrl).toBe('https://drive/1');
  });

  it('converts the seconds quote and flags timed work', () => {
    expect(byName('Hip flexor stretch')).toMatchObject({ reps: '30s', isTimed: true });
  });

  it('assigns set-group letters from the Set header and parses tempo + rest', () => {
    const ex = byName('BB Reverse lunge');
    expect(ex).toMatchObject({
      section: 'main',
      setGroup: 'A',
      exerciseId: 'A1',
      tempo: '2010',
      restSeconds: 15,
      rest: '15"',
      equipment: 'barbell',
    });
    expect(ex.tempoBreakdown).toEqual({ eccentric: 2, bottomPause: 0, concentric: 1, topPause: 0 });
  });

  it('summarises per-set progressions and keeps the per-set detail', () => {
    const ex = byName('DB Bench press');
    expect(ex.reps).toBe('12/10/8');
    expect(ex.rpe).toBe('8/9/10');
    expect(ex.perSet).toHaveLength(3);
    expect(ex.perSet[2]).toEqual({ reps: '8', tempo: '4011', rpe: '10' });
  });

  it('collapses identical per-set reps and re-applies a "per side" suffix once', () => {
    expect(byName('BB Reverse lunge').reps).toBe('5 per side');
    expect(byName('SL Hip thrust').reps).toBe('12/10/8 per side');
  });

  it('collects "- note" continuation rows as coaching notes', () => {
    expect(byName('DB Bench press').notes).toEqual(['slow lowering', 'add weight']);
  });

  it('keeps an explosive X tempo without a numeric breakdown', () => {
    expect(byName('Hop')).toMatchObject({ tempo: 'X', tempoBreakdown: null, setGroup: 'A' });
  });

  it('puts unlabelled tissue-release rows in the cooldown section', () => {
    expect(result.sessions[1].exercises[0]).toMatchObject({
      name: 'Foam roll quads',
      section: 'cooldown',
      reps: '3 min per side',
      equipment: 'foam roller',
    });
  });
});
