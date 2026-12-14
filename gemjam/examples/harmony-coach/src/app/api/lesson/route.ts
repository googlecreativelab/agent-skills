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

import { generateLesson } from '../../../lib/generation/service'
import type { LearnerProfile } from '../../../lib/types'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const configurationError = missingGeminiKeyResponse()
  if (configurationError) return configurationError

  try {
    const body = await request.json() as { prompt?: unknown; profile?: LearnerProfile }
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : ''
    if (!prompt || prompt.length > 1_000) return NextResponse.json({ error: 'Describe a lesson in 1–1,000 characters.' }, { status: 400 })
    if (!body.profile) return NextResponse.json({ error: 'Learner profile is required.' }, { status: 400 })
    return NextResponse.json({ lesson: await generateLesson(prompt, body.profile) })
  } catch (error) {
    console.error('[harmony-coach:lesson]', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Harmony Coach could not build the lesson' }, { status: 500 })
  }
}
