(function () {
  'use strict';

  const videoSection = document.getElementById('video');
  const emptySection = document.getElementById('empty');
  const emptyText = document.getElementById('emptyText');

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

  async function init() {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;

    if (!isYouTube(tab.url) || !isVideoUrl(tab.url)) {
      emptyText.textContent = '请在 YouTube 视频页面使用，采集的字幕将用于语料库研究与语篇分析。';
      return;
    }

    const response = await sendToTab(tab.id, { type: 'ytdl:getInfo' });
    if (!response || !response.ok) {
      emptyText.textContent = '当前页面还没有加载下载器。';
      emptySection.querySelector('small').textContent = '请刷新此 YouTube 页面后再试。';
      return;
    }

    const info = response.data || {};
    videoSection.hidden = false;
    emptySection.hidden = true;
    document.getElementById('videoTitle').textContent = info.title || '当前视频';
    document.getElementById('videoMeta').textContent =
      (info.channel ? info.channel + ' · ' : '') + (info.tracks || 0) + ' 条字幕轨' +
      (info.visible ? ' · 面板已显示' : ' · 面板已隐藏');

    document.getElementById('download').addEventListener('click', async function () {
      await sendToTab(tab.id, { type: 'ytdl:command', command: 'download-default' });
      window.close();
    });
    document.getElementById('panel').addEventListener('click', async function () {
      await sendToTab(tab.id, { type: 'ytdl:command', command: 'toggle-panel' });
      window.close();
    });
  }

  document.getElementById('options').addEventListener('click', function () {
    chrome.runtime.openOptionsPage();
    window.close();
  });

  document.getElementById('shortcuts').addEventListener('click', function () {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    window.close();
  });

  init().catch(function (error) {
    emptyText.textContent = '读取页面信息失败：' + (error.message || error);
  });
})();
