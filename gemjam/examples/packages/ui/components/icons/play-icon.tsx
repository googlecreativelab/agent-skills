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

export function PlayIcon(props: IconProps) {
  return (
    <svg {...iconProps} {...props} fill="currentColor">
      <path d="M8 5.4v13.2c0 .78.85 1.26 1.52.86l10.3-6.6a1 1 0 0 0 0-1.72l-10.3-6.6A1 1 0 0 0 8 5.4Z" />
    </svg>
  )
}
