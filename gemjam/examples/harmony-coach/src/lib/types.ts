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

export type MusicalNote = {
  id: string
  pitch: number
  velocity: number
  startBeat: number
  durationBeats: number
}

export type MusicalClip = {
  id: string
  name: string
  bpm: number
  timeSignature: [number, number]
  key?: string
  notes: MusicalNote[]
}

export type Experience = 'new' | 'some-chords' | 'progressions' | 'comfortable'
export type PracticeMinutes = 3 | 5 | 10 | 15
export type LessonIntent = 'one-chord' | 'progression' | 'noodle' | 'concept' | 'voice-leading' | 'surprise'

export type LearnerProfile = {
  experience: Experience
  genres: string[]
  minutes: PracticeMinutes
  intent: LessonIntent
  context: string
}

export type LessonStepKind = 'understand' | 'hear' | 'build' | 'connect' | 'play'

export type LessonStep = {
  id: string
  kind: LessonStepKind
  title: string
  instruction: string
  concept: string
  chordLabel: string
  leftHandPitches: number[]
  rightHandPitches: number[]
  clip: MusicalClip
  assessmentMode: 'none' | 'untimed' | 'timed'
}

export type HarmonyLesson = {
  id: string
  title: string
  summary: string
  key: string
  bpm: number
  estimatedMinutes: number
  steps: LessonStep[]
}

export type LocalComparison = {
  exactMatches: number[]
  missingPitches: number[]
  extraPitches: number[]
  missingPitchClasses: number[]
  extraPitchClasses: number[]
  pitchClassComplete: boolean
  timingScore?: number
  timing?: TimingComparison
}

export type TimingHit = {
  targetBeat: number
  playedBeat?: number
  deltaBeats?: number
  status: 'on-time' | 'early' | 'late' | 'missed'
}

export type TimingComparison = {
  hits: TimingHit[]
  onTime: number
  early: number
  late: number
  missed: number
  meanAbsoluteOffsetBeats?: number
  score: number
  toleranceBeats: number
}

export type CoachAssessment = {
  passed: boolean
  headline: string
  feedback: string
  strength: string
  nextStep: string
}
