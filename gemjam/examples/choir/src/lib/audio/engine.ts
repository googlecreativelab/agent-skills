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

import { choirSamples, type ChoirSample } from './samples'
import type { ChoirSize } from '../choir/size'
import { singerOrder, type Ensemble, type Singer, type Voicing } from '../choir/singers'

const attack = .095
const release = .24
const voiceGain = .63
const loopStart = .25
const loopCrossfade = .08
const upperLegatoTime = .016
const lowerLegatoTime = .065
const sampleCrossfade = .028
const sopranoLegatoMaxShift = 3.75
const sopranoLegatoSwitchMargin = 2
const lowerSectionTrim = 10 ** (-2 / 20)

// Match the loop seam to the waveform just before the loop start, then blend into it.
function prepareSustainLoop(buffer: AudioBuffer, root: number) {
  const { sampleRate } = buffer
  const start = Math.round(loopStart * sampleRate)
  const fade = Math.round(loopCrossfade * sampleRate)
  const period = Math.ceil(sampleRate / (440 * 2 ** ((root - 69) / 12)))
  const reference = buffer.getChannelData(0)
  let loopEnd = buffer.length - period
  let bestCorrelation = -Infinity

  for (let end = buffer.length - period * 3; end <= buffer.length - period; end++) {
    let dot = 0
    let energy = 0
    for (let i = 0; i < fade; i += 4) {
      const tail = reference[end - fade + i]
      dot += tail * reference[start - fade + i]
      energy += tail * tail
    }
    const correlation = dot / Math.sqrt(energy || 1)
    if (correlation > bestCorrelation) {
      bestCorrelation = correlation
      loopEnd = end
    }
  }

  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let i = 0; i < fade; i++) {
      const tail = loopEnd - fade + i
      const weight = .5 - .5 * Math.cos(Math.PI * i / (fade - 1))
      samples[tail] = samples[tail] * (1 - weight) + samples[start - fade + i] * weight
    }
  }
  return { buffer, loopEnd: loopEnd / sampleRate }
}

type VocalSample = ReturnType<typeof prepareSustainLoop>
const sectionSingers = [
  { delay: 0, spread: 0, level: 1 },
  { delay: .011, spread: -.18, level: .72 },
  { delay: .018, spread: .18, level: .64 },
  { delay: .025, spread: .05, level: .58 },
]
type SampleVoice = {
  source: AudioBufferSourceNode
  root: number
  level: GainNode
  pan: StereoPannerNode
}

type Voice = {
  pitch: number
  noteId?: string
  singers: SampleVoice[]
  gain: GainNode
  started: number
  panTarget: number
  ended?: number
  releaseDuration?: number
  releaseLevel?: number
}


export class ChoirAudio {
  private context?: AudioContext
  private samples = new Map<string, Promise<VocalSample>>()
  private voices = new Map<Singer, Voice>()
  private output?: DynamicsCompressorNode
  private request = 0
  private sectionSize = 1

  private getContext() {
    if (!this.context) {
      this.context = new AudioContext()
      this.output = this.context.createDynamicsCompressor()
      this.output.connect(this.context.destination)
    }
    return this.context
  }

  async prepare() {
    const context = this.getContext()
    await Promise.all([context.resume(), ...singerOrder.map(singer => this.loadSection(context, singer))])
  }

  setChoirSize(size: ChoirSize) {
    this.sectionSize = size / 4
    const now = this.time
    for (const [singer, voice] of this.voices) {
      voice.singers.forEach(({ level }, index) => {
        level.gain.setTargetAtTime(this.singerLevel(singer, index), now, .055)
      })
    }
  }

  private singerLevel(singer: Singer, index: number) {
    if (index >= this.sectionSize) return 0
    const balance = this.sectionSize === 1 ? 1 : this.sectionSize === 2 ? .82 : .64
    const extraLowerVoice = this.sectionSize === 4 && index > 0 && (singer === 'bass' || singer === 'tenor')
    return sectionSingers[index].level * balance * (extraLowerVoice ? lowerSectionTrim : 1)
  }

  get time() { return this.context?.currentTime ?? 0 }

