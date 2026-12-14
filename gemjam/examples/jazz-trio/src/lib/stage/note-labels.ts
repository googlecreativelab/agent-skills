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

import * as THREE from 'three'
import type { Drum } from '../trio/drums'
import type { PitchedPart } from '../trio/parts'

const labelHeight = 24
const noteSpacing = 46
const lifetime = 1.05
const fadeDuration = .3

type Label = { sprite: THREE.Sprite; offset: number; targetOffset: number; startedAt: number; aspect: number }
type LabelAnchor = PitchedPart | Exclude<Drum, 'openHat'>
type Anchor = { position: THREE.Vector3; corners: THREE.Vector3[] }

export function createStageNoteLabels(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const anchors = new Map<LabelAnchor, Anchor>()
  const labels = new Map<LabelAnchor, Label[]>()
  const textures = new Map<string, { map: THREE.CanvasTexture; aspect: number }>()
  const screenCenter = new THREE.Vector3()
  const screenCorner = new THREE.Vector3()
  const screenLabel = new THREE.Vector3()
  const pixelAbove = new THREE.Vector3()
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let enabled = true

  function getTexture(text: string) {
    const cached = textures.get(text)
    if (cached) return cached

    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) return
    const font = '600 34px system-ui'
    context.font = font
    canvas.width = Math.max(94, Math.ceil(context.measureText(text).width) + 32)
    canvas.height = 64
    context.font = font
    context.fillStyle = '#241911'
    context.strokeStyle = '#c89660'
    context.lineWidth = 2
    context.beginPath()
    context.roundRect(2, 2, canvas.width-4, canvas.height-4, 22)
    context.fill()
    context.stroke()
    context.fillStyle = '#fff0dc'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, canvas.width/2, canvas.height/2)

    const map = new THREE.CanvasTexture(canvas)
    map.colorSpace = THREE.SRGBColorSpace
    const texture = { map, aspect: canvas.width/canvas.height }
    textures.set(text, texture)
    return texture
  }

  function remove(label: Label) {
    scene.remove(label.sprite)
    label.sprite.material.dispose()
  }

  function clear() {
    for (const stack of labels.values()) {
      for (const label of stack) remove(label)
      stack.length = 0
    }
  }

  function projectAnchor(anchor: Anchor) {
    screenCenter.copy(anchor.position).project(camera)
    if (screenCenter.z < -1 || screenCenter.z > 1) return false
    for (const corner of anchor.corners) {
      screenCorner.copy(corner).project(camera)
      if (screenCorner.z >= -1 && screenCorner.z <= 1) screenCenter.y = Math.max(screenCenter.y, screenCorner.y)
    }
    return true
  }

  function positionLabel(label: Label, height: number, rise: number, spring: number, drop: number) {
    const pixel = 2 / height
    const scale = .68 + .32*spring
    screenLabel.copy(screenCenter)
    screenLabel.x += label.offset * pixel / camera.aspect
    screenLabel.y += pixel * (5 + labelHeight*scale/2 + rise*spring - 22*drop)
    label.sprite.position.copy(screenLabel).unproject(camera)
    pixelAbove.copy(screenLabel)
    pixelAbove.y += pixel
    pixelAbove.unproject(camera)
    const worldHeight = pixelAbove.distanceTo(label.sprite.position) * labelHeight * scale
    label.sprite.scale.set(worldHeight * label.aspect, worldHeight, 1)
  }

  return {
    setEnabled(show: boolean) {
      enabled = show
      if (!enabled) clear()
    },

    attach(part: LabelAnchor, model: THREE.Object3D) {
      // Models and their parents can be positioned before the first frame.
      model.updateWorldMatrix(true, false)
      const bounds = new THREE.Box3().setFromObject(model)
      const position = bounds.getCenter(new THREE.Vector3())
      const { min, max } = bounds
      const corners = [min.x, max.x].flatMap(x =>
        [min.y, max.y].flatMap(y => [min.z, max.z].map(z => new THREE.Vector3(x, y, z))))
      anchors.set(part, { position, corners })
      labels.set(part, [])
    },

    show(drumOrInstrument: PitchedPart | Drum, text: string, delay = 0) {
      if (!enabled) return
      const part = drumOrInstrument === 'openHat' ? 'closedHat' : drumOrInstrument
      const stack = labels.get(part)
      if (!stack) return
      const texture = getTexture(text)
      if (!texture) return
      const pitched = part === 'piano' || part === 'bass'
      const limit = pitched ? 4 : 1
      const oldest = stack.length === limit ? stack.shift() : undefined
      if (oldest) remove(oldest)
      const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: texture.map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false,
      }))
      sprite.renderOrder = 10
      sprite.visible = false
      scene.add(sprite)
      const now = performance.now()
      const visible = stack.filter(label => now-label.startedAt < (lifetime-fadeDuration)*1000)
      const gap = pitched ? noteSpacing : 0
      const previous = visible.at(-1)
      const label = {
        sprite, offset: previous ? previous.offset + gap : 0, targetOffset: 0,
        aspect: texture.aspect, startedAt: now + delay*1000,
      }
      stack.push(label)
      visible.push(label)
      visible.forEach((item, index) => {
        item.targetOffset = (index - (visible.length-1)/2) * gap
      })
    },

    update(now: number, delta: number, height: number) {
      for (const [part, stack] of labels) {
        const anchor = anchors.get(part)
        if (!anchor) continue
        while (stack[0] && now-stack[0].startedAt >= lifetime*1000) {
          remove(stack[0])
          stack.shift()
        }
        if (!stack.length) continue
        const onScreen = height > 0 && projectAnchor(anchor)
        const rise = part === 'piano' || part === 'bass' ? 12 : 28
        for (const label of stack) {
          label.sprite.visible = onScreen
          if (!onScreen) continue
          const age = (now-label.startedAt)/1000
          if (age < 0) {
            label.sprite.visible = false
            continue
          }
          const fade = THREE.MathUtils.clamp((age-lifetime+fadeDuration)/fadeDuration, 0, 1)
          const spring = reduceMotion.matches ? 1 : 1-Math.exp(-11*age)*Math.cos(19*age)
          if (fade === 0) {
            label.offset = reduceMotion.matches ? label.targetOffset : THREE.MathUtils.damp(label.offset, label.targetOffset, 20, delta)
          }
          const drop = reduceMotion.matches ? 0 : fade*fade
          positionLabel(label, height, rise, spring, drop)
          label.sprite.material.opacity = 1-fade
        }
      }
    },

    dispose() {
      clear()
      for (const { map } of textures.values()) map.dispose()
    },
  }
}
