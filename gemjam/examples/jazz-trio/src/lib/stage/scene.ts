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

import { instrumentModels } from './models'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createDrumRig } from './drum-rig'
import { createStageNoteLabels } from './note-labels'
import type { Drum } from '../trio/drums'
import type { Part, PitchedPart } from '../trio/parts'

export function createTrioScene(host: HTMLDivElement, time: () => number) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(33, 1, .1, 30)
  const noteLabels = createStageNoteLabels(scene, camera)
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = .90
  renderer.domElement.setAttribute('aria-hidden','true')
  host.append(renderer.domElement)

  const room = new RoomEnvironment()
  const pmrem = new THREE.PMREMGenerator(renderer)
  const environment = pmrem.fromScene(room,.08)
  scene.environment = environment.texture
  scene.environmentIntensity = .30
  room.dispose()
  pmrem.dispose()

  const controls = new OrbitControls(camera,renderer.domElement)
  controls.enablePan = false
  controls.enableDamping = true
  controls.minDistance = 4.5
  controls.maxDistance = 11
  controls.minPolarAngle = .43
  controls.maxPolarAngle = Math.PI/2-.04

  const ambient = new THREE.HemisphereLight(0xffd09d, 0x482317, .50)
  const fill = new THREE.DirectionalLight(0xffd9ae,.58)
  fill.position.set(3,2,4)
  scene.add(ambient,fill)

  const positions: Record<Part,number> = { piano: -2.38, bass: -.28, drums: 1.92 }
  const enabled: Record<Part,boolean> = { piano: true, bass: true, drums: true }
  const spotlights = Object.entries(positions).map(([id,x]) => {
    const light = new THREE.SpotLight(0xffb168,0,0,.52,.75)
    light.position.set(x-.22,3.30,1.25)
    light.target.position.set(x,.62,0)
    const axis = light.position.clone().sub(light.target.position).normalize()
    light.position.addScaledVector(axis,-.16)
    light.castShadow = true
    light.shadow.mapSize.set(768,768)
    light.shadow.bias = -.00015
    light.shadow.normalBias = .016
    light.shadow.camera.far = 10
    light.shadow.radius = 2
    scene.add(light,light.target)
    return { id: id as Part, light }
  })

  function mesh(geometry: THREE.BufferGeometry, color: number) {
    const object = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.86}))
    object.receiveShadow = true
    return object
  }

  const floor = mesh(new THREE.PlaneGeometry(150,150),0x39251e)
  floor.rotation.x = -Math.PI/2
  floor.position.y = -.16
  scene.add(floor)
  scene.background = new THREE.Color(0x1b1311)
  scene.fog = new THREE.Fog(0x1b1311,11,24)

  const plinth = mesh(new THREE.CylinderGeometry(2.22,2.26,.16,64),0x775039)
  plinth.position.y = -.085
  plinth.scale.set(1.66,1,1.02)
  scene.add(plinth)

  const rug = mesh(new THREE.BoxGeometry(3.35,.012,1.93),0x6c7c59)
  rug.position.set(positions.drums,-.005,-.02)
  rug.scale.set(.85,1,.85)
  scene.add(rug)

  // Small repeatable height maps keep the props tactile as you orbit closer.
  function surfaceTexture(pattern: (x: number, y: number) => number) {
    const size = 128
    const pixels = new Uint8Array(size*size*4)
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const tone = pattern(x,y)
      pixels.set([tone,tone,tone,255],(y*size+x)*4)
    }
    const texture = new THREE.DataTexture(pixels,size,size)
    texture.magFilter = THREE.LinearFilter
    texture.minFilter = THREE.LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping
    texture.needsUpdate = true
    return texture
  }

  const woodGrain = surfaceTexture((x,y) => 128 + 26*Math.sin((y + 2*Math.sin(x*Math.PI/64))*Math.PI/8))
  const rugWeave = surfaceTexture((x,y) => 128 + 30*Math.cos(x*Math.PI/2)*Math.cos(y*Math.PI/2))
  woodGrain.repeat.set(1,6)
  rugWeave.repeat.set(8,5)
  plinth.material.bumpMap = woodGrain
  plinth.material.bumpScale = .028
  rug.material.bumpMap = rugWeave
  rug.material.bumpScale = .012

  let rig: ReturnType<typeof createDrumRig> | undefined
  const keys = new Map<number,{node: THREE.Object3D; rest: number; holds: Set<string>}>()
  const strings: {node: THREE.Object3D; rest: number; at: number; velocity: number}[] = []
  let disposed = false
  let viewportHeight = 0
  camera.position.set(1.6,3.65,8.6)
  camera.zoom = .98
  controls.target.set(0,.72,0)
  controls.update()

  function resize() {
    const { clientWidth: width, clientHeight: height } = host
    if (!width || !height) return
    viewportHeight = height
    camera.aspect = width/height
    const stageHeight = height * (width <= 860 ? .64 : .73)
    const framing = Math.min(1, width / stageHeight / 1.95)
    const halfFov = Math.tan(THREE.MathUtils.degToRad(33/2)) * height / stageHeight / framing
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(halfFov))
    camera.setViewOffset(width, height, 0, Math.min(40, height * .055), width, height)
    camera.updateProjectionMatrix()
    renderer.setSize(width,height)
  }

  const observer = new ResizeObserver(resize)
  observer.observe(host)
  resize()

  const loader = new GLTFLoader()
  const instrumentMeshes: THREE.Mesh[] = []
  const partByMesh = new Map<THREE.Mesh, Part>()
  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const dressedMaterials = new Set<THREE.MeshStandardMaterial>()
  const ready = Promise.all(instrumentModels.map(async ([id, file]) => {
    const { scene: model } = await loader.loadAsync(`/models/${file}.glb`)
    if (disposed) { release(model); return }
    model.position.x = positions[id]
    model.rotation.y = id === 'piano' ? .17 : id === 'bass' ? -.10 : -.12
    if (id === 'drums') model.scale.setScalar(.87)
    model.traverse(object => {
      const key = object.name.match(/^PianoKey(\d+)$/)
      if (key) keys.set(+key[1],{node:object,rest:object.position.y,holds:new Set()})
      const string = object.name.match(/^BassString([0-3])$/)
      if (string) strings[+string[1]] = {node:object,rest:object.position.x,at:-1,velocity:0}
      if (!(object instanceof THREE.Mesh)) return
      instrumentMeshes.push(object)
      partByMesh.set(object, id)
      object.castShadow = true
      object.receiveShadow = true
      for (const material of [object.material].flat()) {
        if (!(material instanceof THREE.MeshStandardMaterial) || dressedMaterials.has(material)) continue
        dressedMaterials.add(material)
        material.metalness *= .70
        material.roughness = Math.min(1, material.roughness + .15)
        if (material.name === 'Oxblood lacquer') material.color.setRGB(1,.84,.71)
      }
    })
    scene.add(model)
    if (id === 'drums') {
      rig = createDrumRig(model)
      for (const [drum, piece] of Object.entries(rig.labelParts)) {
        noteLabels.attach(drum as keyof typeof rig.labelParts, piece)
      }
    } else {
      noteLabels.attach(id, model)
    }
  }))

  let lastFrame = 0
  renderer.setAnimationLoop(now => {
    const delta = lastFrame ? Math.min(.1,(now-lastFrame)/1000) : .016
    lastFrame = now
    const beatTime = time()
    rig?.animate(beatTime,delta)
    for (const { id, light } of spotlights) {
      const power = enabled[id] ? 87 : 0
      light.intensity = THREE.MathUtils.damp(light.intensity,power,8,delta)
    }
    for (const key of keys.values()) {
      key.node.position.y = THREE.MathUtils.damp(key.node.position.y,key.rest-(key.holds.size ? .022 : 0),38,delta)
    }
    for (const string of strings) {
      const elapsed = beatTime-string.at
      string.node.position.x = string.rest + .035*string.velocity*Math.exp(-elapsed*9)*Math.sin(elapsed*101)
    }
    controls.update()
    camera.updateMatrixWorld()
    noteLabels.update(now,delta,viewportHeight)
    renderer.render(scene,camera)
  })

  function release(group: THREE.Object3D) {
    group.traverse(object => {
      if (!(object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      for (const mat of [object.material].flat()) {
        if (mat instanceof THREE.MeshStandardMaterial) mat.map?.dispose()
        mat.dispose()
      }
    })
  }

  return {
    ready,
    showLiveNote: noteLabels.show,
    setNoteLabelsEnabled: noteLabels.setEnabled,
    pickInstrument(x: number, y: number) {
      const bounds = renderer.domElement.getBoundingClientRect()
      pointer.set(2*(x-bounds.left)/bounds.width-1, 1-2*(y-bounds.top)/bounds.height)
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(instrumentMeshes, false)[0]
      return hit && partByMesh.get(hit.object as THREE.Mesh)
    },
    setEnabled(part: Part, on: boolean) { enabled[part] = on },
    note(part: PitchedPart, id: string, pitch: number, velocity: number, on: boolean) {
      if (part === 'piano') {
        const visualPitch = pitch >= 60 && pitch < 84 ? pitch : 60 + pitch%12
        const key = keys.get(visualPitch)
        if (on) key?.holds.add(id)
        else key?.holds.delete(id)
      } else if (on) {
        const index = pitch >= 43 ? 3 : pitch >= 38 ? 2 : pitch >= 33 ? 1 : 0
        const string = strings[index]
        if (string) { string.at = time(); string.velocity = velocity }
      }
    },
    hit(drum: Drum, when: number, velocity: number) { rig?.trigger(drum,when,velocity) },
    pedal(closed: number) { rig?.setPedal(closed) },
    dispose() {
      disposed = true
      observer.disconnect()
      controls.dispose()
      renderer.setAnimationLoop(null)
      noteLabels.dispose()
      release(scene)
      woodGrain.dispose()
      rugWeave.dispose()
      environment.dispose()
      for (const { light } of spotlights) light.shadow.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    },
  }
}
