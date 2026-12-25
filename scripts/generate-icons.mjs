/**
 * 生成扩展图标（零依赖）。
 *
 * 设计：珊瑚红渐变圆角底 + 叠放的文稿纸页（语料集合）+ 引号（语篇）
 *      + 金色高亮句（标注/编码）+ 金色下载徽章（采集导出）。
 *
 * 核心理念：为语料库研究、语篇分析等研究场景采集 YouTube 字幕/转录文本。
 * 全部形状在 128×128 设计坐标中描述，按 4 倍超采样渲染后缩放输出。
 *
 * 用法：node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = resolve(root, 'icons');
mkdirSync(outDir, { recursive: true });

const SIZES = [16, 32, 48, 128];
const SS = 4; // 每个输出像素对应 4×4 个渲染采样

/* ------------------------------ 几何工具 ------------------------------ */

function clamp01(value) {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function mixColor(a, b, t) {
  const k = clamp01(t);
  return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)];
}

/** 圆角矩形：以中心线半径形式判定，坐标落在边界上视为内部 */
function inRoundRect(x, y, x0, y0, x1, y1, r) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r);
  const cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function inCircle(x, y, cx, cy, r) {
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}

function inTriangle(x, y, ax, ay, bx, by, cx, cy) {
  const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by);
  const d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy);
  const d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

/** 旋转的圆角矩形（角度为度数） */
function inRotatedRoundRect(x, y, cx, cy, w, h, r, angleDeg) {
  const a = (angleDeg * Math.PI) / 180;
  const dx = x - cx;
  const dy = y - cy;
  const lx = dx * Math.cos(a) + dy * Math.sin(a);
  const ly = -dx * Math.sin(a) + dy * Math.cos(a);
  return inRoundRect(lx, ly, -w / 2, -h / 2, w / 2, h / 2, r);
}

/* ------------------------------ 画布工具 ------------------------------ */

function createCanvas(size) {
  return { w: size, h: size, data: new Float32Array(size * size * 4) };
}

/** 以直通 alpha 颜色合成到预乘 alpha 画布上 */
function composite(canvas, x, y, rgb, alpha) {
  if (alpha <= 0) return;
  const i = (y * canvas.w + x) * 4;
  const inv = 1 - alpha;
  const d = canvas.data;
  d[i] = rgb[0] * alpha + d[i] * inv;
  d[i + 1] = rgb[1] * alpha + d[i + 1] * inv;
  d[i + 2] = rgb[2] * alpha + d[i + 2] * inv;
  d[i + 3] = alpha + d[i + 3] * inv;
}

/**
 * 绘制一个形状。
 * mask(x, y) 返回是否在形状内；color(x, y) 返回 [r,g,b]（0..1）。
 * 传入 bounds 可限制扫描范围（设计坐标）。
 */
function paint(canvas, mask, color, bounds, alpha = 1) {
  const { w, h } = canvas;
  const scale = w / 128;
  const x0 = Math.max(0, Math.floor((bounds ? bounds[0] : 0) * scale));
  const y0 = Math.max(0, Math.floor((bounds ? bounds[1] : 0) * scale));
  const x1 = Math.min(w - 1, Math.ceil((bounds ? bounds[2] : 128) * scale));
  const y1 = Math.min(h - 1, Math.ceil((bounds ? bounds[3] : 128) * scale));
  for (let py = y0; py <= y1; py++) {
    const y = (py + 0.5) / scale;
    for (let px = x0; px <= x1; px++) {
      const x = (px + 0.5) / scale;
      if (!mask(x, y)) continue;
      const rgb = color(x, y);
      composite(canvas, px, py, rgb, alpha);
    }
  }
}

/** 对单通道蒙版做可分离高斯模糊 */
function blurMask(mask, w, h, sigma) {
  if (sigma <= 0.01) return mask;
  const radius = Math.max(1, Math.ceil(sigma * 3));
  const kernel = new Float32Array(radius * 2 + 1);
  let sum = 0;
  for (let i = -radius; i <= radius; i++) {
    const value = Math.exp(-(i * i) / (2 * sigma * sigma));
    kernel[i + radius] = value;
    sum += value;
  }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= sum;

  const temp = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const xx = x + k;
        if (xx >= 0 && xx < w) acc += mask[row + xx] * kernel[k + radius];
      }
      temp[row + x] = acc;
    }
  }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let acc = 0;
      for (let k = -radius; k <= radius; k++) {
        const yy = y + k;
        if (yy >= 0 && yy < h) acc += temp[yy * w + x] * kernel[k + radius];
      }
      out[y * w + x] = acc;
    }
  }
  return out;
}

