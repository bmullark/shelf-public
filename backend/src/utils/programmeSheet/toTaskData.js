// Pure mappers from a parsed programme (parseProgrammeSheets) to Task field
// objects in the canonical player `metadata.workout` shape (see workout.md).

const SECTION_TO_TYPE = { warmup: 'warmup', main: 'exercise', cooldown: 'cooldown' };

function exerciseWorkoutMetadata(ex) {
  const workout = {
    type: SECTION_TO_TYPE[ex.section] || 'exercise',
    exerciseId: ex.exerciseId,
    sets: String(ex.sets),
    reps: ex.reps,
    notes: ex.notes,
    isTimed: ex.isTimed,
  };
  if (ex.setGroup) workout.setGroup = ex.setGroup;
  if (ex.tempo) workout.tempo = ex.tempo;
  if (ex.tempoBreakdown) workout.tempoBreakdown = ex.tempoBreakdown;
  if (ex.rest) workout.rest = ex.rest;
  if (ex.restSeconds !== null && ex.restSeconds !== undefined) workout.restSeconds = ex.restSeconds;
  if (ex.rpe) workout.rpe = ex.rpe;
  if (ex.perSet && ex.perSet.length) workout.perSet = ex.perSet;
  if (ex.videoUrl) workout.videoUrl = ex.videoUrl;
  if (ex.equipment) workout.equipment = ex.equipment;
  return workout;
}

function sessionWorkoutMetadata(session, programmeName) {
  const count = (section) => session.exercises.filter((e) => e.section === section).length;
  return {
    phase: programmeName,
    day: session.title,
    warmupCount: count('warmup'),
    setCount: count('main'),
    totalExercises: session.exercises.length,
  };
}

function sessionDescription(session) {
  const meta = sessionWorkoutMetadata(session, '');
  return `${meta.totalExercises} exercises (${meta.warmupCount} warm-up, ${meta.setCount} main)`;
}

function bankExerciseData(ex, muscleGroups) {
  const workout = {};
  if (ex.equipment) workout.equipment = ex.equipment;
  if (muscleGroups.length) workout.muscleGroups = muscleGroups;
  if (ex.videoUrl) workout.videoUrl = ex.videoUrl;
  return {
    title: ex.name,
    description: ex.equipment ? `Equipment: ${ex.equipment}.` : '',
    isTemplate: true,
    state: 'todo',
    ...(Object.keys(workout).length ? { metadata: { workout } } : {}),
  };
}

module.exports = { exerciseWorkoutMetadata, sessionWorkoutMetadata, sessionDescription, bankExerciseData };
