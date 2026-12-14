# Visual presets

`src/lib/visual-preset.ts` defines and validates version 1. A preset has
`version: 1`, a non-empty `name` of up to 60 characters, a six-digit hex
`background`, and `families` with one to three layers for each of
`percussion`, `bass`, `chords`, and `melody`.

Each layer has a `shape` (`circle`, `ring`, `arc`, `capsule`, or `dots`),
a six-digit hex `color`, a boolean `sustain` that holds the layer until
release, and every numeric field below.

| Fields | Range | Meaning |
| --- | --- | --- |
| `size` | 0.01–0.8 | Width relative to the shorter side of the canvas |
| `aspect` | 0.15–3 | Height relative to width for circles, rings, arcs and capsules |
| `opacity` | 0.05–1 | Peak opacity |
| `angle` | −180–180 | Rotation in degrees |
| `offsetX`, `offsetY` | −0.5–0.5 | Initial shift relative to the shorter side |
| `driftX`, `driftY` | −0.5–0.5 | Travel relative to the shorter side |
| `growth` | −0.5–2 | Fractional size change over the gesture |
| `attack` | 0.02–0.6 | Time to reach peak opacity, in seconds |
| `release` | 0.1–3 | Fade duration, in seconds |
| `pitchToHeight` | −0.5–0.5 | Signed pitch influence on vertical position |
| `velocityToSize` | 0–1 | Strength of velocity's effect on size |

Soft Geometry supplies the initial visual preset. Visual presets pass
through `isVisualPreset` before rendering. Generated vibes use the separate
validated contract in `src/lib/vibes.ts`. The renderer and the audio engine share event timestamps and can
be developed independently of the preset.
