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

import type { PromptAddMenuItem } from './types'
import { useEffect, useRef, useState } from 'react'
import { IconButton } from '../controls'
import { PlusIcon } from '../icons'

export function PromptAddMenu({ items }: { items: PromptAddMenuItem[] }) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOnOutsidePress = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', closeOnOutsidePress)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsidePress)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  return (
    <div className="prompt-add-menu" ref={root}>
      <IconButton
        aria-expanded={open}
        aria-haspopup="menu"
        className="prompt-action prompt-add-trigger"
        label={open ? 'Close add menu' : 'Add to prompt'}
        onClick={() => setOpen((value) => !value)}
      >
        <PlusIcon />
      </IconButton>
      {open ? (
        <div className="prompt-add-popover" role="menu" aria-label="Add to prompt">
          <p>Add</p>
          {items.map((item) => (
            <button
              className="prompt-add-option"
              disabled={item.disabled}
              key={item.label}
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
              role="menuitem"
              type="button"
            >
              <span className="prompt-add-option-icon">{item.icon}</span>
              <span>
                <strong>{item.label}</strong>
                {item.description ? <small>{item.description}</small> : null}
              </span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
