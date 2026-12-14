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

import { decodeDrumMidi } from '../trio/drums'
import type { TrioTrack } from '../audio/transport'
type Note = TrioTrack['notes'][number]

function isSupportedPitch(note: Note) {
  if (note.channel === 0) return note.pitch >= 57 && note.pitch <= 84
  if (note.channel === 1) return note.pitch >= 28 && note.pitch <= 55
  return note.channel === 9 && note.pitch >= 0 && note.pitch <= 127 &&
    !!decodeDrumMidi(Uint8Array.of(0x99, note.pitch, note.velocity))
}

function containsAllInstruments(notes: Note[]) {
  return [0, 1, 9].every(channel => notes.some(note => note.channel === channel))
}

function reachesFinalBar(notes: Note[]) {
  return notes.some(note => note.startBeat >= 28)
}

export function validateTrioTrack(data: unknown): TrioTrack {
  const track = data as Partial<TrioTrack> | null
  if (!track || typeof track.name !== 'string' || !track.name.trim() || track.name.length > 80 ||
    !Number.isInteger(track.bpm) || !track.bpm || track.bpm < 60 || track.bpm > 180 ||
    !Array.isArray(track.notes) || track.notes.length < 3 || track.notes.length > 400) {
    throw new Error('Invalid arrangement')
  }
  const id = crypto.randomUUID()
  const notes = track.notes.map((note, index) => {
    if (!note || !Number.isInteger(note.pitch) ||
      !Number.isInteger(note.velocity) || note.velocity < 1 || note.velocity > 127 ||
      !Number.isFinite(note.startBeat) || note.startBeat < 0 ||
      !Number.isFinite(note.durationBeats) || note.durationBeats < .0625 ||
      note.startBeat + note.durationBeats > 32) throw new Error('Invalid note')
    if (!isSupportedPitch(note)) throw new Error('Unsupported pitch or instrument')
    return { ...note, id: `${id}-${index}` }
  }).sort((a, b) => a.startBeat-b.startBeat)

  if (!containsAllInstruments(notes) ||
    !reachesFinalBar(notes)) throw new Error('Incomplete trio')
  return {
    id, name: track.name.trim(), bpm: track.bpm, timeSignature: [4, 4], beats: 32,
    key: typeof track.key === 'string' ? track.key.slice(0, 32) : 'Unspecified',
    notes,
  }
}
