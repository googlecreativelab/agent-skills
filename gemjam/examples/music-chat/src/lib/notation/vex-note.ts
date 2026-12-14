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

import { Dot, Fraction, StaveNote } from 'vexflow/bravura'
import { spellPitch } from './pitch-spelling'
import type { Clef, ScoreEvent } from './types'

export function createScoreNote(event: ScoreEvent, clef: Clef, key: string, beatsPerBar: number) {
  const rest = !event.pitches.length
  const keys = rest ? [clef === 'treble' ? 'b/4' : 'd/3'] : event.pitches.map(pitch => {
    const { name, octave } = spellPitch(pitch, key)
    return `${name.toLowerCase()}/${octave}`
  })
  const note = new StaveNote({
    clef, keys, duration: event.duration + (rest ? 'r' : ''), dots: event.dotted ? 1 : 0,
    ...(rest && event.duration === 'w' ? { duration_override: new Fraction(beatsPerBar, 4) } : {}),
  })
  if (event.dotted) Dot.buildAndAttach([note], { all: true })
  return note
}
