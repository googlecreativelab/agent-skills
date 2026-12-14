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

import type { ReactNode } from 'react'

export type MusicClipCardProps<TClip extends MusicUiClip> = {
  clip: TClip
  currentBeat?: number
  playing?: boolean
  playbackLoading?: boolean
  loopEnabled: boolean
  onTogglePlayback: () => void
  onToggleLoop: () => void
  onAddToChat?: (clip: TClip) => void
  visualization?: ReactNode
}

export type MusicUiNote = {
  id: string
  pitch: number
  startBeat: number
  durationBeats: number
}

export type MusicUiClip = {
  id: string
  name: string
  bpm: number
  timeSignature: [number, number]
  key?: string
  notes: MusicUiNote[]
}

export type PianoKey<T> = {
  value: T
  black: boolean
  position: number
  width: number
  label: string
  contents: ReactNode
  shortcut?: string
  title?: string
  active?: boolean
  sounding?: boolean
  highlight?: boolean
  fill?: string
}
