# Examples apps using GemJam music skills

This folder is the home for small, focused apps that demonstrate the music
skills in this collection. The apps cover sketching, practicing, and playing
with sound and visuals. Shared components live in `packages/ui/`.

## GemJam music skills

The collection contains the following composable skills:

- `symbolic-midi-and-theory` is the shared data and music-theory foundation.
- `web-audio-synth-transport` owns browser audio and transport timing.
- `interactive-piano-keyboard`, `piano-roll-visualization`, and
  `sheet-music-engraving` are the primary interactive views.
- `midi-capture-and-assessment` adds recording and practice feedback.
- `llm-symbolic-music-generation` adds Gemini theory examples and tutoring.
- `audio-harmonic-analysis` extracts musical structure from recorded audio.

The skills are framework-neutral; the example apps use Next.js.

## Example apps

| Folder | App | Demonstrates | Primary skills |
| --- | --- | --- | --- |
| [`music-chat`](./music-chat/) | Music Chat | A conversation-first workspace with playable Gemini responses, sheet music, and take history | Gemini examples, symbolic MIDI, sheet music, synth transport |
| [`harmony-coach`](./harmony-coach/) | Harmony Coach | Interactive harmony lessons with playable voicings, keyboard practice, and hybrid feedback | Gemini lessons, interactive keyboard, MIDI assessment, synth transport |
| [`audio-reactive-playground`](./audio-reactive-playground/) | Audio Reactive Playground | A keyboard and touch instrument with sound-driven shapes and configurable visual presets | web audio synth transport |
| [`choir`](./choir/) | Puppet Choir | Sampled vocal ensemble, playable 3D singers, lessons, and custom arrangements | symbolic MIDI, keyboard, sampled transport, custom arrangements |
| [`jazz-trio`](./jazz-trio/) | Jazz Trio | Sampled piano, upright bass and drums on a playable 3D stage with a Jukebox | symbolic MIDI, keyboard, sampled transport, custom arrangements |

## Technical foundation

Built with Next.js, React, and TypeScript, with server-side Gemini calls.
The UI is custom-built using shared components in `packages/ui`; the music
skills guide music functionality, not visual design. Typography uses Google
Sans Flex under the [SIL Open Font License 1.1](packages/ui/third_party/fonts/OFL.txt).

## Working in the monorepo

These commands run from this `examples/` directory, even when the music
collection is a subdirectory of a larger repository. Node.js 20.9 or later
and npm are required. Install the workspace dependencies once:

```bash
npm ci
npm run dev:music-chat
```

Other app commands are `dev:harmony`, `dev:playground`, `dev:choir`, and
`dev:jazz-trio`. Follow each app's README for controls and
configuration. Audio starts after a user gesture. Hardware MIDI requires a
browser with Web MIDI support, such as Chrome, on localhost or HTTPS.

To enable Gemini features, copy the app's `.env.example` to `.env.local`, set
`GEMINI_API_KEY`, and restart the app. For example, from this directory:

```sh
cp music-chat/.env.example music-chat/.env.local
```

Alternatively, export `GEMINI_API_KEY` in the terminal that starts the app.
Keys stay server-side. All apps show the same actionable missing-key error
when a Gemini request is made without a key. See each app's README for details.

`npm test` runs offline checks for generation requests, missing API keys, music
presets, and served asset mappings. No Gemini key is required.

`npm run typecheck`, `npm run lint`, and `npm run build` check the workspaces.
To check one app, use its package name, for example
`npm run lint --workspace @gemjam/jazz-trio`.
