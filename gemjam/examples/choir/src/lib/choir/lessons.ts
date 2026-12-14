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

import type { ChoirSize } from './size'

export type LessonStep = {
  title: string
  hint: string
  notes: number[]
  highlights?: number[]
  doubling?: boolean
  choirSize?: ChoirSize
}

type Lesson = {
  title: string
  description: string
  overview: string
  steps: LessonStep[]
}

export const lessons = {
  triads: {
    title: 'Major triads',
    description: 'Build a chord one singer at a time.',
    overview: 'Start with one singer on C, then bring in E and G. You’ll hear what each note adds as the three voices form a C major chord.',
    steps: [
      { title: 'Start with the root', hint: 'Hold Z for C3. One singer gives the chord its starting note.', notes: [48] },
      { title: 'Add the major third', hint: 'Hold Z and C. The second singer adds E3, a major third above C.', notes: [48, 52] },
      { title: 'Complete the chord', hint: 'Hold Z, C, and B. The third singer adds G3, completing C major.', notes: [48, 52, 55] },
    ],
  },
  inversions: {
    title: 'Chord inversions',
    description: 'Hear how changing the lowest voice changes a chord.',
    overview: 'Sing the same C major chord three ways. You’ll hear how it changes when C, E, or G is the lowest note.',
    steps: [
      { title: 'Put C on the bottom', hint: 'Hold Z, C, and B for C–E–G. The lowest singer has C, the root.', notes: [48, 52, 55] },
      { title: 'Move C up an octave', hint: 'Hold C, B, and Q for E–G–C. E is lowest now. This is first inversion.', notes: [52, 55, 60] },
      { title: 'Move E up too', hint: 'Hold B, Q, and E for G–C–E. G is lowest in second inversion. The chord is still C major.', notes: [55, 60, 64] },
    ],
  },
  doubling: {
    title: 'Octave doubling',
    description: 'Give a held note to a second singer in another octave.',
    overview: 'Compare two voices singing C and E with a third voice singing a higher C. Then play that extra note yourself and hear how the octave changes the sound.',
    steps: [
      { title: 'Start with C and E', hint: 'Hold Z and C together. Two singers sing C3 and E3.', notes: [48, 52] },
      {
        title: 'Hear the octave double',
        hint: 'Hold Z and C again. A spare singer adds C4. Check the note labels on the floor.',
        notes: [48, 52],
        highlights: [48, 52, 60],
        doubling: true,
      },
      { title: 'Play the extra C yourself', hint: 'Hold Z, C, and Q to sing those same three pitches yourself.', notes: [48, 52, 60] },
    ],
  },
  sizes: {
    title: 'Choir sizes',
    description: 'Hear the same harmony sung by four, eight, and sixteen voices.',
    overview: 'Listen to the same two chords with one, two, and four singers per part. Hear how singers blend in unison as the choir grows.',
    steps: [
      { title: 'Quartet · 4 singers', hint: 'Each singer has a part. Listen for four individual voices as the chord changes.', notes: [48, 55, 64, 67], choirSize: 4 },
      { title: 'Octet · 8 singers', hint: 'Two singers share each part in unison. Listen for how their voices blend on the same notes.', notes: [48, 55, 64, 67], choirSize: 8 },
      { title: 'Small choir · 16 singers', hint: 'Four singers share each part. Listen for a fuller sound as the sections sing together. Small choirs can have other sizes too.', notes: [48, 55, 64, 67], choirSize: 16 },
    ],
  },
} satisfies Record<string, Lesson>

export type LessonId = keyof typeof lessons
export type LessonPosition = { id: LessonId; index: number | null }

export function getLessonStep(position: LessonPosition | null): LessonStep | undefined {
  return position && position.index !== null ? lessons[position.id].steps[position.index] : undefined
}
