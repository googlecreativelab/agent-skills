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

import { SettingsIcon } from '@gemjam/ui'

import { choirSizeNames, choirSizes, isChoirSize, type ChoirSize } from '../../lib/choir/size'

export function StudioControls({ doubling, onDoubling, lessonActive, choirSize, onChoirSize, sizeLocked, ready }: {
  choirSize: ChoirSize
  onChoirSize: (size: ChoirSize) => void
  sizeLocked: boolean
  ready: boolean
  doubling: boolean
  onDoubling: (enabled: boolean) => void
  lessonActive: boolean
}) {
  return (
    <>
      <button type="button" className="studio-button studio-icon-button" popoverTarget="tenor-studio"
        aria-label="Settings" title="Settings">
        <SettingsIcon />
      </button>
      <div id="tenor-studio" className="studio-panel" popover="auto" aria-labelledby="tenor-studio-title">
        <h2 id="tenor-studio-title">Settings</h2>
        <fieldset>
          <legend>Ensemble</legend>
          <label className="choir-size-setting">
            Choir size
            <select value={choirSize} disabled={!ready || sizeLocked} onChange={event => {
              const size = Number(event.currentTarget.value)
              if (isChoirSize(size)) onChoirSize(size)
            }}>
              {choirSizes.map(size => <option value={size} key={size}>{choirSizeNames[size]} · {size} singers</option>)}
            </select>
          </label>
          {sizeLocked && <p>The lesson sets the size for each step.</p>}
        </fieldset>
        <fieldset>
          <legend>Playback</legend>
          <label className="doubling-toggle">
            <input type="checkbox" checked={doubling} disabled={lessonActive}
              onChange={event => onDoubling(event.currentTarget.checked)} />
            Octave doubling
          </label>
          <p>{lessonActive ? 'The lesson sets octave doubling for each step.' : 'A spare singer can repeat a held chord note an octave higher or lower.'}</p>
        </fieldset>
      </div>
    </>
  )
}
