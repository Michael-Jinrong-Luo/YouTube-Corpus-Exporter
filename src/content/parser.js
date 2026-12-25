/* eslint-disable no-var */
/**
 * YouTube Cap Downloader — 字幕解析器
 * 在内容脚本中作为普通脚本加载，挂载到 window.YTDL_PARSER。
 * 支持：json3 / srv3(XML) / VTT / SRT / 纯文本 / get_transcript 面板数据。
 */
(function (global) {
  'use strict';
  if (global.YTDL_PARSER) return;

  function decodeEntities(input) {
    var str = String(input == null ? '' : input);
    if (!str) return '';
    if (typeof DOMParser !== 'function') {
      return str
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ');
    }
    try {
      var doc = new DOMParser().parseFromString('<x>' + str + '</x>', 'text/html');
      return doc.documentElement ? doc.documentElement.textContent || '' : str;
    } catch (e) {
      return str;
    }
  }

  function cleanLine(input) {
    var x = decodeEntities(input);
    x = x.replace(/<[^>]*>/g, ' ');
    x = x.replace(/\{\\[^}]*\}/g, '');
    x = x.replace(/[\u200b\ufeff\u200e\u200f]/g, '');
    x = x.replace(/\s+/g, ' ').trim();
    return x;
  }

  function toMs(value) {
    var n = Number(value);
    return isFinite(n) ? Math.max(0, Math.round(n)) : null;
  }

  function pair(start, end) {
    var s = toMs(start);
    var e = toMs(end);
    if (s == null && e == null) return { start: null, end: null };
    if (s == null) s = Math.max(0, e - 2000);
    if (e == null || e < s) e = s + 2000;
    return { start: s, end: e };
  }

  /** 解析 VTT / SRT 时间轴，如 00:01:02.345 / 01:02,345 */
  function parseTimestamp(text) {
    var m = String(text || '').match(/(?:(\d+):)?(\d{1,2}):(\d{2})(?:[.,](\d{1,3}))?/);
    if (!m) return null;
    var ms = Number(((m[4] || '0') + '000').slice(0, 3));
    return ((Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000) + ms;
  }

  function item(text, start, end) {
    var t = cleanLine(text);
    if (!t) return null;
    var p = pair(start, end);
    return { text: t, start: p.start, end: p.end };
  }

  /** 去重：完全重复、逐字滚动字幕（后一行包含前一行）合并为一行 */
  function dedupe(items) {
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it || !it.text) continue;
      var prev = out[out.length - 1];
      if (!prev) { out.push(it); continue; }

      if (prev.text === it.text) {
        prev.end = Math.max(prev.end || 0, it.end || 0) || prev.end;
        if (prev.start == null) prev.start = it.start;
        continue;
      }
      if (it.text.indexOf(prev.text) === 0 && it.text.length > prev.text.length) {
        prev.text = it.text;
        prev.end = Math.max(prev.end || 0, it.end || 0) || it.end;
        continue;
      }
      if (prev.text.indexOf(it.text) === 0) {
        prev.end = Math.max(prev.end || 0, it.end || 0) || prev.end;
        continue;
      }
      out.push(it);
    }
    return out;
  }

  function parseJson3(raw) {
    var data = JSON.parse(raw);
    var events = data && data.events;
    if (!Array.isArray(events)) return [];
    var items = [];
    for (var i = 0; i < events.length; i++) {
      var ev = events[i];
      if (!ev || !ev.segs) continue;
      var buf = '';
      for (var k = 0; k < ev.segs.length; k++) buf += ev.segs[k].utf8 || '';
      if (!buf.trim()) continue;
      var start = toMs(ev.tStartMs);
      var dur = toMs(ev.dDurationMs);
      var next = i + 1 < events.length ? toMs(events[i + 1].tStartMs) : null;
      var end = start != null ? (dur ? start + dur : (next != null ? next : start + 2000)) : null;
      var it = item(buf, start, end);
      if (it) items.push(it);
    }
    return items;
  }

  function parseXml(raw) {
    if (typeof DOMParser !== 'function') return [];
    var doc = new DOMParser().parseFromString(raw, 'text/xml');
    var nodes = doc.querySelectorAll('text');
    var items = [];
    for (var i = 0; i < nodes.length; i++) {
      var node = nodes[i];
      var start = node.getAttribute('start');
      var dur = node.getAttribute('dur');
      var startMs = start != null ? parseFloat(start) * 1000 : null;
      var endMs = startMs != null && dur != null ? startMs + parseFloat(dur) * 1000 : null;
      var it = item(node.textContent, startMs, endMs);
      if (it) items.push(it);
    }
    return items;
  }

  function parseCueText(raw) {
    var blocks = String(raw || '').split(/\r?\n\r?\n/);
    var items = [];
    for (var b = 0; b < blocks.length; b++) {
      var lines = blocks[b].split(/\r?\n/);
      var textParts = [];
      var start = null;
      var end = null;
      for (var q = 0; q < lines.length; q++) {
        var line = cleanLine(lines[q]);
        if (!line) continue;
        if (/^WEBVTT/i.test(line)) continue;
        if (/^(NOTE|STYLE|REGION|Kind|Language)\s*:/i.test(line)) continue;
        if (/^\d+$/.test(line) && textParts.length === 0 && start == null) continue;
        if (line.indexOf('-->') !== -1) {
          var sides = line.split('-->');
          start = parseTimestamp(sides[0]);
          end = parseTimestamp(sides[1]);
          continue;
        }
        textParts.push(line);
      }
      if (!textParts.length || start == null) continue;
      var it = item(textParts.join(' '), start, end);
      if (it) items.push(it);
    }
    return items;
  }

  function parsePlain(raw) {
    var items = [];
    var blocks = String(raw || '').split(/\r?\n\s*\r?\n/);
    for (var i = 0; i < blocks.length; i++) {
      var line = cleanLine(blocks[i].replace(/\r?\n/g, ' '));
      if (!line) continue;
      items.push({ text: line, start: null, end: null });
    }
    return items;
  }

  /**
   * 解析原始字幕内容。
   * @param {string} raw
   * @returns {{text:string,start:number|null,end:number|null}[]}
   */
  function parse(raw) {
    var text = String(raw || '').trim();
    if (!text) return [];
    if (text.charAt(0) === '{') {
      try {
        return dedupe(parseJson3(text));
      } catch (e) {
        return [];
      }
    }
    if (text.charAt(0) === '<') {
      try {
        return dedupe(parseXml(text));
      } catch (e) {
        return [];
      }
    }
    var cues = parseCueText(text);
    if (cues.length) return dedupe(cues);
    return dedupe(parsePlain(text));
  }

  /** 从 get_transcript 返回的 JSON 中提取字幕段 */
  function parseTranscriptData(data) {
    var items = [];
    var seen = 0;
    var stack = [data];
    while (stack.length && seen < 200000) {
      var obj = stack.pop();
      seen++;
      if (!obj || typeof obj !== 'object') continue;
      if (Array.isArray(obj)) {
        for (var a = obj.length - 1; a >= 0; a--) stack.push(obj[a]);
        continue;
      }
      if (obj.transcriptSegmentRenderer) {
        var seg = obj.transcriptSegmentRenderer;
        var snippet = seg.snippet || {};
        var text = (snippet.runs || []).map(function (r) { return r.text || ''; }).join('') || snippet.simpleText || '';
        var start = toMs(seg.startMs);
        var end = seg.endMs != null ? toMs(seg.endMs) : (start != null ? start + 2000 : null);
        var it = item(text, start, end);
        if (it) items.push(it);
      }
      if (obj.transcriptCueRenderer) {
        var cue = obj.transcriptCueRenderer;
        var cueText = cue.cue || {};
        var txt = (cueText.runs || []).map(function (r) { return r.text || ''; }).join('') || cueText.simpleText || '';
        var cStart = toMs(cue.startMs);
        var cEnd = cue.endMs != null ? toMs(cue.endMs) : (cStart != null ? cStart + 2000 : null);
        var cit = item(txt, cStart, cEnd);
        if (cit) items.push(cit);
      }
      var children = [];
      for (var key in obj) {
        if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
        if (key === 'transcriptSegmentRenderer' || key === 'transcriptCueRenderer') continue;
        var value = obj[key];
        if (value && typeof value === 'object') children.push(value);
      }
      for (var c = children.length - 1; c >= 0; c--) {
        stack.push(children[c]);
      }
    }
    return dedupe(items);
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  /** [mm:ss] / [h:mm:ss] */
  function formatTimestamp(ms) {
    if (ms == null || !isFinite(ms)) return '';
    var total = Math.max(0, Math.floor(Number(ms) / 1000));
    var h = Math.floor(total / 3600);
    var m = Math.floor((total % 3600) / 60);
    var s = total % 60;
    return (h ? h + ':' + pad(m) : pad(m)) + ':' + pad(s);
  }

  function formatClock(ms, sep) {
    var total = Math.max(0, Math.round(Number(ms) || 0));
    var h = Math.floor(total / 3600000);
    var m = Math.floor((total % 3600000) / 60000);
    var s = Math.floor((total % 60000) / 1000);
    var ml = total % 1000;
    return pad(h) + ':' + pad(m) + ':' + pad(s) + (sep || ',') + String(ml).padStart(3, '0');
  }

  /** 把零散行整理为可读段落（按句末标点断句，限制段落长度） */
  function toParagraphs(items, maxLen) {
    var limit = maxLen || 480;
    var paragraphs = [];
    var buf = '';
    for (var i = 0; i < items.length; i++) {
      var text = items[i].text;
      if (!text) continue;
      buf += (buf && /[A-Za-z0-9]$/.test(buf) ? ' ' : '') + text;
      var endsSentence = /[。！？!?…]$/.test(text) || /[.!?][)"'”’]?$/.test(text);
      if (endsSentence || buf.length >= limit) {
        paragraphs.push(buf.trim());
        buf = '';
      }
    }
    if (buf.trim()) paragraphs.push(buf.trim());
    return paragraphs;
  }

  global.YTDL_PARSER = {
    parse: parse,
    parseTranscriptData: parseTranscriptData,
    cleanLine: cleanLine,
    dedupe: dedupe,
    formatTimestamp: formatTimestamp,
    formatClock: formatClock,
    parseTimestamp: parseTimestamp,
    toParagraphs: toParagraphs
  };
}(window));
