# Harmony Coach

Build short harmony lessons and practice with an on-screen keyboard, computer keys, or MIDI.

## Run locally

Requires Node.js 20.9 or later and npm. From the collection’s `examples/`
directory, install dependencies and start the app:

```sh
npm ci
PORT=3017 npm run dev:harmony
```

Open `http://localhost:3017`. Audio starts after a click or key press.

## Controls

- Choose a starter prompt, describe what you want to learn, or try “I’m feeling lucky.”
- Set optional preferences for experience, music taste, and practice time.
- Listen to each example, play an attempt, and review pitch and timing feedback.

## Gemini API key

From `examples/`:

```sh
cp harmony-coach/.env.example harmony-coach/.env.local
```

Set `GEMINI_API_KEY=your_key_here` in `harmony-coach/.env.local` and restart
the app. Alternatively, export the key in the terminal that starts the app
or set it in your server environment. `GEMINI_MODEL` is optional.

Keep the key server-side and out of version control. Without a key, Gemini requests
show “Gemini API key is missing” with instructions to configure it and restart.
The key needs access to the selected model and sufficient quota or billing.

## Assets and credits

The on-screen controls use the shared `@gemjam/ui` package.
Playback requires network access to load hosted Salamander grand-piano
recordings by Alexander Holm,
licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/).
[Sample source](https://github.com/Tonejs/audio/tree/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander).
