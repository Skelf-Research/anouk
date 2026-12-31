# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

No version has been tagged in this repository yet (1.0.0 is published on npm). Current features:

### Security
- The Gmail example inserts model output as text instead of HTML.
- Settings (including the API key) and cached responses are kept in the extension's own storage (`chrome.storage.local`) instead of the web page's `localStorage`. Page scripts reach it through a small bridge in the content script (`dist/extensionInjector.js`, now bundled). Settings saved by older versions are moved over and removed from `localStorage` on first load.
- `ConfigManager.loadConfig()`/`saveConfig()` and `AIService` cache helpers are now async; await `configManager.ready` (or `aiService.ready`) before reading settings.

### Added
- `anouk` CLI: `anouk init` scaffolds a new browser-extension project; `anouk generate extension|service|config` adds templates.
- `AIService` for any OpenAI-compatible chat-completions provider (OpenAI, Anthropic, Together.xyz, Ollama, Hugging Face), with response caching and a request queue for rate limits.
- UI building blocks for extensions: sidebar, floating buttons and a settings panel.
- Gmail integration through gmail-js.
- Documentation site.

[Unreleased]: https://github.com/Skelf-Research/anouk/commits/main
