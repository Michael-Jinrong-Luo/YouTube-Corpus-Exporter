/**
 * 双语运行时单元测试：node scripts/test-i18n.mjs
 * 校验中英词典完整性、占位符一致性、浏览器语言识别、手动覆盖与 HTML data-i18n 键。
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const code = readFileSync(resolve(root, 'src/shared/i18n.js'), 'utf8');
const sandbox = { console, chrome: { i18n: { getUILanguage: () => 'en-US' } } };
vm.createContext(sandbox);
vm.runInContext(code, sandbox);
const I18N = sandbox.YTDL_I18N;
const { MESSAGES } = I18N;

let failed = 0;
function check(name, condition, detail) {
  if (condition) {
    console.log('  ✓ ' + name);
  } else {
    failed++;
    console.error('  ✗ ' + name + (detail ? '\n    ' + detail : ''));
  }
}

console.log('词典完整性');
{
  const enKeys = Object.keys(MESSAGES.en);
  const zhKeys = Object.keys(MESSAGES.zh);
  const missingZh = enKeys.filter((key) => !Object.prototype.hasOwnProperty.call(MESSAGES.zh, key));
  const missingEn = zhKeys.filter((key) => !Object.prototype.hasOwnProperty.call(MESSAGES.en, key));
  check('英文与中文键完全一一对应', missingZh.length === 0 && missingEn.length === 0,
    'missing zh: ' + missingZh.join(', ') + ' | missing en: ' + missingEn.join(', '));
  check('词典中没有空文案', [...enKeys, ...zhKeys].every((key) => {
    const value = MESSAGES[key in MESSAGES.en ? 'en' : 'zh'][key];
    return typeof value === 'string' && value.trim().length > 0;
  }));
  check('每条文案均为字符串', enKeys.every((key) => typeof MESSAGES.en[key] === 'string' && typeof MESSAGES.zh[key] === 'string'));

  const placeholders = (text) => Array.from(new Set(Array.from(text.matchAll(/\{(\w+)\}/g)).map((m) => m[1]))).sort().join(',');
  const mismatched = enKeys.filter((key) => placeholders(MESSAGES.en[key]) !== placeholders(MESSAGES.zh[key]));
  check('同一键的中英文占位符一致', mismatched.length === 0, mismatched.join(', '));
}

console.log('浏览器语言识别');
{
  check('chrome.i18n 中文 → zh', I18N.detectBrowserLanguage(['zh-CN'], 'zh-CN') === 'zh');
  check('zh-TW → zh（简体界面）', I18N.detectBrowserLanguage(['zh-TW'], 'zh-TW') === 'zh');
  check('en-GB → en', I18N.detectBrowserLanguage(['en-GB'], 'en-GB') === 'en');
  check('不支持的语言回退 English', I18N.detectBrowserLanguage(['fr-FR'], 'fr-FR') === 'en');
  check('空环境回退 English', I18N.detectBrowserLanguage([], '') === 'en');
  check('优先浏览器 UI 语言', I18N.detectBrowserLanguage(['en-US'], 'zh-CN') === 'zh');
  check('手动 zh 覆盖浏览器英文', I18N.resolveLanguage('zh', { languages: ['en-US'], uiLanguage: 'en-US' }) === 'zh');
  check('手动 en 覆盖浏览器中文', I18N.resolveLanguage('en', { languages: ['zh-CN'], uiLanguage: 'zh-CN' }) === 'en');
  check('auto 在当前 node 环境可用', ['zh', 'en'].includes(I18N.resolveLanguage('auto')));
}

console.log('翻译与插值');
{
  check('英文标题', I18N.translate('en', 'panel.title') === 'YouTube Cap Downloader');
  check('中文标题', I18N.translate('zh', 'panel.title') === 'YouTube 语料采集器');
  check('英文参数插值', I18N.translate('en', 'status.tracksDetected', { count: 3 }) === 'Caption tracks detected: 3. Ready to collect.');
  check('中文参数插值', I18N.translate('zh', 'status.tracksDetected', { count: 3 }) === '检测到 3 条字幕轨，可开始下载');
  const nested = I18N.translate('en', 'status.doneSingle', {
    count: 2,
    method: { messageKey: 'method.panel' },
    filename: 'demo.txt'
  });
  check('嵌套消息键可翻译', nested.includes('on-page transcript panel') && nested.includes('demo.txt'), nested);
  check('未提供的占位符原样保留', I18N.translate('en', 'panel.previewPrefix', { filename: 'x.txt' }).indexOf('{filename}') === -1);
  check('字面占位符指南不会被误替换', I18N.translate('en', 'options.placeholdersHint').includes('{title}'));
  check('缺少键时回退为键名', I18N.translate('en', 'missing.key') === 'missing.key');
  check('未知语言回退 English', I18N.translate('fr', 'panel.download') === 'Download');
}

console.log('页面静态文案键');
{
  const keys = new Set(Object.keys(MESSAGES.en));
  const missing = [];
  for (const file of ['src/options/options.html', 'src/popup/popup.html']) {
    const html = readFileSync(resolve(root, file), 'utf8');
    for (const match of html.matchAll(/data-i18n(?:-html|-placeholder|-title|-aria-label)?="([^"]+)"/g)) {
      if (!keys.has(match[1])) missing.push(file + ': ' + match[1]);
    }
  }
  check('HTML 中 data-i18n 键全部存在于词典', missing.length === 0, missing.join('\n'));
}

console.log('Manifest 本地化');
{
  const manifest = JSON.parse(readFileSync(resolve(root, 'manifest.json'), 'utf8'));
  check('manifest 声明 default_locale=en', manifest.default_locale === 'en');
  const raw = readFileSync(resolve(root, 'manifest.json'), 'utf8');
  const msgKeys = Array.from(new Set(Array.from(raw.matchAll(/__MSG_(\w+)__/g)).map((m) => m[1])));
  check('manifest 使用 Chrome 消息占位符', msgKeys.length >= 4, msgKeys.join(', '));
  for (const locale of ['en', 'zh_CN']) {
    const file = resolve(root, '_locales', locale, 'messages.json');
    check('_locales/' + locale + '/messages.json 存在', existsSync(file));
    const messages = JSON.parse(readFileSync(file, 'utf8'));
    const lacking = msgKeys.filter((key) => !messages[key] || !messages[key].message);
    check('_locales/' + locale + ' 包含所有 manifest 消息键', lacking.length === 0, lacking.join(', '));
  }
  const en = JSON.parse(readFileSync(resolve(root, '_locales/en/messages.json'), 'utf8'));
  const zh = JSON.parse(readFileSync(resolve(root, '_locales/zh_CN/messages.json'), 'utf8'));
  check('扩展名称中英文均有区分', en.extName.message.includes('Corpus') && zh.extName.message.includes('语料库'));
}

console.log('内容脚本文案键');
{
  const keys = new Set(Object.keys(MESSAGES.en));
  const content = readFileSync(resolve(root, 'src/content/content.js'), 'utf8');
  const missing = [];
  for (const match of content.matchAll(/\bt\('([a-zA-Z0-9_.]+)'/g)) {
    if (!keys.has(match[1])) missing.push(match[1]);
  }
  for (const match of content.matchAll(/setMessage\('([a-zA-Z0-9_.]+)'/g)) {
    if (!keys.has(match[1])) missing.push(match[1]);
  }
  check('content.js 中直接引用的文案键均存在', missing.length === 0, Array.from(new Set(missing)).join(', '));
}

if (failed) {
  console.error('\n失败 ' + failed + ' 项');
  process.exit(1);
}
console.log('\n全部通过');