/**
 * 为形状绘制柔和投影。offset 与 sigma 使用设计坐标。
 */
function paintShadow(canvas, mask, bounds, options = {}) {
  const { w, h } = canvas;
  const scale = w / 128;
  const sigma = (options.sigma == null ? 4 : options.sigma) * scale;
  const dx = (options.dx || 0) * scale;
  const dy = (options.dy || 0) * scale;
  const opacity = options.opacity == null ? 0.25 : options.opacity;
  const color = options.color || [0.28, 0, 0.05];

  const pad = Math.ceil(sigma * 3 + Math.max(Math.abs(dx), Math.abs(dy))) + 2;
  const x0 = Math.max(0, Math.floor((bounds[0] * scale) - pad));
  const y0 = Math.max(0, Math.floor((bounds[1] * scale) - pad));
  const x1 = Math.min(w - 1, Math.ceil((bounds[2] * scale) + pad));
  const y1 = Math.min(h - 1, Math.ceil((bounds[3] * scale) + pad));
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  if (bw <= 0 || bh <= 0) return;

  let source = new Float32Array(bw * bh);
  for (let py = 0; py < bh; py++) {
    const y = (y0 + py + 0.5) / scale;
    for (let px = 0; px < bw; px++) {
      const x = (x0 + px + 0.5) / scale;
      source[py * bw + px] = mask(x, y) ? 1 : 0;
    }
  }
  source = blurMask(source, bw, bh, sigma);

  const shiftX = Math.round(dx);
  const shiftY = Math.round(dy);
  for (let py = 0; py < bh; py++) {
    const ty = py + shiftY;
    if (ty < 0 || ty >= bh) continue;
    for (let px = 0; px < bw; px++) {
      const tx = px + shiftX;
      if (tx < 0 || tx >= bw) continue;
      const alpha = source[py * bw + px] * opacity;
      if (alpha <= 0.001) continue;
      composite(canvas, x0 + tx, y0 + ty, color, alpha);
    }
  }
}

/* ------------------------------ 图标设计 ------------------------------ */

const TILE = { x0: 4, y0: 4, x1: 124, y1: 124, r: 29 };
const TILE_MASK = (x, y) => inRoundRect(x, y, TILE.x0, TILE.y0, TILE.x1, TILE.y1, TILE.r);
const TILE_INNER_MASK = (x, y) => inRoundRect(x, y, 5.1, 5.1, 122.9, 122.9, 27.9);

// 三张叠放的文稿纸页：后面的纸页错开，象征「语料集合 / corpus」
const SHEET_BACK_2 = { x0: 31, y0: 14, x1: 114, y1: 95, r: 14 };
const SHEET_BACK_1 = { x0: 25, y0: 18, x1: 108, y1: 98, r: 14 };
const SHEET_FRONT = { x0: 18, y0: 22, x1: 100, y1: 102, r: 13 };
const BACK_2_MASK = (x, y) => inRoundRect(x, y, SHEET_BACK_2.x0, SHEET_BACK_2.y0, SHEET_BACK_2.x1, SHEET_BACK_2.y1, SHEET_BACK_2.r);
const BACK_1_MASK = (x, y) => inRoundRect(x, y, SHEET_BACK_1.x0, SHEET_BACK_1.y0, SHEET_BACK_1.x1, SHEET_BACK_1.y1, SHEET_BACK_1.r);
const FRONT_MASK = (x, y) => inRoundRect(x, y, SHEET_FRONT.x0, SHEET_FRONT.y0, SHEET_FRONT.x1, SHEET_FRONT.y1, SHEET_FRONT.r);
const STACK_MASK = (x, y) => FRONT_MASK(x, y) || BACK_1_MASK(x, y) || BACK_2_MASK(x, y);

function tileColor(x, y) {
  // 左上 → 右下的珊瑚红渐变
  const t = clamp01(((x - 4) * 0.45 + (y - 4) * 0.9) / (120 * 1.35));
  let rgb;
  if (t < 0.45) rgb = mixColor([1, 0.37, 0.40], [0.965, 0.145, 0.255], t / 0.45);
  else rgb = mixColor([0.965, 0.145, 0.255], [0.72, 0, 0.165], (t - 0.45) / 0.55);

  // 左上方的柔和高光
  const dx = x - 32;
  const dy = y - 14;
  const glow = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 82);
  rgb = mixColor(rgb, [1, 0.92, 0.88], glow * glow * 0.22);

  // 右下角轻微压暗，增加体积感
  const shade = Math.max(0, (x + y - 178) / 74);
  rgb = mixColor(rgb, [0.45, 0, 0.09], shade * 0.22);
  return rgb;
}

