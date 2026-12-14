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

import type { PromptBarProps } from './types'
import { type ChangeEvent, type FormEvent, useRef } from 'react'
import { IconButton } from '../controls'
import { MicrophoneIcon, PlusIcon, SendIcon } from '../icons'

export function PromptBar({
  value,
  placeholder = 'Ask about the music...',
  disabled = false,
  submitting = false,
  accept,
  onValueChange,
  onSubmit,
  onFiles,
  onVoiceInput,
  startActions,
  attachment,
  allowEmptySubmit = false,
}: PromptBarProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const canSubmit = (value.trim().length > 0 || allowEmptySubmit) && !disabled && !submitting

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (canSubmit) onSubmit(value.trim())
  }

  const filesChanged = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) onFiles?.(event.target.files)
    event.target.value = ''
  }

  return (
    <form className="prompt-bar" onSubmit={submit} data-submitting={submitting}>
      {attachment ? <div className="prompt-attachment">{attachment}</div> : null}
      <textarea
        aria-label="Message"
        className="prompt-input"
        disabled={disabled}
        onInput={(event) => onValueChange(event.currentTarget.value)}
        placeholder={placeholder}
        rows={2}
        value={value}
      />
      <div className="prompt-toolbar">
        {startActions}
        {onFiles ? (
          <>
            <input
              ref={fileInput}
              className="visually-hidden"
              type="file"
              accept={accept}
              multiple
              onChange={filesChanged}
              tabIndex={-1}
            />
            <IconButton
              className="prompt-action"
              label="Add attachment"
              onClick={() => fileInput.current?.click()}
            >
              <PlusIcon />
            </IconButton>
          </>
        ) : null}
        <span className="prompt-spacer" />
        {onVoiceInput ? (
          <IconButton className="prompt-action" label="Use microphone" onClick={onVoiceInput}>
            <MicrophoneIcon />
          </IconButton>
        ) : null}
        <IconButton
          className="prompt-send"
          disabled={!canSubmit}
          label={submitting ? 'Sending message' : 'Send message'}
          type="submit"
        >
          <SendIcon />
        </IconButton>
      </div>
    </form>
  )
}
