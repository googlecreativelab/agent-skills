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

export const singers = {
  bass: { label: 'Bass', color: '#4773b7', model: 'bass', sample: 'bass-oo', root: 48, center: 48, range: [41, 60], position: -2.03 },
  tenor: { label: 'Tenor', color: '#788c4c', model: 'tenor', sample: 'tenor-oo', root: 59.65, center: 55, range: [48, 67], position: -.43 },
  alto: { label: 'Alto', color: '#c38b2c', model: 'alto', sample: 'alto-oh', root: 64.94, center: 62, range: [53, 72], position: .93 },
  soprano: { label: 'Soprano', color: '#c56d60', model: 'soprano', sample: 'soprano-ah', root: 72.02, center: 70, range: [60, 76], position: 2.27 },
} as const

export type Singer = keyof typeof singers
export const singerOrder = Object.keys(singers) as Singer[]
export type Placement = { x: number; z: number }
export type Ensemble = Partial<Record<Singer, Placement>>
export type Voicing = Partial<Record<Singer, number>>

export function voiceChord(ensemble: Ensemble, held: Iterable<number>, previous: Voicing, octaveDoubling = false): Voicing {
  const placed = singerOrder.filter(singer => ensemble[singer])
  const notes = [...new Set(held)].sort((a, b) => a - b)
  if (!notes.length || !placed.length) return {}
  if (notes.length > placed.length) {
    // Keep the bass and top line, with inner notes taken from the top down.
    const bass = notes[0]
    notes.splice(0, notes.length - placed.length)
    if (placed.length > 1) notes[0] = bass
  }

  let best: Voicing = {}
  let bestScore = Infinity
  function assign(index: number, next: number, score: number, voicing: Voicing) {
    if (index === notes.length) {
      if (score < bestScore) { best = voicing; bestScore = score }
      return
    }
    const pitch = notes[index]
    for (let i = next; i <= placed.length - (notes.length - index); i++) {
      const singer = placed[i]
      const { center, range: [low, high] } = singers[singer]
      const distance = Math.abs(pitch - center) + 3*Math.max(0, low - pitch, pitch - high)
      const stability = previous[singer] === pitch ? -6 : 0
      assign(index + 1, i + 1, score + distance + stability, { ...voicing, [singer]: pitch })
    }
  }
  assign(0, 0, 0, {})
  if (octaveDoubling && notes.length >= 2 && notes.length < placed.length) {
    // A spare singer can double a pitch one octave away without adding a chord tone.
    let doubling: { singer: Singer; pitch: number; score: number } | undefined
    for (const [index, singer] of placed.entries()) {
      if (best[singer] !== undefined) continue
      const { center, range: [low, high] } = singers[singer]
      const lower = placed.slice(0, index).reverse().find(other => best[other] !== undefined)
      const upper = placed.slice(index + 1).find(other => best[other] !== undefined)
      for (const note of notes) {
        for (const pitch of [note - 12, note + 12]) {
          if (pitch < low || pitch > high || notes.includes(pitch)) continue
          if ((lower && pitch < best[lower]!) || (upper && pitch > best[upper]!)) continue
          const score = Math.abs(pitch - center)
          if (!doubling || score < doubling.score) doubling = { singer, pitch, score }
        }
      }
    }
    if (doubling) best[doubling.singer] = doubling.pitch
  }
  return best
}

const pitchNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export function pitchName(pitch: number) {
  return `${pitchNames[pitch % 12]}${Math.floor(pitch / 12) - 1}`
}
