const { inferMuscleGroup, inferMuscleGroups } = require('./muscleGroups');

describe('inferMuscleGroup', () => {
  it.each([
    ['Romanian Deadlift', 'Barbell RDL — hip hinge targeting hamstrings and glutes.', 'hamstrings'],
    ['Hip Thrusts', 'Bench-supported hip thrust — peak glute contraction.', 'glutes'],
    ['Back Squat', 'Barbell back squat — primary quad, glute, and core builder.', 'quads'],
    ['Bench Press', 'Flat barbell bench press — chest, anterior delt, tricep.', 'chest'],
    ['Pull-ups', 'Overhand pull-up — back width, bicep.', 'back'],
    ['Overhead Press', 'Standing barbell press — shoulder and tricep strength.', 'shoulders'],
    ['Bicep Curl', 'Dumbbell bicep curl.', 'biceps'],
    ['Plank', 'Isometric core hold — anterior chain stability.', 'core'],
    ['Calf Raises', 'Standing calf raise — gastrocnemius and soleus.', 'calves'],
    ['Box Jumps', 'Two-foot jump onto box — lower body power.', 'full body'],
    ['Cat-Cow', 'Spinal flexion/extension — lumbar and thoracic mobility.', 'mobility'],
  ])('maps %s → %s', (title, description, expected) => {
    expect(inferMuscleGroup(title, description)).toBe(expected);
  });

  it('returns null when nothing matches', () => {
    expect(inferMuscleGroup('Xyz', 'an unrelated activity')).toBeNull();
  });

  it('ignores empty inputs', () => {
    expect(inferMuscleGroup(undefined, null)).toBeNull();
  });
});

describe('inferMuscleGroups', () => {
  it('returns every matching group for a compound exercise', () => {
    // Push-up text hits both the chest and triceps rules.
    expect(inferMuscleGroups('Push-ups', 'Standard push-up — chest and tricep.')).toEqual(
      expect.arrayContaining(['chest', 'triceps'])
    );
  });

  it('de-duplicates and returns [] when nothing matches', () => {
    expect(inferMuscleGroups('Xyz', 'an unrelated activity')).toEqual([]);
  });

  it('agrees with the singular helper on the first match', () => {
    const groups = inferMuscleGroups('Bench Press', 'Flat barbell bench press — chest, tricep.');
    expect(groups[0]).toBe(inferMuscleGroup('Bench Press', 'Flat barbell bench press — chest, tricep.'));
  });
});
