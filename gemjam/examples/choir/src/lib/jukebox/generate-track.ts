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
import type { ChoirSize } from '../choir/size'
import { validateChoirTrack } from '../choir/track'

export async function generateChoirTrack(prompt: string, choirSize: ChoirSize, signal: AbortSignal) {
  const client = new GoogleGenAI({ apiKey: readGeminiApiKey() })
  const compose = (contents: string) => client.models.generateContent({
    model: readGeminiModel(),
    contents,
    config: {
      abortSignal: signal,
      systemInstruction: systemInstruction(choirSize),
      responseMimeType: 'application/json',
      responseSchema,
    },
  })
  const first = await compose(prompt)
  try {
    return validateChoirTrack(JSON.parse(first.text ?? 'null'))
  } catch {
    // Only retry invalid scores. Network and provider errors return to the route.
    const retry = await compose(prompt + '\n\n' + "The first arrangement could not be played. Return a fresh complete arrangement. Write all eight bars. Check each singer’s range and ensure notes within a part do not overlap.")
    return validateChoirTrack(JSON.parse(retry.text ?? 'null'))
  }
}
