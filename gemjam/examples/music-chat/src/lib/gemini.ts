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

import 'server-only'
import { readGeminiApiKey, readGeminiModel, missingGeminiKeyMessage } from '@gemjam/gemini-config/server'

import { GoogleGenAI, Type } from '@google/genai'

import { compactClip, type MusicalClip, type MusicResponse, supportedSuggestedAction, validateMusicalClip } from './music'

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    kind: { type: Type.STRING, enum: ['clip', 'text'] },
    title: { type: Type.STRING },
    explanation: { type: Type.STRING },
    revisedClip: {
      type: Type.OBJECT,
      properties: {
        id: { type: Type.STRING },
        name: { type: Type.STRING },
        bpm: { type: Type.INTEGER },
        timeSignature: { type: Type.ARRAY, items: { type: Type.INTEGER }, minItems: 2, maxItems: 2 },
        key: { type: Type.STRING },
        notes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING }, pitch: { type: Type.INTEGER }, velocity: { type: Type.INTEGER },
              startBeat: { type: Type.NUMBER }, durationBeats: { type: Type.NUMBER },
            },
            required: ['id', 'pitch', 'velocity', 'startBeat', 'durationBeats'],
          },
        },
      },
      required: ['id', 'name', 'bpm', 'timeSignature', 'notes'],
    },
    suggestedActions: { type: Type.ARRAY, items: { type: Type.STRING } },
  },
  required: ['kind', 'title', 'explanation', 'suggestedActions'],
}

const SYSTEM_INSTRUCTION = `You are Music Chat, a concise and imaginative musical partner.
Return kind "clip" when the user asks to create, hear, transform, harmonize, or demonstrate music. Return kind "text" only for a purely explanatory question.
For a clip, return a complete playable revisedClip, never a diff. Use MIDI pitches and beat timing. Write a focused 4- or 8-bar phrase and carry it through a logical cadence. Never cut off mid-measure.
Keep the explanation to two short sentences and offer exactly three useful next actions.`

const CAPABILITY_INSTRUCTION = `This example currently renders every clip with one sampled piano.
Suggested actions must describe supported symbolic transformations such as changing melody, harmony, register, rhythm, tempo, key, dynamics, density, or adding a lower-register piano part.
Never claim or suggest a different instrument, ensemble, vocal, production effect, or timbre.`

export async function generateMusicResponse(prompt: string, currentClip?: MusicalClip): Promise<MusicResponse> {
  const apiKey = readGeminiApiKey()
  if (!apiKey) throw new Error(missingGeminiKeyMessage)
  const client = new GoogleGenAI({ apiKey })
  const response = await client.models.generateContent({
    model: readGeminiModel(),
    contents: `User request: ${prompt}\n\nCurrent musical context: ${compactClip(currentClip)}`,
    config: {
      systemInstruction: `${SYSTEM_INSTRUCTION}\n${CAPABILITY_INSTRUCTION}`,
      responseMimeType: 'application/json',
      responseSchema: RESPONSE_SCHEMA,
      temperature: 0.72,
    },
  })
  if (!response.text) throw new Error('Gemini returned no response text')
  const result = JSON.parse(response.text) as MusicResponse
  if (result.kind === 'clip') {
    if (!result.revisedClip) throw new Error('Gemini returned a clip response without a clip')
    result.revisedClip = validateMusicalClip(result.revisedClip)
  }
  result.suggestedActions = result.suggestedActions.map(supportedSuggestedAction)
  return result
}
