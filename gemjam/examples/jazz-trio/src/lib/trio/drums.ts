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

export const pads = [
  { id: 'kick', label: 'Kick', key: 'A', notes: [35, 36] },
  { id: 'snare', label: 'Snare', key: 'S', notes: [38, 40] },
  { id: 'tom', label: 'Tom', key: 'D', notes: [48, 50] },
  { id: 'closedHat', label: 'Closed hat', key: 'F', notes: [42] },
  { id: 'openHat', label: 'Open hat', key: 'G', notes: [46] },
  { id: 'pedal', label: 'Hi-hat pedal', key: 'H', notes: [44] },
  { id: 'ride', label: 'Ride', key: 'J', notes: [49, 51, 57, 59] },
] as const

export type Drum = typeof pads[number]['id']

export function strikeLeadTime(drum: Drum) {
  return drum === 'kick' || drum === 'pedal' ? .008 : .048
}

export type DrumInput =
  | { type: 'hit'; drum: Drum; velocity: number }
  | { type: 'pedal'; closed: number }

export function decodeDrumMidi(data: Uint8Array | null): DrumInput | undefined {
  if (!data || data.length < 3) return
  const [status, note, value] = data
  const command = status & 0xf0
  // This is a standalone drum preview, so accept notes from any channel.
  if (command === 0xb0 && note === 4) return { type: 'pedal', closed: value / 127 }
  if (command !== 0x90 || value === 0) return
  const pad = pads.find(pad => pad.notes.some(number => number === note))
  if (pad) return { type: 'hit', drum: pad.id, velocity: value / 127 }
}
