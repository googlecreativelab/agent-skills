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

import { parts } from '../../lib/trio/parts'
import { useJazzTrio } from '../../hooks/use-jazz-trio'
import { TrioJukebox } from './jukebox'
import { TrioSettings } from './settings'
import { TrioInstrumentControls } from './instrument-controls'

export function JazzTrio() {
  const {
    host, tracks, trackId, jukeboxBeat, getBeat,
    mode, enabled, notes, loading, active,
    midiState, midiPending, showNoteLabels, setShowNoteLabels, notice,
    hit, release, playNote, choosePart, jukeboxState,
    pickTrack, addTrack, toggleJukebox, seekJukebox, togglePart, connectMidi,
    stagePointerHandlers,
  } = useJazzTrio()

  return (
    <main className="drum-page">
      <header className="drum-header">
        <h1>Jazz Trio</h1>
        <TrioJukebox tracks={tracks} selected={trackId} getBeat={getBeat}
          state={jukeboxState} restingBeat={jukeboxBeat} onSeek={seekJukebox}
          onSelect={pickTrack} onGenerated={addTrack}
          onToggle={toggleJukebox} />
        <div className="drum-actions">
          <TrioSettings midiLabel={midiState} midiPending={midiPending}
            showNoteLabels={showNoteLabels} onShowNoteLabelsChange={setShowNoteLabels}
            onMidi={() => void connectMidi()} />
        </div>
      </header>
      <div className="stage-layout">
        <div className="drum-stage">
          <div className="canvas-host" ref={host} aria-label="3D piano, upright bass, and drum kit" role="img" aria-busy={loading}
            {...stagePointerHandlers} />
          {loading && <p className="loading" role="status">Setting up the stage…</p>}
        </div>
        <div className="part-controls" role="group" aria-label="Stage spotlights">
          {parts.map(part => (
            <button type="button" key={part.id} aria-pressed={enabled[part.id]}
              onClick={() => togglePart(part.id)}>
              <span className="lamp" aria-hidden="true" />{part.label}
            </button>
          ))}
        </div>
      </div>
      <footer className="drum-footer">
        <TrioInstrumentControls mode={mode} enabled={enabled[mode]} notes={notes} activeDrums={active}
          onSelect={choosePart} onHit={hit}
          onNote={playNote} onRelease={release} />
        <p className="stage-hint">{enabled[mode] ? 'Click an instrument to switch controls. Drag the stage to look around.' : 'Turn this instrument’s spotlight on to play it.'}</p>
        {notice && <p className="stage-notice" role="status">{notice}</p>}
      </footer>
    </main>
  )
}
