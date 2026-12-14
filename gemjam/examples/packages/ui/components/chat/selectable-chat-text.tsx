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

import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'
import { QuoteIcon } from '../icons'

export function SelectableChatText({
  children,
  onAddToChat,
}: {
  children: ReactNode
  onAddToChat: (text: string) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [selection, setSelection] = useState<{ text: string; left: number; top: number } | null>(null)

  const captureSelection = useCallback(() => {
    const nativeSelection = window.getSelection()
    if (!nativeSelection || nativeSelection.isCollapsed || !nativeSelection.rangeCount || !root.current) {
      setSelection(null)
      return
    }
    const range = nativeSelection.getRangeAt(0)
    if (!root.current.contains(range.commonAncestorContainer)) {
      setSelection(null)
      return
    }
    const text = nativeSelection.toString().replace(/\s+/g, ' ').trim().slice(0, 600)
    if (!text) {
      setSelection(null)
      return
    }
    const rangeRect = range.getBoundingClientRect()
    const rootRect = root.current.getBoundingClientRect()
    setSelection({
      text,
      left: Math.max(68, Math.min(rootRect.width - 68, rangeRect.left - rootRect.left + rangeRect.width / 2)),
      top: rangeRect.bottom - rootRect.top + 8,
    })
  }, [])

  useEffect(() => {
    document.addEventListener('selectionchange', captureSelection)
    return () => document.removeEventListener('selectionchange', captureSelection)
  }, [captureSelection])

  useEffect(() => {
    if (!selection) return
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setSelection(null)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [selection])

  return (
    <div className="selectable-chat-text" onMouseUp={captureSelection} onTouchEnd={captureSelection} ref={root}>
      {children}
      {selection ? (
        <button
          className="selection-add-to-chat"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onAddToChat(selection.text)
            window.getSelection()?.removeAllRanges()
            setSelection(null)
          }}
          style={{ '--selection-left': `${selection.left}px`, '--selection-top': `${selection.top}px` } as CSSProperties}
          type="button"
        >
          <QuoteIcon />
          <span>Add to chat</span>
        </button>
      ) : null}
    </div>
  )
}
