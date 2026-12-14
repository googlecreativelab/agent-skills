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

export function ChatPlusIcon(props: IconProps) {
  return (
    <svg {...iconProps} {...props} fill="none" stroke="currentColor">
      <path d="M4 5.5h16v10H11l-4.5 3v-3H4v-10Z" strokeLinejoin="round" strokeWidth="1.7" />
      <path d="M12 8.5v4M10 10.5h4" strokeLinecap="round" strokeWidth="1.7" />
    </svg>
  )
}
