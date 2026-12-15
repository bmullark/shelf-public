import {
  filterMuscleSuggestions,
  canAddMuscleGroup,
  addMuscleGroup,
} from '../muscleGroupSelectUtils';

const bank = ['Chest', 'Triceps', 'Back', 'Biceps', 'Shoulders'];

describe('filterMuscleSuggestions', () => {
  it('excludes already-selected groups (case-insensitively)', () => {
    expect(filterMuscleSuggestions(bank, ['chest'], '')).not.toContain('Chest');
  });

  it('filters by query as a case-insensitive substring', () => {
    expect(filterMuscleSuggestions(bank, [], 'bi')).toEqual(['Biceps']);
    expect(filterMuscleSuggestions(bank, [], 'CEP')).toEqual(['Triceps', 'Biceps']);
  });

  it('returns all unselected options when query is blank', () => {
    expect(filterMuscleSuggestions(bank, [], '')).toEqual(bank);
  });

  it('caps the number of suggestions at the given limit', () => {
    expect(filterMuscleSuggestions(bank, [], '', 2)).toHaveLength(2);
  });
});

describe('canAddMuscleGroup', () => {
  it('is false for blank/whitespace input', () => {
    expect(canAddMuscleGroup(bank, [], '   ')).toBe(false);
  });

  it('is false when the value already exists in the bank (case-insensitive)', () => {
    expect(canAddMuscleGroup(bank, [], 'chest')).toBe(false);
  });

  it('is false when the value is already selected', () => {
    expect(canAddMuscleGroup(bank, ['Quads'], 'quads')).toBe(false);
  });

  it('is true for a genuinely new value', () => {
    expect(canAddMuscleGroup(bank, [], 'forearms')).toBe(true);
  });
});

describe('addMuscleGroup', () => {
  it('appends a new group', () => {
    expect(addMuscleGroup(['Chest'], 'Triceps')).toEqual(['Chest', 'Triceps']);
  });

  it('ignores case-insensitive duplicates', () => {
    expect(addMuscleGroup(['Chest'], 'chest')).toEqual(['Chest']);
  });

  it('ignores blank input', () => {
    expect(addMuscleGroup(['Chest'], '  ')).toEqual(['Chest']);
  });

  it('trims the added value', () => {
    expect(addMuscleGroup([], '  Back ')).toEqual(['Back']);
  });
});
