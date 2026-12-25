/**
 * 扩展冒烟测试：用无头 Edge/Chromium 加载真实扩展，在模拟的 YouTube 视频页上
 * 验证内容脚本注入、面板渲染、字幕轨读取、Service Worker 通信，以及
 * 中文 / English 双语界面的自动识别、手动切换与跨页面同步。
 *
 * 用法：node scripts/smoke.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  projectRoot, launchBrowser, navigateToMockYouTube, evaluate, sleep, createCdp
} from './lib/harness.mjs';

let browser = null;

function panelStateExpression() {
  return `(function(){
    var host = document.getElementById('ytdl-root');
    if (!host || !host.shadowRoot) return null;
    var root = host.shadowRoot;
    return {
      title: root.getElementById('head').querySelector('b').textContent,
      button: root.getElementById('lang-toggle').textContent,
      status: root.getElementById('status-text').textContent,
      preview: root.getElementById('preview').textContent,
      meta: root.getElementById('meta').textContent,
      lang: host.lang,
      formatOptions: root.querySelectorAll('#format option').length,
      templateOptions: root.querySelectorAll('#template option').length
    };
  })()`;
}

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

  const first = await evaluate(cdp, panelStateExpression());
  check('读取到 1 条字幕轨', first && first.meta && /测试视频标题/.test(first.meta), first && first.meta);
  check('面板标题属于支持的中英文', first && (first.title === 'YouTube Cap Downloader' || first.title === 'YouTube 语料采集器'), first && first.title);
  check('状态栏按当前语言显示检测结果',
    first && (first.title === 'YouTube Cap Downloader'
      ? /Caption tracks detected: 1/.test(first.status)
      : /检测到 1 条字幕轨/.test(first.status)), first && first.status);
  check('文件名预览已生成', first && /测试视频标题_TESTVIDEO01\.txt/.test(first.preview), first && first.preview);
  check('格式与文件名预设已本地化', first && first.formatOptions === 6 && first.templateOptions === 9,
    first && (first.formatOptions + '/' + first.templateOptions));

  // 面板右上角的语言按钮：一键在中 / EN 之间切换
  const clicked = await evaluate(cdp, `(function(){
    var root = document.getElementById('ytdl-root').shadowRoot;
    root.getElementById('lang-toggle').click();
    return true;
  })()`);
  check('面板语言按钮可点击', clicked === true, String(clicked));
  await sleep(900);
  const second = await evaluate(cdp, panelStateExpression());
  check('手动切换面板界面语言', second && second.title !== first.title && second.status !== first.status,
    JSON.stringify({ before: first.title, after: second && second.title }));
  check('切换后的状态文案与标题语言一致',
    second && (second.title === 'YouTube Cap Downloader'
      ? /Caption tracks detected: 1/.test(second.status) && second.button === '中文' && second.lang === 'en'
      : /检测到 1 条字幕轨/.test(second.status) && second.button === 'EN' && second.lang === 'zh-CN'),
    JSON.stringify(second));
  const selectedLanguage = second && second.title === 'YouTube 语料采集器' ? 'zh' : 'en';

  // 设置页：读取设置、验证版本、三种语言选项、手动切换与跨页面同步
  const extensionPage = await browser.newPage();
  await extensionPage.cdp.send('Page.navigate', {
    url: `chrome-extension://${browser.extensionId}/src/options/options.html`
  });
  for (let i = 0; i < 30; i++) {
    await sleep(250);
    try {
      if (await evaluate(extensionPage.cdp, 'document.documentElement.classList.contains("i18n-ready")')) break;
    } catch (e) { /* navigating */ }
  }
  const settings = await evaluate(extensionPage.cdp, `new Promise(function(resolve){
    chrome.runtime.sendMessage({ type: 'ytdl:getSettings' }, function(response){ resolve(response); });
  })`);
  check('与 Service Worker 通信正常', settings && settings.ok && settings.data.format === 'txt', JSON.stringify(settings));
  check('面板切换已保存为手动语言', settings && settings.ok && settings.data.language === selectedLanguage,
    settings && settings.data && settings.data.language);

  const optionsInfo = await evaluate(extensionPage.cdp, `(function(){
    var root = document.documentElement;
    return {
      ready: root.classList.contains('i18n-ready'),
      title: document.title,
      htmlLang: root.lang,
      selectValue: document.getElementById('language').value,
      optionCount: document.querySelectorAll('#language option').length,
      hero: document.querySelector('.hero-text p').textContent,
      templateOptions: document.querySelectorAll('#template option').length
    };
  })()`);
  check('设置页提供自动 / 中文 / English 三种选项', optionsInfo && optionsInfo.optionCount === 3 && optionsInfo.ready, JSON.stringify(optionsInfo));
  check('设置页当前语言与面板一致', optionsInfo && optionsInfo.selectValue === selectedLanguage && optionsInfo.htmlLang === (selectedLanguage === 'zh' ? 'zh-CN' : 'en'), JSON.stringify(optionsInfo));

  async function chooseLanguage(value) {
    await evaluate(extensionPage.cdp, `(function(){
      var select = document.getElementById('language');
      select.value = ${JSON.stringify(value)};
      select.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`);
    await sleep(900);
  }

  await chooseLanguage('zh');
  const zhOptions = await evaluate(extensionPage.cdp, `(function(){
    return { title: document.title, htmlLang: document.documentElement.lang, hero: document.querySelector('.hero-text p').textContent };
  })()`);
  check('设置页可手动切换到中文', zhOptions.htmlLang === 'zh-CN' && /设置/.test(zhOptions.title) && /语料库/.test(zhOptions.hero), JSON.stringify(zhOptions));
  const panelZh = await evaluate(cdp, panelStateExpression());
  check('中文设置实时同步到已打开的面板', panelZh && panelZh.title === 'YouTube 语料采集器' && /检测到 1 条字幕轨/.test(panelZh.status), JSON.stringify(panelZh));

  await chooseLanguage('en');
  const enOptions = await evaluate(extensionPage.cdp, `(function(){
    return { title: document.title, htmlLang: document.documentElement.lang, hero: document.querySelector('.hero-text p').textContent };
  })()`);
  check('设置页可手动切换到 English', enOptions.htmlLang === 'en' && /Settings/.test(enOptions.title) && /corpus/i.test(enOptions.hero), JSON.stringify(enOptions));
  const panelEn = await evaluate(cdp, panelStateExpression());
  check('English 设置实时同步到已打开的面板', panelEn && panelEn.title === 'YouTube Cap Downloader' && /Caption tracks detected: 1/.test(panelEn.status), JSON.stringify(panelEn));

  await chooseLanguage('auto');
  const autoOptions = await evaluate(extensionPage.cdp, `(function(){
    return { value: document.getElementById('language').value, htmlLang: document.documentElement.lang };
  })()`);
  check('设置页支持自动跟随浏览器语言', autoOptions.value === 'auto' && (autoOptions.htmlLang === 'zh-CN' || autoOptions.htmlLang === 'en'), JSON.stringify(autoOptions));

  // 工具栏弹窗：真实 openPopup 后检查内容，并点击右上角按钮切换语言
  await chooseLanguage('en');
  for (let i = 0; i < 20; i++) {
    const storedLanguage = await evaluate(extensionPage.cdp, `new Promise(function(resolve){
      chrome.storage.sync.get('settings', function(data){ resolve(data.settings && data.settings.language); });
    })`);
    if (storedLanguage === 'en') break;
    await sleep(200);
  }
  await cdp.send('Page.bringToFront');
  await sleep(700);
  const targets = await (await fetch(`http://127.0.0.1:${browser.port}/json/list`)).json();
  const swTarget = targets.find((target) => target.type === 'service_worker' && target.url.endsWith('/src/background/service-worker.js'));
  if (swTarget) {
    const sw = await createCdp(swTarget.webSocketDebuggerUrl);
    await sw.send('Runtime.enable');
    await sw.send('Runtime.evaluate', { expression: 'chrome.action.openPopup()', awaitPromise: true });
    await sleep(1000);
    const afterOpen = await (await fetch(`http://127.0.0.1:${browser.port}/json/list`)).json();
    const popupTarget = afterOpen.find((target) => target.url.includes('/src/popup/popup.html'));
    if (popupTarget) {
      const popup = await createCdp(popupTarget.webSocketDebuggerUrl);
      await popup.send('Runtime.enable');
      for (let i = 0; i < 20; i++) {
        await sleep(150);
        try {
          if (await evaluate(popup, 'document.documentElement.classList.contains("i18n-ready")')) break;
        } catch (e) { /* loading */ }
      }
      const readPopup = `(function(){
        return {
          header: document.querySelector('.titles strong').textContent,
          button: document.getElementById('langToggle').textContent,
          meta: document.getElementById('videoMeta').textContent,
          emptyHidden: document.getElementById('empty').hidden,
          ready: document.documentElement.classList.contains('i18n-ready')
        };
      })()`;
      const popupEn = await evaluate(popup, readPopup);
      check('工具栏弹窗显示英文界面与视频信息', popupEn.ready && popupEn.header === 'YouTube Cap Downloader' && /Caption tracks: 1/.test(popupEn.meta) && popupEn.emptyHidden === true && popupEn.button === '中文', JSON.stringify(popupEn));
      await evaluate(popup, `(function(){ document.getElementById('langToggle').click(); return true; })()`);
      await sleep(800);
      const popupZh = await evaluate(popup, readPopup);
      check('弹窗语言按钮可切换为中文', popupZh.header === 'YouTube 语料采集器' && /1 条字幕轨/.test(popupZh.meta) && popupZh.button === 'EN', JSON.stringify(popupZh));
      const panelAfterPopup = await evaluate(cdp, panelStateExpression());
      check('弹窗切换语言实时同步到页面内面板', panelAfterPopup && panelAfterPopup.title === 'YouTube 语料采集器' && /检测到 1 条字幕轨/.test(panelAfterPopup.status), JSON.stringify(panelAfterPopup));
      await popup.send('Page.close').catch(() => {});
      popup.close();
    } else {
      check('工具栏弹窗可打开', false, '未找到 popup target');
    }
    sw.close();
    await sleep(300);
  } else {
    check('Service Worker 目标可连接', false, '未找到 service worker');
  }

  const manifestVersion = await evaluate(extensionPage.cdp, 'chrome.runtime.getManifest().version');
  const pkg = JSON.parse(readFileSync(resolve(projectRoot, 'package.json'), 'utf8'));
  check('扩展版本与 package.json 一致且为最新', manifestVersion === pkg.version && manifestVersion === '2.3.0', manifestVersion + ' / ' + pkg.version);
  const manifestName = await evaluate(extensionPage.cdp, 'chrome.runtime.getManifest().name');
  check('扩展名称已通过 _locales 本地化', manifestName === 'YouTube Cap Downloader — Corpus Caption Collector' || manifestName === 'YouTube Cap Downloader — 语料库字幕采集', manifestName);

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
