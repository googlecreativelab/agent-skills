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

import { useCallback, useEffect, useRef, useState, type PointerEventHandler } from 'react'
import { DrumAudio } from '../lib/audio/drums'
import { createTrioScene } from '../lib/stage/scene'
import { PitchedAudio } from '../lib/audio/pitched'
import { pitches, startingPitch, type Part, type PitchedPart } from '../lib/trio/parts'
import { startTrioPlayback, type TrioTrack } from '../lib/audio/transport'
import { jukeboxTracks } from '../lib/presets'
import { decodeDrumMidi, pads, type Drum } from '../lib/trio/drums'

import type { PlaybackState } from '../components/jazz-trio/types'

type TrioScene = ReturnType<typeof createTrioScene>
type HeldNote = { part: PitchedPart; pitch: number }
const allOn = { piano: true,bass: true,drums: true }
export function useJazzTrio() {
  const host = useRef<HTMLDivElement>(null)
  const stageTap = useRef<{ id: number; x: number; y: number } | null>(null)
  const scene = useRef<TrioScene | null>(null)
  const audio = useRef<DrumAudio | null>(null)
  const pitchedAudio = useRef<PitchedAudio | null>(null)
  const playback = useRef<ReturnType<typeof startTrioPlayback> | null>(null)
  const playbackRequest = useRef({ version: 0 })
  const [songState, setSongState] = useState<PlaybackState>('idle')
  const [tracks, setTracks] = useState(jukeboxTracks)
  const [trackId, setTrackId] = useState(jukeboxTracks[0].id)
  const [jukeboxBeat, setJukeboxBeat] = useState(0)
  const getBeat = useCallback(() => playback.current?.getBeat() ?? 0, [])
  const held = useRef(new Map<string,HeldNote>())
  const selected = useRef<Part>('drums')
  const available = useRef<Record<Part,boolean>>(allOn)
  const [mode, setMode] = useState<Part>('drums')
  const [enabled, setEnabled] = useState(allOn)
  const [notes, setNotes] = useState<HeldNote[]>([])
  const midi = useRef<MIDIAccess | null>(null)
  const midiInputs = useRef<MIDIInput[]>([])
  const activeTimers = useRef(new Map<Drum, number>())
  const pedalPosition = useRef(0)
  const connected = useRef(false)
  const [loading, setLoading] = useState(true)
  const [active, setActive] = useState<Drum[]>([])
  const [midiState, setMidiState] = useState('Connect MIDI')
  const [midiPending, setMidiPending] = useState(false)
  const [showNoteLabels, setShowNoteLabels] = useState(true)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    if (!host.current) return
    let current: TrioScene | undefined
    let disposed = false
    connected.current = true
    try {
      current = createTrioScene(host.current, () => audio.current?.time ?? 0)
      scene.current = current
      const alive = current
      void current.ready.catch(() => {
        if (scene.current === alive) setNotice('Some instruments couldn’t load in 3D. You can still play them.')
      }).finally(() => {
        if (scene.current === alive) setLoading(false)
      })
    } catch {
      queueMicrotask(() => {
        if (disposed) return
        setLoading(false)
        setNotice('3D is unavailable in this browser. You can still play the instruments.')
      })
    }
    const pending = playbackRequest.current
    const timers = activeTimers.current
    const heldNotes = held.current
    return () => {
      disposed = true
      connected.current = false
      pending.version++
      playback.current?.stop()
      playback.current = null
      current?.dispose()
      scene.current = null
      audio.current?.dispose()
      audio.current = null
      pitchedAudio.current = null
      heldNotes.clear()
      if (midi.current) midi.current.onstatechange = null
      midi.current = null
      for (const input of midiInputs.current) input.onmidimessage = null
      midiInputs.current = []
      for (const timer of timers.values()) window.clearTimeout(timer)
      timers.clear()
    }
  }, [])

  useEffect(() => {
    scene.current?.setNoteLabelsEnabled(showNoteLabels)
  }, [showNoteLabels])

  const hit = useCallback(async (drum: Drum, velocity = .82) => {
    if (!available.current.drums) return
    try {
      const engine = audio.current ??= new DrumAudio()
      await Promise.all([engine.ready(), engine.prepare(drum === 'openHat' ? ['openHat','closedHat'] : [drum])])
      if (audio.current !== engine || !available.current.drums) return
      const played = drum === 'openHat' && pedalPosition.current >= .5 ? 'closedHat' : drum
      const time = engine.trigger(played,velocity)
      scene.current?.hit(played,time,velocity)
      const label = pads.find(pad => pad.id === played)?.label
      if (label) scene.current?.showLiveNote(played,label,Math.max(0,time-engine.time))
      if (!activeTimers.current.has(drum)) setActive(current => [...current,drum])
      window.clearTimeout(activeTimers.current.get(drum))
      activeTimers.current.set(drum,window.setTimeout(() => {
        activeTimers.current.delete(drum)
        setActive(current => current.filter(item => item !== drum))
      }, 155))
    } catch {
      if (connected.current) setNotice('Audio couldn’t start. Try pressing a pad again.')
    }
  }, [])

  const release = useCallback((id: string) => {
    const key = held.current.get(id)
    if (!key) return
    held.current.delete(id)
    pitchedAudio.current?.release(id)
    scene.current?.note(key.part,id,key.pitch,0,false)
    setNotes([...held.current.values()])
  }, [])

  const playNote = useCallback(async (id: string, part: PitchedPart, pitch: number, velocity = .82) => {
    if (!available.current[part]) return
    release(id)
    const key = {part,pitch}
    held.current.set(id,key)
    setNotes([...held.current.values()])
    try {
      const engine = audio.current ??= new DrumAudio()
      const player = pitchedAudio.current ??= new PitchedAudio(engine.context)
      await engine.ready()
      if (held.current.get(id) !== key) return
      const started = await player.play(id,part,pitch,velocity)
      if (started && held.current.get(id) === key) {
        scene.current?.note(part,id,pitch,velocity,true)
        scene.current?.showLiveNote(part,`${pitches[pitch%12].name}${Math.floor(pitch/12)-1}`)
      }
    } catch {
      if (held.current.get(id) !== key) return
      release(id)
      setNotice('The instrument sample couldn’t play. Try another note.')
    }
  }, [release])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey ||
        (event.target instanceof HTMLElement &&
          (event.target.matches('input, textarea, select') || event.target.isContentEditable))) return
      const part = selected.current
      const key = event.key.toUpperCase()
      if (part === 'drums') {
        const pad = pads.find(item => item.key === key)
        if (!pad) return
        event.preventDefault()
        void hit(pad.id)
        return
      }
      const offset = pitches.findIndex(item => item.key === key)
      if (offset < 0) return
      event.preventDefault()
      void playNote(`qwerty-${event.code}`,part,startingPitch[part]+offset)
    }
    function onRelease(event: KeyboardEvent) { release(`qwerty-${event.code}`) }
    function onBlur() {
      for (const id of held.current.keys()) {
        if (!id.startsWith('midi-')) release(id)
      }
    }
    window.addEventListener('keydown',onKey)
    window.addEventListener('keyup',onRelease)
    window.addEventListener('blur',onBlur)
    return () => {
      window.removeEventListener('keydown',onKey)
      window.removeEventListener('keyup',onRelease)
      window.removeEventListener('blur',onBlur)
    }
  }, [hit,playNote,release])

  function choosePart(part: Part) {
    selected.current = part
    setMode(part)
    for (const id of held.current.keys()) release(id)
    if (part !== 'drums' && available.current[part]) {
      try {
        const engine = audio.current ??= new DrumAudio()
        const player = pitchedAudio.current ??= new PitchedAudio(engine.context)
        void Promise.all([engine.ready(),player.prepare(part)]).catch(() => undefined)
      } catch {
        setNotice('Audio is unavailable in this browser.')
      }
    }
  }

  function stopSong() {
    playbackRequest.current.version++
    playback.current?.stop()
    playback.current = null
    setSongState('idle')
  }

  async function playSong(track: TrioTrack, options: {
    include?: readonly Part[]
    loop?: boolean
    startBeat?: number
  } = {}) {
    stopSong()
    const request = playbackRequest.current.version
    setSongState('loading')
    setNotice('')
    try {
      const engine = audio.current ??= new DrumAudio()
      const player = pitchedAudio.current ??= new PitchedAudio(engine.context)
      await Promise.all([engine.ready(),player.prepare('piano'),player.prepare('bass'),engine.prepare()])
      if (request !== playbackRequest.current.version) return
      playback.current = startTrioPlayback(engine,player,available.current,{
        hit: (...args) => scene.current?.hit(...args),
        note: (...args) => scene.current?.note(...args),
      },() => {
        playback.current = null
        setSongState('idle')
        setJukeboxBeat(0)
      }, { track, ...options })
      setSongState('playing')
    } catch {
      if (request !== playbackRequest.current.version) return
      setSongState('idle')
      setNotice('The trio couldn’t load. Try playing the tune again.')
    }
  }

  const jukeboxTrack = tracks.find(item => item.id === trackId) ?? jukeboxTracks[0]
  const jukeboxState = songState

  function pickTrack(id: string) {
    if (id === trackId) return
    stopSong()
    setTrackId(id)
    setJukeboxBeat(0)
  }

  function toggleJukebox() {
    if (jukeboxState !== 'idle') {
      if (jukeboxState === 'playing') setJukeboxBeat(getBeat())
      stopSong()
      return
    }
    const startBeat = jukeboxBeat >= jukeboxTrack.beats ? 0 : jukeboxBeat
    setJukeboxBeat(startBeat)
    void playSong(jukeboxTrack, { startBeat })
  }

  function seekJukebox(beat: number) {
    setJukeboxBeat(beat)
    if (jukeboxState === 'idle') return
    if (beat >= jukeboxTrack.beats) {
      stopSong()
      return
    }
    void playSong(jukeboxTrack, { startBeat: beat })
  }

  function togglePart(part: Part) {
    const on = !available.current[part]
    available.current = { ...available.current,[part]:on }
    setEnabled(available.current)
    scene.current?.setEnabled(part,on)
    playback.current?.setEnabled(part,on)
    if (part === 'drums') audio.current?.mute(!on)
    if (!on) {
      for (const [id,note] of held.current) if (note.part === part) release(id)
    }
  }

  async function connectMidi() {
    if (!navigator.requestMIDIAccess) {
      setNotice('This browser doesn’t support Web MIDI. Use the pads or open the preview in Chrome.')
      return
    }
    setMidiPending(true)
    try {
      const engine = audio.current ??= new DrumAudio()
      const [access] = await Promise.all([navigator.requestMIDIAccess(),engine.ready()])
      if (audio.current !== engine) return
      if (midi.current) midi.current.onstatechange = null
      midi.current = access
      const onMessage = (event: MIDIMessageEvent, device: string) => {
        if (!event.data || event.data.length < 3) return
        const [status,pitch,velocity] = event.data
        const part = selected.current
        const command = status & 0xf0
        const channel = status & 0xf
        const id = `midi-${device}:${channel}:${pitch}`
        if (command === 0x80 || (command === 0x90 && velocity === 0)) {
          release(id)
          return
        }
        if (part !== 'drums' && channel !== 9) {
          const inRange = part === 'piano' ? pitch >= 48 && pitch <= 84 : pitch >= 24 && pitch <= 60
          if (command === 0x90 && inRange) void playNote(id,part,pitch,velocity/127)
          return
        }
        const input = decodeDrumMidi(event.data)
        if (input?.type === 'hit') void hit(input.drum,input.velocity)
        if (input?.type === 'pedal') {
          if (pedalPosition.current < .5 && input.closed >= .5) engine.choke()
          pedalPosition.current = input.closed
          scene.current?.pedal(input.closed)
        }
      }
      const bindInputs = () => {
        const next = [...access.inputs.values()].filter(input => input.state === 'connected')
        for (const input of midiInputs.current) {
          input.onmidimessage = null
          if (!next.includes(input)) {
            for (const id of held.current.keys()) if (id.startsWith(`midi-${input.id}:`)) release(id)
          }
        }
        midiInputs.current = next
        for (const input of next) input.onmidimessage = event => onMessage(event,input.id)
        const count = midiInputs.current.length
        setMidiState(count === 1 ? 'MIDI connected' : count > 1 ? `${count} MIDI inputs` : 'Waiting for MIDI')
        setNotice(count ? '' : 'Connect a MIDI controller, then play the instrument.')
        if (!count) {
          pedalPosition.current = 0
          scene.current?.pedal(0)
        }
      }
      bindInputs()
      access.onstatechange = bindInputs
    } catch {
      if (connected.current) setNotice('MIDI couldn’t connect. You can still play with the pads or your keyboard.')
    } finally {
      if (connected.current) setMidiPending(false)
    }
  }

  function addTrack(track: TrioTrack, select: boolean) {
    setTracks(current => [...current, track])
    if (select) pickTrack(track.id)
  }

  const onStagePointerDown: PointerEventHandler<HTMLDivElement> = event => {
    stageTap.current = event.isPrimary && event.button === 0
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null
  }
  const onStagePointerMove: PointerEventHandler<HTMLDivElement> = event => {
    const tap = stageTap.current
    if (tap && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 5) stageTap.current = null
  }
  const onStagePointerCancel = () => { stageTap.current = null }
  const onStagePointerUp: PointerEventHandler<HTMLDivElement> = event => {
    const tap = stageTap.current
    stageTap.current = null
    if (tap?.id !== event.pointerId || Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 5) return
    const part = scene.current?.pickInstrument(event.clientX, event.clientY)
    if (part && part !== selected.current) choosePart(part)
  }

  return {
    host, tracks, trackId, jukeboxBeat, getBeat,
    mode, enabled, notes, loading, active,
    midiState, midiPending, showNoteLabels, setShowNoteLabels, notice,
    hit, release, playNote, choosePart, jukeboxState,
    pickTrack, addTrack, toggleJukebox, seekJukebox, togglePart, connectMidi,
    stagePointerHandlers: {
      onPointerDown: onStagePointerDown,
      onPointerMove: onStagePointerMove,
      onPointerCancel: onStagePointerCancel,
      onPointerUp: onStagePointerUp,
    },
  }
}
