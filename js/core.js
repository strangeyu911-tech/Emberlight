'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — core.js
 * 基础常量 / 数学工具 / 输入 / 文本排版
 * ============================================================ */

const W = 960, H = 540, TS = 32, TAU = Math.PI * 2;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const approach = (v, t, s) => (v < t ? Math.min(v + s, t) : Math.max(v - s, t));

function angDiff(a, b) {
  let d = (b - a) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

const ease = {
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  inCubic: (t) => t * t * t,
  inOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  outElastic: (t) =>
    t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * (TAU / 3)) + 1,
};

/* 可复现随机数（地图生成 / 地面纹理用，保证每次进图长得一样） */
function mulberry(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FONT_TITLE = '"STKaiti","KaiTi","楷体","Songti SC","SimSun","Noto Serif CJK SC",serif';
const FONT_BODY = '"Microsoft YaHei","PingFang SC","Hiragino Sans GB","Noto Sans CJK SC",sans-serif';

/* ---------------- 输入 ---------------- */
const ACT = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  attack: ['KeyJ', 'Space'],
  dash: ['KeyK', 'ShiftLeft', 'ShiftRight'],
  talk: ['KeyE', 'Enter', 'KeyF'],
  pause: ['Escape', 'KeyP'],
  mute: ['KeyM'],
  one: ['Digit1', 'Numpad1'],
  two: ['Digit2', 'Numpad2'],
  three: ['Digit3', 'Numpad3'],
};

const Input = {
  down: Object.create(null),
  pressed: Object.create(null),
  mouse: { x: -999, y: -999, down: false, clicked: false },
  canvas: null,
  init(canvas) {
    this.canvas = canvas;
    const block = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'];
    window.addEventListener('keydown', (e) => {
      if (block.indexOf(e.code) >= 0) e.preventDefault();
      if (!e.repeat) {
        this.down[e.code] = true;
        this.pressed[e.code] = true;
      }
      if (window.AudioSys) AudioSys.unlock();
    });
    window.addEventListener('keyup', (e) => {
      this.down[e.code] = false;
    });
    window.addEventListener('blur', () => {
      this.down = Object.create(null);
    });
    const toLogical = (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * W;
      this.mouse.y = ((e.clientY - r.top) / r.height) * H;
    };
    canvas.addEventListener('mousemove', toLogical);
    canvas.addEventListener('mousedown', (e) => {
      toLogical(e);
      this.mouse.down = true;
      this.mouse.clicked = true;
      if (window.AudioSys) AudioSys.unlock();
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  },
  hit(...codes) {
    for (let i = 0; i < codes.length; i++) if (this.pressed[codes[i]]) return true;
    return false;
  },
  act(name) {
    return this.hit.apply(this, ACT[name]);
  },
  held(...codes) {
    for (let i = 0; i < codes.length; i++) if (this.down[codes[i]]) return true;
    return false;
  },
  axis() {
    let x = 0, y = 0;
    if (this.held('KeyA', 'ArrowLeft')) x -= 1;
    if (this.held('KeyD', 'ArrowRight')) x += 1;
    if (this.held('KeyW', 'ArrowUp')) y -= 1;
    if (this.held('KeyS', 'ArrowDown')) y += 1;
    return { x, y };
  },
  anyKey() {
    for (const k in this.pressed) if (this.pressed[k]) return true;
    return false;
  },
  endFrame() {
    this.pressed = Object.create(null);
    this.mouse.clicked = false;
  },
};

/* ---------------- 文本排版（中文按字折行，避头尾标点） ---------------- */
const NO_LINE_START = '，。！？、；：」』）》…,.!?;:';
function wrapText(ctx, text, maxW) {
  const lines = [];
  let cur = '';
  for (const ch of text) {
    if (ch === '\n') {
      lines.push(cur);
      cur = '';
      continue;
    }
    const test = cur + ch;
    if (cur.length && ctx.measureText(test).width > maxW) {
      if (NO_LINE_START.indexOf(ch) >= 0) {
        cur = test;
        continue;
      }
      lines.push(cur);
      cur = ch;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}
