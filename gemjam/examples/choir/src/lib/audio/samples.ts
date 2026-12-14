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

import { singers, type Singer } from '../choir/singers'

const alternateTakes: Record<Singer, [file: string, root: number][]> = {
  bass: [['m11_u', 47.84], ['m7_u', 47.64], ['m5_u', 48.29]],
  tenor: [['m1_u', 59.8], ['m4_u', 60.08], ['m6_u', 60.55]],
  alto: [['f8_o', 65.35], ['f6_o', 65.48], ['f9_o', 65.52]],
  soprano: [['f2_a', 72.1], ['f3_a', 72.65], ['f4_a', 72.04]],
}

const registerTakes: Partial<Record<Singer, [file: string, root: number][][]>> = {
  bass: [
    [['m8_u-c4', 59.88]], [['m11_u-c4', 59.8]], [['m7_u-c4', 59.9]], [['m5_u-c4', 60.36]],
  ],
  tenor: [
    [['m3_u-c3', 47.55]], [['m1_u-c3', 47.66]], [['m4_u-c3', 48.25]], [['m6_u-c3', 48.47]],
  ],
  alto: [
    [['f5_o-c4', 60.22]], [['f8_o-c4', 60.33]], [['f6_o-c4', 60.36]], [['f9_o-c4', 60.51]],
  ],
  soprano: [
    [['f1_a-c4', 59.91], ['f1_a-f4', 65.23]],
    [['f2_a-c4', 59.98], ['f2_a-f4', 65.28]],
    [['f3_a-c4', 60.16], ['f3_a-f4', 65.53]],
    [['f4_a-c4', 59.98], ['f4_a-f4', 65.09]],
  ],
}

export type ChoirSample = { url: string; root: number }

export function choirSamples(singer: Singer): ChoirSample[][] {
  const mainTakes = [
    { url: `/samples/${singer}/${singers[singer].sample}.wav`, root: singers[singer].root },
    ...alternateTakes[singer].map(([file, root]) => ({ url: `/samples/${singer}/${file}.wav`, root })),
  ]
  return mainTakes.map((take, index) => [
    take,
    ...(registerTakes[singer]?.[index] ?? []).map(([file, root]) => ({ url: `/samples/${singer}/${file}.wav`, root })),
  ])
}
