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
import { NextResponse } from 'next/server'

import { generateMusicResponse } from '../../../lib/gemini'
import type { MusicalClip } from '../../../lib/music'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const configurationError = missingGeminiKeyResponse()
  if (configurationError) return configurationError

  try {
    const body = await request.json() as { prompt?: unknown; currentClip?: MusicalClip }
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
    if (!prompt || prompt.length > 2_000) return NextResponse.json({ error: 'Prompt must contain 1–2,000 characters.' }, { status: 400 })
    const response = await generateMusicResponse(prompt, body.currentClip)
    return NextResponse.json({ response })
  } catch (error) {
    console.error('[music-chat]', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Music Chat failed' }, { status: 500 })
  }
}
