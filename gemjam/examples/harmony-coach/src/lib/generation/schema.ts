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

import { Type } from '@google/genai'

const NOTE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    pitch: { type: Type.INTEGER, minimum: 48, maximum: 71 },
    velocity: { type: Type.INTEGER },
    startBeat: { type: Type.NUMBER },
    durationBeats: { type: Type.NUMBER },
  },
  required: ['id', 'pitch', 'velocity', 'startBeat', 'durationBeats'],
}

const CLIP_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    name: { type: Type.STRING },
    bpm: { type: Type.INTEGER },
    timeSignature: { type: Type.ARRAY, items: { type: Type.INTEGER }, minItems: 2, maxItems: 2 },
    key: { type: Type.STRING },
    notes: { type: Type.ARRAY, items: NOTE_SCHEMA },
  },
  required: ['id', 'name', 'bpm', 'timeSignature', 'key', 'notes'],
}

export const LESSON_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    id: { type: Type.STRING },
    title: { type: Type.STRING },
    summary: { type: Type.STRING },
    key: { type: Type.STRING },
    bpm: { type: Type.INTEGER },
    estimatedMinutes: { type: Type.INTEGER },
    steps: {
      type: Type.ARRAY,
      minItems: 3,
      maxItems: 5,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          kind: { type: Type.STRING, enum: ['understand', 'hear', 'build', 'connect', 'play'] },
          title: { type: Type.STRING },
          instruction: { type: Type.STRING },
          concept: { type: Type.STRING },
          chordLabel: { type: Type.STRING },
          leftHandPitches: { type: Type.ARRAY, items: { type: Type.INTEGER, minimum: 48, maximum: 71 } },
          rightHandPitches: { type: Type.ARRAY, items: { type: Type.INTEGER, minimum: 48, maximum: 71 } },
          clip: CLIP_SCHEMA,
          assessmentMode: { type: Type.STRING, enum: ['none', 'untimed', 'timed'] },
        },
        required: ['id', 'kind', 'title', 'instruction', 'concept', 'chordLabel', 'leftHandPitches', 'rightHandPitches', 'clip', 'assessmentMode'],
      },
    },
  },
  required: ['id', 'title', 'summary', 'key', 'bpm', 'estimatedMinutes', 'steps'],
}

export const ASSESSMENT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    passed: { type: Type.BOOLEAN },
    headline: { type: Type.STRING },
    feedback: { type: Type.STRING },
    strength: { type: Type.STRING },
    nextStep: { type: Type.STRING },
  },
  required: ['passed', 'headline', 'feedback', 'strength', 'nextStep'],
}
