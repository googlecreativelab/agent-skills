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

import { families, type Family } from './instrument'

const shapes = ['circle', 'ring', 'arc', 'capsule', 'dots'] as const
export const layerRanges = {
  size: [0.01, 0.8],
  aspect: [0.15, 3],
  opacity: [0.05, 1],
  angle: [-180, 180],
  offsetX: [-0.5, 0.5],
  offsetY: [-0.5, 0.5],
  driftX: [-0.5, 0.5],
  driftY: [-0.5, 0.5],
  growth: [-0.5, 2],
  attack: [0.02, 0.6],
  release: [0.1, 3],
  pitchToHeight: [-0.5, 0.5],
  velocityToSize: [0, 1],
} as const

type Parameter = keyof typeof layerRanges
export type Layer = Record<Parameter, number> & {
  shape: typeof shapes[number]
  color: string
  sustain: boolean
}
export type VisualPreset = {
  version: 1
  name: string
  background: string
  families: Record<Family, Layer[]>
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value)
const isColor = (value: unknown) => typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value)
const parameters = Object.keys(layerRanges) as Parameter[]

export function isVisualPreset(value: unknown): value is VisualPreset {
  if (!isRecord(value) || Object.keys(value).length !== 4 || value.version !== 1 ||
    typeof value.name !== 'string' || !value.name.trim() || value.name.length > 60 ||
    !isColor(value.background) || !isRecord(value.families)) return false
  const groups = value.families
  return Object.keys(groups).length === families.length && families.every(family => {
    const layers = groups[family]
    return Array.isArray(layers) && layers.length >= 1 && layers.length <= 3 &&
      layers.every(layer => isRecord(layer) && Object.keys(layer).length === parameters.length + 3 &&
        shapes.some(shape => shape === layer.shape) && isColor(layer.color) &&
        typeof layer.sustain === 'boolean' && parameters.every(key => {
          const number = layer[key]
          const [min, max] = layerRanges[key]
          return typeof number === 'number' && Number.isFinite(number) && number >= min && number <= max
        }))
  })
}

function layer(shape: Layer['shape'], color: string, options: Partial<Layer>): Layer {
  return {
    shape, color, sustain: false, size: 0.24, aspect: 1, opacity: 0.8, angle: 0,
    offsetX: 0, offsetY: 0, driftX: 0, driftY: 0, growth: 0.25,
    attack: 0.07, release: 0.7, pitchToHeight: 0.18, velocityToSize: 0.24,
    ...options,
  }
}

export const softGeometry: VisualPreset = {
  version: 1,
  name: 'Soft Geometry',
  background: '#faf7f2',
  families: {
    percussion: [
      layer('ring', '#ea6256', { size: 0.18, growth: 1.5, attack: 0.025, release: 0.48, offsetX: 0.12, offsetY: 0.08 }),
      layer('capsule', '#ff8071', { size: 0.32, aspect: 0.34, angle: -22, growth: 0.3, attack: 0.03, release: 0.53, offsetX: 0.13, offsetY: 0.12 }),
    ],
    bass: [
      layer('circle', '#4285f4', { size: 0.58, release: 1.65, growth: 0.45, attack: 0.12, offsetX: -0.06, offsetY: 0.08, driftY: -0.06 }),
    ],
    chords: [
      layer('arc', '#a579f7', { size: 0.66, aspect: 0.55, angle: 13, sustain: true, attack: 0.16, release: 1.2, offsetY: -0.13, opacity: 0.62 }),
    ],
    melody: [
      layer('dots', '#59bc63', { size: 0.06, driftX: 0.22, driftY: -0.12, release: 1.22, offsetX: 0.06, offsetY: -0.12 }),
    ],
  },
}

if (!isVisualPreset(softGeometry)) throw new Error('Invalid Soft Geometry preset')
