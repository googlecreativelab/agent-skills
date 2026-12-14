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
import { LESSON_SCHEMA, ASSESSMENT_SCHEMA } from './schema'
import { LESSON_INSTRUCTION, ASSESSMENT_INSTRUCTION } from './prompt'

import { validateHarmonyLesson } from '../lesson'
import type { CoachAssessment, HarmonyLesson, LearnerProfile, LessonStep, LocalComparison, MusicalClip } from '../types'

function client() {
  const apiKey = readGeminiApiKey()
  if (!apiKey) throw new Error(missingGeminiKeyMessage)
  return new GoogleGenAI({ apiKey })
}

export async function generateLesson(prompt: string, profile: LearnerProfile): Promise<HarmonyLesson> {
  const response = await client().models.generateContent({
    model: readGeminiModel(),
    contents: `Learning request: ${prompt}\n\nLearner profile:\n${JSON.stringify(profile)}`,
    config: {
      systemInstruction: LESSON_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: LESSON_SCHEMA,
      temperature: 0.68,
    },
  })
  if (!response.text) throw new Error('Gemini returned no lesson')
  return validateHarmonyLesson(JSON.parse(response.text))
}

export async function assessPerformance(input: {
  lessonTitle: string
  step: LessonStep
  playedClip: MusicalClip
  localComparison: LocalComparison
}): Promise<CoachAssessment> {
  const response = await client().models.generateContent({
    model: readGeminiModel(),
    contents: JSON.stringify(input),
    config: {
      systemInstruction: ASSESSMENT_INSTRUCTION,
      responseMimeType: 'application/json',
      responseSchema: ASSESSMENT_SCHEMA,
      temperature: 0.25,
    },
  })
  if (!response.text) throw new Error('Gemini returned no assessment')
  return JSON.parse(response.text) as CoachAssessment
}
