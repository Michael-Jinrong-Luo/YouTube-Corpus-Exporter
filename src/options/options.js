/* global YTDL_DEFAULTS, YTDL_SETTINGS_KEY, YTDL_EXT_VERSION */
(function () {
  'use strict';

  const DEFAULTS = window.YTDL_DEFAULTS || {};
  const KEY = window.YTDL_SETTINGS_KEY || 'settings';
  const PRESETS = window.YTDL_FILENAME_PRESETS || [
    { value: '{title}_{id}', label: '视频标题_视频ID（默认）' },
    { value: '{title}', label: '仅视频标题' },
    { value: '{channel}_{title}', label: '频道名_视频标题' }
  ];
  const FORMAT_EXT = { txt: 'txt', srt: 'srt', vtt: 'vtt', json: 'json', md: 'md', csv: 'csv' };
  const SAMPLE = { title: '示例视频标题', channel: '示例频道', id: 'dQw4w9WgXcQ', lang: 'zh-Hans' };

  const fields = {
    format: byId('format'),
    subfolder: byId('subfolder'),
    ts: byId('ts'),
    paragraph: byId('paragraph'),
    saveAs: byId('saveAs'),
    template: byId('template'),
    templateCustom: byId('templateCustom'),
    preferTranscript: byId('preferTranscript'),
    priority: byId('priority'),
    timeout: byId('timeout'),
    autoOpenPanel: byId('autoOpenPanel'),
    debug: byId('debug'),
    batchDelay: byId('batchDelay')
  };

  let settings = Object.assign({}, DEFAULTS);
  let saveTimer = 0;
  let toastTimer = 0;

  function byId(id) {
    return document.getElementById(id);
  }

  function populateTemplates() {
    PRESETS.forEach(function (preset) {
      const option = document.createElement('option');
      option.value = preset.value;
      option.textContent = preset.label;
      fields.template.appendChild(option);
    });
    const customOption = document.createElement('option');
    customOption.value = '__custom__';
    customOption.textContent = '自定义…';
    fields.template.appendChild(customOption);
  }

  function sanitizeName(name) {
    return String(name || '')
      .replace(/[\\/:*?"<>|\r\n\t]/g, '_')
      .replace(/\s+/g, ' ')
      .replace(/^\.+$/, '_')
      .trim()
      .slice(0, 120);
  }

  function pad(value) {
    return String(value).padStart(2, '0');
  }

  function buildPreview() {
    const now = new Date();
    const values = {
      title: sanitizeName(SAMPLE.title),
      channel: sanitizeName(SAMPLE.channel),
      id: SAMPLE.id,
      lang: SAMPLE.lang,
      date: now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()),
      time: pad(now.getHours()) + pad(now.getMinutes()) + pad(now.getSeconds())
    };
    const template = currentTemplate();
    const base = sanitizeName(template.replace(/\{(title|channel|id|lang|date|time)\}/g, function (_, key) {
      return values[key] || '';
    })) || values.title;
    const folder = sanitizeName(fields.subfolder.value || '');
    const ext = FORMAT_EXT[fields.format.value] || 'txt';
    byId('preview').textContent = (folder ? folder + '/' : '') + base + '.' + ext;
  }

  function currentTemplate() {
    if (fields.template.value === '__custom__') {
      return fields.templateCustom.value.trim() || '{title}_{id}';
    }
    return fields.template.value || '{title}_{id}';
  }

  function syncTemplate() {
    const value = settings.filenameTemplate || '{title}_{id}';
    const preset = PRESETS.find(function (item) { return item.value === value; });
    if (preset) {
      fields.template.value = preset.value;
      fields.templateCustom.hidden = true;
    } else {
      fields.template.value = '__custom__';
      fields.templateCustom.hidden = false;
      fields.templateCustom.value = value;
    }
  }

  function fillForm() {
    fields.format.value = FORMAT_EXT[settings.format] ? settings.format : 'txt';
    fields.subfolder.value = settings.subfolder || '';
    fields.ts.checked = !!settings.includeTimestamps;
    fields.paragraph.checked = !!settings.paragraphMode;
    fields.saveAs.checked = !!settings.saveAs;
    syncTemplate();
    fields.preferTranscript.checked = !!settings.preferTranscript;
    fields.priority.value = settings.languagePriority || 'zh,en';
    fields.timeout.value = Math.round((Number(settings.transcriptTimeoutMs) || 15000) / 1000);
    fields.autoOpenPanel.checked = !!settings.autoOpenPanel;
    fields.debug.checked = !!settings.debug;
    fields.batchDelay.value = Number(settings.batchDelayMs) || 400;
    syncDependentFields();
    buildPreview();
  }

  function syncDependentFields() {
    const format = fields.format.value;
    fields.paragraph.closest('.check').style.opacity = format === 'txt' ? '1' : '0.45';
    fields.ts.closest('.check').style.opacity = format === 'json' || format === 'csv' ? '0.45' : '1';
  }

  function readForm() {
    return {
      format: fields.format.value,
      subfolder: fields.subfolder.value.trim(),
      includeTimestamps: fields.ts.checked,
      paragraphMode: fields.paragraph.checked,
      saveAs: fields.saveAs.checked,
      filenameTemplate: currentTemplate(),
      preferTranscript: fields.preferTranscript.checked,
      languagePriority: fields.priority.value.trim() || 'zh,en',
      transcriptTimeoutMs: Math.min(60000, Math.max(5000, (Number(fields.timeout.value) || 15) * 1000)),
      autoOpenPanel: fields.autoOpenPanel.checked,
      debug: fields.debug.checked,
      batchDelayMs: Math.min(5000, Math.max(120, Number(fields.batchDelay.value) || 400))
    };
  }

  function scheduleSave() {
    buildPreview();
    syncDependentFields();
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 300);
  }

  async function save() {
    settings = Object.assign({}, DEFAULTS, readForm());
    await chrome.storage.sync.set({ [KEY]: settings });
    showToast('已保存');
  }

  function showToast(text) {
    const toast = byId('toast');
    toast.textContent = text;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1600);
  }

  async function load() {
    try {
      const stored = await chrome.storage.sync.get(KEY);
      settings = Object.assign({}, DEFAULTS, stored[KEY] || {});
    } catch (error) {
      settings = Object.assign({}, DEFAULTS);
    }
    fillForm();
  }

  Object.keys(fields).forEach(function (key) {
    if (!fields[key]) return;
    if (key === 'template' || key === 'templateCustom') return;
    fields[key].addEventListener('input', scheduleSave);
    fields[key].addEventListener('change', scheduleSave);
  });

  fields.template.addEventListener('change', function () {
    const isCustom = fields.template.value === '__custom__';
    fields.templateCustom.hidden = !isCustom;
    if (isCustom) {
      if (!fields.templateCustom.value.trim()) fields.templateCustom.value = '{title}_{id}';
      fields.templateCustom.focus();
    }
    scheduleSave();
  });
  fields.templateCustom.addEventListener('input', scheduleSave);
  fields.templateCustom.addEventListener('change', scheduleSave);
  fields.templateCustom.addEventListener('blur', function () {
    if (!fields.templateCustom.value.trim()) {
      fields.templateCustom.value = '{title}_{id}';
      scheduleSave();
    }
  });

  byId('shortcuts').addEventListener('click', function () {
    chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
  });

  byId('reset').addEventListener('click', async function () {
    if (!confirm('恢复默认设置？当前配置将被覆盖。')) return;
    settings = Object.assign({}, DEFAULTS);
    await chrome.storage.sync.set({ [KEY]: settings });
    fillForm();
    showToast('已恢复默认');
  });

  byId('export').addEventListener('click', function () {
    const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'youtube-cap-downloader-settings.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
  });

  byId('import').addEventListener('click', function () {
    byId('importFile').click();
  });

  byId('importFile').addEventListener('change', async function (event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      settings = Object.assign({}, DEFAULTS, parsed, {});
      await chrome.storage.sync.set({ [KEY]: settings });
      fillForm();
      showToast('配置已导入');
    } catch (error) {
      showToast('导入失败：不是有效的配置文件');
    }
    event.target.value = '';
  });

  const versionLabel = window.YTDL_EXT_VERSION || '2.2.0';
  byId('version').textContent = 'v' + versionLabel;
  if (new URLSearchParams(location.search).get('welcome') === '1') {
    byId('welcome').hidden = false;
  }

  populateTemplates();
  load();
})();
