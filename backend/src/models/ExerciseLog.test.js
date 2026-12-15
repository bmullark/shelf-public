const mongoose = require('mongoose');
const ExerciseLog = require('./ExerciseLog');

const id = () => new mongoose.Types.ObjectId();

describe('ExerciseLog schema — substitutions', () => {
  it('defines a substitutedExercise ObjectId ref to Task', () => {
    const path = ExerciseLog.schema.path('substitutedExercise');
    expect(path).toBeDefined();
    expect(String(path.instance)).toBe('ObjectId');
    expect(path.options.ref).toBe('Task');
  });

  it('does not require a substitutedExercise (swaps are optional)', () => {
    expect(ExerciseLog.schema.path('substitutedExercise').isRequired).toBeFalsy();
  });
});

describe('ExerciseLog.performanceMatch', () => {
  it('matches the exercise when prescribed-and-not-swapped, or performed as a substitute', () => {
    const user = id();
    const exercise = id();
    const match = ExerciseLog.performanceMatch(user, exercise);
    expect(match.user).toBe(user);
    expect(match.$or).toEqual([
      { exercise, substitutedExercise: null },
      { substitutedExercise: exercise },
    ]);
  });
});

describe('ExerciseLog.reflectsExercise', () => {
  const target = id();
  const other = id();

  it('is true for a plain prescribed log (no substitution)', () => {
    expect(ExerciseLog.reflectsExercise({ exercise: target }, target)).toBe(true);
  });

  it('is false when the exercise was prescribed but swapped away', () => {
    // exercise=target, substitutedExercise=other → sets belong to `other`
    expect(ExerciseLog.reflectsExercise({ exercise: target, substitutedExercise: other }, target)).toBe(false);
  });

  it('is true when the exercise was performed as a substitute for another', () => {
    // exercise=other prescribed, substitutedExercise=target performed
    expect(ExerciseLog.reflectsExercise({ exercise: other, substitutedExercise: target }, target)).toBe(true);
  });

  it('handles populated refs ({ _id }) as well as raw ids', () => {
    const log = { exercise: { _id: other }, substitutedExercise: { _id: target } };
    expect(ExerciseLog.reflectsExercise(log, target)).toBe(true);
    expect(ExerciseLog.reflectsExercise({ exercise: { _id: target } }, target)).toBe(true);
  });
});
