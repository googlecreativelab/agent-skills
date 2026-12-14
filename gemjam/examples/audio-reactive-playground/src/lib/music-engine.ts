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

import { useEffect, useMemo } from 'react'
import type { Voice } from './instrument'
import { clips, type ClipId } from './clips'
import { patches } from './vibes'

export class MusicEngine {
  private context?: AudioContext
  private output?: DynamicsCompressorNode
  private chordAnalyser?: AnalyserNode
  private chordWaveform = new Float32Array(1024)
  private muted = false
  private voices = new Map<string, (time: number) => void>()
  private buffers = new Map<ClipId, Promise<AudioBuffer>>()

  prepare(clip: ClipId) {
    const context = this.context
    if (!context) throw new Error('Audio context is unavailable')
    const existing = this.buffers.get(clip)
    if (existing) return existing
    const buffer = fetch(`/clips/${clips[clip].file}.mp3`)
      .then(response => {
        if (!response.ok) throw new Error('Could not load the sound clip')
        return response.arrayBuffer()
      })
      .then(bytes => context.decodeAudioData(bytes))
      .catch(error => {
        if (this.buffers.get(clip) === buffer) this.buffers.delete(clip)
        throw error
      })
    this.buffers.set(clip, buffer)
    return buffer
  }

  async resume() {
    if (!this.context) {
      this.context = new AudioContext({ latencyHint: 'interactive' })
      this.output = this.context.createDynamicsCompressor()
      this.chordAnalyser = this.context.createAnalyser()
      this.chordAnalyser.fftSize = this.chordWaveform.length
      this.chordAnalyser.connect(this.output)
      if (!this.muted) this.output.connect(this.context.destination)
    }
    if (this.context.state !== 'running') await this.context.resume()
  }

  now = () => this.context?.currentTime ?? 0

  chordLevel() {
    if (!this.chordAnalyser) return 0
    this.chordAnalyser.getFloatTimeDomainData(this.chordWaveform)
    let energy = 0
    for (const sample of this.chordWaveform) energy += sample * sample
    return Math.min(1, Math.sqrt(energy / this.chordWaveform.length) * 14)
  }

  setMuted(muted: boolean) {
    if (this.muted === muted) return
    this.muted = muted
    if (!this.context || !this.output) return
    if (muted) this.output.disconnect()
    else this.output.connect(this.context.destination)
  }

  play(id: string, voice: Voice, at: number, buffer?: AudioBuffer) {
    const context = this.context
    const output = this.output
    if (!context || !output) return
    const destination = voice.family === 'chords' ? this.chordAnalyser ?? output : output
    if (voice.phrase) {
      const { bpm, patch, notes } = voice.phrase
      const settings = patches[patch]
      for (const note of notes) {
        const start = at + note.beat * 60 / bpm
        const end = start + note.length * 60 / bpm
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        oscillator.type = settings.wave
        const frequency = 440 * 2 ** ((note.pitch - 69) / 12)
        oscillator.frequency.setValueAtTime(frequency, start)
        if (settings.drop) oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.45, end)
        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(settings.level * note.velocity, Math.min(end, start + settings.attack))
        gain.gain.exponentialRampToValueAtTime(0.0001, end + settings.release)
        oscillator.connect(gain).connect(destination)
        oscillator.onended = () => gain.disconnect()
        oscillator.start(start)
        oscillator.stop(end + settings.release)
      }
      return
    }
    if (buffer) {
      const source = context.createBufferSource()
      source.buffer = buffer
      source.connect(destination)
      source.onended = () => source.disconnect()
      source.start(at)
      return
    }
    const sustained = voice.family === 'chords'
    const drum = voice.family === 'percussion'
    const bass = voice.family === 'bass'
    const release = sustained ? 0.42 : bass ? 0.65 : drum ? 0.22 : 0.45
    const level = (sustained ? 0.07 : bass ? 0.16 : drum ? 0.23 : 0.12) * voice.velocity
    const gain = context.createGain()
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.exponentialRampToValueAtTime(level, at + (sustained ? 0.07 : 0.012))
    gain.connect(destination)
    const oscillators = voice.notes.map(note => {
      const oscillator = context.createOscillator()
      oscillator.type = sustained || voice.family === 'melody' ? 'triangle' : 'sine'
      const frequency = 440 * 2 ** ((note - 69) / 12)
      oscillator.frequency.setValueAtTime(drum ? frequency * 2.6 : frequency, at)
      if (drum) oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.48, at + 0.14)
      oscillator.connect(gain)
      oscillator.start(at)
      return oscillator
    })
    const stop = (time: number) => {
      gain.gain.cancelAndHoldAtTime(time)
      gain.gain.exponentialRampToValueAtTime(0.0001, time + release)
      oscillators.forEach(oscillator => oscillator.stop(time + release + 0.01))
    }
    if (sustained) this.voices.set(id, stop)
    else stop(at + 0.025)
    oscillators[0].onended = () => gain.disconnect()
  }

  release(id: string, at = this.now()) {
    this.voices.get(id)?.(at)
    this.voices.delete(id)
  }

  dispose() {
    this.voices.clear()
    this.buffers.clear()
    if (this.context) void this.context.close()
    this.context = undefined
    this.output = undefined
    this.chordAnalyser = undefined
  }
}

export function useMusicEngine() {
  const engine = useMemo(() => new MusicEngine(), [])
  useEffect(() => () => engine.dispose(), [engine])
  return engine
}
