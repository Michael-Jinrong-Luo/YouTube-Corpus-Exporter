<a id="english"></a>

<div align="center">

<img src="icons/icon128.png" width="112" height="112" alt="YouTube Cap Downloader icon: a stack of transcript pages with a quotation mark, a highlighted line and a download badge">

# YouTube Cap Downloader

**Built for corpus linguistics &amp; discourse analysis.**

Turn YouTube captions and transcripts into clean, local, research-ready corpus data.

[![Chrome | Edge](https://img.shields.io/badge/Chrome%20%7C%20Edge-116%2B-2563eb?logo=googlechrome&logoColor=white)](#installation)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-cc0000)](manifest.json)
[![Version](https://img.shields.io/badge/version-2.3.0-f59e0b)](CHANGELOG.md)
[![Bilingual](https://img.shields.io/badge/interface-English%20%7C%20%E4%B8%AD%E6%96%87-0ea5e9)](#interface-language)
[![License: MIT](https://img.shields.io/badge/license-MIT-16a34a.svg)](LICENSE)
[![Corpus & Discourse](https://img.shields.io/badge/built%20for-corpus%20%26%20discourse%20research-7c3aed)](#research-use-cases)
[![Local only](https://img.shields.io/badge/privacy-local--only-0d9488)](#privacy--permissions)

[![CI](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter/actions/workflows/ci.yml/badge.svg)](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter/actions/workflows/ci.yml)
[![GitHub](https://img.shields.io/badge/GitHub-YouTube--Corpus--Exporter-181717?logo=github&logoColor=white)](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter)
[![Author](https://img.shields.io/badge/author-Michael%20J.%20Luo-24292f?logo=github&logoColor=white)](https://github.com/Michael-Jinrong-Luo)
[![Podcast / Website](https://img.shields.io/badge/podcast-jr--l.com-ea580c?logo=rss&logoColor=white)](https://jr-l.com)

**Jump to:** [English](#english) · [简体中文](#chinese) · [GitHub repository](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter) · [Author on GitHub](https://github.com/Michael-Jinrong-Luo) · [jr-l.com](https://jr-l.com)

<img src="docs/screenshots/hero.png" alt="YouTube Cap Downloader — built for corpus linguistics and discourse analysis. Turn video captions into research-ready corpus data.">

</div>

---

## Why this extension exists

Most caption downloaders are made for casual reading or video production. **YouTube Cap Downloader starts from a different premise: a YouTube video is a research site.** Its captions and transcripts are spoken-discourse data that should be collected deliberately, described consistently, and kept reusable after the video is gone from your feed.

This extension is designed first for **corpus linguistics, discourse analysis, pragmatics, sociolinguistics, media and communication studies, language education, translation studies, and qualitative research**. It turns a video page into a focused corpus-collection workflow:

1. **Capture** — open a video, pick one caption track or batch every available language.
2. **Structure** — choose a format, timestamp mode and filename rule that fits your project.
3. **Build the corpus** — save clean files into a local project folder, ready for close reading or downstream tools such as AntConc, LancsBox, Sketch Engine, Python, R, spreadsheets or qualitative coding software.

The idea is simple: **less time wrestling with exports, more time asking questions of the text.** The extension deliberately stops at collection and export — it does not transcribe audio, annotate discourse, or run analysis for you.

<img src="docs/screenshots/poster-workflow.png" alt="Research workflow poster: From video to corpus, in three moves — Capture, Structure, Build the corpus. Built for corpus linguistics, discourse analysis and language research.">

## Features

| Area | What you get |
| --- | --- |
| **Research-ready exports** | TXT, SRT, VTT, JSON, Markdown and CSV. Choose clean plain text for reading, time-coded subtitles for alignment, or structured JSON/CSV for scripts and statistics. |
| **Multilingual collection** | Select any available caption track, or use **All languages** to batch-export every track in one pass. Automatic and manual tracks are labelled separately. |
| **Filename presets** | Pick from eight built-in naming rules instead of typing a template. Use title, channel, language, video ID and date to keep a corpus organised. A custom template option is still available. |
| **Reproducible metadata** | JSON and Markdown exports carry title, channel, video ID, language, source URL and export time. TXT can optionally include `[mm:ss]` timestamps or merge cues into paragraphs. |
| **Five retrieval routes** | Transcript API → timedtext track → InnerTube fallback clients → player caption channel (reusing the page's PO Token) → on-page transcript panel. Each route falls back automatically. |
| **Bilingual interface** | English and Simplified Chinese, chosen automatically from your browser language. Switch manually at any time from the panel, pop-up or settings; the choice is remembered. |
| **Local project folders** | Save directly to `Downloads/YouTube Captions/` (or `YouTube字幕/` on a Chinese install) or your own subfolder. No “Save As” dialog on every download. Optional “ask every time” mode is available. |
| **Research-friendly interface** | In-page Shadow DOM panel with light/dark themes, a toolbar pop-up, a full options page, right-click menu and keyboard shortcuts (`Alt+Shift+S`, `Alt+Shift+D`). |
| **SPA navigation** | Moving between YouTube videos without refreshing updates the panel, tracks and title automatically. |
| **Private by design** | No analytics, no accounts, no author-operated servers. Captions are processed and saved on your machine. |
| **Config portability** | Settings sync through `chrome.storage.sync`; export/import them as JSON for reproducible lab setups. |

## Interface

> The screenshots below show the **real extension UI** rendered in a headless browser. The watch page is a local demo built for the screenshots (video, channel and caption tracks are sample data). The panel, pop-up and settings page are the extension's own pages. English is shown first, followed by the Simplified Chinese interface.

<p align="center">
  <img src="docs/screenshots/panel-dark.png" alt="Dark theme: the in-page caption collection panel on a demo YouTube watch page, showing language selection, export format, filename preset and download controls." width="100%">
</p>

<p align="center"><sub><strong>English UI · dark theme</strong> — the in-page panel on a demo watch page, with a quick <strong>中文</strong> switch in the header.</sub></p>

<p align="center">
  <img src="docs/screenshots/panel-light.png" alt="Light theme: the same caption collection panel showing SRT export, a custom filename template and four detected caption tracks." width="100%">
</p>

<p align="center"><sub><strong>English UI · light theme</strong> — SRT export with a custom filename template and four detected caption tracks.</sub></p>

<table align="center">
  <tr>
    <td align="center" valign="top"><img src="docs/screenshots/panel-closeup.png" width="330" alt="Close-up of the English extension panel: caption language, export format, filename preset, subfolder and action buttons."><br><sub><strong>Panel close-up</strong> — English filename presets and live output preview.</sub></td>
    <td align="center" valign="top"><img src="docs/screenshots/popup.png" width="320" alt="English extension toolbar pop-up showing the current video, number of caption tracks, quick actions and a language switch."><br><sub><strong>Toolbar pop-up (English)</strong> — current video, quick actions and a language button.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/options.png" width="820" alt="Options page: export settings, filename presets, retrieval preferences, research mission statement and links to GitHub and jr-l.com.">
</p>

<p align="center"><sub><strong>English options page</strong> — interface language selector, export defaults, retrieval preferences, shortcuts, config import/export and the research statement.</sub></p>

### Interface language

On first run the extension **follows your browser language automatically**: Chinese browsers get Simplified Chinese; English and unsupported languages fall back to English. You can override the choice at any time:

- **In-page panel:** click the **中文 / EN** button in the header.
- **Toolbar pop-up:** click the language button in the top-right corner.
- **Options page:** choose **Auto (browser language)**, **简体中文** or **English** under *Interface language*.

The setting is saved in `chrome.storage.sync`. Changing it updates the panel, pop-up, options page, right-click menus and export metadata labels live — including panels already open in other YouTube tabs. The extension name and description in `chrome://extensions` are localized through Chrome's `_locales` mechanism and follow the browser locale. For other browser languages the interface falls back to English; the selector currently supports Simplified Chinese and English.

#### 简体中文界面预览

The same extension with the language set to Simplified Chinese — note the **EN** switch in the header and pop-up.

<p align="center">
  <img src="docs/screenshots/panel-dark-zh.png" alt="简体中文深色界面：页面内字幕采集面板，标题为 YouTube 语料采集器，右上角有 EN 切换按钮。" width="100%">
</p>

<p align="center"><sub><strong>简体中文 · 深色主题</strong> — 面板标题、语言按钮、文件名预设、状态文案与导出提示均已本地化。</sub></p>

<table align="center">
  <tr>
    <td align="center" valign="top"><img src="docs/screenshots/popup-zh.png" width="320" alt="简体中文工具栏弹窗：当前视频、4 条字幕轨、下载当前语言与显示/隐藏面板按钮。" ><br><sub><strong>简体中文弹窗</strong></sub></td>
    <td align="center" valign="top"><img src="docs/screenshots/options-zh.png" width="520" alt="简体中文设置页：界面语言选择为简体中文，展示导出、获取、界面与行为设置及研究理念说明。"><br><sub><strong>简体中文设置页</strong> — 自动 / 简体中文 / English 三种界面语言选项。</sub></td>
  </tr>
</table>

## Export formats

<img src="docs/screenshots/poster-formats.png" alt="Designed formats poster: One transcript. Six research-ready outputs — TXT, SRT, VTT, JSON, Markdown and CSV, with sample snippets.">

| Format | Best for | What is written |
| --- | --- | --- |
| **TXT** | Close reading, plain-text corpus pipelines | One caption cue per line by default. Optional `[mm:ss]` timestamps or merged paragraphs. UTF-8. |
| **SRT** | Subtitle alignment, playback, time-anchored coding | Numbered cues with `HH:MM:SS,mmm --> HH:MM:SS,mmm` and text. |
| **VTT** | Web players and standards-based workflows | `WEBVTT` header and dot-millisecond cues. |
| **JSON** | Reproducible pipelines and custom analysis | Title, channel, video ID, language, URL, export time and `subtitles: [{ start, end, text }]` with millisecond offsets. |
| **Markdown** | Reading notes and human-readable archives | Metadata header plus either paragraph text or timestamped bullet cues. |
| **CSV** | Spreadsheets, R, pandas and annotation tools | UTF-8 BOM, `start,end,text` header, quoted fields. |

## Installation

**Requirements:** Google Chrome or Microsoft Edge **116+** (Manifest V3 with `world: "MAIN"` content scripts). The extension is currently installed as an unpacked developer extension; there is no Chrome Web Store listing yet.

1. Clone or download the repository:
   ```bash
   git clone https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter.git
   ```
   Or use the [ZIP download](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter/archive/refs/heads/main.zip).
2. Open `chrome://extensions` (Edge: `edge://extensions`).
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the `YouTubeCapDownloader` folder from the repository.
5. Open any YouTube video page. The collection panel appears at the bottom right. If the page was already open before installing, refresh it once.

> Updating from an earlier local version? Click **Reload** on the extension card, then refresh the YouTube tab.

## Quick start

1. Open a YouTube video. Wait for the status line to report the number of caption tracks.
2. Choose a caption track (the default follows your language priority, Chinese first by default).
3. Pick an export format and a filename preset. The preview shows the final path before you save.
4. Click **Download**, or **All languages** to collect every track.
5. Files are saved to `Downloads/YouTube Captions/` on an English install (Chinese installs default to `Downloads/YouTube字幕/`) unless you change the subfolder in the panel or settings. You can also click **中文** in the panel header to switch language instantly.

## Filename presets

Choose directly from the drop-down in the panel or options page — no template typing required.

| Preset | Example output |
| --- | --- |
| Video title + video ID *(default)* | `How I Turn YouTube Videos Into Study Notes_DEMO2026.txt` |
| Video title only | `How I Turn YouTube Videos Into Study Notes.txt` |
| Channel + video title | `Maya Lin_How I Turn YouTube Videos Into Study Notes.txt` |
| Video title + channel | `How I Turn YouTube Videos Into Study Notes_Maya Lin.txt` |
| Channel + title + video ID | `Maya Lin_How I Turn YouTube Videos Into Study Notes_DEMO2026.txt` |
| Video title + channel + video ID | `How I Turn YouTube Videos Into Study Notes_Maya Lin_DEMO2026.txt` |
| Video title + language + video ID | `How I Turn YouTube Videos Into Study Notes_zh-Hans_DEMO2026.txt` |
| Channel only | `Maya Lin.txt` |
| Custom… | Enter your own template |

Custom placeholders: `{title}`, `{channel}`, `{id}`, `{lang}`, `{date}` (YYYY-MM-DD), `{time}` (HHMMSS). Illegal filename characters are replaced with `_`, reserved Windows names are neutralised, and duplicate downloads are automatically renamed by Chrome. When batch-downloading and the template lacks `{lang}`, a language suffix is appended to avoid collisions.

## Research use cases

- **Corpus linguistics** — build comparable or specialised corpora across channels, languages and time periods. Use CSV/JSON for tokenisation and quantitative pipelines; use TXT for rapid inspection in AntConc or LancsBox.
- **Discourse analysis** — keep time anchors to move between a claim and its moment in the video. Use timestamped text or SRT to study rhetorical structure, stance, framing, narratives and interactional patterns.
- **Pragmatics and sociolinguistics** — collect naturally occurring talk across contexts, then organise files by channel, date or language for contrastive sampling.
- **Media and communication studies** — archive public-facing discourse from news, lectures, interviews and creator videos in a consistent, citable form.
- **Language education and translation studies** — assemble multilingual materials for reading, translation or classroom analysis. Note that separate caption tracks may be independent translations rather than strict parallel corpora; verify before aligning.
- **Qualitative research** — turn lectures, interviews or public talks into text for coding in NVivo, MAXQDA, Taguette or a spreadsheet. Always confirm consent, licensing and ethics requirements for your material.

**Research caveat:** auto-generated captions are machine output and may contain recognition errors, missing punctuation or speaker-boundary issues. They are labelled as auto-generated in the UI; validate a sample and document your cleaning decisions before analysis. The JSON/Markdown metadata and the optional `{date}` filename placeholder help you record provenance.

## Responsible research

This extension only retrieves captions/transcripts that YouTube already exposes to your browser. It does not download video or audio, bypass paywalls, or transcribe speech.

- Respect YouTube's Terms of Service, copyright, database rights and the rights of speakers.
- Do not redistribute third-party transcripts without permission.
- Obtain ethics/consent approval where human-subjects research requires it; anonymise personal data when necessary.
- Document retrieval dates, caption type (manual or auto-generated), language, and any cleaning steps in your methodology.
- Check that your use complies with your institution's research data policies.

## Privacy & permissions

**Local by design.** Caption parsing, formatting and file writing happen in your browser. There is no telemetry, no account, no analytics and no server operated by the author. Network requests go only to YouTube domains needed to retrieve caption data, and downloaded files go to your local Downloads folder.

| Permission | Why it is needed |
| --- | --- |
| `downloads` | Save exported text to your Downloads folder/subfolder. |
| `storage` | Remember settings and sync them through your browser account. |
| `contextMenus` | Right-click actions on YouTube pages. |
| `activeTab` | Let the toolbar pop-up read the current tab. |
| `clipboardWrite` | Copy the current transcript to the clipboard. |
| Host access to `*.youtube.com`, `*.youtube-nocookie.com`, `*.googlevideo.com` | Read page caption metadata and fetch caption tracks. |
| `web_accessible_resources` (icons only) | Show the extension icon inside the in-page panel. |

## Architecture

```
YouTubeCapDownloader/
├── manifest.json                    # Manifest V3
├── _locales/en|zh_CN/               # localized extension name, description, action & command text
├── icons/                           # 16 / 32 / 48 / 128 / 256 px icons
├── src/
│   ├── background/service-worker.js # cross-origin fetching, downloads, menus, commands, settings
│   ├── content/
│   │   ├── bridge.js                # MAIN world: intercepts player requests, reads ytInitialPlayerResponse/ytcfg
│   │   ├── parser.js                # json3 / srv3 / VTT / SRT / transcript data parser
│   │   ├── content.js               # Shadow DOM panel, retrieval orchestration, format rendering
│   │   └── content.css              # panel host styles
│   ├── shared/
│   │   ├── defaults.js              # default settings and filename presets
│   │   └── i18n.js                  # English / Simplified Chinese dictionary + runtime helpers
│   ├── options/                     # settings page
│   └── popup/                       # toolbar pop-up
├── scripts/
│   ├── generate-icons.mjs           # zero-dependency icon renderer
│   ├── test-i18n.mjs                # bilingual dictionary / manifest / page-key tests
│   ├── test-parser.mjs              # parser unit tests
│   ├── test-background.mjs          # service-worker logic tests
│   ├── smoke.mjs                    # real-extension smoke test in a headless browser
│   ├── screenshots.mjs              # reproducible UI screenshots + designed posters
│   └── lib/harness.mjs              # CDP/browser test harness
├── docs/
│   ├── screenshots/                 # UI screenshots and designed posters
│   ├── social-preview.png           # GitHub social preview
│   └── …
├── tests/fixture.html               # local mock watch page for smoke tests
├── CITATION.cff
├── CHANGELOG.md
├── CONTRIBUTING.md
├── LICENSE
└── SECURITY.md
```

**Why a MAIN-world bridge?** YouTube's `timedtext` endpoints often require a PO Token bound to the player's own request. `bridge.js` runs at `document-start` in the page's main world, observes the player's `fetch`/XHR traffic for `timedtext`, `get_transcript` and `player` calls, and can re-request caption text with the page's identity. It exchanges results with the isolated content script through `window.postMessage`. The background service worker handles cross-origin requests, InnerTube fallback clients and `chrome.downloads`.

**Retrieval order** (any successful route stops the chain): cached/requested transcript API → caption track (`timedtext`) → InnerTube fallback clients (VISIONOS, ANDROID_VR, IOS, WEB) → player caption channel with PO Token → on-page transcript panel. The status line reports which route succeeded.

## Development & testing

```bash
npm test            # i18n + parser + background unit tests (Node >= 20)
npm run check       # syntax-check every JS entry point
npm run icons       # regenerate icons from scripts/generate-icons.mjs
npm run smoke       # load the real extension in headless Edge/Chromium and check injection
npm run screenshots # regenerate screenshots and designed posters (docs/screenshots)
```

- `npm run smoke` and `npm run screenshots` launch an isolated headless browser with a temporary profile and load the unpacked extension. On Windows they prefer Microsoft Edge because branded Chrome 137+ no longer accepts `--load-extension` from the command line. Set `CHROME_PATH` to override the browser. The smoke test covers panel language switching, the options-page selector, the real toolbar pop-up and live cross-tab synchronization.
- Screenshot generation uses a local mock watch page; it does not require a YouTube login or real video. The extension pages and in-page panel are the real ones.
- After changing files, click **Reload** in `chrome://extensions` and refresh the YouTube tab. Debug logs can be enabled in the options page.

## Links & citation

- **GitHub repository:** [github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter)
- **Author — Michael J. Luo:** [github.com/Michael-Jinrong-Luo](https://github.com/Michael-Jinrong-Luo)
- **Personal homepage / podcast:** [jr-l.com](https://jr-l.com)
- **Issues & feature requests:** [GitHub Issues](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter/issues)
- **Citation metadata:** see [CITATION.cff](CITATION.cff)

```bibtex
@software{luo2026youtubecap,
  author  = {Luo, Michael J.},
  title   = {YouTube Cap Downloader: A Corpus and Discourse Research Caption Collector},
  year    = {2026},
  version = {2.3.0},
  url     = {https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter},
  license = {MIT}
}
```

## License

[MIT](LICENSE) © 2026 Michael J. Luo. You are free to use, modify and share this project with attribution. Third-party YouTube content remains subject to its own rights and platform terms.

---

<a id="chinese"></a>

<div align="center">

<img src="icons/icon128.png" width="104" height="104" alt="YouTube Cap Downloader 图标：叠放的文稿纸页、引号、高亮句与下载徽章">

# YouTube Cap Downloader · 语料库字幕采集器

**专为语料库研究与语篇分析而设计。**

把 YouTube 视频里的字幕与转录文本，整理成可检索、可复用、可跨语言比较的本地语料。

[![Chrome | Edge](https://img.shields.io/badge/Chrome%20%7C%20Edge-116%2B-2563eb?logo=googlechrome&logoColor=white)](#中文安装)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-cc0000)](manifest.json)
[![Version](https://img.shields.io/badge/version-2.3.0-f59e0b)](CHANGELOG.md)
[![Bilingual](https://img.shields.io/badge/interface-English%20%7C%20%E4%B8%AD%E6%96%87-0ea5e9)](#界面语言)
[![License: MIT](https://img.shields.io/badge/license-MIT-16a34a.svg)](LICENSE)
[![Research](https://img.shields.io/badge/built%20for-corpus%20%26%20discourse%20research-7c3aed)](#核心理念)

**跳转：** [English](#english) · [简体中文](#chinese) · [GitHub 仓库](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter) · [作者 GitHub 主页](https://github.com/Michael-Jinrong-Luo) · [个人主页 / 播客 jr-l.com](https://jr-l.com)

</div>

---

## 核心理念

大多数字幕下载工具服务于日常阅读或视频制作；**YouTube Cap Downloader 从一个不同的前提出发：一个 YouTube 视频，就是一个研究现场。** 视频里的字幕与转录文本是活生生的口语语篇数据，值得被有意识地采集、规范地描述，并在视频离开信息流之后仍然可以复用。

这个扩展首先面向**语料库语言学、语篇分析、语用学、社会语言学、媒体与传播研究、语言教育、翻译研究以及质性研究**。它把视频页面变成一个专注的语料采集流程：

1. **采集（Capture）** — 打开视频，选择一条字幕轨，或一次批量导出全部可用语言。
2. **结构化（Structure）** — 选择格式、时间戳方式和文件名规则，让导出结果符合你的项目设计。
3. **建成语料（Build the corpus）** — 把干净的文件保存到本地项目目录，直接用于细读，或导入 AntConc、LancsBox、Sketch Engine、Python、R、电子表格与质性编码软件。

我们的理念很简单：**把时间从折腾导出格式中省下来，用来向文本提出更好的研究问题。** 扩展只负责“采集与导出”这一段：它不做语音转写，不替你标注语篇，也不自动完成分析。

<img src="docs/screenshots/poster-workflow.png" alt="研究工作流海报：From video to corpus, in three moves —— 采集、结构化、建成语料；面向语料库语言学、语篇分析与语言研究。">

## 核心功能

| 方面 | 说明 |
| --- | --- |
| **面向研究的导出** | TXT、SRT、VTT、JSON、Markdown、CSV 六种格式。纯文本适合细读；带时间码的字幕适合对齐与回看；JSON/CSV 适合脚本与统计流程。 |
| **多语言采集** | 可选择任意可用字幕轨，也可用「全部语言」一次批量导出；自动生成与人工字幕分开标注。 |
| **中英双语界面** | 自动跟随浏览器语言选择中文或 English；也可在面板、弹窗或设置页随时手动切换并记住选择。 |
| **文件名预设下拉** | 内置 8 种命名组合，直接选择即可，不必手写模板；同时保留「自定义」占位符输入。 |
| **可追溯的元数据** | JSON/Markdown 带标题、频道、视频 ID、语言、来源链接与导出时间；TXT 可选时间戳或合并段落。 |
| **五条获取通道** | 转录接口 → 字幕轨 `timedtext` → InnerTube 备用客户端 → 播放器字幕通道（复用 PO Token）→ 页面转录面板；任一成功即停止。 |
| **本地项目文件夹** | 直接保存到 `下载目录/YouTube字幕/` 或自定义子文件夹，无需每次弹「另存为」；也可开启每次询问。 |
| **研究工作界面** | 页面内 Shadow DOM 面板，支持深色/浅色主题；另有工具栏弹窗、独立设置页、右键菜单与快捷键（`Alt+Shift+S`、`Alt+Shift+D`）。 |
| **SPA 导航适配** | 在 YouTube 内切换视频无需刷新，面板、标题与字幕轨自动更新。 |
| **隐私优先** | 无统计、无账号、无作者服务器；字幕在本机解析与保存。 |
| **配置可迁移** | 设置通过 `chrome.storage.sync` 同步，也可导出/导入 JSON，方便课题组统一环境。 |

## 界面与设计展示

> 以下截图展示的是**扩展真实界面**（在无头浏览器中加载真实扩展并渲染）。观看页是为截图搭建的本地演示页，视频、频道与字幕轨为示例数据；面板、弹窗、设置页均为扩展本身。英文界面截图见上方，以下为简体中文界面。

<img src="docs/screenshots/hero.png" alt="品牌海报：Built for corpus linguistics and discourse analysis. Turn video captions into research-ready corpus data.">

<p align="center">
  <img src="docs/screenshots/panel-dark-zh.png" alt="简体中文深色主题：演示观看页上的扩展面板，包含语言选择、导出格式、文件名预设、下载按钮与 EN 语言切换按钮。" width="100%">
</p>

<p align="center"><sub><strong>简体中文 · 深色主题</strong> — 页面内采集面板，右上角按钮可直接切换 English。</sub></p>

<p align="center">
  <img src="docs/screenshots/panel-light-zh.png" alt="简体中文浅色主题：面板显示 SRT 导出、自定义文件名模板与四条字幕轨。" width="100%">
</p>

<p align="center"><sub><strong>简体中文 · 浅色主题</strong> — SRT 导出、自定义文件名模板与四条字幕轨。</sub></p>

<p align="center">
  <img src="docs/screenshots/popup-zh.png" width="320" alt="简体中文工具栏弹窗：当前视频、四条字幕轨、下载当前语言、显示/隐藏面板与 EN 语言切换按钮。">
</p>

<p align="center"><sub><strong>简体中文工具栏弹窗</strong> — 当前视频信息、快捷入口与 EN 语言切换按钮。</sub></p>

<p align="center">
  <img src="docs/screenshots/options-zh.png" width="820" alt="简体中文设置页：导出默认项、文件名预设、获取偏好、研究理念说明、GitHub 与 jr-l.com 链接，以及界面语言选择。">
</p>

<p align="center"><sub><strong>简体中文设置页</strong> — 顶部「界面语言」可切换自动、简体中文或 English；其余设置与英文版完全同步。</sub></p>

## 六种导出格式

<img src="docs/screenshots/poster-formats.png" alt="设计海报：One transcript. Six research-ready outputs —— TXT、SRT、VTT、JSON、Markdown、CSV 的样例与用途。">

| 格式 | 适合的研究任务 | 写出什么 |
| --- | --- | --- |
| **TXT** | 细读、纯文本语料流程 | 默认每个字幕片段一行；可选 `[mm:ss]` 时间戳或合并段落；UTF-8。 |
| **SRT** | 字幕对齐、回看、按时间锚定的编码 | 带编号与 `HH:MM:SS,mmm --> HH:MM:SS,mmm` 时间码的字幕段。 |
| **VTT** | 网页播放器与标准化流程 | `WEBVTT` 头与点号毫秒时间码。 |
| **JSON** | 可复现分析流程、自定义脚本 | 标题、频道、视频 ID、语言、链接、导出时间，以及毫秒级的 `subtitles: [{ start, end, text }]`。 |
| **Markdown** | 阅读笔记与人类可读归档 | 元数据标题，加段落文本或带时间戳的条目列表。 |
| **CSV** | 电子表格、R、pandas、标注工具 | UTF-8 BOM，`start,end,text` 表头，字段带引号转义。 |

## 中文安装

**环境要求：** Google Chrome 或 Microsoft Edge **116+**（Manifest V3，`world: "MAIN"` 内容脚本）。当前以开发者模式加载未打包扩展，尚未上架 Chrome 应用商店。

1. 克隆或下载仓库：
   ```bash
   git clone https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter.git
   ```
   或使用 [ZIP 下载](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter/archive/refs/heads/main.zip)。
2. 打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
3. 打开右上角「开发者模式」。
4. 点击「加载已解压的扩展程序」，选择仓库中的 `YouTubeCapDownloader` 文件夹。
5. 打开任意 YouTube 视频页，右下角出现采集面板；若页面在安装前已打开，请刷新一次。

> 从旧版本更新？在扩展管理页点击本扩展的「重新加载」，再刷新 YouTube 页面。

## 界面语言

- **自动跟随浏览器**：默认的「自动」选项会根据浏览器 UI 语言选择界面；中文浏览器使用简体中文，英文或其他暂不支持的语言回退到 English。
- **页面内面板**：点击面板标题栏右侧的 **EN / 中文** 按钮，可立即切换并记住选择。
- **工具栏弹窗**：点击右上角的语言按钮同样可即时切换。
- **设置页**：在顶部「界面语言」中选择「自动（跟随浏览器语言）」「简体中文」或「English」。
- 切换会实时同步到已打开的 YouTube 面板、弹窗、设置页、右键菜单以及 Markdown 导出的元数据标签；扩展名称与描述在 `chrome://extensions` 中也会通过 Chrome `_locales` 跟随浏览器语言。

## 中文使用步骤

1. 打开 YouTube 视频，等待状态栏显示检测到的字幕轨数量。
2. 选择字幕语言（默认按设置里的语言优先级自动选择，中文优先）。
3. 选择导出格式和文件名预设，下方会实时预览保存路径。
4. 点击「下载」，或点「全部语言」批量采集所有字幕轨。
5. 文件默认保存到 `下载目录/YouTube字幕/`（英文界面新安装默认是 `Downloads/YouTube Captions/`），可在面板或设置页修改子文件夹。

## 文件名预设

在面板或设置页的下拉框中直接选择即可，不需要手写模板：

| 预设 | 输出示例 |
| --- | --- |
| 视频标题_视频ID（默认） | `如何制作字幕_dQw4w9WgXcQ.txt` |
| 仅视频标题 | `如何制作字幕.txt` |
| 频道名_视频标题 | `示例频道_如何制作字幕.txt` |
| 视频标题_频道名 | `如何制作字幕_示例频道.txt` |
| 频道名_视频标题_视频ID | `示例频道_如何制作字幕_dQw4w9WgXcQ.txt` |
| 视频标题_频道名_视频ID | `如何制作字幕_示例频道_dQw4w9WgXcQ.txt` |
| 视频标题_语言_视频ID | `如何制作字幕_zh-Hans_dQw4w9WgXcQ.txt` |
| 仅频道名 | `示例频道.txt` |
| 自定义… | 手动填写占位符模板 |

自定义占位符：`{title}`、`{channel}`、`{id}`、`{lang}`、`{date}`（YYYY-MM-DD）、`{time}`（HHMMSS）。非法字符会替换为 `_`，Windows 保留文件名会被处理，重名下载由 Chrome 自动追加序号；批量下载时若模板不含 `{lang}`，会自动补语言后缀避免覆盖。

## 研究应用场景

- **语料库语言学**：跨频道、跨语言、跨时期构建可比语料或专门语料；CSV/JSON 可用于分词与统计流程，TXT 可快速导入 AntConc、LancsBox 等工具检查。
- **语篇分析**：保留时间锚点，在论断与视频中的具体时刻之间来回定位；可用带时间戳文本或 SRT 研究修辞结构、立场、框架、叙事与互动模式。
- **语用学与社会语言学**：采集不同语境中的自然口语，并按频道、日期、语言组织文件，便于对比抽样。
- **媒体与传播研究**：把新闻、讲座、访谈、创作者视频中的公共话语整理成格式一致、可引用的文本档案。
- **语言教育与翻译研究**：汇编多语言教学、阅读、翻译材料。注意：不同字幕轨可能是独立翻译而非严格平行语料，对齐前需核实。
- **质性研究**：把讲座、访谈或公开演讲转成文本，用于 NVivo、MAXQDA、Taguette 或表格编码；务必先确认知情同意、授权与研究伦理要求。

**研究提醒：** 自动生成字幕是机器输出，可能存在识别错误、缺少标点或说话人边界问题。界面会明确标注自动生成轨；分析前请抽样核验，并记录你的清洗规则。JSON/Markdown 元数据和可选的 `{date}` 文件名占位符有助于记录数据来源与采集日期。

## 负责任的研究使用

本扩展只获取 YouTube 已经向你的浏览器提供的字幕/转录文本；不下载视频或音频，不绕过付费墙，也不进行语音转写。

- 遵守 YouTube 服务条款、版权、数据库权利与说话人权利。
- 未经许可不要二次分发第三方转录文本。
- 涉及人类受试者的研究，请按要求取得伦理审查/知情同意，必要时进行匿名化处理。
- 在研究方法中记录采集日期、字幕类型（人工或自动生成）、语言及清洗步骤。
- 确认你的使用方式符合所在机构的研究数据政策。

## 隐私与权限

**本地优先。** 字幕解析、格式转换与文件写入都在浏览器内完成；没有统计、没有账号、没有分析埋点，也没有作者运营的服务器。网络请求只发往获取字幕所需的 YouTube 域名，文件保存到你的本地下载目录。

| 权限 | 用途 |
| --- | --- |
| `downloads` | 保存导出的文本到下载目录/子文件夹。 |
| `storage` | 记住设置，并通过浏览器账号同步。 |
| `contextMenus` | YouTube 页面右键菜单。 |
| `activeTab` | 工具栏弹窗读取当前标签页。 |
| `clipboardWrite` | 复制当前转录文本到剪贴板。 |
| 站点权限 `*.youtube.com` 等 | 读取页面字幕元数据与字幕轨。 |
| `web_accessible_resources`（仅图标） | 在页面内面板显示扩展图标。 |

## 技术架构

- `src/background/service-worker.js`：跨域抓取、InnerTube 备用客户端、`chrome.downloads` 下载、设置持久化、右键菜单与快捷键。
- `src/content/bridge.js`：以 `world: "MAIN"` 在 `document-start` 运行，拦截页面自身的 `timedtext` / `get_transcript` / `player` 请求，读取 `ytInitialPlayerResponse`、`ytcfg`，并通过 `postMessage` 与隔离世界通信。
- `src/content/parser.js`：解析 json3、srv3/XML、WebVTT、SRT、纯文本与转录面板数据，处理滚动字幕去重。
- `src/content/content.js`：Shadow DOM 面板、五通道回退编排、格式渲染、SPA 导航适配。
- `src/options/`、`src/popup/`、`src/shared/defaults.js`：设置页、工具栏弹窗、共享默认值与文件名预设。
- `src/shared/i18n.js` 与 `_locales/`：双语运行时（English / 简体中文，支持自动识别与手动切换）以及扩展名称、描述、快捷键说明的 Chrome 本地化资源。

**为什么需要 MAIN world 桥接？** YouTube 的 `timedtext` 接口通常要求与播放器请求绑定的 PO Token。桥接脚本观察播放器自身的请求并复用其字幕地址/令牌；后台 Service Worker 负责跨域请求和下载。

**获取顺序**（任一通道拿到内容即停止）：缓存的转录接口响应 → 主动请求转录接口 → 字幕轨 `timedtext` → InnerTube 备用客户端（VISIONOS、ANDROID_VR、IOS、WEB）→ 播放器字幕通道（PO Token）→ 页面转录面板。状态栏会显示实际成功的通道。

## 开发与测试

```bash
npm test            # 双语词典 + 解析器 + 后台逻辑单元测试（Node >= 20）
npm run check       # 全部 JS 语法检查
npm run icons       # 重新生成图标
npm run smoke       # 在无头 Edge/Chromium 中加载真实扩展并做冒烟测试
npm run screenshots # 重新生成界面截图与设计海报（docs/screenshots）
```

- `npm run smoke` 与 `npm run screenshots` 会启动独立的无头浏览器和临时配置，不影响日常使用的浏览器。Windows 上优先使用 Microsoft Edge（品牌版 Chrome 137+ 已不再接受命令行 `--load-extension`）；可用 `CHROME_PATH` 指定浏览器路径。
- 截图使用本地模拟观看页，不需要 YouTube 登录或真实视频；扩展页面和页面内面板是真实的。
- 修改代码后，在 `chrome://extensions` 点击本扩展的「重新加载」，并刷新 YouTube 页面；调试日志可在设置页开启。

## 相关链接与引用

- **GitHub 仓库：** [github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter)
- **作者 Michael J. Luo 的 GitHub 主页：** [github.com/Michael-Jinrong-Luo](https://github.com/Michael-Jinrong-Luo)
- **个人主页 / 播客：** [https://jr-l.com](https://jr-l.com)
- **问题反馈与功能建议：** [GitHub Issues](https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter/issues)
- **引用信息：** 见 [CITATION.cff](CITATION.cff)

```bibtex
@software{luo2026youtubecap,
  author  = {Luo, Michael J.},
  title   = {YouTube Cap Downloader: A Corpus and Discourse Research Caption Collector},
  year    = {2026},
  version = {2.3.0},
  url     = {https://github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter},
  license = {MIT}
}
```

## 许可

[MIT](LICENSE) © 2026 Michael J. Luo。欢迎在署名前提下使用、修改与分享。第三方 YouTube 内容仍受其自身权利与平台条款约束。

<div align="center"><sub>Made with care for language researchers. · 为语言研究者用心制作。</sub></div>
