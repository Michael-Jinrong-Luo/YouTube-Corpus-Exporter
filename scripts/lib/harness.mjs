/**
 * 无头 Chrome/Edge 测试工具：启动临时浏览器、加载未打包扩展、通过 CDP 操作页面。
 * 仅用于开发测试与生成文档截图。
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function sleep(ms) {
  return new Promise((resolvePromise) => setTimeout(resolvePromise, ms));
}

export function findBrowser() {
  // 品牌版 Chrome 137+ 已不再接受命令行 --load-extension，Windows 上优先用 Edge。
  const edge = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ];
  const chrome = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe'
  ];
  const candidates = [
    process.env.CHROME_PATH,
    ...(process.platform === 'win32' ? [...edge, ...chrome] : []),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate)) || '';
}

export async function waitForJson(url, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await fetch(url);
      if (response.ok) return await response.json();
    } catch (e) { /* retry */ }
    await sleep(250);
  }
  throw new Error('无法连接浏览器调试端口：' + url);
}

export async function createCdp(wsUrl, onEvent) {
  return new Promise((resolvePromise, reject) => {
    const socket = new WebSocket(wsUrl);
    let seq = 0;
    const pending = new Map();
    const events = [];
    const listeners = new Set();
    if (onEvent) listeners.add(onEvent);

    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const entry = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) entry.reject(new Error(message.error.message));
        else entry.resolve(message.result);
        return;
      }
      if (!message.method) return;
      events.push(message);
      for (const listener of listeners) {
        try { listener(message); } catch (e) { /* ignore listener errors */ }
      }
    });

    socket.addEventListener('open', () => {
      resolvePromise({
        events,
        onEvent(listener) { listeners.add(listener); },
        send(method, params) {
          return new Promise((res, rej) => {
            const id = ++seq;
            pending.set(id, { resolve: res, reject: rej });
            socket.send(JSON.stringify({ id, method, params: params || {} }));
          });
        },
        close() { socket.close(); }
      });
    });
    socket.addEventListener('error', () => reject(new Error('CDP WebSocket 连接失败')));
  });
}

export async function launchBrowser(options = {}) {
  const root = options.root || projectRoot;
  const port = options.port || 9337 + Math.floor(Math.random() * 500);
  const browserPath = findBrowser();
  if (!browserPath) throw new Error('找不到 Chrome 或 Edge');
  const profile = mkdtempSync(join(tmpdir(), 'ytdl-harness-'));
  const width = options.width || 1440;
  const height = options.height || 900;

  const child = spawn(browserPath, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--disable-features=Translate,MediaRouter,CalculateNativeWinOcclusion',
    `--window-size=${width},${height}`,
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    `--disable-extensions-except=${root}`,
    `--load-extension=${root}`,
    'about:blank'
  ], { stdio: 'ignore', windowsHide: true });

  await waitForJson(`http://127.0.0.1:${port}/json/version`);

  let extensionId = '';
  let workerTarget = null;
  for (let i = 0; i < 40; i++) {
    const targets = await waitForJson(`http://127.0.0.1:${port}/json/list`);
    const worker = targets.find((target) =>
      target.type === 'service_worker' &&
      /^chrome-extension:\/\/[a-p]{32}\/src\/background\/service-worker\.js$/.test(target.url || ''));
    if (worker) {
      extensionId = worker.url.match(/^chrome-extension:\/\/([a-p]{32})\//)[1];
      workerTarget = worker;
      break;
    }
    await sleep(300);
  }
  if (!extensionId) throw new Error('扩展 Service Worker 未启动（可能不支持无头加载扩展）');

  return {
    child,
    port,
    profile,
    extensionId,
    workerTarget,
    width,
    height,
    async newPage() {
      const created = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json();
      const cdp = await createCdp(created.webSocketDebuggerUrl);
      await cdp.send('Page.enable');
      await cdp.send('Runtime.enable');
      await cdp.send('Log.enable');
      if (options.deviceScaleFactor) {
        await cdp.send('Emulation.setDeviceMetricsOverride', {
          width,
          height,
          deviceScaleFactor: options.deviceScaleFactor,
          mobile: false
        });
      }
      return { target: created, cdp };
    },
    async closePage(page) {
      try { page.cdp.close(); } catch (e) { /* ignore */ }
      try { await fetch(`http://127.0.0.1:${port}/json/close/${page.target.id}`); } catch (e) { /* ignore */ }
    },
    async close() {
      try { child.kill(); } catch (e) { /* ignore */ }
      await sleep(600);
      try { rmSync(profile, { recursive: true, force: true }); } catch (e) { /* ignore */ }
    }
  };
}

/**
 * 让页面以 https://www.youtube.com/watch?v=... 的真实地址加载给定 HTML。
 * 通过 CDP Fetch 拦截文档请求并返回本地 HTML，内容脚本会按真实规则注入。
 */
export async function navigateToMockYouTube(page, html, videoId) {
  const { cdp } = page;
  const body = Buffer.from(html, 'utf8').toString('base64');
  cdp.onEvent((message) => {
    if (message.method !== 'Fetch.requestPaused') return;
    const { requestId, resourceType } = message.params;
    if (resourceType === 'Document') {
      cdp.send('Fetch.fulfillRequest', {
        requestId,
        responseCode: 200,
        responseHeaders: [
          { name: 'Content-Type', value: 'text/html; charset=utf-8' },
          { name: 'Cache-Control', value: 'no-store' }
        ],
        body
      }).catch(() => {});
    } else {
      cdp.send('Fetch.continueRequest', { requestId }).catch(() => {});
    }
  });
  await cdp.send('Fetch.enable', {
    patterns: [{ urlPattern: 'https://www.youtube.com/*', resourceType: 'Document', requestStage: 'Request' }]
  });
  const url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(videoId || 'DEMOVIDEO01');
  await cdp.send('Page.navigate', { url });
  for (let i = 0; i < 60; i++) {
    await sleep(250);
    try {
      const ready = await evaluate(cdp, 'document.readyState');
      if (ready === 'complete') break;
    } catch (e) { /* navigating */ }
  }
  await sleep(1200);
  return url;
}

export async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true
  });
  if (result.exceptionDetails) {
    throw new Error('页面执行异常：' + (result.exceptionDetails.exception?.description || result.exceptionDetails.text));
  }
  return result.result.value;
}

export async function screenshot(cdp, filePath, options = {}) {
  const params = { format: 'png', captureBeyondViewport: false };
  if (options.clip) params.clip = Object.assign({ scale: 1 }, options.clip);
  if (options.omitBackground) params.omitBackground = true;
  const result = await cdp.send('Page.captureScreenshot', params);
  const { writeFileSync } = await import('node:fs');
  writeFileSync(filePath, Buffer.from(result.data, 'base64'));
  return filePath;
}
