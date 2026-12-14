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

export type MusicalNote = {
  id: string
  pitch: number
  velocity: number
  startBeat: number
  durationBeats: number
}

export type MusicalClip = {
  id: string
  name: string
  bpm: number
  timeSignature: [number, number]
  key?: string
  notes: MusicalNote[]
}

export type MusicResponse = {
  kind: 'clip' | 'text'
  title: string
  explanation: string
  revisedClip?: MusicalClip
  suggestedActions: string[]
}

const UNSUPPORTED_INSTRUMENTS = /\b(cello|violin|viola|strings?|flute|clarinet|sax(?:ophone)?|trumpet|trombone|guitars?|drums?|percussion|synth(?:esizer)?|organ|harp)\b/gi

export function supportedSuggestedAction(action: string) {
  return action.replace(UNSUPPORTED_INSTRUMENTS, 'piano').replace(/\s+/g, ' ').trim()
}

export function validateMusicalClip(value: unknown): MusicalClip {
  if (!value || typeof value !== 'object') throw new Error('Clip must be an object')
  const clip = value as Partial<MusicalClip>
  if (!clip.id || !clip.name) throw new Error('Clip requires an id and name')
  if (!Number.isInteger(clip.bpm) || Number(clip.bpm) < 20 || Number(clip.bpm) > 300) throw new Error('Clip BPM must be an integer between 20 and 300')
  if (!Array.isArray(clip.timeSignature) || clip.timeSignature.length !== 2) throw new Error('Clip requires a two-part time signature')
  if (!Array.isArray(clip.notes) || clip.notes.length === 0 || clip.notes.length > 512) throw new Error('Clip requires 1–512 notes')
  const ids = new Set<string>()
  clip.notes.forEach((note, index) => {
    if (!note.id || ids.has(note.id)) throw new Error(`Note ${index + 1} requires a unique id`)
    ids.add(note.id)
    if (!Number.isInteger(note.pitch) || note.pitch < 0 || note.pitch > 127) throw new Error(`Note ${index + 1} has an invalid pitch`)
    if (!Number.isInteger(note.velocity) || note.velocity < 1 || note.velocity > 127) throw new Error(`Note ${index + 1} has an invalid velocity`)
    if (!Number.isFinite(note.startBeat) || note.startBeat < 0) throw new Error(`Note ${index + 1} has an invalid start beat`)
    if (!Number.isFinite(note.durationBeats) || note.durationBeats <= 0) throw new Error(`Note ${index + 1} has an invalid duration`)
  })
  return clip as MusicalClip
}

export function clipLength(clip: MusicalClip) {
  const beats = clip.notes.reduce((maximum, note) => Math.max(maximum, note.startBeat + note.durationBeats), 0)
  return Math.max(clip.timeSignature[0], Math.ceil(beats / clip.timeSignature[0]) * clip.timeSignature[0])
}

const melody = [69, 72, 76, 74, 72, 69, 67, 64, 65, 69, 72, 71, 69, 65, 64, 60]

export const DEMO_RESPONSE: MusicResponse = {
  kind: 'clip',
  title: 'Blue window',
  explanation: 'A compact A-minor phrase with a small blues inflection and a clear return home.',
  revisedClip: validateMusicalClip({
    id: 'blue-window',
    name: 'Blue window',
    bpm: 96,
    timeSignature: [4, 4],
    key: 'A minor',
    notes: melody.map((pitch, index) => ({
      id: `melody-${index}`,
      pitch,
      velocity: index % 4 === 0 ? 102 : 84,
      startBeat: index * 0.5,
      durationBeats: index % 4 === 3 ? 0.44 : 0.36,
    })),
  }),
  suggestedActions: ['Make it more spacious', 'Add a bass response', 'Turn it into a major idea'],
}

export function compactClip(clip?: MusicalClip) {
  if (!clip) return 'No current clip.'
  return `${clip.name}; ${clip.bpm} BPM; ${clip.key ?? 'unknown key'}; notes: ${clip.notes.map((note) => `${note.pitch}@${note.startBeat}:${note.durationBeats}`).join(', ')}`
}
