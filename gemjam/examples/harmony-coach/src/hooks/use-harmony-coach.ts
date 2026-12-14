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

'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clipLength, compareAttempt, compareTiming } from '@/lib/lesson'
import { useMusicEngine } from '@/lib/music-engine'
import type { CoachAssessment, HarmonyLesson, LearnerProfile, LocalComparison, MusicalClip, MusicalNote } from '@/lib/types'

const DEFAULT_PROFILE: LearnerProfile = {
  experience: 'new',
  genres: ['R&B and soul'],
  minutes: 5,
  intent: 'one-chord',
  context: '',
}

function localFallback(comparison: LocalComparison): CoachAssessment {
  const timingPassed = !comparison.timing || (comparison.timing.missed === 0 && comparison.timing.early === 0 && comparison.timing.late === 0)
  const passed = comparison.pitchClassComplete && timingPassed
  if (comparison.pitchClassComplete && !timingPassed && comparison.timing) {
    return {
      passed: false,
      headline: 'The chord is right—now place it in time',
      feedback: `${comparison.timing.onTime} of ${comparison.timing.hits.length} target pulse${comparison.timing.hits.length === 1 ? '' : 's'} landed within ${comparison.timing.toleranceBeats} beat${comparison.timing.toleranceBeats === 1 ? '' : 's'}.`,
      strength: 'Every required chord tone was present.',
      nextStep: 'Use the count-in and watch the beat guide, then try the rhythm again.',
    }
  }
  return {
    passed,
    headline: passed ? 'You found the harmony' : 'Almost there',
    feedback: passed
      ? 'Those notes contain the intended chord color, even if you used a different register.'
      : `Listen for ${comparison.missingPitchClasses.length} missing chord tone${comparison.missingPitchClasses.length === 1 ? '' : 's'} and release any extra color that does not belong yet.`,
    strength: comparison.exactMatches.length ? `You placed ${comparison.exactMatches.length} target note${comparison.exactMatches.length === 1 ? '' : 's'} exactly.` : 'You committed to a complete attempt.',
    nextStep: passed ? 'Try it once more, then continue.' : 'Use Hear it, then rebuild the chord from the lowest note upward.',
  }
}

