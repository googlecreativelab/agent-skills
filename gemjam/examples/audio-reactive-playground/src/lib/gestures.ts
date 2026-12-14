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

import type { PlayedSound } from './instrument'
import type { VisualPreset } from './visual-preset'
import { clips, type ClipId } from './clips'
import { phraseTiming, type Gesture } from './vibes'

type GestureTiming = { cues: readonly number[]; duration: number }

type GestureFrame = GestureTiming & {
  context: CanvasRenderingContext2D
  width: number
  height: number
  sound: PlayedSound
  age: number
  elapsed: number
  unit: number
  variation: number
  reduced: boolean
  chordLevel: number
}

const clipShapes: Record<ClipId, Gesture['shape']> = {
  bass: 'sweep', shaker: 'zigzag', clap: 'pulse', rim: 'strike', chord: 'arcs', bell: 'orbit',
}

export function gestureTiming(sound: PlayedSound): GestureTiming | undefined {
  if (sound.phrase) return phraseTiming(sound.phrase)
  if (sound.clip) return clips[sound.clip]
}

export function drawGesture(
  context: CanvasRenderingContext2D, width: number, height: number,
  sound: PlayedSound, age: number, timing: GestureTiming, preset: VisualPreset, reduced: boolean, chordLevel: number,
) {
  const { cues, duration } = timing
  const elapsed = age - cues[0]
  if (elapsed < 0 || age >= duration) return
  const unit = Math.min(width, height) * (sound.gesture?.size ?? 1)
  const color = sound.gesture?.color ?? preset.families[sound.family][0].color
  const variation = sound.gesture?.direction === 'fixed' ? 0.1 :
    sound.gesture?.direction === 'reverse' ? 0.85 : sound.variation
  const shape = sound.gesture?.shape ?? (sound.clip ? clipShapes[sound.clip] : undefined)
  if (!shape) return
  context.save()
  context.fillStyle = color
  context.strokeStyle = sound.family === 'chords' ? chordColor(color, sound) : color
  gestureRenderers[shape]({
    context, width, height, sound, age, elapsed, cues, duration, unit, variation, reduced, chordLevel,
  })
  context.restore()
}

const gestureRenderers = {
  sweep: drawSweep,
  zigzag: drawZigzag,
  pulse: drawPulse,
  strike: drawStrike,
  arcs: drawArcs,
  ripples: drawRipples,
  orbit: drawOrbit,
} satisfies Record<Gesture['shape'], (frame: GestureFrame) => void>

function drawSweep({ context, width, height, sound, age, elapsed, cues, duration, unit, variation, reduced }: GestureFrame) {
  const corner = Math.floor(variation * 4)
  const fromTop = corner < 2
  const origin = sound.point ?? { x: corner % 2 === 0 ? 0.22 : 0.78, y: fromTop ? 0.08 : 0.92 }
  const travel = 1 - (1 - Math.min(1, elapsed / (duration * 0.81))) ** 2
  const accent = Math.max(...cues.map(cue => age < cue ? 0 : Math.exp(-10 * (age - cue))))
  const radius = unit * (0.22 + (reduced ? 0 : accent * 0.025)) *
    (reduced ? 1 : 1 - 0.62 * Math.max(0, (travel - 0.6) / 0.4))
  const x = reduced ? origin.x : origin.x + (0.5 - origin.x) * travel * 0.48
  const targetY = sound.point ? 0.5 : fromTop ? 0.86 : 0.14
  const y = reduced ? origin.y : origin.y + (targetY - origin.y) * travel
  context.globalAlpha = 0.84 * Math.min(1, elapsed / 0.04) * Math.min(1, (duration - age) / 0.35)
  context.beginPath()
  context.arc(width * x, height * y, radius, 0, Math.PI * 2)
  context.fill()
}

function drawZigzag({ context, width, height, sound, age, cues, duration, unit, variation, reduced }: GestureFrame) {
  const accents = cues.filter(cue => age >= cue).length
  const front = reduced ? 8 : Math.min(8, (accents + Math.min(1, (age - cues[accents - 1]) * 18)) * 8 / cues.length)
  const eraseStart = Math.max(duration * 0.38, cues[cues.length - 1] - 0.07)
  const back = reduced ? 0 : Math.max(0, Math.min(front, (age - eraseStart) / (duration - eraseStart) * 8))
  const x = (sound.point?.x ?? (variation < 0.5 ? 0.24 : 0.76)) * width
  const y = (sound.point?.y ?? 0.5) * height
  const direction = variation % 0.5 < 0.25 ? 1 : -1
  const vertices = Array.from({ length: 9 }, (_, index) => ({
    x: x + (index % 2 ? 1 : -1) * unit * 0.067,
    y: y + direction * (index - 4) * unit * 0.071,
  }))
  context.beginPath()
  for (const index of [back, ...vertices.map((_, i) => i).filter(i => i > back && i < front), front]) {
    const start = vertices[Math.floor(index)]
    const end = vertices[Math.ceil(index)]
    const mix = index % 1
    const point = [start.x + (end.x - start.x) * mix, start.y + (end.y - start.y) * mix] as const
    if (index === back) context.moveTo(...point)
    else context.lineTo(...point)
  }
  context.globalAlpha = 0.8 * Math.min(1, (duration - age) / 0.12)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.lineWidth = unit * 0.017
  context.stroke()
}

