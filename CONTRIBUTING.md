# Contributing to YouTube Cap Downloader

Thank you for helping improve a tool built for corpus linguistics and discourse analysis. Contributions from researchers, teachers and developers are all welcome.

## Ways to contribute

- Report a retrieval failure with the video URL, caption language/type (manual or auto-generated), and the status-line message. **Do not paste private or copyrighted transcripts into issues.**
- Suggest research-oriented formats, metadata fields or filename presets that make corpus collection more reproducible.
- Improve documentation, accessibility, translations or the screenshot/poster pipeline.
- Fix bugs or add tests.

## Development setup

Requirements: Node.js 20+ and Chrome/Edge 116+.

```bash
git clone https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter.git
cd YouTube-Corpus-Exporter/YouTubeCapDownloader
npm test
npm run check
```

To load the extension: open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the `YouTubeCapDownloader` folder. After edits, click **Reload** and refresh the YouTube tab.

## Before opening a pull request

1. Keep changes focused; avoid unrelated rewrites.
2. Run `npm test` and `npm run check`.
3. For UI changes, run `npm run smoke` if a Chromium browser is available. On Windows, `npm run smoke` prefers Edge; set `CHROME_PATH` to use another Chromium binary.
4. If you change the interface, regenerate screenshots and posters with `npm run screenshots` and check that the README images still make sense.
5. If you add or change visible UI copy, update both `en` and `zh` dictionaries in `src/shared/i18n.js` (and the matching `data-i18n` attributes in the options/popup pages). `npm test` runs the i18n parity checks.
6. Do not commit `.crx`, `.pem`, tokens, cookies, real personal data or third-party transcripts.
7. Update `CHANGELOG.md` for user-visible changes.

## Design and research principles

- **Researchers first.** Keep the collection workflow fast, transparent and easy to cite.
- **Local by design.** No analytics, no author-operated servers, no telemetry. New network requests must be clearly justified.
- **Preserve provenance.** Video ID, channel, language, caption type and retrieval time matter for research reproducibility.
- **Be honest about limitations.** Auto-generated captions may contain errors; don't describe the tool as producing verified transcriptions.
- **Respect platform terms and rights.** Do not add features that bypass paywalls, DRM or access controls.

## Commit messages

Use short imperative subjects, for example: `Add CSV export option`, `Fix filename preset fallback`, `Update research poster`. Reference an issue when relevant.

## License

By contributing, you agree that your contributions are licensed under the MIT License (see [LICENSE](LICENSE)).
