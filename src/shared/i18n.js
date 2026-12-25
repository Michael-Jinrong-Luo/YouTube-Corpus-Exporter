/**
 * YouTube Cap Downloader — 轻量双语运行时（English / 简体中文）
 *
 * 不依赖构建工具：内容脚本、Service Worker、设置页和弹窗都可以直接加载。
 * 语言优先级：用户在设置里手动选择 zh / en；选择 auto 时跟随浏览器 UI 语言。
 * 浏览器语言不在支持范围内时回退到 English。
 */
(function (root) {
  'use strict';

  const MESSAGES = {
    en: {
      /* ---------- Extension pages / popup ---------- */
      'popup.title': 'YouTube Cap Downloader',
      'popup.tagline': 'Built for corpus research · v{version}',
      'popup.currentVideo': 'Current video',
      'popup.tracks': 'Caption tracks: {count}',
      'popup.panelShown': 'Panel visible',
      'popup.panelHidden': 'Panel hidden',
      'popup.downloadCurrent': 'Download captions',
      'popup.togglePanel': 'Show / hide panel',
      'popup.emptyGeneric': 'Use this on a YouTube video page. Collected captions are intended for corpus linguistics and discourse analysis.',
      'popup.openVideoHint': 'Open a YouTube video page to start collecting captions.',
      'popup.notLoaded': 'The caption collector has not loaded on this page yet.',
      'popup.refreshHint': 'Refresh this YouTube page and try again.',
      'popup.settings': 'Settings',
      'popup.shortcuts': 'Shortcuts',
      'popup.readFailed': 'Could not read page info: {error}',
      'popup.languageToggle': 'Switch interface language',
      'popup.switchToEnglish': 'Switch to English',
      'popup.switchToChinese': '切换到中文',

      /* ---------- Options page ---------- */
      'options.title': 'YouTube Cap Downloader · Settings',
      'options.heroSubtitle': 'A YouTube caption and transcript collector for corpus linguistics and discourse analysis',
      'options.languageHeading': 'Interface language',
      'options.languageHint': 'Applies immediately to the panel, pop-up and this page. Choose Auto to follow your browser language.',
      'options.languageAuto': 'Auto (browser language)',
      'options.languageZh': '简体中文',
      'options.languageEn': 'English',
      'options.welcome': '🎉 Installed! Open any YouTube video and the collector panel appears at the bottom right. Press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> to show or hide it.',
      'options.exportHeading': 'Export',
      'options.defaultFormat': 'Default format',
      'options.saveSubfolder': 'Save subfolder',
      'options.subfolderPlaceholder': 'Blank = Downloads root',
      'options.tsLabel': 'Prefix each line with a timestamp [mm:ss]',
      'options.paragraphLabel': 'Merge plain text into paragraphs (easier to read)',
      'options.saveAsLabel': 'Ask where to save each time',
      'options.filenameFormat': 'Filename format',
      'options.placeholdersHint': 'Available placeholders: {title} {channel} {id} {lang} {date} {time}',
      'options.previewLabel': 'Preview: ',
      'options.fetchHeading': 'Retrieval',
      'options.preferTranscript': 'Prefer YouTube’s transcript API (recommended)',
      'options.languagePriority': 'Language priority',
      'options.languagePriorityHint': 'Comma-separated language prefixes used to choose a caption track automatically',
      'options.timeout': 'Channel timeout (seconds)',
      'options.behaviorHeading': 'Interface & behavior',
      'options.autoOpen': 'Show the panel automatically on video pages',
      'options.debug': 'Log debug output to the console',
      'options.batchDelay': 'Batch download delay (ms)',
      'options.batchDelayHint': 'Pause between files when downloading multiple languages',
      'options.shortcuts': 'Keyboard shortcuts',
      'options.openShortcuts': 'Open shortcut settings',
      'options.shortcutsHint': 'Defaults: Alt+Shift+S shows the panel / Alt+Shift+D downloads directly',
      'options.configHeading': 'Configuration',
      'options.exportConfig': 'Export settings',
      'options.importConfig': 'Import settings',
      'options.resetDefaults': 'Restore defaults',
      'options.configHint': 'Settings sync through your browser account (chrome.storage.sync), so they follow you across devices.',
      'options.aboutHeading': 'Designed for corpus linguistics & discourse analysis',
      'options.aboutP1': '<strong>Core idea:</strong> turn captions and transcripts from YouTube videos into local corpus data that is searchable, reusable and comparable across languages. Whether you work in discourse analysis, pragmatics, sociolinguistics, media studies or language teaching, the extension helps you turn video material into well-structured text with traceable sources.',
      'options.aboutP2': 'Six export formats: TXT, SRT, VTT, JSON, Markdown and CSV. Batch-collect multilingual captions, name files by channel, language, video ID or date, and save them straight into a research project folder.',
      'options.aboutP3': 'This extension was rewritten from a userscript as a Manifest V3 extension: a page bridge observes player caption requests, the background worker handles cross-origin fetching, and <code>chrome.downloads</code> saves files to a chosen subfolder without a “Save As” dialog each time.',
      'options.permDownloads': 'Permission <code>downloads</code>: save caption files.',
      'options.permStorage': 'Permission <code>storage</code>: remember your settings.',
      'options.permMenus': 'Permissions <code>contextMenus</code> / <code>clipboardWrite</code>: right-click menu and copy.',
      'options.permHosts': 'Host permission <code>*.youtube.com</code>: read page caption data and download caption tracks.',
      'options.aboutPrivacy': 'Caption content is processed locally and never uploaded to any server. Please respect YouTube’s Terms of Service, copyright, privacy and research ethics, and collect only content you have the right to use.',
      'options.linkRepo': 'GitHub repository',
      'options.linkAuthor': 'Author on GitHub',
      'options.linkPodcast': 'Personal site / podcast',
      'options.saved': 'Saved',
      'options.resetConfirm': 'Restore default settings? Your current configuration will be overwritten.',
      'options.resetDone': 'Defaults restored',
      'options.imported': 'Settings imported',
      'options.importFailed': 'Import failed: not a valid settings file',
      'options.sampleTitle': 'Sample Video Title',
      'options.sampleChannel': 'Sample Channel',

      /* ---------- In-page panel ---------- */
      'panel.title': 'YouTube Cap Downloader',
      'panel.titleTooltip': 'A YouTube caption collector for corpus linguistics and discourse analysis',
      'panel.collapse': 'Collapse / expand',
      'panel.collapseAria': 'Collapse',
      'panel.waitingVideo': 'Waiting for video information…',
      'panel.captionLanguage': 'Caption language',
      'panel.detecting': 'Detecting…',
      'panel.exportFormat': 'Export format',
      'panel.timestampTitle': 'Prefix each line with [mm:ss]',
      'panel.timestamps': 'Timestamps',
      'panel.paragraphMode': 'Merge into paragraphs (plain text only)',
      'panel.filenameFormat': 'Filename format',
      'panel.subfolder': 'Save to subfolder',
      'panel.subfolderPlaceholder': 'Blank = Downloads root',
      'panel.saveAs': 'Ask where to save each time',
      'panel.download': 'Download',
      'panel.batch': 'All languages',
      'panel.copy': 'Copy',
      'panel.detectingCaptions': 'Checking captions…',
      'panel.moreSettings': 'More settings',
      'panel.shortcutHint': 'Alt+Shift+S show/hide',
      'panel.unknownLanguage': 'Unknown language',
      'panel.autoGenerated': ' (auto-generated)',
      'panel.fallbackTag': ' [fallback]',
      'panel.unknownVideo': 'Unknown video',
      'panel.noTracksOption': 'No caption tracks detected',
      'panel.previewPrefix': 'Will save as: {filename}',

      /* ---------- Formats ---------- */
      'format.txt': 'TXT plain text',
      'format.srt': 'SRT subtitles',
      'format.vtt': 'WebVTT subtitles',
      'format.json': 'JSON structured',
      'format.md': 'Markdown notes',
      'format.csv': 'CSV spreadsheet',

      /* ---------- Filename presets ---------- */
      'preset.title_id': 'Video title + video ID (default)',
      'preset.title': 'Video title only',
      'preset.channel_title': 'Channel + video title',
      'preset.title_channel': 'Video title + channel',
      'preset.channel_title_id': 'Channel + title + video ID',
      'preset.title_channel_id': 'Title + channel + video ID',
      'preset.title_lang_id': 'Title + language + video ID',
      'preset.channel': 'Channel only',
      'preset.custom': 'Custom…',

      /* ---------- Status / progress ---------- */
      'status.bridgeError': 'Page bridge not ready. Refresh the YouTube page and try again.',
      'status.noVideo': 'No video ID found. Open a video page.',
      'status.tracksDetected': 'Caption tracks detected: {count}. Ready to collect.',
      'status.noTracksFallback': 'No caption tracks detected. Trying fallback routes…',
      'status.tracksAdded': 'Fallback caption tracks added: {count}',
      'status.readingTranscript': 'Reading YouTube transcript…',
      'status.fetchTranscriptApi': 'Fetching through the transcript API…',
      'status.fetchingTrack': 'Downloading caption track…',
      'status.tryingFallback': 'Trying fallback routes…',
      'status.tryingPanel': 'Trying the on-page transcript panel…',
      'status.fetching': 'Fetching captions…',
      'status.noTracksTryTranscript': 'No caption tracks detected. Trying transcript…',
      'status.doneSingle': 'Done: {count} cues via {method} → {filename}',
      'status.batchFetching': 'Batch-fetching {count} languages…',
      'status.batchProgress': '({index}/{total}) {language}',
      'status.batchProgressDetail': '({index}/{total}) {language}: {message}',
      'status.batchDone': 'Done: downloaded {count} file(s){languageFailures}{downloadFailures}',
      'status.batchLangFail': ', {count} language(s) failed ({detail})',
      'status.batchSaveFail': ', {count} file(s) could not be saved ({detail})',
      'status.copied': 'Copied to clipboard ({count} characters)',
      'status.copyFailed': 'Copy failed: {error}',
      'status.clipboardRejected': 'The browser refused clipboard access.',
      'status.useOnVideo': 'Use this on a YouTube video page.',
      'status.noTracksBatch': 'No caption tracks available for batch export. Try Download to fetch a transcript.',
      'status.noTracksError': 'No caption tracks found. Try again later or open the transcript panel manually.',
      'status.allLangFailed': 'No captions were retrieved for any language. {detail}',
      'status.noCaptionsFound': 'No captions were retrieved. The video may have no captions/transcript, or YouTube may be limiting this network. You can open “Show transcript” manually and try again.',
      'status.bridgeTimeout': 'Page did not respond in time ({action}). Refresh the page and try again.',
      'status.bridgeFailed': 'Page action failed.',
      'status.backgroundNoResponse': 'No response from the background service worker. Reload the extension.',
      'status.backgroundFailed': 'Background request failed.',
      'status.noTracksAvailable': 'No caption tracks available.',
      'status.copyNoCaptions': 'No captions available to copy.',
      'status.settingsLanguage': 'Interface language: {language}',

      /* ---------- Retrieval methods ---------- */
      'method.transcriptCache': 'transcript API (cache)',
      'method.transcriptApi': 'transcript API',
      'method.track': 'caption track',
      'method.trackPlayer': 'caption track (player channel)',
      'method.playerChannel': 'player caption channel',
      'method.fallback': 'fallback channel ({source})',
      'method.panel': 'on-page transcript panel',

      /* ---------- Export metadata ---------- */
      'export.defaultTitle': 'YouTube captions',
      'export.unknownChannel': 'Unknown channel',
      'export.unknown': 'Unknown',
      'export.channel': 'Channel',
      'export.video': 'Video',
      'export.language': 'Language',
      'export.exportedAt': 'Exported',

      /* ---------- Background / menus / errors ---------- */
      'menu.download': 'Download captions for this video',
      'menu.togglePanel': 'Show/hide caption collector',
      'err.invalidUrl': 'Invalid request URL',
      'err.protocol': 'Only http(s) requests are supported',
      'err.domain': 'Domain not allowed: {host}',
      'err.json': 'Response is not valid JSON',
      'err.emptyCaption': 'Caption content is empty; download cancelled',
      'err.noFiles': 'No files to download',
      'err.noVideoId': 'Missing video ID',
      'err.fallbackTracks': 'Fallback routes returned no caption tracks{detail}',
      'err.fallbackDetail': ' ({detail})',
      'err.missingUrl': 'Missing request URL',
      'err.unknownMessage': 'Unknown message type: {type}',
      'list.separator': '; '
    },

    zh: {
      /* ---------- Extension pages / popup ---------- */
      'popup.title': 'YouTube 语料采集器',
      'popup.tagline': '为语料库研究而设计 · v{version}',
      'popup.currentVideo': '当前视频',
      'popup.tracks': '{count} 条字幕轨',
      'popup.panelShown': '面板已显示',
      'popup.panelHidden': '面板已隐藏',
      'popup.downloadCurrent': '下载当前语言',
      'popup.togglePanel': '显示 / 隐藏面板',
      'popup.emptyGeneric': '请在 YouTube 视频页面使用，采集的字幕将用于语料库研究与语篇分析。',
      'popup.openVideoHint': '打开 YouTube 视频页即可开始采集字幕。',
      'popup.notLoaded': '当前页面还没有加载采集器。',
      'popup.refreshHint': '请刷新此 YouTube 页面后再试。',
      'popup.settings': '设置',
      'popup.shortcuts': '快捷键',
      'popup.readFailed': '读取页面信息失败：{error}',
      'popup.languageToggle': '切换界面语言',
      'popup.switchToEnglish': 'Switch to English',
      'popup.switchToChinese': '切换到中文',

      /* ---------- Options page ---------- */
      'options.title': 'YouTube 语料采集器 · 设置',
      'options.heroSubtitle': '面向语料库研究与语篇分析的 YouTube 字幕 / 转录文本采集器',
      'options.languageHeading': '界面语言',
      'options.languageHint': '立即应用到面板、弹窗和本页。选择「自动」时跟随浏览器语言。',
      'options.languageAuto': '自动（跟随浏览器语言）',
      'options.languageZh': '简体中文',
      'options.languageEn': 'English',
      'options.welcome': '🎉 安装成功！打开任意 YouTube 视频，右下角会出现采集面板；按 <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>S</kbd> 可随时显示或隐藏。',
      'options.exportHeading': '导出',
      'options.defaultFormat': '默认格式',
      'options.saveSubfolder': '保存子文件夹',
      'options.subfolderPlaceholder': '留空 = 下载目录根目录',
      'options.tsLabel': '在每行前加时间戳 [mm:ss]',
      'options.paragraphLabel': '纯文本合并为段落（更易阅读）',
      'options.saveAsLabel': '每次下载都询问保存位置',
      'options.filenameFormat': '文件名格式',
      'options.placeholdersHint': '可用占位符：{title} {channel} {id} {lang} {date} {time}',
      'options.previewLabel': '预览：',
      'options.fetchHeading': '获取',
      'options.preferTranscript': '优先使用 YouTube「转录文本」接口（推荐）',
      'options.languagePriority': '语言优先级',
      'options.languagePriorityHint': '逗号分隔的语言前缀，用于自动选择字幕轨',
      'options.timeout': '通道超时（秒）',
      'options.behaviorHeading': '界面与行为',
      'options.autoOpen': '进入视频页自动显示面板',
      'options.debug': '控制台输出调试日志',
      'options.batchDelay': '批量下载间隔（毫秒）',
      'options.batchDelayHint': '多语言批量下载时，每个文件之间的等待时间',
      'options.shortcuts': '键盘快捷键',
      'options.openShortcuts': '打开快捷键设置',
      'options.shortcutsHint': '默认 Alt+Shift+S 显示面板 / Alt+Shift+D 直接下载',
      'options.configHeading': '配置管理',
      'options.exportConfig': '导出配置',
      'options.importConfig': '导入配置',
      'options.resetDefaults': '恢复默认设置',
      'options.configHint': '配置通过浏览器账号同步（chrome.storage.sync），换设备也会保留。',
      'options.aboutHeading': '为语料库研究与语篇分析而设计',
      'options.aboutP1': '<strong>核心理念：</strong>把 YouTube 视频中的字幕与转录文本，快速整理成可检索、可复用、可跨语言比较的本地语料。无论是做话语分析、语用学、社会语言学、媒体研究还是语言教学研究，都可以用它把视频材料变成结构清晰、来源可溯的文本数据。',
      'options.aboutP2': '支持 TXT / SRT / VTT / JSON / Markdown / CSV 六种导出格式；可批量采集多语言字幕，按频道、语言、视频 ID、日期等规则命名文件，直接保存到研究项目目录。',
      'options.aboutP3': '本扩展由油猴脚本重写为 Manifest V3 扩展：使用页面桥接脚本拦截播放器字幕请求，配合后台跨域抓取与 <code>chrome.downloads</code> 下载，无需打开“另存为”窗口即可保存到指定子目录。',
      'options.permDownloads': '权限 <code>downloads</code>：保存字幕文件；',
      'options.permStorage': '权限 <code>storage</code>：记住你的设置；',
      'options.permMenus': '权限 <code>contextMenus</code> / <code>clipboardWrite</code>：右键菜单与复制功能；',
      'options.permHosts': '站点权限 <code>*.youtube.com</code>：读取页面字幕数据与下载字幕轨。',
      'options.aboutPrivacy': '字幕内容仅在本机处理，不会上传到任何服务器。请遵守 YouTube 服务条款及相关版权、隐私与研究伦理规范，仅采集你有权使用的内容。',
      'options.linkRepo': 'GitHub 仓库',
      'options.linkAuthor': '作者 GitHub 主页',
      'options.linkPodcast': '个人主页 / 播客',
      'options.saved': '已保存',
      'options.resetConfirm': '恢复默认设置？当前配置将被覆盖。',
      'options.resetDone': '已恢复默认',
      'options.imported': '配置已导入',
      'options.importFailed': '导入失败：不是有效的配置文件',
      'options.sampleTitle': '示例视频标题',
      'options.sampleChannel': '示例频道',

      /* ---------- In-page panel ---------- */
      'panel.title': 'YouTube 语料采集器',
      'panel.titleTooltip': '面向语料库研究与语篇分析的 YouTube 字幕采集器',
      'panel.collapse': '折叠/展开',
      'panel.collapseAria': '折叠',
      'panel.waitingVideo': '等待视频信息…',
      'panel.captionLanguage': '字幕语言',
      'panel.detecting': '检测中…',
      'panel.exportFormat': '导出格式',
      'panel.timestampTitle': '在每行前添加 [mm:ss]',
      'panel.timestamps': '时间戳',
      'panel.paragraphMode': '合并为段落（仅纯文本）',
      'panel.filenameFormat': '文件名格式',
      'panel.subfolder': '保存到子文件夹',
      'panel.subfolderPlaceholder': '留空 = 下载目录根目录',
      'panel.saveAs': '每次询问保存位置',
      'panel.download': '下载',
      'panel.batch': '全部语言',
      'panel.copy': '复制',
      'panel.detectingCaptions': '正在检测字幕…',
      'panel.moreSettings': '更多设置',
      'panel.shortcutHint': 'Alt+Shift+S 显示/隐藏',
      'panel.unknownLanguage': '未知语言',
      'panel.autoGenerated': '（自动生成）',
      'panel.fallbackTag': ' [备用]',
      'panel.unknownVideo': '未知视频',
      'panel.noTracksOption': '未检测到字幕轨道',
      'panel.previewPrefix': '保存为：{filename}',

      /* ---------- Formats ---------- */
      'format.txt': 'TXT 纯文本',
      'format.srt': 'SRT 字幕',
      'format.vtt': 'WebVTT 字幕',
      'format.json': 'JSON 结构化',
      'format.md': 'Markdown 笔记',
      'format.csv': 'CSV 表格',

      /* ---------- Filename presets ---------- */
      'preset.title_id': '视频标题_视频ID（默认）',
      'preset.title': '仅视频标题',
      'preset.channel_title': '频道名_视频标题',
      'preset.title_channel': '视频标题_频道名',
      'preset.channel_title_id': '频道名_视频标题_视频ID',
      'preset.title_channel_id': '视频标题_频道名_视频ID',
      'preset.title_lang_id': '视频标题_语言_视频ID',
      'preset.channel': '仅频道名',
      'preset.custom': '自定义…',

      /* ---------- Status / progress ---------- */
      'status.bridgeError': '页面桥接未就绪：请刷新 YouTube 页面后重试。',
      'status.noVideo': '未找到视频 ID，请打开一个视频页面',
      'status.tracksDetected': '检测到 {count} 条字幕轨，可开始下载',
      'status.noTracksFallback': '未检测到字幕轨，尝试备用通道…',
      'status.tracksAdded': '已补充 {count} 条备用字幕轨',
      'status.readingTranscript': '正在读取 YouTube 转录文本…',
      'status.fetchTranscriptApi': '正在通过转录接口获取…',
      'status.fetchingTrack': '正在下载字幕轨…',
      'status.tryingFallback': '正在尝试备用通道…',
      'status.tryingPanel': '正在尝试页面转录面板…',
      'status.fetching': '正在获取字幕…',
      'status.noTracksTryTranscript': '未检测到字幕轨，尝试转录文本…',
      'status.doneSingle': '完成：{count} 段字幕（{method}）→ {filename}',
      'status.batchFetching': '正在批量获取 {count} 种语言…',
      'status.batchProgress': '（{index}/{total}）{language}',
      'status.batchProgressDetail': '（{index}/{total}）{language}：{message}',
      'status.batchDone': '完成：已下载 {count} 个文件{languageFailures}{downloadFailures}',
      'status.batchLangFail': '，{count} 种语言获取失败（{detail}）',
      'status.batchSaveFail': '，{count} 个文件保存失败（{detail}）',
      'status.copied': '已复制到剪贴板（{count} 字符）',
      'status.copyFailed': '复制失败：{error}',
      'status.clipboardRejected': '浏览器拒绝了剪贴板写入',
      'status.useOnVideo': '请在 YouTube 视频页面使用',
      'status.noTracksBatch': '没有可用字幕轨，无法批量下载；可先尝试「下载」获取转录文本',
      'status.noTracksError': '没有可用字幕轨，请稍后重试或手动打开转录文本',
      'status.allLangFailed': '所有语言都未取到字幕。{detail}',
      'status.noCaptionsFound': '没有获取到字幕。可能该视频没有字幕/转录文本，或 YouTube 限制了当前网络。可手动打开「显示转录文本」面板后重试。',
      'status.bridgeTimeout': '页面响应超时（{action}），请刷新页面后重试',
      'status.bridgeFailed': '页面操作失败',
      'status.backgroundNoResponse': '后台没有响应，请重新加载扩展',
      'status.backgroundFailed': '后台请求失败',
      'status.noTracksAvailable': '没有可用字幕轨',
      'status.copyNoCaptions': '还没有可复制的字幕，请先下载一次',
      'status.settingsLanguage': '界面语言：{language}',

      /* ---------- Retrieval methods ---------- */
      'method.transcriptCache': '转录接口（缓存）',
      'method.transcriptApi': '转录接口',
      'method.track': '字幕轨',
      'method.trackPlayer': '字幕轨（播放器通道）',
      'method.playerChannel': '播放器字幕通道',
      'method.fallback': '备用通道（{source}）',
      'method.panel': '页面转录面板',

      /* ---------- Export metadata ---------- */
      'export.defaultTitle': 'YouTube 字幕',
      'export.unknownChannel': '未知频道',
      'export.unknown': '未知',
      'export.channel': '频道',
      'export.video': '视频',
      'export.language': '语言',
      'export.exportedAt': '导出时间',

      /* ---------- Background / menus / errors ---------- */
      'menu.download': '下载此视频字幕',
      'menu.togglePanel': '显示/隐藏字幕采集面板',
      'err.invalidUrl': '无效的请求地址',
      'err.protocol': '仅支持 http(s) 请求',
      'err.domain': '域名不在允许范围内：{host}',
      'err.json': '返回内容不是合法 JSON',
      'err.emptyCaption': '字幕内容为空，已取消下载',
      'err.noFiles': '没有要下载的文件',
      'err.noVideoId': '缺少视频 ID',
      'err.fallbackTracks': '备用通道未取到字幕轨{detail}',
      'err.fallbackDetail': '（{detail}）',
      'err.missingUrl': '缺少请求地址',
      'err.unknownMessage': '未知的消息类型：{type}',
      'list.separator': '；'
    }
  };

  const SUPPORTED_LANGUAGES = ['auto', 'zh', 'en'];

  function getUiLanguage() {
    try {
      if (root.chrome && root.chrome.i18n && typeof root.chrome.i18n.getUILanguage === 'function') {
        return root.chrome.i18n.getUILanguage() || '';
      }
    } catch (e) { /* ignore */ }
    return '';
  }

  /**
   * 纯函数：根据浏览器语言列表 / UI 语言选择 zh 或 en。
   * 只支持中文和英文；其他语言回退到 English。
   */
  function detectBrowserLanguage(languages, uiLanguage) {
    const candidates = [];
    if (uiLanguage) candidates.push(uiLanguage);
    if (Array.isArray(languages)) {
      for (let i = 0; i < languages.length; i++) candidates.push(languages[i]);
    }
    for (let i = 0; i < candidates.length; i++) {
      const value = String(candidates[i] || '').toLowerCase().replace('_', '-');
      if (value === 'zh' || value.indexOf('zh-') === 0) return 'zh';
      if (value === 'en' || value.indexOf('en-') === 0) return 'en';
    }
    return 'en';
  }

  function detectLanguage() {
    let languages = [];
    try {
      if (typeof navigator !== 'undefined') {
        if (Array.isArray(navigator.languages)) languages = navigator.languages.slice();
        if (!languages.length && navigator.language) languages = [navigator.language];
      }
    } catch (e) { /* ignore */ }
    return detectBrowserLanguage(languages, getUiLanguage());
  }

  /**
   * preference: 'auto' | 'zh' | 'en'。也可以显式传入 env 用于测试。
   */
  function resolveLanguage(preference, env) {
    if (preference === 'zh' || preference === 'en') return preference;
    if (env) {
      return detectBrowserLanguage(env.languages || [], env.uiLanguage || '');
    }
    return detectLanguage();
  }

  function resolveParam(value, lang) {
    if (value && typeof value === 'object' && typeof value.messageKey === 'string') {
      return translate(lang, value.messageKey, value.params || {});
    }
    return value == null ? '' : String(value);
  }

  function translate(lang, key, params) {
    const dict = MESSAGES[lang] || MESSAGES.en;
    let template = Object.prototype.hasOwnProperty.call(dict, key) ? dict[key] : MESSAGES.en[key];
    if (template == null) template = key;
    if (!params) return template;
    return template.replace(/\{(\w+)\}/g, function (match, name) {
      if (!Object.prototype.hasOwnProperty.call(params, name)) return match;
      return resolveParam(params[name], lang);
    });
  }

  /**
   * 将 data-i18n* 属性应用到普通 DOM（设置页、弹窗）。
   * 内容脚本的面板在 Shadow DOM 中自行生成 HTML，不走这里。
   */
  function applyToDocument(doc, lang) {
    if (!doc) return;
    doc.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    const textNodes = doc.querySelectorAll('[data-i18n]');
    for (let i = 0; i < textNodes.length; i++) {
      const el = textNodes[i];
      el.textContent = translate(lang, el.getAttribute('data-i18n'));
    }
    const htmlNodes = doc.querySelectorAll('[data-i18n-html]');
    for (let i = 0; i < htmlNodes.length; i++) {
      const el = htmlNodes[i];
      el.innerHTML = translate(lang, el.getAttribute('data-i18n-html'));
    }
    const placeholders = doc.querySelectorAll('[data-i18n-placeholder]');
    for (let i = 0; i < placeholders.length; i++) {
      const el = placeholders[i];
      el.setAttribute('placeholder', translate(lang, el.getAttribute('data-i18n-placeholder')));
    }
    const titles = doc.querySelectorAll('[data-i18n-title]');
    for (let i = 0; i < titles.length; i++) {
      const el = titles[i];
      el.setAttribute('title', translate(lang, el.getAttribute('data-i18n-title')));
    }
    const aria = doc.querySelectorAll('[data-i18n-aria-label]');
    for (let i = 0; i < aria.length; i++) {
      const el = aria[i];
      el.setAttribute('aria-label', translate(lang, el.getAttribute('data-i18n-aria-label')));
    }
  }

  root.YTDL_I18N = {
    MESSAGES: MESSAGES,
    SUPPORTED_LANGUAGES: SUPPORTED_LANGUAGES,
    detectBrowserLanguage: detectBrowserLanguage,
    detectLanguage: detectLanguage,
    resolveLanguage: resolveLanguage,
    translate: translate,
    applyToDocument: applyToDocument
  };
}(typeof self !== 'undefined' ? self : this));
