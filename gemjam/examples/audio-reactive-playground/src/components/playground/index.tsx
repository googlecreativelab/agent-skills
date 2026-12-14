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

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { keyModes, type KeyMode } from '../../lib/key-mapping'
import { keyGroups } from '../../lib/instrument'
import { useMusicEngine } from '../../lib/music-engine'
import { softGeometry } from '../../lib/visual-preset'
import { drawStage } from '../../lib/visual-stage'
import { builtInVibes, padKeys, parseVibe, softGeometryPhrases, type Vibe } from '../../lib/vibes'

import { usePlaygroundPlayback } from '../../hooks/use-playground-playback'
import { usePlaygroundInput } from '../../hooks/use-playground-input'

const reducedMotionQuery = '(prefers-reduced-motion: reduce)'

function subscribeToMotionPreference(onChange: () => void) {
  const preference = window.matchMedia(reducedMotionQuery)
  preference.addEventListener('change', onChange)
  return () => preference.removeEventListener('change', onChange)
}

function systemPrefersReducedMotion() {
  return window.matchMedia(reducedMotionQuery).matches
}

function isDark(color: string) {
  const [red, green, blue] = [1, 3, 5].map(index => {
    const channel = parseInt(color.slice(index, index + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return red * 0.2126 + green * 0.7152 + blue * 0.0722 < 0.18
}

export function Playground() {
  const engine = useMusicEngine()
  const canvas = useRef<HTMLCanvasElement>(null)
  const guide = useRef<HTMLDialogElement>(null)
  const wake = useRef<() => void>(() => {})
  const wakeCanvas = useCallback(() => wake.current(), [])
  const { sounds, played, error, press, release, cancelAll } = usePlaygroundPlayback(engine, wakeCanvas)
  const [muted, setMuted] = useState(false)
  const [motionOverride, setMotionOverride] = useState<boolean>()
  const systemReducedMotion = useSyncExternalStore(
    subscribeToMotionPreference, systemPrefersReducedMotion, () => false,
  )
  const reducedMotion = motionOverride ?? systemReducedMotion
  const [vibe, setVibe] = useState<Vibe | null>(null)
  const [mode, setMode] = useState<KeyMode | null>(null)
  const [generated, setGenerated] = useState<Vibe | null>(null)
  const [prompt, setPrompt] = useState('')
  const [generating, setGenerating] = useState(false)
  const [vibeError, setVibeError] = useState('')
  const picker = useRef<HTMLDivElement>(null)
  const modePicker = useRef<HTMLDivElement>(null)
  const selection = useRef<Vibe | null>(null)
  const keyMode = useRef<KeyMode | null>(null)
  const pending = useRef<AbortController | null>(null)

  useEffect(() => () => pending.current?.abort(), [])

  function selectVibe(next: Vibe | null) {
    cancelAll()
    pending.current?.abort()
    pending.current = null
    setGenerating(false)
    setVibeError('')
    selection.current = next
    setVibe(next)
    picker.current?.hidePopover()
  }

  function selectKeyMode(next: KeyMode | null) {
    cancelAll()
    keyMode.current = next
    setMode(next)
    modePicker.current?.hidePopover()
  }

  async function generateVibe() {
    if (pending.current || !prompt.trim()) return
    const controller = new AbortController()
    pending.current = controller
    setGenerating(true)
    setVibeError('')
    try {
      const response = await fetch('/api/vibe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }), signal: controller.signal,
      })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      const next = parseVibe(result.vibe)
      if (pending.current !== controller) return
      setGenerated(next)
      selectVibe(next)
    } catch (error) {
      if (pending.current === controller) setVibeError(error instanceof Error ? error.message : 'Try again.')
    } finally {
      if (pending.current === controller) {
        pending.current = null
        setGenerating(false)
      }
    }
  }

  useEffect(() => {
    const stage = canvas.current
    const context = stage?.getContext('2d')
    if (!stage || !context) return
    let frame = 0
    let chordLevel = 0
    function render() {
      frame = 0
      if (!stage || !context) return
      const { width, height } = stage.getBoundingClientRect()
      const ratio = Math.min(2, window.devicePixelRatio || 1)
      const pixelWidth = Math.round(width * ratio)
      const pixelHeight = Math.round(height * ratio)
      if (stage.width !== pixelWidth || stage.height !== pixelHeight) {
        stage.width = pixelWidth
        stage.height = pixelHeight
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      chordLevel += (engine.chordLevel() - chordLevel) * 0.18
      drawStage(context, width, height, engine.now(), sounds.current, softGeometry, reducedMotion, chordLevel)
      if (sounds.current.length) schedule()
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(render)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(stage)
    wake.current = schedule
    schedule()
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      wake.current = () => {}
    }
  }, [engine, reducedMotion, sounds])

  const pointerHandlers = usePlaygroundInput({ guide, selection, keyMode, press, release, cancelAll })
  const activeMode = mode ?? (vibe ? 'mixed' : null)
  const phraseBank = vibe ?? (activeMode ? softGeometryPhrases : null)

  const background = vibe?.background ?? softGeometry.background
  return (
    <main className="playground" data-dark={isDark(background)} style={{ background }}>
      <canvas
        aria-hidden="true"
        className="stage"
        ref={canvas}
        {...pointerHandlers}
      />
      <h1>Audio Reactive Playground</h1>
      {!played && <p className="hint">Press a key or tap to play</p>}
      {error && <p className="error" role="status">Audio couldn’t start. Try pressing a key or tapping again.</p>}
      <div className="toolbar" aria-label="Playground controls">
        <button type="button" popoverTarget="vibe-picker" aria-label={`Vibe: ${vibe?.name ?? softGeometry.name}`}>Vibe</button>
        <button type="button" popoverTarget="key-mode-picker" aria-label={`Key mode: ${activeMode ? keyModes[activeMode].label : 'Original clips'}`}>Key mode</button>
        <button type="button" onClick={() => guide.current?.showModal()}>Key guide</button>
        <button type="button" aria-pressed={muted} onClick={() => {
          engine.setMuted(!muted)
          setMuted(!muted)
        }}>Mute</button>
        <button type="button" aria-label="Reduce motion" aria-pressed={reducedMotion}
          onClick={() => setMotionOverride(!reducedMotion)}>
          Reduce motion <span aria-hidden="true">· {reducedMotion ? 'On' : 'Off'}</span>
        </button>
      </div>
      <div ref={picker} popover="auto" id="vibe-picker" className="vibe-picker" aria-labelledby="vibe-title">
        <h2 id="vibe-title">Vibe</h2>
        <div className="vibe-options">
          {[...builtInVibes, ...(generated ? [generated] : [])].map(option => {
            const next = option.pads === null ? null : option
            return <button type="button" key={option === generated ? 'generated' : option.name}
              aria-pressed={vibe === next} onClick={() => selectVibe(next)}>
              <span className="swatch" style={{ background: option.background }} />{option.name}
            </button>
          })}
        </div>
        <form onSubmit={event => { event.preventDefault(); void generateVibe() }}>
          <label htmlFor="vibe-prompt">What should it feel like?</label>
          <input id="vibe-prompt" value={prompt} maxLength={240}
            placeholder="Quiet rain at dusk…" onChange={event => setPrompt(event.target.value)} />
          <button type="submit" disabled={generating || !prompt.trim()}>
            {generating ? 'Creating vibe…' : 'Create vibe'}
          </button>
          <p role="status" className="vibe-status">{generating ? 'Gemini is creating your vibe.' : vibeError}</p>
        </form>
      </div>
      <div ref={modePicker} popover="auto" id="key-mode-picker" className="vibe-picker key-mode-picker" aria-labelledby="key-mode-title">
        <h2 id="key-mode-title">Key mode</h2>
        <div className="key-mode-options">
          {(Object.keys(keyModes) as KeyMode[]).map(option => (
            <button type="button" key={option} aria-pressed={activeMode === option} onClick={() => selectKeyMode(option)}>
              <strong>{keyModes[option].label}</strong>
              <span>{keyModes[option].description}</span>
            </button>
          ))}
          {!vibe && (
            <button type="button" aria-pressed={activeMode === null} onClick={() => selectKeyMode(null)}>
              <strong>Original clips</strong>
              <span>The original Soft Geometry clips and live synth sounds.</span>
            </button>
          )}
        </div>
      </div>
      <dialog ref={guide} className="guide" aria-labelledby="guide-title">
        <div className="guide-header">
          <h2 id="guide-title">Key guide</h2>
          <form method="dialog"><button type="submit">Close</button></form>
        </div>
        <p>{activeMode ? keyModes[activeMode].description : 'Hold Q, E, or R to sustain a chord.'} Tap different parts of the canvas to explore the sounds.</p>
        {phraseBank ? <p>{padKeys.map(key => <span className="pad-label" key={key}><kbd>{key.toUpperCase()}</kbd> {phraseBank.pads[key].name}</span>)}</p> : <>
          <p><kbd>G</kbd> Bass sweep · <kbd>S</kbd> Shaker zigzag · <kbd>T</kbd> Bell flourish</p>
          <p><kbd>A</kbd> Clap pulse · <kbd>D</kbd> Rim taps · <kbd>W</kbd> Soft chord</p>
        </>}
        <p>Reduce motion limits how far shapes move, keeps chord bands still, and makes the clap flash a small accent. Sound stays the same.</p>
        {keyGroups.map(group => (
          <div className="key-row" key={group.family}>
            <span>{group.family}</span>
            <div>{group.keys.map(({ key }) => <kbd key={key}>{key.toUpperCase()}</kbd>)}</div>
          </div>
        ))}
      </dialog>
    </main>
  )
}
