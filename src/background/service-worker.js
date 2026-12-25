/* global YTDL_DEFAULTS, YTDL_SETTINGS_KEY */
/**
 * YouTube Cap Downloader — Service Worker
 *
 * 负责所有需要跨域权限的工作：抓取字幕/转录、InnerTube 请求、下载文件、
 * 设置持久化、右键菜单与快捷键。
 */
importScripts(chrome.runtime.getURL('src/shared/defaults.js'));

const SETTINGS_KEY = (typeof YTDL_SETTINGS_KEY !== 'undefined' && YTDL_SETTINGS_KEY) || 'settings';
const DEFAULTS = YTDL_DEFAULTS;

const ALLOWED_HOST_SUFFIXES = ['youtube.com', 'youtube-nocookie.com', 'googlevideo.com'];
const INNERTUBE_CLIENTS = [
  { clientName: 'VISIONOS', clientVersion: '1.02', deviceMake: 'Apple', deviceModel: 'RealityDevice14,1', osName: 'visionOS', osVersion: '1.0.0.0.0' },
  { clientName: 'ANDROID_VR', clientVersion: '1.60.19', deviceMake: 'Oculus', deviceModel: 'Quest 3', osName: 'Android', osVersion: '12L' },
  { clientName: 'IOS', clientVersion: '20.10.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.4.0.22E240' },
  { clientName: 'WEB', clientVersion: '2.20250312.00.00' }
];
const FALLBACK_API_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';

/* --------------------------------- 工具 --------------------------------- */

async function getSettings() {
  const stored = await chrome.storage.sync.get(SETTINGS_KEY);
  return Object.assign({}, DEFAULTS, stored[SETTINGS_KEY] || {});
}

async function saveSettings(patch) {
  const current = await getSettings();
  const next = Object.assign({}, current, patch || {});
  await chrome.storage.sync.set({ [SETTINGS_KEY]: next });
  return next;
}

function isAllowedHost(hostname) {
  const host = String(hostname || '').toLowerCase();
  return ALLOWED_HOST_SUFFIXES.some((suffix) => host === suffix || host.endsWith('.' + suffix));
}

function assertAllowedUrl(rawUrl) {
  let url;
  try {
    url = new URL(rawUrl);
  } catch (e) {
    throw new Error('无效的请求地址');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    throw new Error('仅支持 http(s) 请求');
  }
  if (!isAllowedHost(url.hostname)) {
    throw new Error('域名不在允许范围内：' + url.hostname);
  }
  return url;
}

