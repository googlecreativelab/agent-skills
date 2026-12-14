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

import { singerOrder, type Singer } from './choir/singers'
import type { ChoirTrack } from './choir/track'

type ArrangedNote = [startBeat: number, pitch: number, durationBeats: number]

function arrangedPreset(id: string, name: string, bpm: number, parts: Record<Singer, ArrangedNote[]>): ChoirTrack {
  const notes = singerOrder.flatMap(singer => parts[singer].map(([startBeat, pitch, durationBeats], index) => ({
    id: singer + index, singer, pitch, startBeat, durationBeats,
  })))
  return { id, name, bpm, timeSignature: [4, 4], notes }
}

export const choirTracks = [
  arrangedPreset('ode', 'Ode to Joy', 104, {
    // Keep the upper harmony below the tune on its descent to C4.
    bass: [[0, 48, 4], [4, 50, 3], [7, 48, 5], [12, 50, 4],
      [16, 48, 4], [20, 50, 3], [23, 48, 5], [28, 50, 1.5], [29.5, 48, 2.5]],
    tenor: [[0, 55, 7], [7, 52, 4], [11, 55, 9],
      [20, 55, 3], [23, 52, 4], [27, 55, 2.5], [29.5, 52, 2.5]],
    alto: [[0, 60, 4], [4, 59, 3], [7, 55, 4], [11, 60, 1], [12, 59, 4],
      [16, 60, 4], [20, 59, 3], [23, 55, 4], [27, 60, 1], [28, 59, 1.5], [29.5, 55, 2.5]],
    soprano: [
      [0, 64, 1], [1, 64, 1], [2, 65, 1], [3, 67, 1], [4, 67, 1],
      [5, 65, 1], [6, 64, 1], [7, 62, 1], [8, 60, 1], [9, 60, 1], [10, 62, 1],
      [11, 64, 1], [12, 64, 1.5], [13.5, 62, .5], [14, 62, 2],
      [16, 64, 1], [17, 64, 1], [18, 65, 1], [19, 67, 1], [20, 67, 1],
      [21, 65, 1], [22, 64, 1], [23, 62, 1], [24, 60, 1], [25, 60, 1], [26, 62, 1],
      [27, 64, 1], [28, 62, 1.5], [29.5, 60, .5], [30, 60, 2],
    ],
  }),
  arrangedPreset('evening', 'Evening Voices', 76, {
    bass: [[0, 57, 2], [2, 55, 2], [4, 53, 2], [6, 50, 2], [8, 52, 4], [12, 57, 4],
      [16, 53, 4], [20, 50, 4], [24, 52, 4], [28, 57, 4]],
    tenor: [[0, 60, 2], [2, 59, 2], [4, 57, 4], [8, 56, 4], [12, 60, 8],
      [20, 57, 4], [24, 56, 4], [28, 60, 4]],
    alto: [[0, 64, 4], [4, 60, 4], [8, 59, 4], [12, 64, 8],
      [20, 65, 4], [24, 59, 4], [28, 64, 4]],
    soprano: [[0, 69, 2], [2, 67, 2], [4, 65, 2], [6, 64, 2], [8, 62, 2], [10, 68, 2], [12, 69, 3],
      [16, 69, 2], [18, 67, 2], [20, 65, 2], [22, 69, 2], [24, 68, 2], [26, 71, 2], [28, 69, 4]],
  }),
  arrangedPreset('round', 'Morning Round', 100, {
    bass: [[12, 53, 2], [14, 48, 6], [20, 53, 4], [24, 55, 4], [28, 48, 4]],
    tenor: [[8, 48, 1], [9, 50, 1], [10, 52, 1], [11, 55, 1], [12, 60, 8],
      [20, 57, 4], [24, 59, 4], [28, 55, 4]],
    alto: [[4, 60, 1], [5, 62, 1], [6, 64, 1], [7, 67, 2], [9, 69, 1],
      [10, 67, 2], [12, 69, 2], [14, 64, 6], [20, 65, 4], [24, 62, 4], [28, 64, 4]],
    soprano: [[0, 60, 1], [1, 62, 1], [2, 64, 1], [3, 67, 2], [5, 69, 1],
      [6, 67, 1], [7, 64, 2], [9, 65, 1], [10, 67, 1], [11, 71, 1],
      [12, 67, 1], [13, 65, 1], [14, 67, 2], [16, 60, 1], [17, 62, 1],
      [18, 64, 1], [19, 67, 1], [20, 69, 2], [22, 65, 2], [24, 67, 2],
      [26, 71, 2], [28, 67, 2], [30, 60, 2]],
  }),
]
