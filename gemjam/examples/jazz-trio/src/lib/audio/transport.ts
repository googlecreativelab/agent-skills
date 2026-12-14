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

import type { DrumAudio } from './drums'
import { decodeDrumMidi, strikeLeadTime, type Drum } from '../trio/drums'
import type { Part, PitchedPart } from '../trio/parts'
import type { PitchedAudio } from './pitched'

type Animation = {
  hit: (drum: Drum, time: number, velocity: number) => void
  note: (part: PitchedPart, id: string, pitch: number, velocity: number, on: boolean) => void
}

const mix: Record<Part,number> = { bass: 1.60, piano: .68, drums: .84 }
export type TrioTrack = {
  id: string
  name: string
  bpm: number
  timeSignature: [number, number]
  key: string
  beats: number
  notes: { id: string; pitch: number; velocity: number; startBeat: number; durationBeats: number; channel: number }[]
}
type PlaybackOptions = {
  track: TrioTrack
  loop?: boolean
  startBeat?: number
  include?: readonly Part[]
}

export function startTrioPlayback(
  engine: DrumAudio, pitched: PitchedAudio, enabled: Record<Part,boolean>,
  animation: Animation, onEnd: () => void, { track, loop, include, startBeat = 0 }: PlaybackOptions,
) {
  const arrangement = track.notes.map(note => {
    const drum = note.channel === 9
      ? decodeDrumMidi(Uint8Array.of(0x99,note.pitch,note.velocity))
      : undefined
    const part: Part = note.channel === 9 ? 'drums' : note.channel === 1 ? 'bass' : 'piano'
    return { ...note, part, drum: drum?.type === 'hit' ? drum.drum : undefined }
  }).filter(note => (!include || include.includes(note.part)) && note.startBeat >= startBeat)

  const { context } = engine
  const master = context.createGain()
  master.gain.value = 1.30
  master.connect(context.destination)
  const tracks = {
    piano: context.createGain(), bass: context.createGain(), drums: context.createGain(),
  }
  for (const part of Object.keys(tracks) as Part[]) {
    tracks[part].gain.value = enabled[part] ? mix[part] : 0
    tracks[part].connect(master)
  }
  const active = { ...enabled }
  const pianoKeys = new Map<string,number>()
  const visuals: { at: number; run: () => void }[] = []
  const secondsPerBeat = 60/track.bpm
  const launch = engine.time+.10
  const start = launch-startBeat*secondsPerBeat
  const length = track.beats*secondsPerBeat
  const end = start+length
  let cycle = 0
  let cursor = 0

  function stop() {
    window.clearInterval(timer)
    master.gain.setTargetAtTime(0,engine.time,.012)
    window.setTimeout(() => master.disconnect(),90)
    for (const [id,pitch] of pianoKeys) animation.note('piano',id,pitch,0,false)
    pianoKeys.clear()
  }

  function tick() {
    const now = engine.time
    const currentCycle = Math.floor((now-start)/length)
    if (loop && currentCycle > cycle) {
      cycle = currentCycle
      cursor = 0
    }
    while (arrangement.length) {
      if (cursor === arrangement.length) {
        if (!loop) break
        cursor = 0
        cycle++
      }
      const note = arrangement[cursor]
      const at = start+cycle*length+note.startBeat*secondsPerBeat
      if (at > now+.09) break
      cursor++
      if (at < now-.04) continue
      const velocity = note.velocity/127
      if (note.part === 'drums') {
        const drum = note.drum
        if (!drum) continue
        engine.trigger(drum,velocity,Math.max(now,at),tracks.drums)
        visuals.push({ at: at-strikeLeadTime(drum), run: () => {
          if (active.drums) animation.hit(drum,at,velocity)
        } })
        continue
      }
      const part = note.part
      const id = `${launch}:${cycle}:${note.id}`
      const duration = note.durationBeats*secondsPerBeat
      void pitched.play(id,part,note.pitch,velocity,{ at,duration,output:tracks[part] })
      visuals.push({ at,run: () => {
        if (!active[part]) return
        if (part === 'piano') pianoKeys.set(id,note.pitch)
        animation.note(part,id,note.pitch,velocity,true)
      } })
      if (part === 'piano') visuals.push({ at: at+duration,run: () => {
        if (pianoKeys.delete(id)) animation.note(part,id,note.pitch,0,false)
      } })
    }
    visuals.sort((a,b) => a.at-b.at)
    while (visuals[0]?.at <= now) visuals.shift()?.run()
    if (!loop && now >= end+.16) { stop(); onEnd() }
  }

  const timer = window.setInterval(tick,12)
  tick()
  return {
    stop,
    getBeat() {
      const beat = Math.max(startBeat,(engine.time-start)/secondsPerBeat)
      return loop ? beat % track.beats : Math.min(beat,track.beats)
    },
    setEnabled(part: Part,on: boolean) {
      active[part] = on
      tracks[part].gain.setTargetAtTime(on ? mix[part] : 0,engine.time,.012)
      if (part === 'piano' && !on) {
        for (const [id,pitch] of pianoKeys) animation.note('piano',id,pitch,0,false)
        pianoKeys.clear()
      }
    },
  }
}
