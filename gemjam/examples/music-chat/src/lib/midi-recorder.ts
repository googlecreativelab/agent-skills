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

import { useCallback, useEffect, useRef, useState } from 'react'

import type { MusicalClip, MusicalNote } from './music'

type RecorderPhase = 'idle' | 'connecting' | 'countin' | 'recording'

export const KEYBOARD_PITCHES: Record<string, number> = {
  z: 60, s: 61, x: 62, d: 63, c: 64, v: 65,
  g: 66, b: 67, h: 68, n: 69, j: 70, m: 71, ',': 72,
}

export const KEYBOARD_SHORTCUTS = Object.fromEntries(
  Object.entries(KEYBOARD_PITCHES).map(([key, pitch]) => [pitch, key === ',' ? ',' : key.toUpperCase()]),
) as Record<number, string>

export function parseMidiMessage(data: Uint8Array | number[] | null | undefined) {
  if (!data || data.length < 3) return null
  const [status, pitch, velocity] = data
  const command = status & 0xf0
  if (command === 0x90 && velocity > 0) return { type: 'noteon' as const, pitch, velocity }
  if (command === 0x80 || (command === 0x90 && velocity === 0)) {
    return { type: 'noteoff' as const, pitch, velocity: 0 }
  }
  return null
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
}

function scheduleClick(context: AudioContext, time: number, accented: boolean) {
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.frequency.value = accented ? 1040 : 760
  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.exponentialRampToValueAtTime(accented ? 0.17 : 0.1, time + 0.004)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.065)
  oscillator.connect(gain).connect(context.destination)
  oscillator.start(time)
  oscillator.stop(time + 0.075)
}

