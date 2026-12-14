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

import { PianoKeySurface, keyboardPositions } from '@gemjam/ui/music'
import { pads, type Drum } from '../../lib/trio/drums'
import { parts, pitches, startingPitch, type Part, type PitchedPart } from '../../lib/trio/parts'

const pitchPositions = keyboardPositions(pitches.map((_, index) => [1,3,6,8,10].includes(index)))

export function TrioInstrumentControls({
  mode, enabled, notes, activeDrums, onSelect, onHit, onNote, onRelease,
}: {
  mode: Part
  enabled: boolean
  notes: readonly { part: PitchedPart; pitch: number }[]
  activeDrums: readonly Drum[]
  onSelect: (part: Part) => void
  onHit: (drum: Drum) => void
  onNote: (id: string, part: PitchedPart, pitch: number) => void
  onRelease: (id: string) => void
}) {
  return (
    <>
      <div className="play-mode" role="group" aria-label="Instrument to play">
        {parts.map(part => (
          <button type="button" key={part.id} aria-pressed={mode === part.id} onClick={() => onSelect(part.id)}>
            {part.label}
          </button>
        ))}
      </div>
      {mode === 'drums' ? (
        <div className="drum-pads" role="group" aria-label="Drum pads">
          {pads.map(pad => (
            <button key={pad.id} type="button" aria-keyshortcuts={pad.key} disabled={!enabled}
              data-active={activeDrums.includes(pad.id)}
              onClick={() => onHit(pad.id)}>
              <kbd>{pad.key}</kbd>
              <span>{pad.label}</span>
            </button>
          ))}
        </div>
      ) : (
        <PianoKeySurface className="trio-keys" label={mode === 'bass' ? 'Upright bass keyboard' : 'Piano keyboard'}
          disabled={!enabled} start={(id, pitch) => onNote(id, mode, pitch)} end={onRelease}
          keys={pitches.map(({ key, name }, offset) => {
            const pitch = startingPitch[mode]+offset
            const label = `${name}${Math.floor(pitch/12)-1}`
            return {
              ...pitchPositions[offset], value: pitch, label: `Play ${label}`, shortcut: key,
              contents: <><span>{label}</span><kbd>{key}</kbd></>,
              active: notes.some(note => note.part === mode && note.pitch === pitch),
            }
          })} />
      )}
    </>
  )
}
