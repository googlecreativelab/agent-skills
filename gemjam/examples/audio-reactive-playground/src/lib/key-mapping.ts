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

import type { Voice } from './instrument'
import { padKeys, softGeometryPhrases, type Phrase, type Vibe } from './vibes'

export type KeyMode = 'mixed' | 'registers' | 'phrases'

export const keyModes: Record<KeyMode, { label: string; description: string }> = {
  mixed: { label: 'Mixed', description: 'Extra keys vary pitch, timing, and motion.' },
  registers: { label: 'Registers only', description: 'Extra keys shift octaves and keep the same rhythm and gesture settings.' },
  phrases: { label: 'Phrases on every key', description: 'Extra keys play their own note patterns. Hold to repeat.' },
}

type PadKey = (typeof padKeys)[number]
type Note = Phrase['notes'][number]
type Variation = {
  source: PadKey
  mixed: readonly [semitones: number, timingScale: number]
  octaves: number
  pattern: readonly (readonly [pitchIndex: number, beat: number, length: number])[]
}

const variations: Partial<Record<string, Variation>> = {
  f: { source: 'd', mixed: [5, 0.75], octaves: 1, pattern: [[0, 0, .08], [0, .12, .06], [1, .5, .1]] },
  h: { source: 'g', mixed: [12, 0.8], octaves: 1, pattern: [[0, 0, .48], [1, .75, .2], [0, 1, .36]] },
  j: { source: 'g', mixed: [0, 1.25], octaves: -1, pattern: [[2, 0, .25], [1, .5, .24], [0, .82, .65]] },
  k: { source: 'g', mixed: [12, 1.1], octaves: 2, pattern: [[0, 0, .18], [2, .25, .17], [1, .6, .22], [2, .85, .35]] },
  q: { source: 'w', mixed: [-12, .85], octaves: -1, pattern: [[0, 0, .9], [2, 0, .9], [1, .48, .7]] },
  e: { source: 'w', mixed: [0, 1.15], octaves: 1, pattern: [[2, 0, .65], [1, .28, .65], [0, .58, .65]] },
  r: { source: 'w', mixed: [12, .78], octaves: 2, pattern: [[1, 0, .42], [2, 0, .42], [0, .7, .74], [2, .7, .74]] },
  y: { source: 't', mixed: [0, .75], octaves: -2, pattern: [[0, 0, .19], [1, .22, .16], [2, .44, .46]] },
  u: { source: 't', mixed: [-12, .95], octaves: -1, pattern: [[2, 0, .46], [0, .52, .24]] },
  i: { source: 't', mixed: [12, .85], octaves: 1, pattern: [[1, 0, .15], [0, .18, .2], [2, .6, .48], [1, .98, .24]] },
  o: { source: 't', mixed: [0, 1.18], octaves: 2, pattern: [[2, 0, .14], [2, .18, .14], [0, .58, .44]] },
  p: { source: 't', mixed: [12, 1.08], octaves: 3, pattern: [[0, 0, .2], [2, .33, .24], [1, .66, .2], [0, 1.15, .5]] },
}

function composePhrase(original: Note[], pattern: Variation['pattern']): Note[] {
  const pitches = [...new Set(original.map(note => note.pitch))]
  return pattern.map(([pitchIndex, beat, length], index) => {
    const pitch = pitches[pitchIndex % pitches.length]
    const octave = pitchIndex >= pitches.length ? (pitch <= 84 ? 12 : -12) : 0
    return { pitch: pitch + octave, beat, length, velocity: original[index % original.length].velocity }
  })
}

function changeRegister(notes: Note[], octaves: number): Note[] {
  const minPitch = Math.min(...notes.map(note => note.pitch))
  const maxPitch = Math.max(...notes.map(note => note.pitch))
  const shift = 12 * Math.max(Math.ceil(-minPitch / 12), Math.min(octaves, Math.floor((127 - maxPitch) / 12)))
  return notes.map(note => ({ ...note, pitch: note.pitch + shift }))
}

export function voiceFor(voice: Voice, key: string, vibe: Vibe | null, mode: KeyMode | null): Voice {
  if (!mode && !vibe) return voice
  const bank = vibe ?? softGeometryPhrases
  const variation = variations[key]
  const source = variation?.source ?? padKeys.find(padKey => padKey === key)
  if (!source) return voice

  const { patch, notes: originalNotes, gesture: originalGesture } = bank.pads[source]
  let notes = originalNotes
  let gesture = originalGesture
  if (variation) {
    if (mode === 'phrases') {
      notes = composePhrase(originalNotes, variation.pattern)
    } else if (mode === 'registers') {
      notes = changeRegister(originalNotes, variation.octaves)
    } else {
      const [shift, speed] = variation.mixed
      const canTranspose = originalNotes.every(note => note.pitch + shift >= 30 && note.pitch + shift <= 96)
      notes = originalNotes.map(note => ({
        ...note,
        pitch: note.pitch + (canTranspose ? shift : 0),
        beat: note.beat * speed,
        length: note.length * speed,
      }))
      gesture = {
        ...originalGesture,
        size: Math.max(0.5, Math.min(1.5, originalGesture.size * speed)),
        direction: speed < 1 ? 'reverse' : 'fixed',
      }
    }
  }
  return {
    ...voice, clip: undefined, phrase: { bpm: bank.bpm, patch, notes },
    repeatWhileHeld: mode === 'phrases', gesture,
  }
}
