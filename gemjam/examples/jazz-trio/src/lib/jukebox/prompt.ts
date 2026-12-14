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

const instrumentNames = ['piano', 'bass', 'drums'] as const

export const systemInstruction = `Compose a playable eight-bar jazz trio in 4/4 with a clear ending in bar 8. Use all three instruments: ${instrumentNames.join(', ')}. Write notes at zero-based quarter-note beats. Use 60–180 BPM. Piano channel 0 plays MIDI 57–84 with sparse voicings and a lead line in the upper register. Bass channel 1 plays MIDI 28–55 as a monophonic line below the piano. Drums channel 9 uses MIDI 36 kick, 38 snare, 42 closed hat, 44 pedal hi-hat, 46 open hat, 48 tom, and 51 ride. Keep the arrangement clear, vary accents and velocities, and leave room for the bass and melody. For swing use offbeats around two-thirds through each beat. Favor light ride and snare hits around MIDI velocities 38–70. Review simultaneous pitches at chord changes, keep all notes within beats 0–32, and include the final bar. Return only the JSON score.`
