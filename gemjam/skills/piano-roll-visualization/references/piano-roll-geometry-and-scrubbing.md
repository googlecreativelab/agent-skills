# Piano Roll Geometry, Scrubbing & Live Recording Preview Reference

## 1. Pointer Scrubbing & Note Audition Interaction

A piano roll serves two interactive roles simultaneously:
- **Clicking a note block**: Auditions that pitch (`onPlayPitch(note.pitch)`) or selects the note.
- **Clicking/dragging the timeline background or ruler**: Scrubs the transport playhead (`onScrub(beat)`).

```tsx
const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
  if (!onScrub) return
  const rect = e.currentTarget.getBoundingClientRect()
  const scrubAt = (clientX: number) => {
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width))
    onScrub(ratio * totalBeats)
  }
  scrubAt(e.clientX)

  const handlePointerMove = (moveEvent: PointerEvent) => scrubAt(moveEvent.clientX)
  const handlePointerUp = () => {
    window.removeEventListener('pointermove', handlePointerMove)
    window.removeEventListener('pointerup', handlePointerUp)
  }
  window.addEventListener('pointermove', handlePointerMove)
  window.addEventListener('pointerup', handlePointerUp)
}
```

On individual note elements, call `e.stopPropagation()` in `onPointerDown` / `onClick` so auditioning a note doesn't jump the playhead unless desired.

---

## 2. Live Recording Growth (`liveClip` + Held Notes)

When a user is actively recording MIDI (`isRecording === true`), notes that are currently held down have not received a `noteOff` yet. To make the piano roll grow in real time as keys are held:

1. Maintain `recordedNotes` (completed notes) and `activeNotesRef` (`Map<pitch, { id, pitch, startBeat }>`).
2. On each `recordingBeat` animation tick, merge completed notes with synthetic in-flight notes whose `durationBeats` is `Math.max(0.25, currentRecordingBeat - active.startBeat)`:

```ts
const liveRecordingClip: MusicalClip = {
  id: 'live-recording',
  name: 'Recording…',
  bpm,
  timeSignature,
  notes: [
    ...recordedNotes,
    ...Array.from(activeNotes.values()).map((n) => ({
      id: n.id,
      pitch: n.pitch,
      velocity: 90,
      startBeat: n.startBeat,
      durationBeats: Math.max(0.25, currentRecordingBeat - n.startBeat),
    })),
  ],
}
```

3. Set `totalBeats` to `Math.max(beatsPerBar * 2, Math.ceil((currentRecordingBeat + 1) / beatsPerBar) * beatsPerBar)` so the timeline expands smoothly bar-by-bar as the performer keeps playing.
