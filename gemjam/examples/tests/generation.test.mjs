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
import { generateVibe } from '../audio-reactive-playground/src/lib/generation/service.ts'
import { softGeometryPhrases } from '../audio-reactive-playground/src/lib/vibes.ts'
import { generateLesson, assessPerformance } from '../harmony-coach/src/lib/generation/service.ts'

function useFakeKey(t) {
  const previous = process.env.GEMINI_API_KEY
  process.env.GEMINI_API_KEY = 'test-only-placeholder'
  t.after(() => {
    if (previous === undefined) delete process.env.GEMINI_API_KEY
    else process.env.GEMINI_API_KEY = previous
  })
}

function modelReply(value) {
  return Response.json({ candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(value) }] } }] })
}

function generatedVibe() {
  const { version: _version, pads, ...metadata } = softGeometryPhrases
  return { ...metadata, pads: Object.entries(pads).map(([key, pad]) => ({ key, ...pad })) }
}

test('Playground retries an invalid preset once and returns validated playable phrases', async t => {
  useFakeKey(t)
  const requests = []
  t.mock.method(globalThis, 'fetch', async (_url, init) => {
    requests.push(JSON.parse(init.body))
    return modelReply(requests.length === 1 ? { ...generatedVibe(), pads: [] } : generatedVibe())
  })
  const result = await generateVibe('Soft shapes', new AbortController().signal)
  assert.deepEqual(result, softGeometryPhrases)
  assert.equal(requests.length, 2)
  assert.match(JSON.stringify(requests[1].contents), /Validation errors/)
  assert.ok(requests[0].systemInstruction)
  assert.equal(requests[0].generationConfig.responseMimeType, 'application/json')
})

test('Playground stops after a second invalid preset', async t => {
  useFakeKey(t)
  let calls = 0
  t.mock.method(globalThis, 'fetch', async () => { calls++; return modelReply({}) })
  await assert.rejects(generateVibe('Soft shapes', new AbortController().signal))
  assert.equal(calls, 2)
})

test('Playground propagates provider errors without a correction request', async t => {
  useFakeKey(t)
  let calls = 0
  t.mock.method(globalThis, 'fetch', async () => {
    calls++
    return Response.json({ error: { code: 400, message: 'Test provider failure', status: 'INVALID_ARGUMENT' } }, { status: 400 })
  })
  await assert.rejects(generateVibe('Soft shapes', new AbortController().signal), /Test provider failure/)
  assert.equal(calls, 1)
})

const profile = { experience: 'new', genres: [], minutes: 5, intent: 'one-chord', context: '' }
const lesson = {
  id: 'fixture', title: 'A warm chord', summary: 'Hear, build, and play C major.', key: 'C major', bpm: 84, estimatedMinutes: 5,
  steps: ['hear', 'build', 'play'].map((kind, index) => ({
    id: `step-${index}`, kind, title: 'C major', instruction: 'Play C, E, and G.', concept: 'Three chord tones.',
    chordLabel: 'C', leftHandPitches: [48], rightHandPitches: [64, 67], assessmentMode: index === 2 ? 'untimed' : 'none',
    clip: { id: `clip-${index}`, name: 'C major', bpm: 84, timeSignature: [4, 4], notes: [48, 64, 67].map(pitch => ({
      id: `note-${pitch}`, pitch, velocity: 80, startBeat: 0, durationBeats: 4,
    })) },
  })),
}

test('Harmony lesson generation preserves structured requests and validates the result', async t => {
  useFakeKey(t)
  let request
  t.mock.method(globalThis, 'fetch', async (_url, init) => { request = JSON.parse(init.body); return modelReply(lesson) })
  assert.deepEqual(await generateLesson('Teach me C major', profile), lesson)
  assert.match(JSON.stringify(request.contents), /Teach me C major/)
  assert.match(JSON.stringify(request.contents), /Learner profile/)
  assert.ok(request.systemInstruction)
  assert.equal(request.generationConfig.responseMimeType, 'application/json')
  assert.ok(request.generationConfig.responseSchema)
})

test('Harmony generation rejects notes outside the playable keyboard range', async t => {
  useFakeKey(t)
  const invalid = structuredClone(lesson)
  invalid.steps[0].clip.notes[0].pitch = 24
  t.mock.method(globalThis, 'fetch', async () => modelReply(invalid))
  await assert.rejects(generateLesson('Teach me C major', profile), /computer-key range/)
})

test('Harmony assessment sends the recorded attempt and local evidence', async t => {
  useFakeKey(t)
  const assessment = { passed: true, headline: 'You found it', feedback: 'All chord tones are present.', strength: 'Complete chord.', nextStep: 'Continue.' }
  const input = {
    lessonTitle: lesson.title, step: lesson.steps[2], playedClip: lesson.steps[2].clip,
    localComparison: { exactMatches: [48, 64, 67], missingPitches: [], extraPitches: [], missingPitchClasses: [], extraPitchClasses: [], pitchClassComplete: true },
  }
  let request
  t.mock.method(globalThis, 'fetch', async (_url, init) => { request = JSON.parse(init.body); return modelReply(assessment) })
  assert.deepEqual(await assessPerformance(input), assessment)
  assert.deepEqual(JSON.parse(request.contents[0].parts[0].text), input)
  assert.ok(request.systemInstruction)
})
