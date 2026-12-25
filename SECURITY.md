# Security Policy

## Supported versions

The latest release on the `main` branch receives security fixes. At the time of writing this is **2.3.0**.

## Reporting a vulnerability

Please do **not** open a public issue for a security or privacy problem. Use GitHub's private vulnerability reporting:

1. Open the repository's **Security** tab: <https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter/security>
2. Click **Report a vulnerability** and describe the affected version, reproduction steps and impact.

If private reporting is unavailable, open an issue that asks the maintainer for a private contact channel without including exploit details or sensitive data.

Please include only the minimum data needed to reproduce the problem. Never include API tokens, browser cookies, private transcripts or personal data.

## Scope

In scope:
- Extension code in `src/` and `manifest.json`.
- Caption retrieval, parsing, filename generation, download handling and message passing.
- Permission or privacy regressions.

Out of scope:
- YouTube's own platform behaviour or access restrictions.
- Vulnerabilities in third-party browsers or operating systems.
- Copyright or research-ethics complaints about content collected by users; these are addressed in the README's responsible-research guidance.

## Data handling

The extension has no telemetry and no author-operated backend. Caption data is parsed and saved locally in the browser. The only network requests are to YouTube domains needed to retrieve caption data, plus optional InnerTube fallback clients. See the README's Privacy section for details.
