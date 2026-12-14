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

import type { HarmonyLesson, LessonStep, LocalComparison, MusicalClip, MusicalNote, TimingComparison } from './types'

function uniqueIntegers(value: unknown, label: string) {
  if (!Array.isArray(value) || value.some((entry) => !Number.isInteger(entry) || entry < 0 || entry > 127)) {
    throw new Error(`${label} must contain MIDI pitches from 0–127`)
  }
  return [...new Set(value as number[])]
}

function qwertyPitches(value: unknown, label: string) {
  const pitches = uniqueIntegers(value, label)
  if (pitches.some((pitch) => pitch < 48 || pitch > 71)) throw new Error(`${label} must stay within the C3–B4 computer-key range`)
  return pitches
}

export function validateMusicalClip(value: unknown): MusicalClip {
  if (!value || typeof value !== 'object') throw new Error('Clip must be an object')
  const clip = value as Partial<MusicalClip>
  if (!clip.id || !clip.name) throw new Error('Clip requires an id and name')
  if (!Number.isInteger(clip.bpm) || Number(clip.bpm) < 20 || Number(clip.bpm) > 300) throw new Error('Clip BPM must be 20–300')
  if (!Array.isArray(clip.timeSignature) || clip.timeSignature.length !== 2) throw new Error('Clip requires a time signature')
  if (!Array.isArray(clip.notes) || !clip.notes.length || clip.notes.length > 256) throw new Error('Clip requires 1–256 notes')
  const ids = new Set<string>()
  clip.notes.forEach((note, index) => {
    if (!note.id || ids.has(note.id)) throw new Error(`Note ${index + 1} requires a unique id`)
    ids.add(note.id)
    if (!Number.isInteger(note.pitch) || note.pitch < 0 || note.pitch > 127) throw new Error(`Note ${index + 1} has an invalid pitch`)
    if (!Number.isInteger(note.velocity) || note.velocity < 1 || note.velocity > 127) throw new Error(`Note ${index + 1} has an invalid velocity`)
    if (!Number.isFinite(note.startBeat) || note.startBeat < 0) throw new Error(`Note ${index + 1} has an invalid start beat`)
    if (!Number.isFinite(note.durationBeats) || note.durationBeats <= 0) throw new Error(`Note ${index + 1} has an invalid duration`)
  })
  return clip as MusicalClip
}

export function validateHarmonyLesson(value: unknown): HarmonyLesson {
  if (!value || typeof value !== 'object') throw new Error('Lesson must be an object')
  const lesson = value as Partial<HarmonyLesson>
  if (!lesson.id || !lesson.title || !lesson.summary || !lesson.key) throw new Error('Lesson metadata is incomplete')
  if (!Number.isInteger(lesson.bpm) || Number(lesson.bpm) < 20 || Number(lesson.bpm) > 300) throw new Error('Lesson BPM must be 20–300')
  if (!Array.isArray(lesson.steps) || lesson.steps.length < 3 || lesson.steps.length > 5) throw new Error('Lesson requires 3–5 steps')
  const stepIds = new Set<string>()
  const steps = lesson.steps.map((raw, index) => {
    const step = raw as Partial<LessonStep>
    if (!step.id || stepIds.has(step.id)) throw new Error(`Step ${index + 1} requires a unique id`)
    stepIds.add(step.id)
    if (!step.title || !step.instruction || !step.concept || !step.chordLabel) throw new Error(`Step ${index + 1} is incomplete`)
    if (!['understand', 'hear', 'build', 'connect', 'play'].includes(String(step.kind))) throw new Error(`Step ${index + 1} has an invalid kind`)
    if (!['none', 'untimed', 'timed'].includes(String(step.assessmentMode))) throw new Error(`Step ${index + 1} has an invalid assessment mode`)
    const clip = validateMusicalClip(step.clip)
    if (clip.notes.some((note) => note.pitch < 48 || note.pitch > 71)) throw new Error(`Step ${index + 1} clip must stay within the C3–B4 computer-key range`)
    return {
      ...step,
      leftHandPitches: qwertyPitches(step.leftHandPitches, `Step ${index + 1} left hand`),
      rightHandPitches: qwertyPitches(step.rightHandPitches, `Step ${index + 1} right hand`),
      clip,
    } as LessonStep
  })
  return { ...lesson, steps } as HarmonyLesson
}

