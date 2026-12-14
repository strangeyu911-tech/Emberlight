'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — pixel-pack/scene.js
 * 「暗夜像素」场景层：用 Pixemith 瓦片与道具替换程序化绘制
 *
 * 必须在 pixel.js 之后、game.js 之前引入。
 * 所有覆盖都只在 STYLE.name === 'pixel' 时生效，
 * 其余三套主题（皮影 / 剪纸 / 版画）保持原样。
 * ============================================================ */

(function () {
  const BASE = (function () {
    const s = document.currentScript;
    if (s && s.src) return s.src.replace(/[^/]*$/, '');
    return 'pixel-pack/';
  })();

  /* 打包成单文件时，素材以 data URI 放在 window.__ASSET_MAP 里，键就是 BASE + 相对路径。
   * 开发时没有这张表，原样返回，行为完全不变。 */
  function resolve(p) {
    const m = window.__ASSET_MAP;
    return m && m[p] ? m[p] : p;
  }

  const SIMG = Object.create(null);
  const FILES = {
    town: 'tiles/town.png',
    world: 'tiles/world.png',
    oak_tree: 'props/oak_tree.png',
    pine_tree: 'props/pine_tree.png',
    oak_tree_sway: 'props/oak_tree_sway.png',
    pine_tree_sway: 'props/pine_tree_sway.png',
    bush: 'props/bush.png',
    bush_berries: 'props/bush_berries.png',
    bush_flowers: 'props/bush_flowers.png',
    rock: 'props/rock.png',
    rock_big: 'props/rock_big.png',
    stump: 'props/stump.png',
    log: 'props/log.png',
    well: 'props/well.png',
    signpost: 'props/signpost.png',
    notice_board: 'props/notice_board.png',
    barrel: 'props/barrel.png',
    crate: 'props/crate.png',
    bench: 'props/bench.png',
    gravestone: 'props/gravestone.png',
    lamp_post: 'props/lamp_post.png',
    campfire: 'props/campfire.png',
    candle_stand: 'props/candle_stand.png',
    fountain: 'props/fountain.png',
    chimney_smoke: 'props/chimney_smoke.png',
    fireplace: 'props/fireplace.png',
    windmill: 'props/windmill.png',
    scarecrow: 'props/scarecrow.png',
    cat_sleeping: 'props/cat_sleeping.png',
    flag_pole: 'props/flag_pole.png',
  };

  function loadAll() {
    return Promise.all(
      Object.keys(FILES).map(
        (k) =>
          new Promise((res) => {
            const im = new Image();
            im.onload = () => {
              SIMG[k] = im;
              res();
            };
            im.onerror = () => {
              console.warn('[pixel-pack/scene] 素材缺失：' + FILES[k]);
              res();
            };
            im.src = resolve(BASE + 'assets/' + FILES[k]);
          })
      )
    );
  }

  const on = () => typeof STYLE !== 'undefined' && STYLE.name === 'pixel';
  const K = 2; // 16px 素材 → 32px 屏幕格

  /* 以底边中心为锚点绘制（道具通用） */
  function prop(ctx, key, x, y, scale) {
    const im = SIMG[key];
    if (!im) return false;
    const k = scale || K;
    const dw = im.width * k, dh = im.height * k;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, 0, 0, im.width, im.height, Math.round(x - dw / 2), Math.round(y - dh), Math.round(dw), Math.round(dh));
    return true;
  }

  /* 瓦片：town_tileset 16 列 */
  function tile(ctx, id, dx, dy) {
    const im = SIMG.town;
    if (!im) return;
    const col = id % 16, row = (id / 16) | 0;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, col * 16, row * 16, 16, 16, Math.round(dx), Math.round(dy), TS, TS);
  }

  /* ---------- 覆盖：地面 ----------
   * 瓦片 id（来自 town_tileset_index.txt）：
   *   0 grass_a  1 grass_b  2 grass_c  3 grass_flowers_a  4 grass_flowers_b  5 grass_tall
   *   6 path_tl  7 path_t  8 path_tr  9 path_l 10 path_c 11 path_r 12 path_bl 13 path_b 14 path_br
   *   19 cobble_tl ... 23 cobble_c ...
   *   58..61 / 62..65 water_*  （4 帧动画）
   * 崖壁 # 没有现成瓦片，用深色石砖近似。
   */
  const GROUND = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5 };
  const PATH_C = 10, COBBLE_C = 23;

  function pxBuildGround(tiles, w, h, seed) {
    if (!on() || !SIMG.town) return ORIG.buildGround(tiles, w, h, seed);
    const cv = document.createElement('canvas');
    cv.width = w * TS;
    cv.height = h * TS;
    const g = cv.getContext('2d');
    const rnd = mulberry(seed);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : tiles[y][x]);
    g.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = tiles[y][x], px = x * TS, py = y * TS;
        if (ch === '#') {
          // 崖壁：深色石面 + 顶部亮边 + 底部暗面
          g.fillStyle = '#141a30';
          g.fillRect(px, py, TS, TS);
          g.fillStyle = '#1e2744';
          g.fillRect(px, py, TS, 10);
          g.fillStyle = '#0b0f1e';
          g.fillRect(px, py + TS - 6, TS, 6);
          g.fillStyle = 'rgba(120,140,190,.10)';
          g.fillRect(px + ((x * 7 + y * 13) % 20), py + 12 + ((x * 5 + y * 3) % 12), 8, 3);
        } else if (ch === '~') {
          g.fillStyle = '#123049';
          g.fillRect(px, py, TS, TS);
        } else if (isPathCh(ch)) {
          // 小路：cobble 中心瓦片，边缘按邻居压暗
          tile(g, COBBLE_C, px, py);
          g.fillStyle = 'rgba(10,12,26,.34)';
          g.fillRect(px, py, TS, TS);
          if (at(x, y - 1) !== ',' && !isPathCh(at(x, y - 1))) {
            g.fillStyle = 'rgba(10,12,26,.30)';
            g.fillRect(px, py, TS, 5);
          }
        } else if (ch === 'B') {
          // 木桥
          g.fillStyle = '#4a3a44';
          g.fillRect(px, py, TS, TS);
          g.fillStyle = 'rgba(240,220,180,.10)';
          g.fillRect(px, py, TS, 3);
          g.fillStyle = 'rgba(20,14,24,.45)';
          for (let i = 1; i < 4; i++) g.fillRect(px + i * 8 - 1, py, 2, TS);
        } else {
          // 草地：随机挑 5 种草瓦片之一，花草点缀
          const r = rnd();
          const id = r < 0.5 ? 0 : r < 0.72 ? 1 : r < 0.86 ? 2 : r < 0.94 ? 3 : 4;
          tile(g, GROUND[id], px, py);
          // 统一压暗到夜色（素材本身是白天配色）
          g.fillStyle = 'rgba(12,18,40,.46)';
          g.fillRect(px, py, TS, TS);
        }
      }
    }
    return cv;
  }

  /* ---------- 覆盖：水面（保留原波动，加素材感的高光） ---------- */
  function pxDrawWater(ctx, tiles, w, h, camX, camY, t) {
    if (!on()) return ORIG.drawWater(ctx, tiles, w, h, camX, camY, t);
    const x0 = Math.max(0, Math.floor(camX / TS)), x1 = Math.min(w - 1, Math.floor((camX + W) / TS));
    const y0 = Math.max(0, Math.floor(camY / TS)), y1 = Math.min(h - 1, Math.floor((camY + H) / TS));
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : tiles[y][x]);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (tiles[y][x] !== '~') continue;
        const px = x * TS, py = y * TS;
        // 岸线阴影
        if (at(x, y - 1) !== '~') {
          ctx.fillStyle = 'rgba(3,6,16,.5)';
          ctx.fillRect(px, py, TS, 5);
        }
        // 像素化波纹：2px 一格的水平亮带，随时间横向漂移
        const ph = (t * 0.35 + x * 0.37 + y * 0.61) % 1;
        const yy = py + 10 + Math.floor(ph * 16);
        const len = 6 + Math.floor(Math.sin(ph * Math.PI) * 10);
        ctx.fillStyle = 'rgba(140,200,225,.30)';
        ctx.fillRect(px + 16 - len, yy, len * 2, 2);
        const ph2 = (t * 0.35 + x * 0.53 + y * 0.29 + 0.5) % 1;
        const yy2 = py + 8 + Math.floor(ph2 * 16);
        const len2 = 4 + Math.floor(Math.sin(ph2 * Math.PI) * 8);
        ctx.fillStyle = 'rgba(140,200,225,.20)';
        ctx.fillRect(px + 16 - len2 + 4, yy2, len2 * 2, 2);
      }
    }
  }

  /* ---------- 覆盖：树 / 石 / 牌 / 井 / 房 ---------- */
  function pxPine(ctx, x, y, s) {
    if (!on() || !prop(ctx, 'pine_tree_sway', x, y + 4, K * (s || 1))) return ORIG.drawPine(ctx, x, y, s);
  }
  function pxRoundTree(ctx, x, y, s) {
    if (!on() || !prop(ctx, 'oak_tree_sway', x, y + 4, K * (s || 1))) return ORIG.drawRoundTree(ctx, x, y, s);
  }
  function pxRock(ctx, x, y, s) {
    if (!on() || !prop(ctx, 'rock', x, y + 2, K * (s || 1))) return ORIG.drawRock(ctx, x, y, s);
  }
  function pxSign(ctx, x, y) {
    if (!on() || !prop(ctx, 'signpost', x, y + 2, K)) return ORIG.drawSign(ctx, x, y);
  }
  function pxWell(ctx, x, y, w, h) {
    if (!on() || !prop(ctx, 'well', x + (w * TS) / 2, y + h * TS, K)) return ORIG.drawWell(ctx, x, y, w, h);
  }

  /* 房屋：用瓦片拼一面墙 + 屋顶（保留原函数的窗户亮灯逻辑） */
  function pxHouse(ctx, x, y, w, h, lit, t) {
    if (!on() || !SIMG.town) return ORIG.drawHouse(ctx, x, y, w, h, lit, t);
    const bw = w * TS, bh = h * TS, base = y + bh;
    const roofH = Math.round(bh * 0.5);
    // 屋顶：砖红（town tileset 里 house roof 在 row 11 附近），这里用纯色砖纹更稳
    ctx.save();
    ctx.fillStyle = '#3a2330';
    ctx.fillRect(x, y, bw, roofH);
    ctx.fillStyle = '#553042';
    for (let ry = y + 4; ry < y + roofH - 4; ry += 12) {
      for (let rx = x + ((ry / 12) % 2 ? 8 : 0); rx < x + bw - 8; rx += 20) {
        ctx.fillRect(rx, ry, 14, 6);
      }
    }
    // 屋脊高光
    ctx.fillStyle = 'rgba(255,220,180,.14)';
    ctx.fillRect(x, y, bw, 4);
    // 墙
    ctx.fillStyle = '#2b2a3e';
    ctx.fillRect(x + 4, y + roofH, bw - 8, base - (y + roofH));
    ctx.fillStyle = 'rgba(255,235,200,.08)';
    ctx.fillRect(x + 4, y + roofH, bw - 8, 4);
    // 窗
    const wy = y + roofH + 12;
    const nWin = Math.max(1, Math.floor((bw - 24) / 40));
    for (let i = 0; i < nWin; i++) {
      const wx = x + 16 + i * ((bw - 32) / nWin);
      ctx.fillStyle = lit ? '#ffcf7a' : '#161a2c';
      ctx.fillRect(wx, wy, 20, 20);
      if (lit) {
        ctx.fillStyle = 'rgba(255,250,220,.9)';
        ctx.fillRect(wx + 6, wy + 5, 8, 10);
      }
      ctx.fillStyle = '#161a2c';
      ctx.fillRect(wx + 9, wy, 2, 20);
      ctx.fillRect(wx, wy + 9, 20, 2);
    }
    // 门
    const dx = x + bw / 2 - 10, dy = base - 30;
    ctx.fillStyle = '#3a2a24';
    ctx.fillRect(dx, dy, 20, 30);
    ctx.fillStyle = '#e8c36a';
    ctx.fillRect(dx + 14, dy + 16, 3, 3);
    ctx.restore();
    // 烟囱烟
    if (lit && SIMG.chimney_smoke) {
      const k = Math.floor(t * 4) % 4;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(SIMG.chimney_smoke, 0, 0, 16, 16, Math.round(x + bw - 40), Math.round(y - 20), 32, 32);
    }
  }

  /* ---------- 覆盖：灯柱 / 长明灯 / 灯塔 ---------- */
  function pxLantern(ctx, L, t) {
    if (!on()) return ORIG.drawLantern(ctx, L, t);
    const x = L.x, y = L.y, lit = L.lit;
    if (L.kind === 'post') {
      // 村口灯柱：lamp_post 素材（16x32）
      if (!prop(ctx, 'lamp_post', x + 15, y + 2, K)) return ORIG.drawLantern(ctx, L, t);
      if (lit) {
        const fl = 1 + Math.sin(t * 11 + x) * 0.1;
        const g = ctx.createRadialGradient(x + 15, y - 44, 1, x + 15, y - 44, 22 * fl);
        g.addColorStop(0, 'rgba(255,244,200,.95)');
        g.addColorStop(1, 'rgba(255,180,70,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x + 15, y - 44, 22 * fl, 0, TAU);
        ctx.fill();
      }
      return;
    }
    // 石灯 / 灯柱：用 candle_stand 素材（16x32）+ 亮灯辉光
    if (!prop(ctx, 'candle_stand', x, y + 2, K * 1.5)) return ORIG.drawLantern(ctx, L, t);
    if (lit) {
      const top = L.kind === 'stone' ? 40 : 54;
      const fl = 1 + Math.sin(t * 11 + x) * 0.12;
      const g = ctx.createRadialGradient(x, y - top, 1, x, y - top, 26 * fl);
      g.addColorStop(0, 'rgba(255,244,200,.95)');
      g.addColorStop(1, 'rgba(255,180,70,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y - top, 26 * fl, 0, TAU);
      ctx.fill();
    }
  }

  function pxLighthouse(ctx, x, y, lit, t) {
    if (!on()) return ORIG.drawLighthouse(ctx, x, y, lit, t);
    const bw = 4 * TS, bh = 7 * TS, cx = x + bw / 2, base = y + bh, top = y;
    ctx.save();
    // 塔身：石砌像素块
    ctx.fillStyle = '#262a44';
    ctx.beginPath();
    ctx.moveTo(cx - 46, base);
    ctx.lineTo(cx - 30, top + 64);
    ctx.lineTo(cx + 30, top + 64);
    ctx.lineTo(cx + 46, base);
    ctx.closePath();
    ctx.fill();
    // 砖缝
    ctx.fillStyle = 'rgba(8,10,22,.55)';
    for (let yy = top + 72; yy < base - 4; yy += 14) {
      const k = (yy - (top + 64)) / (base - (top + 64));
      const half = 30 + 16 * k;
      ctx.fillRect(cx - half, yy, half * 2, 2);
      for (let xx = cx - half + ((yy / 14) % 2 ? 10 : 0); xx < cx + half - 6; xx += 22) ctx.fillRect(xx, yy - 12, 2, 12);
    }
    // 左侧亮边
    ctx.fillStyle = 'rgba(170,190,235,.12)';
    ctx.beginPath();
    ctx.moveTo(cx - 46, base);
    ctx.lineTo(cx - 30, top + 64);
    ctx.lineTo(cx - 22, top + 64);
    ctx.lineTo(cx - 36, base);
    ctx.closePath();
    ctx.fill();
    // 灯室
    ctx.fillStyle = '#1a1e34';
    ctx.fillRect(cx - 34, top + 34, 68, 30);
    ctx.fillStyle = lit ? '#ffcf7a' : '#141828';
    ctx.fillRect(cx - 26, top + 40, 52, 18);
    if (lit) {
      ctx.fillStyle = 'rgba(255,252,230,.95)';
      ctx.fillRect(cx - 10, top + 43, 20, 12);
    }
    // 窗棂
    ctx.fillStyle = '#1a1e34';
    ctx.fillRect(cx - 9, top + 40, 3, 18);
    ctx.fillRect(cx + 6, top + 40, 3, 18);
    // 塔顶
    ctx.fillStyle = '#2e3556';
    ctx.beginPath();
    ctx.moveTo(cx - 40, top + 34);
    ctx.lineTo(cx, top + 6);
    ctx.lineTo(cx + 40, top + 34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = lit ? '#ffcf7a' : '#3a4268';
    ctx.fillRect(cx - 3, top, 6, 8);
    // 门
    ctx.fillStyle = '#3a2a24';
    ctx.fillRect(cx - 12, base - 34, 24, 34);
    ctx.fillStyle = '#e8c36a';
    ctx.fillRect(cx + 5, base - 18, 3, 3);
    ctx.restore();
  }

  /* ---------- 保存原实现 + 挂载覆盖 ---------- */
  const ORIG = {};
  function mount() {
    ORIG.buildGround = window.buildGroundCanvas;
    ORIG.drawWater = window.drawWater;
    ORIG.drawPine = window.drawPine;
    ORIG.drawRoundTree = window.drawRoundTree;
    ORIG.drawRock = window.drawRock;
    ORIG.drawSign = window.drawSign;
    ORIG.drawWell = window.drawWell;
    ORIG.drawHouse = window.drawHouse;
    ORIG.drawLantern = window.drawLantern;
    ORIG.drawLighthouse = window.drawLighthouse;

    window.buildGroundCanvas = pxBuildGround;
    window.drawWater = pxDrawWater;
    window.drawPine = pxPine;
    window.drawRoundTree = pxRoundTree;
    window.drawRock = pxRock;
    window.drawSign = pxSign;
    window.drawWell = pxWell;
    window.drawHouse = pxHouse;
    window.drawLantern = pxLantern;
    window.drawLighthouse = pxLighthouse;
  }

  const BOOT = window.__artBoot;
  window.PixelScene = { ready: loadAll() };
  if (BOOT && BOOT.wait) {
    BOOT.wait.push(window.PixelScene.ready);
    BOOT.mounts.push(mount);
  } else {
    loadAll().then(mount);
  }
})();
