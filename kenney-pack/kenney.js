'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — kenney-pack/kenney.js
 * 「暖木童话」美术包：Kenney CC0 像素素材 + 方舟像素字体（中文）
 *
 * 接入方式（一步）：
 *   在 index.html 里、style-ui.js 之后、game.js 之前加三行
 *     <script src="kenney-pack/kenney.js"></script>
 *     <script src="kenney-pack/scene.js"></script>
 *     <script src="kenney-pack/screens.js"></script>
 *   然后用  ?theme=kenney  打开，或标题界面按 T 切换。
 *
 * 本文件做三件事：
 *   1. 预加载素材（异步），并让 Game.boot 等素材就绪
 *   2. 注册 STYLE_IMPL.kenney  —— 角色 / 怪物（7 个绘制入口）
 *   3. 注册 STYLE_UI.kenney + STYLE_TOK.kenney —— 界面
 * 场景（地面 / 水 / 树 / 房 / 灯 / 灯塔 / 围栏 / 雾）见 scene.js
 * 标题 / 开场 / 结局 / 升级 / 暂停 等 13 个界面见 screens.js
 *
 * 素材来源（全部 CC0 1.0，商用免费、无需署名）：
 *   Kenney Tiny Town      —— 场景瓦片（草 / 土路 / 树 / 房 / 栅栏 / 道具）
 *   Kenney Tiny Dungeon   —— 角色 / 怪物 / 道具 / 武器 / 药水
 *   Kenney Pixel UI Pack  —— 9-Slice 面板与按钮
 *   Kenney Input Prompts  —— 键盘按键提示
 *   Kenney Fonts          —— Kenney Pixel（拉丁 / 数字）
 *   Ark Pixel 12px        —— 中文（SIL OFL 1.1）
 * ============================================================ */

