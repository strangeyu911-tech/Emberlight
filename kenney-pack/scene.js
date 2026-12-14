'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — kenney-pack/scene.js
 * 「暖木童话」场景层：用 Kenney Tiny Town / Tiny Dungeon 瓦片替换程序化绘制
 *
 * 必须在 kenney.js 之后、game.js 之前引入。
 * 所有覆盖都只在 STYLE.name === 'kenney' 时生效，
 * 其余主题（皮影 / 剪纸 / 版画 / 暗夜像素）保持原样。
 * ============================================================ */

(function () {
  const KP = window.KenneyPack;
  if (!KP) {
    console.warn('[kenney-pack/scene] 未找到 KenneyPack，请确认 kenney.js 先加载');
    return;
  }
  const { IMG, K, tile, tileFoot, nine, ktext } = KP;

  const on = () => typeof STYLE !== 'undefined' && STYLE.name === 'kenney';

  /* ---------- 覆盖：地面 ----------
   * Tiny Town 瓦片（12 列 x 11 行）：
   *   草 0 / 1 / 2（2 带小花）
   *   土路 3x3 自动拼接：TL=12 T=13 TR=14 / L=24 C=25 R=26 / BL=36 B=37 BR=38
   *   石墙 48-50（顶） 60-62（底）   —— 用作崖壁
   *   木板 36-38（来自 Tiny Dungeon）—— 用作桥
   */
  const PATH_3X3 = { tl: 12, t: 13, tr: 14, l: 24, c: 25, r: 26, bl: 36, b: 37, br: 38 };

  function knBuildGround(tiles, w, h, seed) {
    if (!on() || !IMG.town) return ORIG.buildGroundCanvas(tiles, w, h, seed);
    const cv = document.createElement('canvas');
    cv.width = w * TS;
    cv.height = h * TS;
    const g = cv.getContext('2d');
    const rnd = mulberry(seed);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : tiles[y][x]);
    const pathish = (ch) => isPathCh(ch) || ch === 'B';
    g.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = tiles[y][x], px = x * TS, py = y * TS;
        if (ch === '#') {
          // 崖壁：石墙瓦片 + 顶部亮边 / 底部暗面
          tile(g, IMG.town, at(x, y + 1) === '#' ? 49 : 61, px, py, K);
          g.fillStyle = 'rgba(26,18,40,.26)';
          g.fillRect(px, py, TS, TS);
          if (at(x, y - 1) !== '#') {
            g.fillStyle = 'rgba(255,240,210,.20)';
            g.fillRect(px, py, TS, 4);
          }
          g.fillStyle = 'rgba(10,6,18,.30)';
          g.fillRect(px, py + TS - 4, TS, 4);
        } else if (ch === '~') {
          g.fillStyle = '#2f6f9c';
          g.fillRect(px, py, TS, TS);
        } else if (ch === 'B') {
          // 木桥：横向木板
          tile(g, IMG.dungeon, 36, px, py, K);
          g.fillStyle = 'rgba(40,24,14,.18)';
          g.fillRect(px, py, TS, TS);
          if (at(x, y - 1) !== 'B') {
            g.fillStyle = '#6b4423';
            g.fillRect(px, py, TS, 4);
          }
          if (at(x, y + 1) !== 'B') {
            g.fillStyle = '#3a2414';
            g.fillRect(px, py + TS - 4, TS, 4);
          }
        } else if (isPathCh(ch)) {
          const up = !pathish(at(x, y - 1)), dn = !pathish(at(x, y + 1));
          const lf = !pathish(at(x - 1, y)), rt = !pathish(at(x + 1, y));
          let id = PATH_3X3.c;
          if (up && lf) id = PATH_3X3.tl;
          else if (up && rt) id = PATH_3X3.tr;
          else if (dn && lf) id = PATH_3X3.bl;
          else if (dn && rt) id = PATH_3X3.br;
          else if (up) id = PATH_3X3.t;
          else if (dn) id = PATH_3X3.b;
          else if (lf) id = PATH_3X3.l;
          else if (rt) id = PATH_3X3.r;
          tile(g, IMG.town, id, px, py, K);
        } else {
          // 草地：三种草瓦片随机（带小花的 2 号瓦片压低概率，避免满地橙点）
          const r = rnd();
          tile(g, IMG.town, r < 0.6 ? 0 : r < 0.92 ? 1 : 2, px, py, K);
        }
      }
    }
    return cv;
  }

  /* ---------- 覆盖：水面（像素化波纹） ---------- */
  function knDrawWater(ctx, tiles, w, h, camX, camY, t) {
    if (!on()) return ORIG.drawWater(ctx, tiles, w, h, camX, camY, t);
    const x0 = Math.max(0, Math.floor(camX / TS)), x1 = Math.min(w - 1, Math.floor((camX + W) / TS));
    const y0 = Math.max(0, Math.floor(camY / TS)), y1 = Math.min(h - 1, Math.floor((camY + H) / TS));
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : tiles[y][x]);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (tiles[y][x] !== '~') continue;
        const px = x * TS, py = y * TS;
        if (at(x, y - 1) !== '~') {
          ctx.fillStyle = 'rgba(12,24,44,.45)';
          ctx.fillRect(px, py, TS, 4);
        }
        if (at(x, y + 1) !== '~') {
          ctx.fillStyle = 'rgba(160,220,250,.22)';
          ctx.fillRect(px, py + TS - 4, TS, 4);
        }
        // 像素化波纹：4px 一格的水平亮带，随时间横向漂移
        const ph = (t * 0.32 + x * 0.37 + y * 0.61) % 1;
        const yy = py + 8 + Math.floor(ph * 16);
        const len = 6 + Math.floor(Math.sin(ph * Math.PI) * 8);
        ctx.fillStyle = 'rgba(170,225,250,.34)';
        ctx.fillRect(px + 16 - len, yy, len * 2, 2);
        const ph2 = (t * 0.32 + x * 0.53 + y * 0.29 + 0.5) % 1;
        const yy2 = py + 6 + Math.floor(ph2 * 16);
        const len2 = 4 + Math.floor(Math.sin(ph2 * Math.PI) * 6);
        ctx.fillStyle = 'rgba(170,225,250,.22)';
        ctx.fillRect(px + 16 - len2 + 4, yy2, len2 * 2, 2);
      }
    }
  }

  /* ---------- 覆盖：树 / 石 / 栅栏 / 路牌 ----------
   * 瓦片取自 Tiny Town：4/16/28 = 高大的深绿针叶树；3/15/27/11/22/23/35 = 秋色圆冠树。
   * （7/8/19/20 那几格是只有半截的小松苗，单独用会像枯枝，不用。） */
  const PINE_SET = [4, 16, 28];
  const TREE_SET = [3, 15, 27, 11, 22, 23, 35];
  function pick(arr, x, y) {
    const h = Math.abs(Math.round(x * 7 + y * 13)) % arr.length;
    return arr[h];
  }

  function knPine(ctx, x, y, s) {
    if (!on() || !IMG.town) return ORIG.drawPine(ctx, x, y, s);
    ctx.fillStyle = 'rgba(24,14,8,.26)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y) + 2, 12, 4, 0, 0, TAU);
    ctx.fill();
    tileFoot(ctx, IMG.town, pick(PINE_SET, x, y), x, y + 4, K);
  }
  function knRoundTree(ctx, x, y, s) {
    if (!on() || !IMG.town) return ORIG.drawRoundTree(ctx, x, y, s);
    ctx.fillStyle = 'rgba(24,14,8,.26)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y) + 2, 13, 4, 0, 0, TAU);
    ctx.fill();
    tileFoot(ctx, IMG.town, pick(TREE_SET, x, y), x, y + 4, K);
  }

  /* 石头：程序化（Kenney 平涂 + 2px 描边） */
  function knRock(ctx, x, y, s) {
    if (!on()) return ORIG.drawRock(ctx, x, y, s);
    const k = 2 * (s || 1);
    const X = Math.round(x), Y = Math.round(y);
    const P = (px, py, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(X + px * k), Math.round(Y + py * k), Math.round(w * k), Math.round(h * k));
    };
    ctx.fillStyle = 'rgba(24,14,8,.28)';
    ctx.beginPath();
    ctx.ellipse(X, Y, 13 * (k / 2), 4 * (k / 2), 0, 0, TAU);
    ctx.fill();
    // 阶梯状圆顶石块
    P(-7, -6, 14, 6, '#3a3542');
    P(-5, -9, 10, 3, '#3a3542');
    P(-3, -11, 6, 2, '#3a3542');
    P(-6, -5, 12, 5, '#9a94ac');
    P(-4, -8, 8, 3, '#9a94ac');
    P(-2, -10, 4, 2, '#9a94ac');
    P(-4, -7, 4, 2, '#cfc9de');
    P(-6, -1, 12, 1, '#6a6480');
  }

  function knFence(ctx, x, y) {
    if (!on() || !IMG.town) return ORIG.drawFence(ctx, x, y);
    tileFoot(ctx, IMG.town, 81, x, y + 3, K);
  }
  function knSign(ctx, x, y) {
    if (!on() || !IMG.town) return ORIG.drawSign(ctx, x, y);
    tileFoot(ctx, IMG.town, 83, x, y + 2, K);
  }

  /* ---------- 覆盖：水井（程序化，Kenney 平涂风格） ---------- */
  function knWell(ctx, x, y, w, h) {
    if (!on()) return ORIG.drawWell(ctx, x, y, w, h);
    const bw = w * TS, bh = h * TS;
    const X = Math.round(x), Y = Math.round(y);
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(X + px, Y + py, pw, ph);
    };
    ctx.fillStyle = 'rgba(24,14,8,.26)';
    ctx.beginPath();
    ctx.ellipse(X + bw / 2, Y + bh - 4, bw / 2 - 2, 6, 0, 0, TAU);
    ctx.fill();
    // 立柱
    P(10, 10, 6, 34, '#3a2414');
    P(12, 10, 4, 34, '#8a5a3c');
    P(bw - 16, 10, 6, 34, '#3a2414');
    P(bw - 14, 10, 4, 34, '#8a5a3c');
    // 横梁
    P(8, 20, bw - 16, 6, '#3a2414');
    P(10, 22, bw - 20, 2, '#8a5a3c');
    // 屋顶（阶梯三角）
    for (let i = 0; i < 6; i++) {
      const inset = i * 5;
      P(2 + inset, 12 - i * 4, bw - 4 - inset * 2, 4, i % 2 ? '#c9483c' : '#a8382e');
    }
    P(2, 12, bw - 4, 2, '#3a2414');
    // 井台
    P(6, 40, bw - 12, 22, '#3a3542');
    P(8, 42, bw - 16, 18, '#8b8598');
    P(8, 42, bw - 16, 4, '#b3adc2');
    P(14, 48, bw - 28, 8, '#2f6f9c');
    P(16, 50, bw - 32, 2, '#6bb8e0');
  }

  /* 阶梯状红瓦屋顶（scene.js 的房屋与 screens.js 的标题小屋共用） */
  function gableRoof(ctx, X, Y, rw, rh) {
    for (let i = 0; i < rh; i += 4) {
      const inset = Math.round(((rh - i) / rh) * 10);
      ctx.fillStyle = (i / 4) % 2 ? '#c9483c' : '#b03a30';
      ctx.fillRect(X + inset, Y + i, rw - inset * 2, 4);
    }
    ctx.fillStyle = '#3a2414';
    ctx.fillRect(X + 10, Y, rw - 20, 2);
    ctx.fillStyle = '#e8685e';
    ctx.fillRect(X + 10, Y + 2, rw - 20, 2);
    ctx.fillStyle = '#3a2414';
    ctx.fillRect(X, Y + rh - 4, rw, 4);
    ctx.fillStyle = 'rgba(40,20,14,.35)';
    ctx.fillRect(X + 4, Y + rh - 8, rw - 8, 4);
  }

  /* ---------- 覆盖：房屋（瓦片墙 + 程序化阶梯屋顶） ---------- */
  function knHouse(ctx, x, y, w, h, lit, t) {
    if (!on() || !IMG.town) return ORIG.drawHouse(ctx, x, y, w, h, lit, t);
    const X = Math.round(x), Y = Math.round(y);
    const bw = w * TS, bh = h * TS;
    const roofRows = Math.max(1, h - 1);
    const rw = bw, rh = roofRows * TS;
    ctx.fillStyle = 'rgba(24,14,8,.24)';
    ctx.beginPath();
    ctx.ellipse(X + bw / 2, Y + bh - 2, bw / 2, 5, 0, 0, TAU);
    ctx.fill();
    gableRoof(ctx, X, Y, rw, rh);
    // 墙 + 门
    const wy = Y + rh;
    for (let c = 0; c < w; c++) {
      const isDoor = c === Math.floor(w / 2);
      tile(ctx, IMG.town, isDoor ? 74 : 72, X + c * TS, wy, K);
    }
    // 亮灯：给非门的墙格叠一层暖色窗光
    if (lit) {
      for (let c = 0; c < w; c++) {
        if (c === Math.floor(w / 2)) continue;
        ctx.fillStyle = '#3a2414';
        ctx.fillRect(X + c * TS + 6, wy + 6, 20, 16);
        ctx.fillStyle = '#ffd23f';
        ctx.fillRect(X + c * TS + 8, wy + 8, 16, 12);
        ctx.fillStyle = '#fff8d0';
        ctx.fillRect(X + c * TS + 10, wy + 10, 12, 8);
        ctx.fillStyle = '#3a2414';
        ctx.fillRect(X + c * TS + 15, wy + 8, 2, 12);
        ctx.fillRect(X + c * TS + 8, wy + 13, 16, 2);
      }
    }
  }

  /* ---------- 覆盖：灯柱 / 长明灯 / 灯塔灯柱 ---------- */
  function knLantern(ctx, L, t) {
    if (!on()) return ORIG.drawLantern(ctx, L, t);
    const x = Math.round(L.x), y = Math.round(L.y), lit = L.lit;
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + px, y + py, pw, ph);
    };
    ctx.fillStyle = 'rgba(24,14,8,.26)';
    ctx.beginPath();
    ctx.ellipse(x, y - 1, 14, 4, 0, 0, TAU);
    ctx.fill();

    let hy; // 灯芯高度
    if (L.kind === 'post') {
      // 村口灯柱：木杆 + 横臂 + 吊灯
      P(-3, -46, 6, 46, '#3a2414');
      P(-1, -44, 2, 44, '#8a5a3c');
      P(-3, -44, 22, 6, '#3a2414');
      P(-1, -42, 18, 2, '#8a5a3c');
      P(15, -38, 2, 4, '#3a2414');
      hy = -28;
      P(9, -34, 14, 2, '#3a2414');
      P(10, -32, 12, 14, lit ? '#ffd23f' : '#6b5a48');
      if (lit) {
        P(12, -30, 8, 10, '#fff8d0');
      }
      P(9, -18, 14, 2, '#3a2414');
      hy = -25;
    } else {
      const pillar = L.kind === 'pillar';
      const top = pillar ? 56 : 44;
      // 石座
      P(-14, -8, 28, 8, '#3a3542');
      P(-12, -6, 24, 6, '#8b8598');
      P(-12, -6, 24, 2, '#b3adc2');
      P(-8, -14, 16, 6, '#3a3542');
      P(-6, -12, 12, 4, '#8b8598');
      // 柱身
      P(-5, -top + 16, 10, top - 30, '#3a3542');
      P(-3, -top + 16, 6, top - 30, '#77718a');
      // 灯箱
      P(-12, -top, 24, 18, '#3a2414');
      P(-10, -top + 2, 20, 14, lit ? '#ffd23f' : '#4a4038');
      if (lit) {
        P(-6, -top + 5, 12, 8, '#fff8d0');
      }
      P(-1, -top + 2, 2, 14, '#3a2414');
      P(-10, -top + 8, 20, 2, '#3a2414');
      // 顶盖
      P(-14, -top - 4, 28, 4, '#3a2414');
      P(-8, -top - 8, 16, 4, '#a8382e');
      P(-2, -top - 12, 4, 4, '#c9483c');
      hy = -top + 9;
    }

    if (lit) {
      const fl = 1 + Math.sin(t * 11 + x) * 0.12;
      const r = 30 * fl;
      const g = ctx.createRadialGradient(x + (L.kind === 'post' ? 16 : 0), y + hy, 1, x + (L.kind === 'post' ? 16 : 0), y + hy, r);
      g.addColorStop(0, 'rgba(255,240,180,.92)');
      g.addColorStop(1, 'rgba(255,180,70,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + (L.kind === 'post' ? 16 : 0), y + hy, r, 0, TAU);
      ctx.fill();
    }
  }

  /* ---------- 覆盖：灯塔（石砌塔身 + 红白环带 + 灯室） ---------- */
  function knLighthouse(ctx, x, y, lit, t) {
    if (!on()) return ORIG.drawLighthouse(ctx, x, y, lit, t);
    const bw = 4 * TS, bh = 7 * TS, cx = Math.round(x + bw / 2), base = y + bh, top = y;
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(cx + px), Math.round(py), pw, ph);
    };
    ctx.fillStyle = 'rgba(24,14,8,.28)';
    ctx.beginPath();
    ctx.ellipse(cx, base - 3, 50, 8, 0, 0, TAU);
    ctx.fill();
    // 塔身：用 Tiny Town 石墙瓦片铺满，再叠环带
    const bodyTop = top + 72, bodyW = 76;
    for (let yy = bodyTop; yy < base; yy += TS) {
      for (let xx = -bodyW / 2; xx < bodyW / 2; xx += TS) {
        tile(ctx, IMG.town, 49, cx + xx, yy, K);
      }
    }
    ctx.fillStyle = 'rgba(26,18,40,.30)';
    ctx.fillRect(cx - bodyW / 2, bodyTop, bodyW, base - bodyTop);
    // 描边
    P(-bodyW / 2 - 2, bodyTop, 2, base - bodyTop, '#2b2238');
    P(bodyW / 2, bodyTop, 2, base - bodyTop, '#2b2238');
    // 红白环带
    P(-bodyW / 2, base - 78, bodyW, 26, '#b83c32');
    P(-bodyW / 2, base - 78, bodyW, 4, '#e0605a');
    P(-bodyW / 2, base - 150, bodyW, 22, '#b83c32');
    P(-bodyW / 2, base - 150, bodyW, 4, '#e0605a');
    // 门
    P(-13, base - 36, 26, 36, '#2b1a10');
    P(-11, base - 34, 22, 34, '#6b4423');
    P(5, base - 18, 4, 4, '#ffd23f');
    // 灯室
    P(-38, top + 36, 76, 36, '#2b2238');
    P(-34, top + 40, 68, 28, lit ? '#ffd23f' : '#3a3348');
    if (lit) P(-12, top + 44, 24, 20, '#fff8d0');
    P(-2, top + 40, 4, 28, '#2b2238');
    P(-20, top + 40, 4, 28, '#2b2238');
    P(16, top + 40, 4, 28, '#2b2238');
    // 塔顶（阶梯三角）
    for (let i = 0; i < 7; i++) {
      const half = 44 - i * 6;
      P(-half, top + 32 - i * 5, half * 2, 5, i % 2 ? '#c9483c' : '#a8382e');
    }
    P(-3, top - 6, 6, 8, lit ? '#ffd23f' : '#6b5a48');
    if (lit) {
      const g = ctx.createRadialGradient(cx, top + 54, 4, cx, top + 54, 120);
      g.addColorStop(0, 'rgba(255,240,180,.55)');
      g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 120, top - 66, 240, 240);
    }
  }

  /* ---------- 覆盖：蚀影门（方块化的紫雾） ---------- */
  function knGate(ctx, gate, t) {
    if (!on()) return ORIG.drawGate(ctx, gate, t);
    if (gate.alpha <= 0.01) return;
    for (const tl of gate.tiles) {
      const px = tl[0] * TS + 16, py = tl[1] * TS + 16;
      for (let i = 0; i < 5; i++) {
        const a = t * (0.6 + i * 0.13) + i * 1.7 + tl[0];
        const ox = Math.round(Math.sin(a) * 10), oy = Math.round(Math.cos(a * 0.8) * 8);
        const r = Math.round((17 + 6 * Math.sin(a * 1.3)) / 4) * 4;
        ctx.fillStyle = 'rgba(64,28,96,' + (0.3 * gate.alpha).toFixed(3) + ')';
        ctx.fillRect(px + ox - r, py + oy - r, r * 2, r * 2);
        ctx.fillStyle = 'rgba(40,16,64,' + (0.3 * gate.alpha).toFixed(3) + ')';
        ctx.fillRect(px + ox - r / 2, py + oy - r / 2, r, r);
      }
      if (Math.sin(t * 2.3 + tl[0] * 2) > -0.6) {
        ctx.fillStyle = 'rgba(255,90,100,' + 0.9 * gate.alpha + ')';
        ctx.fillRect(px - 8, py - 4, 4, 4);
        ctx.fillRect(px + 4, py - 4, 4, 4);
      }
    }
  }

  /* ---------- 覆盖：雾（方块化） ---------- */
  function knFog(ctx, camX, camY, t, density) {
    if (!on() || typeof _fogBlobs === 'undefined') return ORIG.drawFog(ctx, camX, camY, t, density);
    for (let i = 0; i < _fogBlobs.length; i++) {
      const b = _fogBlobs[i];
      const wx = (b.x + t * b.sp) % 1600, wy = b.y + Math.sin(t * 0.3 + b.ph) * 20;
      const X = (((wx - camX) % 1600) + 1600) % 1600 - 320;
      const Y = (((wy - camY) % 1200) + 1200) % 1200 - 330;
      const r = Math.round(b.r / 3 / 8) * 8;
      for (let k = 3; k >= 1; k--) {
        const rr = Math.round((r * k) / 3 / 8) * 8;
        ctx.fillStyle = 'rgba(190,215,225,' + (0.035 * density).toFixed(3) + ')';
        ctx.fillRect(Math.round(X - rr), Math.round(Y - rr), rr * 2, rr * 2);
      }
    }
  }

  /* ---------- 覆盖：纸灯笼（Kenney 平涂灯箱） ---------- */
  function knPaperLantern(ctx, x, y, s, lit, t) {
    if (!on()) return ORIG.drawPaperLantern(ctx, x, y, s, lit, t);
    s = s || 1;
    const k = 2 * s;
    const X = Math.round(x), Y = Math.round(y);
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(X + px * k), Math.round(Y + py * k), Math.round(pw * k), Math.round(ph * k));
    };
    P(-6, -9, 12, 2, '#3a2414');
    P(-5, -7, 10, 12, lit ? '#ffd23f' : '#6b5a48');
    if (lit) P(-3, -5, 6, 8, '#fff8d0');
    P(-1, -7, 2, 12, '#3a2414');
    P(-5, -1, 10, 2, '#3a2414');
    P(-6, 5, 12, 2, '#3a2414');
    P(-1, -12, 2, 3, '#3a2414');
  }

  /* ---------- 覆盖：拾取物（余烬 / 灯芯） ---------- */
  function knEmber(ctx, x, y, t, s) {
    if (!on()) return ORIG.drawEmber(ctx, x, y, t, s);
    const k = 2 * (s || 1);
    const X = Math.round(x), Y = Math.round(y);
    ctx.fillStyle = 'rgba(255,170,70,.42)';
    ctx.fillRect(X - 2.5 * k, Y - 2.5 * k, 5 * k, 5 * k);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(X - 1.5 * k, Y - 1.5 * k, 3 * k, 3 * k);
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(X - 0.5 * k, Y - 0.5 * k, k, k);
  }

  function knWick(ctx, x, y, t) {
    if (!on()) return ORIG.drawWick(ctx, x, y, t);
    const bob = Math.round(Math.sin(t * 2.4) * 3);
    const X = Math.round(x), Y = Math.round(y - 14 + bob);
    ctx.fillStyle = 'rgba(255,210,63,.30)';
    ctx.fillRect(X - 14, Y - 14, 28, 28);
    ctx.fillStyle = '#3a2414';
    ctx.fillRect(X - 2, Y - 12, 4, 24);
    ctx.fillRect(X - 6, Y - 10, 12, 4);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(X - 5, Y - 6, 10, 12);
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(X - 3, Y - 4, 6, 8);
  }

  /* ---------- 覆盖：动态光照（暖色夜） ----------
   * 原实现用冷蓝黑（rgba(5,7,20)）压暗未点亮区域，暖木童话改成暖紫褐、
   * 且压暗强度更低，让 Kenney 的暖色素材在暗处也能透出来。 */
  function knLightRender(ctx, camX, camY, ambient) {
    if (!on() || typeof Light === 'undefined' || !Light.g) return ORIG.lightRender.call(Light, ctx, camX, camY, ambient);
    const g = Light.g, k = 0.5, lw = W * k, lh = H * k;
    const a = ambient * 0.62;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, lw, lh);
    g.fillStyle = 'rgba(52,26,44,' + a.toFixed(3) + ')';
    g.fillRect(0, 0, lw, lh);
    g.globalCompositeOperation = 'destination-out';
    const L = Light.list;
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      const x = (l.x - camX) * k, y = (l.y - camY) * k, r = l.r * k;
      if (x < -r || y < -r || x > lw + r || y > lh + r) continue;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(0,0,0,' + l.a + ')');
      gr.addColorStop(0.5, 'rgba(0,0,0,' + l.a * 0.9 + ')');
      gr.addColorStop(0.8, 'rgba(0,0,0,' + l.a * 0.5 + ')');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(Light.cv, 0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      if (!l.color) continue;
      const x = l.x - camX, y = l.y - camY, r = l.r * 0.85;
      if (x < -r || y < -r || x > W + r || y > H + r) continue;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, rgba(l.color, 0.26 * l.a));
      gr.addColorStop(1, rgba(l.color, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  /* ---------- 保存原实现 + 挂载覆盖 ---------- */
  const ORIG = {};
  function mount() {
    const names = [
      'buildGroundCanvas', 'drawWater', 'drawPine', 'drawRoundTree', 'drawRock', 'drawFence', 'drawSign',
      'drawWell', 'drawHouse', 'drawLantern', 'drawLighthouse', 'drawGate', 'drawFog', 'drawPaperLantern',
      'drawEmber', 'drawWick',
    ];
    const impl = {
      buildGroundCanvas: knBuildGround,
      drawWater: knDrawWater,
      drawPine: knPine,
      drawRoundTree: knRoundTree,
      drawRock: knRock,
      drawFence: knFence,
      drawSign: knSign,
      drawWell: knWell,
      drawHouse: knHouse,
      drawLantern: knLantern,
      drawLighthouse: knLighthouse,
      drawGate: knGate,
      drawFog: knFog,
      drawPaperLantern: knPaperLantern,
      drawEmber: knEmber,
      drawWick: knWick,
    };
    window.__knScene = { orig: ORIG, impl, gableRoof };
    for (const k of names) {
      if (typeof window[k] !== 'function') continue;
      ORIG[k] = window[k];
      window[k] = impl[k];
    }
    // 动态光照是对象方法，单独接管
    if (typeof Light !== 'undefined' && typeof Light.render === 'function') {
      ORIG.lightRender = Light.render;
      Light.render = knLightRender;
    }
  }

  const BOOT = window.__artBoot;
  if (BOOT && BOOT.mounts) BOOT.mounts.push(mount);
  else mount();
})();