async function fetchWithTimeout(url, options, timeoutMs) {
  assertAllowedUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || 20000);
  try {
    const response = await fetch(url, Object.assign({ credentials: 'include', cache: 'no-store', signal: controller.signal }, options));
    return response;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchText(url, timeoutMs) {
  const response = await fetchWithTimeout(url, { method: 'GET' }, timeoutMs);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return await response.text();
}

async function fetchJson(url, options, timeoutMs) {
  const response = await fetchWithTimeout(url, options, timeoutMs);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (e) {
    throw new Error('返回内容不是合法 JSON');
  }
}

function sanitizeSegment(segment) {
  const cleaned = String(segment || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .replace(/[. ]+$/, '')
    .trim()
    .slice(0, 120);
  if (!cleaned || /^\.+$/.test(cleaned)) return '_';
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(cleaned)) return '_' + cleaned;
  return cleaned;
}

function sanitizeRelativePath(path) {
  const parts = String(path || '')
    .replace(/\\/g, '/')
    .split('/')
    .filter((part) => part && part !== '.' && part !== '..')
    .map(sanitizeSegment)
    .filter((part) => part && part !== '.' && part !== '..');
  const joined = parts.join('/');
  return joined || 'youtube-captions.txt';
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(String(text));
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

const MIME_BY_EXT = {
  txt: 'text/plain',
  srt: 'application/x-subrip',
  vtt: 'text/vtt',
  json: 'application/json',
  md: 'text/markdown',
  csv: 'text/csv'
};

/* -------------------------------- 下载 -------------------------------- */

async function downloadOne(payload) {
  const text = String(payload && payload.text != null ? payload.text : '');
  if (!text.trim()) throw new Error('字幕内容为空，已取消下载');
  const filename = sanitizeRelativePath((payload && payload.filename) || 'youtube-captions.txt');
  const ext = (filename.split('.').pop() || 'txt').toLowerCase();
  const mime = (payload && payload.mime) || MIME_BY_EXT[ext] || 'text/plain';
  const dataUrl = 'data:' + mime + ';charset=utf-8;base64,' + toBase64(text);
  const id = await chrome.downloads.download({
    url: dataUrl,
    filename: filename,
    saveAs: !!(payload && payload.saveAs),
    conflictAction: 'uniquify'
  });
  return { downloadId: id, filename: filename };
}

async function downloadBatch(payload) {
  const files = (payload && payload.files) || [];
  if (!Array.isArray(files) || !files.length) throw new Error('没有要下载的文件');
  const gap = Math.max(120, Number(payload.gapMs) || 400);
  const results = [];
  for (let i = 0; i < files.length; i++) {
    try {
      results.push(await downloadOne(files[i]));
    } catch (error) {
      results.push({ error: (error && error.message) || String(error), filename: files[i] && files[i].filename });
    }
    if (i < files.length - 1) await new Promise((resolve) => setTimeout(resolve, gap));
  }
  return { results: results };
}

/* ------------------------------ InnerTube ------------------------------ */

function mapCaptionTracks(tracks, source) {
  return (tracks || [])
    .filter((track) => track && track.baseUrl)
    .map((track) => {
      let name = '';
      try {
        name = (track.name && (track.name.simpleText ||
          (track.name.runs && track.name.runs[0] && track.name.runs[0].text))) || '';
      } catch (e) { /* ignore */ }
      return {
        label: name || track.languageCode || '未知语言',
        languageCode: track.languageCode || '',
        languageName: track.languageName || name || '',
        kind: track.kind || '',
        vssId: track.vssId || '',
        autoGenerated: track.kind === 'asr',
        baseUrl: track.baseUrl,
        source: source
      };
    });
}

async function innertubePlayer(payload) {
  const videoId = payload && payload.videoId;
  if (!videoId) throw new Error('缺少视频 ID');
  const apiKey = (payload && payload.apiKey) || FALLBACK_API_KEY;
  const visitorData = (payload && payload.visitorData) || '';
  const url = 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false&key=' + encodeURIComponent(apiKey);
  const clients = (payload && payload.clients) || INNERTUBE_CLIENTS;
  const errors = [];

  for (const client of clients) {
    try {
      const body = {
        context: {
          client: Object.assign({ hl: 'en', gl: 'US' }, client)
        },
        videoId: videoId,
        contentCheckOk: true,
        racyCheckOk: true
      };
      if (visitorData) body.context.visitorData = visitorData;
      const data = await fetchJson(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        credentials: 'omit'
      }, 15000);
      const tracks = data && data.captions &&
        data.captions.playerCaptionsTracklistRenderer &&
        data.captions.playerCaptionsTracklistRenderer.captionTracks;
      const mapped = mapCaptionTracks(tracks, client.clientName);
      if (mapped.length) {
        return {
          source: client.clientName,
          tracks: mapped,
          title: (data.videoDetails && data.videoDetails.title) || '',
          channel: (data.videoDetails && data.videoDetails.author) || ''
        };
      }
    } catch (error) {
      errors.push(client.clientName + ': ' + ((error && error.message) || error));
    }
  }
  throw new Error('备用通道未取到字幕轨' + (errors.length ? '（' + errors.slice(0, 2).join('；') + '）' : ''));
}

/* --------------------------- 默认语言 / 菜单 --------------------------- */

function createContextMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'ytdl-download',
      title: '下载此视频字幕',
      contexts: ['page', 'video'],
      documentUrlPatterns: ['*://*.youtube.com/watch*', '*://*.youtube.com/shorts/*']
    });
    chrome.contextMenus.create({
      id: 'ytdl-panel',
      title: '显示/隐藏字幕下载面板',
      contexts: ['page'],
      documentUrlPatterns: ['*://*.youtube.com/*']
    });
  });
}

