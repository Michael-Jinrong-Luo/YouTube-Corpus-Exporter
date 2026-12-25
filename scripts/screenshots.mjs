/**
 * 生成 README 使用的真实界面截图。
 *
 * 做法：启动独立的 Edge/Chrome 无头实例，加载真实的未打包扩展，
 * 再用扩展的内容脚本在「模拟的 YouTube 观看页」上渲染面板。
 * 页面里的视频信息、字幕轨是演示数据；界面本身是扩展的真实 UI。
 *
 * 用法：node scripts/screenshots.mjs
 */
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  projectRoot, launchBrowser, navigateToMockYouTube, evaluate, screenshot, sleep, createCdp
} from './lib/harness.mjs';

const OUT = resolve(projectRoot, 'docs/screenshots');
mkdirSync(OUT, { recursive: true });

const VIDEO_ID = 'DEMO2026';
const VIDEO_TITLE = 'How I Turn YouTube Videos Into Study Notes';
const CHANNEL = 'Maya Lin';

function buildDemoHtml(theme) {
  const dark = theme === 'dark';
  return `<!DOCTYPE html>
<html lang="en" ${dark ? 'dark data-theme="dark"' : 'data-theme="light"'}>
<head>
<meta charset="UTF-8">
<title>${VIDEO_TITLE} - YouTube (demo page)</title>
<style>
  :root {
    --bg: #ffffff; --fg: #0f0f0f; --muted: #606060; --surface: #f9f9f9; --surface2: #f2f2f2;
    --line: rgba(0,0,0,.08); --chip: #f2f2f2; --shadow: 0 1px 2px rgba(0,0,0,.04);
  }
  html[data-theme="dark"] {
    --bg: #0f0f0f; --fg: #f1f1f1; --muted: #aaaaaa; --surface: #181818; --surface2: #272727;
    --line: rgba(255,255,255,.08); --chip: #272727; --shadow: 0 1px 2px rgba(0,0,0,.3);
  }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: var(--bg); color: var(--fg);
    font-family: "Segoe UI", Roboto, Arial, "Microsoft YaHei", sans-serif;
    -webkit-font-smoothing: antialiased; overflow-x: hidden;
  }
  .topbar {
    height: 64px; padding: 0 24px; display: flex; align-items: center; gap: 24px;
    justify-content: space-between; border-bottom: 1px solid var(--line);
    background: var(--bg); position: relative; z-index: 2;
  }
  .brand { display: flex; align-items: center; gap: 10px; min-width: 210px; }
  .brandmark {
    width: 32px; height: 22px; border-radius: 7px; background: #ff0033;
    display: inline-flex; align-items: center; justify-content: center;
    box-shadow: 0 2px 8px rgba(255,0,51,.25);
  }
  .brandmark svg { width: 11px; height: 11px; fill: #fff; }
  .brandword { font-size: 20px; font-weight: 750; letter-spacing: -0.7px; }
  .demo-tag {
    color: var(--muted); font-size: 10px; font-weight: 600; letter-spacing: .4px;
    border: 1px solid var(--line); border-radius: 999px; padding: 2px 7px; margin-left: 2px;
  }
  .searchbox {
    flex: 0 1 460px; height: 38px; border: 1px solid var(--line); border-radius: 999px;
    background: var(--surface); display: flex; align-items: center; justify-content: space-between;
    padding: 0 16px; color: var(--muted); font-size: 13px;
  }
  .searchbox kbd {
    font: 11px ui-monospace, Consolas, monospace; border: 1px solid var(--line);
    border-radius: 5px; padding: 1px 6px; background: var(--bg);
  }
  .top-right { display: flex; align-items: center; gap: 12px; min-width: 210px; justify-content: flex-end; }
  .create {
    height: 34px; padding: 0 13px; border-radius: 999px; background: var(--chip);
    display: inline-flex; align-items: center; font-size: 13px; font-weight: 600;
  }
  .avatar {
    width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
    background: linear-gradient(135deg, #fb7185, #f97316); color: #fff; font-size: 12px; font-weight: 700; flex: none;
  }
  .page { max-width: 1380px; margin: 0 auto; padding: 24px 24px 40px; }
  .watch { display: grid; grid-template-columns: minmax(0, 1fr) 380px; gap: 26px; align-items: start; }
  .player {
    position: relative; height: 500px; border-radius: 14px; overflow: hidden; background: #160d26;
    box-shadow: 0 18px 50px rgba(0,0,0,.28); isolation: isolate;
  }
  .poster {
    position: absolute; inset: 0;
    background:
      radial-gradient(ellipse 45% 65% at 82% 28%, rgba(255,108,110,.72), transparent 62%),
      radial-gradient(ellipse 50% 60% at 10% 90%, rgba(112,92,255,.55), transparent 64%),
      radial-gradient(ellipse 35% 40% at 60% 80%, rgba(255,180,70,.26), transparent 70%),
      linear-gradient(130deg, #171132 0%, #2a103b 42%, #59132c 100%);
  }
  .poster::before {
    content: ""; position: absolute; width: 470px; height: 470px; border-radius: 50%;
    right: -140px; top: -190px; border: 1px solid rgba(255,255,255,.2);
    box-shadow: 0 0 0 42px rgba(255,255,255,.045), 0 0 0 92px rgba(255,255,255,.035);
  }
  .poster::after {
    content: "Aa"; position: absolute; right: 74px; bottom: -100px; font-size: 360px; font-weight: 800;
    letter-spacing: -24px; color: rgba(255,255,255,.045); line-height: 1; transform: rotate(-6deg);
  }
  .poster-top {
    position: absolute; z-index: 2; left: 42px; top: 38px; display: flex; align-items: center; gap: 12px;
    color: rgba(255,255,255,.82); font-size: 11px; font-weight: 700; letter-spacing: 2.6px;
  }
  .poster-top .dot { width: 6px; height: 6px; border-radius: 50%; background: #ffb44c; box-shadow: 0 0 14px #ffb44c; }
  .poster-top .ep { color: rgba(255,255,255,.45); letter-spacing: 1.4px; padding-left: 12px; border-left: 1px solid rgba(255,255,255,.25); }
  .poster-copy { position: absolute; z-index: 2; left: 42px; top: 96px; color: #fff; }
  .poster-copy .eyebrow { color: #ffc785; font-size: 13px; font-weight: 600; letter-spacing: .6px; margin: 0 0 12px; }
  .poster-copy h2 { margin: 0; font-size: 66px; line-height: .99; font-weight: 800; letter-spacing: -3px; }
  .poster-copy h2 em { font-style: normal; font-weight: 300; color: rgba(255,255,255,.6); }
  .poster-copy h2 span { color: #ffc16b; }
  .poster-copy p { margin: 18px 0 0; font-size: 15px; color: rgba(255,255,255,.62); max-width: 370px; line-height: 1.5; }
  .play-circle {
    position: absolute; z-index: 3; right: 90px; top: 195px; width: 86px; height: 86px; border-radius: 50%;
    background: rgba(255,255,255,.16); border: 1px solid rgba(255,255,255,.35); backdrop-filter: blur(12px);
    display: flex; align-items: center; justify-content: center; box-shadow: 0 14px 40px rgba(0,0,0,.25);
  }
  .play-circle svg { width: 28px; height: 28px; fill: #fff; margin-left: 5px; }
  .controls {
    position: absolute; z-index: 4; left: 0; right: 0; bottom: 0; padding: 55px 22px 15px;
    background: linear-gradient(transparent, rgba(0,0,0,.76)); color: #fff;
  }
  .progress { height: 3px; border-radius: 2px; background: rgba(255,255,255,.28); position: relative; margin-bottom: 11px; }
  .progress::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 34%; background: #ff3b4a; border-radius: 2px; }
  .progress::after { content: ""; position: absolute; left: 34%; top: 50%; width: 10px; height: 10px; background: #ff3b4a; border-radius: 50%; transform: translate(-50%,-50%); }
  .control-row { display: flex; align-items: center; gap: 15px; font-size: 12px; font-weight: 600; }
  .control-row .time { color: rgba(255,255,255,.8); font-weight: 500; font-variant-numeric: tabular-nums; }
  .control-row .spacer { flex: 1; }
  .cc-pill { background: rgba(255,255,255,.24); border-radius: 4px; padding: 2px 6px; font-size: 10px; font-weight: 800; letter-spacing: .5px; }
  .main-col h1 { margin: 20px 0 12px; font-size: 23px; font-weight: 700; letter-spacing: -.35px; line-height: 1.28; }
  .meta-row { display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--muted); margin-bottom: 18px; }
  .channel-chip {
    display: inline-flex; align-items: center; gap: 9px; background: var(--surface2); color: var(--fg);
    border-radius: 999px; padding: 4px 13px 4px 5px; font-weight: 600; font-size: 13px;
  }
  .avatar.small { width: 30px; height: 30px; font-size: 11px; }
  .meta-dot { color: var(--muted); opacity: .55; }
  .description {
    background: var(--surface); border-radius: 12px; padding: 16px 18px; font-size: 13px; line-height: 1.65; color: var(--muted);
  }
  .description strong { color: var(--fg); font-weight: 600; }
  .side-col { padding-top: 4px; }
  .side-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; }
  .side-head strong { font-size: 16px; }
  .side-head span { font-size: 11px; color: var(--muted); border: 1px solid var(--line); padding: 3px 9px; border-radius: 999px; }
  .next { display: flex; gap: 12px; margin-bottom: 14px; padding: 8px; margin-left: -8px; margin-right: -8px; border-radius: 12px; }
  .next.active { background: var(--surface); }
  .thumb {
    width: 142px; height: 80px; border-radius: 10px; flex: none; position: relative; overflow: hidden;
    display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.86);
    font-size: 11px; font-weight: 700; letter-spacing: 1.8px; box-shadow: inset 0 0 0 1px rgba(255,255,255,.08);
  }
  .thumb::after {
    content: attr(data-duration); position: absolute; right: 5px; bottom: 4px; background: rgba(0,0,0,.78);
    color: #fff; font-size: 10px; font-weight: 600; letter-spacing: 0; padding: 1px 5px; border-radius: 4px;
  }
  .t1 { background: linear-gradient(135deg,#0f766e,#0e7490 55%,#1e3a8a); }
  .t2 { background: linear-gradient(135deg,#7c2d12,#be123c 55%,#701a75); }
  .t3 { background: linear-gradient(135deg,#334155,#0f172a 56%,#475569); }
  .t4 { background: linear-gradient(135deg,#4c1d95,#6d28d9 50%,#be185d); }
  .next-meta { padding-top: 2px; min-width: 0; }
  .next-meta h4 { margin: 0 0 6px; font-size: 13px; line-height: 1.38; font-weight: 600; }
  .next-meta p { margin: 0 0 3px; font-size: 11.5px; color: var(--muted); line-height: 1.45; }
  .next-meta .badge { display: inline-block; margin-top: 4px; font-size: 10px; color: var(--muted); background: var(--surface2); border-radius: 999px; padding: 1px 8px; }
</style>
</head>
<body>
  <header class="topbar">
    <div class="brand">
      <span class="brandmark"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></span>
      <span class="brandword">YouTube</span>
      <span class="demo-tag">DEMO PAGE</span>
    </div>
    <div class="searchbox"><span>Search for a video, channel or topic</span><kbd>/</kbd></div>
    <div class="top-right"><span class="create">+ Create</span><span class="avatar">ML</span></div>
  </header>
  <main class="page">
    <div class="watch">
      <section class="main-col">
        <div class="player">
          <div class="poster"></div>
          <div class="poster-top"><span class="dot"></span><span>THE STUDY EDIT</span><span class="ep">EP. 04</span></div>
          <div class="poster-copy">
            <p class="eyebrow">A calmer way to learn from video</p>
            <h2>From <em>endless</em><br>tabs to <span>notes.</span></h2>
            <p>My four-step system for turning YouTube captions into notes that actually stick.</p>
          </div>
          <div class="play-circle"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l11-6.5z"/></svg></div>
          <div class="controls">
            <div class="progress"></div>
            <div class="control-row"><span>▶</span><span>▶|</span><span>🔊</span><span class="time">04:21 / 12:48</span><span class="spacer"></span><span class="cc-pill">CC</span><span>⚙</span><span>⛶</span></div>
          </div>
        </div>
        <h1>${VIDEO_TITLE} (My 4-Step System)</h1>
        <div class="meta-row">
          <span class="channel-chip"><span class="avatar small">ML</span>${CHANNEL}</span>
          <span>128K subscribers</span><span class="meta-dot">·</span><span>1.2M views</span><span class="meta-dot">·</span><span>8 days ago</span>
        </div>
        <div class="description">
          <strong>In this episode</strong> — a practical workflow for capturing the ideas worth keeping from long-form videos.
          We cover captions and transcripts, why plain text beats screenshots for search, and how to export notes you can actually revisit.
        </div>
      </section>
      <aside class="side-col">
        <div class="side-head"><strong>Up next</strong><span>Autoplay on</span></div>
        <div class="next active">
          <div class="thumb t1" data-duration="09:14">CAPTURE</div>
          <div class="next-meta"><h4>Capturing ideas without losing the thread</h4><p>Maya Lin</p><p>86K views</p><span class="badge">Now playing</span></div>
        </div>
        <div class="next">
          <div class="thumb t2" data-duration="07:42">EXPORT</div>
          <div class="next-meta"><h4>The 5-minute weekly review that keeps notes alive</h4><p>Maya Lin</p><p>42K views</p></div>
        </div>
        <div class="next">
          <div class="thumb t3" data-duration="12:08">RECALL</div>
          <div class="next-meta"><h4>Active recall, explained without the buzzwords</h4><p>Maya Lin</p><p>21K views</p></div>
        </div>
        <div class="next">
          <div class="thumb t4" data-duration="06:31">STUDY</div>
          <div class="next-meta"><h4>How to build a second brain for your studies</h4><p>Maya Lin</p><p>63K views</p></div>
        </div>
      </aside>
    </div>
  </main>
  <div id="movie_player" hidden></div>
  <script>
    window.ytcfg = {
      get: function (key) {
        var cfg = {
          INNERTUBE_API_KEY: 'DEMO_KEY',
          INNERTUBE_CONTEXT: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'en', gl: 'US' } },
          VISITOR_DATA: 'demo-visitor'
        };
        return cfg[key];
      }
    };
    window.ytInitialPlayerResponse = {
      videoDetails: {
        videoId: '${VIDEO_ID}',
        title: '${VIDEO_TITLE} (My 4-Step System)',
        author: '${CHANNEL}',
        lengthSeconds: '768',
        channelId: 'UC_DEMO_STUDY'
      },
      microformat: { playerMicroformatRenderer: { ownerChannelName: '${CHANNEL}', externalChannelId: 'UC_DEMO_STUDY' } },
      captions: {
        playerCaptionsTracklistRenderer: {
          captionTracks: [
            { name: { simpleText: 'Chinese (Simplified)' }, languageCode: 'zh-Hans', vssId: '.zh-Hans', baseUrl: 'https://www.youtube.com/api/timedtext?v=${VIDEO_ID}&lang=zh-Hans&fmt=json3' },
            { name: { simpleText: 'English' }, languageCode: 'en', vssId: '.en', baseUrl: 'https://www.youtube.com/api/timedtext?v=${VIDEO_ID}&lang=en&fmt=json3' },
            { name: { simpleText: 'English (auto-generated)' }, languageCode: 'en', kind: 'asr', vssId: 'a.en', baseUrl: 'https://www.youtube.com/api/timedtext?v=${VIDEO_ID}&lang=en&kind=asr&fmt=json3' },
            { name: { simpleText: 'Japanese' }, languageCode: 'ja', vssId: '.ja', baseUrl: 'https://www.youtube.com/api/timedtext?v=${VIDEO_ID}&lang=ja&fmt=json3' }
          ]
        }
      }
    };
    document.getElementById('movie_player').getPlayerResponse = function () { return window.initialPlayerResponse || window.ytInitialPlayerResponse; };
  </script>
</body>
</html>`;
}

