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

import { useEffect, useMemo, useRef, useState } from 'react'
import type { MusicalClip } from '@/lib/music'
import { buildScore } from '@/lib/notation/score'

export function SheetMusic({ clip, currentBeat, playing, onAudition }: {
  clip: MusicalClip
  currentBeat: number
  playing: boolean
  onAudition: (pitches: number[]) => void
}) {
  const host = useRef<HTMLDivElement>(null)
  const audition = useRef(onAudition)
  const [error, setError] = useState('')
  const score = useMemo(() => {
    try { return buildScore(clip) } catch { return null }
  }, [clip])

  useEffect(() => { audition.current = onAudition }, [onAudition])

  useEffect(() => {
    const element = host.current
    if (!element || !score) return
    let cancelled = false
    void import('@/lib/notation/render-score').then(({ renderScore }) => {
      if (cancelled) return
      renderScore(element, score, pitches => audition.current(pitches))
      setError('')
    }).catch(error => {
      console.error('[sheet-music]', error)
      if (!cancelled) setError('The score couldn’t be displayed. You can still use the piano roll.')
    })
    return () => { cancelled = true; element.replaceChildren() }
  }, [score])

  useEffect(() => {
    host.current?.querySelectorAll<SVGElement>('[data-score-start]').forEach(element => {
      element.classList.toggle('score-note-active', playing && currentBeat >= Number(element.dataset.scoreStart) && currentBeat < Number(element.dataset.scoreEnd))
    })
  }, [currentBeat, playing])

  return (
    <div className="sheet-music">
      <div className="sheet-music-scroll" aria-label={`Sheet music: ${clip.name}`} ref={host} />
      {error || !score ? <p role="status">{error || 'Sheet music is unavailable for this time signature.'}</p> : (
        <p>Notation rounded to sixteenth notes. Select a note to hear it.{score.truncated ? ' Showing the first 32 bars.' : ''}</p>
      )}
    </div>
  )
}
