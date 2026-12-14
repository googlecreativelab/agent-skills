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

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

import { clipLength, type MusicalClip } from './music'
import { PIANO_BASE_URL, PIANO_SAMPLES } from './piano-samples'

type ToneNamespace = typeof import('tone')
type PianoSampler = import('tone').Sampler
type EngineStatus = 'idle' | 'loading' | 'playing'

class MusicEngine {
  private tone: ToneNamespace | null = null
  private piano: PianoSampler | null = null
  private pianoLoading: Promise<PianoSampler> | null = null
  private liveHeldPitches = new Set<number>()
  private frame = 0

  private loadPiano(): Promise<PianoSampler> {
    if (!this.tone) throw new Error('Audio engine is not loaded')
    if (this.piano?.loaded) return Promise.resolve(this.piano)
    if (this.pianoLoading) return this.pianoLoading

    this.pianoLoading = new Promise<PianoSampler>((resolve, reject) => {
      const piano = new this.tone!.Sampler({
        urls: PIANO_SAMPLES,
        baseUrl: PIANO_BASE_URL,
        release: 0.8,
        onload: () => resolve(piano),
        onerror: (error) => reject(error),
      }).toDestination()
      piano.volume.value = -6
      this.piano = piano
    }).catch((error) => {
      this.piano?.dispose()
      this.piano = null
      this.pianoLoading = null
      throw error
    })

    return this.pianoLoading
  }

  setLoop(enabled: boolean) {
    if (this.tone) this.tone.getTransport().loop = enabled
  }

  async attackNote(pitch: number, velocity = 100) {
    this.liveHeldPitches.add(pitch)
    if (!this.tone) this.tone = await import('tone')
    await this.tone.start()
    const piano = await this.loadPiano()
    if (!this.liveHeldPitches.has(pitch)) return
    const note = this.tone.Frequency(pitch, 'midi').toNote()
    piano.triggerAttack(note, this.tone.now(), velocity / 127)
  }

  releaseNote(pitch: number) {
    this.liveHeldPitches.delete(pitch)
    if (!this.tone || !this.piano) return
    this.piano.triggerRelease(this.tone.Frequency(pitch, 'midi').toNote(), this.tone.now())
  }

  async play(clip: MusicalClip, loop: boolean, onProgress: (beat: number) => void, onEnded: () => void) {
    if (!this.tone) this.tone = await import('tone')
    // Resume in the click gesture before waiting for network and sample decoding.
    await this.tone.start()
    const piano = await this.loadPiano()
    this.stop()
    const transport = this.tone.getTransport()
    const totalBeats = clipLength(clip)
    transport.cancel(0)
    transport.bpm.value = clip.bpm
    transport.loop = loop
    transport.loopStart = 0
    transport.loopEnd = `${Math.round(totalBeats * transport.PPQ)}i`
    clip.notes.forEach((note) => {
      transport.schedule((time) => {
        const pitch = this.tone?.Frequency(note.pitch, 'midi').toNote()
        if (pitch) piano.triggerAttackRelease(pitch, `${Math.max(1, Math.round(note.durationBeats * transport.PPQ))}i`, time, note.velocity / 127)
      }, `${Math.round(note.startBeat * transport.PPQ)}i`)
    })
    transport.ticks = 0
    transport.start('+0.03')
    const tick = () => {
      const beat = transport.ticks / transport.PPQ
      onProgress(Math.min(totalBeats, beat))
      if (!transport.loop && beat >= totalBeats - 0.01) {
        this.stop()
        onEnded()
        return
      }
      this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }

  stop() {
    cancelAnimationFrame(this.frame)
    if (!this.tone) return
    this.tone.getTransport().stop()
    this.tone.getTransport().cancel(0)
    this.piano?.releaseAll()
  }

  dispose() {
    this.stop()
    this.piano?.dispose()
    this.liveHeldPitches.clear()
    this.piano = null
    this.pianoLoading = null
  }
}

type EngineValue = {
  status: EngineStatus
  activeClipId: string | null
  currentBeat: number
  loopEnabled: boolean
  play: (clip: MusicalClip) => Promise<void>
  toggleLoop: () => void
  attackNote: (pitch: number, velocity?: number) => Promise<void>
  releaseNote: (pitch: number) => void
  stop: () => void
}

const Context = createContext<EngineValue | null>(null)

export function MusicEngineProvider({ children }: { children: ReactNode }) {
  const [engine] = useState(() => new MusicEngine())
  const [status, setStatus] = useState<EngineStatus>('idle')
  const [activeClipId, setActiveClipId] = useState<string | null>(null)
  const [currentBeat, setCurrentBeat] = useState(0)
  const [loopEnabled, setLoopEnabled] = useState(false)

  useEffect(() => () => engine.dispose(), [engine])

  const stop = useCallback(() => {
    engine.stop()
    setStatus('idle')
    setActiveClipId(null)
    setCurrentBeat(0)
  }, [engine])

  const play = useCallback(async (clip: MusicalClip) => {
    setStatus('loading')
    setActiveClipId(clip.id)
    setCurrentBeat(0)
    try {
      await engine.play(clip, loopEnabled, setCurrentBeat, () => {
        setStatus('idle')
        setActiveClipId(null)
        setCurrentBeat(0)
      })
      setStatus('playing')
    } catch (error) {
      stop()
      throw error
    }
  }, [engine, loopEnabled, stop])

  const toggleLoop = useCallback(() => {
    setLoopEnabled((enabled) => {
      const next = !enabled
      engine.setLoop(next)
      return next
    })
  }, [engine])

  return (
    <Context.Provider value={{
      status,
      activeClipId,
      currentBeat,
      loopEnabled,
      play,
      toggleLoop,
      attackNote: (pitch, velocity) => engine.attackNote(pitch, velocity),
      releaseNote: (pitch) => engine.releaseNote(pitch),
      stop,
    }}>
      {children}
    </Context.Provider>
  )
}

export function useMusicEngine() {
  const value = useContext(Context)
  if (!value) throw new Error('useMusicEngine must be used inside MusicEngineProvider')
  return value
}
