# Audio Reactive Playground

Play overlapping sounds and animated shapes with your keyboard or pointer.

## Run locally

Requires Node.js 20.9 or later and npm. From the collection’s `examples/`
directory, install dependencies and start the app:

```sh
npm ci
PORT=3018 npm run dev:playground
```

Open `http://localhost:3018`. Audio starts after a click or key press.

## Controls

- Press a mapped key or tap the canvas. Open the key guide or press `?` to see the mapping.
- Open **Vibe** to choose a preset or create a custom sound-and-motion preset from a mood.
- Use **Key mode** to compare mixed, register-only, and phrase mappings. Hold a key to repeat a phrase; drag across the canvas to trigger different regions.

## Gemini API key

From `examples/`:

```sh
cp audio-reactive-playground/.env.example audio-reactive-playground/.env.local
```

Set `GEMINI_API_KEY=your_key_here` in `audio-reactive-playground/.env.local` and restart
the app. Alternatively, export the key in the terminal that starts the app
or set it in your server environment. `GEMINI_MODEL` is optional.

Keep the key server-side and out of version control. Without a key, Gemini requests
show “Gemini API key is missing” with instructions to configure it and restart.
The key needs access to the selected model and sufficient quota or billing.

## Assets and credits

Soft Geometry uses rendered Tone.js clips and live voices. Other presets and
custom vibes use browser synthesis. The audio engine and renderer share
event timestamps. See [visual presets](docs/visual-presets.md) for the data format.
