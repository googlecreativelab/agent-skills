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

export const clips = {
  bass: { file: 'bass-sweep', duration: 1.05, cues: [0.02, 0.23, 0.41] },
  shaker: { file: 'shaker-rattle', duration: 0.5, cues: [0.02, 0.093, 0.161, 0.255] },
  bell: { file: 'bell-flourish', duration: 1.25, cues: [0.02, 0.155, 0.31, 0.53] },
  clap: { file: 'clap-pulse', duration: 0.44, cues: [0.02] },
  rim: { file: 'rim-taps', duration: 0.67, cues: [0.02, 0.135, 0.31] },
  chord: { file: 'soft-chord', duration: 1.72, cues: [0.02, 0.24] },
} as const

export type ClipId = keyof typeof clips

export const clipKeys: Partial<Record<string, ClipId>> = {
  g: 'bass', s: 'shaker', t: 'bell', a: 'clap', d: 'rim', w: 'chord',
}
