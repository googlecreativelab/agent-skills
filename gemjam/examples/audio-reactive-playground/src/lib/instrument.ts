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

import { clipKeys, type ClipId } from './clips'
import type { Gesture, Phrase } from './vibes'

export const families = ['percussion', 'bass', 'chords', 'melody'] as const
export type Family = typeof families[number]
export type Voice = { family: Family; notes: readonly number[]; velocity: number; clip?: ClipId; phrase?: Phrase; repeatWhileHeld?: boolean; gesture?: Gesture }
export type Point = { x: number; y: number }
export type PlayedSound = Voice & {
  id: string
  at: number
  releasedAt?: number
  point?: Point
  variation: number
  fullScreenPulse?: boolean
}

const rows: Record<Family, { keys: string; notes: number[][] }> = {
  percussion: { keys: 'asdf', notes: [[36], [43], [48], [55]] },
  bass: { keys: 'ghjk', notes: [[48], [45], [41], [43]] },
  chords: { keys: 'qwer', notes: [[60, 64, 67, 71], [57, 60, 64, 67], [57, 60, 64, 65], [59, 62, 67, 69]] },
  melody: { keys: 'tyuiop', notes: [[72], [74], [76], [79], [81], [84]] },
}

export const keyGroups = families.map(family => ({
  family,
  keys: [...rows[family].keys].map((key, index) => ({
    key,
    voice: { family, notes: rows[family].notes[index], velocity: family === 'bass' ? 0.85 : 0.7, clip: clipKeys[key] },
  })),
}))

export const keyboard = new Map(keyGroups.flatMap(group => group.keys.map(({ key, voice }) => [key, voice] as const)))

export function keyAt(point: Point) {
  const group = keyGroups[Math.min(3, Math.floor(point.x * 4))]
  const index = Math.min(group.keys.length - 1, Math.floor((1 - point.y) * group.keys.length))
  return group.keys[index]
}

const columnEdges = Array.from({ length: keyGroups.length + 1 }, (_, index) => index / keyGroups.length)
const rowEdges = [...new Set(keyGroups.flatMap(({ keys }) =>
  Array.from({ length: keys.length + 1 }, (_, index) => index / keys.length),
))]

export function keysAlongSegment(from: Point, to: Point) {
  const crossings = [0, 1]
  for (const [axis, edges] of [['x', columnEdges], ['y', rowEdges]] as const) {
    const distance = to[axis] - from[axis]
    if (!distance) continue
    for (const edge of edges) {
      const time = (edge - from[axis]) / distance
      if (time > 0 && time < 1) crossings.push(time)
    }
  }
  crossings.sort((a, b) => a - b)
  const stops = crossings.slice(1).flatMap((end, index) =>
    end - crossings[index] > 1e-9 ? [(end + crossings[index]) / 2] : [],
  )
  return [...stops, 1].map(time => {
    const point = time === 1 ? to : {
      x: from.x + (to.x - from.x) * time,
      y: from.y + (to.y - from.y) * time,
    }
    const inside = point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1
    return { point, pad: inside ? keyAt(point) : null }
  })
}
