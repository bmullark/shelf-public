#!/usr/bin/env node
/**
 * seed-exercise-bank.js
 *
 * Builds a comprehensive exercise template library and creates three
 * ready-to-use workout programs for the given user:
 *   • Starter Strength  (barbell linear progression)
 *   • BWF Recommended Routine  (Reddit bodyweight fitness)
 *   • Plyometrics for Knee Health  (progressive plyometric protocol)
 *
 * Usage:
 *   node src/scripts/seed-exercise-bank.js <userEmail>
 *
 * Safe to re-run — existing exercises and programs are skipped.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const Type = require('../models/Type');
const Task = require('../models/Task');
const List = require('../models/List');
const User = require('../models/User');
const { inferMuscleGroups } = require('../config/muscleGroups');

// ---------------------------------------------------------------------------
// Exercise definitions
// Each entry becomes an isTemplate:true Task of type "exercise". Equipment is
// stored both in the description ("… Equipment: barbell.") and structurally in
// metadata.workout.equipment; muscle groups are inferred (see config/muscleGroups)
// and stored in metadata.workout.muscleGroups[] so the picker can filter the bank.
// ---------------------------------------------------------------------------

const EXERCISES = [
  // ── Barbell compound ─────────────────────────────────────────────────────
  { title: 'Back Squat',            description: 'Barbell back squat — primary quad, glute, and core builder.',          equipment: 'barbell' },
  { title: 'Front Squat',           description: 'Barbell front squat — greater quad emphasis, demands upright torso.',  equipment: 'barbell' },
  { title: 'Deadlift',              description: 'Conventional barbell deadlift — full posterior chain.',                equipment: 'barbell' },
  { title: 'Romanian Deadlift',     description: 'Barbell RDL — hip hinge targeting hamstrings and glutes.',             equipment: 'barbell' },
  { title: 'Bench Press',           description: 'Flat barbell bench press — chest, anterior delt, tricep.',             equipment: 'barbell' },
  { title: 'Overhead Press',        description: 'Standing barbell press — shoulder and tricep strength.',               equipment: 'barbell' },
  { title: 'Barbell Row',           description: 'Bent-over barbell row — upper and mid back, bicep.',                   equipment: 'barbell' },
  { title: 'Power Clean',           description: 'Olympic lift — explosive full-body pulling power.',                    equipment: 'barbell' },
  { title: 'Good Morning',          description: 'Barbell good morning — hamstring and lower back hinge.',               equipment: 'barbell' },

  // ── Dumbbell ─────────────────────────────────────────────────────────────
  { title: 'Dumbbell Row',          description: 'Single-arm dumbbell row — unilateral back and bicep.',                 equipment: 'dumbbell' },
  { title: 'Dumbbell Press',        description: 'Flat dumbbell bench press — chest with greater ROM.',                  equipment: 'dumbbell' },
  { title: 'Bicep Curl',            description: 'Dumbbell bicep curl.',                                                 equipment: 'dumbbell' },
  { title: 'Tricep Kickback',       description: 'Dumbbell tricep kickback.',                                            equipment: 'dumbbell' },
  { title: 'Lateral Raise',         description: 'Dumbbell lateral raise — medial deltoid.',                             equipment: 'dumbbell' },
  { title: 'Goblet Squat',          description: 'Dumbbell goblet squat — beginner-friendly squat pattern.',             equipment: 'dumbbell' },

  // ── Bodyweight upper ─────────────────────────────────────────────────────
  { title: 'Push-ups',              description: 'Standard push-up — chest, tricep, anterior delt.',                     equipment: 'bodyweight' },
  { title: 'Diamond Push-ups',      description: 'Close-grip push-up — greater tricep emphasis.',                        equipment: 'bodyweight' },
  { title: 'Wide Push-ups',         description: 'Wide-stance push-up — greater chest emphasis.',                        equipment: 'bodyweight' },
  { title: 'Pike Push-ups',         description: 'Hips high push-up — shoulder and upper chest.',                        equipment: 'bodyweight' },
  { title: 'Archer Push-ups',       description: 'Unilateral loading push-up progression.',                              equipment: 'bodyweight' },
  { title: 'Pull-ups',              description: 'Overhand pull-up — back width, bicep.',                                equipment: 'pull-up bar' },
  { title: 'Chin-ups',              description: 'Underhand pull-up — greater bicep involvement.',                       equipment: 'pull-up bar' },
  { title: 'Neutral Grip Pull-ups', description: 'Parallel grip pull-up — joint-friendly variation.',                    equipment: 'pull-up bar' },
  { title: 'Negative Pull-ups',     description: 'Slow eccentric-only pull-up — build to first full rep.',               equipment: 'pull-up bar' },
  { title: 'Australian Pull-ups',   description: 'Horizontal row under bar — inverted row / beginner pulling.',          equipment: 'low bar' },
  { title: 'Inverted Row',          description: 'Table or rings inverted row — horizontal pull.',                        equipment: 'rings/bar' },
  { title: 'Dips',                  description: 'Parallel bar dips — chest, tricep, shoulder.',                         equipment: 'dip bars' },
  { title: 'Ring Push-ups',         description: 'Push-up on gymnastic rings — increased stability demand.',             equipment: 'rings' },
  { title: 'Ring Dips',             description: 'Dip on gymnastic rings — advanced pushing.',                           equipment: 'rings' },
  { title: 'Ring Rows',             description: 'Row on gymnastic rings — scalable horizontal pull.',                   equipment: 'rings' },
  { title: 'Band Pull-Aparts',      description: 'Resistance band — rear delt and upper back health.',                   equipment: 'band' },

  // ── Bodyweight core ──────────────────────────────────────────────────────
  { title: 'Plank',                 description: 'Isometric core hold — anterior chain stability.',                       equipment: 'bodyweight' },
  { title: 'Side Plank',            description: 'Lateral isometric core — oblique and hip abductor.',                   equipment: 'bodyweight' },
  { title: 'Hollow Body Hold',      description: 'Gymnastics core skill — posterior pelvic tilt, full tension.',         equipment: 'bodyweight' },
  { title: 'Hollow Body Rock',      description: 'Dynamic hollow body — maintains tension through range.',               equipment: 'bodyweight' },
  { title: 'Dead Bug',              description: 'Anti-extension core — contralateral arm/leg with neutral spine.',      equipment: 'bodyweight' },
  { title: 'Leg Raises',            description: 'Lying leg raise — lower abdominal and hip flexor.',                   equipment: 'bodyweight' },
  { title: 'Bicycle Crunches',      description: 'Rotational crunch — obliques and rectus abdominis.',                   equipment: 'bodyweight' },
  { title: 'Mountain Climbers',     description: 'Dynamic core — cardio and anti-rotation.',                             equipment: 'bodyweight' },
  { title: 'L-sit Hold',            description: 'Gymnastics compression strength — hip flexors, core, tricep.',        equipment: 'parallettes' },

  // ── Bodyweight lower ─────────────────────────────────────────────────────
  { title: 'Squats',                description: 'Bodyweight squat — fundamental lower body pattern.',                   equipment: 'bodyweight' },
  { title: 'Jump Squats',           description: 'Explosive squat jump — lower body power.',                             equipment: 'bodyweight' },
  { title: 'Lunges',                description: 'Walking or stationary lunge — unilateral lower body.',                 equipment: 'bodyweight' },
  { title: 'Reverse Lunges',        description: 'Reverse lunge — easier on knees than forward lunge.',                  equipment: 'bodyweight' },
  { title: 'Split Squats',          description: 'Stationary split squat — unilateral quad and glute.',                  equipment: 'bodyweight' },
  { title: 'Bulgarian Split Squats',description: 'Rear-foot elevated split squat — advanced unilateral lower body.',    equipment: 'bench' },
  { title: 'Step-ups',              description: 'Unilateral step-up — glute and quad, joint-friendly.',                 equipment: 'box/step' },
  { title: 'Glute Bridges',         description: 'Supine hip thrust — glute activation.',                               equipment: 'bodyweight' },
  { title: 'Hip Thrusts',           description: 'Bench-supported hip thrust — peak glute contraction.',                 equipment: 'bench' },
  { title: 'Single-leg RDL',        description: 'Unilateral hip hinge — hamstring and balance.',                        equipment: 'bodyweight' },
  { title: 'Wall Sit',              description: 'Isometric quad hold — endurance for knee stability.',                  equipment: 'bodyweight' },
  { title: 'Calf Raises',           description: 'Standing calf raise — gastrocnemius and soleus.',                     equipment: 'bodyweight' },
  { title: 'Nordic Hamstring Curl', description: 'Eccentric hamstring — elite hamstring/knee health exercise.',          equipment: 'anchor' },

  // ── Plyometrics ───────────────────────────────────────────────────────────
  { title: 'Pogo Jumps',            description: 'Rapid ankle stiffness jumps — Achilles and calf loading, minimal knee bend.', equipment: 'bodyweight' },
  { title: 'Box Jumps',             description: 'Two-foot jump onto box — lower body power and coordination.',          equipment: 'box' },
  { title: 'Broad Jumps',           description: 'Horizontal two-foot jump — explosive hip extension.',                  equipment: 'bodyweight' },
  { title: 'Lateral Bounds',        description: 'Side-to-side single-leg bounds — frontal plane power.',               equipment: 'bodyweight' },
  { title: 'Single-leg Hops',       description: 'Forward single-leg hops — unilateral loading and landing mechanics.', equipment: 'bodyweight' },
  { title: 'Skater Jumps',          description: 'Lateral skater leap — frontal plane plyometric.',                      equipment: 'bodyweight' },
  { title: 'Depth Jumps',           description: 'Step off box and immediately jump — reactive strength.',               equipment: 'box' },
  { title: 'Tuck Jumps',            description: 'Maximal vertical jump with knee tuck.',                               equipment: 'bodyweight' },
  { title: 'Step-downs',            description: 'Slow eccentric single-leg step down — knee control and VMO.',         equipment: 'box/step' },
  { title: 'Split Jumps',           description: 'Explosive alternating lunge jump.',                                    equipment: 'bodyweight' },

  // ── Knee health specific ──────────────────────────────────────────────────
  { title: 'Terminal Knee Extensions', description: 'Band-resisted terminal knee extension — VMO and quad control at end range.', equipment: 'band' },
  { title: 'VMO Squats',            description: 'Narrow stance partial squat emphasising vastus medialis oblique.',     equipment: 'bodyweight' },
  { title: 'Short Arc Quads',       description: 'Lying quad contraction through last 30° — early knee rehab.',         equipment: 'bodyweight' },
  { title: 'Tibialis Raises',       description: 'Dorsiflexion against wall — shin, tibialis, and shin splint prevention.', equipment: 'bodyweight' },
  { title: 'Single-leg Balance',    description: 'Proprioception and ankle/knee stability hold.',                        equipment: 'bodyweight' },
  { title: 'Cossack Squats',        description: 'Deep lateral squat — hip mobility and medial knee control.',          equipment: 'bodyweight' },
  { title: 'Slow Eccentric Squats', description: '5-second lowering squat — tendon loading for patellar health.',       equipment: 'bodyweight' },

  // ── Warmup / mobility ────────────────────────────────────────────────────
  { title: 'Jumping Jacks',         description: 'General warmup — raises heart rate and body temperature.',             equipment: 'bodyweight' },
  { title: 'High Knees',            description: 'Running in place with exaggerated knee drive.',                        equipment: 'bodyweight' },
  { title: 'Leg Swings',            description: 'Dynamic hip flexor and hamstring warmup — front/back and lateral.',   equipment: 'bodyweight' },
  { title: 'Hip Circles',           description: 'Hip joint mobilisation — 360° rotation.',                             equipment: 'bodyweight' },
  { title: 'Arm Circles',           description: 'Shoulder joint warmup — forward and backward.',                        equipment: 'bodyweight' },
  { title: 'Inchworm',              description: 'Walk hands out to plank and back — shoulder, core, hamstring warmup.', equipment: 'bodyweight' },
  { title: 'World\'s Greatest Stretch', description: 'Lunge with thoracic rotation — hip, groin, thoracic spine.',     equipment: 'bodyweight' },
  { title: 'Cat-Cow',               description: 'Spinal flexion/extension — lumbar and thoracic mobility.',            equipment: 'bodyweight' },
  { title: 'Hip 90/90 Stretch',     description: 'Seated internal/external hip rotation — hip capsule mobility.',       equipment: 'bodyweight' },
  { title: 'Glute Activation Walk', description: 'Band walk — glute med activation before lower body session.',         equipment: 'band' },
  { title: 'Thoracic Rotations',    description: 'Side-lying thoracic spine rotation — upper back mobility.',           equipment: 'bodyweight' },
  { title: 'Quadruped Hip Extension', description: 'On all fours glute kickback — glute activation.',                  equipment: 'bodyweight' },
  { title: 'Wrist Circles',         description: 'Wrist warmup — important before push / planche work.',                equipment: 'bodyweight' },
  { title: 'Child\'s Pose',         description: 'Resting hip and thoracic stretch — cooldown.',                        equipment: 'bodyweight' },
  { title: 'Figure-4 Stretch',      description: 'Piriformis and glute stretch — IT band and hip external rotators.',   equipment: 'bodyweight' },
  { title: 'Doorway Chest Stretch', description: 'Pec major and anterior delt stretch — cooldown after pressing.',      equipment: 'bodyweight' },
  { title: 'Hamstring Stretch',     description: 'Standing or seated hamstring lengthening — cooldown.',                 equipment: 'bodyweight' },
  { title: 'Couch Stretch',         description: 'Hip flexor and quad stretch — essential after heavy squat sessions.', equipment: 'bodyweight' },
];

// ---------------------------------------------------------------------------
// Workout program definitions
// ---------------------------------------------------------------------------

const PROGRAMS = [

  // ── 1. Starter Strength ────────────────────────────────────────────────────
  {
    name: 'Starter Strength',
    description:
      'Linear barbell progression for beginners. Alternate A and B each session, 3×/week with a rest day between. ' +
      'Add 2.5 kg to squat and press each session, 5 kg to deadlift. Stall? Deload 10% and build back.',
    color: 1,
    days: [
      {
        title: 'Workout A — Squat / Bench / Deadlift',
        description: 'Classic push + hinge session. Warm-up sets not listed — work up gradually.',
        warmup: [
          { title: 'Jumping Jacks',    sets: 1, reps: '30',  rest: 30,  rpe: 4 },
          { title: 'Hip Circles',      sets: 1, reps: '10',  rest: 30,  rpe: 3 },
          { title: 'Leg Swings',       sets: 1, reps: '10',  rest: 30,  rpe: 3 },
          { title: 'Inchworm',         sets: 1, reps: '5',   rest: 30,  rpe: 4 },
        ],
        main: [
          { title: 'Back Squat',   sets: 3, reps: '5', rest: 180, rpe: 8 },
          { title: 'Bench Press',  sets: 3, reps: '5', rest: 180, rpe: 8 },
          { title: 'Deadlift',     sets: 1, reps: '5', rest: 240, rpe: 8 },
        ],
        cooldown: [
          { title: 'Couch Stretch',   sets: 1, reps: '60s', rest: 0, rpe: 3 },
          { title: 'Hamstring Stretch', sets: 1, reps: '60s', rest: 0, rpe: 3 },
        ],
      },
      {
        title: 'Workout B — Squat / Press / Row',
        description: 'Pull emphasis session. Alternate with Workout A each training day.',
        warmup: [
          { title: 'Jumping Jacks',    sets: 1, reps: '30',  rest: 30,  rpe: 4 },
          { title: 'Arm Circles',      sets: 1, reps: '10',  rest: 30,  rpe: 3 },
          { title: 'Thoracic Rotations', sets: 1, reps: '10', rest: 30, rpe: 3 },
          { title: 'Inchworm',         sets: 1, reps: '5',   rest: 30,  rpe: 4 },
        ],
        main: [
          { title: 'Back Squat',      sets: 3, reps: '5', rest: 180, rpe: 8 },
          { title: 'Overhead Press',  sets: 3, reps: '5', rest: 180, rpe: 8 },
          { title: 'Barbell Row',     sets: 3, reps: '5', rest: 180, rpe: 8 },
        ],
        cooldown: [
          { title: 'Doorway Chest Stretch', sets: 1, reps: '60s', rest: 0, rpe: 3 },
          { title: 'Couch Stretch',         sets: 1, reps: '60s', rest: 0, rpe: 3 },
        ],
      },
    ],
  },

  // ── 2. Reddit BWF Recommended Routine ─────────────────────────────────────
  {
    name: 'BWF Recommended Routine',
    description:
      'Reddit r/bodyweightfitness Recommended Routine. 3×/week full body. ' +
      'Progress each movement through its progression ladder; move up when you can complete all sets at the top rep range. ' +
      'Rest 2–3 min between strength sets.',
    color: 2,
    days: [
      {
        title: 'BWF Full Body Session',
        description:
          'This same session is repeated every training day. Skill work first, then strength pairs, then core.',
        warmup: [
          { title: 'Jumping Jacks',           sets: 1, reps: '30',  rest: 30,  rpe: 4 },
          { title: 'Arm Circles',             sets: 1, reps: '10',  rest: 30,  rpe: 3 },
          { title: 'Wrist Circles',           sets: 1, reps: '10',  rest: 30,  rpe: 3 },
          { title: 'Leg Swings',              sets: 1, reps: '10',  rest: 30,  rpe: 3 },
          { title: 'Hip Circles',             sets: 1, reps: '10',  rest: 30,  rpe: 3 },
          { title: 'Inchworm',                sets: 1, reps: '5',   rest: 30,  rpe: 4 },
          { title: 'World\'s Greatest Stretch', sets: 1, reps: '5', rest: 30,  rpe: 4 },
        ],
        main: [
          // Skill work
          { title: 'Single-leg Balance',   sets: 2, reps: '30s', rest: 60,  rpe: 4,  note: 'Handstand wall hold or L-sit accumulation — pick your skill goal' },

          // Pair 1: Pull + Push
          { title: 'Australian Pull-ups',  sets: 3, reps: '5-8', rest: 90,  rpe: 7,  note: 'Progress: incline rows → Australian pull-ups → pull-ups' },
          { title: 'Dips',                 sets: 3, reps: '5-8', rest: 90,  rpe: 7,  note: 'Progress: bench dips → parallel bar dips → ring dips' },

          // Pair 2: Pull + Push
          { title: 'Pull-ups',             sets: 3, reps: '5-8', rest: 90,  rpe: 7,  note: 'Progress: negative pull-ups → pull-ups → weighted pull-ups' },
          { title: 'Push-ups',             sets: 3, reps: '5-8', rest: 90,  rpe: 7,  note: 'Progress: incline → standard → diamond → archer' },

          // Pair 3: Hinge + Squat
          { title: 'Romanian Deadlift',    sets: 3, reps: '8-12', rest: 90, rpe: 7,  note: 'Single-leg RDL if equipment limited' },
          { title: 'Squats',               sets: 3, reps: '8-12', rest: 90, rpe: 7,  note: 'Progress: squat → Bulgarian split squat → pistol squat' },

          // Core
          { title: 'Hollow Body Hold',     sets: 3, reps: '20s', rest: 60,  rpe: 6,  note: 'Tuck → hollow → full hollow' },
          { title: 'Side Plank',           sets: 3, reps: '20s', rest: 60,  rpe: 6 },
        ],
        cooldown: [
          { title: 'Child\'s Pose',        sets: 1, reps: '60s', rest: 0, rpe: 2 },
          { title: 'Figure-4 Stretch',     sets: 1, reps: '60s', rest: 0, rpe: 2 },
          { title: 'Hamstring Stretch',    sets: 1, reps: '60s', rest: 0, rpe: 2 },
          { title: 'Doorway Chest Stretch', sets: 1, reps: '60s', rest: 0, rpe: 2 },
          { title: 'Couch Stretch',        sets: 1, reps: '60s', rest: 0, rpe: 2 },
        ],
      },
    ],
  },

  // ── 3. Plyometrics for Knee Health ─────────────────────────────────────────
  {
    name: 'Plyometrics for Knee Health',
    description:
      'Progressive plyometric program targeting knee durability and resilience. ' +
      'Based on sports-medicine loading principles: bilateral before unilateral, low intensity before high. ' +
      'Complete 2×/week with 48h between sessions. Clear each phase before advancing.',
    color: 3,
    days: [
      {
        title: 'Phase 1 — Activation & Landing Mechanics',
        description:
          'Foundation session. Focus is quality over quantity. ' +
          'Land softly, absorb through hips — no valgus collapse. Perform for 2–3 weeks.',
        warmup: [
          { title: 'Jumping Jacks',           sets: 1, reps: '20', rest: 30, rpe: 4 },
          { title: 'Leg Swings',              sets: 1, reps: '10', rest: 30, rpe: 3 },
          { title: 'Hip Circles',             sets: 1, reps: '10', rest: 30, rpe: 3 },
          { title: 'Glute Activation Walk',   sets: 1, reps: '15', rest: 30, rpe: 3 },
          { title: 'Glute Bridges',           sets: 2, reps: '15', rest: 30, rpe: 4 },
          { title: 'Terminal Knee Extensions', sets: 2, reps: '15', rest: 30, rpe: 4 },
        ],
        main: [
          { title: 'Single-leg Balance',   sets: 3, reps: '30s', rest: 45, rpe: 4, note: 'Eyes open → eyes closed → unstable surface' },
          { title: 'VMO Squats',           sets: 3, reps: '15',  rest: 60, rpe: 5, note: 'Narrow stance, emphasise inner quad' },
          { title: 'Slow Eccentric Squats', sets: 3, reps: '10', rest: 90, rpe: 6, note: '5-second lower, 1-second stand' },
          { title: 'Tibialis Raises',      sets: 3, reps: '20',  rest: 45, rpe: 4 },
          { title: 'Step-ups',             sets: 3, reps: '10',  rest: 60, rpe: 5, note: 'Use a low step (20–30 cm). Drive through heel.' },
          { title: 'Step-downs',           sets: 3, reps: '8',   rest: 60, rpe: 6, note: 'Slow eccentric step down — key VMO control exercise' },
          { title: 'Pogo Jumps',           sets: 3, reps: '20',  rest: 60, rpe: 5, note: 'Minimal knee bend, rapid ankle rebound. Progress to single-leg.' },
        ],
        cooldown: [
          { title: 'Cossack Squats',       sets: 1, reps: '8',   rest: 0, rpe: 3 },
          { title: 'Couch Stretch',        sets: 1, reps: '60s', rest: 0, rpe: 3 },
          { title: 'Figure-4 Stretch',     sets: 1, reps: '60s', rest: 0, rpe: 3 },
          { title: 'Tibialis Raises',      sets: 1, reps: '20',  rest: 0, rpe: 3 },
        ],
      },
      {
        title: 'Phase 2 — Bilateral Power',
        description:
          'Introduce bilateral plyometrics with full ground contact. ' +
          'Land and absorb for 1–2 seconds before repeating — not continuous. Perform for 2–3 weeks.',
        warmup: [
          { title: 'Jumping Jacks',           sets: 1, reps: '30', rest: 30, rpe: 4 },
          { title: 'High Knees',              sets: 1, reps: '20', rest: 30, rpe: 5 },
          { title: 'Leg Swings',              sets: 1, reps: '10', rest: 30, rpe: 3 },
          { title: 'Glute Bridges',           sets: 2, reps: '15', rest: 30, rpe: 4 },
          { title: 'Terminal Knee Extensions', sets: 2, reps: '15', rest: 30, rpe: 4 },
          { title: 'Slow Eccentric Squats',   sets: 2, reps: '5',  rest: 60, rpe: 5 },
        ],
        main: [
          { title: 'Box Jumps',      sets: 4, reps: '5',  rest: 90, rpe: 7, note: 'Step down — do not jump down. Reset between reps.' },
          { title: 'Broad Jumps',    sets: 4, reps: '5',  rest: 90, rpe: 7, note: 'Stick each landing for 2 sec before next rep.' },
          { title: 'Jump Squats',    sets: 3, reps: '8',  rest: 90, rpe: 7, note: 'Land with soft knees, hip back.' },
          { title: 'Step-downs',     sets: 3, reps: '10', rest: 60, rpe: 6, note: 'Continue eccentric control work.' },
          { title: 'Nordic Hamstring Curl', sets: 3, reps: '5', rest: 120, rpe: 8, note: 'Most effective hamstring/knee injury prevention exercise.' },
          { title: 'Pogo Jumps',     sets: 3, reps: '20', rest: 60, rpe: 6, note: 'Can add single-leg pogo at end of sets.' },
        ],
        cooldown: [
          { title: 'Child\'s Pose',     sets: 1, reps: '60s', rest: 0, rpe: 2 },
          { title: 'Couch Stretch',     sets: 1, reps: '60s', rest: 0, rpe: 3 },
          { title: 'Calf Raises',       sets: 1, reps: '20',  rest: 0, rpe: 3, note: 'Slow eccentric — Achilles maintenance.' },
          { title: 'Hamstring Stretch', sets: 1, reps: '60s', rest: 0, rpe: 3 },
        ],
      },
      {
        title: 'Phase 3 — Unilateral & Reactive',
        description:
          'Unilateral loading and reactive (continuous) plyometrics. ' +
          'Requires solid Phase 1 & 2 completion. Perform for 3+ weeks before sport return.',
        warmup: [
          { title: 'Jumping Jacks',           sets: 1, reps: '30', rest: 30, rpe: 4 },
          { title: 'High Knees',              sets: 1, reps: '20', rest: 30, rpe: 5 },
          { title: 'Glute Bridges',           sets: 2, reps: '15', rest: 30, rpe: 4 },
          { title: 'Terminal Knee Extensions', sets: 2, reps: '15', rest: 30, rpe: 4 },
          { title: 'Box Jumps',               sets: 2, reps: '3',  rest: 60, rpe: 6, note: 'Warmup to prime CNS.' },
        ],
        main: [
          { title: 'Single-leg Hops',  sets: 4, reps: '5',  rest: 90, rpe: 7, note: 'Forward. Stick landing 2 sec.' },
          { title: 'Lateral Bounds',   sets: 4, reps: '6',  rest: 90, rpe: 7, note: '3 each side. Land and absorb, then bound back.' },
          { title: 'Skater Jumps',     sets: 3, reps: '10', rest: 90, rpe: 7, note: 'Continuous side-to-side when ready.' },
          { title: 'Depth Jumps',      sets: 3, reps: '5',  rest: 120, rpe: 8, note: 'Step off 30cm box. Minimise ground contact time. Advanced.' },
          { title: 'Split Jumps',      sets: 3, reps: '8',  rest: 90, rpe: 7, note: 'Alternating lunge jump — frontal and sagittal plane.' },
          { title: 'Nordic Hamstring Curl', sets: 3, reps: '6', rest: 120, rpe: 8 },
          { title: 'Step-downs',       sets: 2, reps: '10', rest: 60, rpe: 6, note: 'Maintenance.' },
        ],
        cooldown: [
          { title: 'Cossack Squats',     sets: 1, reps: '8',   rest: 0, rpe: 3 },
          { title: 'Figure-4 Stretch',   sets: 1, reps: '60s', rest: 0, rpe: 3 },
          { title: 'Couch Stretch',      sets: 1, reps: '60s', rest: 0, rpe: 3 },
          { title: 'Hamstring Stretch',  sets: 1, reps: '60s', rest: 0, rpe: 3 },
          { title: 'Tibialis Raises',    sets: 1, reps: '20',  rest: 0, rpe: 3 },
          { title: 'Calf Raises',        sets: 1, reps: '20',  rest: 0, rpe: 3, note: 'Slow eccentric — Achilles maintenance.' },
        ],
      },
    ],
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function upsertExercise(title, description, equipment, exerciseType, owner) {
  const existing = await Task.findOne({ title, type: exerciseType._id, isTemplate: true });
  if (existing) return existing;

  // Store equipment + inferred muscle group structurally (metadata.workout) so
  // the picker can filter the bank; keep the "Equipment:" description clause for
  // backward-compatible parsing.
  const workout = {};
  if (equipment) workout.equipment = equipment;
  const muscleGroups = inferMuscleGroups(title, description);
  if (muscleGroups.length > 0) workout.muscleGroups = muscleGroups;

  return Task.create({
    title,
    description: `${description}${equipment ? `  Equipment: ${equipment}.` : ''}`,
    type: exerciseType._id,
    owner: owner._id,
    isTemplate: true,
    state: 'todo',
    ...(Object.keys(workout).length > 0 ? { metadata: { workout } } : {}),
  });
}

async function buildProgram(program, user, exerciseType, exerciseMap) {
  // Check if this program already exists for this user
  const existing = await List.findOne({ owner: user._id, name: program.name, type: 'workout' });
  if (existing) {
    console.log(`  ⚠️  Program already exists: "${program.name}" — skipping`);
    return;
  }

  const list = await List.create({
    name: program.name,
    type: 'workout',
    color: program.color,
    owner: user._id,
    members: [user._id],
    settings: {
      allowMemberAdd: false,
      trackHistory: true,
      workout: {
        showRestTimers: true,
        showTempo: false,
        showRPE: true,
        playRestEndSound: true,
        defaultWeightUnit: 'kg',
      },
    },
  });

  let dayIndex = 0;
  for (const day of program.days) {
    const workoutDay = await Task.create({
      title: day.title,
      description: day.description,
      owner: user._id,
      assignees: [user._id],
      list: list._id,
      state: 'todo',
      sortOrder: dayIndex++,
      metadata: {
        workout: {
          phase: program.name,
          warmupCount: day.warmup.length,
          setCount: day.main.length,
          totalExercises: day.warmup.length + day.main.length + day.cooldown.length,
        },
      },
    });

    const allSections = [
      { items: day.warmup, type: 'warmup' },
      { items: day.main, type: 'exercise' },
      { items: day.cooldown, type: 'cooldown' },
    ];

    let exOrder = 0;
    for (const { items, type } of allSections) {
      for (const ex of items) {
        // Find the matching template (case-insensitive fallback)
        const templateTask = exerciseMap.get(ex.title) ||
          exerciseMap.get(ex.title.toLowerCase()) ||
          null;

        await Task.create({
          title: ex.title,
          description: ex.note || '',
          owner: user._id,
          assignees: [user._id],
          list: list._id,
          parent: workoutDay._id,
          state: 'todo',
          sortOrder: exOrder++,
          templateRef: templateTask ? templateTask._id : undefined,
          metadata: {
            workout: {
              type,
              sets: ex.sets,
              reps: String(ex.reps),
              rest: ex.rest,
              rpe: ex.rpe,
            },
          },
        });
      }
    }

    console.log(`    ✅ Created day: ${workoutDay.title}`);
  }

  console.log(`  ✅ Created program: "${program.name}"`);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const userEmail = process.argv[2];
  if (!userEmail) {
    console.error('Usage: node src/scripts/seed-exercise-bank.js <userEmail>');
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected to MongoDB\n');

  // Find user
  const user = await User.findOne({ email: userEmail });
  if (!user) {
    console.error(`❌ No user found with email: ${userEmail}`);
    process.exit(1);
  }
  console.log(`👤 User: ${user.name} (${user.email})\n`);

  // Ensure types exist
  let exerciseType = await Type.findOne({ name: 'exercise' });
  if (!exerciseType) {
    exerciseType = await Type.create({ name: 'exercise', format: 'checkbox' });
    console.log('Created exercise type');
  }

  let workoutType = await Type.findOne({ name: 'workout' });
  if (!workoutType) {
    workoutType = await Type.create({ name: 'workout', format: 'workout-list' });
    console.log('Created workout type');
  }

  // ── Exercise bank ──────────────────────────────────────────────────────────
  console.log('--- Building exercise bank ---');

  // Load exercises already owned by this user so we can reference them
  const existingUserExercises = await Task.find({
    owner: user._id,
    isTemplate: true,
    type: exerciseType._id,
  });
  console.log(`Found ${existingUserExercises.length} existing exercise(s) for this user`);

  const exerciseMap = new Map(); // title → Task
  for (const ex of existingUserExercises) {
    exerciseMap.set(ex.title, ex);
  }

  let created = 0;
  let skipped = 0;

  for (const def of EXERCISES) {
    if (exerciseMap.has(def.title)) {
      skipped++;
      continue;
    }
    const task = await upsertExercise(def.title, def.description, def.equipment, exerciseType, user);
    exerciseMap.set(task.title, task);
    created++;
    process.stdout.write('.');
  }
  console.log(`\n✅ Exercise bank: ${created} created, ${skipped} already existed\n`);

  // ── Workout programs ───────────────────────────────────────────────────────
  console.log('--- Building workout programs ---');
  for (const program of PROGRAMS) {
    console.log(`\n📋 ${program.name}`);
    await buildProgram(program, user, exerciseType, exerciseMap);
  }

  console.log('\n✅ All done!');
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal error:', err);
  process.exit(1);
});
