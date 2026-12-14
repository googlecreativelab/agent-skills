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

import { LoopButton, PlayButton } from '../controls'
import { ActionMenu, type ActionMenuItem } from '../menus'

export function MusicTransportControls({
  playing,
  playbackLoading = false,
  loopEnabled,
  onTogglePlayback,
  onToggleLoop,
  actions = [],
}: {
  playing: boolean
  playbackLoading?: boolean
  loopEnabled: boolean
  onTogglePlayback: () => void
  onToggleLoop: () => void
  actions?: ActionMenuItem[]
}) {
  return (
    <div className="take-controls">
      {actions.length ? (
        <ActionMenu
          className="take-more-menu"
          items={actions}
          label="More clip actions"
          menuLabel="Clip actions"
          popoverClassName="take-more-popover"
          triggerClassName="take-more"
        />
      ) : null}
      <LoopButton className="take-loop" enabled={loopEnabled} onClick={onToggleLoop} />
      <PlayButton
        className="take-play"
        disabled={playbackLoading}
        isPlaying={playing}
        onClick={onTogglePlayback}
      />
    </div>
  )
}