async function sendToTab(tabId, message) {
  if (!tabId) return false;
  try {
    await chrome.tabs.sendMessage(tabId, message);
    return true;
  } catch (error) {
    return false;
  }
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (!tab) return;
  if (info.menuItemId === 'ytdl-download') {
    sendToTab(tab.id, { type: 'ytdl:command', command: 'download-default' });
  } else if (info.menuItemId === 'ytdl-panel') {
    sendToTab(tab.id, { type: 'ytdl:command', command: 'toggle-panel' });
  }
});

chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) return;
  if (command === 'toggle-panel') {
    sendToTab(tab.id, { type: 'ytdl:command', command: 'toggle-panel' });
  } else if (command === 'download-default') {
    sendToTab(tab.id, { type: 'ytdl:command', command: 'download-default' });
  }
});

chrome.runtime.onInstalled.addListener(async (details) => {
  try {
    const stored = await chrome.storage.sync.get(SETTINGS_KEY);
    if (!stored[SETTINGS_KEY]) {
      await chrome.storage.sync.set({ [SETTINGS_KEY]: Object.assign({}, DEFAULTS) });
    } else {
      await chrome.storage.sync.set({ [SETTINGS_KEY]: Object.assign({}, DEFAULTS, stored[SETTINGS_KEY]) });
    }
  } catch (e) { /* ignore */ }
  createContextMenus();
  if (details && details.reason === 'install') {
    chrome.tabs.create({ url: chrome.runtime.getURL('src/options/options.html?welcome=1') });
  }
});

chrome.runtime.onStartup.addListener(() => {
  createContextMenus();
});

/* ------------------------------ 消息路由 ------------------------------ */

const handlers = {
  async 'ytdl:getSettings'() {
    return await getSettings();
  },
  async 'ytdl:updateSettings'(payload) {
    return await saveSettings(payload && payload.patch);
  },
  async 'ytdl:resetSettings'() {
    await chrome.storage.sync.set({ [SETTINGS_KEY]: Object.assign({}, DEFAULTS) });
    return await getSettings();
  },
  async 'ytdl:fetchText'(payload) {
    const url = payload && payload.url;
    if (!url) throw new Error('缺少请求地址');
    return { text: await fetchText(url, payload.timeoutMs) };
  },
  async 'ytdl:fetchJson'(payload) {
    const url = payload && payload.url;
    if (!url) throw new Error('缺少请求地址');
    const init = { method: (payload && payload.method) || 'GET' };
    if (payload && payload.headers) init.headers = payload.headers;
    if (payload && payload.body != null) init.body = payload.body;
    return { data: await fetchJson(url, init, payload.timeoutMs) };
  },
  async 'ytdl:innertubeTracks'(payload) {
    return await innertubePlayer(payload);
  },
  async 'ytdl:download'(payload) {
    return await downloadOne(payload);
  },
  async 'ytdl:downloadBatch'(payload) {
    return await downloadBatch(payload);
  },
  async 'ytdl:openOptions'(payload) {
    const url = chrome.runtime.getURL('src/options/options.html') + (payload && payload.hash ? '#' + payload.hash : '');
    await chrome.tabs.create({ url: url });
    return { opened: true };
  },
  async 'ytdl:openShortcuts'() {
    await chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    return { opened: true };
  },
  async 'ytdl:showBadge'(payload) {
    const text = (payload && payload.text) || '';
    await chrome.action.setBadgeText({ text: text });
    if (text) {
      await chrome.action.setBadgeBackgroundColor({ color: '#d93025' });
    }
    return { ok: true };
  }
};

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const type = message && message.type;
  if (!type || type.indexOf('ytdl:') !== 0) return false;
  const handler = handlers[type];
  if (!handler) {
    sendResponse({ ok: false, error: '未知的消息类型：' + type });
    return false;
  }
  Promise.resolve()
    .then(() => handler(message.payload || {}, sender))
    .then((data) => sendResponse({ ok: true, data: data }))
    .catch((error) => sendResponse({ ok: false, error: (error && error.message) || String(error) }));
  return true;
});
