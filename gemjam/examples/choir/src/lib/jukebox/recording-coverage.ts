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

import { choirSamples, type ChoirSample } from '../audio/samples'
import type { ChoirSize } from '../choir/size'
import { generatedPitchRange } from '../choir/track'
import { singerOrder, type Singer } from '../choir/singers'

const preferredPitchDistance = 3.5

function hasNearbyRecording(takes: ChoirSample[], pitch: number) {
  return takes.some(take => Math.abs(take.root - pitch) <= preferredPitchDistance)
}

function preferredPitches(singer: Singer, choirSize: ChoirSize) {
  const [low, high] = generatedPitchRange(singer)
  const activeMembers = choirSamples(singer).slice(0, choirSize / 4)
  const pitches: number[] = []
  for (let pitch = low; pitch <= high; pitch++) {
    if (activeMembers.every(takes => hasNearbyRecording(takes, pitch))) pitches.push(pitch)
  }
  return pitches
}

export function recordingCoverageDescription(choirSize: ChoirSize) {
  return singerOrder.map(singer => {
    const [low, high] = generatedPitchRange(singer)
    const preferred = preferredPitches(singer, choirSize)
    return `${singer}: allowed ${low}–${high}; preferred ${preferred.join(', ')}.`
  }).join('\n')
}
