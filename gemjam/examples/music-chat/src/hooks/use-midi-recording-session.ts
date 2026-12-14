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

import { useMemo, useState } from 'react'
import type { MusicalClip } from '@/lib/music'
import { useMidiRecorder } from '@/lib/midi-recorder'
import { useMusicEngine } from '@/lib/music-engine'

export function useMidiRecordingSession({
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
  const engine = useMusicEngine()
  const [panelOpen, setPanelOpen] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const recorder = useMidiRecorder({
    bpm,
    timeSignature,
    inputEnabled: panelOpen,
    onNoteOn: (pitch, velocity) => { void engine.attackNote(pitch, velocity) },
    onNoteOff: engine.releaseNote,
    onCaptured: (nextClip) => onClipChange(nextClip),
  })
  const active = recorder.phase !== 'idle'
  const playing = Boolean(clip && engine.activeClipId === clip.id && engine.status === 'playing')
  const playbackLoading = Boolean(clip && engine.activeClipId === clip.id && engine.status === 'loading')
  const displayBeat = active
    ? recorder.recordingBeat
    : playing
      ? engine.currentBeat
      : Math.max(recorder.recordingBeat, ...(clip?.notes.map((note) => note.startBeat + note.durationBeats) ?? [0]))
  const panelClip = useMemo<MusicalClip>(() => ({
    id: clip?.id ?? 'midi-recording-preview',
    name: clip?.name ?? 'My MIDI take',
    bpm,
    timeSignature,
    notes: active ? recorder.previewNotes : clip?.notes ?? recorder.previewNotes,
  }), [active, bpm, clip, recorder.previewNotes, timeSignature])

  const beginRecording = () => {
    engine.stop()
    setConfirmDiscard(false)
    setPanelOpen(true)
    void recorder.start()
  }

  const openRecorder = () => {
    engine.stop()
    setConfirmDiscard(false)
    setPanelOpen(true)
  }

  const discard = () => {
    if (clip && engine.activeClipId === clip.id) engine.stop()
    onClipChange(null)
    setConfirmDiscard(false)
    setPanelOpen(false)
  }

  const togglePlayback = async (target: MusicalClip) => {
    if (engine.activeClipId === target.id) engine.stop()
    else await engine.play(target)
  }

  const updateClip = (nextClip: MusicalClip) => {
    if (clip && engine.activeClipId === clip.id) engine.stop()
    onClipChange(nextClip)
  }

  const closePanel = () => {
    if (active) recorder.stop()
    setPanelOpen(false)
  }

  return {
    panelOpen, setPanelOpen, confirmDiscard, setConfirmDiscard,
    recorder, active, playing, playbackLoading, displayBeat, panelClip,
    beginRecording, openRecorder, discard, updateClip, closePanel,
    togglePlayback: () => { void togglePlayback(panelClip) },
  }
}
