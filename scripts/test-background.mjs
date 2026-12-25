/**
 * 后台消息 / 下载路径的隔离测试：node scripts/test-background.mjs
 * 使用 vm 模拟 chrome API，不启动浏览器。
 */
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const defaultsCode = readFileSync(resolve(root, 'src/shared/defaults.js'), 'utf8');
const workerCode = readFileSync(resolve(root, 'src/background/service-worker.js'), 'utf8');

const listeners = {};
const downloads = [];
const store = {};

const chromeStub = {
  storage: {
    sync: {
      async get(key) {
        if (typeof key === 'string') return { [key]: store[key] };
        return { ...store };
      },
      async set(items) {
        Object.assign(store, items);
      }
    }
  },
  downloads: {
    async download(options) {
      downloads.push(options);
      return downloads.length;
    }
  },
  contextMenus: {
    removeAll(callback) { if (callback) callback(); },
    create() {},
    onClicked: { addListener() {} }
  },
  commands: { onCommand: { addListener() {} } },
  runtime: {
    onInstalled: { addListener() {} },
    onStartup: { addListener() {} },
    onMessage: { addListener(fn) { listeners.message = fn; } },
    getURL(path) { return 'chrome-extension://test/' + path.replace(/^\//, ''); }
  },
  tabs: {
    async create() { return {}; },
    async sendMessage() { return {}; },
    async query() { return []; }
  },
  action: {
    async setBadgeText() {},
    async setBadgeBackgroundColor() {}
  }
};

const sandbox = {
  console,
  chrome: chromeStub,
  URL,
  TextEncoder,
  TextDecoder,
  btoa,
  atob,
  setTimeout,
  clearTimeout,
  fetch: async () => ({ ok: true, status: 200, text: async () => '{}' }),
  importScripts(path) {
    const code = path.endsWith('defaults.js') ? defaultsCode : readFileSync(resolve(root, path.replace(/^\//, '')), 'utf8');
    vm.runInContext(code, sandbox);
  }
};
sandbox.self = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(workerCode, sandbox);

let failed = 0;
function check(name, condition, detail) {
  if (condition) {
    console.log('  ✓ ' + name);
  } else {
    failed++;
    console.error('  ✗ ' + name + (detail ? '\n    ' + detail : ''));
  }
}

function send(message) {
  return new Promise((resolvePromise) => {
    const timeout = setTimeout(() => resolvePromise({ ok: false, error: 'timeout' }), 5000);
    listeners.message(message, {}, (response) => {
      clearTimeout(timeout);
      resolvePromise(response);
    });
  });
}

console.log('默认设置');
{
  const response = await send({ type: 'ytdl:getSettings' });
  check('读取默认设置', response.ok && response.data.format === 'txt', JSON.stringify(response));
  check('模板默认值', response.ok && response.data.filenameTemplate === '{title}_{id}');
}

console.log('设置读写');
{
  const updated = await send({ type: 'ytdl:updateSettings', payload: { patch: { format: 'srt', subfolder: '测试目录' } } });
  check('更新设置', updated.ok && updated.data.format === 'srt', JSON.stringify(updated));
  const reread = await send({ type: 'ytdl:getSettings' });
  check('设置持久化', reread.ok && reread.data.subfolder === '测试目录');
}

console.log('下载');
{
  const response = await send({
    type: 'ytdl:download',
    payload: { filename: '../../evil/../视频 标题?.txt', text: '你好 World\n第二行' }
  });
  check('下载成功', response.ok && response.data.downloadId === 1, JSON.stringify(response));
  const options = downloads[0];
  check('路径穿越被过滤', options.filename === 'evil/视频 标题_.txt', options.filename);
  check('使用 data URL', options.url.startsWith('data:text/plain;charset=utf-8;base64,'));
  const decoded = Buffer.from(options.url.split(',')[1], 'base64').toString('utf8');
  check('内容编码正确', decoded === '你好 World\n第二行', decoded);
  check('默认不弹另存为', options.saveAs === false);
}

console.log('下载内容为空');
{
  const response = await send({ type: 'ytdl:download', payload: { filename: 'a.txt', text: '   ' } });
  check('拒绝空文件', response.ok === false && /为空/.test(response.error), JSON.stringify(response));
}

console.log('未知消息');
{
  const response = await send({ type: 'ytdl:unknown' });
  check('返回错误而不是崩溃', response.ok === false, JSON.stringify(response));
}

if (failed) {
  console.error('\n失败 ' + failed + ' 项');
  process.exit(1);
}
console.log('\n全部通过');
