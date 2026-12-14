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

import type { PitchedPart } from '../trio/parts'
import { bassBanks, defaultBassBank, pianoSamples, type BassBank, type Sample } from './samples'

type Note = {
  part: PitchedPart
  source?: AudioBufferSourceNode
  gain?: GainNode
}

export class PitchedAudio {
  private readonly buffers = new Map<string, Promise<AudioBuffer>>()
  private readonly notes = new Map<string, Note>()
  private readonly banks: Record<PitchedPart, readonly Sample[]>

  constructor(private readonly context: AudioContext, bassBank: BassBank = defaultBassBank) {
    this.banks = { piano: pianoSamples, bass: bassBanks[bassBank] }
  }

  prepare(part: PitchedPart) {
    return Promise.all(this.banks[part].map(sample => this.load(sample.url)))
  }

  async play(id: string, part: PitchedPart, pitch: number, velocity: number, scheduled?: { at: number; duration: number; output: AudioNode }) {
    this.release(id)
    const note: Note = { part }
    this.notes.set(id,note)
    const sample = this.banks[part].reduce((nearest, candidate) =>
      Math.abs(candidate.root-pitch) < Math.abs(nearest.root-pitch) ? candidate : nearest)
    try {
      const buffer = await this.load(sample.url)
      if (this.notes.get(id) !== note || this.context.state === 'closed') return false
      const source = this.context.createBufferSource()
      const gain = this.context.createGain()
      const now = Math.max(this.context.currentTime,scheduled?.at ?? 0)
      source.buffer = buffer
      source.playbackRate.value = 2 ** ((pitch-sample.root)/12 + sample.tuningCents/1200)
      gain.gain.setValueAtTime(.001,now)
      const sampleGain = 10 ** (sample.gainDb / 20)
      const peak = (part === 'bass' ? .76 : .55)*sampleGain*velocity ** .75
      gain.gain.linearRampToValueAtTime(peak,now+.005)
      source.connect(gain).connect(scheduled?.output ?? this.context.destination)
      source.start(now)
      if (scheduled) {
        const end = now + scheduled.duration
        const tail = part === 'bass' ? .13 : .19
        gain.gain.setValueAtTime(peak,end)
        gain.gain.linearRampToValueAtTime(.0001,end+tail)
        source.stop(end+tail)
      }
      note.source = source
      note.gain = gain
      source.onended = () => {
        source.disconnect()
        gain.disconnect()
        if (this.notes.get(id) === note) this.notes.delete(id)
      }
      return true
    } catch (error) {
      if (this.notes.get(id) === note) this.notes.delete(id)
      throw error
    }
  }

  release(id: string) {
    const note = this.notes.get(id)
    this.notes.delete(id)
    if (!note?.gain || !note.source || this.context.state === 'closed') return
    const now = this.context.currentTime
    note.gain.gain.cancelAndHoldAtTime(now)
    const tail = note.part === 'bass' ? .13 : .19
    note.gain.gain.linearRampToValueAtTime(.0001,now + tail)
    note.source.stop(now+tail)
  }

  private load(path: string) {
    const existing = this.buffers.get(path)
    if (existing) return existing
    const promise = fetch(path).then(response => {
      if (!response.ok) throw new Error('Instrument sample unavailable')
      return response.arrayBuffer()
    }).then(bytes => this.context.decodeAudioData(bytes)).catch(error => {
      this.buffers.delete(path)
      throw error
    })
    this.buffers.set(path,promise)
    return promise
  }
}
