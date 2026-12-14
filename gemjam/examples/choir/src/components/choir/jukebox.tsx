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

import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import {
  ChevronRightIcon,
  MidiRecordIcon,
  PauseIcon,
  PlayIcon,
  RewindIcon,
} from '@gemjam/ui'
import { musicClipLength, PianoRollPreview } from '@gemjam/ui/music'
import type { ChoirTrack } from '../../lib/choir/track'
import { choirTracks } from '../../lib/presets'
import { choirSizes, isChoirSize, type ChoirSize } from '../../lib/choir/size'
import type { StageInput } from '../../lib/stage'

type TrackInput = Pick<StageInput, 'prepareTrack' | 'trackTime' | 'playTrackNotes'>

function timestamp(seconds: number) {
  const time = Math.floor(seconds)
  return `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}`
}

export function ChoirJukebox({ ready, stageInput, choirSize, sizeLocked, onChoirSize, interruptRef }: {
  ready: boolean
  choirSize: ChoirSize
  sizeLocked: boolean
  onChoirSize: (size: ChoirSize) => void
  stageInput: RefObject<TrackInput | null>
  interruptRef: RefObject<(() => void) | null>
}) {
  const [tracks, setTracks] = useState(choirTracks)
  const [track, setTrack] = useState(choirTracks[0])
  const [beat, setBeat] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [loading, setLoading] = useState(false)
  const [rollOpen, setRollOpen] = useState(false)
  const picker = useRef<HTMLDivElement>(null)
  const [generationError, setGenerationError] = useState('')
  const [query, setQuery] = useState('')
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const prompt = query.trim()
  const matches = tracks.filter(item => item.name.toLowerCase().includes(prompt.toLowerCase()))
  const duration = musicClipLength(track)
  const playback = useRef({ anchor: 0, offset: 0, notes: null as string | null, request: 0, active: false })

  const pause = useCallback((input: TrackInput | null) => {
    const state = playback.current
    if (!state.active) return
    state.active = false
    state.request++
    setLoading(false)
    setPlaying(false)
    input?.playTrackNotes(null)
  }, [])

  useEffect(() => {
    interruptRef.current = () => pause(stageInput.current)
    return () => { interruptRef.current = null }
  }, [interruptRef, pause, stageInput])

  function seek(position: number) {
    playback.current.offset = position
    playback.current.anchor = stageInput.current?.trackTime() ?? 0
    playback.current.notes = null
    setBeat(position)
  }

  function selectTrack(next: ChoirTrack) {
    pause(stageInput.current)
    seek(0)
    setTrack(next)
  }

  async function togglePlayback() {
    if (playing) return pause(stageInput.current)
    const input = stageInput.current
    if (!input) return
    playback.current.active = true
    const request = ++playback.current.request
    setLoading(true)
    setError('')
    try {
      await input.prepareTrack()
      if (request !== playback.current.request) return
      seek(beat >= duration ? 0 : beat)
      setPlaying(true)
    } catch {
      if (request === playback.current.request) {
        playback.current.active = false
        setError('The voices couldn’t load. Try again.')
      }
    } finally {
      if (request === playback.current.request) setLoading(false)
    }
  }

  useEffect(() => {
    const input = stageInput.current
    if (!playing || !input) return
    let frame: number
    const tick = () => {
      const state = playback.current
      if (!state.active) return
      const position = state.offset + (input.trackTime() - state.anchor) * track.bpm / 60
      if (position >= duration) {
        state.active = false
        setBeat(duration)
        setPlaying(false)
        input.playTrackNotes(null)
        return
      }
      const notes = track.notes.filter(note => note.startBeat <= position && position < note.startBeat + note.durationBeats)
      const signature = notes.map(note => note.id).join(',')
      if (state.notes !== signature) {
        state.notes = signature
        input.playTrackNotes(notes)
      }
      setBeat(position)
      frame = requestAnimationFrame(tick)
    }
    // Reserve the voices for the track even if it starts with a rest.
    if (playback.current.notes === null) input.playTrackNotes([])
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [duration, playing, stageInput, track])

  function chooseTrack(item: ChoirTrack) {
    selectTrack(item)
    setQuery('')
    setGenerationError('')
    picker.current?.hidePopover()
  }

  async function generateTrack() {
    if (generating) return
    setGenerating(true)
    setGenerationError('')
    try {
      const response = await fetch('/api/jukebox', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ choirSize, prompt: prompt || 'Surprise me with a short, distinctive four-part choir arrangement.' }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error)
      setTracks(previous => [...previous, data.track])
      selectTrack(data.track)
      setQuery('')
      picker.current?.hidePopover()
    } catch (failure) {
      setGenerationError(failure instanceof Error ? failure.message : 'Couldn’t generate a track.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="jukebox">
      <button type="button" className="studio-button" popoverTarget="choir-jukebox" disabled={!ready}>Jukebox</button>
      <div id="choir-jukebox" className="studio-panel jukebox-panel" popover="auto" aria-label="Choir Jukebox">
        <div className="jukebox-toolbar">
          <button type="button" className="studio-button jukebox-track-picker" popoverTarget="jukebox-tracks"
            aria-label={`Choose track, current track: ${track.name}`} title={track.name}>
            <span>{track.name}</span><ChevronRightIcon />
          </button>
          <div className="jukebox-transport">
            <button type="button" className="studio-button studio-icon-button" aria-label="Restart track" title="Restart track" onClick={() => seek(0)}>
              <RewindIcon />
            </button>
            <button type="button" className="studio-button studio-icon-button jukebox-play" aria-label={playing ? 'Pause track' : 'Play track'}
              title={playing ? 'Pause track' : 'Play track'} disabled={loading} onClick={togglePlayback}>
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
            <button type="button" className="studio-button studio-icon-button" aria-label="Piano roll" title="Piano roll"
              aria-expanded={rollOpen} aria-controls="jukebox-roll" onClick={() => setRollOpen(!rollOpen)}>
              <MidiRecordIcon />
            </button>
          </div>
          <select className="jukebox-size" aria-label="Jukebox choir size" value={choirSize} disabled={sizeLocked}
            onChange={event => {
              const size = Number(event.currentTarget.value)
              if (isChoirSize(size)) onChoirSize(size)
            }}>
            {choirSizes.map(size => <option value={size} key={size}>{size} singers</option>)}
          </select>
          <div className="jukebox-timeline">
            <span>{timestamp(beat * 60 / track.bpm)}</span>
            <input type="range" aria-label="Playback position" min={0} max={duration} step="any" value={beat}
              aria-valuetext={timestamp(beat * 60 / track.bpm)} onChange={event => seek(event.currentTarget.valueAsNumber)} />
            <span>{timestamp(duration * 60 / track.bpm)}</span>
          </div>
        </div>
        <div id="jukebox-tracks" ref={picker} className="studio-panel jukebox-track-menu" popover="auto"
          aria-label="Choose or arrange a choir track">
          <form onSubmit={event => { event.preventDefault(); void generateTrack() }}>
            <input className="jukebox-track-search" aria-label="Search tracks or describe a new one"
              value={query} onChange={event => {
                setQuery(event.currentTarget.value)
                setGenerationError('')
              }} onKeyDown={event => {
                if (event.key === 'Enter' && !event.nativeEvent.isComposing && prompt && matches.length) {
                  event.preventDefault()
                  chooseTrack(matches[0])
                }
              }} maxLength={500} placeholder="Search tracks or describe a new one" autoFocus />
            <div className="jukebox-track-list" role="group" aria-label="Matching tracks">
              {matches.map(item => (
                <button key={item.id} type="button" aria-current={item.id === track.id ? 'true' : undefined}
                  onClick={() => chooseTrack(item)}>
                  {item.name}
                </button>
              ))}
              {!matches.length && <p role="status">No matching tracks.</p>}
            </div>
            <button type="submit" className="studio-button jukebox-gemini" disabled={generating}>
              {generating ? 'Arranging…' : 'Arrange with Gemini'}
            </button>
            {generationError && <p role="alert">{generationError}</p>}
          </form>
        </div>
        {error && <p role="alert">{error}</p>}
        <div id="jukebox-roll" className="jukebox-disclosure jukebox-roll" data-open={rollOpen} inert={!rollOpen}>
          <div className="jukebox-disclosure-inner">
            <PianoRollPreview clip={track} currentBeat={beat} playing={playing} />
          </div>
        </div>
      </div>
    </div>
  )
}
