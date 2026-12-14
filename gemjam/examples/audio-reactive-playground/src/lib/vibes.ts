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

import { z } from 'zod'
import { softGeometry } from './visual-preset'

export const padKeys = ['a', 's', 'd', 'g', 't', 'w'] as const
export const patches = {
  thump: { wave: 'sine', level: 0.25, attack: 0.006, release: 0.08, drop: true },
  tick: { wave: 'square', level: 0.06, attack: 0.003, release: 0.035, drop: true },
  bass: { wave: 'triangle', level: 0.18, attack: 0.02, release: 0.18, drop: false },
  pluck: { wave: 'triangle', level: 0.12, attack: 0.008, release: 0.24, drop: false },
  glass: { wave: 'sine', level: 0.15, attack: 0.01, release: 0.36, drop: false },
  pad: { wave: 'sine', level: 0.09, attack: 0.085, release: 0.48, drop: false },
} as const

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/)
const note = z.strictObject({
  pitch: z.number().int().min(30).max(96),
  beat: z.number().min(0).max(2),
  length: z.number().min(0.035).max(2),
  velocity: z.number().min(0.15).max(1),
})
const gesture = z.strictObject({
  shape: z.enum(['sweep', 'ripples', 'zigzag', 'orbit', 'arcs', 'strike', 'pulse']),
  direction: z.enum(['fixed', 'reverse', 'random']),
  color: hex,
  size: z.number().min(0.5).max(1.5),
})
const pad = z.strictObject({
  name: z.string().trim().min(1).max(32),
  patch: z.enum(Object.keys(patches) as (keyof typeof patches)[]),
  notes: z.array(note).min(1).max(8),
  gesture,
})
export const generatedVibeSchema = z.strictObject({
  name: z.string(),
  background: z.string(),
  bpm: z.number(),
  pads: z.array(pad.extend({ key: z.enum(padKeys) })).length(6),
})
export const vibeSchema = z.strictObject({
  version: z.literal(1),
  name: z.string().trim().min(1).max(40),
  background: hex,
  bpm: z.number().int().min(65).max(170),
  pads: z.strictObject({ a: pad, s: pad, d: pad, g: pad, t: pad, w: pad }),
})

export type Vibe = z.infer<typeof vibeSchema>
export type Phrase = { bpm: number; patch: keyof typeof patches; notes: z.infer<typeof note>[] }
export type Gesture = z.infer<typeof gesture>

export function parseVibe(input: unknown) {
  const vibe = vibeSchema.parse(input)
  for (const { notes } of Object.values(vibe.pads)) {
    if (!notes.some(note => note.beat === 0) || notes.some(note => note.beat + note.length > 3)) {
      throw new Error('Each phrase must start on beat zero and fit within three beats.')
    }
  }
  return vibe
}

function makePad(
  name: string, patch: Phrase['patch'], shape: Gesture['shape'], color: string,
  pitches: number[], spacing: number, length: number, size = 1,
) {
  return {
    name, patch, gesture: { shape, color, size, direction: 'random' as const },
    notes: pitches.map((pitch, index) => ({
      pitch, beat: index * spacing, length, velocity: 0.82 - index * 0.08,
    })),
  }
}

export const softGeometryPhrases = parseVibe({
  version: 1, name: softGeometry.name, background: softGeometry.background, bpm: 112,
  pads: {
    a: makePad('Clap', 'thump', 'pulse', '#ea6256', [40], 0, 0.16),
    s: makePad('Shaker', 'tick', 'zigzag', '#df9a37', [80, 82, 79, 84], 0.15, 0.07),
    d: makePad('Rim taps', 'tick', 'strike', '#ef8075', [66, 71, 69], 0.27, 0.09),
    g: makePad('Bass sweep', 'bass', 'sweep', '#4285f4', [48, 43, 48], 0.36, 0.32, 1.2),
    t: makePad('Bell flourish', 'glass', 'orbit', '#59bc63', [72, 76, 79, 84], 0.28, 0.27),
    w: makePad('Soft chord', 'pad', 'arcs', '#a579f7', [60, 64, 67, 71], 0.11, 0.85),
  },
})

export const builtInVibes = [
  { name: softGeometry.name, background: softGeometry.background, pads: null },
  parseVibe({
    version: 1, name: 'Citrus Pop', background: '#fff9e6', bpm: 144,
    pads: {
      a: makePad('Pop', 'thump', 'pulse', '#ed3781', [45], 0, 0.14),
      s: makePad('Fizz', 'tick', 'zigzag', '#be7500', [80, 84, 89, 93], 0.14, 0.07),
      d: makePad('Snap', 'tick', 'strike', '#d8327c', [69, 76], 0.29, 0.08),
      g: makePad('Orange bounce', 'bass', 'sweep', '#ff7919', [41, 48, 53], 0.34, 0.28, 1.2),
      t: makePad('Lime bells', 'pluck', 'orbit', '#00a69b', [72, 77, 81, 84], 0.27, 0.29),
      w: makePad('Citrus chord', 'pluck', 'arcs', '#8aa900', [65, 69, 72, 76], 0.18, 0.55),
    },
  }),
  parseVibe({
    version: 1, name: 'Rain on Glass', background: '#e9eef4', bpm: 78,
    pads: {
      a: makePad('Window tap', 'thump', 'ripples', '#58708e', [43], 0, 0.22),
      s: makePad('Drizzle', 'glass', 'orbit', '#417caa', [84, 81, 79], 0.33, 0.18),
      d: makePad('Distant tick', 'tick', 'strike', '#61708a', [70, 65], 0.42, 0.08, 0.68),
      g: makePad('Low ripples', 'bass', 'ripples', '#53637e', [43, 38], 0.51, 0.62, 1.1),
      t: makePad('Glass drops', 'glass', 'orbit', '#447fbb', [79, 76, 74, 67], 0.37, 0.3),
      w: makePad('Window light', 'pad', 'arcs', '#7c8cae', [55, 62, 69, 71], 0, 1.48),
    },
  }),
] as const

export function phraseTiming(phrase: Phrase) {
  const secondsPerBeat = 60 / phrase.bpm
  const cues = [...new Set(phrase.notes.map(note => note.beat * secondsPerBeat))].sort((a, b) => a - b)
  const end = Math.max(...phrase.notes.map(note => (note.beat + note.length) * secondsPerBeat))
  return { cues, duration: Math.max(end + patches[phrase.patch].release, cues[cues.length - 1] + 0.38) }
}
