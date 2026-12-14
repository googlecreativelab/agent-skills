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

const woodShader = `
varying vec3 vWoodPosition;
uniform float woodSeed;
uniform vec3 woodAccent;
uniform float woodWaist;

float woodHash(vec3 p) {
  return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float woodNoise(vec3 p) {
  vec3 cell = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(woodHash(cell), woodHash(cell + vec3(1,0,0)), f.x),
        mix(woodHash(cell + vec3(0,1,0)), woodHash(cell + vec3(1,1,0)), f.x), f.y),
    mix(mix(woodHash(cell + vec3(0,0,1)), woodHash(cell + vec3(1,0,1)), f.x),
        mix(woodHash(cell + vec3(0,1,1)), woodHash(cell + vec3(1,1,1)), f.x), f.y), f.z);
}

vec3 woodColor(vec3 point) {
  vec3 p = point + vec3(woodSeed * 1.73, 0.0, woodSeed * 0.91);
  float warp = woodNoise(vec3(p.x * 2.8, p.y * 0.7, p.z * 2.8)) * 0.16;
  float growth = length(vec2(p.x + 0.25, p.z + 1.8)) + warp;
  float ring = 0.5 + 0.5 * sin(growth * 85.0);
  float softRing = smoothstep(0.40, 0.95, ring);
  float fibre = woodNoise(vec3(p.x * 105.0, p.y * 2.0, p.z * 105.0));
  float tone = 0.20 + (softRing * 0.23 + fibre * 0.12);
  return mix(vec3(0.46, 0.255, 0.105), vec3(0.19, 0.078, 0.026), tone);
}
`

// Grain is evaluated in the model's coordinates so it stays continuous across
// the body and base, and follows the puppet as it moves or sings.
export function applyWoodFinish(
  material: THREE.MeshStandardMaterial,
  seed: number,
  color: string,
  waistHeight: number,
) {
  if (['Matte olive ceramic', 'Satin ceramic lip', 'Ceramic seam'].includes(material.name)) {
    const textures = new Set([
      material.map, material.normalMap, material.roughnessMap,
      ...(material instanceof THREE.MeshPhysicalMaterial
        ? [material.clearcoatMap, material.clearcoatNormalMap, material.clearcoatRoughnessMap]
        : []),
    ])
    textures.forEach(texture => texture?.dispose())
    material.map = material.normalMap = material.roughnessMap = null
    material.color.set('#ffffff')
    material.roughness = .72
    material.metalness = 0
    if (material instanceof THREE.MeshPhysicalMaterial) {
      material.clearcoatMap = material.clearcoatNormalMap = material.clearcoatRoughnessMap = null
      material.clearcoat = material.name === 'Satin ceramic lip' ? .1 : .06
    }
    material.onBeforeCompile = shader => {
      shader.uniforms.woodSeed = { value: seed }
      shader.uniforms.woodAccent = { value: new THREE.Color(color) }
      shader.uniforms.woodWaist = { value: waistHeight }
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWoodPosition;')
        .replace('#include <project_vertex>', 'vWoodPosition = transformed;\n#include <project_vertex>')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\n' + woodShader)
        .replace('#include <map_fragment>', `
          vec3 naturalWood = woodColor(vWoodPosition);
          vec3 stainedWood = woodAccent * (naturalWood / vec3(0.46, 0.255, 0.105));
          float stain = 1.0 - smoothstep(0.18, 0.20, vWoodPosition.y - woodWaist);
          diffuseColor.rgb *= mix(naturalWood, stainedWood, stain * 0.55);
        `)
    }
    material.customProgramCacheKey = () => 'puppet-wood-finish-v1'
    material.needsUpdate = true
  } else if (material.name === 'Mouth interior') {
    material.color.set('#30251b')
    material.roughness = 1
  } else if (material.name === 'Dark olive glass') {
    material.color.set('#241d16')
    material.roughness = .5
  }
}
