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

export const parts = [
  { id: 'piano', label: 'Piano' },
  { id: 'bass', label: 'Upright bass' },
  { id: 'drums', label: 'Drums' },
] as const

export type Part = typeof parts[number]['id']
export type PitchedPart = Exclude<Part, 'drums'>

export const pitches = [
  { key: 'Z', name: 'C' }, { key: 'S', name: 'C♯' }, { key: 'X', name: 'D' },
  { key: 'D', name: 'D♯' }, { key: 'C', name: 'E' }, { key: 'V', name: 'F' },
  { key: 'G', name: 'F♯' }, { key: 'B', name: 'G' }, { key: 'H', name: 'G♯' },
  { key: 'N', name: 'A' }, { key: 'J', name: 'A♯' }, { key: 'M', name: 'B' },
]
export const startingPitch: Record<PitchedPart,number> = { piano: 60, bass: 36 }
