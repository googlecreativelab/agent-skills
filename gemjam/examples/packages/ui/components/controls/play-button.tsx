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

import type { PlayButtonProps } from './types'
import { PlayIcon } from '../icons/play-icon'
import { StopIcon } from '../icons/stop-icon'
import { IconButton } from './icon-button'

export function PlayButton({ isPlaying, ...props }: PlayButtonProps) {
  return (
    <IconButton label={isPlaying ? 'Stop phrase' : 'Play phrase'} {...props}>
      {isPlaying ? <StopIcon /> : <PlayIcon />}
    </IconButton>
  )
}
