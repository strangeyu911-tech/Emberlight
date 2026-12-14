'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — pixel-pack/screens.js
 * 「暗夜像素」界面补全：覆盖 pixel.js 未涉及的 13 个界面方法
 *
 * pixel.js 只覆盖了 panel/hud/quest/dialogue/prompt/bossBar/toast，
 * 其余界面（标题 / 开场 / 结局 / 升级 / 暂停 / 死亡 / 成长图标 /
 * 地图卡 / 操作提示 / 猫气泡 / 箭头 / 过场文字 / 噪点）仍是原程序化绘制，
 * 本文件把它们统一换成像素素材 + 像素字体。
 *
 * 必须在 pixel.js 之后、game.js 之前引入。
 * ============================================================ */

(function () {
  const PP = window.PixelPack;
  if (!PP) {
    console.warn('[pixel-pack/screens] 未找到 PixelPack，请确认 pixel.js 先加载');
    return;
  }
  const { IMG, UIIMG, blit, blitFoot, nine, ptext, atlasFrame, PXFONT } = PP;

  const on = () => typeof STYLE !== 'undefined' && STYLE.name === 'pixel';
  const W_ = 960, H_ = 540;

  /* ---------- 像素化工具 ---------- */
  /* 像素山丘：阶梯状轮廓（每级 8px），避免平滑曲线破坏像素感 */
  function pxHill(ctx, base, amp, col, seed, step) {
    const r = mulberry(seed);
    const pts = [];
    for (let i = 0; i <= 12; i++) pts.push(base - r() * amp);
    ctx.fillStyle = col;
    const S = step || 8;
    for (let x = 0; x < W_; x += S) {
      const k = (x / W_) * 12;
      const i = Math.floor(k), f = k - i;
      const y = Math.round((pts[i] + (pts[Math.min(12, i + 1)] - pts[i]) * f) / S) * S;
      ctx.fillRect(x, y, S, H_ - y);
    }
  }

  /* 像素星点：2x2 方块 */
  function pxStars(ctx, t, n, maxY, seed) {
    const r = mulberry(seed || 9);
    for (let i = 0; i < n; i++) {
      const sx = Math.floor((r() * W_) / 2) * 2, sy = Math.floor((r() * maxY) / 2) * 2;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + r() * 1.6) + i));
      ctx.fillStyle = 'rgba(255,244,214,' + (a * 0.85).toFixed(3) + ')';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  /* 像素月亮：方块圆 + 缺口 */
  function pxMoon(ctx, mx, my, r) {
    for (let y = -r; y <= r; y += 4) {
      for (let x = -r; x <= r; x += 4) {
        const d = Math.hypot(x + 2, y + 2);
        if (d > r) continue;
        // 右上缺口，形成月牙
        if (Math.hypot(x - r * 0.45, y + r * 0.25) < r * 0.85) continue;
        ctx.fillStyle = '#e8ecff';
        ctx.fillRect(mx + x, my + y, 4, 4);
      }
    }
  }

  /* 像素灯塔（与 scene.js 风格一致，纯方块） */
  function pxLighthouseArt(ctx, cx, base, lit, t) {
    const bw = 60, top = base - 190;
    // 塔身（阶梯收窄）
    for (let y = base; y > top + 40; y -= 4) {
      const k = (base - y) / (base - (top + 40));
      const half = Math.round((bw / 2 - 14 * k) / 4) * 4;
      ctx.fillStyle = '#262a44';
      ctx.fillRect(cx - half, y - 4, half * 2, 4);
      // 砖缝
      if (((base - y) / 4) % 3 === 0) {
        ctx.fillStyle = 'rgba(8,10,22,.55)';
        ctx.fillRect(cx - half, y - 4, half * 2, 2);
      }
    }
    // 红白环带
    ctx.fillStyle = '#7a3442';
    ctx.fillRect(cx - 24, base - 60, 48, 20);
    ctx.fillRect(cx - 20, base - 112, 40, 16);
    // 灯室
    ctx.fillStyle = '#1a1e34';
    ctx.fillRect(cx - 28, top + 30, 56, 14);
    ctx.fillStyle = lit ? '#ffcf7a' : '#141828';
    ctx.fillRect(cx - 20, top + 44, 40, 24);
    if (lit) {
      ctx.fillStyle = 'rgba(255,252,230,.95)';
      ctx.fillRect(cx - 8, top + 48, 16, 16);
    }
    ctx.fillStyle = '#1a1e34';
    ctx.fillRect(cx - 2, top + 44, 4, 24);
    // 塔顶
    for (let i = 0; i < 5; i++) {
      const half = 30 - i * 6;
      ctx.fillStyle = '#2e3556';
      ctx.fillRect(cx - half, top + 26 - i * 5, half * 2, 5);
    }
    ctx.fillStyle = lit ? '#ffcf7a' : '#3a4268';
    ctx.fillRect(cx - 3, top - 4, 6, 8);
    // 门
    ctx.fillStyle = '#3a2a24';
    ctx.fillRect(cx - 10, base - 28, 20, 28);
  }

  /* ---------- 标题页专用部件 ----------
   * 标题页原来只有「色带夜空 + 星月 + 三层山 + 文字」，整屏空旷。
   * 这里补一套纯方块的前景/中景，让画面有景深和故事：灯塔与光束、村屋暖窗、
   * 松林剪影、提灯的主角、飘升的余烬、雾带、蚀灯蛾。
   * 所有坐标都落在 2px / 4px 网格上，不引入平滑渐变，保持像素感。 */

  /* 松树剪影：自上而下每 4px 一级变宽 */
  function pxPineSil(ctx, x, base, h, col, hi) {
    ctx.fillStyle = col;
    ctx.fillRect(x - 2, base - 10, 4, 10);
    for (let y = base - h, w = 2; y < base - 8; y += 4, w += 3) ctx.fillRect(x - w, y, w * 2, 4);
    if (hi) {
      ctx.fillStyle = hi;
      for (let y = base - h, w = 2; y < base - 8; y += 8, w += 6) ctx.fillRect(x - w, y, 2, 4);
    }
  }

  /* 村屋剪影：墙 + 阶梯屋顶 + 烟囱 + 暖窗 */
  function pxHouseSil(ctx, x, base, w, h, lit) {
    ctx.fillStyle = '#1b2040';
    ctx.fillRect(x, base - h, w, h);
    ctx.fillRect(x + w - 14, base - h - 18, 6, 14);
    ctx.fillStyle = '#2a3160';
    // 阶梯屋顶：i=0 是紧贴墙顶的檐口（最宽），越往上越窄，最后收成屋脊
    const rh = Math.round((h * 0.75) / 4) * 4;
    for (let i = 0; i < rh; i += 4) {
      const inset = Math.round(((i / rh) * (w / 2)) / 4) * 4;
      ctx.fillRect(x - 6 + inset, base - h - i - 4, w + 12 - inset * 2, 4);
    }
    // 屋檐下的一道暗线，把屋顶和墙分开
    ctx.fillStyle = '#10142a';
    ctx.fillRect(x - 6, base - h, w + 12, 2);
    if (lit) {
      const wy = base - h + 10;
      ctx.fillStyle = '#ffcf7a';
      ctx.fillRect(x + 8, wy, 8, 10);
      ctx.fillStyle = '#fff6d8';
      ctx.fillRect(x + 10, wy + 2, 4, 6);
      if (w >= 48) {
        ctx.fillStyle = '#ffcf7a';
        ctx.fillRect(x + w - 16, wy, 8, 10);
        ctx.fillStyle = '#fff6d8';
        ctx.fillRect(x + w - 14, wy + 2, 4, 6);
      }
    }
  }

  /* 灯塔光束：一串半透明方块沿射线铺开，缓慢左右扫 */
  function pxBeam(ctx, ox, oy, ang, len) {
    const steps = 24;
    for (let i = 1; i <= steps; i++) {
      const k = i / steps;
      const d = k * len;
      const half = 4 + k * 26;
      const cx = ox + Math.cos(ang) * d, cy = oy + Math.sin(ang) * d;
      ctx.fillStyle = 'rgba(255,226,150,' + (0.16 * (1 - k * 0.8)).toFixed(3) + ')';
      ctx.fillRect(
        Math.round((cx - half) / 4) * 4,
        Math.round((cy - half * 0.5) / 4) * 4,
        Math.round((half * 2) / 4) * 4,
        Math.round(half / 4) * 4
      );
    }
  }

  /* 飘升的余烬：2x2 / 4x4 方块，上浮 + 明灭 */
  function pxEmbers(ctx, t, n, seed, yBase, ySpan) {
    const r = mulberry(seed);
    for (let i = 0; i < n; i++) {
      const bx = Math.floor((r() * W_) / 2) * 2;
      const sp = 8 + r() * 18;
      const ph = r() * 100;
      const y = yBase - ((t * sp + ph * 10) % ySpan);
      const x = bx + Math.round((Math.sin(t * 0.7 + i) * 6) / 2) * 2;
      const a = 0.25 + 0.6 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
      const s = r() > 0.72 ? 4 : 2;
      ctx.fillStyle = 'rgba(255,190,90,' + a.toFixed(3) + ')';
      ctx.fillRect(x, Math.round(y / 2) * 2, s, s);
    }
  }

  /* 雾带：几条半透明横带，缓慢横移 */
  function pxFog(ctx, t, y, h, a, seed) {
    const r = mulberry(seed);
    ctx.fillStyle = 'rgba(150,170,220,' + a + ')';
    for (let i = 0; i < 7; i++) {
      const w = 160 + r() * 220;
      const x = ((r() * (W_ + 400) + t * (6 + r() * 10)) % (W_ + 400)) - 200;
      const yy = y + Math.round((r() * h) / 4) * 4;
      ctx.fillRect(Math.round(x / 4) * 4, yy, Math.round(w / 4) * 4, 8);
    }
  }

  /* 蚀灯蛾剪影：两帧扇翅 */
  function pxMothSil(ctx, x, y, t, i) {
    const f = Math.sin(t * 9 + i * 2.1) > 0 ? 2 : 0;
    ctx.fillStyle = 'rgba(200,170,255,.5)';
    ctx.fillRect(x - 2, y, 4, 4);
    ctx.fillRect(x - 8, y - f, 6, 4);
    ctx.fillRect(x + 2, y - f, 6, 4);
  }

  /* 手提灯：分「光晕」和「灯身」两步画，光晕要垫在角色身后，
   * 否则一圈半透明方块会把角色盖成一块脏色。 */
  function pxHandLantern(ctx, x, y, t, part) {
    if (part === 'glow') {
      const fl = 1 + Math.sin(t * 3.1) * 0.1;
      for (let i = 5; i >= 1; i--) {
        const r = Math.round((i * 14 * fl) / 2) * 2;
        ctx.fillStyle = 'rgba(255,180,90,' + (0.018 + 0.012 * (5 - i)).toFixed(3) + ')';
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      return;
    }
    ctx.fillStyle = '#2e2230';
    ctx.fillRect(x - 2, y - 12, 4, 4);
    ctx.fillRect(x - 6, y - 8, 12, 2);
    ctx.fillRect(x - 6, y + 6, 12, 2);
    ctx.fillStyle = '#ffcf7a';
    ctx.fillRect(x - 4, y - 6, 8, 12);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(x - 2, y - 4, 4, 8);
  }

  /* 标题两侧的挂灯装饰 */
  function pxHangingLamp(ctx, x, y, t, ph) {
    ctx.fillStyle = '#2a2f52';
    ctx.fillRect(x - 1, y - 26, 2, 14);
    ctx.fillRect(x - 5, y - 12, 10, 2);
    const fl = 0.7 + 0.3 * Math.sin(t * 2.4 + ph);
    ctx.fillStyle = 'rgba(255,190,90,' + (0.10 * fl).toFixed(3) + ')';
    ctx.fillRect(x - 16, y - 8, 32, 32);
    ctx.fillStyle = '#ffcf7a';
    ctx.fillRect(x - 6, y - 10, 12, 18);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(x - 2, y - 6, 4, 10);
    ctx.fillStyle = '#2a2f52';
    ctx.fillRect(x - 8, y + 8, 16, 2);
  }

  /* ---------- 覆盖：标题 ---------- */
  function pxTitle(ctx, t) {
    // 夜空：阶梯渐变（每条一色，避免平滑渐变）
    const bands = ['#050716', '#080b1e', '#0c1028', '#111632', '#171b3c', '#1e1f44'];
    const bh = Math.ceil(H_ / bands.length / 2) * 2;
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, bh * i, W_, bh + 2);
    }
    pxStars(ctx, t, 110, 330, 9);
    pxMoon(ctx, 800, 92, 26);

    // 远山
    pxHill(ctx, 396, 60, '#141a36', 3, 8);
    pxHill(ctx, 444, 46, '#0f1328', 5, 8);

    // 灯塔：立在右侧山脊上，光束缓慢扫过夜空
    const lx = 792, lb = 470;
    pxBeam(ctx, lx, lb - 146, -Math.PI / 2 + Math.sin(t * 0.35) * 0.55, 250);
    pxLighthouseArt(ctx, lx, lb, true, t);
    for (let i = 4; i >= 1; i--) {
      const r = Math.round((i * 16 * (1 + Math.sin(t * 2.2) * 0.08)) / 4) * 4;
      ctx.fillStyle = 'rgba(255,220,140,' + (0.02 + 0.015 * (4 - i)).toFixed(3) + ')';
      ctx.fillRect(lx - r, lb - 146 - r, r * 2, r * 2);
    }

    pxHill(ctx, 496, 30, '#090c1c', 8, 8);

    // 村屋：画在近山之后，站在山脊线上才看得清
    pxHouseSil(ctx, 148, 506, 52, 36, true);
    pxHouseSil(ctx, 212, 508, 40, 30, true);
    pxHouseSil(ctx, 262, 506, 56, 40, false);

    // 雾带：两层，一层压在山腰，一层贴地
    pxFog(ctx, t, 424, 56, 0.055, 21);
    pxFog(ctx, t, 470, 36, 0.045, 33);

    // 地面
    ctx.fillStyle = '#0a0d1c';
    ctx.fillRect(0, 512, W_, 28);
    // 草丛：沿地面散布的小方块
    const gr = mulberry(77);
    for (let i = 0; i < 46; i++) {
      const gx = Math.floor((gr() * W_) / 4) * 4;
      const gh = 4 + Math.floor(gr() * 3) * 2;
      ctx.fillStyle = gr() > 0.5 ? '#12172c' : '#0e1324';
      ctx.fillRect(gx, 512 - gh + 4, 4, gh);
    }

    // 前景松林
    const pines = [
      [34, 118], [432, 92], [486, 74], [596, 104], [660, 82], [716, 96], [868, 112], [928, 86],
    ];
    for (const p of pines) pxPineSil(ctx, p[0], 516, p[1], '#05070f', '#0c1022');

    // 主角：提灯站在左前方，面朝灯塔（光晕垫在身后，灯身画在最前）
    pxHandLantern(ctx, 104, 500, t, 'glow');
    if (PP && PP.IMG && PP.IMG.player) {
      PP.drawChar(ctx, PP.IMG.player, 76, 524, t, { faceX: 1, faceY: 0, moving: false }, 3);
    }
    pxHandLantern(ctx, 104, 500, t, 'body');

    // 蚀灯蛾：在夜空里游荡
    for (let i = 0; i < 4; i++) {
      const mx = Math.floor((150 + i * 210 + Math.sin(t * 0.5 + i * 1.3) * 40) / 2) * 2;
      const my = Math.floor((120 + i * 34 + Math.sin(t * 0.9 + i * 2.2) * 14) / 2) * 2;
      pxMothSil(ctx, mx, my, t, i);
    }

    // 余烬：从地面缓缓升起
    pxEmbers(ctx, t, 34, 5, 512, 240);

    // 标题
    pxHangingLamp(ctx, 326, 190, t, 0);
    pxHangingLamp(ctx, 634, 190, t, 1.7);
    ptext(ctx, '烬 灯', W_ / 2, 210, '#ffe2a0', 72, 'center');
    ptext(ctx, 'EMBERLIGHT', W_ / 2, 258, '#d9d0bb', 24, 'center');
    // 副标题 + 两侧像素菱形
    ptext(ctx, '长夜已至 · 提灯而行', W_ / 2, 310, 'rgba(217,208,187,.85)', 20, 'center');
    ctx.fillStyle = '#ffcf6e';
    for (const dx of [-124, 124]) {
      ctx.fillRect(W_ / 2 + dx - 2, 300, 4, 4);
      ctx.fillRect(W_ / 2 + dx - 4, 302, 8, 2);
      ctx.fillRect(W_ / 2 + dx - 2, 304, 4, 2);
    }

    // 开始提示
    const a = 0.55 + 0.45 * Math.sin(t * 3);
    ctx.globalAlpha = a;
    ptext(ctx, '按 Enter 或点击开始', W_ / 2, 380, '#ffcf6e', 24, 'center');
    ctx.globalAlpha = 1;

    // 主题提示（压在地面带上，避开村屋）
    if (typeof STYLE !== 'undefined' && STYLE.label) {
      ptext(ctx, '美术方案：' + STYLE.label[STYLE.name] + '　·　按 T 切换', W_ / 2, H_ - 12, 'rgba(255,226,160,.88)', 18, 'center');
    }
  }

  /* ---------- 覆盖：开场 ---------- */
  function pxIntro(ctx, t) {
    ctx.fillStyle = '#06070f';
    ctx.fillRect(0, 0, W_, H_);
    const st = Game.st;
    const cards = ['长夜降临，灯塔熄了。', '蚀影趁着黑，吞掉了林间每一盏灯。', '你是村里最后一个提灯的孩子。'];

    // 像素提灯：方块光晕
    const cx = W_ / 2, cy = H_ / 2 + 60;
    const fl = 1 + Math.sin(t * 2) * 0.08;
    for (let i = 6; i >= 1; i--) {
      const r = Math.round((i * 22 * fl) / 4) * 4;
      ctx.fillStyle = 'rgba(255,170,80,' + (0.05 + 0.02 * (6 - i)).toFixed(3) + ')';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    // 灯身
    ctx.fillStyle = '#2e2230';
    ctx.fillRect(cx - 4, cy - 52, 8, 12);
    ctx.fillStyle = '#ffcf7a';
    ctx.fillRect(cx - 20, cy - 40, 40, 48);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(cx - 10, cy - 30, 20, 28);
    ctx.fillStyle = '#2e2230';
    ctx.fillRect(cx - 24, cy - 44, 48, 6);
    ctx.fillRect(cx - 24, cy + 8, 48, 6);

    for (let i = 0; i < cards.length; i++) {
      const a = clamp((st - i * 2.5) / 0.6, 0, 1) * clamp((i * 2.5 + 2.4 - st) / 0.5, 0, 1);
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ptext(ctx, cards[i], W_ / 2, 190, '#f4ead2', 28, 'center');
    }
    ctx.globalAlpha = clamp((st - 6.6) / 0.8, 0, 1);
    ptext(ctx, '烬 灯', W_ / 2, 190, '#ffe2a0', 48, 'center');
    ctx.globalAlpha = 1;
    ptext(ctx, 'Enter / 点击 跳过', W_ / 2, H_ - 22, 'rgba(217,208,187,.5)', 16, 'center');
  }

  /* ---------- 覆盖：结局 ---------- */
  function pxEnding(ctx, t) {
    // 破晓：阶梯色带
    const bands = ['#2c3c74', '#4a4a80', '#7a5a86', '#b06a80', '#d9806e', '#f59e6a', '#ffc477', '#ffe2a0'];
    const bh = H_ / bands.length;
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, Math.floor(bh * i), W_, Math.ceil(bh) + 1);
    }
    // 朝阳：方块同心
    const sy = 400 - Math.min(120, Game.st * 9);
    for (let i = 7; i >= 1; i--) {
      const r = Math.round((i * 30) / 4) * 4;
      ctx.fillStyle = 'rgba(255,246,214,' + (0.05 + 0.03 * (7 - i)).toFixed(3) + ')';
      ctx.fillRect(W_ / 2 - r, sy - r, r * 2, r * 2);
    }
    pxHill(ctx, 430, 50, '#8a5a6a', 3, 8);
    pxHill(ctx, 470, 44, '#5a3c58', 5, 8);
    pxHill(ctx, 508, 34, '#33233e', 8, 8);

    // 灯塔（整体上移，给下方统计面板让位）
    const lx = W_ / 2, lb = 392;
    pxLighthouseArt(ctx, lx, lb, true, t);
    // 光束（保留原实现）
    if (typeof drawLighthouseBeams === 'function') drawLighthouseBeams(ctx, lx, lb - 174, t, 0.9);
    const lg = ctx.createRadialGradient(lx, lb - 174, 4, lx, lb - 174, 150);
    lg.addColorStop(0, 'rgba(255,244,200,.9)');
    lg.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 150, lb - 324, 300, 300);

    // 飞鸟：2px 方块 V 形
    for (let i = 0; i < 6; i++) {
      const bx = Math.floor(((t * (22 + i * 5) + i * 190) % (W_ + 80)) - 40);
      const by = Math.floor(110 + i * 24 + Math.sin(t * 1.5 + i) * 8);
      const f = Math.round(Math.sin(t * 7 + i) * 3);
      ctx.fillStyle = 'rgba(42,31,56,.75)';
      ctx.fillRect(bx - 6, by - f, 4, 2);
      ctx.fillRect(bx - 2, by, 4, 2);
      ctx.fillRect(bx + 2, by - f, 4, 2);
    }

    // 结语
    const a = clamp((Game.st - 1) / 1.2, 0, 1);
    ctx.globalAlpha = a;
    ptext(ctx, '长 夜 已 尽', W_ / 2, 100, '#fff6e0', 56, 'center');
    ptext(ctx, '灯塔重新亮起，雾林里的每一盏灯，都跟着醒了。', W_ / 2, 148, 'rgba(255,246,224,.92)', 20, 'center');

    // 统计面板：九宫格（放在灯塔下方，避免遮挡）
    const s = Save.stats;
    const mm = Math.floor(s.time / 60), ss = Math.floor(s.time % 60);
    const pw = 700, ph = 124, px = (W_ - pw) / 2, py = 384;
    nine(ctx, UIIMG.panel, px, py, pw, ph, 8);
    const cols = [
      ['用时', mm + ' 分 ' + (ss < 10 ? '0' : '') + ss + ' 秒'],
      ['灯油等级', 'Lv.' + Game.player.level],
      ['驱散蚀影', String(s.kills)],
      ['余烬', String(s.embers)],
      ['灯芯', s.wicks + ' / 3'],
      ['熄灭次数', String(s.deaths)],
    ];
    for (let i = 0; i < cols.length; i++) {
      const cx = px + 120 + (i % 3) * 230, cy = py + 40 + Math.floor(i / 3) * 56;
      ptext(ctx, cols[i][0], cx, cy - 6, 'rgba(217,208,187,.75)', 16, 'center');
      ptext(ctx, cols[i][1], cx, cy + 20, '#f4ead2', 22, 'center');
    }
    ctx.globalAlpha = 1;

    const rank = s.deaths === 0 && s.time < 600 ? '长夜守灯人' : s.deaths <= 2 ? '提灯者' : '不灭的余烬';
    ptext(ctx, '称号 · ' + rank, W_ / 2, 202, '#fff6e0', 24, 'center');

    if (Game.st > 2.5) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3);
      ptext(ctx, '感谢游玩 · 按 Enter 再走一次夜路', W_ / 2, H_ - 6, '#fff6e0', 16, 'center');
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- 覆盖：升级选牌 ---------- */
  function pxLevelUp(ctx, t) {
    const opts = Game.lvOpts;
    if (!opts) return;
    ctx.fillStyle = 'rgba(5,6,16,.72)';
    ctx.fillRect(0, 0, W_, H_);
    ptext(ctx, '灯火成长', W_ / 2, 84, '#ffe2a0', 40, 'center');
    ptext(ctx, '选择一项 · 按 1 / 2 / 3 或点击', W_ / 2, 122, '#ffcf6e', 18, 'center');

    const cw = 232, ch = 276, gap = 24;
    const x0 = (W_ - (cw * 3 + gap * 2)) / 2, y0 = 148;
    UI.levelRects = [];
    const m = Input.mouse;
    for (let i = 0; i < opts.length; i++) {
      const o = opts[i];
      const x = x0 + i * (cw + gap), y = y0 + Math.round(Math.sin(t * 3 + i) * 3);
      const hot = m.x >= x && m.x <= x + cw && m.y >= y && m.y <= y + ch;
      const sel = hot || Game.lvSel === i;
      nine(ctx, UIIMG.panel, x, y, cw, ch, 8);
      if (sel) {
        ctx.strokeStyle = 'rgba(255,207,110,.95)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 4, y + 4, cw - 8, ch - 8);
      }
      pxPerkIcon(ctx, o.id, x + cw / 2, y + 62);
      ptext(ctx, o.name, x + cw / 2, y + 126, '#f4ead2', 26, 'center');
      const lines = o._pxLines || (o._pxLines = UI.wrap(o.desc, '18px ' + PXFONT, cw - 40));
      for (let k2 = 0; k2 < lines.length; k2++) ptext(ctx, lines[k2], x + cw / 2, y + 162 + k2 * 26, '#d9d0bb', 18, 'center');
      const lv = Game.player.perks[o.id];
      ptext(ctx, 'Lv ' + lv + ' → ' + (lv + 1), x + cw / 2, y + ch - 54, '#ffcf6e', 18, 'center');
      // 序号徽标
      const bw = 40, bh = 30, bx = x + cw / 2 - bw / 2, by = y + ch - 42;
      nine(ctx, sel ? UIIMG.button_hover : UIIMG.button_normal, bx, by, bw, bh, 4);
      ptext(ctx, String(i + 1), x + cw / 2, by + 23, '#fff6e0', 20, 'center');
      UI.levelRects.push({ x, y, w: cw, h: ch, i });
    }
  }

  /* ---------- 覆盖：成长图标 ---------- */
  const PERK_ICON = {
    oil: 'light/fire',
    dmg: 'light/sword',
    range: 'light/sun',
    swift: 'light/forward',
    leech: 'light/heart',
    magnet: 'light/gem',
    burst: 'light/star',
    guard: 'light/shield',
  };
  function pxPerkIcon(ctx, id, cx, cy) {
    // 底：slot 九宫格
    nine(ctx, UIIMG.slot_normal, cx - 36, cy - 36, 72, 72, 4);
    const key = PERK_ICON[id] || 'light/star';
    if (!atlasFrame(ctx, 'ui_icons', key, cx - 24, cy - 24, 3)) {
      ctx.fillStyle = '#ffcf6e';
      ctx.fillRect(cx - 16, cy - 16, 32, 32);
    }
  }

  /* ---------- 覆盖：暂停 ---------- */
  function pxPause(ctx, t) {
    ctx.fillStyle = 'rgba(5,6,16,.74)';
    ctx.fillRect(0, 0, W_, H_);
    const w = 560, h = 348, x = (W_ - w) / 2, y = (H_ - h) / 2;
    nine(ctx, UIIMG.panel, x, y, w, h, 8);
    ptext(ctx, '暂 歇', W_ / 2, y + 56, '#ffe2a0', 36, 'center');
    const rows = [
      ['WASD / 方向键', '移动'],
      ['J / 空格', '挥灯（连按三下，第三下最亮）'],
      ['K / Shift', '冲刺（短暂无敌，可穿过弹幕）'],
      ['E / Enter', '交谈 · 点灯 · 查看'],
      ['Esc / P', '暂停 / 继续'],
      ['M', '静音 / 取消静音'],
    ];
    for (let i = 0; i < rows.length; i++) {
      const ry = y + 108 + i * 34;
      ptext(ctx, rows[i][0], x + 150, ry, '#ffcf6e', 18, 'right');
      ptext(ctx, rows[i][1], x + 178, ry, '#f4ead2', 18, 'left');
    }
    ptext(ctx, '按 Esc 继续', W_ / 2, y + h - 28, 'rgba(217,208,187,.7)', 16, 'center');
  }

  /* ---------- 覆盖：死亡 ---------- */
  function pxDeath(ctx, t) {
    const k = clamp(Game.st / 1.2, 0, 1);
    ctx.fillStyle = 'rgba(4,4,12,' + (0.86 * k).toFixed(3) + ')';
    ctx.fillRect(0, 0, W_, H_);
    ctx.globalAlpha = k;
    ptext(ctx, '灯 火 熄 灭', W_ / 2, H_ / 2 - 8, '#d9c9b0', 48, 'center');
    ptext(ctx, '但余烬未冷——你会从上一盏亮着的灯下醒来。', W_ / 2, H_ / 2 + 40, 'rgba(243,230,201,.75)', 18, 'center');
    ctx.globalAlpha = 1;
  }

  /* ---------- 覆盖：地图卡 ---------- */
  function pxMapCard(ctx, t) {
    const c = Game.mapCard;
    if (!c) return;
    c.t += 1 / 60;
    const a = clamp(c.t / 0.5, 0, 1) * clamp((3.2 - c.t) / 0.7, 0, 1);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.font = '48px ' + PXFONT;
    const nw = Math.ceil(ctx.measureText(c.name).width) + 96;
    nine(ctx, UIIMG.banner, W_ / 2 - nw / 2, 142, nw, 56, 10);
    ptext(ctx, c.name, W_ / 2, 184, '#fff6e0', 40, 'center');
    ptext(ctx, '— ' + c.sub + ' —', W_ / 2, 224, '#ffcf6e', 18, 'center');
    ctx.globalAlpha = 1;
  }

  /* ---------- 覆盖：操作提示 ---------- */
  function pxControlsHint(ctx, t) {
    const a = clamp((26 - Save.stats.time) / 3, 0, 1) * 0.9;
    if (a <= 0) return;
    ctx.globalAlpha = a;
    const items = [
      ['key_w', '移动'],
      ['key_j', '挥灯'],
      ['key_k', '冲刺'],
      ['key_e', '交互'],
      ['key_esc', '暂停'],
    ];
    // 先量宽
    let total = 20;
    const ws = [];
    for (const it of items) {
      ctx.font = '18px ' + PXFONT;
      const tw = Math.ceil(ctx.measureText(it[1]).width);
      ws.push(tw);
      total += 32 + 6 + tw + 18;
    }
    const w = total, x = 12, y = H_ - 46;
    nine(ctx, UIIMG.panel_inset, x, y, w, 38, 4);
    let cx = x + 16;
    for (let i = 0; i < items.length; i++) {
      if (!atlasFrame(ctx, 'ui_prompts', items[i][0], cx, y + 3, 2)) {
        ctx.fillStyle = '#ffcf6e';
        ctx.fillRect(cx, y + 6, 24, 24);
      }
      cx += 32 + 6;
      ptext(ctx, items[i][1], cx, y + 26, '#f4ead2', 18);
      cx += ws[i] + 18;
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 覆盖：猫气泡 ---------- */
  function pxCatBubble(ctx, x, y, t, kind) {
    const bob = Math.round(Math.sin(t * 6) * 2);
    const by = y - 46 + bob;
    // 气泡：方块圆角 + 尾巴
    ctx.fillStyle = '#f4ead2';
    ctx.fillRect(x - 16, by - 14, 32, 24);
    ctx.fillRect(x - 12, by - 18, 24, 4);
    ctx.fillRect(x - 12, by + 10, 24, 4);
    ctx.fillRect(x - 4, by + 14, 8, 4);
    ctx.fillRect(x - 2, by + 18, 4, 4);
    if (kind === 'heart') {
      const hx = x - 5, hy = by - 11;
      ctx.fillStyle = '#d2443e';
      ctx.fillRect(hx + 1, hy, 3, 2);
      ctx.fillRect(hx + 6, hy, 3, 2);
      ctx.fillRect(hx, hy + 2, 10, 3);
      ctx.fillRect(hx + 1, hy + 5, 8, 1);
      ctx.fillRect(hx + 2, hy + 6, 6, 1);
      ctx.fillRect(hx + 3, hy + 7, 4, 1);
      ctx.fillRect(hx + 4, hy + 8, 2, 1);
      ctx.fillStyle = '#f29a8a';
      ctx.fillRect(hx + 2, hy + 3, 2, 2);
    } else if (kind === 'ember') {
      const ex = x - 4, ey = by - 12;
      ctx.fillStyle = '#e08a2c';
      ctx.fillRect(ex + 3, ey, 2, 2);
      ctx.fillRect(ex + 2, ey + 2, 4, 2);
      ctx.fillRect(ex + 1, ey + 4, 6, 5);
      ctx.fillRect(ex + 2, ey + 9, 4, 2);
      ctx.fillStyle = '#ffd35c';
      ctx.fillRect(ex + 3, ey + 5, 2, 5);
      ctx.fillRect(ex + 2, ey + 7, 4, 2);
    } else {
      // 感叹号
      ctx.fillStyle = '#d2443e';
      ctx.fillRect(x - 2, by - 12, 4, 12);
      ctx.fillRect(x - 2, by + 3, 4, 4);
    }
  }

  /* ---------- 覆盖：任务箭头 ---------- */
  function pxArrow(ctx, x, y, ang, t) {
    const s = Math.round((1 + Math.sin(t * 6) * 0.12) * 2) / 2;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(ang);
    ctx.scale(s, s);
    // 底：方块圆
    ctx.fillStyle = 'rgba(18,16,38,.9)';
    ctx.fillRect(-18, -14, 36, 28);
    ctx.fillRect(-14, -18, 28, 36);
    ctx.strokeStyle = '#ffcf6e';
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -16, 32, 32);
    // 箭头
    ctx.fillStyle = '#ffcf6e';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ---------- 覆盖：过场文字 ---------- */
  function pxCutsceneText(ctx, t) {
    const st = Game.st;
    const a = clamp((st - 2.6) / 1, 0, 1);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ptext(ctx, '长 夜 已 尽', W_ / 2, 156, '#fff6e0', 56, 'center');
    ctx.globalAlpha = 1;
  }

  /* ---------- 覆盖：噪点（像素风下关闭，避免破坏像素感） ---------- */
  function pxGrain() {}

  /* ---------- 挂载 ---------- */
  function mount() {
    const O = {};
    const map = {
      drawTitle: pxTitle,
      drawIntro: pxIntro,
      drawEnding: pxEnding,
      drawLevelUp: pxLevelUp,
      drawPerkIcon: pxPerkIcon,
      drawPause: pxPause,
      drawDeath: pxDeath,
      drawMapCard: pxMapCard,
      drawControlsHint: pxControlsHint,
      drawCatBubble: pxCatBubble,
      drawArrow: pxArrow,
      drawCutsceneText: pxCutsceneText,
      drawGrain: pxGrain,
    };
    window.__pxScreens = { orig: O, impl: map };
    // 用 getter/setter 做主题守卫：非 pixel 主题时走原实现
    for (const k of Object.keys(map)) {
      if (typeof UI[k] !== 'function') continue;
      O[k] = UI[k];
      const impl = map[k];
      const orig = O[k];
      UI[k] = function () {
        return on() ? impl.apply(this, arguments) : orig.apply(this, arguments);
      };
    }
  }

  const BOOT = window.__artBoot;
  if (BOOT && BOOT.mounts) BOOT.mounts.push(mount);
  else mount();
})();
