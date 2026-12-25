/**
 * 扩展冒烟测试：用无头 Chrome/Edge 加载真实扩展，在模拟的 YouTube 视频页上
 * 验证内容脚本注入、面板渲染、字幕轨读取与 Service Worker 通信。
 *
 * 用法：node scripts/smoke.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  projectRoot, launchBrowser, navigateToMockYouTube, evaluate, sleep
} from './lib/harness.mjs';

let browser = null;

async function main() {
  browser = await launchBrowser({ width: 1440, height: 900 });
  console.log('扩展 ID：' + browser.extensionId);

  const fixture = readFileSync(resolve(projectRoot, 'tests/fixture.html'), 'utf8');
  const page = await browser.newPage();
  await navigateToMockYouTube(page, fixture, 'TESTVIDEO01');
  const { cdp } = page;

  const checks = [];
  function check(name, condition, detail) {
    checks.push({ name, ok: !!condition });
    console.log((condition ? '  ✓ ' : '  ✗ ') + name + (condition ? '' : '  → ' + detail));
  }

  const hasPanel = await evaluate(cdp, '!!(document.getElementById("ytdl-root") && document.getElementById("ytdl-root").shadowRoot)');
  check('面板 Shadow DOM 已挂载', hasPanel === true, String(hasPanel));

  const trackCount = await evaluate(cdp, `(function(){
    var host = document.getElementById('ytdl-root');
    return host && host.shadowRoot ? host.shadowRoot.querySelectorAll('#lang option').length : -1;
  })()`);
  check('读取到 1 条字幕轨', trackCount === 1, String(trackCount));

  const meta = await evaluate(cdp, `(function(){
    var host = document.getElementById('ytdl-root');
    return host && host.shadowRoot ? host.shadowRoot.getElementById('meta').textContent : '';
  })()`);
  check('视频标题已渲染', /测试视频标题/.test(meta || ''), meta);

  const status = await evaluate(cdp, `(function(){
    var host = document.getElementById('ytdl-root');
    return host && host.shadowRoot ? host.shadowRoot.getElementById('status-text').textContent : '';
  })()`);
  check('状态栏显示检测结果', /检测到 1 条字幕轨/.test(status || ''), status);

  const preview = await evaluate(cdp, `(function(){
    var host = document.getElementById('ytdl-root');
    return host && host.shadowRoot ? host.shadowRoot.getElementById('preview').textContent : '';
  })()`);
  check('文件名预览已生成', /测试视频标题_TESTVIDEO01\.txt/.test(preview || ''), preview);

  const extensionPage = await browser.newPage();
  await extensionPage.cdp.send('Page.navigate', {
    url: `chrome-extension://${browser.extensionId}/src/options/options.html`
  });
  await sleep(1200);
  const settings = await evaluate(extensionPage.cdp, `new Promise(function(resolve){
    chrome.runtime.sendMessage({ type: 'ytdl:getSettings' }, function(response){ resolve(response); });
  })`);
  check('与 Service Worker 通信正常', settings && settings.ok && settings.data.format === 'txt', JSON.stringify(settings));

  const formats = await evaluate(cdp, `(function(){
    var host = document.getElementById('ytdl-root');
    return host && host.shadowRoot ? host.shadowRoot.querySelectorAll('#template option').length : 0;
  })()`);
  check('文件名下拉提供 8 个预设 + 自定义', formats === 9, String(formats));

  const manifestVersion = await evaluate(extensionPage.cdp, 'chrome.runtime.getManifest().version');
  check('扩展版本为最新', manifestVersion === '2.2.0', String(manifestVersion));

  const errors = cdp.events.filter((event) =>
    event.method === 'Runtime.exceptionThrown' ||
    (event.method === 'Log.entryAdded' && event.params.entry.level === 'error')
  );
  const relevant = errors.filter((event) => {
    const text = JSON.stringify(event.params);
    return text.indexOf('favicon') === -1 && text.indexOf('net::ERR') === -1;
  });
  check('没有未捕获的页面错误', relevant.length === 0, JSON.stringify(relevant.slice(0, 2)));

  await browser.closePage(page);
  await browser.closePage(extensionPage);
  if (checks.some((item) => !item.ok)) throw new Error('冒烟测试存在失败项');
  console.log('\n冒烟测试全部通过');
}

main()
  .catch((error) => {
    console.error('\n冒烟测试失败：' + (error && error.message ? error.message : error));
    process.exitCode = 1;
  })
  .finally(async () => {
    if (browser) await browser.close();
    await sleep(200);
  });
