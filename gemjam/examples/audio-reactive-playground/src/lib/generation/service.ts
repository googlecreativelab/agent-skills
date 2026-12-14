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
import { GoogleGenAI } from '@google/genai'
import { z } from 'zod'
import { generatedVibeSchema, parseVibe } from '../vibes'
import { vibeResponseSchema } from './schema'
import { VIBE_INSTRUCTION } from './prompt'

export function parseGeneratedVibe(raw: string | undefined) {
  const draft = generatedVibeSchema.parse(JSON.parse(raw ?? ''))
  const pads = Object.fromEntries(draft.pads.map(({ key, ...pad }) => [key, pad]))
  return parseVibe({ ...draft, version: 1, pads })
}

export async function generateVibe(prompt: string, signal: AbortSignal) {
  const apiKey = readGeminiApiKey()
  if (!apiKey) throw new Error(missingGeminiKeyMessage)
  const client = new GoogleGenAI({ apiKey })
  const abortSignal = AbortSignal.any([signal, AbortSignal.timeout(30000)])
  const generate = (contents: string) => client.models.generateContent({
    model: readGeminiModel(),
    contents,
    config: {
      abortSignal,
      responseMimeType: 'application/json',
      responseSchema: vibeResponseSchema,
      systemInstruction: VIBE_INSTRUCTION,
    },
  })
  const result = await generate(prompt)
  try {
    return parseGeneratedVibe(result.text)
  } catch (error) {
    const reason = error instanceof z.ZodError
      ? error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ')
      : error instanceof Error ? error.message : 'Invalid preset'
    const retry = await generate(`${prompt}\nReturn a complete corrected preset. Validation errors: ${reason}`)
    return parseGeneratedVibe(retry.text)
  }
}