async function setPanelOption(cdp, selector, value, eventType) {
  await evaluate(cdp, `(function(){
    var root = document.getElementById('ytdl-root');
    if (!root || !root.shadowRoot) return false;
    var el = root.shadowRoot.querySelector(${JSON.stringify(selector)});
    if (!el) return false;
    el.value = ${JSON.stringify(String(value))};
    el.dispatchEvent(new Event(${JSON.stringify(eventType || 'change')}, { bubbles: true }));
    return true;
  })()`);
  await sleep(500);
}

async function setViewport(cdp, width, height, deviceScaleFactor = 1) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor, mobile: false
  });
  await sleep(350);
}

/** 打开扩展真实弹窗并截图。需保证当前活动标签页是视频页。 */
async function capturePopup(browser, outPath) {
  const sw = await createCdp(browser.workerTarget.webSocketDebuggerUrl);
  await sw.send('Runtime.enable');
  const opened = await sw.send('Runtime.evaluate', {
    expression: 'chrome.action.openPopup().then(() => "opened").catch((e) => "err:" + e.message)',
    awaitPromise: true,
    returnByValue: true
  });
  const openResult = opened.result && opened.result.value;
  if (openResult !== 'opened') {
    sw.close();
    console.warn('跳过弹窗截图：' + openResult);
    return false;
  }
  await sleep(1200);
  const targets = await (await fetch(`http://127.0.0.1:${browser.port}/json/list`)).json();
  const target = targets.find((item) => item.url.includes('/src/popup/popup.html'));
  if (!target) {
    sw.close();
    console.warn('跳过弹窗截图：未找到弹窗目标');
    return false;
  }
  const popup = await createCdp(target.webSocketDebuggerUrl);
  await popup.send('Runtime.enable');
  await popup.send('Page.enable');
  for (let i = 0; i < 30; i++) {
    await sleep(150);
    try {
      if (await evaluate(popup, 'document.documentElement.classList.contains("i18n-ready")')) break;
    } catch (e) { /* loading */ }
  }
  const text = await evaluate(popup, 'document.body.innerText');
  console.log('popup content:', text.replace(/\n+/g, ' | ').slice(0, 160));
  await screenshot(popup, outPath);
  await popup.send('Page.close').catch(() => {});
  popup.close();
  sw.close();
  await sleep(400);
  return true;
}