export function useHarmonyCoach() {
  const engine = useMusicEngine()
  const [profile, setProfile] = useState<LearnerProfile>(DEFAULT_PROFILE)
  const [profileSource, setProfileSource] = useState<'starter' | 'saved'>('starter')
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [draft, setDraft] = useState('')
  const [lesson, setLesson] = useState<HarmonyLesson | null>(null)
  const [stepIndex, setStepIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [activePitches, setActivePitches] = useState<Set<number>>(new Set())
  const [attemptedPitches, setAttemptedPitches] = useState<Set<number>>(new Set())
  const [countingIn, setCountingIn] = useState(false)
  const [recording, setRecording] = useState(false)
  const [metronomeEnabled, setMetronomeEnabled] = useState(false)
  const [recordingOriginBeat, setRecordingOriginBeat] = useState(0)
  const [attemptNotes, setAttemptNotes] = useState<MusicalNote[]>([])
  const [comparison, setComparison] = useState<LocalComparison | null>(null)
  const [assessment, setAssessment] = useState<CoachAssessment | null>(null)
  const [assessing, setAssessing] = useState(false)
  const recordingRef = useRef(false)
  const usesMetronomeRef = useRef(false)
  const startTimeRef = useRef(0)
  const recordingOriginBeatRef = useRef(0)
  const metronomeBeatRef = useRef(0)
  const heldRef = useRef(new Map<number, { id: string; startBeat: number; velocity: number }>())
  const notesRef = useRef<MusicalNote[]>([])
  const sequenceRef = useRef(0)

  useEffect(() => {
    metronomeBeatRef.current = engine.metronomeBeat
  }, [engine.metronomeBeat])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = window.localStorage.getItem('harmony-coach-profile')
      if (saved) {
        try {
          setProfile({ ...DEFAULT_PROFILE, ...JSON.parse(saved) as LearnerProfile })
          setProfileSource('saved')
        } catch { /* Ignore invalid local preferences. */ }
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  const updateProfile = (next: LearnerProfile) => {
    setProfile(next)
    setProfileSource('saved')
    window.localStorage.setItem('harmony-coach-profile', JSON.stringify(next))
  }

  const currentStep = lesson?.steps[stepIndex]
  const targetPitches = useMemo(() => currentStep
    ? [...new Set([...currentStep.leftHandPitches, ...currentStep.rightHandPitches])]
    : [], [currentStep])
  const detectedPitches = useMemo(() => [...new Set(attemptNotes.map((note) => note.pitch))].sort((a, b) => a - b), [attemptNotes])
  const profileSummary = `${profile.experience === 'new' ? 'New to chords' : profile.experience === 'some-chords' ? 'Knows a few chords' : profile.experience === 'progressions' ? 'Plays progressions' : 'Comfortable with harmony'} · ${profile.genres.join(', ') || 'No genre selected'} · ${profile.minutes} min`

  const resetAttempt = useCallback(() => {
    recordingRef.current = false
    usesMetronomeRef.current = false
    setCountingIn(false)
    setRecording(false)
    setRecordingOriginBeat(0)
    heldRef.current.clear()
    notesRef.current = []
    setAttemptNotes([])
    setAttemptedPitches(new Set())
    setComparison(null)
    setAssessment(null)
  }, [])

  const generate = async (prompt: string) => {
    if (loading) return
    setError('')
    setLoading(true)
    try {
      const response = await fetch('/api/lesson', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, profile }),
      })
      const payload = await response.json() as { lesson?: HarmonyLesson; error?: string }
      if (!response.ok || !payload.lesson) throw new Error(payload.error || 'Harmony Coach could not build the lesson')
      setLesson(payload.lesson)
      setStepIndex(0)
      setMetronomeEnabled(payload.lesson.steps[0]?.assessmentMode === 'timed')
      setDraft('')
      resetAttempt()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Harmony Coach could not build the lesson')
    } finally {
      setLoading(false)
    }
  }

  const onNoteOn = useCallback((pitch: number, velocity = 96) => {
    setActivePitches((current) => new Set(current).add(pitch))
    void engine.attack(pitch, velocity)
    if (!recordingRef.current || heldRef.current.has(pitch)) return
    const bpm = lesson?.bpm ?? 84
    const elapsedSeconds = (performance.now() - startTimeRef.current) / 1000
    const startBeat = usesMetronomeRef.current
      ? Math.max(0, metronomeBeatRef.current - recordingOriginBeatRef.current)
      : elapsedSeconds * bpm / 60
    heldRef.current.set(pitch, {
      id: `attempt-${Date.now()}-${sequenceRef.current += 1}`,
      startBeat: Math.round(startBeat * 100) / 100,
      velocity,
    })
    setAttemptedPitches((current) => new Set(current).add(pitch))
  }, [engine, lesson?.bpm])

  const onNoteOff = useCallback((pitch: number) => {
    setActivePitches((current) => {
      const next = new Set(current)
      next.delete(pitch)
      return next
    })
    engine.release(pitch)
    const held = heldRef.current.get(pitch)
    if (!held || !recordingRef.current) return
    heldRef.current.delete(pitch)
    const bpm = lesson?.bpm ?? 84
    const elapsedSeconds = (performance.now() - startTimeRef.current) / 1000
    const rawEndBeat = usesMetronomeRef.current
      ? Math.max(0, metronomeBeatRef.current - recordingOriginBeatRef.current)
      : elapsedSeconds * bpm / 60
    const endBeat = Math.round(rawEndBeat * 100) / 100
    const note = { ...held, pitch, durationBeats: Math.max(0.25, Math.round((endBeat - held.startBeat) * 100) / 100) }
    notesRef.current = [...notesRef.current, note]
    setAttemptNotes(notesRef.current)
  }, [engine, lesson?.bpm])

  const startAttempt = async () => {
    engine.stop()
    resetAttempt()
    setError('')
    if (metronomeEnabled) {
      usesMetronomeRef.current = true
      setCountingIn(true)
      await engine.startMetronome(lesson?.bpm ?? 84, () => {
        recordingOriginBeatRef.current = 4
        setRecordingOriginBeat(4)
        startTimeRef.current = performance.now()
        recordingRef.current = true
        setCountingIn(false)
        setRecording(true)
      })
      return
    }
    usesMetronomeRef.current = false
    recordingOriginBeatRef.current = 0
    setRecordingOriginBeat(0)
    startTimeRef.current = performance.now()
    recordingRef.current = true
    setRecording(true)
  }

  const finishAttempt = async () => {
    if (!lesson || !currentStep) return
    const bpm = lesson.bpm
    const rawEndBeat = usesMetronomeRef.current
      ? Math.max(0, metronomeBeatRef.current - recordingOriginBeatRef.current)
      : ((performance.now() - startTimeRef.current) / 1000) * bpm / 60
    const endBeat = Math.round(rawEndBeat * 100) / 100
    heldRef.current.forEach((held, pitch) => {
      notesRef.current.push({ ...held, pitch, durationBeats: Math.max(0.25, Math.round((endBeat - held.startBeat) * 100) / 100) })
      engine.release(pitch)
    })
    heldRef.current.clear()
    recordingRef.current = false
    setRecording(false)
    engine.stop()
    setActivePitches(new Set())
    const notes = [...notesRef.current].sort((a, b) => a.startBeat - b.startBeat || a.pitch - b.pitch)
    setAttemptNotes(notes)
    if (!notes.length) {
      setError('Play a few notes before finishing your attempt.')
      return
    }
    const played = [...new Set(notes.map((note) => note.pitch))]
    const timing = currentStep.assessmentMode === 'timed' ? compareTiming(currentStep.clip, notes) : undefined
    const local = { ...compareAttempt(targetPitches, played, timing?.score), timing }
    setComparison(local)
    const playedClip: MusicalClip = {
      id: `attempt-${Date.now()}`,
      name: 'Lesson attempt',
      bpm,
      timeSignature: [4, 4],
      key: lesson.key,
      notes,
    }
    setAssessment(localFallback(local))
    setAssessing(true)
    try {
      const response = await fetch('/api/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lessonTitle: lesson.title, step: currentStep, playedClip, localComparison: local }),
      })
      const payload = await response.json() as { assessment?: CoachAssessment; error?: string }
      if (!response.ok) throw new Error(payload.error || 'Harmony Coach could not assess the attempt')
      if (payload.assessment) setAssessment(payload.assessment)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Harmony Coach could not assess the attempt')
    } finally {
      setAssessing(false)
    }
  }

  const selectStep = (index: number) => {
    engine.stop()
    setStepIndex(index)
    setMetronomeEnabled(lesson?.steps[index]?.assessmentMode === 'timed')
    setError('')
    resetAttempt()
  }

  const playTarget = () => {
    if (!currentStep) return
    if (engine.activeClipId === currentStep.clip.id) engine.stop()
    else void engine.play(currentStep.clip)
  }

  const attemptBeat = Math.max(0, engine.metronomeBeat - recordingOriginBeat)
  const visibleBeat = countingIn ? engine.metronomeBeat : attemptBeat
  const pulseIndex = Math.floor(visibleBeat + 0.03) % 4
  const countInRemaining = Math.max(1, 4 - Math.floor(engine.metronomeBeat))
  const targetLengthBeats = currentStep ? clipLength(currentStep.clip) : 4

  const startNewLesson = () => {
    engine.stop()
    setLesson(null)
    setError('')
    resetAttempt()
  }

  return {
    engine, profile, profileSource, showOnboarding, setShowOnboarding,
    draft, setDraft, lesson, stepIndex, loading, error,
    activePitches, attemptedPitches, countingIn, recording,
    metronomeEnabled, setMetronomeEnabled, attemptNotes,
    comparison, assessment, assessing, updateProfile, currentStep,
    detectedPitches, profileSummary, resetAttempt, generate,
    onNoteOn, onNoteOff, startAttempt, finishAttempt, selectStep, playTarget,
    attemptBeat, pulseIndex, countInRemaining, targetLengthBeats, startNewLesson,
  }
}
