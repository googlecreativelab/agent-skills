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

export const choirSizes = [4, 8, 16] as const
export type ChoirSize = typeof choirSizes[number]

export const choirSizeNames: Record<ChoirSize, string> = {
  4: 'Quartet',
  8: 'Octet',
  16: 'Small choir',
}

export function isChoirSize(value: unknown): value is ChoirSize {
  return value === 4 || value === 8 || value === 16
}