function buildPromoHtml(panelDataUri, iconDataUri) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  @font-face { font-family: "Segoe"; src: local("Segoe UI"); }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 1280px; height: 640px; overflow: hidden; }
  body {
    font-family: "Segoe UI", "Helvetica Neue", Arial, "Microsoft YaHei", sans-serif;
    color: #f8fafc; position: relative;
    background:
      radial-gradient(ellipse 50% 80% at 87% 40%, rgba(255, 86, 92, 0.32), transparent 68%),
      radial-gradient(ellipse 42% 58% at 70% 110%, rgba(245, 158, 11, 0.18), transparent 70%),
      radial-gradient(ellipse 55% 80% at 0% 0%, rgba(68, 96, 255, 0.17), transparent 65%),
      linear-gradient(128deg, #0a0f1e 0%, #11152a 48%, #1d1026 100%);
    -webkit-font-smoothing: antialiased;
  }
  .grid {
    position: absolute; inset: 0; opacity: .35;
    background-image: linear-gradient(rgba(255,255,255,.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px);
    background-size: 48px 48px;
    mask-image: linear-gradient(to right, black, transparent 78%);
  }
  .glow { position: absolute; border-radius: 50%; filter: blur(2px); pointer-events: none; }
  .glow.one { width: 520px; height: 520px; right: -80px; top: -210px; border: 1px solid rgba(255,255,255,.10); box-shadow: 0 0 0 52px rgba(255,255,255,.025), 0 0 0 110px rgba(255,255,255,.018); }
  .glow.two { width: 480px; height: 480px; right: 60px; bottom: -270px; background: radial-gradient(circle, rgba(255,130,90,.25), transparent 65%); }
  .left { position: absolute; left: 72px; top: 59px; width: 700px; z-index: 2; }
  .brand-row { display: flex; align-items: center; gap: 15px; margin-bottom: 26px; }
  .icon { width: 72px; height: 72px; border-radius: 19px; box-shadow: 0 14px 34px rgba(0,0,0,.35); }
  .kicker {
    display: inline-flex; align-items: center; gap: 9px; padding: 8px 14px 8px 12px; border-radius: 999px;
    background: rgba(255, 188, 103, 0.10); border: 1px solid rgba(255, 198, 117, 0.30);
    color: #ffd39c; font-size: 12.5px; font-weight: 700; letter-spacing: 1.7px; text-transform: uppercase;
  }
  .kicker::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #ffbc67; box-shadow: 0 0 13px #ffab45; }
  h1 { margin: 0; font-size: 78px; line-height: .98; font-weight: 800; letter-spacing: -3.6px; }
  h1 span { color: #ffb55f; }
  .tagline { margin: 22px 0 0; font-size: 27px; line-height: 1.28; color: #c5cde0; font-weight: 350; letter-spacing: -.25px; max-width: 650px; }
  .tagline strong { color: #fff; font-weight: 650; }
  .pills { display: flex; gap: 10px; margin-top: 28px; flex-wrap: wrap; }
  .pill { padding: 7px 13px; border-radius: 9px; border: 1px solid rgba(255,255,255,.13); background: rgba(255,255,255,.055); font-size: 13px; font-weight: 600; color: #e2e8f0; letter-spacing: .25px; }
  .pill.hot { color: #1b1020; background: linear-gradient(135deg,#ffd68e,#ffb44c); border-color: transparent; }
  .footer { position: absolute; left: 74px; bottom: 41px; display: flex; align-items: center; gap: 12px; color: #8d9ab3; font-size: 14px; z-index: 2; }
  .footer b { color: #d8dfef; font-weight: 600; }
  .footer .dot { opacity: .4; }
  .panel-wrap { position: absolute; right: 133px; top: 47px; width: 345px; z-index: 3; transform: rotate(1.0deg); }
  .panel-wrap img { display: block; width: 100%; height: auto; filter: drop-shadow(0 34px 46px rgba(0,0,0,.55)) drop-shadow(0 0 42px rgba(255,77,96,.16)); }
  .badge-float { position: absolute; left: -20px; top: 86px; padding: 5px 10px; border-radius: 999px; background: rgba(15,23,42,.82); border: 1px solid rgba(255,255,255,.18); color: #dbeafe; font-size: 11px; font-weight: 600; letter-spacing: .4px; backdrop-filter: blur(8px); }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="glow one"></div>
  <div class="glow two"></div>
  <div class="left">
    <div class="brand-row">
      <img class="icon" src="${iconDataUri}" alt="">
      <span class="kicker">Built for corpus linguistics &amp; discourse analysis</span>
    </div>
    <h1>YouTube Cap<br><span>Downloader</span></h1>
    <p class="tagline">Turn video captions into <strong>research-ready corpus data.</strong></p>
    <div class="pills">
      <span class="pill">TXT</span><span class="pill">SRT</span><span class="pill">VTT</span><span class="pill">JSON</span><span class="pill">Markdown</span><span class="pill">CSV</span>
      <span class="pill hot">Six formats. One click.</span>
    </div>
  </div>
  <div class="footer"><b>github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter</b><span class="dot">·</span><span>jr-l.com</span></div>
  <div class="panel-wrap"><img src="${panelDataUri}" alt=""></div>
</body>
</html>`;
}

function buildWorkflowHtml(iconDataUri) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 1600px; height: 1000px; overflow: hidden; }
  body {
    position: relative; color: #f8fafc; font-family: "Segoe UI", "Helvetica Neue", Arial, "Microsoft YaHei", sans-serif;
    background:
      radial-gradient(ellipse 45% 62% at 92% 4%, rgba(255, 108, 112, .25), transparent 66%),
      radial-gradient(ellipse 42% 62% at 2% 100%, rgba(244, 146, 62, .16), transparent 68%),
      linear-gradient(135deg, #080f1e 0%, #0e172c 48%, #1b1025 100%);
    -webkit-font-smoothing: antialiased;
  }
  .grid { position: absolute; inset: 0; opacity: .6; background-image: radial-gradient(rgba(255,255,255,.11) 1px, transparent 1.4px); background-size: 30px 30px; mask-image: linear-gradient(120deg, black 0%, transparent 52%); }
  .rings { position: absolute; width: 650px; height: 650px; right: -220px; top: -290px; border-radius: 50%; border: 1px solid rgba(255,255,255,.12); box-shadow: 0 0 0 62px rgba(255,255,255,.025), 0 0 0 132px rgba(255,255,255,.018); }
  .quote-watermark { position: absolute; right: 48px; top: -122px; font-family: Georgia, "Times New Roman", serif; font-size: 520px; line-height: 1; color: rgba(255, 194, 124, .055); font-weight: 700; transform: rotate(4deg); }
  .wave { position: absolute; right: -120px; bottom: -220px; width: 720px; height: 520px; border-radius: 50%; border: 1px solid rgba(255,180,95,.11); box-shadow: 0 0 0 34px rgba(255,180,95,.028), 0 0 0 78px rgba(255,180,95,.018); }
  header { position: relative; z-index: 2; padding: 58px 80px 0; }
  .top-row { display: flex; align-items: flex-start; justify-content: space-between; }
  .kicker { display: inline-flex; align-items: center; gap: 10px; padding: 8px 15px; border-radius: 999px; background: rgba(255,184,99,.10); border: 1px solid rgba(255,194,124,.28); color: #ffd39b; font-size: 13px; font-weight: 700; letter-spacing: 2.2px; text-transform: uppercase; }
  .kicker::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #ffb55f; box-shadow: 0 0 14px #ffb55f; }
  .brand-chip { display: flex; align-items: center; gap: 13px; padding: 8px 18px 8px 8px; border-radius: 21px; background: rgba(255,255,255,.045); border: 1px solid rgba(255,255,255,.11); }
  .brand-chip img { width: 56px; height: 56px; border-radius: 15px; }
  .brand-chip b { display: block; font-size: 15px; letter-spacing: .1px; }
  .brand-chip small { display: block; margin-top: 3px; color: #93a2bb; font-size: 12px; letter-spacing: .2px; }
  h1 { margin: 22px 0 0; font-size: 76px; line-height: 1.02; font-weight: 800; letter-spacing: -3.4px; }
  h1 span { color: #ffb55f; }
  .sub { margin: 20px 0 0; max-width: 1090px; color: #bdc9dd; font-size: 25px; line-height: 1.42; font-weight: 350; letter-spacing: -.1px; }
  .steps { position: relative; z-index: 2; display: grid; grid-template-columns: 1fr 34px 1fr 34px 1fr; padding: 46px 80px 0; align-items: stretch; }
  .connector { display: flex; align-items: center; justify-content: center; color: rgba(255,255,255,.36); }
  .connector svg { width: 24px; height: 24px; }
  .card { position: relative; min-height: 432px; padding: 29px 32px 27px; border-radius: 25px; overflow: hidden; background: linear-gradient(155deg, rgba(255,255,255,.095), rgba(255,255,255,.035)); border: 1px solid rgba(255,255,255,.12); box-shadow: 0 24px 60px rgba(0,0,0,.24); }
  .card::before { content: ""; position: absolute; left: 0; top: 0; right: 0; height: 4px; background: linear-gradient(90deg, var(--accent), rgba(255,255,255,0)); }
  .c1 { --accent: #ff6b72; } .c2 { --accent: #ffb55f; } .c3 { --accent: #62d9c7; }
  .card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
  .step { font-size: 15px; font-weight: 700; letter-spacing: 2.4px; color: var(--accent); }
  .icon { width: 58px; height: 58px; border-radius: 17px; display: flex; align-items: center; justify-content: center; background: rgba(255,255,255,.065); border: 1px solid rgba(255,255,255,.11); color: var(--accent); }
  .icon svg { width: 30px; height: 30px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  .card h2 { margin: 0 0 11px; font-size: 36px; line-height: 1.12; letter-spacing: -1px; font-weight: 750; }
  .card p { margin: 0; max-width: 385px; color: #bcc8dc; font-size: 19.5px; line-height: 1.47; font-weight: 350; }
  .visual { margin-top: 24px; display: flex; flex-wrap: wrap; gap: 9px; align-items: center; }
  .chip { display: inline-flex; align-items: center; padding: 8px 13px; border-radius: 10px; font-size: 13.5px; font-weight: 600; color: #e9eff9; background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.115); }
  .chip.red { background: rgba(255,107,114,.14); border-color: rgba(255,107,114,.35); color: #ffc4c7; }
  .chip.gold { background: rgba(255,181,95,.14); border-color: rgba(255,181,95,.35); color: #ffd397; }
  .chip.teal { background: rgba(99,217,200,.12); border-color: rgba(99,217,200,.33); color: #bdf6ee; }
  .file { width: 100%; display: flex; align-items: center; gap: 11px; padding: 10px 13px; border-radius: 11px; background: rgba(0,0,0,.24); border: 1px solid rgba(255,255,255,.09); color: #dce6f5; font: 12.5px ui-monospace, SFMono-Regular, Consolas, monospace; }
  .file .tag { flex: none; padding: 2px 7px; border-radius: 6px; background: var(--accent); color: #171321; font-weight: 800; font-size: 11px; }
  .file .path { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .folder-row { display: flex; align-items: center; gap: 10px; width: 100%; padding: 11px 14px; border-radius: 12px; background: rgba(98,217,199,.09); border: 1px solid rgba(98,217,199,.23); color: #c3f7f0; font: 13px ui-monospace, Consolas, monospace; }
  .folder-row svg { width: 17px; height: 17px; fill: none; stroke: currentColor; stroke-width: 1.8; }
  footer { position: absolute; left: 80px; right: 80px; bottom: 36px; z-index: 2; display: flex; align-items: center; justify-content: space-between; color: #8a99b2; font-size: 16px; }
  footer b { color: #d8e1f1; font-weight: 600; }
  footer .dot { margin: 0 10px; opacity: .4; }
  footer .right { color: #9ba8be; letter-spacing: .2px; }
</style>
</head>
<body>
  <div class="grid"></div><div class="rings"></div><div class="quote-watermark">“</div><div class="wave"></div>
  <header>
    <div class="top-row">
      <span class="kicker">A research workflow for language data</span>
      <div class="brand-chip"><img src="${iconDataUri}" alt=""><div><b>YouTube Cap Downloader</b><small>Corpus &amp; discourse toolkit</small></div></div>
    </div>
    <h1>From video to corpus,<br><span>in three moves.</span></h1>
    <p class="sub">A focused caption collector for corpus linguistics, discourse analysis, and language research — built to turn spoken video into clean, reusable text.</p>
  </header>
  <main class="steps">
    <section class="card c1">
      <div class="card-top"><span class="step">STEP 01</span><span class="icon"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.5l5 2.5-5 2.5z"/></svg></span></div>
      <h2>Capture</h2>
      <p>Open a video. Pick a language — or batch every available caption track in one pass.</p>
      <div class="visual"><span class="chip red">Chinese (Simplified)</span><span class="chip">English</span><span class="chip">English (auto)</span><span class="chip">日本語</span></div>
    </section>
    <div class="connector"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></div>
    <section class="card c2">
      <div class="card-top"><span class="step">STEP 02</span><span class="icon"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/><circle cx="18" cy="17" r="2.3"/></svg></span></div>
      <h2>Structure</h2>
      <p>Choose a format and filename rule. Keep timestamps, merge paragraphs, or preserve structured cues.</p>
      <div class="visual"><span class="chip gold">TXT</span><span class="chip gold">SRT</span><span class="chip gold">VTT</span><span class="chip gold">JSON</span><span class="chip gold">Markdown</span><span class="chip gold">CSV</span></div>
    </section>
    <div class="connector"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h15M13 6l6 6-6 6"/></svg></div>
    <section class="card c3">
      <div class="card-top"><span class="step">STEP 03</span><span class="icon"><svg viewBox="0 0 24 24"><path d="M3.5 7.5a2 2 0 012-2h4l2 2.2h7a2 2 0 012 2v8.8a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/><path d="M12 11v5M9.8 14l2.2 2.2 2.2-2.2"/></svg></span></div>
      <h2>Build the corpus</h2>
      <p>Save locally in folders organised by project, channel, language, or date. No cloud, no lock-in.</p>
      <div class="visual">
        <div class="folder-row"><svg viewBox="0 0 24 24"><path d="M3.5 7.5a2 2 0 012-2h4l2 2.2h7a2 2 0 012 2v8.8a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/></svg><span>project/YouTube字幕/</span></div>
        <div class="file"><span class="tag">TXT</span><span class="path">Maya Lin_Study Notes_zh-Hans.txt</span></div>
        <div class="file"><span class="tag">CSV</span><span class="path">Maya Lin_Study Notes_ja.csv</span></div>
      </div>
    </section>
  </main>
  <footer>
    <div><b>github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter</b><span class="dot">·</span>Open source under MIT</div>
    <div class="right">jr-l.com&nbsp;&nbsp;·&nbsp;&nbsp;Local-first&nbsp;&nbsp;·&nbsp;&nbsp;Built for language researchers</div>
  </footer>
</body>
</html>`;
}

function buildFormatsHtml(iconDataUri) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; width: 1600px; height: 1000px; overflow: hidden; }
  body {
    position: relative; color: #1c1917; font-family: "Segoe UI", "Helvetica Neue", Arial, "Microsoft YaHei", sans-serif;
    background:
      radial-gradient(circle at 94% 0%, rgba(255, 188, 103, .34), transparent 32%),
      radial-gradient(circle at 0% 100%, rgba(255, 105, 112, .13), transparent 38%),
      linear-gradient(145deg, #fcf8f1 0%, #f7f0e5 100%);
    -webkit-font-smoothing: antialiased;
  }
  .dots { position: absolute; inset: 0; background-image: radial-gradient(rgba(57, 42, 31, .13) 1px, transparent 1.4px); background-size: 28px 28px; mask-image: linear-gradient(135deg, transparent 30%, black 100%); opacity: .55; }
  .big-quote { position: absolute; right: 56px; top: -128px; font-family: Georgia, "Times New Roman", serif; font-weight: 700; font-size: 560px; line-height: 1; color: rgba(202, 100, 49, .075); transform: rotate(4deg); }
  .arc { position: absolute; width: 560px; height: 560px; right: -240px; top: 100px; border-radius: 50%; border: 1px solid rgba(180, 94, 38, .14); box-shadow: 0 0 0 38px rgba(180,94,38,.035), 0 0 0 86px rgba(180,94,38,.022); }
  header { position: relative; z-index: 2; padding: 55px 80px 0; }
  .kicker { display: inline-flex; align-items: center; gap: 9px; padding: 7px 14px; border-radius: 999px; background: rgba(189, 44, 56, .08); border: 1px solid rgba(189, 44, 56, .2); color: #a52031; font-size: 12.5px; font-weight: 750; letter-spacing: 2.1px; text-transform: uppercase; }
  .kicker::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #d5293c; }
  h1 { margin: 19px 0 0; font-size: 75px; line-height: 1.02; letter-spacing: -3.2px; font-weight: 800; max-width: 1280px; }
  h1 em { font-family: Georgia, "Times New Roman", serif; font-weight: 600; color: #c3283b; letter-spacing: -2.2px; }
  .sub { margin: 16px 0 0; max-width: 1000px; font-size: 23px; line-height: 1.4; color: #665d55; font-weight: 350; }
  .sticker { position: absolute; right: 80px; top: 55px; width: 108px; height: 108px; border-radius: 28px; transform: rotate(5deg); box-shadow: 0 18px 40px rgba(86, 38, 12, .22); z-index: 2; }
  .grid { position: relative; z-index: 2; display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; padding: 30px 80px 0; }
  .card { min-height: 258px; padding: 22px 25px 21px; border-radius: 21px; background: rgba(255, 253, 248, .9); border: 1px solid rgba(60, 42, 29, .10); box-shadow: 0 14px 30px rgba(77, 49, 27, .075); position: relative; overflow: hidden; }
  .card::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px; background: var(--c); opacity: .9; }
  .card-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 10px; }
  .fmt { color: var(--c); font-size: 28px; font-weight: 800; letter-spacing: -.6px; }
  .desc { font-size: 12.5px; font-weight: 650; color: #7c7064; letter-spacing: .3px; text-transform: uppercase; }
  pre { margin: 0; padding: 12px 15px; min-height: 122px; border-radius: 12px; background: var(--bg); border: 1px solid rgba(60,42,29,.065); color: #322c27; font: 12.5px/1.5 ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace; white-space: pre; overflow: hidden; }
  .t-txt { --c: #c8203a; --bg: #fff0f1; } .t-srt { --c: #d96212; --bg: #fff4e7; } .t-vtt { --c: #a87a08; --bg: #fff9e1; }
  .t-json { --c: #0f8c7f; --bg: #ecfaf6; } .t-md { --c: #7740c7; --bg: #f5efff; } .t-csv { --c: #2563c9; --bg: #eef4ff; }
  footer { position: absolute; left: 80px; right: 80px; bottom: 32px; z-index: 2; display: flex; align-items: center; justify-content: space-between; border-top: 1px solid rgba(60,42,29,.13); padding-top: 17px; font-size: 15px; color: #766a5e; }
  footer b { color: #2b241f; font-weight: 650; }
  footer .dot { margin: 0 9px; opacity: .45; }
  footer .brand { display: inline-flex; align-items: center; gap: 9px; color: #2b241f; font-weight: 700; }
  footer .brand img { width: 26px; height: 26px; border-radius: 7px; }
</style>
</head>
<body>
  <div class="dots"></div><div class="arc"></div><div class="big-quote">“</div>
  <header>
    <span class="kicker">One transcript, many research uses</span>
    <h1>One transcript.<br><em>Six research-ready</em> outputs.</h1>
    <p class="sub">Choose the shape your corpus needs — from clean reading text to structured data for scripts and spreadsheets.</p>
  </header>
  <img class="sticker" src="${iconDataUri}" alt="">
  <main class="grid">
    <section class="card t-txt"><div class="card-head"><span class="fmt">TXT</span><span class="desc">Clean text</span></div><pre>The way we read
changes the way
we think.</pre></section>
    <section class="card t-srt"><div class="card-head"><span class="fmt">SRT</span><span class="desc">Time-coded subtitles</span></div><pre>1
00:00:01,000 --&gt; 00:00:03,200
The way we read changes...</pre></section>
    <section class="card t-vtt"><div class="card-head"><span class="fmt">VTT</span><span class="desc">Web captions</span></div><pre>WEBVTT

00:00:01.000 --&gt; 00:00:03.200
The way we read changes...</pre></section>
    <section class="card t-json"><div class="card-head"><span class="fmt">JSON</span><span class="desc">Structured data</span></div><pre>{
  "start": 1000,
  "text": "The way we read..."
}</pre></section>
    <section class="card t-md"><div class="card-head"><span class="fmt">Markdown</span><span class="desc">Reading notes</span></div><pre># Episode notes

&gt; Channel: Maya Lin
- The way we read changes...</pre></section>
    <section class="card t-csv"><div class="card-head"><span class="fmt">CSV</span><span class="desc">Rows for R &amp; spreadsheets</span></div><pre>start,end,text
00:00:01,00:00:03,"The way we read..."</pre></section>
  </main>
  <footer>
    <div><span class="brand"><img src="${iconDataUri}" alt="">YouTube Cap Downloader</span><span class="dot">·</span><b>github.com/Michael-Jinrong-Luo/YouTube-Corpus-Exporter</b></div>
    <div>Built for corpus linguistics &amp; discourse analysis&nbsp;&nbsp;·&nbsp;&nbsp;jr-l.com</div>
  </footer>
</body>
</html>`;
}

async function renderHtmlToPng(browser, html, width, height, outPath) {
  const page = await browser.newPage();
  await setViewport(page.cdp, width, height, 1);
  const frameTree = await page.cdp.send('Page.getFrameTree');
  await page.cdp.send('Page.setDocumentContent', { frameId: frameTree.frameTree.frame.id, html });
  await sleep(900);
  await evaluate(page.cdp, 'Promise.all(Array.from(document.images).map(function(img){ return img.decode ? img.decode().catch(function(){}) : Promise.resolve(); })).then(function(){ return true; })');
  await sleep(300);
  await screenshot(page.cdp, outPath);
  await browser.closePage(page);
}

async function setSettingsPatch(browser, patch) {
  const sw = await createCdp(browser.workerTarget.webSocketDebuggerUrl);
  await sw.send('Runtime.enable');
  const result = await sw.send('Runtime.evaluate', {
    expression: `new Promise(function(resolve, reject){
      chrome.storage.sync.get('settings', function(data){
        var next = Object.assign({}, data.settings || {}, ${JSON.stringify(patch)});
        chrome.storage.sync.set({ settings: next }, function(){
          if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
          else resolve(next);
        });
      });
    })`,
    awaitPromise: true,
    returnByValue: true
  });
  if (result.exceptionDetails) {
    sw.close();
    throw new Error('设置截图配置失败：' + (result.exceptionDetails.exception?.description || result.exceptionDetails.text));
  }
  sw.close();
  await sleep(800);
  return result.result.value;
}

async function captureOptions(browser, filename) {
  const optionsPage = await browser.newPage();
  await optionsPage.cdp.send('Page.navigate', { url: `chrome-extension://${browser.extensionId}/src/options/options.html` });
  for (let i = 0; i < 30; i++) {
    await sleep(250);
    try {
      if (await evaluate(optionsPage.cdp, 'document.documentElement.classList.contains("i18n-ready")')) break;
    } catch (e) { /* navigating */ }
  }
  await setViewport(optionsPage.cdp, 1280, 900, 1);
  const optionsHeight = await evaluate(optionsPage.cdp, 'Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)');
  await setViewport(optionsPage.cdp, 1280, Math.min(2300, Math.max(1000, optionsHeight)), 1);
  await sleep(400);
  await screenshot(optionsPage.cdp, resolve(OUT, filename));
  console.log('saved docs/screenshots/' + filename, optionsHeight);
  await browser.closePage(optionsPage);
}

async function configureLightPanel(page) {
  await setPanelOption(page.cdp, '#format', 'srt');
  await setPanelOption(page.cdp, '#template', '__custom__');
  await evaluate(page.cdp, `(function(){
    var root = document.getElementById('ytdl-root').shadowRoot;
    var input = root.getElementById('template-custom');
    input.value = '{channel}_{title}_{lang}';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.blur();
  })()`);
  await sleep(700);
}

async function main() {
  const browser = await launchBrowser({ width: 1440, height: 900 });
  console.log('extension:', browser.extensionId);

  // 清理安装时自动打开的欢迎页，避免影响弹窗的活动标签页
  try {
    const targets = await (await fetch(`http://127.0.0.1:${browser.port}/json/list`)).json();
    for (const target of targets) {
      if ((target.url || '').includes('/src/options/options.html?welcome=1')) {
        await fetch(`http://127.0.0.1:${browser.port}/json/close/${target.id}`).catch(() => {});
      }
    }
  } catch (e) { /* ignore */ }

  // ================= English UI (manual language: en) =================
  await setSettingsPatch(browser, { language: 'en', format: 'txt', filenameTemplate: '{title}_{id}' });

  // ---------- 1. Options page ----------
  await captureOptions(browser, 'options.png');

  // ---------- 2. Dark panel ----------
  const darkPage = await browser.newPage();
  await setViewport(darkPage.cdp, 1440, 900, 1);
  await navigateToMockYouTube(darkPage, buildDemoHtml('dark'), VIDEO_ID);
  await sleep(900);
  await screenshot(darkPage.cdp, resolve(OUT, 'panel-dark.png'));
  console.log('saved docs/screenshots/panel-dark.png');
  await browser.closePage(darkPage);

  // ---------- 3. Light panel + English popup + transparent close-up ----------
  const lightPage = await browser.newPage();
  await setViewport(lightPage.cdp, 1440, 900, 1);
  await navigateToMockYouTube(lightPage, buildDemoHtml('light'), VIDEO_ID);
  await sleep(900);
  await configureLightPanel(lightPage);
  await screenshot(lightPage.cdp, resolve(OUT, 'panel-light.png'));
  console.log('saved docs/screenshots/panel-light.png');

  // English popup screenshot (active tab is the light demo watch page)
  const popupOk = await capturePopup(browser, resolve(OUT, 'popup.png'));
  if (popupOk) console.log('saved docs/screenshots/popup.png');

  // Transparent close-up used inside the hero poster
  await setViewport(lightPage.cdp, 1440, 980, 2);
  await evaluate(lightPage.cdp, `(function(){
    var host = document.getElementById('ytdl-root');
    host.style.right = '70px'; host.style.bottom = '70px';
    document.body.style.display = 'none';
    document.documentElement.style.background = 'transparent';
    document.body.style.background = 'transparent';
    return true;
  })()`);
  await sleep(700);
  const rect = await evaluate(lightPage.cdp, `(function(){
    var host = document.getElementById('ytdl-root');
    var r = host.shadowRoot.getElementById('panel').getBoundingClientRect();
    return { x: r.x, y: r.y, width: r.width, height: r.height, vw: innerWidth, vh: innerHeight };
  })()`);
  console.log('panel rect', JSON.stringify(rect));
  const pad = 44;
  const clipX = Math.max(0, rect.x - pad);
  const clipY = Math.max(0, rect.y - pad);
  const clipW = Math.min(rect.vw - clipX, rect.width + pad * 2);
  const clipH = Math.min(rect.vh - clipY, rect.height + pad * 2);
  await lightPage.cdp.send('Emulation.setDefaultBackgroundColorOverride', {
    color: { r: 0, g: 0, b: 0, a: 0 }
  });
  const transparentShot = await lightPage.cdp.send('Page.captureScreenshot', {
    format: 'png',
    captureBeyondViewport: false,
    omitBackground: true,
    clip: {
      x: Math.round(clipX), y: Math.round(clipY),
      width: Math.round(clipW), height: Math.round(clipH), scale: 1
    }
  });
  const transparentPath = resolve(OUT, 'panel-closeup.png');
  writeFileSync(transparentPath, Buffer.from(transparentShot.data, 'base64'));
  console.log('saved docs/screenshots/panel-closeup.png');
  await browser.closePage(lightPage);

  // ---------- 4. Brand hero / social preview ----------
  const panelDataUri = 'data:image/png;base64,' + readFileSync(transparentPath).toString('base64');
  const iconDataUri = 'data:image/png;base64,' + readFileSync(resolve(projectRoot, 'icons/icon256.png')).toString('base64');
  const heroPath = resolve(OUT, 'hero.png');
  await renderHtmlToPng(browser, buildPromoHtml(panelDataUri, iconDataUri), 1280, 640, heroPath);
  copyFileSync(heroPath, resolve(projectRoot, 'docs/social-preview.png'));
  console.log('saved docs/screenshots/hero.png and docs/social-preview.png');

  // ---------- 5. Workflow poster ----------
  await renderHtmlToPng(browser, buildWorkflowHtml(iconDataUri), 1600, 1000, resolve(OUT, 'poster-workflow.png'));
  console.log('saved docs/screenshots/poster-workflow.png');

  // ---------- 6. Export formats poster ----------
  await renderHtmlToPng(browser, buildFormatsHtml(iconDataUri), 1600, 1000, resolve(OUT, 'poster-formats.png'));
  console.log('saved docs/screenshots/poster-formats.png');

  // ================= 简体中文界面（language: zh） =================
  await setSettingsPatch(browser, {
    language: 'zh',
    format: 'txt',
    filenameTemplate: '{title}_{id}',
    subfolder: 'YouTube字幕'
  });

  // ---------- 7. 中文设置页 ----------
  await captureOptions(browser, 'options-zh.png');

  // ---------- 8. 中文深色面板 ----------
  const darkZhPage = await browser.newPage();
  await setViewport(darkZhPage.cdp, 1440, 900, 1);
  await navigateToMockYouTube(darkZhPage, buildDemoHtml('dark'), VIDEO_ID);
  await sleep(900);
  await screenshot(darkZhPage.cdp, resolve(OUT, 'panel-dark-zh.png'));
  console.log('saved docs/screenshots/panel-dark-zh.png');
  await browser.closePage(darkZhPage);

  // ---------- 9. 中文浅色面板 + 中文弹窗 ----------
  const lightZhPage = await browser.newPage();
  await setViewport(lightZhPage.cdp, 1440, 900, 1);
  await navigateToMockYouTube(lightZhPage, buildDemoHtml('light'), VIDEO_ID);
  await sleep(900);
  await configureLightPanel(lightZhPage);
  await screenshot(lightZhPage.cdp, resolve(OUT, 'panel-light-zh.png'));
  console.log('saved docs/screenshots/panel-light-zh.png');
  const popupZhOk = await capturePopup(browser, resolve(OUT, 'popup-zh.png'));
  if (popupZhOk) console.log('saved docs/screenshots/popup-zh.png');
  await browser.closePage(lightZhPage);

  await browser.close();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
