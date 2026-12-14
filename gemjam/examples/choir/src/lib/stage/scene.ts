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
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import type { ChoirSize } from '../choir/size'
import type { ChoirAudio } from '../audio/engine'
import { createFloorNote } from './floor-note'
import { singers, singerOrder, type Ensemble, type Placement, type Singer } from '../choir/singers'
import { applyWoodFinish } from './wood-finish'

export function createChoirScene(
  host: HTMLDivElement,
  audio: Pick<ChoirAudio, 'position' | 'pitch' | 'expression'>,
  getEnsemble: () => Ensemble,
  place: (singer: Singer, point: Placement, reference?: Ensemble) => void,
) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 40)
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = .82
  host.append(renderer.domElement)

  const studio = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(studio, .06)
  studio.dispose()
  pmrem.dispose()
  scene.environment = environment.texture
  scene.environmentIntensity = .62
  scene.environmentRotation.y = THREE.MathUtils.degToRad(-25)
  const key = new THREE.DirectionalLight(0xfff1d8, 1.45)
  key.position.set(-3, 5, 3)
  scene.add(key)

  const shadowSize = 64
  const shadowPixels = new Uint8Array(shadowSize * shadowSize * 4)
  for (let y = 0; y < shadowSize; y++) {
    for (let x = 0; x < shadowSize; x++) {
      const distance = Math.hypot((x + .5) / shadowSize * 2 - 1, (y + .5) / shadowSize * 2 - 1)
      const offset = (y * shadowSize + x) * 4
      shadowPixels.set([65, 47, 25, 100 * Math.max(0, 1 - distance) ** 1.55], offset)
    }
  }
  const shadow = new THREE.DataTexture(shadowPixels, shadowSize, shadowSize)
  shadow.magFilter = THREE.LinearFilter
  shadow.minFilter = THREE.LinearFilter
  shadow.colorSpace = THREE.SRGBColorSpace
  shadow.needsUpdate = true
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.75),
    new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false }))
  floor.rotation.x = -Math.PI / 2
  floor.position.set(.12, -.012, -.04)
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  let entranceStarted: number | undefined
  let sectionSize = 1
  const floorNotes = new Map(singerOrder.map(singer => [singer, createFloorNote(singers[singer].color)]))
  for (const note of floorNotes.values()) scene.add(note.mesh)

  const models = new Map<Singer, {
    model: THREE.Group
    section: { figure: THREE.Group; mouths: { mesh: THREE.Mesh; index: number }[] }[]
    contact: typeof floor
    morphs: { mesh: THREE.Mesh; index: number }[]
    eyes: THREE.Object3D[]
    fadeMaterials: Map<THREE.Material, { opacity: number; transparent: boolean }>
  }>()
  let disposed = false
  const disposeModel = (root: THREE.Object3D) => root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return
    object.geometry.dispose()
    for (const material of [object.material].flat()) {
      if (material instanceof THREE.MeshStandardMaterial) {
        material.normalMap?.dispose()
        material.roughnessMap?.dispose()
      }
      material.map?.dispose()
      material.dispose()
    }
  })
  const loader = new GLTFLoader()
  const loaded = Promise.allSettled(singerOrder.map(async singer => {
    const { scene: model } = await loader.loadAsync(`/models/${singers[singer].model}.glb`)
    if (disposed) { disposeModel(model); return }
    const morphs: { mesh: THREE.Mesh; index: number }[] = []
    const eyes: THREE.Object3D[] = []
    const fadeMaterials = new Map<THREE.Material, { opacity: number; transparent: boolean }>()
    const base = model.getObjectByName('Base')
    if (!(base instanceof THREE.Mesh)) throw new Error(`Missing base mesh for ${singer}`)
    base.geometry.computeBoundingBox()
    const waistHeight = base.geometry.boundingBox!.max.y
    model.traverse(object => {
      if (object.name.startsWith('Eye')) eyes.push(object)
      if (!(object instanceof THREE.Mesh)) return
      for (const material of [object.material].flat()) {
        if (!reduceMotion.matches && !fadeMaterials.has(material)) {
          fadeMaterials.set(material, { opacity: material.opacity, transparent: material.transparent })
          material.opacity = 0
          material.transparent = true
        }
        if (material instanceof THREE.MeshStandardMaterial) applyWoodFinish(material, singerOrder.indexOf(singer), singers[singer].color, waistHeight)
      }
      const index = object.morphTargetDictionary?.Oo
      if (index !== undefined) morphs.push({ mesh: object, index })
    })
    const contact = floor.clone()
    contact.material = floor.material.clone()
    if (!reduceMotion.matches) contact.material.opacity = 0
    const section = Array.from({ length: 3 }, () => {
      const figure = model.clone()
      const mouths: { mesh: THREE.Mesh; index: number }[] = []
      figure.visible = false
      figure.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return
        const index = object.morphTargetDictionary?.Oo
        if (index !== undefined) mouths.push({ mesh: object, index })
      })
      scene.add(figure)
      return { figure, mouths }
    })
    models.set(singer, { model, contact, morphs, eyes, fadeMaterials, section })
    const point = getEnsemble()[singer]
    if (point) model.position.set(point.x, 0, point.z)
    scene.add(model, contact)
  })).then(results => {
    if (disposed) return false
    entranceStarted = performance.now()
    return results.every(result => result.status === 'fulfilled')
  })

  const ray = new THREE.Raycaster()
  const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
  const pointer = new THREE.Vector2()
  let drag: { singer: Singer; pointerId: number; offset: THREE.Vector3; reference: Ensemble } | undefined
  function aim(event: PointerEvent | DragEvent) {
    const bounds = renderer.domElement.getBoundingClientRect()
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2)
    ray.setFromCamera(pointer, camera)
    return ray.ray.intersectPlane(ground, new THREE.Vector3())
  }
  const move = (singer: Singer, point: THREE.Vector3, reference?: Ensemble) => place(singer, {
    x: THREE.MathUtils.clamp(point.x, -3, 3),
    z: THREE.MathUtils.clamp(point.z, -.9, .9),
  }, reference)
  const down = (event: PointerEvent) => {
    if (event.button !== 0 || drag) return
    const point = aim(event)
    if (!point) return
    const placed = getEnsemble()
    const hit = [...models].flatMap(([singer, { model }]) => {
      if (!placed[singer]) return []
      const figures = [model, ...models.get(singer)!.section.map(member => member.figure)].filter(figure => figure.visible)
      const [intersection] = ray.intersectObjects(figures)
      return intersection ? [{ singer, model, distance: intersection.distance }] : []
    }).sort((a, b) => a.distance - b.distance)[0]
    if (!hit) return
    drag = { singer: hit.singer, pointerId: event.pointerId, offset: hit.model.position.clone().sub(point), reference: placed }
    renderer.domElement.setPointerCapture(event.pointerId)
  }
  const movePointer = (event: PointerEvent) => {
    if (!drag || drag.pointerId !== event.pointerId) return
    const point = aim(event)
    if (point) move(drag.singer, point.add(drag.offset), drag.reference)
  }
  const stopDrag = (event: PointerEvent) => { if (drag?.pointerId === event.pointerId) drag = undefined }
  const allowDrop = (event: DragEvent) => {
    if (event.dataTransfer?.types.includes('application/x-choir-singer')) event.preventDefault()
  }
  const drop = (event: DragEvent) => {
    const singer = event.dataTransfer?.getData('application/x-choir-singer') as Singer
    if (!singerOrder.includes(singer)) return
    event.preventDefault()
    const point = aim(event)
    if (point) move(singer, point)
  }
  renderer.domElement.addEventListener('pointerdown', down)
  renderer.domElement.addEventListener('pointermove', movePointer)
  renderer.domElement.addEventListener('lostpointercapture', stopDrag)
  renderer.domElement.addEventListener('dragover', allowDrop)
  renderer.domElement.addEventListener('drop', drop)

  const isDragging = (singer: Singer) => drag?.singer === singer
  const frameChoir = () => {
    const backRows = sectionSize - 1
    const targetY = .97 + backRows * .23
    const targetZ = -backRows * .38
    const distance = Math.max(7 + backRows * .95, (12.2 + backRows * .5) / camera.aspect)
    camera.position.set(.65, targetY + distance * .254, targetZ + distance)
    camera.lookAt(0, targetY, targetZ)
    camera.updateProjectionMatrix()
  }

  const resize = () => {
    camera.aspect = host.clientWidth / Math.max(1, host.clientHeight)
    frameChoir()
    renderer.setSize(host.clientWidth, host.clientHeight, false)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()
  let lastFrame = 0
  let frame = 0
  const draw = (ms: number) => {
    const time = ms / 1000
    const slide = reduceMotion.matches ? 1 : 1 - Math.exp(-Math.min(ms - lastFrame, 50) / 85)
    lastFrame = ms
    const placed = getEnsemble()
    for (const [singer, { model, contact, morphs, eyes, fadeMaterials, section }] of models) {
      const point = placed[singer]
      const index = singerOrder.indexOf(singer)
      const entrance = reduceMotion.matches ? 1 : entranceStarted === undefined ? 0 :
        THREE.MathUtils.smoothstep(ms - entranceStarted, index * 95, index * 95 + 480)
      if (fadeMaterials.size && entrance > 0) {
        for (const [material, original] of fadeMaterials) {
          material.opacity = original.opacity * entrance
          if (entrance === 1 && material.transparent !== original.transparent) {
            material.transparent = original.transparent
            material.needsUpdate = true
          }
        }
        if (entrance === 1) fadeMaterials.clear()
      }
      contact.material.opacity = entrance
      model.visible = contact.visible = !!point && entrance > 0
      const label = floorNotes.get(singer)!
      const expression = audio.expression(singer)
      section.forEach(({ figure, mouths }, member) => {
        figure.visible = model.visible && member + 1 < sectionSize
        if (!figure.visible) return
        // Tier the additional singers behind the front row. Each section moves together.
        const offset = member % 2 === 0 ? -.16 : .18
        figure.position.set(model.position.x + offset, (member + 1) * .50, model.position.z - (member + 1) * .77)
        figure.scale.setScalar(.91)
        figure.rotation.z = reduceMotion.matches ? 0 : Math.sin(time * 1.3 + index + member) * .012
        for (const { mesh, index } of mouths) mesh.morphTargetInfluences![index] = expression
      })
      if (!point) {
        label.mesh.visible = false
        continue
      }
      const follow = isDragging(singer) ? 1 : slide
      const position = model.position
      position.x = THREE.MathUtils.lerp(position.x, point.x, follow)
      position.z = THREE.MathUtils.lerp(position.z, point.z, follow)
      contact.position.set(position.x + .12, -.012, position.z - .04)
      audio.position(singer, position.x)
      label.update(position.x, position.z, audio.pitch(singer), expression)
      for (const { mesh, index } of morphs) mesh.morphTargetInfluences![index] = expression
      if (!reduceMotion.matches) {
        const offset = index * 1.3
        model.rotation.z = Math.sin(time * 1.3 + offset) * (.009 + expression * .014)
        model.scale.y = 1 + Math.sin(time * 1.7 + offset) * .006 + expression * .022
        const blink = Math.max(0, 1 - Math.abs((time + offset) % 5.1 - 4.8) / .095)
        for (const eye of eyes) eye.scale.y = 1 - blink * .84
      }
    }
    renderer.render(scene, camera)
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)

  return {
    loaded,
    setChoirSize(size: ChoirSize) {
      sectionSize = size / 4
      frameChoir()
    },
    positionSinger(singer: Singer, point: Placement) {
      models.get(singer)?.model.position.set(point.x, 0, point.z)
    },
    cancelDrag() { drag = undefined },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      for (const { model, contact } of models.values()) {
        disposeModel(model)
        contact.material.dispose()
      }
      disposeModel(floor)
      for (const note of floorNotes.values()) note.dispose()
      environment.dispose()
      renderer.domElement.removeEventListener('pointerdown', down)
      renderer.domElement.removeEventListener('pointermove', movePointer)
      renderer.domElement.removeEventListener('lostpointercapture', stopDrag)
      renderer.domElement.removeEventListener('dragover', allowDrop)
      renderer.domElement.removeEventListener('drop', drop)
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
