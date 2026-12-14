/*
Copyright 2026 Google LLC

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    https://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

import type { MusicalClip, MusicalNote } from '../music'
import { parseKeySignature } from './pitch-spelling'
import type { Clef, Score, ScoreEvent } from './types'

// Display quantization only; playback always uses the original performance.
const ticksPerBeat = 4
const maxBars = 32
const durations = [
  { ticks: 16, duration: 'w', dotted: false },
  { ticks: 12, duration: 'h', dotted: true },
  { ticks: 8, duration: 'h', dotted: false },
  { ticks: 6, duration: 'q', dotted: true },
  { ticks: 4, duration: 'q', dotted: false },
  { ticks: 3, duration: '8', dotted: true },
  { ticks: 2, duration: '8', dotted: false },
  { ticks: 1, duration: '16', dotted: false },
]

function staffLayout(notes: MusicalNote[]): { clefs: Clef[]; split: number } {
  const pitches = [...new Set(notes.map(note => note.pitch))].sort((a, b) => a - b)
  const low = pitches[0] ?? 60
  const high = pitches.at(-1) ?? 60
  if (low >= 55 || high < 60 || high - low < 14) {
    const average = pitches.reduce((sum, pitch) => sum + pitch, 0) / Math.max(1, pitches.length)
    return { clefs: [average >= 57 ? 'treble' : 'bass'], split: 60 }
  }
  let split = 60
  let largestGap = 5
  for (let index = 1; index < pitches.length; index++) {
    const gap = pitches[index] - pitches[index - 1]
    if (pitches[index - 1] >= 42 && pitches[index] <= 75 && gap > largestGap) {
      largestGap = gap
      split = (pitches[index - 1] + pitches[index]) / 2
    }
  }
  return { clefs: ['treble', 'bass'], split }
}

export function buildScore(clip: MusicalClip): Score {
  const [numerator, denominator] = clip.timeSignature
  if (!Number.isInteger(numerator) || numerator < 1 || numerator > 16 || ![2, 4, 8, 16].includes(denominator)) {
    throw new Error('Sheet music supports meters with 1–16 beats and a 2, 4, 8, or 16 denominator.')
  }
  const beatsPerBar = numerator * 4 / denominator
  const barTicks = beatsPerBar * ticksPerBeat
  const { clefs, split } = staffLayout(clip.notes)
  const notes = clip.notes.map(note => {
    const start = Math.round(note.startBeat * ticksPerBeat)
    return { ...note, start, end: Math.max(start + 1, Math.round((note.startBeat + note.durationBeats) * ticksPerBeat)) }
  })
  const totalTicks = Math.max(barTicks, ...notes.map(note => note.end))
  const barCount = Math.min(maxBars, Math.ceil(totalTicks / barTicks))
  const bars = Array.from({ length: barCount }, (_, index) => {
    const from = index * barTicks
    const to = from + barTicks
    const events: Partial<Record<Clef, ScoreEvent[]>> = {}
    for (const clef of clefs) {
      const part = notes.filter(note => clefs.length === 1 || (clef === 'treble' ? note.pitch >= split : note.pitch < split))
      const cuts = [...new Set([from, to, ...part.flatMap(note => [note.start, note.end]).filter(tick => tick > from && tick < to)])].sort((a, b) => a - b)
      events[clef] = []
      for (let cut = 0; cut < cuts.length - 1; cut++) {
        let tick = cuts[cut]
        const end = cuts[cut + 1]
        const sounding = part.filter(note => note.start <= tick && note.end > tick)
        const pitches = [...new Set(sounding.map(note => note.pitch))].sort((a, b) => a - b)
        const wholeRest = !pitches.length && tick === from && end === to
        if (wholeRest) {
          events[clef]!.push({ startBeat: tick / ticksPerBeat, durationBeats: beatsPerBar, duration: 'w', dotted: false, pitches: [], notes: [] })
          continue
        }
        while (tick < end) {
          const local = tick - from
          // Expose beat 3 in 4/4, except whole notes and beat-1 dotted halves.
          const crossesHalf = numerator === 4 && denominator === 4 && local < 8 && end - from > 8
          const wholeOrDottedHalf = pitches.length && local === 0 && [12, 16].includes(end - tick)
          let boundary = crossesHalf && !wholeOrDottedHalf ? from + 8 : end
          // Offbeat values and rests must not hide the next beat.
          if (local % 4 || !pitches.length) boundary = Math.min(boundary, tick + (4 - local % 4))
          const value = durations.find(candidate => candidate.ticks <= boundary - tick)!
          events[clef]!.push({
            startBeat: tick / ticksPerBeat, durationBeats: value.ticks / ticksPerBeat,
            duration: value.duration, dotted: value.dotted, pitches,
            notes: sounding.map(({ id, pitch }) => ({ id, pitch })),
          })
          tick += value.ticks
        }
      }
    }
    return { startBeat: from / ticksPerBeat, events }
  })
  return { key: parseKeySignature(clip.key), timeSignature: clip.timeSignature, beatsPerBar, clefs, bars, truncated: Math.ceil(totalTicks / barTicks) > maxBars }
}

export function tiedPitches(previous: ScoreEvent, next: ScoreEvent) {
  if (previous.startBeat + previous.durationBeats !== next.startBeat) return []
  return previous.pitches.filter(pitch => previous.notes.some(note => note.pitch === pitch && next.notes.some(other => other.id === note.id)))
}
