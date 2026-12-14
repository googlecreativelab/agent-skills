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

import { assessPerformance } from '../../../lib/generation/service'
import type { LessonStep, LocalComparison, MusicalClip } from '../../../lib/types'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const configurationError = missingGeminiKeyResponse()
  if (configurationError) return configurationError

  try {
    const body = await request.json() as {
      lessonTitle?: string
      step?: LessonStep
      playedClip?: MusicalClip
      localComparison?: LocalComparison
    }
    if (!body.lessonTitle || !body.step || !body.playedClip || !body.localComparison) {
      return NextResponse.json({ error: 'Assessment context is incomplete.' }, { status: 400 })
    }
    return NextResponse.json({ assessment: await assessPerformance({
      lessonTitle: body.lessonTitle,
      step: body.step,
      playedClip: body.playedClip,
      localComparison: body.localComparison,
    }) })
  } catch (error) {
    console.error('[harmony-coach:assess]', error)
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Harmony Coach could not assess the attempt' }, { status: 500 })
  }
}
