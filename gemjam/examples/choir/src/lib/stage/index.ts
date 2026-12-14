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

import type { ChoirSize } from '../choir/size'
import { ChoirAudio } from '../audio/engine'
import { createChoirScene } from './scene'
import type { ChoirNote } from '../choir/track'
import { singerOrder, singers, voiceChord, type Ensemble, type Placement, type Singer, type Voicing } from '../choir/singers'
import { makeSpace } from './layout'
import { keyboardPitch } from '../keyboard-pitch'

export const initialEnsemble: Ensemble = Object.fromEntries(
  singerOrder.map(singer => [singer, { x: singers[singer].position, z: 0 }]),
)
export type StageInput = {
  start: (id: string, pitch: number) => void
  end: (id: string) => void
  place: (singer: Singer, point: Placement) => void
  remove: (singer: Singer) => void
  resetPositions: () => void
  setChoirSize: (size: ChoirSize) => void
  refreshVoicing: () => void
  listen: (notes: number[], nextChord?: number[]) => void
  stopListening: () => void
  prepareTrack: () => Promise<void>
  trackTime: () => number
  playTrackNotes: (notes: ChoirNote[] | null) => void
}

type StageCallbacks = {
  setEnsemble: (ensemble: Ensemble) => void
  setHeld: (pitches: number[]) => void
  setSounding: (voicing: Voicing) => void
  setReady: (ready: boolean) => void
  setError: (error: string) => void
  isDoubling: () => boolean
  onLiveInput: () => void
}

export function createChoirStage(host: HTMLDivElement, {
  setEnsemble, setHeld, setSounding, setReady, setError, isDoubling, onLiveInput,
}: StageCallbacks) {
  const audio = new ChoirAudio()
  let placed = initialEnsemble
  let voicing: Voicing = {}
  let disposed = false
  let allSingersLoaded = false
  const scene = createChoirScene(host, audio, () => placed, place)

  void scene.loaded.then(loaded => {
    if (disposed) return
    allSingersLoaded = loaded
    if (loaded) setReady(true)
    else setError('A singer couldn’t load. Reload to try again.')
  })

  const inputs = new Map<string, number>()
  let demoNotes: number[] = []
  let demoTimer: ReturnType<typeof setTimeout> | undefined
  let trackNotes: ChoirNote[] | null = null
  const updateVoicing = (fadeOut?: number) => {
    const pitches = demoNotes.length ? demoNotes : [...new Set(inputs.values())]
    const soundingNotes = trackNotes?.filter(note => placed[note.singer])
    voicing = soundingNotes
      ? Object.fromEntries(soundingNotes.map(note => [note.singer, note.pitch]))
      : voiceChord(placed, pitches, voicing, isDoubling())
    const noteIds = soundingNotes && Object.fromEntries(soundingNotes.map(note => [note.singer, note.id]))
    setHeld(soundingNotes?.map(note => note.pitch) ?? pitches)
    setSounding(voicing)
    setError('')
    void audio.play(voicing, placed, noteIds, fadeOut).catch(() => {
      if (!disposed) setError('A voice couldn’t start. Try playing again.')
    })
  }
  const start = (id: string, pitch: number) => {
    if (!allSingersLoaded || inputs.get(id) === pitch) return
    clearTimeout(demoTimer)
    demoNotes = []
    inputs.set(id, pitch)
    onLiveInput()
    updateVoicing()
  }
  const end = (id: string) => { if (inputs.delete(id)) updateVoicing() }
  function place(singer: Singer, point: Placement, reference = placed) {
    const existed = !!placed[singer]
    placed = makeSpace(reference, singer, point)
    if (!existed) {
      const position = placed[singer]!
      scene.positionSinger(singer, position)
      setEnsemble(placed)
      updateVoicing()
    }
  }
  const input: StageInput = {
    start, end, place,
    refreshVoicing: updateVoicing,
    setChoirSize: size => {
      scene.setChoirSize(size)
      audio.setChoirSize(size)
    },
    prepareTrack: () => audio.prepare(),
    trackTime: () => audio.time,
    playTrackNotes: notes => {
      clearTimeout(demoTimer)
      demoNotes = []
      trackNotes = notes
      updateVoicing()
    },
    listen: (notes, nextChord) => {
      clearTimeout(demoTimer)
      demoNotes = notes
      updateVoicing()
      const finishPreview = () => {
        demoNotes = []
        updateVoicing(.7)
      }
      if (nextChord) {
        demoTimer = setTimeout(() => {
          demoNotes = nextChord
          updateVoicing()
          demoTimer = setTimeout(finishPreview, 1600)
        }, 1600)
      } else {
        demoTimer = setTimeout(finishPreview, 2800)
      }
    },
    stopListening: () => {
      clearTimeout(demoTimer)
      demoNotes = []
      updateVoicing()
    },
    resetPositions: () => {
      scene.cancelDrag()
      const active = singerOrder.filter(singer => placed[singer])
      placed = Object.fromEntries(active.map(singer => [
        singer, { x: active.length === 1 ? 0 : singers[singer].position, z: 0 },
      ]))
      setEnsemble(placed)
    },
    remove: singer => {
      const remaining = { ...placed }
      delete remaining[singer]
      placed = remaining
      setEnsemble(placed)
      updateVoicing()
    },
  }

  const keyDown = (event: KeyboardEvent) => {
    const pitch = keyboardPitch[event.code]
    if (pitch === undefined || event.metaKey || event.ctrlKey || event.altKey ||
      (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]'))) return
    event.preventDefault()
    if (!event.repeat) start(event.code, pitch)
  }
  const keyUp = (event: KeyboardEvent) => end(event.code)
  const blur = () => { inputs.clear(); input.stopListening() }
  window.addEventListener('keydown', keyDown)
  window.addEventListener('keyup', keyUp)
  window.addEventListener('blur', blur)
  return {
    input,
    dispose() {
      disposed = true
      clearTimeout(demoTimer)
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('keyup', keyUp)
      window.removeEventListener('blur', blur)
      scene.dispose()
      audio.dispose()
    },
  }
}
