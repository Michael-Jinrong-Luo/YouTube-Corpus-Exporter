# Changelog

All notable changes to YouTube Cap Downloader are documented here. The project follows [Semantic Versioning](https://semver.org/).

## 2.2.0 — 2026-12-25

### Changed
- Repositioned the project around its core mission: **a caption and transcript collector for corpus linguistics and discourse analysis**.
- Redesigned the icon around the research idea: stacked transcript pages (a corpus), a quotation mark (discourse), a highlighted line (coding/annotation) and a download badge (collection).
- Updated the extension name, description, in-page panel header, pop-up, options page and research statement to foreground corpus/discourse research.
- Added author, repository and podcast/homepage links throughout the README and options page.
- Added English-first / Chinese-second README with research use cases, responsible-research guidance, architecture, permissions, citation and designed posters.
- Added real-UI screenshots and original designed posters under `docs/screenshots/`, plus reproducible generators.

### Added
- Brand icon shown in the in-page panel, pop-up and options page.
- MIT license, citation metadata, contribution guide, security policy and CI workflow.
- Headless-browser smoke test and screenshot/poster generator with a local mock watch page.
- `npm run screenshots` script.

## 2.1.0 — 2026-12-21

### Changed
- Filename template is now chosen from a drop-down of eight built-in presets in both the in-page panel and options page.
- Kept an explicit “Custom…” option for advanced users who want placeholders.

### Fixed
- Empty template fallback, trailing-dot and reserved-name handling in generated filenames.

## 2.0.0 — 2026-12-20

### Added
- Rewrote the userscript as a Manifest V3 Chrome/Edge extension.
- Six export formats: TXT, SRT, VTT, JSON, Markdown and CSV.
- Multi-language batch export.
- Five automatic caption-retrieval routes with a MAIN-world page bridge.
- Shadow DOM in-page panel with light/dark themes and responsive layout.
- Options page, toolbar pop-up, context menu and keyboard shortcuts.
- Configurable language priority, timeout, batch delay, debug logging and config import/export.
- SPA navigation support and per-video caption-track refresh.
- Parser and service-worker unit tests, Edge pack validation.
