/**
 * 全局默认设置（普通脚本，供 Service Worker / 内容脚本 / 扩展页面共同加载）
 */
(function (root) {
  'use strict';
  root.YTDL_DEFAULTS = Object.freeze({
    /** 导出格式：txt | srt | vtt | json | md */
    format: 'txt',
    /** 是否在每行前附带时间戳 */
    includeTimestamps: false,
    /** 纯文本导出时是否合并为段落 */
    paragraphMode: false,
    /** 文件名模板，可用 {title} {channel} {id} {lang} {date} {time} */
    filenameTemplate: '{title}_{id}',
    /** 下载到「下载目录」下的子文件夹，留空表示下载目录根 */
    subfolder: 'YouTube字幕',
    /** 每次下载都弹出「另存为」窗口 */
    saveAs: false,
    /** 优先使用 YouTube「转录文本」而不是字幕轨 */
    preferTranscript: true,
    /** 语言优先级，逗号分隔的语言前缀 */
    languagePriority: 'zh,en',
    /** 进入视频页自动展开面板 */
    autoOpenPanel: true,
    /** 批量下载多语言时的间隔（毫秒） */
    batchDelayMs: 400,
    /** 等待播放器字幕请求的超时（毫秒） */
    transcriptTimeoutMs: 15000,
    /** 在控制台输出调试信息 */
    debug: false
  });

  root.YTDL_SETTINGS_KEY = 'settings';
  root.YTDL_EXT_VERSION = '2.2.0';

  /** 文件名模板预设（页面面板与设置页共用） */
  root.YTDL_FILENAME_PRESETS = Object.freeze([
    { value: '{title}_{id}', label: '视频标题_视频ID（默认）' },
    { value: '{title}', label: '仅视频标题' },
    { value: '{channel}_{title}', label: '频道名_视频标题' },
    { value: '{title}_{channel}', label: '视频标题_频道名' },
    { value: '{channel}_{title}_{id}', label: '频道名_视频标题_视频ID' },
    { value: '{title}_{channel}_{id}', label: '视频标题_频道名_视频ID' },
    { value: '{title}_{lang}_{id}', label: '视频标题_语言_视频ID' },
    { value: '{channel}', label: '仅频道名' }
  ]);
}(typeof self !== 'undefined' ? self : this));
