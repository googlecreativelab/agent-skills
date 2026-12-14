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

import { useState } from 'react'
import { SheetMusic } from './sheet-music'
import { MusicClipCard, PianoRollPreview } from '@gemjam/ui/music'

import type { MusicalClip } from '@/lib/music'
import { useMusicEngine } from '@/lib/music-engine'

export function ClipCard({ clip, onAddToChat }: { clip: MusicalClip; onAddToChat?: (clip: MusicalClip) => void }) {
  const engine = useMusicEngine()
  const [view, setView] = useState<'roll' | 'score'>('roll')
  const active = engine.activeClipId === clip.id

  const togglePlayback = async () => {
    if (active) engine.stop()
    else await engine.play(clip)
  }

  return (
    <MusicClipCard
      visualization={(
        <>
          <div className="clip-view-switch" role="group" aria-label="Music view">
            <button type="button" aria-pressed={view === 'roll'} onClick={() => setView('roll')}>Piano roll</button>
            <button type="button" aria-pressed={view === 'score'} onClick={() => setView('score')}>Sheet music</button>
          </div>
          {view === 'roll' ? <PianoRollPreview clip={clip} currentBeat={active ? engine.currentBeat : 0} playing={active && engine.status === 'playing'} /> : (
            <SheetMusic clip={clip} currentBeat={active ? engine.currentBeat : 0} playing={active && engine.status === 'playing'}
              onAudition={pitches => { void engine.play({ ...clip, id: `${clip.id}-audition`, notes: pitches.map((pitch, index) => ({ id: String(index), pitch, velocity: 90, startBeat: 0, durationBeats: 0.75 })) }) }} />
          )}
        </>
      )}
      clip={clip}
      currentBeat={active ? engine.currentBeat : 0}
      loopEnabled={engine.loopEnabled}
      onAddToChat={onAddToChat}
      onToggleLoop={engine.toggleLoop}
      onTogglePlayback={() => { void togglePlayback() }}
      playbackLoading={active && engine.status === 'loading'}
      playing={active && engine.status === 'playing'}
    />
  )
}
