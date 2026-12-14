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

import { Accidental, Beam, Formatter, Renderer, Stave, StaveConnector, StaveNote, StaveTie, Voice } from 'vexflow/bravura'
import { spellPitch } from './pitch-spelling'
import { createScoreNote } from './vex-note'
import { tiedPitches } from './score'
import type { Clef, Score, ScoreEvent } from './types'

export function renderScore(host: HTMLDivElement, score: Score, onAudition: (pitches: number[]) => void) {
  host.replaceChildren()
  const widths = score.bars.map((bar, index) => Math.max(220, ...score.clefs.map(clef => (bar.events[clef]?.length ?? 0) * 32 + 60)) + (index === 0 ? 100 : 0))
  const renderer = new Renderer(host, Renderer.Backends.SVG)
  renderer.resize(widths.reduce((sum, width) => sum + width, 20), score.clefs.length === 2 ? 320 : 200)
  const context = renderer.getContext()
  context.setFillStyle('#202124').setStrokeStyle('#202124')
  const previous: Partial<Record<Clef, { event: ScoreEvent; note: StaveNote }>> = {}
  const ties: StaveTie[] = []
  let x = 10
  score.bars.forEach((bar, barIndex) => {
    const staves = score.clefs.map((clef, index) => {
      const stave = new Stave(x, 34 + index * 128, widths[barIndex])
      if (barIndex === 0) stave.addClef(clef).addKeySignature(score.key).addTimeSignature(score.timeSignature.join('/'))
      return stave
    })
    const noteStart = Math.max(...staves.map(stave => stave.getNoteStartX()))
    staves.forEach(stave => stave.setNoteStartX(noteStart).setContext(context).draw())
    if (staves.length === 2) new StaveConnector(staves[0], staves[1]).setType(barIndex === 0 ? StaveConnector.type.BRACE : StaveConnector.type.SINGLE_LEFT).setContext(context).draw()
    const voices = score.clefs.map((clef, index) => {
      const events = bar.events[clef] ?? []
      const notes = events.map(event => {
        const note = createScoreNote(event, clef, score.key, score.beatsPerBar)
        const prior = previous[clef]
        if (prior) {
          const pitches = tiedPitches(prior.event, event)
          if (pitches.length) ties.push(new StaveTie({
            first_note: prior.note, last_note: note,
            first_indices: pitches.map(pitch => prior.event.pitches.indexOf(pitch)),
            last_indices: pitches.map(pitch => event.pitches.indexOf(pitch)),
          }))
        }
        previous[clef] = { event, note }
        return note
      })
      const voice = new Voice({ num_beats: score.timeSignature[0], beat_value: score.timeSignature[1] }).addTickables(notes)
      voice.setStave(staves[index])
      return { voice, notes, events, stave: staves[index] }
    })
    Accidental.applyAccidentals(voices.map(({ voice }) => voice), score.key)
    const formatter = new Formatter()
    voices.forEach(({ voice }) => formatter.joinVoices([voice]))
    formatter.format(voices.map(({ voice }) => voice), widths[barIndex] - (noteStart - x) - 28)
    voices.forEach(({ voice, notes, events, stave }) => {
      const beams = Beam.generateBeams(notes)
      voice.draw(context, stave)
      beams.forEach(beam => beam.setContext(context).draw())
      notes.forEach((note, index) => {
        const event = events[index]
        const element = note.getSVGElement()
        if (!element || !event.pitches.length) return
        element.dataset.scoreStart = String(event.startBeat)
        element.dataset.scoreEnd = String(event.startBeat + event.durationBeats)
        element.setAttribute('role', 'button')
        element.setAttribute('tabindex', '0')
        element.setAttribute('aria-label', `Play ${event.pitches.map(pitch => { const { name, octave } = spellPitch(pitch, score.key); return name + octave }).join(', ')}`)
        element.addEventListener('click', () => onAudition(event.pitches))
        element.addEventListener('keydown', eventKey => {
          const key = (eventKey as KeyboardEvent).key
          if (key === 'Enter' || key === ' ') { eventKey.preventDefault(); onAudition(event.pitches) }
        })
      })
    })
    x += widths[barIndex]
  })
  ties.forEach(tie => tie.setContext(context).draw())
}
