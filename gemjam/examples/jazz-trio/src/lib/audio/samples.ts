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

import type { Drum } from '../trio/drums'

export type Sample = {
  root: number
  url: string
  gainDb: number
  tuningCents: number
}

export type BassBank = 'rubner' | 'sneakybass'
export const defaultBassBank: BassBank = 'rubner'

// Trims match the first 320 ms of each recording. Tuning offsets use A4 = 440 Hz.
type Calibration = [gainDb: number, tuningCents: number]
const rubner: Record<number, Calibration> = {
  24: [3, 17], 27: [2, 31], 31: [-11, -7], 34: [4, -5], 38: [-16, -17],
  41: [4, -1], 45: [7, 17], 48: [3, -3], 52: [1, 1], 55: [6, 9], 57: [3, -7],
}

const sneakybass: Record<number, Calibration> = {
  36: [-18.6, 22], 37: [-19.8, 27], 38: [-16.9, 24], 39: [-13.7, 52],
  40: [-16.9, 70], 41: [-15.5, 21], 42: [-14, -13], 43: [-12.1, -5],
  44: [-16.5, -16], 45: [-15.2, -8], 46: [-18, -5], 47: [-19.1, -8],
  48: [-22.8, 5], 49: [-21.6, -3], 50: [-16.1, 8], 51: [-16.4, 4],
  52: [-12.7, -1], 53: [-19.1, 13], 54: [-9.3, -3], 55: [-8.4, 15],
  56: [-10.6, -3], 57: [-10.1, 5], 58: [-7.4, 5], 59: [-6.2, 1],
}

function bassSamples(folder: string, calibration: Record<number, Calibration>): Sample[] {
  return Object.entries(calibration).map(([root, [gainDb, tuningCents]]) => ({
    root: Number(root), url: `/samples/bass/${folder}${root}.mp3`, gainDb, tuningCents,
  }))
}

const rubnerSamples = bassSamples('rubner/', rubner)
export const bassBanks: Record<BassBank, readonly Sample[]> = {
  rubner: rubnerSamples,
  sneakybass: [
    ...rubnerSamples.filter(sample => sample.root < 36),
    ...bassSamples('sneakybass/', sneakybass),
  ],
}

const pianoFiles = {
  57: 'A3', 60: 'C4', 63: 'Ds4', 66: 'Fs4', 69: 'A4',
  72: 'C5', 75: 'Ds5', 78: 'Fs5', 81: 'A5', 84: 'C6',
}

export const pianoSamples: readonly Sample[] = Object.entries(pianoFiles).map(([root, name]) => ({
  root: Number(root), url: `/samples/piano/${name}.mp3`, gainDb: 0, tuningCents: 0,
}))

export type DrumSampleLayer = { through: number; takes: number[]; trim: number }

// The ride uses bow hits and the snare uses off-center stick hits.
export const drumSampleBanks: Record<Drum, DrumSampleLayer[]> = {
  kick: [{ through: 78, takes: [1, 2], trim: 9 }, { through: 127, takes: [3, 4], trim: 1.2 }],
  snare: [{ through: 48, takes: [1, 2], trim: 4.2 }, { through: 84, takes: [3, 4], trim: 2.6 }, { through: 127, takes: [5, 6], trim: 1.2 }],
  tom: [{ through: 78, takes: [1], trim: 1.5 }, { through: 127, takes: [2], trim: 1 }],
  closedHat: [{ through: 63, takes: [1], trim: 2.2 }, { through: 127, takes: [2], trim: 1.4 }],
  openHat: [{ through: 63, takes: [1], trim: 1.6 }, { through: 127, takes: [2], trim: 1.3 }],
  pedal: [{ through: 127, takes: [1, 2], trim: 2.2 }],
  ride: [{ through: 42, takes: [1, 2], trim: 4 }, { through: 85, takes: [3, 4], trim: 1.6 }, { through: 127, takes: [5, 6], trim: 1.1 }],
}

export function drumSampleUrl(name: string) {
  return `/samples/drums/${name}.mp3`
}
