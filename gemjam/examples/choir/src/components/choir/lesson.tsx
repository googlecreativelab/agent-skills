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

import { lessons, type LessonPosition, type LessonStep } from '../../lib/choir/lessons'

export function ChoirLesson({ position, singerCount, onStep, onListen }: {
  position: LessonPosition
  singerCount: number
  onStep: (position: LessonPosition | null) => void
  onListen: (notes: number[], nextChord?: number[]) => void
}) {
  const { id, index } = position
  const { title, overview, steps } = lessons[id]
  if (index === null) {
    return (
      <section className="choir-lesson" aria-label={title + ' lesson'}>
        <div className="lesson-heading">
          <span>Lesson overview</span>
          <button type="button" onClick={() => onStep(null)}>Close</button>
        </div>
        <h2>{title}</h2>
        <p>{overview}</p>
        <div className="lesson-actions">
          <button type="button" className="lesson-next" onClick={() => onStep({ id, index: 0 })}>Start lesson</button>
        </div>
      </section>
    )
  }
  const step: LessonStep = steps[index]
  const last = index === steps.length - 1
  const canListen = singerCount >= (step.doubling ? 4 : step.notes.length)
  return (
    <section className="choir-lesson" aria-label={title + ' lesson'}>
      <div className="lesson-heading">
        <div>{title}<span>{index + 1} of {steps.length}</span></div>
        <button type="button" onClick={() => onStep(null)}>Close</button>
      </div>
      <h2>{step.title}</h2>
      <p aria-live="polite">{step.hint}</p>
      {!canListen && <p>{step.doubling ? 'Put all four singers on stage for this voicing.' : 'Put one section on stage for each note in this step.'}</p>}
      <div className="lesson-actions">
        <button type="button" className="lesson-listen" onClick={() => onListen(step.notes, step.choirSize ? [48, 55, 65, 69] : undefined)} disabled={!canListen}>Listen</button>
        <button type="button" onClick={() => onStep({ id, index: index === 0 ? null : index - 1 })}>Back</button>
        <button type="button" className="lesson-next" onClick={() => onStep(last ? null : { id, index: index + 1 })}>
          {last ? 'Finish' : 'Next'}
        </button>
      </div>
    </section>
  )
}
