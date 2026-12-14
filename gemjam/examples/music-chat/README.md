# Music Chat

Explore, edit, and play musical ideas in a conversation with Gemini.

## Run locally

Requires Node.js 20.9 or later and npm. From the collection’s `examples/`
directory, install dependencies and start the app:

```sh
npm ci
PORT=3016 npm run dev:music-chat
```

Open `http://localhost:3016`. Audio starts after a click or key press.

## Controls

- Ask for a musical idea or use a starter prompt. Play and loop responses inline.
- Switch each clip between **Piano roll** and **Sheet music**. Select a score note to hear it; playback highlights the score. Notation uses a sixteenth-note grid and shows up to 32 bars without changing playback timing.
- Use the composer’s add menu to record a MIDI take, then edit notes in the piano roll.
- Drag notes to move them, drag their edges to resize, and press Delete or Backspace to remove a selection.
- Select response text or use a clip’s menu to add editable context to your next prompt.

## Gemini API key

From `examples/`:

```sh
cp music-chat/.env.example music-chat/.env.local
```

Set `GEMINI_API_KEY=your_key_here` in `music-chat/.env.local` and restart
the app. Alternatively, export the key in the terminal that starts the app
or set it in your server environment. `GEMINI_MODEL` is optional.

Keep the key server-side and out of version control. Without a key, Gemini requests
show “Gemini API key is missing” with instructions to configure it and restart.
The key needs access to the selected model and sufficient quota or billing.

## Assets and credits

Playback uses Tone.js `Sampler` with 30 Salamander grand-piano recordings.
The sampler shifts the nearest recording to play pitches between sampled
notes. Recordings load lazily from the Tone.js audio host on first playback.
They require network access and are not bundled with the app.
[Salamander recordings by Alexander Holm](https://github.com/Tonejs/audio/tree/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander)
are licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
