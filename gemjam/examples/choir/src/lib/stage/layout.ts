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

import { singerOrder, type Ensemble, type Placement, type Singer } from '../choir/singers'

const halfWidth: Record<Singer, number> = { bass: .88, tenor: .62, alto: .63, soprano: .60 }
const edge = 3.3
const clearance = .1

export function makeSpace(ensemble: Ensemble, moved: Singer, target: Placement): Ensemble {
  const order = singerOrder.filter(singer => singer === moved || ensemble[singer])
    .sort((a, b) => (a === moved ? target : ensemble[a]!).x - (b === moved ? target : ensemble[b]!).x)
  const movedIndex = order.indexOf(moved)
  const gap = (left: Singer, right: Singer) => halfWidth[left] + halfWidth[right] + clearance

  // Reserve room for every singer on both sides before placing the dragged one.
  const minimum = [-edge + halfWidth[order[0]]]
  for (let i = 1; i < order.length; i++) minimum.push(minimum[i - 1] + gap(order[i - 1], order[i]))
  const maximum = order.map(singer => edge - halfWidth[singer])
  for (let i = order.length - 2; i >= 0; i--) maximum[i] = maximum[i + 1] - gap(order[i], order[i + 1])

  const result: Ensemble = {
    [moved]: { ...target, x: Math.max(minimum[movedIndex], Math.min(target.x, maximum[movedIndex])) },
  }
  for (let i = movedIndex - 1; i >= 0; i--) {
    const singer = order[i]
    const limit = result[order[i + 1]]!.x - gap(singer, order[i + 1])
    result[singer] = { ...ensemble[singer]!, x: Math.max(minimum[i], Math.min(ensemble[singer]!.x, limit)) }
  }
  for (let i = movedIndex + 1; i < order.length; i++) {
    const singer = order[i]
    const limit = result[order[i - 1]]!.x + gap(order[i - 1], singer)
    result[singer] = { ...ensemble[singer]!, x: Math.min(maximum[i], Math.max(ensemble[singer]!.x, limit)) }
  }
  return result
}
