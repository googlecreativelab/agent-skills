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

import { strikeLeadTime, type Drum } from '../trio/drums'

import { drumSampleBanks as bank, drumSampleUrl, type DrumSampleLayer } from './samples'

type OpenHat = { source: AudioBufferSourceNode; gain: GainNode; start: number }

export class DrumAudio {
  readonly context = new AudioContext()
  private readonly master = this.context.createGain()
  private readonly buffers = new Map<string, AudioBuffer>()
  private readonly pending = new Map<string, Promise<void>>()
  private readonly nextTake = new Map<DrumSampleLayer, number>()
  private readonly openHats = new Map<AudioNode, Set<OpenHat>>()

  constructor() {
    this.master.gain.value = .72
    this.master.connect(this.context.destination)
  }

  get time() { return this.context.currentTime }

  async ready() {
    if (this.context.state !== 'running') await this.context.resume()
  }

  prepare(drums: Drum[] = Object.keys(bank) as Drum[]) {
    return Promise.all(drums.flatMap(drum => bank[drum].flatMap(layer =>
      layer.takes.map(take => this.load(`${drum}-${take}`)),
    )))
  }

  trigger(drum: Drum, velocity: number, time = this.time + strikeLeadTime(drum), output: AudioNode = this.master) {
    const layer = bank[drum].find(candidate => velocity * 127 <= candidate.through)
    if (!layer) return time
    const index = this.nextTake.get(layer) ?? 0
    const buffer = this.buffers.get(`${drum}-${layer.takes[index]}`)
    if (!buffer) return time
    this.nextTake.set(layer, (index + 1) % layer.takes.length)
    if (drum === 'closedHat' || drum === 'pedal') this.choke(time, output)

    const source = this.context.createBufferSource()
    const gain = this.context.createGain()
    const level = layer.trim * (.42 + velocity * .58)
    source.buffer = buffer
    gain.gain.setValueAtTime(level, time)
    source.connect(gain).connect(output)

    const hat = { source, gain, start: time }
    if (drum === 'openHat') {
      const tails = this.openHats.get(output) ?? new Set<OpenHat>()
      tails.add(hat)
      this.openHats.set(output, tails)
    }
    source.onended = () => {
      source.disconnect()
      gain.disconnect()
      const tails = this.openHats.get(output)
      tails?.delete(hat)
      if (!tails?.size) this.openHats.delete(output)
    }
    source.start(time)
    return time
  }

  choke(time = this.time, output: AudioNode = this.master) {
    const hats = this.openHats.get(output)
    if (!hats) return
    for (const { source, gain, start } of hats) {
      if (start > time) continue
      gain.gain.cancelAndHoldAtTime(time)
      gain.gain.linearRampToValueAtTime(0, time + .028)
      source.stop(time + .028)
    }
  }

  mute(muted: boolean) {
    this.master.gain.setTargetAtTime(muted ? 0 : .72, this.time, .02)
  }

  dispose() { void this.context.close() }

  private load(name: string) {
    if (this.buffers.has(name)) return Promise.resolve()
    const existing = this.pending.get(name)
    if (existing) return existing
    const request = fetch(drumSampleUrl(name)).then(response => {
      if (!response.ok) throw new Error('Drum sample unavailable')
      return response.arrayBuffer()
    }).then(bytes => this.context.decodeAudioData(bytes)).then(buffer => {
      this.buffers.set(name, buffer)
    }).finally(() => this.pending.delete(name))
    this.pending.set(name, request)
    return request
  }
}
