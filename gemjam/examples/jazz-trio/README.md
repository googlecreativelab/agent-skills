# Jazz Trio

Play a sampled piano, upright bass, and drum kit on a miniature 3D stage.

## Run locally

Requires Node.js 20.9 or later and npm. From the collection’s `examples/`
directory, install dependencies and start the app:

```sh
npm ci
PORT=3022 npm run dev:jazz-trio
```

Open `http://localhost:3022`. Audio starts after a click or key press.

## Controls

- Click an instrument to select it. Use the computer keys or on-screen controls to play.
- Use the controls on the right to toggle instruments and their spotlights. Drag the stage to look around.
- Open **Jukebox** for After Hours, Window Light, or Side Street Bossa. Filter tracks or arrange a new one.
- Open **Settings** to connect MIDI or toggle live note labels.

## Gemini API key

From `examples/`:

```sh
cp jazz-trio/.env.example jazz-trio/.env.local
```

Set `GEMINI_API_KEY=your_key_here` in `jazz-trio/.env.local` and restart
the app. Alternatively, export the key in the terminal that starts the app
or set it in your server environment. `GEMINI_MODEL` is optional.

Keep the key server-side and out of version control. Without a key, Gemini requests
show “Gemini API key is missing” with instructions to configure it and restart.
The key needs access to the selected model and sufficient quota or billing.

Preset arrangements are defined in [`src/lib/presets.ts`](src/lib/presets.ts).

## Assets and credits

Models are served from `public/models/`; recordings live in `public/samples/`,
grouped by instrument and bass bank.

- Grand piano by Alexander Holm. Licensed under CC BY 3.0. [Salamander Grand Piano samples](https://github.com/Tonejs/audio/tree/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Acoustic jazz kit performed by Austin McMahon at Virtuosity Musical
  Instruments in Boston. The app uses a small set of stereo overhead
  recordings from Virtuosity Drums by Versilian Studios and Karoryfer
  Samples. The ride uses bow hits and the snare uses off-center stick hits.
  Samples are trimmed, faded at the tail, and encoded to MP3. [Virtuosity Drums recordings, CC0](https://github.com/sfzinstruments/virtuosity_drums/tree/9f04cf9a734527edfbb0a4eee1f674e45bbf71bc)

### Upright bass banks

- **Rubner** is the default. It uses eleven pizzicato recordings of D. Smolken’s
  1958 Otto Rubner double bass, with a brighter plucked attack.
  [Rubner recordings, CC0](https://github.com/sfzinstruments/dsmolken.double-bass/tree/c2985eb647109d2a8f30a70071e3e163339d7396)
- **Sneakybass** uses a softer pluck from the same instrument. This bank includes
  one take for each semitone from C2 through B3. Below C2 it uses Rubner’s lower
  recordings. [Sneakybass recordings and mapping, CC0](https://github.com/sfzinstruments/karoryfer.sneakybass/tree/cc1a67e5c913678b85eaad1a3b5cb180d3be3e2d)

Set `defaultBassBank` in [samples.ts](src/lib/audio/samples.ts) to
`'rubner'` or `'sneakybass'`. The selection applies to live playing
and the Jukebox. Both banks use A440 tuning corrections and per-recording gain
trims. For pitches between recordings, playback adjusts the nearest sample.
