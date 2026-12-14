'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — classic-pack/scene.js
 * 「经典像素」场景层：用 ansimuz 森林/城镇瓦片 + 物件替换程序化绘制
 *
 * 必须在 classic.js 之后、game.js 之前引入。
 * 所有覆盖都只在 STYLE.name === 'classic' 时生效，
 * 其余主题（皮影 / 剪纸 / 版画 / 暗夜像素 / 暖木童话）保持原样。
 *
 * 像素密度：全包统一 2×（1 美术像素 = 2 屏幕像素）。
 * ============================================================ */

(function () {
  const CP = window.ClassicPack;
  if (!CP) {
    console.warn('[classic-pack/scene] 未找到 ClassicPack，请确认 classic.js 先加载');
    return;
  }
  const { IMG, K, tile, tileFoot, spr, nine } = CP;

  const on = () => typeof STYLE !== 'undefined' && STYLE.name === 'classic';

  /* ---------- 瓦片 ID（全部经逐格颜色统计 + 放大目视确认） ----------
   * 森林瓦片图 forest-tiles.png：544x512 = 34 列 x 32 行，16px，无间距
   *   草地（橄榄金）  base 63/66/165/168 · tuft 90/328/370/371/372
   *                  tall 156/162 · flower 262
   *   土路（暖褐）    625/634/637/833/844/1042/1045
   *   崖岩（暗绯红）  479/480/482/484/486/490/491
   *   栅栏            507（带立柱的横栏）
   *   木板            678（横向木板，用作桥）
   * 城镇瓦片图 town-tiles.png：352x288 = 22 列 x 18 行，16px，无间距
   *   墙体            98
   *   石墙            220
   *   松树            cols 4-8 x rows 2-7（80x96）
   */
  const FT = 34, TT = 22;
  const GRASS_BASE = [63, 66, 165, 168];
  const GRASS_TUFT = [90, 328, 370, 371, 372];
  const GRASS_TALL = [156, 162];
  const GRASS_FLOWER = [262];
  const DIRT = [625, 634, 637, 833, 844, 1042, 1045];
  const CLIFF = [479, 480, 482, 484, 486, 490, 491];
  const FENCE_ID = 507;
  const PLANK_ID = 678;
  const WALL_ID = 98;
  const STONE_ID = 220;
  const WATER_ID = 275;

  function pick(arr, x, y) {
    const h = Math.abs(Math.round(x * 7 + y * 13)) % arr.length;
    return arr[h];
  }

  /* ---------- 覆盖：地面 ---------- */
  function clBuildGround(tiles, w, h, seed) {
    if (!on() || !IMG.ft) return ORIG.buildGroundCanvas(tiles, w, h, seed);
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
          // 崖壁：绯红岩面 + 顶部一条草色地面 + 底部暗面
          tile(g, IMG.ft, pick(CLIFF, x, y), px, py, K, FT);
          if (at(x, y - 1) !== '#') {
            g.fillStyle = '#9b8f28';
            g.fillRect(px, py, TS, 6);
            g.fillStyle = '#b3a63c';
            g.fillRect(px, py, TS, 2);
            g.fillStyle = '#3f2419';
            g.fillRect(px, py + 6, TS, 2);
          }
          g.fillStyle = 'rgba(20,8,16,.34)';
          g.fillRect(px, py + TS - 5, TS, 5);
          g.fillStyle = 'rgba(20,8,16,.22)';
          g.fillRect(px, py, TS, TS);
        } else if (ch === '~') {
          tile(g, IMG.tt, WATER_ID, px, py, K, TT);
        } else if (ch === 'B') {
          // 木桥：横向木板
          tile(g, IMG.ft, PLANK_ID, px, py, K, FT);
          if (at(x, y - 1) !== 'B') {
            g.fillStyle = '#3f2419';
            g.fillRect(px, py, TS, 4);
            g.fillStyle = '#c98f55';
            g.fillRect(px, py + 4, TS, 2);
          }
          if (at(x, y + 1) !== 'B') {
            g.fillStyle = '#1b1622';
            g.fillRect(px, py + TS - 4, TS, 4);
          }
        } else if (isPathCh(ch)) {
          tile(g, IMG.ft, pick(DIRT, x, y), px, py, K, FT);
          // 路边：与草地/水/崖交界处压一条深色边，让路形清楚
          g.fillStyle = 'rgba(63,36,25,.55)';
          if (!pathish(at(x, y - 1))) g.fillRect(px, py, TS, 3);
          if (!pathish(at(x, y + 1))) g.fillRect(px, py + TS - 3, TS, 3);
          if (!pathish(at(x - 1, y))) g.fillRect(px, py, 3, TS);
          if (!pathish(at(x + 1, y))) g.fillRect(px + TS - 3, py, 3, TS);
        } else {
          // 草地：base / tuft / tall / flower 四档随机（细节瓦片压低概率，避免满地划痕）
          const r = rnd();
          let id;
          if (r < 0.7) id = pick(GRASS_BASE, x, y);
          else if (r < 0.86) id = pick(GRASS_TUFT, x, y);
          else if (r < 0.94) id = pick(GRASS_TALL, x, y);
          else id = GRASS_FLOWER[0];
          tile(g, IMG.ft, id, px, py, K, FT);
          if (ch === 'f') clFlowers(g, px, py, rnd);
        }
      }
    }
    return cv;
  }

  /* 程序化像素小花（用素材包的洋红 / 珊瑚 / 奶白配色） */
  function clFlowers(g, px, py, rnd) {
    const cols = ['#8b364f', '#e05a47', '#f1e2b6', '#ffe270', '#8f55c4'];
    for (let i = 0; i < 4; i++) {
      const fx = px + 4 + Math.floor((rnd() * 22) / 2) * 2;
      const fy = py + 6 + Math.floor((rnd() * 20) / 2) * 2;
      g.fillStyle = '#5c6a1e';
      g.fillRect(fx, fy + 2, 2, 4);
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      g.fillRect(fx - 2, fy, 6, 4);
      g.fillStyle = '#ffe270';
      g.fillRect(fx, fy + 1, 2, 2);
    }
  }

  /* ---------- 覆盖：水面（像素化波纹） ---------- */
  function clDrawWater(ctx, tiles, w, h, camX, camY, t) {
    if (!on()) return ORIG.drawWater(ctx, tiles, w, h, camX, camY, t);
    const x0 = Math.max(0, Math.floor(camX / TS)), x1 = Math.min(w - 1, Math.floor((camX + W) / TS));
    const y0 = Math.max(0, Math.floor(camY / TS)), y1 = Math.min(h - 1, Math.floor((camY + H) / TS));
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : tiles[y][x]);
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (tiles[y][x] !== '~') continue;
        const px = x * TS, py = y * TS;
        if (at(x, y - 1) !== '~') {
          ctx.fillStyle = 'rgba(20,26,44,.42)';
          ctx.fillRect(px, py, TS, 4);
        }
        if (at(x, y + 1) !== '~') {
          ctx.fillStyle = 'rgba(190,236,240,.24)';
          ctx.fillRect(px, py + TS - 4, TS, 4);
        }
        // 像素化波纹：4px 一格的水平亮带，随时间横向漂移
        const ph = (t * 0.32 + x * 0.37 + y * 0.61) % 1;
        const yy = py + 8 + Math.floor(ph * 16);
        const len = 6 + Math.floor(Math.sin(ph * Math.PI) * 8);
        ctx.fillStyle = 'rgba(200,240,244,.36)';
        ctx.fillRect(px + 16 - len, yy, len * 2, 2);
        const ph2 = (t * 0.32 + x * 0.53 + y * 0.29 + 0.5) % 1;
        const yy2 = py + 6 + Math.floor(ph2 * 16);
        const len2 = 4 + Math.floor(Math.sin(ph2 * Math.PI) * 6);
        ctx.fillStyle = 'rgba(200,240,244,.24)';
        ctx.fillRect(px + 16 - len2 + 4, yy2, len2 * 2, 2);
      }
    }
  }

  /* ---------- 覆盖：树 / 石 / 栅栏 / 路牌 ---------- */
  function clShadow(ctx, x, y, rx, ry) {
    ctx.fillStyle = 'rgba(18,10,22,.28)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y), rx, ry, 0, 0, TAU);
    ctx.fill();
  }

  /* 碰撞格底部的草丛。
   * 树和岩石的锚点在脚底，美术只往上长，而碰撞格是整格（32×32）——
   * 结果碰撞格的下半部分看起来是空草地，玩家会以为能走，走过去却被卡住。
   * 这里补一丛暗色草把「这里过不去」直接画出来。 */
  function clTuft(ctx, x, y) {
    const X = Math.round(x), Y = Math.round(y);
    ctx.fillStyle = '#6f6a1e';
    ctx.fillRect(X - 14, Y + 6, 28, 10);
    ctx.fillRect(X - 12, Y + 3, 6, 4);
    ctx.fillRect(X - 2, Y + 1, 6, 6);
    ctx.fillRect(X + 7, Y + 4, 6, 3);
    ctx.fillStyle = '#8d8424';
    ctx.fillRect(X - 11, Y + 8, 8, 6);
    ctx.fillRect(X + 1, Y + 9, 9, 5);
    ctx.fillStyle = '#b3a63c';
    ctx.fillRect(X - 12, Y + 3, 3, 2);
    ctx.fillRect(X - 1, Y + 1, 3, 3);
    ctx.fillRect(X + 8, Y + 4, 3, 2);
    ctx.fillStyle = '#3f2419';
    ctx.fillRect(X - 14, Y + 15, 28, 2);
  }

  /* 松树：城镇瓦片图里的 5x6 瓦片块（80x96）。
   * 用 1× 而不是 2×：2× 会变成 160x192，比房子还高、遮住大半个画面。
   * 代价是松树与 2× 瓦片之间有轻微 mixel（松树颜色偏暗，纹理细，实际不明显）。 */
  function clPine(ctx, x, y, s) {
    if (!on() || !IMG.tt) return ORIG.drawPine(ctx, x, y, s);
    clShadow(ctx, x, y + 2, 20, 6);
    const bw = 80, bh = 96;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(IMG.tt, 4 * 16, 2 * 16, 80, 96, Math.round(x - bw / 2), Math.round(y - bh + 5), bw, bh);
    clTuft(ctx, x, y);
  }

  /* 圆冠树：ansimuz tree-orange / tree-pink（67x80）。
   * 用 1× 而不是 2×：2× 是 134x160，树冠会盖住上方 5 格，
   * 玩家在树后走完全看不见自己，而且碰撞格（树根）被自己的树冠挡住，
   * 看起来是空地却走不过去。1× 的 67x80 与松树（80x96）尺度一致。 */
  function clRoundTree(ctx, x, y, s) {
    if (!on()) return ORIG.drawRoundTree(ctx, x, y, s);
    const key = pick(['treeO', 'treeP'], x, y);
    const im = IMG[key];
    if (!im) return ORIG.drawRoundTree(ctx, x, y, s);
    clShadow(ctx, x, y + 2, 16, 5);
    const w = im.width, h = im.height;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, 0, 0, im.width, im.height, Math.round(x - w / 2), Math.round(y - h + 6), w, h);
    clTuft(ctx, x, y);
  }

  /* 石头：ansimuz rock（31x29），2× = 62x58 */
  function clRock(ctx, x, y, s) {
    if (!on() || !IMG.rock) return ORIG.drawRock(ctx, x, y, s);
    const im = IMG.rock;
    clShadow(ctx, x, y + 1, 22, 6);
    const w = im.width * K, h = im.height * K;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, 0, 0, im.width, im.height, Math.round(x - w / 2), Math.round(y - h + 4), w, h);
    clTuft(ctx, x, y);
  }

  function clFence(ctx, x, y) {
    if (!on() || !IMG.ft) return ORIG.drawFence(ctx, x, y);
    tileFoot(ctx, IMG.ft, FENCE_ID, x, y + 4, K, false, FT);
  }
  function clSign(ctx, x, y) {
    if (!on() || !IMG.sign) return ORIG.drawSign(ctx, x, y);
    const im = IMG.sign;
    const w = im.width * K, h = im.height * K;
    clShadow(ctx, x, y + 1, 14, 4);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, 0, 0, im.width, im.height, Math.round(x - w / 2), Math.round(y - h + 3), w, h);
  }

  /* ---------- 覆盖：水井（程序化，Hearthmark 描边风格） ---------- */
  function clWell(ctx, x, y, w, h) {
    if (!on()) return ORIG.drawWell(ctx, x, y, w, h);
    const bw = w * TS, bh = h * TS;
    const X = Math.round(x), Y = Math.round(y);
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(X + px, Y + py, pw, ph);
    };
    clShadow(ctx, X + bw / 2, Y + bh - 4, bw / 2 - 2, 6);
    // 立柱
    P(10, 10, 8, 36, '#1b1622');
    P(12, 12, 4, 32, '#9a6236');
    P(bw - 18, 10, 8, 36, '#1b1622');
    P(bw - 16, 12, 4, 32, '#9a6236');
    // 横梁
    P(8, 20, bw - 16, 8, '#1b1622');
    P(10, 22, bw - 20, 4, '#c98f55');
    // 屋顶（阶梯三角，赤陶瓦）
    for (let i = 0; i < 6; i++) {
      const inset = i * 5;
      P(2 + inset, 12 - i * 4, bw - 4 - inset * 2, 4, i % 2 ? '#b47b59' : '#9a6236');
    }
    P(0, 12, bw, 2, '#1b1622');
    // 井台
    P(6, 40, bw - 12, 24, '#1b1622');
    P(8, 42, bw - 16, 20, '#8e8698');
    P(8, 42, bw - 16, 4, '#c4bfcb');
    P(14, 48, bw - 28, 10, '#435064');
    P(16, 50, bw - 32, 3, '#9aaec0');
  }

  /* 阶梯状赤陶瓦屋顶（scene.js 的房屋与 screens.js 的标题小屋共用） */
  function gableRoof(ctx, X, Y, rw, rh) {
    for (let i = 0; i < rh; i += 4) {
      const inset = Math.round(((rh - i) / rh) * 12);
      ctx.fillStyle = (i / 4) % 2 ? '#b47b59' : '#9a6236';
      ctx.fillRect(X + inset, Y + i, rw - inset * 2, 4);
    }
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(X + 12, Y, rw - 24, 2);
    ctx.fillStyle = '#c98f55';
    ctx.fillRect(X + 12, Y + 2, rw - 24, 2);
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(X, Y + rh - 4, rw, 4);
    ctx.fillStyle = 'rgba(63,36,25,.38)';
    ctx.fillRect(X + 4, Y + rh - 8, rw - 8, 4);
  }

  /* ---------- 覆盖：房屋（城镇瓦片墙 + 程序化阶梯屋顶） ---------- */
  function clHouse(ctx, x, y, w, h, lit, t) {
    if (!on() || !IMG.tt) return ORIG.drawHouse(ctx, x, y, w, h, lit, t);
    const X = Math.round(x), Y = Math.round(y);
    const bw = w * TS, bh = h * TS;
    const roofRows = Math.max(1, h - 1);
    const rw = bw, rh = roofRows * TS;
    ctx.fillStyle = 'rgba(18,10,22,.26)';
    ctx.beginPath();
    ctx.ellipse(X + bw / 2, Y + bh - 2, bw / 2, 5, 0, 0, TAU);
    ctx.fill();
    gableRoof(ctx, X, Y, rw, rh);
    // 墙
    const wy = Y + rh;
    for (let c = 0; c < w; c++) tile(ctx, IMG.tt, WALL_ID, X + c * TS, wy, K, TT);
    // 门
    const dc = Math.floor(w / 2);
    const dx = X + dc * TS;
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(dx + 6, wy + 6, 20, 26);
    ctx.fillStyle = '#6b3d27';
    ctx.fillRect(dx + 8, wy + 8, 16, 24);
    ctx.fillStyle = '#9a6236';
    ctx.fillRect(dx + 8, wy + 8, 16, 3);
    ctx.fillStyle = '#ffe270';
    ctx.fillRect(dx + 19, wy + 20, 3, 3);
    // 亮灯窗
    if (lit) {
      for (let c = 0; c < w; c++) {
        if (c === dc) continue;
        const wx = X + c * TS;
        ctx.fillStyle = '#1b1622';
        ctx.fillRect(wx + 5, wy + 7, 22, 18);
        ctx.fillStyle = '#dba12c';
        ctx.fillRect(wx + 7, wy + 9, 18, 14);
        ctx.fillStyle = '#ffe270';
        ctx.fillRect(wx + 9, wy + 11, 14, 10);
        ctx.fillStyle = '#1b1622';
        ctx.fillRect(wx + 15, wy + 9, 2, 14);
        ctx.fillRect(wx + 7, wy + 15, 18, 2);
      }
    }
  }

  /* ---------- 覆盖：灯柱 / 长明灯 / 灯塔灯柱 ---------- */
  function clLantern(ctx, L, t) {
    if (!on()) return ORIG.drawLantern(ctx, L, t);
    const x = Math.round(L.x), y = Math.round(L.y), lit = L.lit;
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(x + px, y + py, pw, ph);
    };
    clShadow(ctx, x, y - 1, 14, 4);

    let hy, gx = x;
    if (L.kind === 'post') {
      // 村口灯柱：木杆 + 横臂 + 吊灯
      P(-4, -48, 8, 48, '#1b1622');
      P(-2, -46, 4, 46, '#9a6236');
      P(-4, -46, 26, 8, '#1b1622');
      P(-2, -44, 22, 4, '#c98f55');
      P(17, -38, 2, 4, '#1b1622');
      P(9, -34, 16, 2, '#1b1622');
      P(10, -32, 14, 16, '#1b1622');
      P(12, -30, 10, 12, lit ? '#dba12c' : '#5e5568');
      if (lit) {
        P(14, -28, 6, 8, '#ffe270');
        P(15, -27, 4, 6, '#ffffff');
      }
      P(9, -16, 16, 2, '#1b1622');
      hy = -25;
      gx = x + 17;
    } else {
      const pillar = L.kind === 'pillar';
      const top = pillar ? 56 : 44;
      // 石座
      P(-16, -8, 32, 8, '#1b1622');
      P(-14, -6, 28, 6, '#8e8698');
      P(-14, -6, 28, 2, '#c4bfcb');
      P(-10, -14, 20, 6, '#1b1622');
      P(-8, -12, 16, 4, '#8e8698');
      // 柱身
      P(-6, -top + 16, 12, top - 30, '#1b1622');
      P(-4, -top + 16, 8, top - 30, '#687a90');
      // 灯箱
      P(-14, -top, 28, 20, '#1b1622');
      P(-12, -top + 2, 24, 16, lit ? '#dba12c' : '#3b3142');
      if (lit) {
        P(-8, -top + 5, 16, 10, '#ffe270');
        P(-4, -top + 7, 8, 6, '#ffffff');
      }
      P(-1, -top + 2, 2, 16, '#1b1622');
      P(-12, -top + 9, 24, 2, '#1b1622');
      // 顶盖
      P(-16, -top - 4, 32, 4, '#1b1622');
      P(-10, -top - 8, 20, 4, '#b47b59');
      P(-4, -top - 12, 8, 4, '#c98f55');
      hy = -top + 10;
    }

    if (lit) {
      const fl = 1 + Math.sin(t * 11 + x) * 0.12;
      const r = 30 * fl;
      const g = ctx.createRadialGradient(gx, y + hy, 1, gx, y + hy, r);
      g.addColorStop(0, 'rgba(255,240,180,.92)');
      g.addColorStop(1, 'rgba(255,180,70,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, y + hy, r, 0, TAU);
      ctx.fill();
    }
  }

  /* ---------- 覆盖：灯塔（石砌塔身 + 赤陶环带 + 灯室） ---------- */
  function clLighthouse(ctx, x, y, lit, t) {
    if (!on() || !IMG.tt) return ORIG.drawLighthouse(ctx, x, y, lit, t);
    const bw = 4 * TS, bh = 7 * TS, cx = Math.round(x + bw / 2), base = y + bh, top = y;
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(cx + px), Math.round(py), pw, ph);
    };
    ctx.fillStyle = 'rgba(18,10,22,.30)';
    ctx.beginPath();
    ctx.ellipse(cx, base - 3, 50, 8, 0, 0, TAU);
    ctx.fill();
    // 塔身：城镇石墙瓦片铺满，再叠环带
    const bodyTop = top + 72, bodyW = 76;
    for (let yy = bodyTop; yy < base; yy += TS) {
      for (let xx = -bodyW / 2; xx < bodyW / 2; xx += TS) tile(ctx, IMG.tt, STONE_ID, cx + xx, yy, K, TT);
    }
    ctx.fillStyle = 'rgba(38,47,61,.34)';
    ctx.fillRect(cx - bodyW / 2, bodyTop, bodyW, base - bodyTop);
    // 描边
    P(-bodyW / 2 - 2, bodyTop, 2, base - bodyTop, '#1b1622');
    P(bodyW / 2, bodyTop, 2, base - bodyTop, '#1b1622');
    // 赤陶环带
    P(-bodyW / 2, base - 78, bodyW, 26, '#9a6236');
    P(-bodyW / 2, base - 78, bodyW, 4, '#c98f55');
    P(-bodyW / 2, base - 150, bodyW, 22, '#9a6236');
    P(-bodyW / 2, base - 150, bodyW, 4, '#c98f55');
    // 门
    P(-13, base - 36, 26, 36, '#1b1622');
    P(-11, base - 34, 22, 34, '#6b3d27');
    P(-11, base - 34, 22, 3, '#9a6236');
    P(5, base - 18, 4, 4, '#ffe270');
    // 灯室
    P(-38, top + 36, 76, 36, '#1b1622');
    P(-34, top + 40, 68, 28, lit ? '#dba12c' : '#3b3142');
    if (lit) P(-12, top + 44, 24, 20, '#ffe270');
    P(-2, top + 40, 4, 28, '#1b1622');
    P(-20, top + 40, 4, 28, '#1b1622');
    P(16, top + 40, 4, 28, '#1b1622');
    // 塔顶（阶梯三角）
    for (let i = 0; i < 7; i++) {
      const half = 44 - i * 6;
      P(-half, top + 32 - i * 5, half * 2, 5, i % 2 ? '#b47b59' : '#9a6236');
    }
    P(-4, top - 6, 8, 8, '#1b1622');
    P(-2, top - 4, 4, 6, lit ? '#ffe270' : '#5e5568');
    if (lit) {
      const g = ctx.createRadialGradient(cx, top + 54, 4, cx, top + 54, 120);
      g.addColorStop(0, 'rgba(255,240,180,.55)');
      g.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - 120, top - 66, 240, 240);
    }
  }

  /* ---------- 覆盖：蚀影门（方块化的紫雾） ---------- */
  function clGate(ctx, gate, t) {
    if (!on()) return ORIG.drawGate(ctx, gate, t);
    if (gate.alpha <= 0.01) return;
    for (const tl of gate.tiles) {
      const px = tl[0] * TS + 16, py = tl[1] * TS + 16;
      for (let i = 0; i < 5; i++) {
        const a = t * (0.6 + i * 0.13) + i * 1.7 + tl[0];
        const ox = Math.round(Math.sin(a) * 10), oy = Math.round(Math.cos(a * 0.8) * 8);
        const r = Math.round((17 + 6 * Math.sin(a * 1.3)) / 4) * 4;
        ctx.fillStyle = 'rgba(78,42,110,' + (0.3 * gate.alpha).toFixed(3) + ')';
        ctx.fillRect(px + ox - r, py + oy - r, r * 2, r * 2);
        ctx.fillStyle = 'rgba(48,22,72,' + (0.3 * gate.alpha).toFixed(3) + ')';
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
  function clFog(ctx, camX, camY, t, density) {
    if (!on() || typeof _fogBlobs === 'undefined') return ORIG.drawFog(ctx, camX, camY, t, density);
    for (let i = 0; i < _fogBlobs.length; i++) {
      const b = _fogBlobs[i];
      const wx = (b.x + t * b.sp) % 1600, wy = b.y + Math.sin(t * 0.3 + b.ph) * 20;
      const X = (((wx - camX) % 1600) + 1600) % 1600 - 320;
      const Y = (((wy - camY) % 1200) + 1200) % 1200 - 330;
      const r = Math.round(b.r / 3 / 8) * 8;
      for (let k = 3; k >= 1; k--) {
        const rr = Math.round((r * k) / 3 / 8) * 8;
        ctx.fillStyle = 'rgba(196,206,220,' + (0.035 * density).toFixed(3) + ')';
        ctx.fillRect(Math.round(X - rr), Math.round(Y - rr), rr * 2, rr * 2);
      }
    }
  }

  /* ---------- 覆盖：纸灯笼 ---------- */
  function clPaperLantern(ctx, x, y, s, lit, t) {
    if (!on()) return ORIG.drawPaperLantern(ctx, x, y, s, lit, t);
    s = s || 1;
    const k = 2 * s;
    const X = Math.round(x), Y = Math.round(y);
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(X + px * k), Math.round(Y + py * k), Math.round(pw * k), Math.round(ph * k));
    };
    P(-7, -10, 14, 2, '#1b1622');
    P(-6, -8, 12, 13, '#1b1622');
    P(-5, -7, 10, 11, lit ? '#dba12c' : '#5e5568');
    if (lit) {
      P(-3, -5, 6, 7, '#ffe270');
      P(-1, -3, 2, 3, '#ffffff');
    }
    P(-1, -7, 2, 11, '#1b1622');
    P(-5, -2, 10, 2, '#1b1622');
    P(-7, 5, 14, 2, '#1b1622');
    P(-1, -13, 2, 3, '#1b1622');
  }

  /* ---------- 覆盖：拾取物（余烬 / 灯芯） ---------- */
  function clEmber(ctx, x, y, t, s) {
    if (!on()) return ORIG.drawEmber(ctx, x, y, t, s);
    const k = 2 * (s || 1);
    const X = Math.round(x), Y = Math.round(y);
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(X + px * k), Math.round(Y + py * k), Math.round(pw * k), Math.round(ph * k));
    };
    P(-3, -3, 6, 6, 'rgba(255,170,70,.42)');
    P(-2, -2, 4, 4, '#1b1622');
    P(-1.5, -1.5, 3, 3, '#dba12c');
    P(-0.5, -0.5, 1, 1, '#ffe270');
  }

  function clWick(ctx, x, y, t) {
    if (!on()) return ORIG.drawWick(ctx, x, y, t);
    const bob = Math.round(Math.sin(t * 2.4) * 3);
    const X = Math.round(x), Y = Math.round(y - 14 + bob);
    ctx.fillStyle = 'rgba(255,226,112,.28)';
    ctx.fillRect(X - 14, Y - 14, 28, 28);
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(X - 3, Y - 13, 6, 26);
    ctx.fillRect(X - 7, Y - 11, 14, 5);
    ctx.fillStyle = '#dba12c';
    ctx.fillRect(X - 5, Y - 6, 10, 12);
    ctx.fillStyle = '#ffe270';
    ctx.fillRect(X - 3, Y - 4, 6, 8);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(X - 1, Y - 2, 2, 4);
  }

  /* ---------- 覆盖：动态光照（暖色夜） ----------
   * 原实现用冷蓝黑（rgba(5,7,20)）压暗未点亮区域。经典像素改成暖紫褐、
   * 且压暗强度更低，让明亮的像素素材在暗处也能透出来。 */
  function clLightRender(ctx, camX, camY, ambient) {
    if (!on() || typeof Light === 'undefined' || !Light.g) return ORIG.lightRender.call(Light, ctx, camX, camY, ambient);
    const g = Light.g, k = 0.5, lw = W * k, lh = H * k;
    const a = ambient * 0.5;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, lw, lh);
    g.fillStyle = 'rgba(46,24,40,' + a.toFixed(3) + ')';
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
      buildGroundCanvas: clBuildGround,
      drawWater: clDrawWater,
      drawPine: clPine,
      drawRoundTree: clRoundTree,
      drawRock: clRock,
      drawFence: clFence,
      drawSign: clSign,
      drawWell: clWell,
      drawHouse: clHouse,
      drawLantern: clLantern,
      drawLighthouse: clLighthouse,
      drawGate: clGate,
      drawFog: clFog,
      drawPaperLantern: clPaperLantern,
      drawEmber: clEmber,
      drawWick: clWick,
    };
    window.__clScene = { orig: ORIG, impl, gableRoof };
    for (const k of names) {
      if (typeof window[k] !== 'function') continue;
      ORIG[k] = window[k];
      window[k] = impl[k];
    }
    // 动态光照是对象方法，单独接管
    if (typeof Light !== 'undefined' && typeof Light.render === 'function') {
      ORIG.lightRender = Light.render;
      Light.render = clLightRender;
    }
  }

  const BOOT = window.__artBoot;
  if (BOOT && BOOT.mounts) BOOT.mounts.push(mount);
  else mount();
})();
