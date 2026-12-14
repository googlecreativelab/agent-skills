# Rhythmic Decomposition, Voice Splitting & VexFlow Adapter Reference

## 1. Metric Rhythmic Decomposition (Elaine Gould's *Behind Bars* Rules)

Standard Western notation does not allow arbitrary float durations or notes that obscure the metric mid-point of a measure.

```ts
export type DecomposedDuration = {
  duration: 'w' | 'h' | 'q' | '8' | '16' | '32'
  isDotted: boolean
  durationBeats: number
}

const STANDARD_DURATIONS: DecomposedDuration[] = [
  { durationBeats: 4.0, duration: 'w', isDotted: false },
  { durationBeats: 3.0, duration: 'h', isDotted: true },
  { durationBeats: 2.0, duration: 'h', isDotted: false },
  { durationBeats: 1.5, duration: 'q', isDotted: true },
  { durationBeats: 1.0, duration: 'q', isDotted: false },
  { durationBeats: 0.75, duration: '8', isDotted: true },
  { durationBeats: 0.5, duration: '8', isDotted: false },
  { durationBeats: 0.375, duration: '16', isDotted: true },
  { durationBeats: 0.25, duration: '16', isDotted: false },
  { durationBeats: 0.125, duration: '32', isDotted: false },
]

export function beatsToVexDurations(beats: number): DecomposedDuration[] {
  const result: DecomposedDuration[] = []
  let remaining = Math.max(0.125, Number(beats.toFixed(3)))
  while (remaining >= 0.12) {
    const match = STANDARD_DURATIONS.find((d) => remaining >= d.durationBeats - 0.01)
    if (!match) {
      result.push({ duration: '32', isDotted: false, durationBeats: 0.125 })
      break
    }
    result.push({ ...match })
    remaining = Number((remaining - match.durationBeats).toFixed(3))
  }
  return result
}

export function decomposeMetricSpan(
  startInBar: number,
  durationBeats: number,
  beatsPerBar: number,
  timeSignature: [number, number] = [4, 4],
  isRest = false,
): DecomposedDuration[] {
  const start = Number(startInBar.toFixed(3))
  const dur = Number(durationBeats.toFixed(3))
  const endInBar = Number((start + dur).toFixed(3))
  if (dur <= 0.01) return []

  // Rule 1: Whole-measure rest is always 'w'
  if (isRest && Math.abs(start) < 0.01 && Math.abs(dur - beatsPerBar) < 0.01) {
    return [{ duration: 'w', isDotted: false, durationBeats: dur }]
  }

  // Rule 2: Whole note and beat-1 dotted-half note in 4/4 do not split at beat 2.0
  if (!isRest && timeSignature[0] === 4 && timeSignature[1] === 4 && Math.abs(start) < 0.01) {
    if (Math.abs(dur - 4.0) < 0.01) return [{ duration: 'w', isDotted: false, durationBeats: 4.0 }]
    if (Math.abs(dur - 3.0) < 0.01) return [{ duration: 'h', isDotted: true, durationBeats: 3.0 }]
  }

  // Rule 3: The Half-Bar Rule in 4/4 (split across beat 2.0 and tie)
  if (timeSignature[0] === 4 && timeSignature[1] === 4 && start < 1.99 && endInBar > 2.01) {
    const part1 = decomposeMetricSpan(start, 2.0 - start, beatsPerBar, timeSignature, isRest)
    const part2 = decomposeMetricSpan(2.0, endInBar - 2.0, beatsPerBar, timeSignature, isRest)
    return [...part1, ...part2]
  }

  // Rule 4: Rests split cleanly on beat boundaries unless it is a valid half rest on beat 1 or 3
  if (isRest) {
    if (
      timeSignature[0] === 4 &&
      timeSignature[1] === 4 &&
      (Math.abs(start) < 0.01 || Math.abs(start - 2.0) < 0.01) &&
      Math.abs(dur - 2.0) < 0.01
    ) {
      return [{ duration: 'h', isDotted: false, durationBeats: 2.0 }]
    }
    const nextBeat = Math.floor(start + 0.01) + 1
    if (endInBar > nextBeat + 0.01) {
      return [
        ...decomposeMetricSpan(start, nextBeat - start, beatsPerBar, timeSignature, true),
        ...decomposeMetricSpan(nextBeat, endInBar - nextBeat, beatsPerBar, timeSignature, true),
      ]
    }
  }

  return beatsToVexDurations(dur)
}
```

---

## 2. Adaptive Piano Hand Splitting (`splitPianoHands`)

When rendering a single-channel MIDI clip onto a Piano Grand Staff, a naive fixed split at Middle C (`60`) often slices chords awkwardly or splits a left-hand accompaniment figure across both staves.

Instead:
1. Scan unique pitches in the clip between `42` (`F#2`) and `75` (`D#5`) for the largest semitone gap (`>= 6` semitones) and set its midpoint as `adaptiveSplit` (defaulting to `60`).
2. Group simultaneous notes at each onset beat (`onsetCluster`):
   - If the cluster span is `<= 12` semitones (one hand span) and sits near `adaptiveSplit`, keep the entire chord in one hand based on voice continuity (`lastTreblePitch` vs `lastBassPitch`).
   - If the cluster spans `> 12` semitones, partition the upper octave into `trebleNotes` and the lower notes into `bassNotes`.

---

## 3. VexFlow Key Formatting & Measure Accidental Tracking

VexFlow expects keys formatted as `"<letter><accidental>/<octave>"` (e.g., `"c/4"`, `"f#/4"`, `"bb/3"`, `"b#/3"`, `"f##/4"`).

```ts
import { spellPitch } from './pitchSpelling'

/** Convert a MIDI pitch to its written letter, accidental, and octave in this key. */
export function midiToVexFlowKey(
  pitch: number,
  keySignature = 'C',
): { key: string; accidental?: string } {
  const { name, octave } = spellPitch(pitch, keySignature)
  const accidental = name.slice(1) || undefined
  return { key: `${name.toLowerCase()}/${octave}`, accidental }
}
```

- Notice that `midiToVexFlowKey(60, 'C#')` produces `{ key: 'b#/3', accidental: '#' }` because `spellPitch` assigns the octave to the written letter (`B`), not `Math.floor(60 / 12) - 1`.
- Track active accidentals per measure in a `Map<string, string>` keyed by `"${letter}/${octave}"` initialized from the key signature's diatonic accidentals.
- Only attach a `new Vex.Flow.Accidental(acc)` to a `StaveNote` when the note's accidental differs from the current state in that measure for that letter+octave, then update the map (emitting `"n"` when reverting an altered pitch back to natural).
