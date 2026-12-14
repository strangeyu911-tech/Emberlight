'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — classic-pack/screens.js
 * 「经典像素」界面补全：覆盖 classic.js 未涉及的 13 个界面方法
 *
 * classic.js 只覆盖了 panel/hud/quest/dialogue/prompt/bossBar/toast，
 * 其余界面（标题 / 开场 / 结局 / 升级 / 暂停 / 死亡 / 成长图标 /
 * 地图卡 / 操作提示 / 猫气泡 / 箭头 / 过场文字 / 噪点）仍是原程序化绘制，
 * 本文件把它们统一换成 Hearthmark UI 套件 + ansimuz 素材。
 *
 * 必须在 classic.js 之后、game.js 之前引入。
 * ============================================================ */

(function () {
  const CP = window.ClassicPack;
  if (!CP) {
    console.warn('[classic-pack/screens] 未找到 ClassicPack，请确认 classic.js 先加载');
    return;
  }
  const { IMG, UIIMG, K, CFONT, DARK_INK, LIGHT_SHADOW, TOK, tile, nine, ctext, hbar, keyCap, icon, balanceWrap } = CP;

  const on = () => typeof STYLE !== 'undefined' && STYLE.name === 'classic';
  const W_ = 960, H_ = 540;
  const FT = 34, TT = 22;
  const GRASS_BASE = [63, 66, 165, 168];
  const GRASS_TUFT = [90, 328, 370, 371, 372];
  const DIRT = [625, 634, 637];

  /* ---------- 像素化工具 ---------- */
  function pick(arr, x, y) {
    return arr[Math.abs(Math.round(x * 7 + y * 13)) % arr.length];
  }

  /* 阶梯山丘（每级 8px），避免平滑曲线破坏像素感 */
  function clHill(ctx, base, amp, col, seed, step) {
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
  function clStars(ctx, t, n, maxY, seed) {
    const r = mulberry(seed || 9);
    for (let i = 0; i < n; i++) {
      const sx = Math.floor((r() * W_) / 2) * 2, sy = Math.floor((r() * maxY) / 2) * 2;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + r() * 1.6) + i));
      ctx.fillStyle = 'rgba(241,226,182,' + (a * 0.85).toFixed(3) + ')';
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  /* 像素圆（方块圆）：以 8px 为单位画一个圆盘 */
  function clDisc(ctx, cx, cy, r, step, color) {
    ctx.fillStyle = color;
    for (let y = -r; y <= r; y += step) {
      const half = Math.round(Math.sqrt(Math.max(0, r * r - (y + step / 2) * (y + step / 2))) / step) * step;
      if (half <= 0) continue;
      ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2, step);
    }
  }

  /* 像素满月：方块圆 + 暖色光晕 */
  function clMoon(ctx, mx, my, r) {
    for (let i = 5; i >= 1; i--) {
      clDisc(ctx, mx, my, r + i * 11, 8, 'rgba(255,226,160,' + (0.016 * (6 - i)).toFixed(3) + ')');
    }
    for (let y = -r; y <= r; y += 4) {
      for (let x = -r; x <= r; x += 4) {
        if (Math.hypot(x + 2, y + 2) > r) continue;
        const dark = Math.hypot(x + r * 0.3, y + r * 0.2) < r * 0.28 || Math.hypot(x - r * 0.35, y - r * 0.3) < r * 0.18;
        ctx.fillStyle = dark ? '#e8d59c' : '#f6ecc8';
        ctx.fillRect(mx + x, my + y, 4, 4);
      }
    }
  }

  /* 像素灯塔（与 scene.js 的 clLighthouse 同一套语言） */
  function clLighthouseArt(ctx, cx, base, lit, t) {
    const bodyW = 60, top = base - 190, bodyTop = top + 72;
    ctx.fillStyle = 'rgba(18,10,22,.30)';
    ctx.beginPath();
    ctx.ellipse(cx, base - 3, 40, 7, 0, 0, TAU);
    ctx.fill();
    if (IMG.tt) {
      for (let yy = bodyTop; yy < base; yy += TS) {
        for (let xx = -bodyW / 2; xx < bodyW / 2; xx += TS) tile(ctx, IMG.tt, 220, cx + xx, yy, K, TT);
      }
    }
    ctx.fillStyle = 'rgba(38,47,61,.32)';
    ctx.fillRect(cx - bodyW / 2, bodyTop, bodyW, base - bodyTop);
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(cx - bodyW / 2 - 2, bodyTop, 2, base - bodyTop);
    ctx.fillRect(cx + bodyW / 2, bodyTop, 2, base - bodyTop);
    // 赤陶环带
    ctx.fillStyle = '#9a6236';
    ctx.fillRect(cx - bodyW / 2, base - 74, bodyW, 24);
    ctx.fillRect(cx - bodyW / 2, base - 142, bodyW, 20);
    ctx.fillStyle = '#c98f55';
    ctx.fillRect(cx - bodyW / 2, base - 74, bodyW, 4);
    ctx.fillRect(cx - bodyW / 2, base - 142, bodyW, 4);
    // 门
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(cx - 12, base - 34, 24, 34);
    ctx.fillStyle = '#6b3d27';
    ctx.fillRect(cx - 10, base - 32, 20, 32);
    ctx.fillStyle = '#ffe270';
    ctx.fillRect(cx + 4, base - 18, 4, 4);
    // 灯室
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(cx - 32, top + 36, 64, 36);
    ctx.fillStyle = lit ? '#dba12c' : '#3b3142';
    ctx.fillRect(cx - 28, top + 40, 56, 28);
    if (lit) {
      ctx.fillStyle = '#ffe270';
      ctx.fillRect(cx - 10, top + 44, 20, 20);
    }
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(cx - 2, top + 40, 4, 28);
    ctx.fillRect(cx - 16, top + 40, 4, 28);
    ctx.fillRect(cx + 12, top + 40, 4, 28);
    // 塔顶
    for (let i = 0; i < 7; i++) {
      const half = 38 - i * 5;
      ctx.fillStyle = i % 2 ? '#b47b59' : '#9a6236';
      ctx.fillRect(cx - half, top + 32 - i * 5, half * 2, 5);
    }
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(cx - 4, top - 6, 8, 8);
    ctx.fillStyle = lit ? '#ffe270' : '#5e5568';
    ctx.fillRect(cx - 2, top - 4, 4, 6);
  }

  /* 用森林瓦片铺一条地面 + 一排小屋 + 树 */
  function clVillageStrip(ctx, groundY, lit) {
    if (!IMG.ft) return;
    for (let y = groundY; y < H_; y += TS) {
      const row = Math.round((y - groundY) / TS);
      for (let x = 0; x < W_; x += TS) {
        const id = row === 1 ? pick(DIRT, x, y) : (x / TS) % 7 === 3 ? GRASS_TUFT[0] : (x / TS) % 3 === 0 ? GRASS_BASE[1] : GRASS_BASE[0];
        tile(ctx, IMG.ft, id, x, y, K, FT);
      }
    }
    // 树（先画，屋在后）
    const trees = [30, 200, 356, 520, 690, 880];
    for (let i = 0; i < trees.length; i++) {
      const im = IMG[i % 2 ? 'treeP' : 'treeO'];
      if (!im) continue;
      const w = im.width * K, h = im.height * K;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, 0, 0, im.width, im.height, Math.round(trees[i] - w / 2), Math.round(groundY - h + 6), w, h);
    }
    // 小屋
    const roof = window.__clScene && window.__clScene.gableRoof;
    const houses = [104, 280, 620, 790];
    for (const hx of houses) {
      if (roof) roof(ctx, hx, groundY - 64, 64, 32);
      if (IMG.tt) {
        tile(ctx, IMG.tt, 98, hx, groundY - 32, K, TT);
        tile(ctx, IMG.tt, 98, hx + 32, groundY - 32, K, TT);
      }
      // 门
      ctx.fillStyle = '#1b1622';
      ctx.fillRect(hx + 38, groundY - 26, 20, 26);
      ctx.fillStyle = '#6b3d27';
      ctx.fillRect(hx + 40, groundY - 24, 16, 24);
      ctx.fillStyle = '#ffe270';
      ctx.fillRect(hx + 51, groundY - 12, 3, 3);
      if (lit) {
        ctx.fillStyle = '#1b1622';
        ctx.fillRect(hx + 6, groundY - 26, 22, 18);
        ctx.fillStyle = '#dba12c';
        ctx.fillRect(hx + 8, groundY - 24, 18, 14);
        ctx.fillStyle = '#ffe270';
        ctx.fillRect(hx + 10, groundY - 22, 14, 10);
        ctx.fillStyle = '#1b1622';
        ctx.fillRect(hx + 16, groundY - 24, 2, 14);
        ctx.fillRect(hx + 8, groundY - 18, 18, 2);
      }
    }
    // 栅栏
    for (const fx of [168, 200, 420, 452, 484, 720, 752]) tile(ctx, IMG.ft, 507, fx, groundY - 6, K, FT);
  }

  /* ---------- 覆盖：标题 ---------- */
  function clTitle(ctx, t) {
    // 夜：阶梯色带（每条一色，避免平滑渐变）
    const bands = ['#17122b', '#221a3c', '#33224c', '#4c2b56', '#6c3558', '#93404f', '#bd5643', '#e07a44'];
    const bh = 424 / bands.length;
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, Math.floor(bh * i), W_, Math.ceil(bh) + 1);
    }
    clStars(ctx, t, 70, 300, 9);
    clMoon(ctx, 792, 108, 34);
    clHill(ctx, 384, 62, '#33224c', 3, 8);
    clHill(ctx, 420, 44, '#221a3c', 5, 8);
    clVillageStrip(ctx, 424, true);

    ctext(ctx, '烬 灯', W_ / 2, 168, '#f6ecc8', 72, 'center');
    ctext(ctx, 'EMBERLIGHT', W_ / 2, 214, TOK.body, 24, 'center');
    ctext(ctx, '长夜已至 · 提灯而行', W_ / 2, 258, 'rgba(220,192,138,.88)', 20, 'center');

    const a = 0.55 + 0.45 * Math.sin(t * 3);
    ctx.globalAlpha = a;
    ctext(ctx, '按 Enter 或点击开始', W_ / 2, 318, TOK.accent, 24, 'center');
    ctx.globalAlpha = 1;

    if (typeof STYLE !== 'undefined' && STYLE.label) {
      ctext(ctx, '美术方案：' + STYLE.label[STYLE.name] + '　·　按 T 切换', W_ / 2, H_ - 16, 'rgba(246,236,200,.92)', 18, 'center');
    }
  }

  /* ---------- 覆盖：开场 ---------- */
  function clIntro(ctx, t) {
    ctx.fillStyle = '#17122b';
    ctx.fillRect(0, 0, W_, H_);
    const st = Game.st;
    const cards = ['长夜降临，灯塔熄了。', '蚀影趁着黑，吞掉了林间每一盏灯。', '你是村里最后一个提灯的孩子。'];

    // 像素提灯：方块光晕 + Hearthmark 描边灯箱
    const cx = W_ / 2, cy = H_ / 2 + 60;
    const fl = 1 + Math.sin(t * 2) * 0.08;
    for (let i = 6; i >= 1; i--) {
      const r = Math.round((i * 22 * fl) / 4) * 4;
      ctx.fillStyle = 'rgba(255,190,90,' + (0.05 + 0.02 * (6 - i)).toFixed(3) + ')';
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    }
    const P = (px, py, pw, ph, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(cx + px, cy + py, pw, ph);
    };
    P(-3, -58, 6, 10, '#1b1622');
    P(-28, -50, 56, 8, '#1b1622');
    P(-24, -44, 48, 56, '#1b1622');
    P(-20, -40, 40, 48, '#dba12c');
    P(-12, -32, 24, 32, '#ffe270');
    P(-6, -26, 12, 20, '#ffffff');
    P(-2, -40, 4, 48, '#1b1622');
    P(-20, -18, 40, 4, '#1b1622');
    P(-28, 12, 56, 8, '#1b1622');

    for (let i = 0; i < cards.length; i++) {
      const a = clamp((st - i * 2.5) / 0.6, 0, 1) * clamp((i * 2.5 + 2.4 - st) / 0.5, 0, 1);
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctext(ctx, cards[i], W_ / 2, 190, TOK.ink, 28, 'center');
    }
    ctx.globalAlpha = clamp((st - 6.6) / 0.8, 0, 1);
    ctext(ctx, '烬 灯', W_ / 2, 190, '#f6ecc8', 48, 'center');
    ctx.globalAlpha = 1;
    ctext(ctx, 'Enter / 点击 跳过', W_ / 2, H_ - 22, 'rgba(220,192,138,.55)', 16, 'center');
  }

  /* ---------- 覆盖：结局 ---------- */
  function clEnding(ctx, t) {
    // 破晓：阶梯色带
    const bands = ['#2c3a78', '#4b4f8c', '#7d5c92', '#b46c86', '#dc8372', '#f6a068', '#ffc878', '#ffe6a6'];
    const bh = 430 / bands.length;
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i];
      ctx.fillRect(0, Math.floor(bh * i), W_, Math.ceil(bh) + 1);
    }
    // 朝阳：方块圆同心
    const sy = 400 - Math.min(120, Game.st * 9);
    for (let i = 6; i >= 1; i--) {
      clDisc(ctx, W_ / 2, sy, i * 26, 8, 'rgba(255,246,214,' + (0.05 + 0.03 * (6 - i)).toFixed(3) + ')');
    }
    clHill(ctx, 400, 50, '#8a5a6a', 3, 8);
    clHill(ctx, 430, 40, '#5c3c58', 5, 8);
    if (IMG.ft) {
      for (let y = 430; y < H_; y += TS) {
        for (let x = 0; x < W_; x += TS) {
          tile(ctx, IMG.ft, (x / TS) % 7 === 3 ? GRASS_TUFT[0] : (x / TS) % 3 === 0 ? GRASS_BASE[1] : GRASS_BASE[0], x, y, K, FT);
        }
      }
    }

    // 灯塔
    const lx = W_ / 2, lb = 380;
    clLighthouseArt(ctx, lx, lb, true, t);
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
      ctx.fillStyle = 'rgba(58,34,56,.75)';
      ctx.fillRect(bx - 6, by - f, 4, 2);
      ctx.fillRect(bx - 2, by, 4, 2);
      ctx.fillRect(bx + 2, by - f, 4, 2);
    }

    // 结语
    const a = clamp((Game.st - 1) / 1.2, 0, 1);
    ctx.globalAlpha = a;
    ctext(ctx, '长 夜 已 尽', W_ / 2, 92, '#fff6e0', 56, 'center');
    ctext(ctx, '灯塔重新亮起，雾林里的每一盏灯，都跟着醒了。', W_ / 2, 136, 'rgba(255,246,224,.95)', 20, 'center');
    ctext(ctx, '称号 · ' + (Save.stats.deaths === 0 && Save.stats.time < 600 ? '长夜守灯人' : Save.stats.deaths <= 2 ? '提灯者' : '不灭的余烬'), W_ / 2, 176, '#fff6e0', 24, 'center');

    // 统计面板
    const s = Save.stats;
    const mm = Math.floor(s.time / 60), ss = Math.floor(s.time % 60);
    const pw = 700, ph = 136, px = (W_ - pw) / 2, py = 384;
    nine(ctx, UIIMG.wood_a, px, py, pw, ph, 8);
    const cols = [
      ['用时', mm + ' 分 ' + (ss < 10 ? '0' : '') + ss + ' 秒', 'compass'],
      ['灯油等级', 'Lv.' + Game.player.level, 'lantern'],
      ['驱散蚀影', String(s.kills), 'axe'],
      ['余烬', String(s.embers), 'burning'],
      ['灯芯', s.wicks + ' / 3', 'holy_light'],
      ['熄灭次数', String(s.deaths), 'cursed'],
    ];
    for (let i = 0; i < cols.length; i++) {
      const cx = px + 120 + (i % 3) * 230, cy = py + 46 + Math.floor(i / 3) * 52;
      icon(ctx, cols[i][2], cx - 44, cy + 4, 2);
      ctext(ctx, cols[i][0], cx + 8, cy - 6, TOK.dim, 16, 'center');
      ctext(ctx, cols[i][1], cx + 8, cy + 20, TOK.ink, 22, 'center');
    }
    ctx.globalAlpha = 1;

    if (Game.st > 2.5) {
      ctx.fillStyle = 'rgba(30,18,34,.62)';
      ctx.fillRect(0, H_ - 26, W_, 26);
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(t * 3);
      ctext(ctx, '感谢游玩 · 按 Enter 再走一次夜路', W_ / 2, H_ - 8, '#fff6e0', 16, 'center');
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- 覆盖：升级选牌 ---------- */
  function clLevelUp(ctx, t) {
    const opts = Game.lvOpts;
    if (!opts) return;
    ctx.fillStyle = 'rgba(23,18,43,.74)';
    ctx.fillRect(0, 0, W_, H_);
    ctext(ctx, '灯火成长', W_ / 2, 84, '#f6ecc8', 40, 'center');
    ctext(ctx, '选择一项 · 按 1 / 2 / 3 或点击', W_ / 2, 122, TOK.accent, 18, 'center');

    const cw = 236, ch = 282, gap = 24;
    const x0 = (W_ - (cw * 3 + gap * 2)) / 2, y0 = 148;
    UI.levelRects = [];
    const m = Input.mouse;
    for (let i = 0; i < opts.length; i++) {
      const o = opts[i];
      const x = x0 + i * (cw + gap), y = y0 + Math.round(Math.sin(t * 3 + i) * 3);
      const hot = m.x >= x && m.x <= x + cw && m.y >= y && m.y <= y + ch;
      const sel = hot || Game.lvSel === i;
      nine(ctx, UIIMG.wood_a, x, y, cw, ch, 8);
      if (sel) {
        ctx.strokeStyle = 'rgba(255,226,112,.95)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 6, y + 6, cw - 12, ch - 12);
      }
      clPerkIcon(ctx, o.id, x + cw / 2, y + 66);
      ctext(ctx, o.name, x + cw / 2, y + 132, TOK.ink, 26, 'center');
      const lines = o._clLines || (o._clLines = balanceWrap(o.desc, '18px ' + CFONT, cw - 24));
      for (let k2 = 0; k2 < lines.length; k2++) ctext(ctx, lines[k2], x + cw / 2, y + 168 + k2 * 26, TOK.body, 18, 'center');
      const lv = Game.player.perks[o.id];
      ctext(ctx, 'Lv ' + lv + ' → ' + (lv + 1), x + cw / 2, y + ch - 58, TOK.accent, 18, 'center');
      const bw = 48, bh = 36, bx = x + cw / 2 - bw / 2, by = y + ch - 46;
      nine(ctx, sel ? UIIMG.btn_wood_h : UIIMG.btn_wood_n, bx, by, bw, bh, 4);
      ctext(ctx, String(i + 1), x + cw / 2, by + 26, sel ? DARK_INK : TOK.ink, 20, 'center', sel ? LIGHT_SHADOW : undefined);
      UI.levelRects.push({ x, y, w: cw, h: ch, i });
    }
  }

  /* ---------- 覆盖：成长图标 ---------- */
  const PERK_ICON = {
    oil: 'lantern',
    dmg: 'sword',
    range: 'torch',
    swift: 'boots',
    leech: 'health_potion',
    magnet: 'arcane_orb',
    burst: 'fireball',
    guard: 'kite_shield',
  };
  function clPerkIcon(ctx, id, cx, cy) {
    nine(ctx, UIIMG.slot_n, cx - 36, cy - 36, 72, 72, 2);
    if (!icon(ctx, PERK_ICON[id] || 'sword', cx, cy, 3)) {
      ctx.fillStyle = '#dba12c';
      ctx.fillRect(cx - 16, cy - 16, 32, 32);
    }
  }

  /* ---------- 覆盖：暂停 ---------- */
  function clPause(ctx, t) {
    ctx.fillStyle = 'rgba(23,18,43,.76)';
    ctx.fillRect(0, 0, W_, H_);
    const w = 580, h = 356, x = (W_ - w) / 2, y = (H_ - h) / 2;
    nine(ctx, UIIMG.wood_a, x, y, w, h, 8);
    ctext(ctx, '暂 歇', W_ / 2, y + 60, '#f6ecc8', 36, 'center');
    const rows = [
      ['WASD / 方向键', '移动'],
      ['J / 空格', '挥灯（连按三下，第三下最亮）'],
      ['K / Shift', '冲刺（短暂无敌，可穿过弹幕）'],
      ['E / Enter', '交谈 · 点灯 · 查看'],
      ['Esc / P', '暂停 / 继续'],
      ['M', '静音 / 取消静音'],
    ];
    for (let i = 0; i < rows.length; i++) {
      const ry = y + 112 + i * 34;
      ctext(ctx, rows[i][0], x + 158, ry, TOK.accent, 18, 'right');
      ctext(ctx, rows[i][1], x + 186, ry, TOK.ink, 18, 'left');
    }
    ctext(ctx, '按 Esc 继续', W_ / 2, y + h - 30, TOK.dim, 16, 'center');
  }

  /* ---------- 覆盖：死亡 ---------- */
  function clDeath(ctx, t) {
    const k = clamp(Game.st / 1.2, 0, 1);
    ctx.fillStyle = 'rgba(23,18,43,' + (0.86 * k).toFixed(3) + ')';
    ctx.fillRect(0, 0, W_, H_);
    ctx.globalAlpha = k;
    ctext(ctx, '灯 火 熄 灭', W_ / 2, H_ / 2 - 8, '#f1e2b6', 48, 'center');
    ctext(ctx, '但余烬未冷——你会从上一盏亮着的灯下醒来。', W_ / 2, H_ / 2 + 40, 'rgba(220,192,138,.80)', 18, 'center');
    ctx.globalAlpha = 1;
  }

  /* ---------- 覆盖：地图卡 ---------- */
  function clMapCard(ctx, t) {
    const c = Game.mapCard;
    if (!c) return;
    c.t += 1 / 60;
    const a = clamp(c.t / 0.5, 0, 1) * clamp((3.2 - c.t) / 0.7, 0, 1);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.font = '40px ' + CFONT;
    const nw = Math.ceil(ctx.measureText(c.name).width) + 116;
    nine(ctx, UIIMG.parch, W_ / 2 - nw / 2, 142, nw, 60, 8);
    icon(ctx, 'map', W_ / 2 - nw / 2 + 34, 172, 2);
    ctext(ctx, c.name, W_ / 2 + 16, 186, DARK_INK, 40, 'center', LIGHT_SHADOW);
    ctext(ctx, '— ' + c.sub + ' —', W_ / 2, 228, TOK.accent, 18, 'center');
    ctx.globalAlpha = 1;
  }

  /* ---------- 覆盖：操作提示 ---------- */
  function clControlsHint(ctx, t) {
    const a = clamp((26 - Save.stats.time) / 3, 0, 1) * 0.92;
    if (a <= 0) return;
    ctx.globalAlpha = a;
    const items = [
      ['W', '移动'],
      ['J', '挥灯'],
      ['K', '冲刺'],
      ['E', '交互'],
      ['Esc', '暂停'],
    ];
    let total = 24;
    const ws = [];
    for (const it of items) {
      ctx.font = '18px ' + CFONT;
      const tw = Math.ceil(ctx.measureText(it[1]).width);
      ws.push(tw);
      total += 30 + 6 + tw + 18;
    }
    const w = total, x = 12, y = H_ - 52;
    nine(ctx, UIIMG.wood_b, x, y, w, 44, 8);
    let cx = x + 18;
    for (let i = 0; i < items.length; i++) {
      const kw = items[i][0].length > 1 ? 44 : 28;
      keyCap(ctx, items[i][0], cx, y + 8, 28, kw);
      cx += kw + 6;
      ctext(ctx, items[i][1], cx, y + 29, TOK.ink, 18);
      cx += ws[i] + 18;
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- 覆盖：猫气泡 ---------- */
  function clCatBubble(ctx, x, y, t, kind) {
    const bob = Math.round(Math.sin(t * 6) * 2);
    const by = y - 46 + bob;
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(x - 18, by - 20, 36, 32);
    ctx.fillRect(x - 6, by + 12, 12, 6);
    ctx.fillStyle = '#f1e2b6';
    ctx.fillRect(x - 16, by - 18, 32, 28);
    ctx.fillRect(x - 4, by + 10, 8, 4);
    if (kind === 'heart') {
      // 像素爱心 10×9
      const hx = x - 5, hy = by - 13;
      ctx.fillStyle = '#e05a47';
      ctx.fillRect(hx + 1, hy, 3, 2);
      ctx.fillRect(hx + 6, hy, 3, 2);
      ctx.fillRect(hx, hy + 2, 10, 3);
      ctx.fillRect(hx + 1, hy + 5, 8, 1);
      ctx.fillRect(hx + 2, hy + 6, 6, 1);
      ctx.fillRect(hx + 3, hy + 7, 4, 1);
      ctx.fillRect(hx + 4, hy + 8, 2, 1);
      ctx.fillStyle = '#f5a77f';
      ctx.fillRect(hx + 2, hy + 3, 2, 2);
    } else if (kind === 'ember') {
      // 像素火苗
      const ex = x - 4, ey = by - 15;
      ctx.fillStyle = '#dba12c';
      ctx.fillRect(ex + 3, ey, 2, 2);
      ctx.fillRect(ex + 2, ey + 2, 4, 2);
      ctx.fillRect(ex + 1, ey + 4, 6, 5);
      ctx.fillRect(ex + 2, ey + 9, 4, 2);
      ctx.fillStyle = '#ffe270';
      ctx.fillRect(ex + 3, ey + 5, 2, 5);
      ctx.fillRect(ex + 2, ey + 7, 4, 2);
    } else {
      ctx.fillStyle = '#e05a47';
      ctx.fillRect(x - 3, by - 14, 6, 12);
      ctx.fillRect(x - 3, by + 1, 6, 5);
    }
  }

  /* ---------- 覆盖：任务箭头 ---------- */
  function clArrow(ctx, x, y, ang, t) {
    const s = Math.round((1 + Math.sin(t * 6) * 0.12) * 2) / 2;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(ang);
    ctx.scale(s, s);
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(-20, -16, 40, 32);
    ctx.fillRect(-16, -20, 32, 40);
    ctx.fillStyle = '#9a6236';
    ctx.fillRect(-18, -14, 36, 28);
    ctx.fillRect(-14, -18, 28, 36);
    ctx.fillStyle = '#c98f55';
    ctx.fillRect(-18, -14, 36, 4);
    ctx.fillStyle = TOK.accent;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-6, -9);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /* ---------- 覆盖：过场文字 ---------- */
  function clCutsceneText(ctx, t) {
    const st = Game.st;
    const a = clamp((st - 2.6) / 1, 0, 1);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctext(ctx, '长 夜 已 尽', W_ / 2, 156, '#fff6e0', 56, 'center');
    ctx.globalAlpha = 1;
  }

  /* ---------- 覆盖：噪点（像素风下关闭，避免破坏像素感） ---------- */
  function clGrain() {}

  /* ---------- 挂载 ---------- */
  function mount() {
    const O = {};
    const map = {
      drawTitle: clTitle,
      drawIntro: clIntro,
      drawEnding: clEnding,
      drawLevelUp: clLevelUp,
      drawPerkIcon: clPerkIcon,
      drawPause: clPause,
      drawDeath: clDeath,
      drawMapCard: clMapCard,
      drawControlsHint: clControlsHint,
      drawCatBubble: clCatBubble,
      drawArrow: clArrow,
      drawCutsceneText: clCutsceneText,
      drawGrain: clGrain,
    };
    window.__clScreens = { orig: O, impl: map };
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
