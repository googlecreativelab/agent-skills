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
import { type Layer, type VisualPreset } from './visual-preset'
import { chordColor, drawArc, drawGesture, gestureTiming } from './gestures'

export function drawStage(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  now: number,
  sounds: PlayedSound[],
  preset: VisualPreset,
  reduced: boolean,
  chordLevel: number,
) {
  context.clearRect(0, 0, width, height)
  const unit = Math.min(width, height)
  let activeCount = 0
  for (const sound of sounds) {
    const age = now - sound.at
    const timing = gestureTiming(sound)
    if (timing) {
      if (age < timing.duration) {
        sounds[activeCount++] = sound
        drawGesture(context, width, height, sound, age, timing, preset, reduced, chordLevel)
      }
      continue
    }
    let visible = false
    for (const layer of preset.families[sound.family]) {
      const fadeAt = layer.sustain ? sound.releasedAt : sound.at + layer.attack
      const fade = fadeAt === undefined ? 0 : Math.max(0, (now - fadeAt) / layer.release)
      if (fade >= 1) continue
      visible = true
      if (age < 0) continue
      const intensity = Math.min(1, age / layer.attack) * (1 - fade) ** 1.5
      const progress = reduced ? 0 : 1 - Math.exp(-3 * age)
      const pitch = (sound.notes[0] - 60) / 48
      const size = unit * layer.size * (1 + progress * layer.growth) *
        (1 + (sound.velocity - 0.7) * layer.velocityToSize)
      context.save()
      context.translate(
        (sound.point?.x ?? 0.5) * width + unit * (layer.offsetX + progress * layer.driftX),
        (sound.point?.y ?? 0.48) * height + unit * (layer.offsetY + progress * layer.driftY - pitch * layer.pitchToHeight),
      )
      context.rotate(layer.angle * Math.PI / 180)
      context.globalAlpha = layer.opacity * intensity
      const color = sound.family === 'chords' ? chordColor(layer.color, sound) : layer.color
      drawLayer(context, layer, size, age, !reduced && sound.family === 'chords' ? chordLevel : 0, color)
      context.restore()
    }
    if (visible) sounds[activeCount++] = sound
  }
  sounds.length = activeCount
}

function drawLayer(context: CanvasRenderingContext2D, layer: Layer, size: number, age: number, level: number, color: string) {
  const radius = size / 2
  const height = size * layer.aspect
  context.beginPath()
  context.fillStyle = layer.color
  context.strokeStyle = color
  context.lineCap = 'round'
  if (layer.shape === 'arc') {
    drawArc(context, radius, height / 2, size * 0.17, age, level)
  } else if (layer.shape === 'ring') {
    context.lineWidth = Math.max(1, size * 0.035)
    context.ellipse(0, 0, radius, height / 2, 0, 0, Math.PI * 2)
    context.stroke()
  } else if (layer.shape === 'capsule') {
    context.roundRect(-radius, -height / 2, size, height, Math.min(size, height) / 2)
    context.fill()
  } else if (layer.shape === 'dots') {
    for (let i = 0; i < 3; i++) {
      context.beginPath()
      context.arc(-size * i * 0.65, size * i * 0.27, radius * (0.49 - i * 0.12), 0, Math.PI * 2)
      context.fill()
    }
  } else {
    const gradient = context.createRadialGradient(-radius * 0.16, -radius * 0.18, 0, 0, 0, radius)
    gradient.addColorStop(0, layer.color)
    gradient.addColorStop(1, layer.color + '96')
    context.fillStyle = gradient
    context.ellipse(0, 0, radius, height / 2, 0, 0, Math.PI * 2)
    context.fill()
  }
}