  async play(voicing: Voicing, ensemble: Ensemble, noteIds?: Partial<Record<Singer, string>>, fadeOut = release) {
    const request = ++this.request
    for (const [singer, voice] of this.voices) {
      const pitch = voicing[singer]
      const continuesTrack = pitch !== undefined && voice.noteId !== undefined && noteIds?.[singer] !== undefined
      if (!continuesTrack && (pitch !== voice.pitch || voice.noteId !== noteIds?.[singer])) {
        this.release(voice, fadeOut)
      }
    }
    const active = singerOrder.filter(singer => voicing[singer] !== undefined)
    if (!active.length) return
    const context = this.getContext()
    const [, ...buffers] = await Promise.all([
      context.state === 'running' ? undefined : context.resume(),
      ...active.map(singer => this.loadSection(context, singer)),
    ])
    if (request !== this.request) return
    for (const [index, singer] of active.entries()) {
      const pitch = voicing[singer]!
      const current = this.voices.get(singer)
      const noteId = noteIds?.[singer]
      const continuing = current && current.ended === undefined
      const recordings = buffers[index].map((takes, member) => {
        const closest = takes.reduce((best, take) =>
          Math.abs(take.root - pitch) < Math.abs(best.root - pitch) ? take : best,
        )
        if (singer !== 'soprano' || !continuing || current.noteId === undefined || noteId === undefined) {
          return closest
        }
        // Keep the vowel color stable through small pitch changes near a sample boundary.
        const previous = takes.find(take => take.root === current.singers[member].root)
        if (previous) {
          const shift = Math.abs(previous.root - pitch)
          if (shift <= sopranoLegatoMaxShift && shift <= Math.abs(closest.root - pitch) + sopranoLegatoSwitchMargin) {
            return previous
          }
        }
        return closest
      })
      const changingRecording = continuing && current.singers.some(({ root }, member) => root !== recordings[member].root)
      if (continuing && current.pitch !== pitch) {
        const now = context.currentTime
        const transition = singer === 'bass' || singer === 'tenor' ? lowerLegatoTime : upperLegatoTime
        for (const { source, root } of current.singers) {
          const playbackRate = source.playbackRate
          playbackRate.cancelAndHoldAtTime(now)
          const rate = 2 ** ((pitch - root) / 12)
          // Match the incoming pitch before blending two recordings of the same singer.
          if (changingRecording) playbackRate.setValueAtTime(rate, now)
          else playbackRate.exponentialRampToValueAtTime(rate, now + transition)
        }
      }
      if (changingRecording) this.release(current, sampleCrossfade)
      if (continuing && !changingRecording) {
        if (current.pitch === pitch && current.noteId !== noteId) {
          // A written repeated note gets a small pulse within the same breath.
          const now = context.currentTime
          const volume = current.gain.gain
          volume.cancelAndHoldAtTime(now)
          volume.linearRampToValueAtTime(voiceGain * .74, now + .022)
          volume.linearRampToValueAtTime(voiceGain, now + .08)
        }
        current.pitch = pitch
        current.noteId = noteId
        continue
      }
      const gain = context.createGain()
      const started = context.currentTime
      const panTarget = this.pan(ensemble[singer]?.x ?? 0)
      gain.gain.setValueAtTime(0, started)
      gain.gain.linearRampToValueAtTime(voiceGain, started + (changingRecording ? sampleCrossfade : attack))
      gain.connect(this.output!)
      const voices = sectionSingers.map(({ delay, spread }, member) => {
        const { root, sample } = recordings[member]
        const source = context.createBufferSource()
        const level = context.createGain()
        const pan = context.createStereoPanner()
        source.buffer = sample.buffer
        source.loop = true
        source.loopStart = loopStart
        source.loopEnd = sample.loopEnd
        source.playbackRate.value = 2 ** ((pitch - root) / 12)
        pan.pan.value = panTarget + spread
        level.gain.value = this.singerLevel(singer, member)
        source.connect(level).connect(pan).connect(gain)
        source.start(started + (changingRecording ? 0 : delay), changingRecording ? loopStart : 0)
        return { source, root, level, pan }
      })
      let remaining = voices.length
      for (const { source, level, pan } of voices) {
        source.onended = () => {
          source.disconnect()
          level.disconnect()
          pan.disconnect()
          if (--remaining === 0) gain.disconnect()
        }
      }
      this.voices.set(singer, { pitch, noteId, singers: voices, gain, started, panTarget })
    }
  }

  private loadSection(context: AudioContext, singer: Singer) {
    return Promise.all(choirSamples(singer).map(takes => Promise.all(takes.map(async recording => ({
      root: recording.root,
      sample: await this.load(context, recording),
    })))))
  }

  private load(context: AudioContext, { url, root }: ChoirSample) {
    const existing = this.samples.get(url)
    if (existing) return existing
    const buffer = fetch(url).then(response => {
      if (!response.ok) throw new Error('Voice sample unavailable')
      return response.arrayBuffer()
    }).then(data => context.decodeAudioData(data))
      .then(sample => prepareSustainLoop(sample, root))
      .catch(error => {
        this.samples.delete(url)
        throw error
      })
    this.samples.set(url, buffer)
    return buffer
  }

  private pan(x: number) { return Math.max(-.6, Math.min(.6, x*.2)) }

  position(singer: Singer, x: number) {
    const voice = this.voices.get(singer)
    const target = this.pan(x)
    if (!voice || !this.context || Math.abs(target - voice.panTarget) < .001) return
    voice.panTarget = target
    const now = this.context.currentTime
    voice.singers.forEach(({ pan }, index) => {
      pan.pan.setTargetAtTime(target + sectionSingers[index].spread, now, .03)
    })
  }

  private release(voice: Voice, duration: number) {
    if (voice.ended !== undefined || !this.context) return
    const now = this.context.currentTime
    voice.releaseLevel = this.level(voice)
    voice.ended = now
    voice.releaseDuration = duration
    voice.gain.gain.cancelAndHoldAtTime(now)
    voice.gain.gain.linearRampToValueAtTime(0, now + duration)
    for (const { source } of voice.singers) source.stop(now + duration)
  }

  private level(voice: Voice) {
    const now = this.context?.currentTime ?? 0
    if (voice.ended !== undefined) return (voice.releaseLevel ?? 0) * Math.max(0, 1 - (now - voice.ended) / (voice.releaseDuration ?? release))
    return Math.min(1, (now - voice.started) / attack)
  }

  pitch(singer: Singer) {
    return this.voices.get(singer)?.pitch
  }

  expression(singer: Singer) {
    const voice = this.voices.get(singer)
    return voice ? this.level(voice) : 0
  }

  dispose() {
    this.request++
    if (this.context) void this.context.close()
    this.voices.clear()
  }
}
