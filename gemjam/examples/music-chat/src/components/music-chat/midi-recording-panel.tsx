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

import { useEffect, useState } from 'react'
import { CloseIcon, IconButton, PlayButton, ResetIcon, StopIcon, TrashIcon } from '@gemjam/ui'
import type { MusicalClip } from '@/lib/music'
import { MidiEditorRoll } from './midi-editor-roll'

function pitchName(pitch: number) {
  const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
  return `${names[pitch % 12]}${Math.floor(pitch / 12) - 1}`
}

function formatTime(beats: number, bpm: number) {
  const seconds = Math.max(0, Math.floor((beats * 60) / bpm))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

export function MidiRecordingPanel({
  clip,
  phase,
  currentBeat,
  countInBeat,
  error,
  onClose,
  onRecord,
  onStop,
  onClipChange,
  playing,
  playbackLoading,
  onTogglePlayback,
  activeInputPitches,
}: {
  clip: MusicalClip
  phase: 'idle' | 'connecting' | 'countin' | 'recording'
  currentBeat: number
  countInBeat: number
  error: string | null
  onClose: () => void
  onRecord: () => void
  onStop: () => void
  onClipChange: (clip: MusicalClip) => void
  playing: boolean
  playbackLoading: boolean
  onTogglePlayback: () => void
  activeInputPitches: number[]
}) {
  const [selectedNoteIds, setSelectedNoteIds] = useState<string[]>([])
  const active = phase !== 'idle'
  const totalBeats = clip.timeSignature[0] * 4
  const selectedNotes = clip.notes.filter((note) => selectedNoteIds.includes(note.id))
  const selected = selectedNotes.length === 1 ? selectedNotes[0] : null
  const status = phase === 'countin'
    ? `Count in · ${countInBeat}`
    : phase === 'recording'
      ? 'Recording'
      : phase === 'connecting'
        ? 'Preparing recorder'
        : clip.notes.length
          ? 'MIDI take ready'
          : 'Ready to record'

  const changeNotes = (updates: Array<{ id: string; pitch?: number; startBeat?: number; durationBeats?: number }>) => {
    const byId = new Map(updates.map((update) => [update.id, update]))
    onClipChange({
      ...clip,
      notes: clip.notes.map((note) => byId.has(note.id) ? { ...note, ...byId.get(note.id) } : note),
    })
  }

  const removeSelected = () => {
    if (!selectedNoteIds.length || selectedNoteIds.length >= clip.notes.length) return
    onClipChange({ ...clip, notes: clip.notes.filter((note) => !selectedNoteIds.includes(note.id)) })
    setSelectedNoteIds([])
  }

  useEffect(() => {
    const removeWithKeyboard = (event: KeyboardEvent) => {
      if (active || !selectedNoteIds.length || selectedNoteIds.length >= clip.notes.length || (event.key !== 'Backspace' && event.key !== 'Delete')) return
      const target = event.target
      if (target instanceof HTMLElement && (target.closest('input, textarea') || target.isContentEditable)) return
      event.preventDefault()
      onClipChange({ ...clip, notes: clip.notes.filter((note) => !selectedNoteIds.includes(note.id)) })
      setSelectedNoteIds([])
    }
    window.addEventListener('keydown', removeWithKeyboard)
    return () => window.removeEventListener('keydown', removeWithKeyboard)
  }, [active, clip, onClipChange, selectedNoteIds])

  return (
    <section className="midi-recording-panel" data-phase={phase} data-playing={playing} aria-label="MIDI recording editor">
      <header className="midi-recording-header">
        <div className="midi-recording-status">
          <span className="midi-recording-dot" aria-hidden="true" />
          <div><strong>{status}</strong><span>{formatTime(currentBeat, clip.bpm)} / {formatTime(totalBeats, clip.bpm)}</span></div>
        </div>
        <div className="midi-recording-actions">
          {!active && clip.notes.length ? (
            <PlayButton
              className="midi-editor-play"
              disabled={playbackLoading}
              isPlaying={playing}
              onClick={onTogglePlayback}
            />
          ) : null}
          {active ? (
            <button className="midi-stop-button" onClick={onStop} type="button"><StopIcon /><span>Stop</span></button>
          ) : (
            <button className="midi-record-again" onClick={onRecord} type="button"><ResetIcon /><span>{clip.notes.length ? 'Record again' : 'Record'}</span></button>
          )}
          <IconButton className="midi-panel-close" label="Close MIDI editor" onClick={onClose}><CloseIcon /></IconButton>
        </div>
      </header>
      <MidiEditorRoll
        activeInputPitches={activeInputPitches}
        clip={clip}
        currentBeat={currentBeat}
        followLatest={active}
        onChangeNotes={changeNotes}
        onSelectionChange={setSelectedNoteIds}
        playing={playing}
        selectedNoteIds={selectedNoteIds}
        totalBeats={totalBeats}
      />
      <footer className="midi-recording-footer">
        <span>{error ?? (active ? 'Play a MIDI keyboard or use the Z–M keys.' : selectedNotes.length > 1 ? `${selectedNotes.length} notes selected · drag any selected note to move the group` : selected ? `${pitchName(selected.pitch)} selected · drag to move, drag its right edge to resize` : 'Drag empty space to select notes, then drag the selection to move it.')}</span>
        <div className="midi-note-tools" aria-label="Selected note controls">
          <IconButton
            className="midi-note-delete"
            disabled={!selectedNotes.length || selectedNoteIds.length >= clip.notes.length}
            label="Delete selected notes"
            onClick={removeSelected}
            tabIndex={!active && selectedNotes.length ? 0 : -1}
          >
            <TrashIcon />
          </IconButton>
        </div>
      </footer>
    </section>
  )
}