(function () {
  const BASE = (function () {
    const s = document.currentScript;
    if (s && s.src) return s.src.replace(/[^/]*$/, '');
    return 'kenney-pack/';
  })();

  /* 打包成单文件时，素材以 data URI 放在 window.__ASSET_MAP 里，键就是 BASE + 相对路径。
   * 开发时没有这张表，原样返回，行为完全不变。 */
  function resolve(p) {
    const m = window.__ASSET_MAP;
    return m && m[p] ? m[p] : p;
  }

  /* ---------------- 统一启动钩子（多个美术包可叠加） ----------------
   * 与 pixel-pack/pixel.js 里的实现完全相同（各自内联一份，保证单包可独立搬运）。
   * 先加载的包在内层、后加载的包在外层；主题不匹配时逐层回退。 */
  const BOOT = (window.__artBoot = window.__artBoot || { wait: [], mounts: [], register: [], force: [] });
  window.__pxBoot = window.__pxBoot || BOOT; // 兼容旧版 pixel-pack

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

  /* ---------------- 素材清单 ---------------- */
  const FILES = {
    town: 'tiles/town.png', // 203x186，12 列 x 11 行，16px，间距 1px
    dungeon: 'tiles/dungeon.png', // 同上
    prompts: 'tiles/prompts.png', // 578x408，34 列 x 24 行，16px，间距 1px
  };

  const IMG = Object.create(null);
  let ready = false;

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
              console.warn('[kenney-pack] 素材缺失：' + FILES[k]);
              res();
            };
            im.src = resolve(BASE + 'assets/' + FILES[k]);
          })
      )
    ).then(() => {
      ready = !keys.some((k) => !IMG[k]);
      if (!ready) console.warn('[kenney-pack] 部分素材未加载，暖木童话主题将不可用');
    });
  }

  /* 字体：Kenney Pixel（拉丁/数字）+ Ark Pixel（中文）。都用 24px 渲染 = 整数 2 倍 */
  function loadFontFace(family, url) {
    window.__ff = window.__ff || {};
    if (window.__ff[family]) return Promise.resolve();
    if (!window.FontFace || !document.fonts) return Promise.resolve();
    try {
      const f = new FontFace(family, 'url(' + url + ')');
      return f
        .load()
        .then((ff) => {
          document.fonts.add(ff);
          window.__ff[family] = true;
        })
        .catch(() => {});
    } catch (e) {
      return Promise.resolve();
    }
  }
  function loadFonts() {
    return Promise.all([
      loadFontFace('KenneyPixel', resolve(BASE + 'assets/font/KenneyPixel.ttf')),
      loadFontFace('ArkPixel', resolve(BASE + 'assets/font/ark-pixel-12px-zh_hans.ttf')),
    ]);
  }

  const KFONT = 'KenneyPixel, ArkPixel, "Microsoft YaHei", sans-serif';
  /* 中英混排专用：KenneyPixel 只有拉丁字形，一旦字符串里出现非 ASCII 字符，Chromium 会逐字回退到
   * ArkPixel，但字距仍按 KenneyPixel 的窄 advance 计算 —— 结果就是「0分」「-20%」这类交界处挤成一团。
   * 所以含非 ASCII 的文本整串都走 ArkPixel，保证测量宽度与实际绘制一致。 */
  const KFONT_MIX = 'ArkPixel, "Microsoft YaHei", sans-serif';
  const NON_ASCII = /[^\x00-\x7F]/;
  function kfont(s, size) {
    return (size || 24) + 'px ' + (NON_ASCII.test(String(s)) ? KFONT_MIX : KFONT);
  }

  /* 折行：UI.wrap 是逐字符硬切，会把「-22%」「0/3」「Lv.1」这类 ASCII 串从中间劈开
   * （实测「冲刺冷却 -22%」被切成「-2」+「2%」）。这里把连续 ASCII 当作不可拆的整体，
   * 再做一次末行平衡，避免最后一行只剩一两个字。 */
  const NO_HEAD = '，。！？、；：」』）》…,.!?;:';
  const TOKENS = /[\x00-\x7F]+|\s+|[^\x00-\x7F]/g;
  let _wctx = null;
  function rawWrap(text, font, maxW) {
    if (!_wctx) _wctx = document.createElement('canvas').getContext('2d');
    _wctx.font = font;
    const lines = [];
    let cur = '';
    for (const tk of String(text).match(TOKENS) || []) {
      if (tk === '\n') { lines.push(cur); cur = ''; continue; }
      const test = cur + tk;
      if (cur.length && _wctx.measureText(test).width > maxW) {
        // 避头：标点不许落在行首，宁可让上一行略微超宽
        if (tk.length === 1 && NO_HEAD.indexOf(tk) >= 0) { cur = test; continue; }
        lines.push(cur);
        cur = tk.trim() === '' && tk.length === 1 ? '' : tk;
      } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function kwrap(text, font, maxW) {
    const lines = rawWrap(text, font, maxW);
    if (lines.length < 2) return lines;
    const vis = (s) => s.replace(/\s/g, '').length;
    if (vis(lines[lines.length - 1]) >= 3) return lines;
    for (let w = maxW - 8; w > maxW * 0.55; w -= 8) {
      const l2 = rawWrap(text, font, w);
      if (l2.length === lines.length && vis(l2[l2.length - 1]) >= 3) return l2;
    }
    return lines;
  }

  /* ---------------- 通用绘制工具 ---------------- */
  const K = 2; // 16px 素材 → 屏幕 32px（与 TS 一致）

  /* 瓦片源坐标：Kenney 瓦片图统一 16px + 1px 间距 */
  function tsrc(id, cols) {
    const c = id % cols, r = (id / cols) | 0;
    return [c * 17, r * 17];
  }

  /* 以左上角为锚点画一格 */
  function tile(ctx, img, id, dx, dy, k, cols) {
    if (!img) return;
    const s = tsrc(id, cols || 12);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, s[0], s[1], 16, 16, Math.round(dx), Math.round(dy), 16 * (k || K), 16 * (k || K));
  }

  /* 以底边中心为锚点画一格 */
  function tileFoot(ctx, img, id, fx, fy, k, flip, cols) {
    if (!img) return;
    const s = tsrc(id, cols || 12);
    const kk = k || K, dw = 16 * kk, dh = 16 * kk;
    ctx.save();
    ctx.translate(Math.round(fx), Math.round(fy));
    if (flip) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, s[0], s[1], 16, 16, Math.round(-dw / 2), Math.round(-dh), dw, dh);
    ctx.restore();
  }

  /* ---------------- 角色：静态精灵 + 程序化动画 ----------------
   * Kenney Tiny Dungeon 的角色只有正面单帧，没有行走动画。
   * 这里用「跳跃式行走 + 落地压扁」的程序化动画来补，
   * 保持像素对齐（不做旋转 / 亚像素位移）。 */
  function actor(ctx, img, id, x, y, t, o) {
    if (!img) return;
    o = o || {};
    const k = (o.scale || 1) * K;
    const mv = !!o.moving;
    const seed = o.seed || 0;
    const ph = t * (mv ? 11 : 2.2) + seed;
    const air = mv ? Math.abs(Math.sin(ph)) : 0; // 0 落地 1 腾空
    const hop = Math.round(air * 3);
    const sq = o.sq || 0; // 受击压扁 0..1
    const sx = (1 - air * 0.06) * (1 + sq * 0.2);
    const sy = (1 + air * 0.08) * (1 - sq * 0.18);
    const flip = (o.faceX || 0) < -0.1;
    const ks = k / K;
    // 地面影子
    ctx.fillStyle = 'rgba(24,14,8,.30)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y) - 1, Math.round(9 * ks * (1 - air * 0.22)), Math.round(3 * ks), 0, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y) - hop);
    ctx.scale((flip ? -1 : 1) * sx, sy);
    ctx.imageSmoothingEnabled = false;
    const s = tsrc(id, 12);
    ctx.drawImage(img, s[0], s[1], 16, 16, Math.round(-8 * k), Math.round(-16 * k), Math.round(16 * k), Math.round(16 * k));
    ctx.restore();
  }

  /* 飞行怪：悬停 + 翅膀扑动（横向压缩） */
  function flyer(ctx, img, id, x, y, t, o) {
    if (!img) return;
    o = o || {};
    const k = (o.scale || 1) * K;
    const seed = o.seed || 0;
    const bob = Math.round(Math.sin(t * 3.4 + seed) * 3);
    const flap = 0.82 + 0.18 * Math.abs(Math.sin(t * 13 + seed));
    const ks = k / K;
    ctx.fillStyle = 'rgba(24,14,8,.22)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y) + 2, Math.round(8 * ks), Math.round(2.5 * ks), 0, 0, TAU);
    ctx.fill();
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y) - Math.round(14 * ks) + bob);
    ctx.scale(flap, 1);
    ctx.imageSmoothingEnabled = false;
    const s = tsrc(id, 12);
    ctx.drawImage(img, s[0], s[1], 16, 16, Math.round(-8 * k), Math.round(-8 * k), Math.round(16 * k), Math.round(16 * k));
    ctx.restore();
  }

  /* 手提灯（程序化，Kenney 平涂风格） */
  function miniLantern(ctx, x, y, lit, t) {
    x = Math.round(x);
    y = Math.round(y);
    ctx.fillStyle = '#3a2414';
    ctx.fillRect(x - 1, y - 12, 2, 4);
    ctx.fillRect(x - 6, y - 8, 12, 2);
    ctx.fillStyle = lit ? '#ffd23f' : '#6b5a48';
    ctx.fillRect(x - 5, y - 6, 10, 10);
    if (lit) {
      ctx.fillStyle = '#fff8d0';
      ctx.fillRect(x - 3, y - 4, 6, 6);
    }
    ctx.fillStyle = '#3a2414';
    ctx.fillRect(x - 6, y + 4, 12, 2);
    if (lit) {
      const fl = 1 + Math.sin(t * 11) * 0.08;
      const g = ctx.createRadialGradient(x, y - 1, 1, x, y - 1, 17 * fl);
      g.addColorStop(0, 'rgba(255,226,120,.85)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y - 1, 17 * fl, 0, TAU);
      ctx.fill();
    }
  }

  /* 程序化像素猫（Kenney 全家桶没有猫） */
  function knCat(ctx, x, y, t, o) {
    o = o || {};
    const dir = o.dir || 1;
    const mv = !!o.moving;
    const ph = t * (mv ? 12 : 2.4);
    const hop = mv ? Math.round(Math.abs(Math.sin(ph)) * 3) : 0;
    const tail = Math.round(Math.sin(t * (mv ? 12 : 3)));
    const S = 2;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y) - hop);
    ctx.scale(dir < 0 ? -1 : 1, 1);
    ctx.fillStyle = 'rgba(24,14,8,.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 2.5, 0, 0, TAU);
    ctx.fill();
    const P = (px, py, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(px * S, py * S, w * S, h * S);
    };
    const OR = '#f29b45', DK = '#d97b2b', LT = '#f8be7c', CR = '#fff1d6', BK = '#2b1a10';
    /* 尺寸：原版 26×25 美术像素（屏幕 52×50），比主角还大。先缩到 20×19（屏幕 40×38），
     * 实测仍然偏大，再缩到 18×17（屏幕 36×34），与经典像素包保持同一套造型，只有配色不同。 */
    // 尾巴（在身后）
    P(-8, -6 + tail, 2, 2, DK);
    P(-10, -9 + tail, 2, 3, OR);
    P(-10, -11 + tail, 2, 2, LT);
    // 身体
    P(-7, -6, 12, 5, OR);
    P(-7, -2, 12, 1, DK);
    // 腿
    if (mv) {
      const l = Math.round(Math.sin(ph) * 1.5);
      P(-6, -1 + l, 2, 2, DK);
      P(2, -1 - l, 2, 2, DK);
    } else {
      P(-6, -1, 2, 2, DK);
      P(2, -1, 2, 2, DK);
    }
    // 头
    P(-1, -13, 8, 7, LT);
    P(-1, -7, 8, 1, OR);
    // 耳
    P(-1, -15, 2, 2, OR);
    P(5, -15, 2, 2, OR);
    P(0, -14, 1, 1, '#f7c9a0');
    P(5, -14, 1, 1, '#f7c9a0');
    // 脸
    P(1, -11, 2, 2, BK);
    P(4, -11, 2, 2, BK);
    P(2, -10, 1, 1, '#ffffff');
    P(5, -10, 1, 1, '#ffffff');
    P(2, -8, 3, 1, CR);
    P(3, -9, 1, 1, '#e86a6a');
    ctx.restore();
  }

  /* ---------------- STYLE_IMPL.kenney ---------------- */
  const CHAR_ID = { player: 88, granny: 100, watch: 96, traveler: 85, keeper: 121 };

  const KENNEY_IMPL = {
    humanoid(ctx, x, y, id, t, o) {
      const c = typeof CHARS !== 'undefined' && CHARS[id];
      const s = (c && c.scale ? c.scale : 1) * (o && o.scaleMul ? o.scaleMul : 1);
      const tid = CHAR_ID[id] || 88;
      if (c && c.ghost) {
        // 灯塔看守：幽灵体，半透明 + 上下浮动
        ctx.save();
        ctx.globalAlpha = 0.82;
        actor(ctx, IMG.dungeon, tid, x, y + Math.round(Math.sin(t * 2) * 3) - 4, t, Object.assign({}, o, { scale: s }));
        ctx.restore();
      } else {
        actor(ctx, IMG.dungeon, tid, x, y, t, Object.assign({}, o, { scale: s }));
      }
    },

    player(ctx, x, y, p, t) {
      const fx = p.faceX || 0;
      const flip = fx < -0.1;
      actor(ctx, IMG.dungeon, 88, x, y, t, { faceX: fx, faceY: p.faceY, moving: p.moving, seed: 1.3, scale: 1 });
      miniLantern(ctx, x + (flip ? -15 : 15), y - 14, p.lit !== false, t);
    },

    cat(ctx, x, y, t, o) {
      knCat(ctx, x, y, t, o);
    },

    moth(ctx, x, y, t, o) {
      flyer(ctx, IMG.dungeon, 120, x, y, t, o); // 蝙蝠
    },

    blob(ctx, x, y, t, o) {
      o = o || {};
      const k = K;
      const seed = o.seed || 0;
      const ph = t * 5.2 + seed;
      const air = Math.abs(Math.sin(ph));
      const sq = o.sq || 0;
      ctx.fillStyle = 'rgba(24,14,8,.26)';
      ctx.beginPath();
      ctx.ellipse(Math.round(x), Math.round(y) - 1, Math.round(9 * (1 - air * 0.2)), 3, 0, 0, TAU);
      ctx.fill();
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y) - Math.round(air * 4));
      ctx.scale((1 - air * 0.1) * (1 + sq * 0.24), (1 + air * 0.14) * (1 - sq * 0.2));
      ctx.imageSmoothingEnabled = false;
      const s = tsrc(108, 12);
      ctx.drawImage(IMG.dungeon, s[0], s[1], 16, 16, -8 * k, -16 * k, 16 * k, 16 * k);
      ctx.restore();
    },

    spitter(ctx, x, y, t, o) {
      o = o || {};
      const open = o.open || 0;
      const k = open > 0.5 ? K * 1.18 : K;
      actor(ctx, IMG.dungeon, 123, x, y, t, { seed: o.seed, moving: open <= 0.5, scale: k / K });
      if (open > 0.5) {
        // 蓄力时在口部叠一团亮光
        const fl = 1 + Math.sin(t * 20) * 0.15;
        const g = ctx.createRadialGradient(x, y - 14, 1, x, y - 14, 12 * fl);
        g.addColorStop(0, 'rgba(255,140,90,.9)');
        g.addColorStop(1, 'rgba(255,90,60,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y - 14, 12 * fl, 0, TAU);
        ctx.fill();
      }
    },

    boss(ctx, x, y, t, o) {
      o = o || {};
      const stun = o.stun || 0;
      const S = 4; // 16px 素材 × 4 = 64px
      const bob = Math.round(Math.sin(t * 2.2) * 5);
      const flap = Math.sin(t * (stun ? 3 : 7));
      const cy = y + 14 + bob;
      ctx.save();
      // 冷光
      const g = ctx.createRadialGradient(x, cy - 34, 6, x, cy - 34, 92);
      g.addColorStop(0, stun ? 'rgba(170,160,190,.40)' : 'rgba(200,130,255,.42)');
      g.addColorStop(1, 'rgba(120,60,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, cy - 34, 92, 0, TAU);
      ctx.fill();
      // 程序化大翅膀（像素三角），让 Boss 体量感足够
      ctx.fillStyle = stun ? '#4a3a5c' : '#5a2f6e';
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 6; i++) {
          const w = 58 - i * 8;
          const wy = cy - 62 + i * 12 + Math.round(flap * 5 * (side > 0 ? 1 : -1) * (i / 6));
          ctx.fillRect(Math.round(x + side * 18), wy, side * Math.round(w * (0.7 + 0.3 * Math.abs(flap))), 12);
        }
      }
      ctx.fillStyle = stun ? '#6a5a7c' : '#8a4aa0';
      for (let side = -1; side <= 1; side += 2) {
        for (let i = 0; i < 4; i++) {
          const w = 40 - i * 8;
          const wy = cy - 56 + i * 12 + Math.round(flap * 4 * (side > 0 ? 1 : -1) * (i / 4));
          ctx.fillRect(Math.round(x + side * 18), wy, side * Math.round(w * (0.7 + 0.3 * Math.abs(flap))), 8);
        }
      }
      // 身体
      ctx.imageSmoothingEnabled = false;
      const s = tsrc(124, 12);
      const dw = 16 * S, dh = 16 * S;
      ctx.drawImage(IMG.dungeon, s[0], s[1], 16, 16, Math.round(x - dw / 2), Math.round(cy - dh), dw, dh);
      ctx.restore();
    },
  };

  /* ---------------- STYLE_TOK.kenney ---------------- */
  const KENNEY_TOK = {
    ink: '#fff1d6',
    body: '#ecd6b0',
    dim: 'rgba(236,214,176,.72)',
    accent: '#ffd23f',
    badge: '#6b4423',
    badgeInk: '#fff1d6',
  };
  const DARK_INK = '#4a2f1c'; // 浅色面板上的文字

  /* ---------------- STYLE_UI.kenney ---------------- */
  const UIIMG = Object.create(null);
  const UIFILES = {
    brown: 'ancient_brown.png',
    brown_inlay: 'ancient_brown_inlay.png',
    brown_pressed: 'ancient_brown_pressed.png',
    tan: 'ancient_tan.png',
    tan_inlay: 'ancient_tan_inlay.png',
    grey: 'ancient_grey.png',
    white: 'ancient_white.png',
    yellow: 'colored_yellow.png',
    red: 'colored_red.png',
    blue: 'colored_blue.png',
    green: 'colored_green.png',
    outline_yellow: 'outline_yellow.png',
    space: 'space.png',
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
            im.onerror = () => {
              console.warn('[kenney-pack] UI 素材缺失：' + UIFILES[k]);
              res();
            };
            im.src = resolve(BASE + 'assets/ui/' + UIFILES[k]);
          })
      )
    );
  }

  /* 九宫格：边与心用「平铺」而不是拉伸，避免像素装饰被拉歪 */
  function nine(ctx, img, x, y, w, h, b, k) {
    if (!img) return;
    b = b || 8;
    k = k || K;
    const iw = img.width, ih = img.height;
    const X = Math.round(x), Y = Math.round(y), Wd = Math.round(w), Hd = Math.round(h);
    const L = b * k, T = b * k, R = b * k, B = b * k;
    const ew = iw - b * 2, eh = ih - b * 2;
    const mw = Wd - L - R, mh = Hd - T - B;
    if (mw < 0 || mh < 0) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, b, b, X, Y, L, T);
    ctx.drawImage(img, iw - b, 0, b, b, X + Wd - R, Y, R, T);
    ctx.drawImage(img, 0, ih - b, b, b, X, Y + Hd - B, L, B);
    ctx.drawImage(img, iw - b, ih - b, b, b, X + Wd - R, Y + Hd - B, R, B);
    ctx.save();
    ctx.beginPath();
    ctx.rect(X + L, Y, mw, Hd);
    ctx.clip();
    for (let px = 0; px < mw; px += ew * k) {
      ctx.drawImage(img, b, 0, ew, b, X + L + px, Y, ew * k, T);
      ctx.drawImage(img, b, ih - b, ew, b, X + L + px, Y + Hd - B, ew * k, B);
      for (let py = 0; py < mh; py += eh * k) ctx.drawImage(img, b, b, ew, eh, X + L + px, Y + T + py, ew * k, eh * k);
    }
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(X, Y + T, Wd, mh);
    ctx.clip();
    for (let py = 0; py < mh; py += eh * k) {
      ctx.drawImage(img, 0, b, b, eh, X, Y + T + py, L, eh * k);
      ctx.drawImage(img, iw - b, b, b, eh, X + Wd - R, Y + T + py, R, eh * k);
    }
    ctx.restore();
  }

  /* 文本：像素字体 + 2px 投影（浅色面板上的深色字要传浅色投影，否则会糊成一团） */
  function ktext(ctx, s, x, y, color, size, align, shadow) {
    ctx.font = kfont(s, size);
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = shadow || 'rgba(40,22,10,.85)';
    ctx.fillText(s, Math.round(x) + 2, Math.round(y) + 2);
    ctx.fillStyle = color || KENNEY_TOK.ink;
    ctx.fillText(s, Math.round(x), Math.round(y));
  }
  const LIGHT_SHADOW = 'rgba(255,248,225,.8)';

  /* 血条 / 经验条：Kenney 平涂风格（深框 + 纯色 + 顶部高光） */
  function bar(ctx, x, y, w, h, k, col, hi, lo) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    ctx.fillStyle = '#2b1a10';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = '#1c110a';
    ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
    const fw = Math.round((w - 8) * clamp(k, 0, 1));
    if (fw > 0) {
      const ih = h - 8;
      const hh = Math.max(2, Math.round(ih * 0.32));
      const lh = Math.max(2, Math.round(ih * 0.22));
      ctx.fillStyle = col;
      ctx.fillRect(x + 4, y + 4, fw, ih);
      ctx.fillStyle = hi;
      ctx.fillRect(x + 4, y + 4, fw, hh);
      ctx.fillStyle = lo;
      ctx.fillRect(x + 4, y + 4 + ih - lh, fw, lh);
    }
  }

  /* 余烬图标（程序化小火焰） */
  function emberIcon(ctx, x, y) {
    x = Math.round(x);
    y = Math.round(y);
    ctx.fillStyle = '#3a2414';
    ctx.fillRect(x - 1, y - 9, 2, 3);
    ctx.fillStyle = '#ff8a3c';
    ctx.fillRect(x - 5, y - 6, 10, 10);
    ctx.fillRect(x - 3, y - 9, 6, 3);
    ctx.fillRect(x - 1, y - 12, 2, 3);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(x - 3, y - 4, 6, 7);
    ctx.fillStyle = '#fff8d0';
    ctx.fillRect(x - 1, y - 2, 2, 4);
  }

  /* 按键提示：Kenney Input Prompts（34 列 x 24 行） */
  const KEY_ID = { esc: 17, w: 86, a: 120, s: 121, d: 122, e: 87, j: 126, k: 127, enter: 134, q: 85 };
  function keyCap(ctx, name, x, y, k) {
    const id = KEY_ID[name];
    if (id === undefined || !IMG.prompts) return false;
    const c = id % 34, r = (id / 34) | 0;
    const kk = k || 2;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(IMG.prompts, c * 17, r * 17, 16, 16, Math.round(x), Math.round(y), 16 * kk, 16 * kk);
    return true;
  }

  const KENNEY_UI = {
    panel(ctx, x, y, w, h, o) {
      nine(ctx, UIIMG.brown, x, y, w, h, 8);
      if (o && o.hot) {
        ctx.strokeStyle = 'rgba(255,210,63,.95)';
        ctx.lineWidth = 3;
        ctx.strokeRect(Math.round(x) + 5, Math.round(y) + 5, Math.round(w) - 10, Math.round(h) - 10);
      }
    },

    hud(ctx, t) {
      const p = Game.player;
      const ratio = p.oilRatio;
      const x = 12, y = 10, w = 304, h = 116;
      nine(ctx, UIIMG.brown, x, y, w, h, 8);

      // 头像框（浅色）+ 角色半身
      const fsz = 76, fx = x + 18, fy = y + 18;
      nine(ctx, UIIMG.tan, fx, fy, fsz, fsz, 8);
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx + 16, fy + 16, fsz - 32, fsz - 32);
      ctx.clip();
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(fx + 16, fy + 16, fsz - 32, fsz - 32);
      actor(ctx, IMG.dungeon, 88, fx + fsz / 2, fy + fsz - 6, t, { faceX: 0, faceY: 1, moving: false, scale: 1.9 });
      ctx.restore();

      const tx = x + 108;
      // 第一行：灯油数值
      ktext(ctx, '灯油', tx, y + 44, KENNEY_TOK.body, 20);
      ktext(ctx, Math.ceil(p.oil) + ' / ' + p.maxOil, tx + 52, y + 46, ratio < 0.25 ? '#ff9a8a' : KENNEY_TOK.accent, 24);
      // 第二行：灯油条
      bar(ctx, tx, y + 54, 176, 22, ratio, '#f2a33a', '#ffd98a', '#c9741e');
      // 第三行：等级 + 经验条 + 余烬
      ktext(ctx, 'Lv.' + p.level, tx, y + 96, KENNEY_TOK.ink, 18);
      bar(ctx, tx + 52, y + 80, 58, 16, clamp(p.xp / p.xpNeed(), 0, 1), '#4aa3e8', '#9ad4ff', '#2c72b8');
      emberIcon(ctx, x + w - 78, y + 88);
      ktext(ctx, String(Save.stats.embers), x + w - 22, y + 96, KENNEY_TOK.accent, 20, 'right');
    },

    quest(ctx, t) {
      const q = Game.quest;
      if (!q) return;
      const w = 286, x = W - w - 12, y = 10;
      const lines = q._kn || (q._kn = kwrap(q.text, kfont(q.text, 20), w - 52));
      const h = 54 + lines.length * 28 + (q.prog ? 26 : 0);
      nine(ctx, UIIMG.brown, x, y, w, h, 8);
      // 任务图标：路牌
      if (IMG.town) tile(ctx, IMG.town, 83, x + 18, y + 16, 2);
      ktext(ctx, q.title, x + 56, y + 42, KENNEY_TOK.accent, 22);
      for (let i = 0; i < lines.length; i++) ktext(ctx, lines[i], x + 24, y + 72 + i * 28, KENNEY_TOK.ink, 20);
      if (q.prog) ktext(ctx, q.prog(), x + 24, y + 72 + lines.length * 28, '#8fe0a0', 20);
    },

    dialogue(ctx, t) {
      const d = Game.dlg;
      if (!d) return;
      const line = d.lines[d.i];
      const w = 896, h = 156, x = (W - w) / 2, y = H - h - 16;
      nine(ctx, UIIMG.brown, x, y, w, h, 8);

      // 头像
      const fsz = 108, fx = x + 22, fy = y + 24;
      nine(ctx, UIIMG.tan, fx, fy, fsz, fsz, 8);
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx + 16, fy + 16, fsz - 32, fsz - 32);
      ctx.clip();
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(fx + 16, fy + 16, fsz - 32, fsz - 32);
      if (line.p === 'cat') knCat(ctx, fx + fsz / 2, fy + fsz - 12, t, { dir: 1 });
      else if (line.p === 'sign') {
        if (IMG.town) tileFoot(ctx, IMG.town, 83, fx + fsz / 2, fy + fsz - 12, 3);
      } else {
        actor(ctx, IMG.dungeon, CHAR_ID[line.p] || 88, fx + fsz / 2, fy + fsz - 8, t, { faceX: 0, faceY: 1, moving: false, scale: 2.6 });
      }
      ctx.restore();

      // 名牌：浅色横幅 + 深色字（浅色投影，避免深字配深影糊成一团）
      const nx = x + 148, ny = y + 16;
      ctx.font = kfont(line.name, 24);
      const nw = Math.ceil(ctx.measureText(line.name).width) + 52;
      nine(ctx, UIIMG.tan, nx, ny, nw, 40, 8);
      ktext(ctx, line.name, nx + 26, ny + 28, DARK_INK, 24, 'left', LIGHT_SHADOW);

      // 正文（打字机）
      const tx = nx + 6, ty = ny + 68;
      const maxW = w - (nx - x) - 60;
      if (!line._knWrap) line._knWrap = kwrap(line.text || '', kfont(line.text || '', 24), maxW);
      let left = Math.floor(d.shown);
      for (let i = 0; i < line._knWrap.length; i++) {
        const s = line._knWrap[i];
        if (left <= 0) break;
        ktext(ctx, left >= s.length ? s : s.substr(0, left), tx, ty + i * 32, KENNEY_TOK.ink, 24);
        left -= s.length;
      }

      // 选项
      UI.choiceRects = [];
      if (line.choices && d.done) {
        const n = line.choices.length;
        const cw = 264, ch = 42;
        for (let i = 0; i < n; i++) {
          const cx = x + w - cw - 22, cy = y - 14 - (n - i) * (ch + 10);
          const sel = d.sel === i;
          nine(ctx, sel ? UIIMG.yellow : UIIMG.brown_pressed, cx, cy, cw, ch, 8);
          ktext(ctx, (sel ? '▶ ' : '　') + line.choices[i], cx + 18, cy + 29, sel ? DARK_INK : KENNEY_TOK.body, 22, 'left', sel ? LIGHT_SHADOW : undefined);
          UI.choiceRects.push({ x: cx, y: cy, w: cw, h: ch, i });
        }
      } else if (d.done) {
        // 继续箭头（像素三角，上下跳动）
        const bob = Math.round(Math.sin(t * 6.6) * 2);
        ctx.fillStyle = KENNEY_TOK.accent;
        const ax = x + w - 54, ay = y + h - 36 + bob;
        ctx.fillRect(ax, ay, 16, 4);
        ctx.fillRect(ax + 2, ay + 4, 12, 4);
        ctx.fillRect(ax + 4, ay + 8, 8, 4);
        ctx.fillRect(ax + 6, ay + 12, 4, 4);
      }
      // 按键提示
      if (!keyCap(ctx, 'e', x + w - 138, y + h - 44, 2)) {
        ctx.fillStyle = KENNEY_TOK.accent;
        ctx.fillRect(x + w - 134, y + h - 40, 28, 28);
      }
      ktext(ctx, '继续', x + w - 94, y + h - 20, 'rgba(236,214,176,.8)', 18);
    },

    prompt(ctx, x, y, label, t) {
      const bob = Math.round(Math.sin(t * 5) * 2);
      ctx.font = kfont(label, 22);
      const tw = Math.ceil(ctx.measureText(label).width);
      const w = tw + 84, h = 48;
      const px = clamp(x - w / 2, 6, W - w - 6), py = y - 36 + bob;
      nine(ctx, UIIMG.brown, px, py, w, h, 8);
      if (!keyCap(ctx, 'e', px + 14, py + 8, 2)) {
        ctx.fillStyle = KENNEY_TOK.accent;
        ctx.fillRect(px + 16, py + 10, 26, 26);
      }
      ktext(ctx, label, px + 56, py + 32, KENNEY_TOK.ink, 22);
    },

    bossBar(ctx, b, t) {
      const w = 460, x = (W - w) / 2, y = H - 76;
      const veil = b.veil;
      const ph = veil ? 96 : 74;
      nine(ctx, UIIMG.brown, x - 22, y - 42, w + 44, ph, 8);
      ktext(ctx, '蚀灯蛾后', W / 2, y - 14, veil ? '#e0b8ff' : KENNEY_TOK.accent, 24, 'center');
      bar(ctx, x, y, w, 24, clamp(b.hp / b.maxHp, 0, 1), veil ? '#6a8ae8' : '#e8483c', veil ? '#a8c0ff' : '#ff9a8a', veil ? '#3c58b0' : '#a8281e');
      if (veil) ktext(ctx, '暗幕庇护 · 点亮灯柱破除', W / 2, y + 44, '#e0b8ff', 18, 'center');
    },

    toast(ctx, tt, y) {
      ctx.font = kfont(tt.text, 22);
      const tw = Math.ceil(ctx.measureText(tt.text).width);
      const w = tw + 52, x = (W - w) / 2;
      nine(ctx, UIIMG.brown_inlay, x, y - 22, w, 44, 8);
      ktext(ctx, tt.text, W / 2, y + 8, tt.color === '#f3e6c9' ? KENNEY_TOK.ink : tt.color, 22, 'center');
    },
  };

  /* ---------------- 注册 ---------------- */
  function register() {
    if (typeof STYLE_IMPL === 'undefined' || typeof STYLE_UI === 'undefined') {
      console.warn('[kenney-pack] 未找到 STYLE_IMPL / STYLE_UI，请确认 kenney.js 放在 style-ui.js 之后');
      return false;
    }
    STYLE_IMPL.kenney = KENNEY_IMPL;
    STYLE_UI.kenney = KENNEY_UI;
    if (typeof STYLE_TOK !== 'undefined') STYLE_TOK.kenney = KENNEY_TOK;
    if (typeof STYLE !== 'undefined' && STYLE.label) STYLE.label.kenney = '暖木童话';
    return true;
  }

  BOOT.wait.push(loadAll(), loadFonts(), loadUI());
  BOOT.register.push(register);
  try {
    /* URL ?theme=kenney 强制；打包成单文件时也可用 window.__DEFAULT_STYLE 指定默认主题。
     * 必须在 boot 时再强制一次：style-ui.js 读 localStorage 时本包还没注册。 */
    (function () {
      let q = null;
      try { q = new URLSearchParams(location.search).get('theme'); } catch (e) {}
      if (q === 'kenney' || (!q && window.__DEFAULT_STYLE === 'kenney')) BOOT.force.push('kenney');
    })();
  } catch (e) {}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookBoot);
  else hookBoot();

  window.KenneyPack = {
    IMG, UIIMG, K, KFONT, KFONT_MIX, kfont, kwrap, DARK_INK, LIGHT_SHADOW, TOK: KENNEY_TOK, CHAR_ID, KEY_ID,
    tsrc, tile, tileFoot, actor, flyer, knCat, miniLantern, nine, ktext, bar, emberIcon, keyCap,
    ready: () => ready,
  };
})();
