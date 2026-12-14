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

import { lessons, type LessonId } from '../../lib/choir/lessons'

export function LearnPicker({ disabled, active, onSelect }: {
  disabled: boolean
  active?: LessonId
  onSelect: (id: LessonId) => void
}) {
  return (
    <>
      <button type="button" className="studio-button" disabled={disabled} popoverTarget="choir-learn">Learn</button>
      <div id="choir-learn" className="studio-panel lesson-picker" popover="auto" aria-labelledby="choir-learn-title">
        <h2 id="choir-learn-title">Choir lessons</h2>
        {(Object.keys(lessons) as LessonId[]).map(id => (
          <button key={id} type="button" aria-current={active === id ? 'true' : undefined}
            onClick={event => {
              event.currentTarget.closest<HTMLElement>('[popover]')?.hidePopover()
              onSelect(id)
            }}>
            <strong>{lessons[id].title}</strong>
            <span>{lessons[id].description}</span>
          </button>
        ))}
      </div>
    </>
  )
}
