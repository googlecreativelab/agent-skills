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

import { useEffect, useMemo, useRef, useState } from 'react'

import { pitchLabel } from '@/lib/lesson'

const MIN_PITCH = 48
const MAX_PITCH = 84
const WHITE_CLASSES = new Set([0, 2, 4, 5, 7, 9, 11])

const KEYBOARD_PITCHES: Record<string, number> = {
  z: 48, s: 49, x: 50, d: 51, c: 52, v: 53, g: 54, b: 55, h: 56, n: 57, j: 58, m: 59,
  q: 60, '2': 61, w: 62, '3': 63, e: 64, r: 65, '5': 66, t: 67, '6': 68, y: 69, '7': 70, u: 71,
}

const PITCH_SHORTCUTS = Object.fromEntries(
  Object.entries(KEYBOARD_PITCHES).map(([key, pitch]) => [pitch, key.toUpperCase()]),
) as Record<number, string>

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  return target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable
}

function parseMidi(data: Uint8Array | null) {
  if (!data || data.length < 3) return null
  const [status, pitch, velocity] = data
  const command = status & 0xf0
  if (command === 0x90 && velocity > 0) return { type: 'on' as const, pitch, velocity }
  if (command === 0x80 || (command === 0x90 && velocity === 0)) return { type: 'off' as const, pitch, velocity: 0 }
  return null
}

