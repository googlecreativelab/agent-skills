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
import { ApiError } from '@google/genai'
import { NextResponse } from 'next/server'
import { generateChoirTrack } from '../../../lib/jukebox/generate-track'
import { isChoirSize } from '../../../lib/choir/size'

export async function POST(request: Request) {
  const configurationError = missingGeminiKeyResponse()
  if (configurationError) return configurationError

  const body = await request.json().catch(() => null)
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : ''
  if (!prompt || prompt.length > 500) {
    return NextResponse.json({ error: 'Describe a track in 500 characters or fewer.' }, { status: 400 })
  }
  const choirSize = body?.choirSize ?? 4
  if (!isChoirSize(choirSize)) {
    return NextResponse.json({ error: 'Choose a choir size of 4, 8, or 16 singers.' }, { status: 400 })
  }
  try {
    const track = await generateChoirTrack(prompt, choirSize, request.signal)
    return NextResponse.json({ track })
  } catch (error) {
    if (error instanceof ApiError && error.status === 429) {
      return NextResponse.json({ error: 'Gemini is at its request limit. Try again in a moment.' }, { status: 429 })
    }
    return NextResponse.json({ error: 'Gemini couldn’t make a playable track. Try again.' }, { status: 502 })
  }
}
