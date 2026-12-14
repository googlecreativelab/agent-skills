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

import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildScore, tiedPitches } from '../music-chat/src/lib/notation/score.ts'
import { spellPitch } from '../music-chat/src/lib/notation/pitch-spelling.ts'

const note = (pitch, startBeat, durationBeats, id = `${pitch}-${startBeat}`) => ({ id, pitch, startBeat, durationBeats, velocity: 80 })
const clip = (notes, timeSignature = [4, 4]) => ({ id: 'fixture', name: 'Score fixture', bpm: 96, timeSignature, key: 'C major', notes })

test('notation splits a half note across beat 3 and preserves identity for ties', () => {
  const score = buildScore(clip([note(60, 1, 2)]))
  const sounding = score.bars[0].events.treble.filter(event => event.pitches.length)
  assert.deepEqual(sounding.map(event => [event.startBeat, event.durationBeats]), [[1, 1], [2, 1]])
  assert.deepEqual(sounding[0].notes, sounding[1].notes)
})

test('notes crossing barlines are split without losing or extending their sustain', () => {
  const score = buildScore(clip([note(60, 3, 3)]))
  const sounding = score.bars.flatMap(bar => bar.events.treble).filter(event => event.pitches.length)
  assert.equal(sounding.reduce((sum, event) => sum + event.durationBeats, 0), 3)
  assert.equal(sounding[0].startBeat, 3)
  assert.equal(sounding.at(-1).startBeat + sounding.at(-1).durationBeats, 6)
  assert.equal(new Set(sounding.flatMap(event => event.notes.map(note => note.id))).size, 1)
})

test('grand staff handles overlapping notes, silent bars, and complete meter lengths', () => {
  const score = buildScore(clip([note(48, 0, 8), note(72, 1, 1), note(76, 1.5, 2)]))
  assert.deepEqual(score.clefs, ['treble', 'bass'])
  for (const bar of score.bars) for (const events of Object.values(bar.events)) {
    assert.equal(events.reduce((sum, event) => sum + event.durationBeats, 0), 4)
  }
  assert.ok(score.bars[1].events.treble.every(event => !event.pitches.length))
  assert.equal(score.bars[1].events.treble[0].duration, 'w')
})

test('3/4 and 6/8 use three quarter-note beats per bar', () => {
  for (const meter of [[3, 4], [6, 8]]) {
    const score = buildScore(clip([note(60, 0, 1), note(60, 6, 1)], meter))
    assert.equal(score.beatsPerBar, 3)
    assert.equal(score.bars[1].events.treble.length, 1)
    assert.equal(score.bars[1].events.treble[0].durationBeats, 3)
  }
})

test('display quantization preserves the original performance and keeps short notes visible', () => {
  const performance = clip([note(60, 0.13, 0.04)])
  const before = structuredClone(performance)
  const score = buildScore(performance)
  const event = score.bars[0].events.treble.find(event => event.pitches.length)
  assert.equal(event.startBeat, 0.25)
  assert.equal(event.durationBeats, 0.25)
  assert.deepEqual(performance, before)
})

test('key-aware spelling handles enharmonic octave boundaries and raised minor leading tones', () => {
  assert.deepEqual(spellPitch(60, 'C#'), { name: 'B#', octave: 3 })
  assert.deepEqual(spellPitch(59, 'Cb'), { name: 'Cb', octave: 4 })
  assert.deepEqual(spellPitch(67, 'G#m'), { name: 'F##', octave: 4 })
  assert.deepEqual(spellPitch(63, 'C minor'), { name: 'Eb', octave: 4 })
})

test('only sustained pitches are tied when another chord tone is repeated', () => {
  const score = buildScore(clip([note(60, 0, 2, 'held'), note(64, 0, 1, 'first'), note(64, 1, 1, 'repeated')]))
  const events = score.bars[0].events.treble
  assert.deepEqual(tiedPitches(events[0], events[1]), [60])
})

test('engraved dotted values and whole-measure rests fill every VexFlow voice', async () => {
  const { Voice } = await import('vexflow/bravura')
  const { createScoreNote } = await import('../music-chat/src/lib/notation/vex-note.ts')
  for (const meter of [[4, 4], [3, 4], [6, 8]]) {
    const score = buildScore(clip([note(60, 0, 0.75), note(64, 8, 1.5)], meter))
    for (const bar of score.bars) for (const clef of score.clefs) {
      const voice = new Voice({ num_beats: meter[0], beat_value: meter[1] })
        .addTickables(bar.events[clef].map(event => createScoreNote(event, clef, score.key, score.beatsPerBar)))
      assert.ok(voice.isComplete(), `${meter.join('/')}: complete engraved bar at ${bar.startBeat}`)
    }
  }
})