export function HarmonyKeyboard({
  leftTargets,
  rightTargets,
  activeUserPitches,
  attemptedPitches,
  missingPitches,
  extraPitches,
  playbackPitches,
  onNoteOn,
  onNoteOff,
}: {
  leftTargets: number[]
  rightTargets: number[]
  activeUserPitches: Set<number>
  attemptedPitches: Set<number>
  missingPitches: number[]
  extraPitches: number[]
  playbackPitches: Set<number>
  onNoteOn: (pitch: number, velocity?: number) => void
  onNoteOff: (pitch: number) => void
}) {
  const pressedKeys = useRef(new Set<string>())
  const pointerDown = useRef(false)
  const pointerPitch = useRef<number | null>(null)
  const accessRef = useRef<MIDIAccess | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const [midiStatus, setMidiStatus] = useState<'idle' | 'connecting' | 'connected' | 'unavailable'>('idle')
  const [midiName, setMidiName] = useState('')
  const [hiddenTargets, setHiddenTargets] = useState({ left: false, right: false })
  const leftSet = useMemo(() => new Set(leftTargets), [leftTargets])
  const rightSet = useMemo(() => new Set(rightTargets), [rightTargets])
  const missingSet = useMemo(() => new Set(missingPitches), [missingPitches])
  const extraSet = useMemo(() => new Set(extraPitches), [extraPitches])

  const keys = useMemo(() => {
    const white: Array<{ pitch: number; index: number }> = []
    const black: Array<{ pitch: number; leftWhiteIndex: number }> = []
    let whiteIndex = 0
    for (let pitch = MIN_PITCH; pitch <= MAX_PITCH; pitch += 1) {
      if (WHITE_CLASSES.has(pitch % 12)) {
        white.push({ pitch, index: whiteIndex })
        whiteIndex += 1
      } else {
        black.push({ pitch, leftWhiteIndex: whiteIndex - 1 })
      }
    }
    return { white, black }
  }, [])

  useEffect(() => {
    const pressed = pressedKeys.current
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return
      const key = event.key.toLowerCase()
      const pitch = KEYBOARD_PITCHES[key]
      if (pitch === undefined || pressed.has(key)) return
      pressed.add(key)
      event.preventDefault()
      onNoteOn(pitch, 94)
    }
    const up = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase()
      const pitch = KEYBOARD_PITCHES[key]
      if (pitch === undefined || !pressed.has(key)) return
      pressed.delete(key)
      onNoteOff(pitch)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      pressed.forEach((key) => {
        const pitch = KEYBOARD_PITCHES[key]
        if (pitch !== undefined) onNoteOff(pitch)
      })
      pressed.clear()
    }
  }, [onNoteOff, onNoteOn])

  useEffect(() => () => {
    accessRef.current?.inputs.forEach((input) => { input.onmidimessage = null })
  }, [])

  useEffect(() => {
    const viewport = scrollRef.current
    if (!viewport) return
    const update = () => {
      const viewportRect = viewport.getBoundingClientRect()
      const targets = [...viewport.querySelectorAll<HTMLElement>('[data-target="true"]')]
      setHiddenTargets({
        left: targets.some((target) => target.getBoundingClientRect().left < viewportRect.left - 2),
        right: targets.some((target) => target.getBoundingClientRect().right > viewportRect.right + 2),
      })
    }
    const observer = new ResizeObserver(update)
    observer.observe(viewport)
    viewport.addEventListener('scroll', update, { passive: true })
    const frame = requestAnimationFrame(update)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      viewport.removeEventListener('scroll', update)
    }
  }, [leftTargets, rightTargets])

  const connectMidi = async () => {
    if (!navigator.requestMIDIAccess) {
      setMidiStatus('unavailable')
      return
    }
    setMidiStatus('connecting')
    try {
      const access = await navigator.requestMIDIAccess()
      accessRef.current = access
      const bind = () => {
        const inputs = [...access.inputs.values()]
        inputs.forEach((input) => {
          input.onmidimessage = (event) => {
            const message = parseMidi(event.data)
            if (message?.type === 'on') onNoteOn(message.pitch, message.velocity)
            if (message?.type === 'off') onNoteOff(message.pitch)
          }
        })
        setMidiName(inputs[0]?.name ?? '')
        setMidiStatus('connected')
      }
      bind()
      access.onstatechange = bind
    } catch {
      setMidiStatus('unavailable')
    }
  }

  const beginPointer = (pitch: number) => {
    pointerDown.current = true
    if (pointerPitch.current !== null && pointerPitch.current !== pitch) onNoteOff(pointerPitch.current)
    pointerPitch.current = pitch
    onNoteOn(pitch, 96)
  }

  const enterPointer = (pitch: number) => {
    if (!pointerDown.current || pointerPitch.current === pitch) return
    if (pointerPitch.current !== null) onNoteOff(pointerPitch.current)
    pointerPitch.current = pitch
    onNoteOn(pitch, 96)
  }

  const endPointer = () => {
    pointerDown.current = false
    if (pointerPitch.current !== null) onNoteOff(pointerPitch.current)
    pointerPitch.current = null
  }

  const stateFor = (pitch: number) => ({
    'data-target': leftSet.has(pitch) || rightSet.has(pitch),
    'data-left-target': leftSet.has(pitch),
    'data-right-target': rightSet.has(pitch),
    'data-user-active': activeUserPitches.has(pitch),
    'data-attempted': attemptedPitches.has(pitch),
    'data-missing': missingSet.has(pitch),
    'data-extra': extraSet.has(pitch),
    'data-playback': playbackPitches.has(pitch),
  })

  const revealTarget = (direction: 'left' | 'right') => {
    const viewport = scrollRef.current
    if (!viewport) return
    const viewportRect = viewport.getBoundingClientRect()
    const targets = [...viewport.querySelectorAll<HTMLElement>('[data-target="true"]')]
    const hidden = targets.filter((target) => direction === 'left'
      ? target.getBoundingClientRect().left < viewportRect.left - 2
      : target.getBoundingClientRect().right > viewportRect.right + 2)
    const target = direction === 'left' ? hidden.at(-1) : hidden[0]
    target?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
  }

  return (
    <section className="harmony-keyboard-wrap" aria-label="Playable piano keyboard">
      <div className="keyboard-toolbar">
        <div className="keyboard-legend" aria-label="Keyboard legend">
          <span data-kind="left">Left hand</span>
          <span data-kind="right">Right hand</span>
          <span data-kind="you">You</span>
          {missingPitches.length ? <span data-kind="missing">Missing</span> : null}
          {extraPitches.length ? <span data-kind="extra">Extra</span> : null}
        </div>
        <button className="midi-connect" onClick={() => { void connectMidi() }} type="button">
          {midiStatus === 'connecting' ? 'Connecting…' : midiStatus === 'connected' ? midiName || 'MIDI connected' : midiStatus === 'unavailable' ? 'MIDI unavailable' : 'Connect MIDI'}
        </button>
      </div>
      <div className="keyboard-viewport">
        <div className="keyboard-scroll" ref={scrollRef}>
          <div className="harmony-keyboard" onPointerLeave={endPointer} onPointerUp={endPointer}>
        {keys.white.map(({ pitch }) => (
          <button
            {...stateFor(pitch)}
            aria-label={`Play ${pitchLabel(pitch)}`}
            className="piano-key white-key"
            key={pitch}
            onPointerDown={(event) => { event.preventDefault(); beginPointer(pitch) }}
            onPointerEnter={() => enterPointer(pitch)}
            type="button"
          >
            {PITCH_SHORTCUTS[pitch] ? <kbd>{PITCH_SHORTCUTS[pitch]}</kbd> : null}
          </button>
        ))}
        {keys.black.map(({ pitch, leftWhiteIndex }) => (
          <button
            {...stateFor(pitch)}
            aria-label={`Play ${pitchLabel(pitch)}`}
            className="piano-key black-key"
            key={pitch}
            onPointerDown={(event) => { event.preventDefault(); beginPointer(pitch) }}
            onPointerEnter={() => enterPointer(pitch)}
            style={{ left: `${((leftWhiteIndex + 1) / keys.white.length) * 100}%` }}
            type="button"
          >
            {PITCH_SHORTCUTS[pitch] ? <kbd>{PITCH_SHORTCUTS[pitch]}</kbd> : null}
          </button>
        ))}
          </div>
        </div>
        {hiddenTargets.left ? <button aria-label="Show earlier target notes" className="keyboard-edge keyboard-edge-left" onClick={() => revealTarget('left')} type="button">←</button> : null}
        {hiddenTargets.right ? <button aria-label="Show later target notes" className="keyboard-edge keyboard-edge-right" onClick={() => revealTarget('right')} type="button">→</button> : null}
      </div>
      <p className="keyboard-range-note">Computer keys cover C3–B4. Scroll or use the arrows for wider on-screen notes.</p>
    </section>
  )
}
