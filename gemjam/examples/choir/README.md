# Puppet Choir

Conduct a playable 3D choir using recorded voices.

## Run locally

Requires Node.js 20.9 or later and npm. From the collection’s `examples/`
directory, install dependencies and start the app:

```sh
npm ci
PORT=3020 npm run dev:choir
```

Open `http://localhost:3020`. Audio starts after a click or key press.

## Controls

- Hold **Z + C + B** for C major, play the on-screen keys, or connect MIDI.
- Drag singers to reposition them. Use the side controls to toggle voice sections.
- Open **Jukebox** to play a preset or arrange a custom piece. Playback highlights the keys and can show a piano roll.
- Open **Learn** for guided concepts. Settings include choir size, octave doubling, materials, and lighting.

## Gemini API key

From `examples/`:

```sh
cp choir/.env.example choir/.env.local
```

Set `GEMINI_API_KEY=your_key_here` in `choir/.env.local` and restart
the app. Alternatively, export the key in the terminal that starts the app
or set it in your server environment. `GEMINI_MODEL` is optional.

Keep the key server-side and out of version control. Without a key, Gemini requests
show “Gemini API key is missing” with instructions to configure it and restart.
The key needs access to the selected model and sufficient quota or billing.

Preset arrangements are defined in [`src/lib/presets.ts`](src/lib/presets.ts).

## Assets and credits

Models are served from `public/models/`; vocal recordings are grouped by
voice section in `public/samples/`.

The voices come from VocalSet via VocalSet Vowel Voicebanks. The samples
were trimmed, level-adjusted, and crossfaded for sustain, then are pitched
in the browser. Source recordings are
[bass m8](https://github.com/mblackman/vocalset-vowel-voicebanks/blob/c48ab544e94e9788fec11be52b365026bb4a017c/source/vocalset/m8_long_straight_u.wav),
[tenor m3](https://github.com/mblackman/vocalset-vowel-voicebanks/blob/c48ab544e94e9788fec11be52b365026bb4a017c/source/vocalset/m3_long_straight_u.wav),
[alto f5](https://github.com/mblackman/vocalset-vowel-voicebanks/blob/c48ab544e94e9788fec11be52b365026bb4a017c/source/vocalset/f5_long_straight_o.wav),
and [soprano f1](https://github.com/mblackman/vocalset-vowel-voicebanks/blob/c48ab544e94e9788fec11be52b365026bb4a017c/source/vocalset/f1_long_straight_a.wav).
Larger ensembles also use twelve independent VocalSet recordings from the
[VocalSet Vowel Voicebanks source collection](https://github.com/mblackman/vocalset-vowel-voicebanks/tree/c48ab544e94e9788fec11be52b365026bb4a017c/source/vocalset).
The files in `public/samples/` are trimmed, level-matched excerpts of the
long straight vowels. Their filenames identify the singer and vowel. Files
with a pitch suffix add a recording at a second or third pitch for the
same singer. The bass and tenor sections have C3 and C4 takes, and the
alto section has C4 and F4 takes. The sampler generally picks the closest
measured pitch. It can carry a soprano recording through a nearby connected
note to keep the vowel color steady, and it crossfades when a phrase moves
to a different recording.
Attribution goes to Julia Wilkins, Prem Seetharaman, Alison Wahl, and
Bryan Pardo. [VocalSet](https://zenodo.org/records/1442513) ·
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

The puppets use a procedural wood finish with faint voice-colored stains from
the waist down. The grain follows their movement and singing animation.
The original model textures use adapted
[Clay 001 maps](https://ambientcg.com/view?id=Clay001)
under [CC0](https://ambientcg.com/license). The browser models include the textures.
