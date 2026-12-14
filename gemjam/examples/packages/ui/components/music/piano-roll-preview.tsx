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

'use client'

import type { MusicUiClip } from './types'
import type { CSSProperties } from 'react'
import { musicClipLength } from './music-clip-length'

export const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])

export function PianoRollPreview({
  clip,
  currentBeat = 0,
  playing = false,
}: {
  clip: MusicUiClip
  currentBeat?: number
  playing?: boolean
}) {
  const length = musicClipLength(clip)
  const pitches = clip.notes.map((note) => note.pitch)
  const lowestPitch = pitches.length ? Math.min(...pitches) : 60
  const highestPitch = pitches.length ? Math.max(...pitches) : 60
  let minimum = Math.max(0, lowestPitch - 1)
  let maximum = Math.min(127, highestPitch + 1)
  if (maximum - minimum + 1 < 12) {
    const middle = Math.round((minimum + maximum) / 2)
    minimum = Math.max(0, middle - 6)
    maximum = Math.min(127, minimum + 11)
  }
  const rows = maximum - minimum + 1
  const timelineWidth = Math.max(100, (length / 16) * 100)
  const noteHeight = Math.max(2.5, Math.min(8, 92 / rows))
  const contentHeight = Math.max(100, rows * 7)

  return (
    <div
      className="mini-roll"
      aria-label={`${clip.name} note preview`}
      style={{
        '--mini-note-height': `${noteHeight}px`,
        '--mini-row-height': `${100 / rows}%`,
      } as CSSProperties}
    >
      <div className="mini-roll-content" style={{ height: `${contentHeight}px` }}>
        <div className="mini-keyboard" aria-hidden="true">
          {Array.from({ length: rows }, (_, index) => {
            const pitch = maximum - index
            const pitchClass = ((pitch % 12) + 12) % 12
            const black = BLACK_PITCH_CLASSES.has(pitchClass)
            return (
              <span
                className="mini-key"
                data-black={black}
                key={pitch}
                style={{
                  top: `${((index + (black ? 0.2 : 0)) / rows) * 100}%`,
                  height: `${(black ? 0.6 : 1) * (100 / rows)}%`,
                }}
              >
                {pitchClass === 0 ? <small>C{Math.floor(pitch / 12) - 1}</small> : null}
              </span>
            )
          })}
        </div>
        <div className="mini-roll-viewport">
          <div className="mini-roll-timeline" style={{ width: `${timelineWidth}%` }}>
            <div className="mini-roll-grid" />
            {clip.notes.map((note) => (
              <span
                className="mini-note"
                data-active={playing && currentBeat >= note.startBeat && currentBeat < note.startBeat + note.durationBeats}
                key={note.id}
                style={{
                  left: `${(note.startBeat / length) * 100}%`,
                  top: `${((maximum - note.pitch + 0.5) / rows) * 100}%`,
                  width: `${Math.max(1.4, (note.durationBeats / length) * 100)}%`,
                }}
              />
            ))}
            {currentBeat > 0.01 ? (
              <span className="mini-playhead" style={{ left: `${(currentBeat / length) * 100}%` }} />
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
