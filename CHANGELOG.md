# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

No version has been tagged in this repository yet (1.0.0 is published on npm). Current features:

### Added
- `anouk` CLI: `anouk init` scaffolds a new browser-extension project; `anouk generate extension|service|config` adds templates.
- `AIService` for any OpenAI-compatible chat-completions provider (OpenAI, Anthropic, Together.xyz, Ollama, Hugging Face), with response caching and a request queue for rate limits.
- UI building blocks for extensions: sidebar, floating buttons and a settings panel.
- Gmail integration through gmail-js.
- Documentation site.

### Fixed
- `anouk generate` no longer crashes with ENOENT when there is no `src/` folder: it creates it. Names with `/`, `\` or `..` are rejected (#15).

[Unreleased]: https://github.com/Skelf-Research/anouk/commits/main
