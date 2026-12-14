# Tone.js Engine, Gapless Looping & Backing Track Sync Reference

## 1. Sampled Piano Setup with Multi-Sample Pitch Interpolation

Instead of loading 88 individual audio files, load sparse reference samples (e.g., every minor third `C`, `D#`, `F#`, `A` across octaves 1–7) into `Tone.Sampler`—Tone automatically pitch-shifts intermediate semitones:

```ts
import * as Tone from 'tone'

const PIANO_SAMPLES: Record<string, string> = {
  A1: 'A1.mp3', C2: 'C2.mp3', 'D#2': 'Ds2.mp3', 'F#2': 'Fs2.mp3',
  A2: 'A2.mp3', C3: 'C3.mp3', 'D#3': 'Ds3.mp3', 'F#3': 'Fs3.mp3',
  A3: 'A3.mp3', C4: 'C4.mp3', 'D#4': 'Ds4.mp3', 'F#4': 'Fs4.mp3',
  A4: 'A4.mp3', C5: 'C5.mp3', 'D#5': 'Ds5.mp3', 'F#5': 'Fs5.mp3',
  A5: 'A5.mp3', C6: 'C6.mp3',
}

export function createPianoSampler(baseUrl: string): Promise<Tone.Sampler> {
  return new Promise((resolve, reject) => {
    const sampler = new Tone.Sampler({
      urls: PIANO_SAMPLES,
      baseUrl,
      release: 1.2,
      onload: () => resolve(sampler),
      onerror: (err) => reject(err),
    }).toDestination()
  })
}
```

---

## 2. Scheduling a `MusicalClip` & Tracking `currentBeat`

```ts
const secondsPerBeat = 60 / clip.bpm
const totalBeats = getClipLengthBeats(clip)
const [numerator = 4, denominator = 4] = clip.timeSignature
const beatsPerBar = (numerator * 4) / denominator
const alignedLoopBeats = Math.max(beatsPerBar, Math.ceil((totalBeats - 1e-4) / beatsPerBar) * beatsPerBar)

const transport = Tone.getTransport()
transport.stop()
transport.cancel(0)
transport.bpm.value = clip.bpm
transport.loop = Boolean(options?.loop)
transport.loopStart = 0
transport.loopEnd = alignedLoopBeats * secondsPerBeat

for (const note of clip.notes) {
  const startSec = note.startBeat * secondsPerBeat
  const durSec = Math.max(0.05, note.durationBeats * secondsPerBeat)
  const freq = Tone.Frequency(note.pitch, 'midi').toNote()
  const vel = Math.min(1, Math.max(0.05, note.velocity / 127))

  transport.schedule((time) => {
    sampler.triggerAttackRelease(freq, durSec, time, vel)
  }, startSec)
}
```

### Animation-Frame Playhead Loop
```ts
const tick = () => {
  if (transport.state !== 'started') return
  // Use transport.ticks / PPQ rather than seconds * bpm / 60 so live BPM changes stay accurate
  const currentBeat = transport.ticks / transport.PPQ
  options?.onProgress?.(currentBeat)
  rafId = requestAnimationFrame(tick)
}
```

---

## 3. Synthesizing a Zero-Dependency Metronome Click

For count-in beats and live recording metronomes, use a lightweight Web Audio sine oscillator with exponential gain decay (1200 Hz on downbeats, 800 Hz on upbeats). Always reuse a shared `AudioContext` (or `Tone.getContext().rawContext`) instead of allocating `new AudioContext()` per click, which leaks contexts and hits browser limits:

```ts
let sharedAudioCtx: AudioContext | null = null

function getSharedAudioContext(): AudioContext {
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new window.AudioContext()
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume()
  }
  return sharedAudioCtx
}

export function playMetronomeClick(isDownbeat: boolean, audioCtx?: AudioContext) {
  const ctx = audioCtx ?? getSharedAudioContext()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = isDownbeat ? 1200 : 800
  gain.gain.setValueAtTime(0.3, ctx.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start()
  osc.stop(ctx.currentTime + 0.08)
  osc.onended = () => {
    osc.disconnect()
    gain.disconnect()
  }
}
```

---

## 4. Synced Backing-Track Playback (`playClipWithBacking`)

When auditioning a generated chord clip or riff over a real uploaded song:
1. Create a `Tone.Player(backingUrl)` routed through a `Tone.Gain(backingVolume)`.
2. Sync the player to the transport starting at `backingOffsetSec` (the song's detected `firstBeatSec` so beat `0` of the MIDI clip lands on the song's first downbeat):
   ```ts
   player.sync().start(0, options?.backingOffsetSec ?? 0)
   ```
3. Expose `setBackingVolume(v)` to adjust `gainNode.gain.rampTo(v, 0.05)` in real time while the mix plays.
