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
import { readGeminiApiKey, readGeminiModel } from '@gemjam/gemini-config/server'
import { GoogleGenAI } from '@google/genai'
import { responseSchema } from './schema'
import { systemInstruction } from './prompt'
import { validateTrioTrack } from './validate-track'

export async function generateTrioTrack(prompt: string, signal: AbortSignal) {
  const client = new GoogleGenAI({ apiKey: readGeminiApiKey() })
  const compose = (contents: string) => client.models.generateContent({
    model: readGeminiModel(),
    contents,
    config: {
      abortSignal: signal,
      systemInstruction: systemInstruction,
      responseMimeType: 'application/json',
      responseSchema,
    },
  })
  const first = await compose(prompt)
  try {
    return validateTrioTrack(JSON.parse(first.text ?? 'null'))
  } catch {
    // Only retry invalid scores. Network and provider errors return to the route.
    const retry = await compose(prompt + '\n\n' + "Return a complete fresh eight-bar score. Check all channel, pitch, velocity, and timing limits.")
    return validateTrioTrack(JSON.parse(retry.text ?? 'null'))
  }
}
