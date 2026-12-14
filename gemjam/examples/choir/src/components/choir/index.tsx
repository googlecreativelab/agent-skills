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

import { useEffect, useRef, useState } from 'react'
import { ResetIcon } from '@gemjam/ui'
import { StudioControls } from './studio-controls'
import { createChoirStage, initialEnsemble, type StageInput } from '../../lib/stage'
import { pitchName, singerOrder, singers, type Voicing } from '../../lib/choir/singers'
import type { ChoirSize } from '../../lib/choir/size'
import { ChoirJukebox } from './jukebox'
import { ChoirKeys } from './keys'
import { ChoirLesson } from './lesson'
import { LearnPicker } from './learn-picker'
import { getLessonStep, type LessonPosition } from '../../lib/choir/lessons'

export default function Choir() {
  const stage = useRef<HTMLDivElement>(null)
  const [held, setHeld] = useState<number[]>([])
  const [ensemble, setEnsemble] = useState(initialEnsemble)
  const [sounding, setSounding] = useState<Voicing>({})
  const [ready, setReady] = useState(false)
  const [error, setError] = useState('')
  const [choirSize, setChoirSize] = useState<ChoirSize>(4)
  const [octaveDoubling, setOctaveDoubling] = useState(true)
  const [lessonPosition, setLessonPosition] = useState<LessonPosition | null>(null)
  const doublingMode = useRef(octaveDoubling)
  const input = useRef<StageInput>(null)
  const interruptJukebox = useRef<(() => void) | null>(null)
  const lessonStep = getLessonStep(lessonPosition)
  const stageSize = lessonStep ? lessonStep.choirSize ?? 4 : choirSize

  function changeChoirSize(size: ChoirSize) {
    setChoirSize(size)
    input.current?.setChoirSize(size)
  }

  function changeLesson(position: LessonPosition | null) {
    const step = getLessonStep(position)
    doublingMode.current = step ? step.doubling ?? false : octaveDoubling
    setLessonPosition(position)
    input.current?.stopListening?.()
    input.current?.setChoirSize(step ? step.choirSize ?? 4 : choirSize)
  }

  useEffect(() => {
    const host = stage.current
    if (!host) return
    let choir: ReturnType<typeof createChoirStage>
    try {
      choir = createChoirStage(host, {
        setEnsemble, setHeld, setSounding, setReady, setError,
        isDoubling: () => doublingMode.current,
        onLiveInput: () => interruptJukebox.current?.(),
      })
    } catch {
      const report = requestAnimationFrame(() => setError('This browser couldn’t start the 3D preview.'))
      return () => cancelAnimationFrame(report)
    }

    input.current = choir.input
    return () => {
      input.current = null
      choir.dispose()
    }
  }, [])

  return (
    <main className="study">
      <header>
        <div><h1>Puppet Choir</h1><p>Conduct your own choir.</p></div>
        <ChoirJukebox ready={ready} choirSize={stageSize} sizeLocked={!!lessonStep}
          onChoirSize={changeChoirSize} stageInput={input} interruptRef={interruptJukebox} />
        <div className="study-actions">
          <LearnPicker disabled={!ready} active={lessonPosition?.id}
            onSelect={id => changeLesson({ id, index: null })} />
          <button type="button" className="studio-button studio-icon-button" aria-label="Reset positions" title="Reset positions"
            disabled={!ready || !Object.keys(ensemble).length} onClick={() => input.current?.resetPositions?.()}>
            <ResetIcon />
          </button>
          <StudioControls choirSize={stageSize} sizeLocked={!!lessonStep}
            ready={ready} onChoirSize={changeChoirSize} doubling={lessonStep ? lessonStep.doubling ?? false : octaveDoubling}
            lessonActive={!!lessonStep} onDoubling={enabled => {
              setOctaveDoubling(enabled)
              doublingMode.current = enabled
              input.current?.refreshVoicing?.()
            }} />
        </div>
      </header>
      <div className="stage-layout">
        <div ref={stage} className="stage" role="img" aria-label="Stage for placing and moving wooden singers" />
        <div className="singer-tray" data-revealed={ready || !!error} role="group" aria-label={stageSize === 4 ? "Singers" : "Voice sections"}>
          {singerOrder.map(singer => {
            const onStage = !!ensemble[singer]
            const pitch = sounding[singer]
            return (
              <button key={singer} type="button" draggable={ready} disabled={!ready}
                aria-pressed={onStage} aria-label={`${onStage ? 'Remove' : 'Add'} ${singers[singer].label}`}
                onDragStart={event => event.dataTransfer.setData('application/x-choir-singer', singer)}
                onClick={() => onStage ? input.current?.remove(singer) :
                  input.current?.place(singer, { x: singers[singer].position, z: 0 })}>
                <span className="singer-dot" style={{ background: singers[singer].color }} />
                {singers[singer].label}
                <span className="singer-pitch">{pitch !== undefined ? pitchName(pitch) : onStage ? (stageSize > 4 ? `${stageSize / 4} on stage` : 'On stage') : '+'}</span>
              </button>
            )
          })}
        </div>
        {lessonPosition && <ChoirLesson position={lessonPosition} singerCount={Object.keys(ensemble).length}
          onStep={changeLesson} onListen={(notes, nextChord) => input.current?.listen(notes, nextChord)} />}
      </div>
      <div className="controls">
        <ChoirKeys ensemble={ensemble} held={held} sounding={sounding} highlights={lessonStep?.highlights ?? lessonStep?.notes} disabled={!ready}
          start={(id, pitch) => input.current?.start(id, pitch)} end={id => input.current?.end(id)} />
        <p role="status">{error || (ready ? 'Hold Z + C + B for C major. Drag singers to move them.' : 'Loading singers…')}</p>
      </div>
    </main>
  )
}