const pitchClass = (pitch: number) => ((pitch % 12) + 12) % 12

export function compareAttempt(targetPitches: number[], playedPitches: number[], timingScore?: number): LocalComparison {
  const target = [...new Set(targetPitches)].sort((a, b) => a - b)
  const played = [...new Set(playedPitches)].sort((a, b) => a - b)
  const targetClasses = new Set(target.map(pitchClass))
  const playedClasses = new Set(played.map(pitchClass))
  return {
    exactMatches: played.filter((pitch) => target.includes(pitch)),
    missingPitches: target.filter((pitch) => !played.includes(pitch)),
    extraPitches: played.filter((pitch) => !target.includes(pitch)),
    missingPitchClasses: [...targetClasses].filter((value) => !playedClasses.has(value)),
    extraPitchClasses: [...playedClasses].filter((value) => !targetClasses.has(value)),
    pitchClassComplete: [...targetClasses].every((value) => playedClasses.has(value)) && [...playedClasses].every((value) => targetClasses.has(value)),
    timingScore,
  }
}

function onsetClusters(notes: MusicalNote[], thresholdBeats = 0.2) {
  const starts = notes.map((note) => note.startBeat).sort((a, b) => a - b)
  return starts.reduce<number[]>((clusters, start) => {
    const previous = clusters.at(-1)
    if (previous === undefined || start - previous > thresholdBeats) clusters.push(start)
    return clusters
  }, [])
}

export function compareTiming(targetClip: MusicalClip, playedNotes: MusicalNote[], toleranceBeats = 0.25): TimingComparison {
  const targetOnsets = onsetClusters(targetClip.notes, 0.05)
  const playedOnsets = onsetClusters(playedNotes)
  const assignments = new Map<number, number>()
  const availableTargets = new Set(targetOnsets.map((_, index) => index))

  playedOnsets.forEach((playedBeat) => {
    const nearest = [...availableTargets]
      .map((index) => ({ index, distance: Math.abs(playedBeat - targetOnsets[index]) }))
      .sort((a, b) => a.distance - b.distance)[0]
    if (!nearest || nearest.distance > 0.6) return
    assignments.set(nearest.index, playedBeat)
    availableTargets.delete(nearest.index)
  })

  const hits = targetOnsets.map((targetBeat, index) => {
    const playedBeat = assignments.get(index)
    if (playedBeat === undefined) return { targetBeat, status: 'missed' as const }
    const deltaBeats = Math.round((playedBeat - targetBeat) * 100) / 100
    const status = Math.abs(deltaBeats) <= toleranceBeats ? 'on-time' as const : deltaBeats < 0 ? 'early' as const : 'late' as const
    return { targetBeat, playedBeat, deltaBeats, status }
  })
  const measuredOffsets = hits.flatMap((hit) => hit.deltaBeats === undefined ? [] : [Math.abs(hit.deltaBeats)])
  const onTime = hits.filter((hit) => hit.status === 'on-time').length
  return {
    hits,
    onTime,
    early: hits.filter((hit) => hit.status === 'early').length,
    late: hits.filter((hit) => hit.status === 'late').length,
    missed: hits.filter((hit) => hit.status === 'missed').length,
    meanAbsoluteOffsetBeats: measuredOffsets.length
      ? Math.round((measuredOffsets.reduce((sum, value) => sum + value, 0) / measuredOffsets.length) * 100) / 100
      : undefined,
    score: targetOnsets.length ? Math.round((onTime / targetOnsets.length) * 100) / 100 : 1,
    toleranceBeats,
  }
}

export function clipLength(clip: MusicalClip) {
  const end = clip.notes.reduce((maximum, note) => Math.max(maximum, note.startBeat + note.durationBeats), 0)
  const beatsPerBar = clip.timeSignature[0] || 4
  return Math.max(beatsPerBar, Math.ceil(end / beatsPerBar) * beatsPerBar)
}

export function pitchLabel(pitch: number) {
  const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
  return `${names[pitchClass(pitch)]}${Math.floor(pitch / 12) - 1}`
}
