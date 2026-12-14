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

import type { TextAnnotation } from './types'
import { CloseIcon, QuoteIcon } from '../icons'
import { IconButton } from '../controls'

export function TextAnnotationAttachment({
  annotation,
  onRemove,
}: {
  annotation: TextAnnotation
  onRemove?: () => void
}) {
  return (
    <div className="text-annotation-attachment">
      <span className="text-annotation-icon"><QuoteIcon /></span>
      <span className="text-annotation-copy">
        <strong>{annotation.sourceLabel ?? 'Selected text'}</strong>
        <small>{annotation.text}</small>
      </span>
      {onRemove ? (
        <IconButton className="text-annotation-remove" label="Remove text annotation" onClick={onRemove}>
          <CloseIcon />
        </IconButton>
      ) : null}
    </div>
  )
}
