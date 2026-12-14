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

import type { IconProps } from './types'
import { iconProps } from './icon-props'

export function MidiRecordIcon(props: IconProps) {
  return (
    <svg {...iconProps} {...props} fill="none" stroke="currentColor">
      <path d="M4 7.5h16v9H4z" strokeLinejoin="round" strokeWidth="1.7" />
      <path d="M7 7.5v5.7h2.5V7.5M12 7.5v5.7h2.5V7.5M17 7.5v5.7" strokeWidth="1.5" />
    </svg>
  )
}