export function useMidiRecorder({
  bpm,
  timeSignature,
  bars = 4,
  inputEnabled = true,
  onNoteOn,
  onNoteOff,
  onCaptured,
}: {
  bpm: number
  timeSignature: [number, number]
  bars?: number
  inputEnabled?: boolean
  onNoteOn?: (pitch: number, velocity: number) => void
  onNoteOff?: (pitch: number) => void
  onCaptured: (clip: MusicalClip) => void
}) {
  const [phase, setPhase] = useState<RecorderPhase>('idle')
  const [countInBeat, setCountInBeat] = useState(0)
  const [recordingBeat, setRecordingBeat] = useState(0)
  const [previewNotes, setPreviewNotes] = useState<MusicalNote[]>([])
  const [midiDevice, setMidiDevice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activePitches, setActivePitches] = useState<number[]>([])
  const phaseRef = useRef<RecorderPhase>('idle')
  const inputEnabledRef = useRef(inputEnabled)
  const contextRef = useRef<AudioContext | null>(null)
  const accessRef = useRef<MIDIAccess | null>(null)
  const midiRequestPendingRef = useRef(false)
  const frameRef = useRef(0)
  const firstBeatRef = useRef(0)
  const endBeatRef = useRef(0)
  const notesRef = useRef<MusicalNote[]>([])
  const heldRef = useRef(new Map<number, { id: string; startBeat: number; velocity: number }>())
  const pressedKeysRef = useRef(new Set<string>())
  const sequenceRef = useRef(0)

  const setRecorderPhase = useCallback((next: RecorderPhase) => {
    phaseRef.current = next
    setPhase(next)
  }, [])

  useEffect(() => {
    inputEnabledRef.current = inputEnabled
  }, [inputEnabled])

  const beatNow = useCallback(() => {
    const context = contextRef.current
    if (!context) return 0
    return Math.max(0, ((context.currentTime - firstBeatRef.current) * bpm) / 60)
  }, [bpm])

  const noteOn = useCallback((pitch: number, velocity = 100) => {
    if (!inputEnabledRef.current) return
    setActivePitches((current) => current.includes(pitch) ? current : [...current, pitch])
    onNoteOn?.(pitch, velocity)
    if (phaseRef.current !== 'recording' || heldRef.current.has(pitch)) return
    heldRef.current.set(pitch, {
      id: `recorded-${Date.now()}-${sequenceRef.current += 1}`,
      startBeat: Math.round(beatNow() * 100) / 100,
      velocity,
    })
  }, [beatNow, onNoteOn])

  const noteOff = useCallback((pitch: number) => {
    setActivePitches((current) => current.filter((activePitch) => activePitch !== pitch))
    onNoteOff?.(pitch)
    const held = heldRef.current.get(pitch)
    if (!held) return
    heldRef.current.delete(pitch)
    const endBeat = Math.min(endBeatRef.current, Math.round(beatNow() * 100) / 100)
    notesRef.current.push({
      id: held.id,
      pitch,
      velocity: held.velocity,
      startBeat: held.startBeat,
      durationBeats: Math.max(0.25, Math.round((endBeat - held.startBeat) * 100) / 100),
    })
    setPreviewNotes([...notesRef.current])
  }, [beatNow, onNoteOff])

  const disconnectMidi = useCallback(() => {
    const access = accessRef.current
    if (!access) return
    access.onstatechange = null
    access.inputs.forEach((input) => { input.onmidimessage = null })
    accessRef.current = null
  }, [])

  const bindMidi = useCallback((access: MIDIAccess) => {
    const inputs = [...access.inputs.values()]
    inputs.forEach((input) => {
      input.onmidimessage = (event) => {
        const parsed = parseMidiMessage(event.data)
        if (parsed?.type === 'noteon') noteOn(parsed.pitch, parsed.velocity)
        if (parsed?.type === 'noteoff') noteOff(parsed.pitch)
      }
    })
    setMidiDevice(inputs[0]?.name || (inputs.length ? 'MIDI keyboard' : null))
  }, [noteOff, noteOn])

  const finish = useCallback(() => {
    cancelAnimationFrame(frameRef.current)
    const finalBeat = Math.min(endBeatRef.current, beatNow())
    heldRef.current.forEach((held, pitch) => {
      notesRef.current.push({
        id: held.id,
        pitch,
        velocity: held.velocity,
        startBeat: held.startBeat,
        durationBeats: Math.max(0.25, Math.round((finalBeat - held.startBeat) * 100) / 100),
      })
      onNoteOff?.(pitch)
    })
    heldRef.current.clear()
    setActivePitches([])
    const notes = [...notesRef.current].sort((a, b) => a.startBeat - b.startBeat || a.pitch - b.pitch)
    setPreviewNotes(notes)
    void contextRef.current?.close()
    contextRef.current = null
    setRecorderPhase('idle')
    setRecordingBeat(finalBeat)
    if (!notes.length) {
      setError('No notes captured. Try MIDI or the Z–M keys.')
      return
    }
    setError(null)
    onCaptured({
      id: `midi-take-${Date.now()}`,
      name: 'My MIDI take',
      bpm,
      timeSignature,
      notes,
    })
  }, [beatNow, bpm, onCaptured, onNoteOff, setRecorderPhase, timeSignature])

  const start = useCallback(async () => {
    if (phaseRef.current !== 'idle') return
    setError(null)
    setRecorderPhase('connecting')
    if (!accessRef.current && !midiRequestPendingRef.current && navigator.requestMIDIAccess) {
      midiRequestPendingRef.current = true
      void navigator.requestMIDIAccess().then((access) => {
        midiRequestPendingRef.current = false
        accessRef.current = access
        bindMidi(access)
        access.onstatechange = () => bindMidi(access)
      }).catch(() => {
        midiRequestPendingRef.current = false
        setMidiDevice(null)
      })
    }

    notesRef.current = []
    heldRef.current.clear()
    pressedKeysRef.current.clear()
    setPreviewNotes([])
    setRecordingBeat(0)
    const context = new AudioContext()
    await context.resume()
    contextRef.current = context
    const beatsPerBar = timeSignature[0] || 4
    const secondsPerBeat = 60 / bpm
    const startAt = context.currentTime + 0.12
    const firstBeat = startAt + beatsPerBar * secondsPerBeat
    const totalBeats = bars * beatsPerBar
    firstBeatRef.current = firstBeat
    endBeatRef.current = totalBeats
    for (let beat = 0; beat < beatsPerBar; beat += 1) {
      scheduleClick(context, startAt + beat * secondsPerBeat, beat === 0)
    }
    setCountInBeat(beatsPerBar)
    setRecorderPhase('countin')

    const tick = () => {
      const now = context.currentTime
      if (now < firstBeat) {
        const remaining = Math.max(1, Math.ceil((firstBeat - now) / secondsPerBeat))
        setCountInBeat(remaining)
        frameRef.current = requestAnimationFrame(tick)
        return
      }
      const beat = ((now - firstBeat) * bpm) / 60
      if (beat >= totalBeats) {
        finish()
        return
      }
      if (phaseRef.current !== 'recording') setRecorderPhase('recording')
      setRecordingBeat(beat)
      setPreviewNotes([
        ...notesRef.current,
        ...Array.from(heldRef.current.entries()).map(([pitch, held]) => ({
          id: held.id,
          pitch,
          velocity: held.velocity,
          startBeat: held.startBeat,
          durationBeats: Math.max(0.25, Math.round((beat - held.startBeat) * 100) / 100),
        })),
      ])
      frameRef.current = requestAnimationFrame(tick)
    }
    frameRef.current = requestAnimationFrame(tick)
  }, [bars, bindMidi, bpm, finish, setRecorderPhase, timeSignature])

  const stop = useCallback(() => {
    if (phaseRef.current === 'countin' || phaseRef.current === 'connecting') {
      cancelAnimationFrame(frameRef.current)
      void contextRef.current?.close()
      contextRef.current = null
      setActivePitches([])
      setRecorderPhase('idle')
      return
    }
    if (phaseRef.current === 'recording') finish()
  }, [finish, setRecorderPhase])

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (!inputEnabled || event.repeat || event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return
      const key = event.key.toLowerCase()
      const pitch = KEYBOARD_PITCHES[key]
      if (pitch === undefined || pressedKeysRef.current.has(key)) return
      pressedKeysRef.current.add(key)
      event.preventDefault()
      noteOn(pitch, 92)
    }
    const up = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const pitch = KEYBOARD_PITCHES[key]
      if (pitch === undefined || !pressedKeysRef.current.has(key)) return
      pressedKeysRef.current.delete(key)
      noteOff(pitch)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [inputEnabled, noteOff, noteOn])

  useEffect(() => {
    if (inputEnabled) return
    pressedKeysRef.current.forEach((key) => {
      const pitch = KEYBOARD_PITCHES[key]
      if (pitch !== undefined) noteOff(pitch)
    })
    pressedKeysRef.current.clear()
  }, [inputEnabled, noteOff])

  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current)
    void contextRef.current?.close()
    disconnectMidi()
  }, [disconnectMidi])

  return {
    phase,
    countInBeat,
    recordingBeat,
    previewNotes,
    midiDevice,
    error,
    activePitches,
    start,
    stop,
  }
}
