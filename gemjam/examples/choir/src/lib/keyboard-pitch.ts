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

const keyRows = [
  ['Z','S','X','D','C','V','G','B','H','N','J','M'],
  ['Q','2','W','3','E','R','5','T','6','Y','7','U'],
]

let whiteCount = 0
export const keys = keyRows.flat().map((label, index) => {
  const black = [1, 3, 6, 8, 10].includes(index % 12)
  const position = (whiteCount - (black ? .28 : 0)) / 14 * 100
  if (!black) whiteCount++
  return { pitch: 48 + index, label, black, position, width: black ? 4 : 100 / 14,
    code: /[0-9]/.test(label) ? `Digit${label}` : `Key${label}` }
})
export const keyboardPitch: Partial<Record<string, number>> = Object.fromEntries(keys.map(key => [key.code, key.pitch]))