function backSheet2Color(x, y) {
  const t = clamp01((y - SHEET_BACK_2.y0) / (SHEET_BACK_2.y1 - SHEET_BACK_2.y0));
  return mixColor([1, 0.78, 0.74], [1, 0.67, 0.64], t);
}

function backSheet1Color(x, y) {
  const t = clamp01((y - SHEET_BACK_1.y0) / (SHEET_BACK_1.y1 - SHEET_BACK_1.y0));
  return mixColor([1, 0.91, 0.87], [1, 0.85, 0.80], t);
}

function frontSheetColor(x, y) {
  const t = clamp01((y - SHEET_FRONT.y0) / (SHEET_FRONT.y1 - SHEET_FRONT.y0));
  return mixColor([1, 0.995, 0.975], [1, 0.965, 0.915], t);
}

function barColor(x, x0, x1) {
  // 文稿行：从深红过渡到亮珊瑚红
  return mixColor([0.76, 0.05, 0.16], [0.92, 0.16, 0.24], clamp01((x - x0) / (x1 - x0)));
}

function quoteColor(x, y) {
  const t = clamp01((y - 29) / 16);
  return mixColor([0.78, 0.07, 0.18], [0.60, 0.03, 0.12], t);
}

// 开引号 “ —— 两枚略微倾斜的粗笔画
function quoteMask(x, y) {
  return inRotatedRoundRect(x, y, 35.5, 37.5, 5.2, 13.2, 2.6, 18)
    || inRotatedRoundRect(x, y, 46.2, 37.5, 5.2, 13.2, 2.6, 18);
}

function highlightColor(x, y) {
  const t = clamp01((y - 61) / 12);
  return mixColor([1, 0.91, 0.62], [1, 0.78, 0.27], t);
}

const BADGE = { cx: 94, cy: 95, outerR: 23.4, innerR: 20.6 };
const RING_MASK = (x, y) => inCircle(x, y, BADGE.cx, BADGE.cy, BADGE.outerR);
const DISK_MASK = (x, y) => inCircle(x, y, BADGE.cx, BADGE.cy, BADGE.innerR);

function ringColor(x, y) {
  return mixColor([1, 1, 1], [1, 0.95, 0.90], clamp01((y - 72) / 46));
}

function diskColor(x, y) {
  const t = clamp01((y - (BADGE.cy - BADGE.innerR)) / (BADGE.innerR * 2));
  let rgb = mixColor([1, 0.90, 0.57], [1, 0.67, 0.12], t);
  // 左上柔光
  const dx = x - 86;
  const dy = y - 84;
  const glow = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 28);
  rgb = mixColor(rgb, [1, 0.98, 0.85], glow * glow * 0.55);
  // 底部暖橙加深
  const shade = Math.max(0, (y - 102) / 16);
  rgb = mixColor(rgb, [0.92, 0.48, 0.02], shade * 0.35);
  return rgb;
}

const ARROW_SHAFT = { x0: 90, y0: 81.5, x1: 98, y1: 101, r: 4 };
function arrowMask(x, y) {
  if (inRoundRect(x, y, ARROW_SHAFT.x0, ARROW_SHAFT.y0, ARROW_SHAFT.x1, ARROW_SHAFT.y1, ARROW_SHAFT.r)) return true;
  // 简洁的箭头三角形
  return inTriangle(x, y, 81.5, 97.5, 106.5, 97.5, 94, 113);
}

function arrowColor(x, y) {
  return mixColor([0.72, 0.07, 0.17], [0.50, 0.025, 0.10], clamp01((y - 82) / 31));
}

/* ------------------------------ 渲染流程 ------------------------------ */

