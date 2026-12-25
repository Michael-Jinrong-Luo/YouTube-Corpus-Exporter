/**
 * 解析器单元测试：node scripts/test-parser.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(resolve(root, 'src/content/parser.js'), 'utf8');

// 浏览器环境才有 DOMParser，这里提供最小实现用于测试 XML / 实体解码
function decodeBasic(text) {
  return String(text)
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}
class FakeElement {
  constructor(attrs, text) {
    this._attrs = attrs;
    this._text = text;
  }
  getAttribute(name) {
    const match = this._attrs.match(new RegExp('\\b' + name + '="([^"]*)"'));
    return match ? match[1] : null;
  }
  get textContent() {
    return decodeBasic(this._text);
  }
}
class FakeDocument {
  constructor(raw) {
    this.raw = raw;
    this.documentElement = { textContent: decodeBasic(raw.replace(/<[^>]+>/g, '')) };
  }
  querySelectorAll(selector) {
    if (selector !== 'text') return [];
    return Array.from(this.raw.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g))
      .map((match) => new FakeElement(match[1], match[2]));
  }
}
class FakeDOMParser {
  parseFromString(raw) {
    return new FakeDocument(String(raw));
  }
}

const sandbox = { window: {}, console, DOMParser: FakeDOMParser };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const P = sandbox.window.YTDL_PARSER;

let failed = 0;
function check(name, condition, detail) {
  if (condition) {
    console.log('  ✓ ' + name);
  } else {
    failed++;
    console.error('  ✗ ' + name + (detail ? '\n    ' + detail : ''));
  }
}

console.log('json3');
{
  const raw = JSON.stringify({
    events: [
      { tStartMs: 0, dDurationMs: 1500, segs: [{ utf8: 'Hello ' }, { utf8: 'world' }] },
      { tStartMs: 1500, dDurationMs: 1200, segs: [{ utf8: 'Hello world again' }] },
      { tStartMs: 3000, dDurationMs: 1000, segs: [{ utf8: '　' }] },
      { tStartMs: 4000, dDurationMs: 1000, segs: [{ utf8: '你好，世界' }] }
    ]
  });
  const items = P.parse(raw);
  check('提取 2 段有效字幕（空段被跳过）', items.length === 2, JSON.stringify(items));
  check('滚动字幕合并为一行', items[0].text === 'Hello world again', items[0] && items[0].text);
  check('合并后保留起始时间', items[0].start === 0, String(items[0] && items[0].start));
  check('时间轴保留', items[1].start === 4000, String(items[1] && items[1].start));
}

console.log('WebVTT');
{
  const raw = [
    'WEBVTT',
    'Kind: captions',
    'Language: zh',
    '',
    '00:00:01.000 --> 00:00:03.500',
    '第一句',
    '',
    '00:00:03.500 --> 00:00:05.000',
    '第二句',
    '换行合并'
  ].join('\n');
  const items = P.parse(raw);
  check('忽略元数据块', items.length === 2, JSON.stringify(items));
  check('时间戳解析', items[0].start === 1000 && items[0].end === 3500, JSON.stringify(items[0]));
  check('多行合并', items[1].text === '第二句 换行合并', items[1].text);
}

console.log('SRT');
{
  const raw = '1\n00:00:02,000 --> 00:00:04,000\n内容 A\n\n2\n00:00:04,000 --> 00:00:06,000\n内容 B\n';
  const items = P.parse(raw);
  check('序号行被忽略', items.length === 2, JSON.stringify(items));
  check('逗号毫秒', items[0].start === 2000, String(items[0].start));
}

console.log('srv3 XML');
{
  const raw = '<?xml version="1.0" encoding="utf-8"?><transcript><text start="1.5" dur="2">Hi &amp; bye</text><text start="3.5" dur="1">下一句</text></transcript>';
  const items = P.parse(raw);
  check('XML 文本', items.length === 2, JSON.stringify(items));
  check('实体解码', items[0].text === 'Hi & bye', items[0].text);
}

console.log('get_transcript 数据');
{
  const data = {
    actions: [{
      updateEngagementPanelAction: {
        content: {
          transcriptRenderer: {
            body: {
              transcriptBodyRenderer: {
                cueGroups: [
                  { transcriptCueRenderer: { startMs: '1000', endMs: '2500', cue: { runs: [{ text: '这是' }, { text: '测试' }] } } },
                  { transcriptCueRenderer: { startMs: '2500', endMs: '4000', cue: { simpleText: '第二段' } } }
                ]
              }
            }
          }
        }
      }
    }]
  };
  const items = P.parseTranscriptData(data);
  check('提取 2 段', items.length === 2, JSON.stringify(items));
  check('顺序正确', items[0].text === '这是测试' && items[1].text === '第二段', JSON.stringify(items.map((i) => i.text)));
  check('时间从小到大', items[0].start === 1000 && items[1].start === 2500, JSON.stringify(items.map((i) => i.start)));
}

console.log('格式化');
{
  check('mm:ss', P.formatTimestamp(65000) === '01:05', P.formatTimestamp(65000));
  check('h:mm:ss', P.formatTimestamp(3661000) === '1:01:01', P.formatTimestamp(3661000));
  check('SRT 时间', P.formatClock(3661234, ',') === '01:01:01,234', P.formatClock(3661234, ','));
}

console.log('段落合并');
{
  const items = [
    { text: '第一句话。' },
    { text: '第二句话很长' },
    { text: '继续。' }
  ];
  const paragraphs = P.toParagraphs(items);
  check('按中文句号分段', paragraphs.length === 2, JSON.stringify(paragraphs));
}

if (failed) {
  console.error('\n失败 ' + failed + ' 项');
  process.exit(1);
}
console.log('\n全部通过');
