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

export function SettingsIcon(props: IconProps) {
  return (
    <svg {...iconProps} {...props} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
      <path d="M9.5 4.5 10 2.5h4l.5 2 2 .9 1.8-.9 2.8 2.8-.9 1.8.8 2 2 .5v4l-2 .5-.8 2 .9 1.8-2.8 2.8-1.8-.9-2 .8-.5 2h-4l-.5-2-2-.8-1.8.9-2.8-2.8.9-1.8-.8-2-2-.5v-4l2-.5.8-2-.9-1.8 2.8-2.8 1.8.9z" transform="translate(1 .1) scale(.9)" />
      <circle cx="12" cy="12.3" r="3" />
    </svg>
  )
}
