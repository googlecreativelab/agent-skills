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

import type { PianoKey } from './types'
import type { CSSProperties } from 'react'

export function PianoKeySurface<T extends number | string>({ keys, label, className = '', disabled, start, end }: {
  keys: readonly PianoKey<T>[]
  label: string
  className?: string
  disabled?: boolean
  start: (id: string, value: T) => void
  end: (id: string) => void
}) {
  return (
    <div className={`piano-key-surface ${className}`} role="group" aria-label={label}>
      {keys.map(key => {
        const keyboardId = `key-${key.value}`
        return (
          <button key={key.value} type="button" className={key.black ? 'black-key' : 'white-key'}
            style={{ left: `${key.position}%`, width: `${key.width}%`, '--piano-key-fill': key.fill } as CSSProperties}
            disabled={disabled} aria-label={key.label} aria-keyshortcuts={key.shortcut}
            aria-pressed={!!key.active} data-active={key.active} data-highlight={key.highlight} data-sounding={key.sounding}
            title={key.title}
            onPointerDown={event => {
              if (event.button !== 0) return
              event.currentTarget.setPointerCapture(event.pointerId)
              start(`pointer-${event.pointerId}`, key.value)
            }}
            onLostPointerCapture={event => end(`pointer-${event.pointerId}`)}
            onKeyDown={event => {
              if (event.key !== ' ' && event.key !== 'Enter') return
              event.preventDefault()
              if (!event.repeat) start(keyboardId, key.value)
            }}
            onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') end(keyboardId) }}
            onBlur={() => end(keyboardId)}
            onClick={event => {
              if (event.detail !== 0) return
              const id = `virtual-${key.value}`
              start(id, key.value)
              window.setTimeout(() => end(id), 220)
            }}>
            {key.contents}
          </button>
        )
      })}
    </div>
  )
}
