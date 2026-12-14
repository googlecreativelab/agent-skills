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

import type { ActionMenuProps } from './types'
import { useEffect, useRef, useState } from 'react'
import { IconButton } from '../controls'
import { MoreIcon } from '../icons'

export function ActionMenu({
  items,
  label = 'More actions',
  menuLabel = 'Actions',
  className = '',
  triggerClassName = '',
  popoverClassName = '',
  trigger = <MoreIcon />,
}: ActionMenuProps) {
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
    <div className={`action-menu ${className}`.trim()} ref={root}>
      <IconButton
        aria-expanded={open}
        aria-haspopup="menu"
        className={`action-menu-trigger ${triggerClassName}`.trim()}
        label={label}
        onClick={() => setOpen((value) => !value)}
      >
        {trigger}
      </IconButton>
      {open ? (
        <div className={`action-menu-popover ${popoverClassName}`.trim()} role="menu" aria-label={menuLabel}>
          {items.map((item, index) => (
            <button
              disabled={item.disabled}
              key={`${item.label}-${index}`}
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
              role="menuitem"
              type="button"
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
