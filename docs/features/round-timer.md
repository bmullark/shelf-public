# Round Timer

An interval timer for BJJ, boxing, MMA, Tabata and circuits. Mobile only.
Reached from **More → Round timer** and from the active workout's **⋯ → Round
timer** menu. Related: [Workout Tracking](workout.md) (rest timer and timed sets
use the same engine and audio).

## Configuration

| Setting | Range | Notes |
|---|---|---|
| Rounds | 1–99, or **Until stopped** | Open-ended runs until Stop |
| Round | 0:05–60:00 | Steps: 5s under 1 min, 15s under 5 min, then 30s |
| Rest | 0 (none)–30:00 | No rest after the final round |
| Count-in | 0 (off)–1:00 | Before round 1 only |
| Warning before end | 0 (off)–round length − 1s | e.g. the "10 seconds" clapper |

Presets: **BJJ** 6×5:00/1:00, **Boxing** 12×3:00/1:00, **MMA** 3×5:00/1:00,
**Tabata** 8×0:20/0:10, **Circuit** ∞×0:45/0:15. The last-used config is kept
on the device (`AsyncStorage` key `round_timer_config_v1`); nothing is stored
on the server.

While running: Pause/Resume, Stop (with confirmation, also on back), and
**Skip** (skip rest / end the round early). The screen stays awake.

## Cues

| Cue | When | Sound |
|---|---|---|
| `countdown` | Last 3s of the count-in and of each rest | short beep |
| `roundStart` | Each round starts | single bell |
| `warning` | `warningSeconds` before a round ends | triple click |
| `roundEnd` | A round ends (followed by rest) | triple bell |
| `finish` | Final round ends | triple bell |

Sounds are generated WAVs in `mobile/assets/sounds/`.

## Engine

Pure functions in `packages/shared/src/utils/roundTimer.ts` (types in
`types-workout.ts`), tested in `mobile/src/utils/__tests__/roundTimer.test.ts`:

- `roundTimerSnapshot(config, elapsedMs)` → phase (`countIn | work | rest | done`), round, remaining.
- `roundTimerCue(config, prev, next)` → which cue (if any) a tick should play. A
  large jump only cues the phase it lands in — no backlog of bells.
- `upcomingRoundTimerCues(config, fromMs, horizonMs, limit)` → future cues, for
  background alarms.
- `roundTimerPhaseEndMs`, `roundTimerTotalSeconds`, `clampRoundTimerConfig`,
  `formatTimerClock`, `roundTimerCueText`.

`mobile/src/hooks/useRoundTimer.ts` drives it from the wall clock (elapsed =
now − start, minus pauses), so the display is always right after the app comes
back. The timed-set overlay is the same hook with a 1-round config.

## Background behaviour

Goal: the user can leave the app (change music etc.) without disturbing the
clock, and bells still ring over other media.

- **Clock** — always derived from the wall clock, so it's correct whatever
  happens to JS timers.
- **Audio mode** (`utils/workoutAudio.ts`) — plays in silent mode, stays active
  in background, **mixes with others** on iOS (music keeps playing at full
  volume) and **briefly ducks others** on Android.
- **iOS** — `UIBackgroundModes: ['audio']` plus a silent looping track while a
  timer runs keep the app (and its JS timers, which keep firing in the
  background) alive, so cues play live.
- **Android** — React Native pauses JS timers when the app is backgrounded, so
  `useBackgroundAlarms` schedules the upcoming cues (up to 40, within 2h) as
  local notifications on alarm-usage channels with the cue sounds, and cancels
  them on return. `SCHEDULE_EXACT_ALARM` is requested so they ring on time;
  where the user hasn't granted exact alarms (Android 14+ default), Android may
  deliver them slightly late. Needs notification permission. Per-second
  count-in beeps aren't scheduled. A tick gap over 2.5s is treated as "was
  asleep" and resyncs without replaying a cue.

These rely on native config (`app.config.ts`: iOS background audio, Android
permission, notification sounds), so they take effect only after a new
dev-client / EAS build.

### Follow-ups

- An Android foreground service would keep JS (and live beeps) running in the
  background instead of relying on scheduled alarms.
- `expo-av` is deprecated after SDK 54 — migrate cues and video to
  `expo-audio` / `expo-video` with the SDK 55 upgrade.
