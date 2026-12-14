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

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronRightIcon,
  MidiRecordIcon,
  PauseIcon,
  PlayIcon,
  RewindIcon,
  StopIcon,
} from '@gemjam/ui'
import { PianoRollPreview } from '@gemjam/ui/music'
import type { TrioTrack } from '../../lib/audio/transport'

import type { PlaybackState } from './types'

const secondsLabel = (seconds: number) =>
  `${Math.floor(seconds/60)}:${String(Math.floor(seconds)%60).padStart(2,'0')}`

export function TrioJukebox({ tracks, selected, state, getBeat, restingBeat, onSeek, onSelect, onGenerated, onToggle }: {
  tracks: readonly TrioTrack[]
  selected: string
  state: PlaybackState
  getBeat: () => number
  restingBeat: number
  onSeek: (beat: number) => void
  onSelect: (id: string) => void
  onGenerated: (track: TrioTrack, select: boolean) => void
  onToggle: () => void
}) {
  const [open, setOpen] = useState(false)
  const [showRoll, setShowRoll] = useState(false)
  const [beat, setBeat] = useState(0)
  const [query, setQuery] = useState('')
  const [generating, setGenerating] = useState(false)
  const [generationError, setGenerationError] = useState('')
  const picker = useRef<HTMLDivElement>(null)
  const clip = tracks.find(item => item.id === selected) ?? tracks[0]
  const prompt = query.trim()
  const matches = tracks.filter(track => track.name.toLowerCase().includes(prompt.toLowerCase()))

  function closePicker() {
    setQuery('')
    setGenerationError('')
    if (picker.current?.matches(':popover-open')) picker.current.hidePopover()
  }

  async function generateTrack() {
    if (generating) return
    setGenerating(true)
    setGenerationError('')
    try {
      const response = await fetch('/api/jukebox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt || 'Surprise me with an original short jazz trio.' }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? 'Couldn’t generate a track.')
      const select = !!picker.current?.matches(':popover-open')
      onGenerated(data.track, select)
      if (select) {
        setBeat(0)
        closePicker()
      }
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : 'Couldn’t generate a track.')
    } finally {
      setGenerating(false)
    }
  }
  const roll = useMemo(() => ({ ...clip, notes: clip.notes.filter(note => note.channel !== 9) }), [clip])

  useEffect(() => {
    if (!open || state !== 'playing') return
    let frame: number
    let previous = -1
    function update() {
      const next = Math.floor(getBeat()*24)/24
      if (next !== previous) {
        previous = next
        setBeat(next)
      }
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [open,state,getBeat])

  const position = state === 'playing' ? beat : restingBeat

  return (
    <div className="jukebox-anchor">
      <button className="panel-trigger jukebox-trigger" type="button" popoverTarget="trio-jukebox">Jukebox</button>
      <div className="trio-panel jukebox-panel" id="trio-jukebox" popover="auto"
        aria-label="Jukebox" onToggle={event => setOpen(event.currentTarget.matches(':popover-open'))}>
        <div className="jukebox-toolbar">
          <button type="button" className="jukebox-track-picker" popoverTarget="trio-jukebox-tracks"
            aria-label={`Choose track, current track: ${clip.name}`}>
            <span>{clip.name}</span><ChevronRightIcon />
          </button>
          <div className="jukebox-transport">
            <button className="icon-control" type="button" aria-label="Restart track" title="Restart track"
              onClick={() => onSeek(0)}><RewindIcon /></button>
            <button className="trio-primary icon-control jukebox-play" type="button"
              aria-label={state === 'loading' ? 'Cancel loading' : state === 'playing' ? 'Pause track' : `Play ${clip.name}`}
              title={state === 'loading' ? 'Cancel loading' : state === 'playing' ? 'Pause track' : 'Play track'}
              onClick={onToggle}>
              {state === 'playing' ? <PauseIcon /> : state === 'loading' ? <StopIcon /> : <PlayIcon />}
            </button>
            <button className="icon-control" type="button" aria-label="Piano roll" title="Piano roll"
              aria-expanded={showRoll} aria-controls="trio-piano-roll"
              onClick={() => setShowRoll(!showRoll)}><MidiRecordIcon /></button>
          </div>
          <div className="jukebox-timeline">
            <span>{secondsLabel(position*60/clip.bpm)}</span>
            <input type="range" aria-label="Playback position" min={0} max={clip.beats} step="any" value={position}
              aria-valuetext={secondsLabel(position*60/clip.bpm)} onChange={event => {
                const next = event.currentTarget.valueAsNumber
                setBeat(next)
                onSeek(next)
              }} />
            <span>{secondsLabel(clip.beats*60/clip.bpm)}</span>
          </div>
        </div>
        <div ref={picker} id="trio-jukebox-tracks" className="trio-panel jukebox-track-menu" popover="auto" aria-label="Choose or arrange a track">
          <form onSubmit={event => { event.preventDefault(); void generateTrack() }}>
            <input className="jukebox-track-search" aria-label="Search tracks or describe a new one" autoFocus
              value={query} onChange={event => { setQuery(event.currentTarget.value); setGenerationError('') }}
              maxLength={500} placeholder="Search tracks or describe a new one" />
            <div className="jukebox-track-list" role="group" aria-label="Matching tracks">
              {matches.map(item => (
                <button key={item.id} type="button" aria-current={item.id === selected ? 'true' : undefined}
                  onClick={() => { onSelect(item.id); closePicker() }}>{item.name}</button>
              ))}
              {!matches.length && <p role="status">No matching tracks.</p>}
            </div>
            <button type="submit" disabled={generating}>{generating ? 'Arranging…' : 'Arrange with Gemini'}</button>
            {generationError && <p role="alert">{generationError}</p>}
          </form>
        </div>
        <div id="trio-piano-roll" hidden={!showRoll}>
          {showRoll && <PianoRollPreview clip={roll} currentBeat={position} playing={state === 'playing'} />}
        </div>
      </div>
    </div>
  )
}
