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

import { SettingsIcon } from '@gemjam/ui'

export function TrioSettings({ midiLabel, midiPending, onMidi, showNoteLabels, onShowNoteLabelsChange }: {
  midiLabel: string
  midiPending: boolean
  onMidi: () => void
  showNoteLabels: boolean
  onShowNoteLabelsChange: (show: boolean) => void
}) {
  return (
    <>
      <button className="panel-trigger icon-control" type="button" popoverTarget="trio-settings" aria-label="Settings"><SettingsIcon /></button>
      <div className="trio-panel settings-panel" id="trio-settings" popover="auto" aria-labelledby="trio-settings-title">
        <h2 id="trio-settings-title">Settings</h2>
        <label className="note-label-setting">
          <input type="checkbox" checked={showNoteLabels}
            onChange={event => onShowNoteLabelsChange(event.currentTarget.checked)} />
          Show note labels
        </label>
        <button type="button" onClick={onMidi} disabled={midiPending}>{midiPending ? 'Connecting…' : midiLabel}</button>
      </div>
    </>
  )
}
