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
import { pitchName } from '../choir/singers'

export function createFloorNote(color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const context = canvas.getContext('2d')!
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const geometry = new THREE.PlaneGeometry(.62, .58)
  const material = new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, toneMapped: false,
  })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.visible = false
  mesh.renderOrder = 1
  let drawnPitch: number | undefined

  return {
    mesh,
    update(x: number, z: number, pitch: number | undefined, expression: number) {
      mesh.visible = pitch !== undefined && expression > .01
      if (!mesh.visible || pitch === undefined) return
      if (pitch !== drawnPitch) {
        context.clearRect(0, 0, 256, 256)
        context.font = '650 145px "Google Sans Flex", Arial, sans-serif'
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillStyle = color
        context.fillText(pitchName(pitch), 128, 133, 230)
        texture.needsUpdate = true
        drawnPitch = pitch
      }
      mesh.position.set(x, .004, z + .9)
      material.opacity = Math.min(.94, expression * 3)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      texture.dispose()
    },
  }
}
