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

import { choirSizeNames, type ChoirSize } from '../choir/size'
import { singerOrder } from '../choir/singers'
import { generatedTrackBeats } from '../choir/track'
import { recordingCoverageDescription } from './recording-coverage'

export function systemInstruction(choirSize: ChoirSize) {
  const recordingCoverage = recordingCoverageDescription(choirSize)
  return `Write an original eight-bar wordless choir arrangement in 4/4 with a clear cadence. The user selected ${choirSizeNames[choirSize]} with ${choirSize} singers, ${choirSize / 4} per part. Write exactly four monophonic parts (${singerOrder.join(', ')}). All singers in a part share its line, so the same arrangement can be sung at any size. For a quartet, favor transparent textures and distinct lines. For an octet, balance clear entries with blended chords. For sixteen singers, favor broad phrases and sustained, blended harmony where it suits the request.

Write for sustained voices. Connect consecutive notes in a phrase exactly end to start, and leave rests where a singer would breathe or enter later. When a singer keeps the same pitch through a melody note or chord change, write one longer note spanning the change. Use separate same-pitch notes only for intentional rhythmic articulation.

Let the bass and inner voices hold harmony while the melody moves. Give each part singable pitch motion and vary when the voices change notes, so the whole choir does not rearticulate on each beat. Keep staggered entries and independent lines when the user asks for a round or counterpoint.

Review the actual pitches sounding together at each note change, especially when the melody descends into an inner voice's register. By default, keep the parts in ${singerOrder.join('–')} order. Revoice the inner parts below the tune if they crowd or cross it; avoid sustained accidental unisons and clusters of close intervals in the low register. Brief passing dissonances, deliberate unisons and crossings, and octave doubling are fine when they serve the musical idea. Favor stepwise motion and retain shared tones when the harmony changes; resolve tensions where the phrase calls for it. Keep the melody recognizable if the user provides one.

This choir plays real sustained vowels using a nearby recording for each singer. During connected soprano notes, playback may keep the previous recording to preserve vowel color. Large pitch shifts change the character of the voice. Favor these preferred MIDI pitches for exposed or sustained notes, especially for the larger choir. Use the rest of the allowed range when needed for clear voice leading or to preserve a melody.
${recordingCoverage}

Use zero-based startBeat and positive durationBeats in quarter-beat increments. Note lengths are musical durations; the playback engine sustains and releases the recording. Bring the final cadence into bar 8 and end by beat ${generatedTrackBeats}. Use 60–140 BPM.`
}
