/**
 * Muscle-group inference for exercise templates.
 *
 * Muscle group was historically only implied by the prose `description`. This
 * derives a canonical structured value from the title + description so the
 * exercise-bank picker can filter by it. Used by both the seed
 * (`seed-exercise-bank.js`) and the one-off backfill
 * (`backfill-exercise-muscle-groups.js`).
 *
 * Rules are checked in order — put the most specific patterns first (e.g. RDL →
 * hamstrings before generic squat → quads).
 */

const RULES = [
  [/hamstring|\brdl\b|romanian|nordic|good ?morning|leg curl/i, 'hamstrings'],
  // Quads before glutes: squat descriptions often name the glutes too, but we
  // want a squat/lunge classified as quads. Hip-hinge moves (thrust, bridge)
  // lack the squat/lunge keywords, so they still fall through to glutes.
  [/\bquad|squat|lunge|step-?up|wall sit|knee extension|\bvmo\b|leg press|step-?down/i, 'quads'],
  [/glute|hip thrust|bridge|hip extension|kickback/i, 'glutes'],
  [/\bcalf\b|calve|tibialis|pogo|achilles/i, 'calves'],
  [/chest|bench|push-?up|\bpec\b|\bdip\b|chest fly/i, 'chest'],
  [/pull-?up|chin-?up|\brow\b|\blat\b|\bback\b|deadlift|pull-?apart|face pull/i, 'back'],
  [/shoulder|delt|overhead press|\bohp\b|lateral raise|arm circle|\bpike\b/i, 'shoulders'],
  [/bicep|curl/i, 'biceps'],
  [/tricep|pushdown/i, 'triceps'],
  [/\bcore\b|plank|hollow|\babs?\b|oblique|dead ?bug|leg raise|crunch|l-sit|mountain climber/i, 'core'],
  [/clean|jump|broad|bound|\bhop\b|skater|burpee|thruster|full body|jumping jack|high knee|inchworm/i, 'full body'],
  [/stretch|mobility|warm-?up|cool-?down|cat-?cow|circle|swing|rotation|balance|child/i, 'mobility'],
];

/**
 * Infer all matching muscle groups from an exercise's text (an exercise can hit
 * several — e.g. push-ups → chest + triceps). Returns a de-duplicated array in
 * rule order, or [] when nothing matches (leave it unset rather than guessing).
 */
function inferMuscleGroups(...text) {
  const haystack = text.filter(Boolean).join(' ');
  const groups = [];
  for (const [pattern, group] of RULES) {
    if (pattern.test(haystack) && !groups.includes(group)) groups.push(group);
  }
  return groups;
}

/**
 * Infer the single most-specific muscle group (first rule match), or null.
 * Retained for callers/tests that want one canonical value.
 */
function inferMuscleGroup(...text) {
  return inferMuscleGroups(...text)[0] ?? null;
}

module.exports = { inferMuscleGroup, inferMuscleGroups };
