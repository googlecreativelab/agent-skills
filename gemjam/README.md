# GemJam Music Skills

## Authors

- [Alvin Ghouas](https://github.com/alvinalexander)
- [Aaron Wade](https://github.com/aaron-wade)

## Overview

Agent skills for musical reasoning tasks, inspired by the GemJam demo. The skills span music theory, notation, browser audio, MIDI, performance assessment, and LLM-assisted musical sketching. Each skill includes instructions and focused reference material; the collection also includes five runnable example apps.

Start with the [skills](#skills), [installation](#installation), or
[example apps](./examples/README.md).

## Skills

| Skill | Use it to build |
| --- | --- |
| [Symbolic MIDI and theory](./skills/symbolic-midi-and-theory/SKILL.md) | Beat-based music data, pitch spelling, key detection, and clip validation |
| [Sheet music engraving](./skills/sheet-music-engraving/SKILL.md) | Readable VexFlow scores with rhythmic grouping, ties, and voice splitting |
| [Piano roll visualization](./skills/piano-roll-visualization/SKILL.md) | Note grids, playheads, scrubbing, and recording previews |
| [Web audio synth and transport](./skills/web-audio-synth-transport/SKILL.md) | Sampled instruments, audio-clock playback, looping, and metronomes |
| [Interactive piano keyboard](./skills/interactive-piano-keyboard/SKILL.md) | Pointer, computer-keyboard, and Web MIDI input |
| [MIDI capture and assessment](./skills/midi-capture-and-assessment/SKILL.md) | Recording, count-ins, and pitch and timing feedback |
| [LLM symbolic music generation](./skills/llm-symbolic-music-generation/SKILL.md) | Structured Gemini theory examples, transformations, lessons, and drills |
| [Audio harmonic analysis](./skills/audio-harmonic-analysis/SKILL.md) | Key, tempo, downbeat, and chord analysis from recordings |

Combine the skills as needed. For example, a practice tool can use keyboard
input, MIDI capture, assessment, and audio transport; a theory tutor can
combine generated exercises, piano-roll previews, and notation.

## Installation

This directory can live inside a larger repository. Replace
`/path/to/gemjam` below with the directory containing this README.
All collection paths are relative to that directory.

For an agent that discovers skills in a project's `.agents/skills` directory:

```sh
mkdir -p /path/to/your-project/.agents/skills
cp -R /path/to/gemjam/skills/. /path/to/your-project/.agents/skills/
```

For other agents, copy the skill folders into that agent's configured skill
directory. Keep each folder's `SKILL.md`, `references/`, and any `resources/`
or `scripts/` together. Describe the music feature you want to build when
prompting the agent.

For local development with an agent that discovers `.agents/skills`, you can
create a symlink (`mkdir -p .agents && ln -s ../skills .agents/skills`). The
Antigravity [plugin manifest](./plugin.json) identifies the collection for
integrations that support it; other agents can ignore it and use `skills/`
directly.

## Run an example

Requires Node.js 20.9 or later and npm. From this collection's directory:

```sh
cd examples
npm ci
cp music-chat/.env.example music-chat/.env.local
# Set GEMINI_API_KEY in music-chat/.env.local to enable Gemini features.
PORT=3016 npm run dev:music-chat
```

Open `http://localhost:3016`. The [examples guide](./examples/README.md)
lists all five apps and their commands. Each app's README covers controls,
API-key setup, and asset credits. The apps use Next.js and a custom UI;
the skills guide music functionality, not visual design.

## Directory structure

```text
<gemjam-directory>/
├── README.md
├── plugin.json
├── skills/              # Skills and their supporting references
└── examples/
    ├── README.md
    ├── music-chat/
    ├── harmony-coach/
    ├── audio-reactive-playground/
    ├── choir/
    ├── jazz-trio/
    ├── packages/        # Shared UI and server configuration
    └── tests/           # Offline regression checks
```

## License

This collection is provided under the repository’s [Apache License 2.0](../LICENSE).
Third-party samples, fonts, and textures retain their original licenses;
see [third-party notices](THIRD_PARTY_NOTICES.md) and each example’s asset credits.

### Third-party music rights and disclaimer

The Apache 2.0 license applies only to the code and skill documentation in this repository and does not grant any rights or licenses to third-party musical compositions, sheet music, arrangements, lyrics, MIDI files, or sound recordings. These skills and examples are intended for music theory exploration, original compositions, and public-domain works. You are solely responsible for ensuring you have all necessary rights and permissions for any audio, MIDI, or prompts you provide and for any sheet music, piano rolls, arrangements, or audio you generate, display, or distribute using these tools.
