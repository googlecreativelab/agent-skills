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

import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'
import { keyboard, keyAt, keysAlongSegment, type Point, type Voice } from '../lib/instrument'
import { voiceFor, type KeyMode } from '../lib/key-mapping'
import type { Vibe } from '../lib/vibes'

type InputOptions = {
  guide: RefObject<HTMLDialogElement | null>
  selection: RefObject<Vibe | null>
  keyMode: RefObject<KeyMode | null>
  press: (id: string, voice: Voice, point?: Point) => Promise<void>
  release: (id: string, cancelled?: boolean) => void
  cancelAll: () => void
}

type Drag = { point: Point; key: string | null; vibe: Vibe | null }

function canvasPoint(event: Pick<MouseEvent, 'clientX' | 'clientY'>, rect: DOMRect): Point {
  return {
    x: (event.clientX - rect.left) / rect.width,
    y: (event.clientY - rect.top) / rect.height,
  }
}

export function usePlaygroundInput({ guide, selection, keyMode, press, release, cancelAll }: InputOptions) {
  const drags = useRef(new Map<number, Drag>())

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.altKey || event.metaKey || event.ctrlKey || guide.current?.open) return
      if (event.target instanceof HTMLElement && event.target.closest('input, textarea, [contenteditable="true"]')) return
      if (event.key === '?') {
        guide.current?.showModal()
        return
      }
      const key = event.key.toLowerCase()
      const voice = keyboard.get(key)
      if (!voice) return
      event.preventDefault()
      void press(event.code, voiceFor(voice, key, selection.current, keyMode.current))
    }
    const up = (event: KeyboardEvent) => release(event.code)
    const blur = () => {
      drags.current.clear()
      cancelAll()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
      blur()
    }
  }, [guide, selection, keyMode, press, release, cancelAll])

  function pointerDown(event: PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const point = canvasPoint(event, rect)
    event.currentTarget.setPointerCapture(event.pointerId)
    const { key, voice } = keyAt(point)
    const vibe = selection.current
    const mode = keyMode.current
    if (mode === 'phrases') drags.current.set(event.pointerId, { point, key, vibe })
    void press(`pointer-${event.pointerId}`, voiceFor(voice, key, vibe, mode), point)
  }

  function pointerMove(event: PointerEvent<HTMLCanvasElement>) {
    const drag = drags.current.get(event.pointerId)
    if (!drag) return
    if (keyMode.current !== 'phrases' || drag.vibe !== selection.current) {
      drags.current.delete(event.pointerId)
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    const id = `pointer-${event.pointerId}`
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? []
    for (const sample of [...samples, event]) {
      const point = canvasPoint(sample, rect)
      for (const { point: hit, pad } of keysAlongSegment(drag.point, point)) {
        const key = pad?.key ?? null
        if (drag.key === key) continue
        release(id)
        drag.key = key
        if (pad) void press(id, voiceFor(pad.voice, pad.key, drag.vibe, 'phrases'), hit)
      }
      drag.point = point
    }
  }

  function finishPointer(event: PointerEvent<HTMLCanvasElement>, cancelled = false) {
    drags.current.delete(event.pointerId)
    release(`pointer-${event.pointerId}`, cancelled)
  }

  return {
    onPointerDown: pointerDown,
    onPointerMove: pointerMove,
    onPointerUp: (event: PointerEvent<HTMLCanvasElement>) => {
      pointerMove(event)
      finishPointer(event)
    },
    onPointerCancel: (event: PointerEvent<HTMLCanvasElement>) => finishPointer(event, true),
    onLostPointerCapture: finishPointer,
  }
}
