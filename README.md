# Agent Skills by Google Creative Lab

A collection of reusable AI agent skills, workflows, and creative tooling developed by [Google Creative Lab](https://github.com/googlecreativelab).

Each skill package in this repository provides structured instructions (`SKILL.md`), reference guides, and helper scripts that extend AI agents with specialized creative, audio, and developer capabilities.

## Repository Structure

```text
.
├── gemjam/             # Agent skills for musical reasoning, inspired by the GemJam demo
├── CONTRIBUTING.md     # Contribution guidelines and Google CLA requirements
├── CODE_OF_CONDUCT.md  # Community guidelines
├── LICENSE             # Apache License 2.0
└── SECURITY.md         # Security vulnerability reporting policy
```

## Available Skill Collections

- **[`gemjam/`](./gemjam/)**: Skills for music theory, notation, Web Audio, MIDI, and general musical reasoning. Inspired by the GemJam demo.

## Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/googlecreativelab/agent-skills.git
   cd agent-skills
   ```

2. **Install or load a skill into your agent environment:**
   Browse the skill collections (such as [`gemjam/`](./gemjam/)) and point your agent or skill loader to the target skill directory containing a `SKILL.md` file. See the `README.md` inside each collection folder for package-specific prerequisites and usage examples.

## Contributing

We welcome contributions! Please read [`CONTRIBUTING.md`](./CONTRIBUTING.md) for details on our Contributor License Agreement (CLA) requirements and how to submit pull requests, and review our [`CODE_OF_CONDUCT.md`](./CODE_OF_CONDUCT.md).

## Security

To report a security issue, please follow the instructions in [`SECURITY.md`](./SECURITY.md) (or report directly at [https://g.co/vulnz](https://g.co/vulnz)).

## License

Licensed under the [Apache License, Version 2.0](./LICENSE). Third-party assets retain their original licenses.

## Disclaimer

This is not an officially supported Google product. This project is not eligible for the [Google Open Source Software Vulnerability Rewards Program](https://bughunters.google.com/open-source-security).
