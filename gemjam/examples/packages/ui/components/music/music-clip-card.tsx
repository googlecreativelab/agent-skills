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

import type { MusicUiClip, MusicClipCardProps } from './types'
import { ChatPlusIcon } from '../icons'
import type { ActionMenuItem } from '../menus'
import { PianoRollPreview } from './piano-roll-preview'
import { MusicTransportControls } from './music-transport-controls'

export function MusicClipCard<TClip extends MusicUiClip>({
  clip,
  currentBeat = 0,
  playing = false,
  playbackLoading = false,
  loopEnabled,
  onTogglePlayback,
  onToggleLoop,
  onAddToChat,
  visualization,
}: MusicClipCardProps<TClip>) {
  const actions: ActionMenuItem[] = onAddToChat ? [{
    label: 'Add to chat',
    icon: <ChatPlusIcon />,
    onSelect: () => onAddToChat(clip),
  }] : []

  return (
    <section className="music-response-card" aria-label={`Playable take: ${clip.name}`}>
      <div className="take-heading">
        <h3>{clip.name}</h3>
        <MusicTransportControls
          actions={actions}
          loopEnabled={loopEnabled}
          onToggleLoop={onToggleLoop}
          onTogglePlayback={onTogglePlayback}
          playbackLoading={playbackLoading}
          playing={playing}
        />
      </div>
      {visualization ?? <PianoRollPreview clip={clip} currentBeat={currentBeat} playing={playing} />}
      <div className="take-meta">
        <span>{clip.key ?? 'Key not specified'}</span>
        <span>{clip.bpm} BPM</span>
        <span>{clip.timeSignature.join('/')}</span>
      </div>
    </section>
  )
}
