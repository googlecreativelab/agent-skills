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

import { useCallback, useRef, useState } from 'react'
import { clips, type ClipId } from '../lib/clips'
import type { PlayedSound, Point, Voice } from '../lib/instrument'
import type { MusicEngine } from '../lib/music-engine'

type HeldInput = {
  sound?: PlayedSound
  repeatTimer?: ReturnType<typeof setTimeout>
  released: boolean
  cancelled: boolean
}

export function usePlaygroundPlayback(engine: MusicEngine, onPlay: () => void) {
  const sounds = useRef<PlayedSound[]>([])
  const lastFullScreenPulse = useRef(-Infinity)
  const held = useRef(new Map<string, HeldInput>())
  const [played, setPlayed] = useState(false)
  const [error, setError] = useState(false)

  const press = useCallback(async (id: string, voice: Voice, point?: Point) => {
    if (held.current.has(id)) return
    const input: HeldInput = {
      released: false, cancelled: false,
    }
    held.current.set(id, input)
    try {
      await engine.resume()
      if (input.cancelled) return
      const buffer = voice.clip ? await engine.prepare(voice.clip) : undefined
      if (input.cancelled) return
      function playPass(at: number) {
        const fullScreenPulse = voice.clip === 'clap' && at - lastFullScreenPulse.current >= 0.4
        if (fullScreenPulse) lastFullScreenPulse.current = at
        const sound: PlayedSound = {
          ...voice, id, at, point, variation: Math.random(), fullScreenPulse,
          releasedAt: input.released ? at + 0.1 : undefined,
        }
        input.sound = sound
        engine.play(id, voice, at, buffer)
        sounds.current.push(sound)
        if (sounds.current.length > 48) sounds.current.shift()
        onPlay()
      }

      const at = engine.now()
      playPass(at)
      if (input.released) engine.release(id, at + 0.1)
      setPlayed(true)
      setError(false)

      if (voice.repeatWhileHeld && voice.phrase && !input.released) {
        const { bpm, notes } = voice.phrase
        const beats = Math.ceil(Math.max(...notes.map(note => note.beat + note.length)))
        const period = beats * 60 / bpm

        function scheduleRepeat(next: number) {
          const delay = Math.max(4, (next - engine.now()) * 1000)
          input.repeatTimer = setTimeout(() => {
            if (held.current.get(id) !== input) return
            const now = engine.now()
            if (now < next) {
              scheduleRepeat(next)
              return
            }
            playPass(now)
            // Skip missed repeats if the browser throttles timers.
            const elapsedCycles = Math.floor((now - next) / period)
            scheduleRepeat(next + (elapsedCycles + 1) * period)
          }, delay)
        }

        scheduleRepeat(at + period)
      }

      for (const clip of Object.keys(clips) as ClipId[]) void engine.prepare(clip).catch(() => {})
    } catch {
      if (held.current.get(id) === input) held.current.delete(id)
      setError(true)
    }
  }, [engine, onPlay])

  const release = useCallback((id: string, cancelled = false) => {
    const input = held.current.get(id)
    if (!input) return
    input.released = true
    input.cancelled = cancelled
    clearTimeout(input.repeatTimer)
    if (input.sound) {
      input.sound.releasedAt = engine.now()
      engine.release(id)
    }
    held.current.delete(id)
  }, [engine])

  const cancelAll = useCallback(() => {
    for (const id of held.current.keys()) release(id, true)
  }, [release])

  return { sounds, played, error, press, release, cancelAll }
}