function drawPulse({ context, width, height, sound, elapsed, unit, reduced }: GestureFrame) {
  context.globalAlpha = 0.38 * Math.max(0, 1 - elapsed / 0.24) ** 1.5
  if (reduced || !sound.fullScreenPulse) {
    context.beginPath()
    context.arc((sound.point?.x ?? 0.5) * width, (sound.point?.y ?? 0.5) * height, unit * 0.07, 0, Math.PI * 2)
    context.fill()
  } else {
    context.fillRect(0, 0, width, height)
  }
}

function drawStrike({ context, width, height, sound, age, cues, unit, variation, reduced }: GestureFrame) {
  context.translate((sound.point?.x ?? 0.5) * width, (sound.point?.y ?? 0.5) * height)
  context.lineCap = 'round'
  context.lineWidth = unit * 0.009
  for (const [index, cue] of cues.entries()) {
    const hitAge = age - cue
    if (hitAge < 0 || hitAge >= 0.19) continue
    const angle = variation * Math.PI + index * Math.PI / 3
    const length = unit * 0.65
    const dx = Math.cos(angle) * length
    const dy = Math.sin(angle) * length
    const tip = reduced ? 1 : Math.min(1, hitAge / 0.06)
    context.globalAlpha = 0.8 * (1 - hitAge / 0.19)
    context.beginPath()
    context.moveTo(-dx / 2, -dy / 2)
    context.lineTo(dx * (tip - 0.5), dy * (tip - 0.5))
    context.stroke()
  }
}

function drawArcs({ context, width, height, sound, age, cues, duration, unit, variation, reduced, chordLevel }: GestureFrame) {
  context.translate((sound.point?.x ?? 0.5) * width, (sound.point?.y ?? 0.49) * height)
  for (const [index, cue] of cues.entries()) {
    const noteAge = age - cue
    if (noteAge < 0) continue
    const opening = reduced ? 1 : 1 - Math.exp(-noteAge * 5)
    context.globalAlpha = 0.54 * Math.min(1, noteAge / 0.12) * Math.min(1, (duration - age) / 0.65)
    context.save()
    context.rotate(index * (variation < 0.5 ? -0.28 : 0.28))
    drawArc(context, unit * (0.22 + opening * 0.14), unit * 0.18, unit * 0.067,
      noteAge, reduced || sound.family !== 'chords' ? 0 : chordLevel)
    context.restore()
  }
}

function drawRipples({ context, width, height, sound, age, cues, unit, variation, reduced }: GestureFrame) {
  for (const cue of cues) {
    const progress = (age - cue) / 0.65
    if (progress < 0 || progress >= 1) continue
    context.globalAlpha = 0.7 * (1 - progress)
    context.lineWidth = unit * 0.018
    context.beginPath()
    context.arc((sound.point?.x ?? (variation < 0.5 ? 0.42 : 0.58)) * width,
      (sound.point?.y ?? 0.52) * height, unit * (0.1 + (reduced ? 0 : progress * 0.24)), 0, Math.PI * 2)
    context.stroke()
  }
}

function drawOrbit({ context, width, height, sound, age, cues, duration, unit, variation, reduced }: GestureFrame) {
  const origin = sound.point ?? { x: 0.5, y: 0.48 }
  const ringRadius = unit * 0.145
  const dotRadius = unit * 0.021
  const margin = Math.min(unit / 2, ringRadius + dotRadius)
  const centerX = Math.max(margin, Math.min(width - margin, origin.x * width))
  const centerY = Math.max(margin, Math.min(height - margin, origin.y * height))
  const fadeStart = cues[cues.length - 1] + 0.18
  const fade = 1 - Math.max(0, (age - fadeStart) / (duration - fadeStart))
  for (const [index, cue] of cues.entries()) {
    const noteAge = age - cue
    if (noteAge < 0) continue
    const direction = sound.phrase && variation >= 0.5 ? -1 : 1
    const angle = -Math.PI / 2 + direction * index * Math.PI * 2 / cues.length
    const bloom = reduced ? 1 : 0.72 + 0.28 * Math.min(1, noteAge / 0.09)
    context.globalAlpha = 0.9 * fade
    context.beginPath()
    context.arc(
      centerX + Math.cos(angle) * ringRadius,
      centerY + Math.sin(angle) * ringRadius,
      dotRadius * bloom,
      0, Math.PI * 2,
    )
    context.fill()
  }
}

export function chordColor(color: string, sound: PlayedSound) {
  const pitches = sound.phrase?.notes.map(note => note.pitch) ?? sound.notes
  const root = Math.min(...pitches)
  const minor = pitches.some(pitch => (pitch - root) % 12 === 3)
  const amount = sound.clip === 'chord' ? 0 : minor ? -16 : 11 + (root % 12)
  const rgb = [1, 3, 5].map(index => parseInt(color.slice(index, index + 2), 16))
  return `rgb(${rgb[0] + amount} ${rgb[1]} ${rgb[2] - amount / 2})`
}

export function drawArc(context: CanvasRenderingContext2D, rx: number, ry: number, stroke: number, age: number, level: number) {
  context.beginPath()
  context.lineCap = 'round'
  context.lineWidth = stroke
  for (let step = 0; step <= 48; step++) {
    const angle = Math.PI * (1.06 + 0.9 * step / 48)
    const wave = stroke * 0.48 * level * Math.sin(step / 48 * Math.PI * 6 - age * 8)
    const x = (rx + wave) * Math.cos(angle)
    const y = (ry + wave) * Math.sin(angle)
    if (step === 0) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.stroke()
}
