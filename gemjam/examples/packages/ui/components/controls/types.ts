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

import type { ButtonHTMLAttributes, ReactNode } from 'react'

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  label: string
  children: ReactNode
}

export type LoopButtonProps = Omit<IconButtonProps, 'children' | 'label'> & {
  enabled: boolean
}

export type PlayButtonProps = Omit<IconButtonProps, 'children' | 'label'> & {
  isPlaying: boolean
}

export type ResetButtonProps = ButtonHTMLAttributes<HTMLButtonElement>