function render(size) {
  const hi = size * SS;
  const canvas = createCanvas(hi);
  const scale = hi / 128;

  // 1. 圆角底板
  paint(canvas, TILE_MASK, tileColor, [4, 4, 124, 124]);

  // 2. 内侧描边高光：沿边缘一圈，随位置渐隐
  paint(canvas, (x, y) => TILE_MASK(x, y) && !TILE_INNER_MASK(x, y), (x, y) => {
    const t = clamp01((x + y - 8) / 240);
    return mixColor([1, 0.86, 0.84], [0.5, 0, 0.08], t);
  }, [4, 4, 124, 124], 0.28);

  // 3. 叠放纸页的投影
  paintShadow(canvas, STACK_MASK, [14, 10, 118, 106], { sigma: 4.4, dy: 3.4, opacity: 0.30 });
  paintShadow(canvas, STACK_MASK, [14, 10, 118, 106], { sigma: 1.3, dy: 1.2, opacity: 0.16 });

  // 4. 后面两张纸页（暖桃色，区分层次）
  paint(canvas, BACK_2_MASK, backSheet2Color, [31, 14, 114, 95]);
  paint(canvas, BACK_1_MASK, backSheet1Color, [25, 18, 108, 98]);
  paintShadow(canvas, FRONT_MASK, [18, 22, 100, 102], { sigma: 2.0, dy: 1.2, opacity: 0.16 });
  paint(canvas, FRONT_MASK, frontSheetColor, [18, 22, 100, 102]);

  // 5. 前沿：开引号 + 三行文本（中间一行带金色高亮，象征语篇标注/编码）
  paint(canvas, quoteMask, quoteColor, [29, 28, 52, 46]);
  const line1 = (x, y) => inRoundRect(x, y, 55, 31.5, 90, 37.8, 3.15);
  paint(canvas, line1, (x) => barColor(x, 55, 90), [55, 31.5, 90, 37.8]);

  const line2 = (x, y) => inRoundRect(x, y, 33, 49.5, 88, 56, 3.25);
  paint(canvas, line2, (x) => barColor(x, 33, 88), [33, 49.5, 88, 56]);

  const highlightMask = (x, y) => inRoundRect(x, y, 29.5, 61.5, 82, 73.5, 6);
  paint(canvas, highlightMask, highlightColor, [29.5, 61.5, 82, 73.5]);
  const codedLine = (x, y) => inRoundRect(x, y, 33, 64.8, 77.5, 70.2, 2.7);
  paint(canvas, codedLine, (x) => barColor(x, 33, 77.5), [33, 64.8, 77.5, 70.2]);

  const line3 = (x, y) => inRoundRect(x, y, 33, 79.2, 64, 85.5, 3.15);
  paint(canvas, line3, (x) => barColor(x, 33, 64), [33, 79.2, 64, 85.5]);

  // 6. 金色下载徽章：投影、白色外圈、金色圆盘、箭头
  paintShadow(canvas, RING_MASK, [70.6, 71.6, 117.4, 118.4], { sigma: 4.2, dy: 2.6, opacity: 0.34 });
  paint(canvas, RING_MASK, ringColor, [70.6, 71.6, 117.4, 118.4]);
  paint(canvas, DISK_MASK, diskColor, [73.4, 74.4, 114.6, 115.6]);
  paint(canvas, (x, y) => DISK_MASK(x, y) && !inCircle(x, y, BADGE.cx, BADGE.cy, BADGE.innerR - 1.1),
    (x, y) => mixColor([1, 0.98, 0.78], [0.80, 0.40, 0.0], clamp01((y - 75) / 40)),
    [73.4, 74.4, 114.6, 115.6], 0.38);
  paintShadow(canvas, arrowMask, [80, 80, 108, 115], { sigma: 1.0, dy: 0.8, opacity: 0.22, color: [0.4, 0.05, 0.02] });
  paint(canvas, arrowMask, arrowColor, [80, 80, 108, 115]);

  // 7. 4×4 降采样为最终尺寸
  const rgba = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const i = ((py * SS + sy) * hi + (px * SS + sx)) * 4;
          r += canvas.data[i];
          g += canvas.data[i + 1];
          b += canvas.data[i + 2];
          a += canvas.data[i + 3];
        }
      }
      const n = SS * SS;
      a /= n;
      const out = (py * size + px) * 4;
      if (a > 0) {
        rgba[out] = Math.round(clamp01(r / n / a) * 255);
        rgba[out + 1] = Math.round(clamp01(g / n / a) * 255);
        rgba[out + 2] = Math.round(clamp01(b / n / a) * 255);
        rgba[out + 3] = Math.round(clamp01(a) * 255);
      }
    }
  }
  return rgba;
}

/* ------------------------------ PNG 编码 ------------------------------ */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([length, typeBuf, data, crc]);
}

function encodePng(size, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // RGBA
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

for (const size of SIZES) {
  const png = encodePng(size, render(size));
  const target = resolve(outDir, `icon${size}.png`);
  writeFileSync(target, png);
  console.log(`icons/icon${size}.png  ${png.length} bytes`);
}

// 额外输出 256px 版本，供 README / 社交预览使用
{
  const size = 256;
  const png = encodePng(size, render(size));
  writeFileSync(resolve(outDir, 'icon256.png'), png);
  console.log(`icons/icon256.png  ${png.length} bytes`);
}
