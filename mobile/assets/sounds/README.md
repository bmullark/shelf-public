# Audio Assets

Timer cues for the workout rest timer, timed sets and the Round Timer
(see `docs/features/round-timer.md`). Synthesised 22.05 kHz mono WAVs.

| File | Cue |
|---|---|
| `beep.wav` | Last 3 seconds of a count-in / rest |
| `round_bell.wav` | Round start, rest over |
| `warning.wav` | "N seconds left" in a round |
| `round_end.wav` | Round end / finished |
| `silence.wav` | Silent loop that keeps the iOS audio session alive in the background |

Android notification sounds are copied from here by the `expo-notifications`
plugin (`sounds` in `app.config.ts`); file names must stay lowercase
letters/underscores.
