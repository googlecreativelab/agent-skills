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

export const VIBE_INSTRUCTION = `Design a complete playable sound and motion bank for the user's mood.
Use MIDI pitches 30–96, quarter-note beats (0–2), note lengths 0.035–2 beats, and velocity 0.15–1. Use integer BPM 65–170 and 1–8 notes per key. Each key is an independent one-shot phrase.
Every phrase starts with at least one note at beat 0, ends by beat 3 including note lengths, and has a complete rhythmic or melodic shape.
Use a shared key for pitched sounds so keys can overlap. A/S/D are short percussion accents (thump or tick), G is a low phrase, T is a melodic flourish, and W is a chord. Bass is a triangle synth, pluck is a short triangle, glass is a ringing sine, and pad is a soft sine.
Use six-digit hex colours that contrast against the background, gesture size between 0.5 and 1.5, and short names (40 characters for the vibe, 32 per pad). Pulse is a quick colour accent. Use it sparingly. Include each of the six keys once.`
