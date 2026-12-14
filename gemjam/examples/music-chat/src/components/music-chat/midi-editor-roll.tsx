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

import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { MusicalClip, MusicalNote } from '@/lib/music'
import { KEYBOARD_SHORTCUTS } from '@/lib/midi-recorder'

const BLACK_PITCH_CLASSES = new Set([1, 3, 6, 8, 10])

function pitchName(pitch: number) {
  const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
  return `${names[pitch % 12]}${Math.floor(pitch / 12) - 1}`
}

export function MidiEditorRoll({
  clip,
  currentBeat,
  totalBeats,
  selectedNoteIds,
  onSelectionChange,
  onChangeNotes,
  playing,
  followLatest,
  activeInputPitches,
}: {
  clip: MusicalClip
  currentBeat: number
  totalBeats: number
  selectedNoteIds: string[]
  onSelectionChange: (ids: string[]) => void
  onChangeNotes: (updates: Array<{ id: string; pitch?: number; startBeat?: number; durationBeats?: number }>) => void
  playing: boolean
  followLatest: boolean
  activeInputPitches: number[]
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [marquee, setMarquee] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  const selectedSet = useMemo(() => new Set(selectedNoteIds), [selectedNoteIds])
  const activeInputSet = useMemo(() => new Set(activeInputPitches), [activeInputPitches])
  const pitches = clip.notes.map((note) => note.pitch)
  let minimum = pitches.length ? Math.max(0, Math.min(...pitches) - 2) : 57
  let maximum = pitches.length ? Math.min(127, Math.max(...pitches) + 2) : 75
  const minimumRows = 15
  const missingRows = Math.max(0, minimumRows - (maximum - minimum + 1))
  minimum = Math.max(0, minimum - Math.ceil(missingRows / 2))
  maximum = Math.min(127, maximum + Math.floor(missingRows / 2))
  if (maximum - minimum + 1 < minimumRows) {
    if (minimum === 0) maximum = Math.min(127, minimumRows - 1)
    else minimum = Math.max(0, maximum - minimumRows + 1)
  }
  const rows = maximum - minimum + 1
  const rowHeight = 12
  const contentHeight = rows * rowHeight

  const beginNoteDrag = (event: ReactPointerEvent<HTMLElement>, note: MusicalNote, resizing: boolean) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const dragTarget = event.currentTarget
    dragTarget.setPointerCapture(event.pointerId)
    const additive = event.shiftKey || event.metaKey || event.ctrlKey
    let dragIds: string[]
    if (additive) {
      dragIds = selectedSet.has(note.id)
        ? selectedNoteIds.filter((id) => id !== note.id)
        : [...selectedNoteIds, note.id]
      onSelectionChange(dragIds)
      if (!dragIds.includes(note.id)) return
    } else if (selectedSet.has(note.id) && !resizing) {
      dragIds = selectedNoteIds
    } else {
      dragIds = [note.id]
      onSelectionChange(dragIds)
    }
    const noteElement = event.currentTarget.closest('.midi-editor-note')
    const timeline = noteElement?.parentElement
    if (!timeline) return
    const rect = timeline.getBoundingClientRect()
    const startX = event.clientX
    const startY = event.clientY
    const originals = clip.notes.filter((candidate) => dragIds.includes(candidate.id))
    const move = (moveEvent: PointerEvent) => {
      const rawBeatDelta = Math.round((((moveEvent.clientX - startX) / rect.width) * totalBeats) * 4) / 4
      if (resizing) {
        onChangeNotes([{
          id: note.id,
          durationBeats: Math.max(0.25, Math.min(totalBeats - note.startBeat, note.durationBeats + rawBeatDelta)),
        }])
        return
      }
      const rawPitchDelta = -Math.round((moveEvent.clientY - startY) / rowHeight)
      const beatDelta = Math.max(
        -Math.min(...originals.map((candidate) => candidate.startBeat)),
        Math.min(rawBeatDelta, totalBeats - Math.max(...originals.map((candidate) => candidate.startBeat + candidate.durationBeats))),
      )
      const pitchDelta = Math.max(
        -Math.min(...originals.map((candidate) => candidate.pitch)),
        Math.min(rawPitchDelta, 127 - Math.max(...originals.map((candidate) => candidate.pitch))),
      )
      onChangeNotes(originals.map((candidate) => ({
        id: candidate.id,
        pitch: candidate.pitch + pitchDelta,
        startBeat: candidate.startBeat + beatDelta,
      })))
    }
    const end = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      if (dragTarget.hasPointerCapture(event.pointerId)) dragTarget.releasePointerCapture(event.pointerId)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
  }

  const beginMarquee = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest('.midi-editor-note')) return
    event.preventDefault()
    const timeline = event.currentTarget
    const rect = timeline.getBoundingClientRect()
    const startX = Math.max(rect.left, Math.min(rect.right, event.clientX))
    const startY = Math.max(rect.top, Math.min(rect.bottom, event.clientY))
    const pointerId = event.pointerId
    timeline.setPointerCapture(pointerId)
    const update = (clientX: number, clientY: number) => {
      const x = Math.max(rect.left, Math.min(rect.right, clientX))
      const y = Math.max(rect.top, Math.min(rect.bottom, clientY))
      setMarquee({
        left: Math.min(startX, x) - rect.left,
        top: Math.min(startY, y) - rect.top,
        width: Math.abs(x - startX),
        height: Math.abs(y - startY),
      })
    }
    const move = (moveEvent: PointerEvent) => update(moveEvent.clientX, moveEvent.clientY)
    const end = (endEvent: PointerEvent) => {
      const endX = Math.max(rect.left, Math.min(rect.right, endEvent.clientX))
      const endY = Math.max(rect.top, Math.min(rect.bottom, endEvent.clientY))
      const selectionRect = {
        left: Math.min(startX, endX),
        right: Math.max(startX, endX),
        top: Math.min(startY, endY),
        bottom: Math.max(startY, endY),
      }
      const moved = Math.abs(endX - startX) > 3 || Math.abs(endY - startY) > 3
      const hits = moved
        ? Array.from(timeline.querySelectorAll<HTMLElement>('.midi-editor-note'))
            .filter((element) => {
              const noteRect = element.getBoundingClientRect()
              return noteRect.right >= selectionRect.left && noteRect.left <= selectionRect.right
                && noteRect.bottom >= selectionRect.top && noteRect.top <= selectionRect.bottom
            })
            .map((element) => element.dataset.noteId)
            .filter((id): id is string => Boolean(id))
        : []
      const additive = event.shiftKey || event.metaKey || event.ctrlKey
      onSelectionChange(additive ? [...new Set([...selectedNoteIds, ...hits])] : hits)
      setMarquee(null)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', end)
      if (timeline.hasPointerCapture(pointerId)) timeline.releasePointerCapture(pointerId)
    }
    update(startX, startY)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
  }

  useEffect(() => {
    if (!followLatest) return
    const latest = clip.notes.at(-1)
    const element = scroller.current
    if (!element || !latest) return
    const noteY = (maximum - latest.pitch + 0.5) * rowHeight
    const target = Math.max(0, noteY - element.clientHeight / 2)
    if (Math.abs(element.scrollTop - target) > element.clientHeight * 0.4) element.scrollTo({ top: target, behavior: 'smooth' })
  }, [clip.notes, followLatest, maximum])

  return (
    <div className="midi-editor-roll" ref={scroller} aria-label="Recorded MIDI piano roll">
      <div
        className="midi-editor-roll-content"
        style={{
          '--recording-row-height': `${rowHeight}px`,
          height: `${contentHeight}px`,
        } as CSSProperties}
      >
        <div className="midi-editor-keys" aria-hidden="true">
          {Array.from({ length: rows }, (_, index) => {
            const pitch = maximum - index
            const black = BLACK_PITCH_CLASSES.has(pitch % 12)
            return (
              <span
                className="midi-editor-key"
                data-active={activeInputSet.has(pitch)}
                data-black={black}
                key={pitch}
                style={{ top: `${index * rowHeight}px`, height: `${rowHeight}px` }}
              >
                {pitch % 12 === 0 ? <small>{pitchName(pitch)}</small> : null}
                {KEYBOARD_SHORTCUTS[pitch] ? <kbd>{KEYBOARD_SHORTCUTS[pitch]}</kbd> : null}
              </span>
            )
          })}
        </div>
        <div className="midi-editor-timeline" onPointerDown={beginMarquee}>
          <div className="midi-editor-grid" />
          {clip.notes.map((note) => (
            <button
              aria-label={`${pitchName(note.pitch)}, beat ${(note.startBeat + 1).toFixed(2)}`}
              aria-pressed={selectedSet.has(note.id)}
              className="midi-editor-note"
              data-active={playing && currentBeat >= note.startBeat && currentBeat < note.startBeat + note.durationBeats}
              data-note-id={note.id}
              key={note.id}
              onClick={(event) => { if (event.detail === 0) onSelectionChange([note.id]) }}
              onPointerDown={(event) => beginNoteDrag(event, note, false)}
              style={{
                left: `${(note.startBeat / totalBeats) * 100}%`,
                top: `${(maximum - note.pitch) * rowHeight + 1}px`,
                width: `${Math.max(0.8, (note.durationBeats / totalBeats) * 100)}%`,
                height: `${rowHeight - 2}px`,
              }}
              type="button"
            >
              <span
                className="midi-note-resize-handle"
                aria-hidden="true"
                onPointerDown={(event) => beginNoteDrag(event, note, true)}
              />
            </button>
          ))}
          {marquee ? <span className="midi-selection-marquee" style={marquee} /> : null}
          <span className="midi-editor-playhead" style={{ left: `${Math.min(100, (currentBeat / totalBeats) * 100)}%` }} />
        </div>
      </div>
    </div>
  )
}
