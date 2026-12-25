/* global YTDL_DEFAULTS, YTDL_EXT_VERSION, YTDL_I18N */
(function () {
  'use strict';

  const I18N = window.YTDL_I18N;
  const DEFAULTS = window.YTDL_DEFAULTS || {};
  const SETTINGS_KEY = 'settings';
  const videoSection = document.getElementById('video');
  const emptySection = document.getElementById('empty');
  const emptyText = document.getElementById('emptyText');
  const emptyHint = document.getElementById('emptyHint');

  let settings = Object.assign({}, DEFAULTS);
  let activeTabId = null;
  let mode = 'loading';
  let info = null;
  let errorMessage = '';

  function byId(id) {
    return document.getElementById(id);
  }

  function currentLanguage() {
    return I18N.resolveLanguage(settings.language);
  }

  function t(key, params) {
    return I18N.translate(currentLanguage(), key, params);
  }

  function isYouTube(url) {
    return /^https?:\/\/([^/]+\.)?(youtube\.com|youtube-nocookie\.com)\//i.test(url || '');
  }

  function isVideoUrl(url) {
    return /\/watch|\/shorts\/|\/live\/|\/embed\//.test(url || '');
  }

  function sendToTab(tabId, message) {
    return new Promise(function (resolve) {
      chrome.tabs.sendMessage(tabId, message, function (response) {
        resolve(chrome.runtime.lastError ? null : response);
      });
    });
  }

  function render() {
    if (mode === 'video' && info) {
      videoSection.hidden = false;
      emptySection.hidden = true;
      byId('videoTitle').textContent = info.title || t('popup.currentVideo');
      byId('videoMeta').textContent =
        (info.channel ? info.channel + ' · ' : '') +
        t('popup.tracks', { count: info.tracks || 0 }) +
        ' · ' + (info.visible ? t('popup.panelShown') : t('popup.panelHidden'));
      return;
    }
    videoSection.hidden = true;
    emptySection.hidden = false;
    if (mode === 'not-video') {
      emptyText.textContent = t('popup.emptyGeneric');
      emptyHint.textContent = t('popup.openVideoHint');
    } else if (mode === 'not-loaded') {
      emptyText.textContent = t('popup.notLoaded');
      emptyHint.textContent = t('popup.refreshHint');
    } else if (mode === 'error') {
      emptyText.textContent = t('popup.readFailed', { error: errorMessage });
      emptyHint.textContent = t('popup.refreshHint');
    } else {
      emptyText.textContent = t('popup.emptyGeneric');
      emptyHint.textContent = t('popup.refreshHint');
    }
  }

  function applyLanguage() {
    const language = currentLanguage();
    I18N.applyToDocument(document, language);
    document.title = t('popup.title');
    byId('popupTagline').textContent = t('popup.tagline', {
      version: window.YTDL_EXT_VERSION || '2.3.0'
    });
    const toggle = byId('langToggle');
    toggle.textContent = language === 'zh' ? 'EN' : '中文';
    toggle.title = t('popup.languageToggle');
    toggle.setAttribute('aria-label', t('popup.languageToggle'));
    render();
    document.documentElement.classList.add('i18n-ready');
  }

  async function loadSettings() {
    try {
      const stored = await chrome.storage.sync.get(SETTINGS_KEY);
      settings = Object.assign({}, DEFAULTS, stored[SETTINGS_KEY] || {});
    } catch (error) {
      settings = Object.assign({}, DEFAULTS);
    }
  }

  async function init() {
    await loadSettings();
    applyLanguage();

    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    activeTabId = tab.id;

    if (!isYouTube(tab.url) || !isVideoUrl(tab.url)) {
      mode = 'not-video';
      render();
      return;
    }

    const response = await sendToTab(tab.id, { type: 'ytdl:getInfo' });
    if (!response || !response.ok) {
      mode = 'not-loaded';
      render();
      return;
    }

    info = response.data || {};
    mode = 'video';
    render();
  }

  byId('download').addEventListener('click', async function () {
    if (activeTabId != null) {
      await sendToTab(activeTabId, { type: 'ytdl:command', command: 'download-default' });
    }
    window.close();
  });
  byId('panel').addEventListener('click', async function () {
    if (activeTabId != null) {
      await sendToTab(activeTabId, { type: 'ytdl:command', command: 'toggle-panel' });
    }
    window.close();
  });

  byId('langToggle').addEventListener('click', async function () {
    const next = currentLanguage() === 'zh' ? 'en' : 'zh';
    settings = Object.assign({}, settings, { language: next });
    try {
      await chrome.storage.sync.set({ [SETTINGS_KEY]: settings });
    } catch (error) { /* ignore */ }
    applyLanguage();
  });

  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area !== 'sync' || !changes.settings || !changes.settings.newValue) return;
    const next = Object.assign({}, DEFAULTS, changes.settings.newValue);
    if ((next.language || 'auto') !== (settings.language || 'auto')) {
      settings = next;
      applyLanguage();
    }
  });

  byId('options').addEventListener('click', function () {
    chrome.runtime.openOptionsPage();
    window.close();
  });

  byId('shortcuts').addEventListener('click', function () {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    window.close();
  });

  init().catch(function (error) {
    mode = 'error';
    errorMessage = error && error.message ? error.message : String(error);
    applyLanguage();
  });
})();
