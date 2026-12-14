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

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import { clipLength } from './lesson'
import { PIANO_BASE_URL, PIANO_SAMPLES } from './piano-samples'
import type { MusicalClip } from './types'

type ToneNamespace = typeof import('tone')
type PianoSampler = import('tone').Sampler
type ClickSynth = import('tone').Synth

class PianoEngine {
  private tone: ToneNamespace | null = null
  private piano: PianoSampler | null = null
  private loading: Promise<PianoSampler> | null = null
  private click: ClickSynth | null = null
  private livePitches = new Set<number>()
  private frame = 0

  private loadPiano() {
    if (!this.tone) throw new Error('Audio engine is not loaded')
    if (this.piano?.loaded) return Promise.resolve(this.piano)
    if (this.loading) return this.loading
    this.loading = new Promise<PianoSampler>((resolve, reject) => {
      const piano = new this.tone!.Sampler({
        urls: PIANO_SAMPLES,
        baseUrl: PIANO_BASE_URL,
        release: 0.8,
        onload: () => resolve(piano),
        onerror: reject,
      }).toDestination()
      piano.volume.value = -6
      this.piano = piano
    })
    return this.loading
  }

  async attack(pitch: number, velocity = 96) {
    this.livePitches.add(pitch)
    if (!this.tone) this.tone = await import('tone')
    await this.tone.start()
    const piano = await this.loadPiano()
    if (!this.livePitches.has(pitch)) return
    piano.triggerAttack(this.tone.Frequency(pitch, 'midi').toNote(), this.tone.now(), velocity / 127)
  }

  release(pitch: number) {
    this.livePitches.delete(pitch)
    if (this.tone && this.piano) this.piano.triggerRelease(this.tone.Frequency(pitch, 'midi').toNote(), this.tone.now())
  }

  async play(clip: MusicalClip, onProgress: (beat: number) => void, onEnded: () => void) {
    if (!this.tone) this.tone = await import('tone')
    await this.tone.start()
    const piano = await this.loadPiano()
    this.stop()
    const transport = this.tone.getTransport()
    const totalBeats = clipLength(clip)
    transport.cancel(0)
    transport.bpm.value = clip.bpm
    transport.loop = false
    clip.notes.forEach((note) => {
      transport.schedule((time) => {
        const name = this.tone?.Frequency(note.pitch, 'midi').toNote()
        if (name) piano.triggerAttackRelease(name, `${Math.max(1, Math.round(note.durationBeats * transport.PPQ))}i`, time, note.velocity / 127)
      }, `${Math.round(note.startBeat * transport.PPQ)}i`)
    })
    transport.ticks = 0
    transport.start('+0.03')
    const tick = () => {
      const beat = transport.ticks / transport.PPQ
      onProgress(Math.min(totalBeats, beat))
      if (beat >= totalBeats - 0.01) {
        this.stop()
        onEnded()
        return
      }
      this.frame = requestAnimationFrame(tick)
    }
    this.frame = requestAnimationFrame(tick)
  }

  async startMetronome(bpm: number, onProgress: (beat: number) => void, onCountInComplete?: () => void) {
    if (!this.tone) this.tone = await import('tone')
    await this.tone.start()
    this.stop()
    if (!this.click) {
      this.click = new this.tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.001, decay: 0.035, sustain: 0, release: 0.025 },
      }).toDestination()
      this.click.volume.value = -10
    }
    const transport = this.tone.getTransport()
    let beatIndex = 0
    transport.cancel(0)
    transport.bpm.value = bpm
    transport.loop = false
    transport.scheduleRepeat((time) => {
      this.click?.triggerAttackRelease(beatIndex % 4 === 0 ? 'C6' : 'C5', '32n', time, beatIndex % 4 === 0 ? 0.8 : 0.5)
      beatIndex += 1
    }, '4n', 0)
    if (onCountInComplete) {
      transport.scheduleOnce((time) => {
        this.tone?.getDraw().schedule(onCountInComplete, time)
      }, `${4 * transport.PPQ}i`)
    }
    transport.ticks = 0
    transport.start('+0.03')
    const tick = () => {
      onProgress(transport.ticks / transport.PPQ)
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
    this.click?.dispose()
    this.livePitches.clear()
  }
}

type EngineValue = {
  activeClipId: string | null
  currentBeat: number
  playbackPitches: Set<number>
  status: 'idle' | 'loading' | 'playing'
  metronomeBeat: number
  metronomeRunning: boolean
  play: (clip: MusicalClip) => Promise<void>
  startMetronome: (bpm: number, onCountInComplete?: () => void) => Promise<void>
  stop: () => void
  attack: (pitch: number, velocity?: number) => Promise<void>
  release: (pitch: number) => void
}

const Context = createContext<EngineValue | null>(null)

export function MusicEngineProvider({ children }: { children: ReactNode }) {
  const [engine] = useState(() => new PianoEngine())
  const [status, setStatus] = useState<EngineValue['status']>('idle')
  const [activeClip, setActiveClip] = useState<MusicalClip | null>(null)
  const [currentBeat, setCurrentBeat] = useState(0)
  const [metronomeBeat, setMetronomeBeat] = useState(0)
  const [metronomeRunning, setMetronomeRunning] = useState(false)

  const stop = useCallback(() => {
    engine.stop()
    setStatus('idle')
    setActiveClip(null)
    setCurrentBeat(0)
    setMetronomeBeat(0)
    setMetronomeRunning(false)
  }, [engine])

  const play = useCallback(async (clip: MusicalClip) => {
    setStatus('loading')
    setActiveClip(clip)
    setCurrentBeat(0)
    setMetronomeRunning(false)
    try {
      await engine.play(clip, setCurrentBeat, () => {
        setStatus('idle')
        setActiveClip(null)
        setCurrentBeat(0)
      })
      setStatus('playing')
    } catch (error) {
      stop()
      throw error
    }
  }, [engine, stop])

  const startMetronome = useCallback(async (bpm: number, onCountInComplete?: () => void) => {
    setStatus('idle')
    setActiveClip(null)
    setCurrentBeat(0)
    setMetronomeBeat(0)
    try {
      await engine.startMetronome(bpm, setMetronomeBeat, onCountInComplete)
      setMetronomeRunning(true)
    } catch (error) {
      stop()
      throw error
    }
  }, [engine, stop])

  useEffect(() => () => engine.dispose(), [engine])

  const playbackPitches = useMemo(() => new Set(activeClip?.notes
    .filter((note) => currentBeat >= note.startBeat && currentBeat < note.startBeat + note.durationBeats)
    .map((note) => note.pitch) ?? []), [activeClip, currentBeat])

  return (
    <Context.Provider value={{
      activeClipId: activeClip?.id ?? null,
      currentBeat,
      metronomeBeat,
      metronomeRunning,
      playbackPitches,
      status,
      play,
      startMetronome,
      stop,
      attack: (pitch, velocity) => engine.attack(pitch, velocity),
      release: (pitch) => engine.release(pitch),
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
