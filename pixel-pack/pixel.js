'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — pixel-pack/pixel.js
 * 「暗夜像素」美术包：Pixemith CC0 像素素材 + 方舟像素字体
 *
 * 接入方式（一步）：
 *   在 index.html 里、style-ui.js 之后、game.js 之前加一行
 *     <script src="pixel-pack/pixel.js"></script>
 *   然后用  ?theme=pixel  打开，或标题界面按 T 切换。
 *
 * 本文件做三件事：
 *   1. 预加载素材（异步），并让 Game.boot 等素材就绪
 *   2. 注册 STYLE_IMPL.pixel  —— 角色 / 怪物（7 个绘制入口）
 *   3. 注册 STYLE_UI.pixel + STYLE_TOK.pixel —— 界面
 * 场景（地面 / 水 / 树 / 房 / 灯 / 灯塔）见 scene.js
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

  /* ---------------- 素材清单 ---------------- */
  const FILES = {
    // 角色：64x288，4 列 x 12 行，cell 16x24
    player: 'chars/player.png',
    granny: 'chars/granny.png',
    watch: 'chars/watch.png',
    traveler: 'chars/traveler.png',
    keeper: 'chars/keeper.png',
    cat: 'chars/cat.png', // 128x96，8 列 x 6 行，cell 16x16
    // 怪物：16x16 怪 96x80（6 列 x 5 行）；boss 192x160（cell 32x32）
    moth: 'mon/moth.png',
    blob: 'mon/blob.png',
    spitter: 'mon/spitter.png',
    boss: 'mon/boss.png',
  };

  const IMG = Object.create(null);
  let ready = false;
  let failed = false;

  function loadAll() {
    const keys = Object.keys(FILES);
    return Promise.all(
      keys.map(
        (k) =>
          new Promise((res) => {
            const im = new Image();
            im.onload = () => {
              IMG[k] = im;
              res();
            };
            im.onerror = () => {
              console.warn('[pixel-pack] 素材缺失：' + FILES[k]);
              res();
            };
            im.src = resolve(BASE + 'assets/' + FILES[k]);
          })
      )
    ).then(() => {
      ready = !keys.some((k) => !IMG[k]);
      failed = !ready;
      if (failed) console.warn('[pixel-pack] 部分素材未加载，像素主题将不可用');
    });
  }

  /* 字体：方舟像素 12px（OFL）。注册成 family 'ArkPixel'，用 24px 渲染 = 整数 2 倍 */
  function loadFont() {
    if (!window.FontFace || !document.fonts) return Promise.resolve();
    try {
      const f = new FontFace('ArkPixel', 'url(' + resolve(BASE + 'assets/font/ark-pixel-12px-zh_hans.ttf') + ')');
      return f.load().then((ff) => {
        document.fonts.add(ff);
      }).catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  }

  const PXFONT = 'ArkPixel, "Microsoft YaHei", sans-serif';

  /* ---------------- 通用绘制工具 ---------------- */
  const PX = 2; // 素材 16px → 屏幕 32px（与 TS 一致）

  function blit(ctx, img, sx, sy, sw, sh, dx, dy, scale) {
    if (!img) return;
    const k = scale || PX;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, sw, sh, Math.round(dx), Math.round(dy), Math.round(sw * k), Math.round(sh * k));
  }

  /* 以脚底中心为锚点画一帧 */
  function blitFoot(ctx, img, sx, sy, sw, sh, fx, fy, scale, flip) {
    if (!img) return;
    const k = scale || PX;
    const dw = sw * k, dh = sh * k;
    ctx.save();
    ctx.translate(Math.round(fx), Math.round(fy));
    if (flip) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, sw, sh, Math.round(-dw / 2), Math.round(-dh), Math.round(dw), Math.round(dh));
    ctx.restore();
  }

  /* 角色 sheet：4 列 x 12 行
   * row: 0 idle_down 1 idle_left 2 idle_right 3 idle_up
   *      4 walk_down 5 walk_left 6 walk_right 7 walk_up
   *      8 act_down  9 act_left 10 act_right 11 act_up */
  function charRow(faceX, faceY, moving) {
    const up = faceY < -0.3, down = faceY > 0.3;
    let dir = down ? 0 : up ? 3 : faceX < 0 ? 1 : 2;
    return dir + (moving ? 4 : 0);
  }
  function charFrame(t, moving, seed) {
    if (!moving) return Math.floor(t * 2.5 + (seed || 0)) % 2; // idle 2 帧 @400ms
    return Math.floor(t * 7.7 + (seed || 0)) % 4; // walk 4 帧 @130ms
  }
  function drawChar(ctx, img, x, y, t, o, scale) {
    if (!img) return;
    o = o || {};
    const fx = o.faceX || 0, fy = o.faceY === undefined ? 1 : o.faceY;
    const mv = !!o.moving;
    const row = charRow(fx, fy, mv);
    const col = charFrame(t, mv, o.seed);
    // sheet 里 right 行是 left 的镜像，素材本身已提供；左右直接取对应行
    blitFoot(ctx, img, col * 16, row * 24, 16, 24, x, y, scale || PX, false);
  }

  /* 头像：把角色画进一个正方形裁切框，保证头顶完整。
   * 角色 cell 是 16x24，头顶在第 0~2 行、脚底在第 23 行。
   * 缩放 k 与脚底位置都从裁切框反算：把 cell 顶边对齐到「框顶 + pad」，
   * 腿允许被裁掉（半身像），头绝不能裁。
   * 旧实现把缩放（PX*2.4 → 115px 高）和脚底都写死，头顶跑到框外被 clip 掉。 */
  function portraitChar(ctx, img, bx, by, bs, t, k, pad) {
    const p = pad === undefined ? 3 : pad;
    drawChar(ctx, img, bx + bs / 2, by + p + 24 * k, t, { faceX: 0, faceY: 1, moving: false }, k);
  }

  /* 怪物 sheet：行序 idle(4) move(4) attack(6) hurt(3) death(6)，6 列 */
  function drawMon(ctx, img, x, y, t, cell, row, col, scale, flip) {
    if (!img) return;
    blitFoot(ctx, img, col * cell, row * cell, cell, cell, x, y, scale || PX, flip);
  }

  /* ---------------- STYLE_IMPL.pixel ---------------- */
  const PIXEL_IMPL = {
    humanoid(ctx, x, y, id, t, o) {
      const img = IMG[id] || IMG.player;
      const c = typeof CHARS !== 'undefined' && CHARS[id];
      const s = (c && c.scale ? c.scale : 1) * (o && o.scaleMul ? o.scaleMul : 1);
      // 幽灵（灯塔看守）：整体半透明 + 轻微上下浮动
      if (c && c.ghost) {
        ctx.save();
        ctx.globalAlpha = 0.86;
        drawChar(ctx, img, x, y + Math.sin(t * 2) * 3 - 4, t, o, PX * s);
        ctx.restore();
      } else {
        drawChar(ctx, img, x, y, t, o, PX * s);
      }
    },

    player(ctx, x, y, p, t) {
      const fx = p.faceX || 0;
      const flip = fx < -0.1;
      drawChar(ctx, IMG.player, x, y, t, { faceX: fx, faceY: p.faceY, walk: p.walk, moving: p.moving, seed: 1.3 }, PX);
      // 手提灯：跟在角色身侧，用 lantern 图标 + 光晕（光照系统会再叠一层）
      const lx = x + (flip ? -15 : 15), ly = y - 22;
      ctx.save();
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 15);
      g.addColorStop(0, p.lit === false ? 'rgba(255,220,150,.25)' : 'rgba(255,214,130,.95)');
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(lx, ly, 15, 0, TAU);
      ctx.fill();
      ctx.restore();
    },

    cat(ctx, x, y, t, o) {
      o = o || {};
      const dir = o.dir || 1;
      const mv = !!o.moving;
      // 行：0 站 1 走 2 睡 3 惊 4 惧（每行 8 帧）
      const row = mv ? 1 : 0;
      const col = Math.floor(t * (mv ? 9 : 4)) % (mv ? 8 : 4);
      blitFoot(ctx, IMG.cat, col * 16, row * 16, 16, 16, x, y, PX * 1.15, dir < 0);
    },

    moth(ctx, x, y, t, o) {
      o = o || {};
      const col = Math.floor(t * 10 + (o.seed || 0)) % 4; // idle 4 帧
      drawMon(ctx, IMG.moth, x, y - 12, t, 16, 1, col, PX, false); // 用 move 行更像飞行
    },

    blob(ctx, x, y, t, o) {
      o = o || {};
      const col = Math.floor(t * 6 + (o.seed || 0)) % 4;
      const sq = o.sq || 0;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1 + sq * 0.22, 1 - sq * 0.18); // 受击压扁
      drawMon(ctx, IMG.blob, 0, 0, t, 16, 0, col, PX, false);
      ctx.restore();
    },

    spitter(ctx, x, y, t, o) {
      o = o || {};
      const open = o.open || 0;
      const row = open > 0.5 ? 2 : 0; // 张嘴时用 attack 行
      const col = open > 0.5 ? Math.floor(t * 12) % 6 : Math.floor(t * 6 + (o.seed || 0)) % 4;
      drawMon(ctx, IMG.spitter, x, y, t, 16, row, col, PX, false);
    },

    boss(ctx, x, y, t, o) {
      o = o || {};
      const stun = o.stun || 0;
      const row = stun ? 3 : 0; // 眩晕用 hurt 行
      const col = stun ? Math.floor(t * 8) % 3 : Math.floor(t * 6) % 4;
      // Boss 用 3 倍绘制（96px），并叠一层冷光让它从暗场里跳出来
      const S = 3;
      const im = IMG.boss;
      if (!im) return;
      const sw = 32, sh = 32;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y + 14));
      const g = ctx.createRadialGradient(0, -sh * S * 0.55, 4, 0, -sh * S * 0.55, sh * S * 0.95);
      g.addColorStop(0, stun ? 'rgba(160,150,190,.42)' : 'rgba(190,120,255,.42)');
      g.addColorStop(1, 'rgba(120,60,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -sh * S * 0.55, sh * S * 0.95, 0, TAU);
      ctx.fill();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(im, col * sw, row * sh, sw, sh, -Math.round((sw * S) / 2), -sh * S, sw * S, sh * S);
      ctx.restore();
    },
  };

  /* ---------------- STYLE_TOK.pixel ---------------- */
  const PIXEL_TOK = {
    ink: '#f4ead2',
    body: '#d9d0bb',
    dim: 'rgba(217,208,187,.62)',
    accent: '#ffcf6e',
    badge: '#3b2f52',
    badgeInk: '#fff6e0',
  };

  /* ---------------- STYLE_UI.pixel ---------------- */
  /* 九宫格：src 48x48 / borders 8,8,8,8；按 2 倍绘制 */
  function nine(ctx, img, x, y, w, h, b) {
    if (!img) return;
    b = b || 8;
    const k = PX;
    const iw = img.width, ih = img.height;
    const L = b * k, T = b * k, R = b * k, B = b * k;
    const X = Math.round(x), Y = Math.round(y), Wd = Math.round(w), Hd = Math.round(h);
    ctx.imageSmoothingEnabled = false;
    // 角
    ctx.drawImage(img, 0, 0, b, b, X, Y, L, T);
    ctx.drawImage(img, iw - b, 0, b, b, X + Wd - R, Y, R, T);
    ctx.drawImage(img, 0, ih - b, b, b, X, Y + Hd - B, L, B);
    ctx.drawImage(img, iw - b, ih - b, b, b, X + Wd - R, Y + Hd - B, R, B);
    // 边
    ctx.drawImage(img, b, 0, iw - b * 2, b, X + L, Y, Wd - L - R, T);
    ctx.drawImage(img, b, ih - b, iw - b * 2, b, X + L, Y + Hd - B, Wd - L - R, B);
    ctx.drawImage(img, 0, b, b, ih - b * 2, X, Y + T, L, Hd - T - B);
    ctx.drawImage(img, iw - b, b, b, ih - b * 2, X + Wd - R, Y + T, R, Hd - T - B);
    // 心
    ctx.drawImage(img, b, b, iw - b * 2, ih - b * 2, X + L, Y + T, Wd - L - R, Hd - T - B);
  }

  const UIIMG = Object.create(null);
  const UIFILES = {
    panel: 'panel.png',
    panel_inset: 'panel_inset.png',
    dialog: 'dialog.png',
    portrait_frame: 'portrait_frame.png',
    banner: 'banner.png',
    bar_frame: 'bar_frame.png',
    bar_frame_small: 'bar_frame_small.png',
    button_normal: 'button_normal.png',
    button_hover: 'button_hover.png',
    slot_normal: 'slot_normal.png',
    slot_selected: 'slot_selected.png',
    heart_full: 'heart_full.png',
    heart_half: 'heart_half.png',
    heart_empty: 'heart_empty.png',
    bar_fill_yellow: 'bar_fill_yellow.png',
    bar_fill_red: 'bar_fill_red.png',
    bar_fill_blue: 'bar_fill_blue.png',
    bar_fill_green: 'bar_fill_green.png',
    em_exclaim: 'em_exclaim.png',
    em_question: 'em_question.png',
    em_heart: 'em_heart.png',
    em_idea: 'em_idea.png',
    st_burn: 'st_burn.png',
    st_regen: 'st_regen.png',
    st_bless: 'st_bless.png',
    st_curse: 'st_curse.png',
    dialog_next: 'dialog_next_strip4.png',
    arrow_down: 'arrow_down.png',
  };
  function loadUI() {
    return Promise.all(
      Object.keys(UIFILES).map(
        (k) =>
          new Promise((res) => {
            const im = new Image();
            im.onload = () => {
              UIIMG[k] = im;
              res();
            };
            im.onerror = () => res();
            im.src = resolve(BASE + 'assets/ui/' + UIFILES[k]);
          })
      )
    );
  }

  /* 图集：ui_icons / ui_prompts / ui_hud
   * 帧表优先读 atlas-data.js（预编译的 window.__PX_ATLAS）—— 用 <script> 加载，
   * 双击打开（file://）也能用。fetch 只在没有预编译表时才用，
   * 因为浏览器在 file:// 下会直接拒绝 fetch，图集拿不到就只剩兜底色块。 */
  const ATLAS = Object.create(null);
  function loadAtlas() {
    const names = ['ui_icons', 'ui_prompts', 'ui_hud'];
    const pre = window.__PX_ATLAS || null;
    return Promise.all(
      names.map(
        (n) =>
          new Promise((res) => {
            const im = new Image();
            im.onload = () => {
              if (pre && pre[n]) {
                ATLAS[n] = { img: im, frames: pre[n] };
                res();
                return;
              }
              fetch(resolve(BASE + 'assets/ui/' + n + '.json'))
                .then((r) => r.json())
                .then((j) => {
                  ATLAS[n] = { img: im, frames: j.frames || j };
                  res();
                })
                .catch(() => res());
            };
            im.onerror = () => res();
            im.src = resolve(BASE + 'assets/ui/' + n + '.png');
          })
      )
    );
  }
  function atlasFrame(ctx, name, key, x, y, scale) {
    const a = ATLAS[name];
    if (!a || !a.frames || !a.frames[key]) return false;
    const f = a.frames[key].frame;
    const k = scale || PX;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(a.img, f.x, f.y, f.w, f.h, Math.round(x), Math.round(y), Math.round(f.w * k), Math.round(f.h * k));
    return true;
  }

  /* 文本：像素字体，统一 24px（=12px 的 2 倍），带 2px 深色投影 */
  function ptext(ctx, s, x, y, color, size, align) {
    ctx.font = (size || 24) + 'px ' + PXFONT;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = 'rgba(6,5,14,.85)';
    ctx.fillText(s, Math.round(x) + 2, Math.round(y) + 2);
    ctx.fillStyle = color || '#f4ead2';
    ctx.fillText(s, Math.round(x), Math.round(y));
  }

  const PIXEL_UI = {
    panel(ctx, x, y, w, h, o) {
      nine(ctx, UIIMG.panel, x, y, w, h, 8);
      if (o && o.hot) {
        ctx.strokeStyle = 'rgba(255,207,110,.9)';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.round(x) + 3, Math.round(y) + 3, Math.round(w) - 6, Math.round(h) - 6);
      }
    },

    hud(ctx, t) {
      const p = Game.player;
      const ratio = p.oilRatio;
      const x = 12, y = 10, w = 300, h = 96;
      nine(ctx, UIIMG.panel, x, y, w, h, 8);

      // 头像框 + 角色半身
      nine(ctx, UIIMG.portrait_frame, x + 12, y + 14, 68, 68, 8);
      const hb = { x: x + 22, y: y + 24, s: 48 };
      ctx.save();
      ctx.beginPath();
      ctx.rect(hb.x, hb.y, hb.s, hb.s);
      ctx.clip();
      ctx.fillStyle = '#14101f';
      ctx.fillRect(hb.x, hb.y, hb.s, hb.s);
      portraitChar(ctx, IMG.player, hb.x, hb.y, hb.s, t, 3, 3);
      ctx.restore();

      const tx = x + 92;
      // 第一行：灯油数值（单独一行，避免与金币重叠）
      ptext(ctx, '灯油', tx, y + 36, '#d9d0bb', 20);
      ptext(ctx, Math.ceil(p.oil) + ' / ' + p.maxOil, tx + 50, y + 38, ratio < 0.25 ? '#ff8a7a' : '#ffcf6e', 24);

      // 第二行：灯油条
      const bx = tx, by = y + 46, bw = 186, bh = 24;
      nine(ctx, UIIMG.bar_frame, bx, by, bw, bh, 4);
      const inner = bw - 16, fillW = Math.max(4, Math.round(inner * clamp(ratio, 0, 1)));
      ctx.save();
      ctx.beginPath();
      ctx.rect(bx + 8, by + 8, fillW, bh - 16);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(UIIMG.bar_fill_yellow, 0, 0, 4, 6, bx + 8, by + 8, fillW, bh - 16);
      ctx.restore();

      // 第三行：等级 + 经验条 + 余烬
      ptext(ctx, 'Lv.' + p.level, tx, y + 88, '#f4ead2', 18);
      const ex = tx + 50, ey = y + 76, ew = 78, eh = 14;
      nine(ctx, UIIMG.bar_frame_small, ex, ey, ew, eh, 3);
      const xpK = clamp(p.xp / p.xpNeed(), 0, 1);
      if (xpK > 0.02) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(ex + 6, ey + 6, Math.round((ew - 12) * xpK), eh - 12);
        ctx.clip();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(UIIMG.bar_fill_blue, 0, 0, 4, 6, ex + 6, ey + 6, ew - 12, eh - 12);
        ctx.restore();
      }
      // 余烬（货币）放右下角，与等级行同排
      if (!atlasFrame(ctx, 'ui_icons', 'light/gold', x + w - 82, y + 70, 2)) {
        ctx.fillStyle = '#ffcf6e';
        ctx.beginPath();
        ctx.arc(x + w - 66, y + 86, 12, 0, TAU);
        ctx.fill();
      }
      ptext(ctx, String(Save.stats.embers), x + w - 18, y + 92, '#ffcf6e', 20, 'right');
    },

    quest(ctx, t) {
      const q = Game.quest;
      if (!q) return;
      const w = 280, x = W - w - 12, y = 10;
      const lines = q._px || (q._px = UI.wrap(q.text, '20px ' + PXFONT, w - 44));
      const h = 44 + lines.length * 28 + (q.prog ? 26 : 0);
      nine(ctx, UIIMG.panel, x, y, w, h, 8);
      if (!atlasFrame(ctx, 'ui_icons', 'light/quest', x + 14, y + 12, 2)) {
        ctx.fillStyle = '#ffcf6e';
        ctx.fillRect(x + 16, y + 14, 24, 24);
      }
      ptext(ctx, q.title, x + 50, y + 36, '#ffcf6e', 22);
      for (let i = 0; i < lines.length; i++) ptext(ctx, lines[i], x + 20, y + 68 + i * 28, '#f4ead2', 20);
      if (q.prog) ptext(ctx, q.prog(), x + 20, y + 68 + lines.length * 28, '#7fe3d6', 20);
    },

    dialogue(ctx, t) {
      const d = Game.dlg;
      if (!d) return;
      const line = d.lines[d.i];
      const w = 896, h = 148, x = (W - w) / 2, y = H - h - 16;
      nine(ctx, UIIMG.dialog, x, y, w, h, 8);

      // 头像：portrait_frame 九宫格 + 角色
      const fsz = 100;
      const fx = x + 20, fy = y + 24;
      nine(ctx, UIIMG.portrait_frame, fx, fy, fsz, fsz, 8);
      // 内沿比原来再往里收 2px（14 → 12），给头像多留一点余量
      const pb = { x: fx + 12, y: fy + 12, s: fsz - 24 };
      ctx.save();
      ctx.beginPath();
      ctx.rect(pb.x, pb.y, pb.s, pb.s);
      ctx.clip();
      ctx.fillStyle = '#14101f';
      ctx.fillRect(pb.x, pb.y, pb.s, pb.s);
      if (line.p === 'cat') {
        // 猫 cell 16x16，内容只占第 4~15 行（12px 高）。
        // 按内容高度居中：放大 5 倍 = 60px 高，上下各留 8px。
        const k = 5, pad = 8;
        blitFoot(ctx, IMG.cat, 0, 0, 16, 16, pb.x + pb.s / 2, pb.y + pad + 12 * k, k, false);
      } else if (line.p === 'sign') {
        // 路牌：直接画个木牌色块
        const sx = pb.x + 14, sw = pb.s - 28;
        ctx.fillStyle = '#6b5446';
        ctx.fillRect(sx, pb.y + 22, sw, 30);
        ctx.fillStyle = '#3a2c24';
        ctx.fillRect(pb.x + pb.s / 2 - 4, pb.y + 52, 8, 20);
      } else {
        const img = IMG[line.p] || IMG.player;
        portraitChar(ctx, img, pb.x, pb.y, pb.s, t, 4, 3);
      }
      ctx.restore();

      // 名牌：banner 九宫格（border 10,0,10,0）
      const nx = x + 136, ny = y + 14;
      ctx.font = '24px ' + PXFONT;
      const nw = Math.ceil(ctx.measureText(line.name).width) + 44;
      nine(ctx, UIIMG.banner, nx, ny, nw, 36, 10);
      ptext(ctx, line.name, nx + 22, ny + 26, '#fff6e0', 24);

      // 正文（打字机）—— 像素字体下重新折行，避免超出面板
      const tx = nx + 4, ty = ny + 62;
      const maxW = w - (nx - x) - 60;
      if (!line._pxWrap) line._pxWrap = UI.wrap(line.text || '', '24px ' + PXFONT, maxW);
      let left = Math.floor(d.shown);
      for (let i = 0; i < line._pxWrap.length; i++) {
        const s = line._pxWrap[i];
        if (left <= 0) break;
        ptext(ctx, left >= s.length ? s : s.substr(0, left), tx, ty + i * 32, '#f4ead2', 24);
        left -= s.length;
      }

      // 选项
      UI.choiceRects = [];
      if (line.choices && d.done) {
        const n = line.choices.length;
        const cw = 264, ch = 40;
        for (let i = 0; i < n; i++) {
          const cx = x + w - cw - 20, cy = y - 14 - (n - i) * (ch + 10);
          const sel = d.sel === i;
          nine(ctx, sel ? UIIMG.button_hover : UIIMG.button_normal, cx, cy, cw, ch, 4);
          ptext(ctx, (sel ? '▶ ' : '　') + line.choices[i], cx + 16, cy + 28, sel ? '#fff6e0' : '#d9d0bb', 22);
          UI.choiceRects.push({ x: cx, y: cy, w: cw, h: ch, i });
        }
      } else if (d.done) {
        // 继续箭头：dialog_next_strip4（8x8，4 帧）
        const k = Math.floor(t * 6.6) % 4;
        blit(ctx, UIIMG.dialog_next, k * 8, 0, 8, 8, x + w - 52, y + h - 38, 3);
      }
      // 按键提示
      if (!atlasFrame(ctx, 'ui_prompts', 'key_e', x + w - 132, y + h - 42, 2)) {
        ctx.fillStyle = '#ffcf6e';
        ctx.fillRect(x + w - 128, y + h - 38, 28, 28);
      }
      ptext(ctx, '继续', x + w - 88, y + h - 20, 'rgba(217,208,187,.75)', 18);
    },

    prompt(ctx, x, y, label, t) {
      const bob = Math.sin(t * 5) * 2;
      ctx.font = '22px ' + PXFONT;
      const tw = Math.ceil(ctx.measureText(label).width);
      const w = tw + 78, h = 44;
      const px = clamp(x - w / 2, 6, W - w - 6), py = y - 34 + bob;
      nine(ctx, UIIMG.panel, px, py, w, h, 8);
      if (!atlasFrame(ctx, 'ui_prompts', 'key_e', px + 12, py + 8, 2)) {
        ctx.fillStyle = '#ffcf6e';
        ctx.fillRect(px + 14, py + 10, 26, 26);
      }
      ptext(ctx, label, px + 52, py + 30, '#f4ead2', 22);
    },

    bossBar(ctx, b, t) {
      const w = 460, x = (W - w) / 2, y = H - 76;
      const veil = b.veil;
      const ph = veil ? 92 : 70;
      nine(ctx, UIIMG.panel, x - 20, y - 40, w + 40, ph, 8);
      ptext(ctx, '蚀灯蛾后', W / 2, y - 12, veil ? '#d7b4ff' : '#ffcf6e', 24, 'center');
      nine(ctx, UIIMG.bar_frame, x, y, w, 24, 4);
      const k = clamp(b.hp / b.maxHp, 0, 1);
      const inner = w - 16, fw = Math.max(6, Math.round(inner * k));
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 8, y + 8, fw, 8);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(veil ? UIIMG.bar_fill_blue : UIIMG.bar_fill_red, 0, 0, 4, 6, x + 8, y + 8, fw, 8);
      ctx.restore();
      if (veil) ptext(ctx, '暗幕庇护 · 点亮灯柱破除', W / 2, y + 42, '#d7b4ff', 18, 'center');
    },

    toast(ctx, tt, y) {
      ctx.font = '22px ' + PXFONT;
      const tw = Math.ceil(ctx.measureText(tt.text).width);
      const w = tw + 48, x = (W - w) / 2;
      nine(ctx, UIIMG.panel_inset, x, y - 20, w, 40, 4);
      ptext(ctx, tt.text, W / 2, y + 8, tt.color === '#f3e6c9' ? '#f4ead2' : tt.color, 22, 'center');
    },
  };

  /* ---------------- 注册 ---------------- */
  function register() {
    if (typeof STYLE_IMPL === 'undefined' || typeof STYLE_UI === 'undefined') {
      console.warn('[pixel-pack] 未找到 STYLE_IMPL / STYLE_UI，请确认 pixel.js 放在 style-ui.js 之后');
      return false;
    }
    STYLE_IMPL.pixel = PIXEL_IMPL;
    STYLE_UI.pixel = PIXEL_UI;
    if (typeof STYLE_TOK !== 'undefined') STYLE_TOK.pixel = PIXEL_TOK;
    if (typeof STYLE !== 'undefined' && STYLE.label) STYLE.label.pixel = '暗夜像素';
    return true;
  }

  /* ---------------- 统一启动钩子（多个美术包可叠加） ----------------
   * 所有美术包共用 window.__artBoot：
   *   wait     —— 素材加载 Promise，全部 resolve 后才放行 Game.boot
   *   mounts   —— 场景 / 界面的覆盖挂载，按「包在 index.html 里的先后顺序」执行
   *   register —— STYLE_IMPL / STYLE_UI / STYLE_TOK 的注册
   *   force    —— URL ?theme=xxx 强制指定的主题
   * 挂载顺序固定为「先加载的包在内层」，因此后加载的包优先级更高，
   * 主题不匹配时逐层回退到内层包，最后回退到 js/art.js / js/ui.js 的原实现。 */
  const BOOT = (window.__artBoot = window.__artBoot || { wait: [], mounts: [], register: [], force: [] });
  window.__pxBoot = BOOT; // 兼容旧版 scene.js / screens.js

  function hookBoot() {
    if (typeof Game === 'undefined' || !Game.boot || Game.__artHooked) return;
    Game.__artHooked = true;
    const orig = Game.boot.bind(Game);
    Game.boot = function () {
      /* 主题决策：URL ?theme= / 打包默认（BOOT.force）优先；都没有时恢复玩家上次按 T 选的主题。
       * style-ui.js 读 localStorage 时美术包还没注册，saved 会被判为无效而丢掉，
       * 所以必须在这里（注册完成之后）再恢复一次，否则刷新页面就退回默认风格。 */
      const applyStyle = function () {
        if (typeof STYLE === 'undefined') return;
        let q = null, saved = null;
        try {
          q = new URLSearchParams(location.search).get('theme');
          saved = localStorage.getItem('emberlight.style');
        } catch (e) {}
        // 优先级：URL ?theme= > 玩家上次按 T 选的 > 打包/默认指定
        if (q && typeof STYLE_IMPL !== 'undefined' && STYLE_IMPL[q]) { STYLE.name = q; return; }
        if (saved && typeof STYLE_IMPL !== 'undefined' && STYLE_IMPL[saved]) { STYLE.name = saved; return; }
        for (const n of BOOT.force) if (n) STYLE.name = n;
      };
      Promise.all(BOOT.wait)
        .then(function () {
          for (const f of BOOT.mounts) {
            try {
              f();
            } catch (e) {
              console.warn('[art-pack] 挂载失败', e);
            }
          }
          for (const f of BOOT.register) {
            try {
              f();
            } catch (e) {
              console.warn('[art-pack] 注册失败', e);
            }
          }
          applyStyle();
          return orig();
        })
        .catch(function (e) {
          console.warn('[art-pack] 素材加载异常，改为直接启动', e);
          applyStyle();
          orig();
        });
    };
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hookBoot);
  } else {
    hookBoot();
  }

  /* URL 强制像素主题：必须在 style-ui.js 读取 localStorage 之前写入，
   * 但本文件在 style-ui.js 之后加载，所以改为在 boot 时再强制一次。 */
  const FORCE = (function () {
    try {
      const q = new URLSearchParams(location.search).get('theme');
      return q === 'pixel' || (!q && window.__DEFAULT_STYLE === 'pixel');
    } catch (e) {
      return false;
    }
  })();

  BOOT.wait.push(loadAll(), loadFont(), loadUI(), loadAtlas());
  BOOT.register.push(register);
  if (FORCE) BOOT.force.push('pixel');

  window.PixelPack = { IMG, UIIMG, ATLAS, blit, blitFoot, nine, ptext, drawChar, drawMon, atlasFrame, PXFONT, ready: () => ready };
})();
