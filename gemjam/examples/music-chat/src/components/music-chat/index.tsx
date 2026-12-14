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

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ChatMessage,
  ChatHeader,
  ChatThread,
  PromptAddMenu,
  PromptAttachmentStack,
  PromptBar,
  SelectableChatText,
  StarterPromptChips,
  SuggestedActionChips,
  TextAnnotationAttachment,
  ThinkingIndicator,
  type TextAnnotation,
  AppFrame,
  Workspace,
} from '@gemjam/ui'

import { ClipCard } from './clip-card'
import { useMidiPromptRecorder } from './midi-prompt-recorder'
import { supportedSuggestedAction, type MusicalClip, type MusicResponse } from '@/lib/music'

type ChatEntry = {
  id: string
  role: 'assistant' | 'user'
  text: string
  response?: MusicResponse
  attachment?: MusicalClip
  annotations?: TextAnnotation[]
}

const INITIAL_MESSAGES: ChatEntry[] = [
  {
    id: 'welcome',
    role: 'assistant',
    text: 'Bring me a musical idea. I can write a phrase, reshape a take, explain the harmony, or give you something new to play.',
  },
]

const STARTERS = [
  'Sketch a four-bar motif in A minor',
  'Sketch a syncopated bass pattern',
  'Explain a ii–V–I, then let me hear it',
]

export function AppShell() {
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState<ChatEntry[]>(INITIAL_MESSAGES)
  const [submitting, setSubmitting] = useState(false)
  const [recordedClip, setRecordedClip] = useState<MusicalClip | null>(null)
  const [annotations, setAnnotations] = useState<TextAnnotation[]>([])
  const threadEnd = useRef<HTMLDivElement>(null)

  const takes = useMemo(
    () => messages.flatMap((message) => message.response?.revisedClip ? [message.response.revisedClip] : []),
    [messages],
  )
  const currentClip: MusicalClip | undefined = takes.at(-1)
  const midiRecorder = useMidiPromptRecorder({
    bpm: currentClip?.bpm ?? 96,
    timeSignature: currentClip?.timeSignature ?? [4, 4],
    clip: recordedClip,
    onClipChange: setRecordedClip,
  })

  const addAnnotation = (text: string) => {
    setAnnotations((current) => {
      if (current.some((annotation) => annotation.text === text)) return current
      return [...current, {
        id: `annotation-${Date.now()}`,
        text,
        sourceLabel: 'Gemini response',
      }].slice(-3)
    })
  }

  const addClipToChat = (clip: MusicalClip) => {
    const stamp = Date.now()
    setRecordedClip({
      ...clip,
      id: `prompt-clip-${stamp}`,
      notes: clip.notes.map((note, index) => ({ ...note, id: `prompt-note-${stamp}-${index}` })),
    })
    midiRecorder.openEditor()
  }

  useEffect(() => {
    threadEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, submitting])

  const sendMessage = async (text: string) => {
    if (submitting) return
    const attachedClip = recordedClip
    const attachedAnnotations = annotations
    const resolvedText = text || (attachedClip
      ? 'Listen to this MIDI take and suggest one musical direction.'
      : 'Respond to the selected text.')
    const annotationContext = attachedAnnotations.map((annotation) => `“${annotation.text}”`).join('\n')
    const modelPrompt = annotationContext
      ? `${resolvedText}\n\nSelected context from the conversation:\n${annotationContext}`.slice(0, 2_000)
      : resolvedText
    const id = Date.now()
    setMessages((current) => [...current, {
      id: `user-${id}`,
      role: 'user',
      text: resolvedText,
      attachment: attachedClip ?? undefined,
      annotations: attachedAnnotations.length ? attachedAnnotations : undefined,
    }])
    setDraft('')
    setRecordedClip(null)
    setAnnotations([])
    midiRecorder.dismissPanel()
    setSubmitting(true)

    try {
      const result = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: modelPrompt, currentClip: attachedClip ?? currentClip }),
      })
      const payload = await result.json() as { response?: MusicResponse; error?: string }
      if (!result.ok || !payload.response) throw new Error(payload.error || 'Music Chat could not answer')
      const response = payload.response
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${id}`,
          role: 'assistant',
          text: response.explanation,
          response,
        },
      ])
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: `error-${id}`,
          role: 'assistant',
          text: error instanceof Error ? error.message : 'Something interrupted that response.',
        },
      ])
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AppFrame busy={submitting} className="music-chat-frame" sidebarOpen={false}>
      <Workspace className="conversation-workspace" labelledBy="app-title">
        <ChatHeader title="Music Chat" titleId="app-title" />

        <div className="conversation-scroll">
          <div className="conversation-inner">
            <ChatThread>
              {messages.map((message) => (
                <ChatMessage
                  className={message.role === 'user' && (message.attachment || message.annotations?.length) ? 'chat-message-with-attachment' : ''}
                  role={message.role}
                  key={message.id}
                >
                  {message.role === 'assistant' ? <p className="response-title">Gemini</p> : null}
                  {message.role === 'assistant' ? (
                    <SelectableChatText onAddToChat={addAnnotation}><p>{message.text}</p></SelectableChatText>
                  ) : <p>{message.text}</p>}
                  {message.annotations?.length ? (
                    <div className="sent-annotations">
                      {message.annotations.map((annotation) => (
                        <TextAnnotationAttachment annotation={annotation} key={annotation.id} />
                      ))}
                    </div>
                  ) : null}
                  {message.attachment ? <ClipCard clip={message.attachment} /> : null}
                  {message.response?.revisedClip ? <ClipCard clip={message.response.revisedClip} onAddToChat={addClipToChat} /> : null}
                  {message.response?.suggestedActions?.length ? (
                    <SuggestedActionChips
                      actions={message.response.suggestedActions.map(supportedSuggestedAction)}
                      onSelect={sendMessage}
                    />
                  ) : null}
                </ChatMessage>
              ))}
              {messages.length === 1 ? (
                <StarterPromptChips onSelect={sendMessage} prompts={STARTERS} />
              ) : null}
              {submitting ? <ThinkingIndicator label="Shaping the phrase" /> : null}
              <div ref={threadEnd} />
            </ChatThread>
          </div>
        </div>

        <div className="composer-wrap">
          {midiRecorder.panel}
          <PromptBar
            allowEmptySubmit={Boolean(recordedClip || annotations.length)}
            attachment={recordedClip || annotations.length ? (
              <PromptAttachmentStack>
                {annotations.map((annotation) => (
                  <TextAnnotationAttachment
                    annotation={annotation}
                    key={annotation.id}
                    onRemove={() => setAnnotations((current) => current.filter((item) => item.id !== annotation.id))}
                  />
                ))}
                {midiRecorder.attachment}
              </PromptAttachmentStack>
            ) : null}
            disabled={submitting || midiRecorder.active}
            onSubmit={sendMessage}
            onValueChange={setDraft}
            placeholder={currentClip ? 'Ask for a change, or start a new idea…' : 'Describe something you want to hear…'}
            startActions={<PromptAddMenu items={[midiRecorder.menuItem]} />}
            submitting={submitting}
            value={draft}
          />
          <p>Gemini can make mistakes. Trust your ears.</p>
        </div>
      </Workspace>

    </AppFrame>
  )
}
