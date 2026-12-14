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

import { CloseIcon, IconButton, MidiRecordIcon } from '@gemjam/ui'
import type { MusicalClip } from '@/lib/music'
import { useMidiRecordingSession } from '@/hooks/use-midi-recording-session'
import { MidiRecordingPanel } from './midi-recording-panel'

export function useMidiPromptRecorder({
  bpm,
  timeSignature,
  clip,
  onClipChange,
}: {
  bpm: number
  timeSignature: [number, number]
  clip: MusicalClip | null
  onClipChange: (clip: MusicalClip | null) => void
}) {
  const {
    panelOpen, setPanelOpen, confirmDiscard, setConfirmDiscard,
    recorder, active, playing, playbackLoading, displayBeat, panelClip,
    beginRecording, openRecorder, discard, updateClip, closePanel, togglePlayback,
  } = useMidiRecordingSession({ bpm, timeSignature, clip, onClipChange })

  return {
    menuItem: {
      label: clip ? 'Record another MIDI take' : 'Record MIDI',
      description: 'Play a MIDI keyboard or use the Z–M keys',
      icon: <MidiRecordIcon />,
      disabled: active,
      onSelect: openRecorder,
    },
    panel: panelOpen ? (
      <MidiRecordingPanel
        activeInputPitches={recorder.activePitches}
        clip={panelClip}
        countInBeat={recorder.countInBeat}
        currentBeat={displayBeat}
        error={clip ? null : recorder.error}
        onClipChange={updateClip}
        onClose={closePanel}
        onRecord={beginRecording}
        onStop={recorder.stop}
        onTogglePlayback={togglePlayback}
        phase={recorder.phase}
        playbackLoading={playbackLoading}
        playing={playing}
      />
    ) : null,
    attachment: clip ? (
      <div className="midi-prompt-capture" data-confirming={confirmDiscard}>
        {confirmDiscard ? (
          <>
            <div><strong>Discard this MIDI take?</strong><span>This cannot be undone.</span></div>
            <div className="midi-discard-actions">
              <button onClick={() => setConfirmDiscard(false)} type="button">Keep</button>
              <button onClick={discard} type="button">Discard</button>
            </div>
          </>
        ) : (
          <>
            <button className="midi-attachment-open" onClick={() => setPanelOpen(true)} type="button">
              <span className="midi-capture-mark" aria-hidden="true" />
              <span><strong>MIDI take attached</strong><small>{clip.bpm} BPM · {clip.timeSignature[0] * 4} beats</small></span>
            </button>
            <IconButton className="midi-capture-remove" label="Remove MIDI take" onClick={() => setConfirmDiscard(true)}><CloseIcon /></IconButton>
          </>
        )}
      </div>
    ) : null,
    active,
    openEditor: openRecorder,
    dismissPanel: () => setPanelOpen(false),
  }
}
