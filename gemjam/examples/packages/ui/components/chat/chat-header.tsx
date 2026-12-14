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

import type { ReactNode } from 'react'

export function ChatHeader({
  title,
  titleId,
  icon,
  children,
  className = '',
}: {
  title: string
  titleId?: string
  icon?: ReactNode
  children?: ReactNode
  className?: string
}) {
  return (
    <header className={`chat-header ${className}`.trim()}>
      <div>
        {icon ? <span className="chat-product-icon">{icon}</span> : null}
        <h1 id={titleId}>{title}</h1>
      </div>
      {children}
    </header>
  )
}
