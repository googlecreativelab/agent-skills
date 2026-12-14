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

import { missingGeminiKeyResponse } from '@gemjam/gemini-config/server'
import { generateVibe } from '../../../lib/generation/service'

export async function POST(request: Request) {
  const configurationError = missingGeminiKeyResponse()
  if (configurationError) return configurationError

  const body = await request.json().catch(() => null)
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''
  if (!prompt || prompt.length > 240) {
    return Response.json({ error: 'Enter a mood of 1–240 characters.' }, { status: 400 })
  }
  try {
    const vibe = await generateVibe(prompt, request.signal)
    return Response.json({ vibe })
  } catch (error) {
    console.error('[playground-vibe]', error instanceof Error ? error.name : 'Unknown error')
    return Response.json({ error: 'Couldn’t generate a vibe. Try again or choose a preset.' }, { status: 502 })
  }
}
