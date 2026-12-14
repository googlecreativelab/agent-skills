# Third-party asset notices

These assets retain the licenses below. The repository’s Apache 2.0 license
does not replace their original terms. Each example’s README includes recording
credits and describes modifications.

## Salamander Grand Piano — CC BY 3.0

Recordings by Alexander Holm. Jazz Trio bundles recordings in
`examples/jazz-trio/public/samples/piano/`. Music Chat and Harmony Coach load
recordings from the Tone.js audio host. Jazz Trio uses MP3 excerpts.

- [Source and author’s license statement](https://github.com/Tonejs/audio/blob/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander/README)
- [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/)

## VocalSet — CC BY 4.0

Recordings by Julia Wilkins, Prem Seetharaman, Alison Wahl, and Bryan Pardo:
*VocalSet: A Singing Voice Dataset* (ISMIR 2018). Choir’s recordings in
`examples/choir/public/samples/` were extracted from the sustained vowels,
trimmed, faded, and level-adjusted. They are adapted at playback for pitch and
sustain. The MIT license of the intermediary voicebank’s code does not cover
the underlying recordings.

- [Dataset](https://zenodo.org/records/1442513)
- [Source recordings and attribution](https://github.com/mblackman/vocalset-vowel-voicebanks/blob/c48ab544e94e9788fec11be52b365026bb4a017c/source/vocalset/LICENSE-vocalset.txt)
- [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/)

## Rubner and Sneakybass — CC0 1.0

D. Smolken’s recordings of a 1958 Otto Rubner double bass, distributed by
Karoryfer Samples. Jazz Trio’s excerpts in `examples/jazz-trio/public/samples/bass/`
are MP3-encoded and use per-recording level and tuning adjustments.

- [Rubner source and CC0 license](https://github.com/sfzinstruments/dsmolken.double-bass/blob/c2985eb647109d2a8f30a70071e3e163339d7396/LICENSE)
- [Sneakybass source and CC0 license](https://github.com/sfzinstruments/karoryfer.sneakybass/blob/cc1a67e5c913678b85eaad1a3b5cb180d3be3e2d/LICENSE)

## Virtuosity Drums — CC0 1.0

Performed by Austin McMahon at Virtuosity Musical Instruments in Boston;
distributed by Versilian Studios and Karoryfer Samples. Jazz Trio’s stereo
overhead excerpts in `examples/jazz-trio/public/samples/drums/` were trimmed,
faded, and MP3-encoded.

- [Source and CC0 license](https://github.com/sfzinstruments/virtuosity_drums/blob/9f04cf9a734527edfbb0a4eee1f674e45bbf71bc/LICENSE)

## Clay 001 texture maps — CC0

Choir’s model textures are adapted from ambientCG’s Clay 001 maps and embedded
in the served GLB models in `examples/choir/public/models/`.

- [Source](https://ambientcg.com/view?id=Clay001)
- [ambientCG license](https://ambientcg.com/license)

## Google Sans Flex — SIL OFL 1.1

The font files in `examples/packages/ui/third_party/fonts/` are Google Sans Flex.
Copyright 2015 The Google Sans Flex Authors.

- [Bundled copyright and license](examples/packages/ui/third_party/fonts/OFL.txt)
- [Upstream](https://github.com/googlefonts/googlesans-flex)

## Software dependencies

The example apps also use third-party npm packages. Their licenses are
separate from the sample licenses above and are included with the installed
packages. Dependencies and pinned resolutions are recorded in `examples/package.json`,
the app and shared-package manifests, and `examples/package-lock.json`.
