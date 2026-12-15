const {
  parseRestSeconds,
  parseSets,
  exerciseKey,
  titleCase,
  summarise,
  inferEquipment,
} = require('./parseValues');

describe('parseValues', () => {
  it('parses rest durations and ignores annotations', () => {
    expect(parseRestSeconds('90"')).toBe(90);
    expect(parseRestSeconds('2 min')).toBe(120);
    expect(parseRestSeconds('45')).toBe(45);
    expect(parseRestSeconds('before A2')).toBeNull();
    expect(parseRestSeconds('')).toBeNull();
  });

  it('takes the largest number from a sets cell', () => {
    expect(parseSets('3')).toBe(3);
    expect(parseSets('R 4 / L 3')).toBe(4);
    expect(parseSets('')).toBeNull();
  });

  it('matches exercise names regardless of punctuation and case', () => {
    expect(exerciseKey('Chin ups')).toBe(exerciseKey('Chin-Ups'));
  });

  it('title-cases sheet names', () => {
    expect(titleCase('DAY 1')).toBe('Day 1');
    expect(titleCase('TISSUE RELEASE')).toBe('Tissue Release');
  });

  it('summarises per-set values', () => {
    expect(summarise(['8', '8', '8'])).toBe('8');
    expect(summarise(['8', '9', '10'])).toBe('8/9/10');
    expect(summarise([null, null])).toBeNull();
  });

  it('infers equipment from sheet abbreviations', () => {
    expect(inferEquipment('SA DB Row')).toBe('dumbbell');
    expect(inferEquipment('BB Bench press')).toBe('barbell');
    expect(inferEquipment('Hop')).toBeNull();
  });
});
