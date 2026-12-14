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

import type { MusicUiClip } from '@gemjam/ui/music'
import { singers, singerOrder, type Singer } from './singers'

export type ChoirNote = MusicUiClip['notes'][number] & { singer: Singer }
export type ChoirTrack = Omit<MusicUiClip, 'notes'> & { notes: ChoirNote[] }

export const generatedTrackBeats = 32

export function generatedPitchRange(singer: Singer) {
  const [low, high] = singers[singer].range
  return [Math.max(48, low), Math.min(71, high)] as const
}

export function validateChoirTrack(value: unknown): ChoirTrack {
  if (!value || typeof value !== 'object') throw new Error('Invalid choir track')
  const { name, bpm, notes } = value as Partial<ChoirTrack>
  if (typeof name !== 'string' || !name.trim() || name.length > 80 || typeof bpm !== 'number' ||
      !Number.isInteger(bpm) || bpm < 60 || bpm > 140 || !Array.isArray(notes) || !notes.length || notes.length > 128) {
    throw new Error('Invalid choir track')
  }
  const validated = notes.map(({ singer, pitch, startBeat, durationBeats }, index) => {
    if (!singerOrder.includes(singer)) throw new Error('Unknown choir part')
    const [low, high] = generatedPitchRange(singer)
    if (!Number.isInteger(pitch) || pitch < low || pitch > high || !Number.isFinite(startBeat) || startBeat < 0 ||
        !Number.isFinite(durationBeats) || durationBeats < .25 || startBeat + durationBeats > generatedTrackBeats) {
      throw new Error('Note outside the choir range or timeline')
    }
    return { id: String(index), singer, pitch, startBeat, durationBeats }
  }).sort((a, b) => a.startBeat - b.startBeat)
  if (Math.max(...validated.map(note => note.startBeat + note.durationBeats)) <= generatedTrackBeats - 4) {
    throw new Error('The arrangement must reach its eighth bar')
  }
  for (const singer of singerOrder) {
    const part = validated.filter(note => note.singer === singer)
    if (!part.length || part.some((note, index) => index > 0 &&
      note.startBeat < part[index - 1].startBeat + part[index - 1].durationBeats - .0001)) {
      throw new Error('Each singer needs a part with one note at a time')
    }
  }
  return { id: crypto.randomUUID(), name: name.trim(), bpm, timeSignature: [4, 4], notes: validated }
}
