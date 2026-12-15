import {
  parseEquipment,
  collectEquipment,
  exerciseEquipment,
  exerciseMuscleGroup,
  exerciseMuscleGroups,
  collectMuscleGroups,
} from '@indy-kitty/shared';
import type { Task } from '@indy-kitty/shared';

const template = (description?: string): Task =>
  ({ _id: Math.random().toString(36).slice(2), title: 'Ex', description } as Task);

const structured = (workout: Record<string, unknown>, description?: string): Task =>
  ({
    _id: Math.random().toString(36).slice(2),
    title: 'Ex',
    description,
    metadata: { workout },
  } as unknown as Task);

describe('parseEquipment', () => {
  it('extracts the seeded "Equipment: …." clause', () => {
    expect(parseEquipment('Barbell back squat.  Equipment: barbell.')).toBe('barbell');
  });

  it('handles multi-word equipment', () => {
    expect(parseEquipment('Overhand pull-up.  Equipment: pull-up bar.')).toBe('pull-up bar');
  });

  it('is case-insensitive on the label', () => {
    expect(parseEquipment('Something. equipment: rings.')).toBe('rings');
  });

  it('returns null when there is no equipment clause', () => {
    expect(parseEquipment('Just a description with no equipment note')).toBeNull();
  });

  it('returns null for undefined/empty descriptions', () => {
    expect(parseEquipment(undefined)).toBeNull();
    expect(parseEquipment('')).toBeNull();
  });
});

describe('collectEquipment', () => {
  it('returns distinct equipment values, sorted', () => {
    const templates = [
      template('A.  Equipment: dumbbell.'),
      template('B.  Equipment: barbell.'),
      template('C.  Equipment: dumbbell.'),
      template('D. no equipment here'),
    ];
    expect(collectEquipment(templates)).toEqual(['barbell', 'dumbbell']);
  });

  it('returns an empty array when nothing has equipment', () => {
    expect(collectEquipment([template('none'), template(undefined)])).toEqual([]);
  });

  it('prefers structured equipment over the description clause', () => {
    const templates = [
      structured({ equipment: 'cable' }, 'A.  Equipment: barbell.'),
      template('B.  Equipment: barbell.'),
    ];
    expect(collectEquipment(templates)).toEqual(['barbell', 'cable']);
  });
});

describe('exerciseEquipment', () => {
  it('uses structured metadata when present', () => {
    expect(exerciseEquipment(structured({ equipment: 'kettlebell' }))).toBe('kettlebell');
  });

  it('falls back to parsing the description', () => {
    expect(exerciseEquipment(template('A.  Equipment: barbell.'))).toBe('barbell');
  });

  it('returns null when neither is present', () => {
    expect(exerciseEquipment(template('nothing'))).toBeNull();
  });
});

describe('muscle group helpers', () => {
  it('reads the structured muscleGroups array', () => {
    expect(exerciseMuscleGroups(structured({ muscleGroups: ['chest', 'triceps'] }))).toEqual([
      'chest',
      'triceps',
    ]);
  });

  it('falls back to the legacy singular muscleGroup', () => {
    expect(exerciseMuscleGroups(structured({ muscleGroup: 'chest' }))).toEqual(['chest']);
  });

  it('exposes the first group via the singular helper', () => {
    expect(exerciseMuscleGroup(structured({ muscleGroups: ['back', 'biceps'] }))).toBe('back');
  });

  it('returns empty/null when unset (no prose fallback)', () => {
    expect(exerciseMuscleGroups(template('a chest exercise'))).toEqual([]);
    expect(exerciseMuscleGroup(template('a chest exercise'))).toBeNull();
  });

  it('collects distinct muscle groups across arrays, sorted', () => {
    const templates = [
      structured({ muscleGroups: ['back', 'biceps'] }),
      structured({ muscleGroups: ['chest', 'triceps'] }),
      structured({ muscleGroup: 'back' }),
      template('no metadata'),
    ];
    expect(collectMuscleGroups(templates)).toEqual(['back', 'biceps', 'chest', 'triceps']);
  });
});
