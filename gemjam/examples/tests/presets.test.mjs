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
import { choirTracks } from '../choir/src/lib/presets.ts'
import { singers, singerOrder } from '../choir/src/lib/choir/singers.ts'
import { validateChoirTrack } from '../choir/src/lib/choir/track.ts'
import { jukeboxTracks } from '../jazz-trio/src/lib/presets.ts'
import { decodeDrumMidi } from '../jazz-trio/src/lib/trio/drums.ts'
import { validateTrioTrack } from '../jazz-trio/src/lib/jukebox/validate-track.ts'
import { builtInVibes, parseVibe, softGeometryPhrases } from '../audio-reactive-playground/src/lib/vibes.ts'

function checkTimeline(track, beats) {
  assert.ok(Number.isFinite(track.bpm) && track.bpm > 0, track.name)
  assert.equal(new Set(track.notes.map(note => note.id)).size, track.notes.length, `${track.name}: unique note IDs`)
  for (const note of track.notes) {
    assert.ok(Number.isInteger(note.pitch) && note.pitch >= 0 && note.pitch <= 127)
    assert.ok(Number.isFinite(note.startBeat) && note.startBeat >= 0)
    assert.ok(Number.isFinite(note.durationBeats) && note.durationBeats > 0)
    assert.ok(note.startBeat + note.durationBeats <= beats, `${track.name}: note extends past the timeline`)
  }
  assert.ok(track.notes.some(note => note.startBeat + note.durationBeats > beats - 4), `${track.name}: reaches the final bar`)
}

test('Choir presets have complete, playable, monophonic parts', () => {
  assert.equal(choirTracks.length, 3)
  for (const track of choirTracks) {
    checkTimeline(track, 32)
    assert.doesNotThrow(() => validateChoirTrack(track), track.name)
    for (const singer of singerOrder) {
      const part = track.notes.filter(note => note.singer === singer)
      assert.ok(part.length, `${track.name}: ${singer} part`)
      const [low, high] = singers[singer].range
      assert.ok(part.every(note => note.pitch >= low && note.pitch <= high))
    }
  }
})

test('Jazz Trio presets stay within the instruments’ playback ranges', () => {
  assert.equal(jukeboxTracks.length, 3)
  for (const track of jukeboxTracks) {
    checkTimeline(track, track.beats)
    assert.deepEqual([...new Set(track.notes.map(note => note.channel))].sort((a, b) => a - b), [0, 1, 9])
    for (const note of track.notes) {
      assert.ok(Number.isInteger(note.velocity) && note.velocity >= 1 && note.velocity <= 127)
      if (note.channel === 0) assert.ok(note.pitch >= 48 && note.pitch <= 84)
      if (note.channel === 1) assert.ok(note.pitch >= 24 && note.pitch <= 60)
      if (note.channel === 9) assert.ok(decodeDrumMidi(Uint8Array.of(0x99, note.pitch, note.velocity)))
    }
  }
})

test('generated track validators reject broken timelines and incomplete ensembles', () => {
  const choir = structuredClone(choirTracks[0])
  choir.notes[0].durationBeats = -1
  assert.throws(() => validateChoirTrack(choir))
  assert.throws(() => validateChoirTrack({ ...choirTracks[0], notes: choirTracks[0].notes.filter(note => note.singer !== 'bass') }))
  // Generated arrangements intentionally use narrower registers than hand-authored presets.
  const trio = { name: 'Fixture', bpm: 100, notes: [
    { pitch: 60, channel: 0, velocity: 64, startBeat: 0, durationBeats: 1 },
    { pitch: 36, channel: 1, velocity: 64, startBeat: 0, durationBeats: 1 },
    { pitch: 51, channel: 9, velocity: 64, startBeat: 31, durationBeats: 0.25 },
  ] }
  assert.doesNotThrow(() => validateTrioTrack(trio))
  assert.throws(() => validateTrioTrack({ ...trio, notes: trio.notes.slice(1) }))
  assert.throws(() => validateTrioTrack({ ...trio, notes: trio.notes.map(note => ({ ...note, durationBeats: 40 })) }))
})

test('Playground phrase presets pass their runtime validation', () => {
  for (const vibe of [softGeometryPhrases, ...builtInVibes.filter(vibe => vibe.pads)]) {
    assert.doesNotThrow(() => parseVibe(vibe), vibe.name)
  }
})
