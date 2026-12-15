'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — classic-pack/classic.js
 * 「经典像素」美术包：JRPG 像素素材 + 真帧动画怪物 + 专业 RPG UI 套件
 *
 * 接入方式（一步）：
 *   在 index.html 里、style-ui.js 之后、game.js 之前加三行
 *     <script src="classic-pack/classic.js"></script>
 *     <script src="classic-pack/scene.js"></script>
 *     <script src="classic-pack/screens.js"></script>
 *   然后用  ?theme=classic  打开，或标题界面按 T 切换。
 *
 * 与方案 A（暗夜像素）/ 方案 B（暖木童话）的最大差别：
 *   1. 主角有真正的 4 方向行走 + 攻击帧动画（不是程序化抖动）
 *   2. 怪物有真正的 4 方向 × 5 动画（idle / walk|fly / attack / hurt / death）
 *   3. UI 是一整套专业 RPG 套件（九宫格木/石/羊皮纸面板、对话框、名牌、
 *      头像框、血条、4 态按钮、物品槽、光标、96 个图标）
 *
 * 像素密度规则：全包统一「1 个美术像素 = 2 个屏幕像素」。
 *   瓦片 16px → 2× = 32px（= TS）
 *   主角 32px 帧 → 2×
 *   NPC 16px 帧 → 2×
 *   怪物 64px cell（素材本身 artPixel=2）→ 1×
 *   树 / 石 / 灌木 / UI / 图标 → 2×
 *   唯一例外：Boss 用 2× 放大（体量需要），会有轻微 mixel。
 *
 * 素材来源与授权：
 *   ansimuz  Tiny RPG Forest      —— 主角 / 森林瓦片 / 物件（OGA，自定义免费许可）
 *   ansimuz  Tiny RPG Town        —— NPC / 城镇瓦片 / 植被（itch，自定义免费许可）
 *   Cole Foster Monster Anim Pack —— 怪物（CC0 1.0）
 *   Cole Foster Hearthmark RPG UI —— 界面 + 图标（CC0 1.0）
 *   Ark Pixel 12px                —— 中文（SIL OFL 1.1）
 * ============================================================ */

(function () {
  const BASE = (function () {
    const s = document.currentScript;
    if (s && s.src) return s.src.replace(/[^/]*$/, '');
    return 'classic-pack/';
  })();

  /* 打包成单文件时，素材以 data URI 放在 window.__ASSET_MAP 里，键就是 BASE + 相对路径。
   * 开发时没有这张表，原样返回，行为完全不变。 */
  function resolve(p) {
    const m = window.__ASSET_MAP;
    return m && m[p] ? m[p] : p;
  }

  /* ---------------- 统一启动钩子（多个美术包可叠加） ----------------
   * 与 pixel-pack / kenney-pack 里的实现完全相同（各自内联一份，保证单包可独立搬运）。
   * 先加载的包在内层、后加载的包在外层；主题不匹配时逐层回退。 */
  const BOOT = (window.__artBoot = window.__artBoot || { wait: [], mounts: [], register: [], force: [] });
  window.__pxBoot = window.__pxBoot || BOOT;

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
    // 主角（ansimuz tiny-rpg-forest，32x32 帧）
    hIdleF: 'hero/idle-front.png',
    hIdleB: 'hero/idle-back.png',
    hIdleS: 'hero/idle-side.png',
    hWalkF: 'hero/walk-front.png',
    hWalkB: 'hero/walk-back.png',
    hWalkS: 'hero/walk-side.png',
    hAtkF: 'hero/atk-front.png',
    hAtkB: 'hero/atk-back.png',
    hAtkS: 'hero/atk-side.png',
    // NPC（ansimuz tiny-rpg-town，48x64 = 3 列 x 4 行 16x16）
    npc: 'npc/npc.png',
    townhero: 'npc/townhero.png',
    // 怪物（Cole Foster monster-anim-pack，64x64 cell，4 方向 x 5 动画）
    bat: 'mon/bat_night.png',
    slime: 'mon/slime_ember.png',
    gob: 'mon/goblin_archer_forest.png',
    ghost: 'mon/ghost_shade.png',
    beetle: 'mon/stag_beetle_amethyst.png',
    // 场景瓦片（16px，无间距）
    ft: 'env/forest-tiles.png', // 544x512 = 34 列 x 32 行
    tt: 'env/town-tiles.png', // 352x288 = 22 列 x 18 行
    // 物件（ansimuz）
    treeO: 'env/tree-orange.png',
    treeP: 'env/tree-pink.png',
    treeD: 'env/tree-dried.png',
    rock: 'env/rock.png',
    rockM: 'env/rock-monument.png',
    bush: 'env/bush.png',
    bushT: 'env/bush-tall.png',
    sign: 'env/sign.png',
    trunk: 'env/trunk.png',
    b1: 'env/bush-1.png',
    b2: 'env/bush-2.png',
    b3: 'env/bush-3.png',
    p1: 'env/plant-1.png',
    p2: 'env/plant-2.png',
    p3: 'env/plant-3.png',
    // 特效 / 拾取物
    coin: 'fx/coin.png',
    gem: 'fx/gem.png',
    death: 'fx/enemy-death.png',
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
              console.warn('[classic-pack] 素材缺失：' + FILES[k]);
              res();
            };
            im.src = resolve(BASE + 'assets/' + FILES[k]);
          })
      )
    ).then(() => {
      ready = !keys.some((k) => !IMG[k]);
      if (!ready) console.warn('[classic-pack] 部分素材未加载，经典像素主题将不可用');
    });
  }

  /* 字体：方舟像素 12px（中文 + 拉丁），24px 渲染 = 整数 2 倍 */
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
    return loadFontFace('ArkPixel', resolve(BASE + 'assets/font/ark-pixel-12px-zh_hans.ttf'));
  }

  const CFONT = 'ArkPixel, "Microsoft YaHei", sans-serif';

  /* ---------------- 通用绘制工具 ---------------- */
  const K = 2; // 1 美术像素 = 2 屏幕像素

  /* 瓦片源坐标：两套瓦片图都是 16px、无间距 */
  function tsrc(id, cols) {
    return [(id % cols) * 16, ((id / cols) | 0) * 16];
  }

  /* 以左上角为锚点画一格 */
  function tile(ctx, img, id, dx, dy, k, cols) {
    if (!img) return;
    const s = tsrc(id, cols || 34);
    const kk = k || K;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, s[0], s[1], 16, 16, Math.round(dx), Math.round(dy), 16 * kk, 16 * kk);
  }

  /* 以底边中心为锚点画一格 */
  function tileFoot(ctx, img, id, fx, fy, k, flip, cols) {
    if (!img) return;
    const s = tsrc(id, cols || 34);
    const kk = k || K, dw = 16 * kk, dh = 16 * kk;
    ctx.save();
    ctx.translate(Math.round(fx), Math.round(fy));
    if (flip) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, s[0], s[1], 16, 16, Math.round(-dw / 2), Math.round(-dh), dw, dh);
    ctx.restore();
  }

  /* 任意精灵：按「锚点（ax, ay 为源图内坐标）」绘制，可翻转 */
  function spr(ctx, img, sx, sy, sw, sh, ax, ay, fx, fy, k, flip) {
    if (!img) return;
    const kk = k || K;
    ctx.save();
    ctx.translate(Math.round(fx), Math.round(fy));
    if (flip) ctx.scale(-1, 1);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, sw, sh, Math.round(-ax * kk), Math.round(-ay * kk), Math.round(sw * kk), Math.round(sh * kk));
    ctx.restore();
  }

  /* ---------------- 主角：真帧动画 ----------------
   * ansimuz 精灵表：idle 1 帧 / walk 6 帧 / attack 3 帧，每种 3 个朝向（front / back / side）。
   * side 精灵默认朝右（目视确认：脸、帽檐、出手方向都朝右），所以朝左时要水平翻转。 */
  const HERO_SHEET = {
    idle: { front: 'hIdleF', back: 'hIdleB', side: 'hIdleS', n: 1 },
    walk: { front: 'hWalkF', back: 'hWalkB', side: 'hWalkS', n: 6 },
    atk: { front: 'hAtkF', back: 'hAtkB', side: 'hAtkS', n: 3 },
  };
  const HERO_FOOT = 30; // 32x32 帧里脚底所在的 y

  function heroDir(fx, fy) {
    if (Math.abs(fx) > Math.abs(fy) + 0.001) return fx < 0 ? 'left' : 'right';
    return fy < -0.1 ? 'back' : 'front';
  }

  function drawHero(ctx, x, y, p, t, k) {
    const kk = k || K;
    const fx = p.faceX || 0, fy = p.faceY === undefined ? 1 : p.faceY;
    const dir = heroDir(fx, fy);
    const key = dir === 'left' || dir === 'right' ? 'side' : dir;
    const flip = dir === 'left'; // side 精灵默认朝右，朝左时才翻转

    let anim = 'idle', f = 0;
    if (p.swingT >= 0 && p.swingDur > 0) {
      anim = 'atk';
      f = Math.min(2, Math.floor(clamp(p.swingT / p.swingDur, 0, 0.999) * 3));
    } else if (p.moving) {
      anim = 'walk';
      f = Math.floor(((p.walk || 0) / TAU) * 6) % 6;
    }
    const sh = HERO_SHEET[anim];
    const img = IMG[sh[key]];
    if (!img) return;

    // 地面影子
    const ks = kk / K;
    ctx.fillStyle = 'rgba(18,10,22,.30)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y) - 1, Math.round(10 * ks), Math.round(3 * ks), 0, 0, TAU);
    ctx.fill();

    // 待机时加一点呼吸起伏（整数像素）
    const bob = anim === 'idle' ? Math.round(Math.sin(t * 2.6) * 1) : 0;
    spr(ctx, img, f * 32, 0, 32, 32, 16, HERO_FOOT, x, y - bob, kk, flip);
  }

  /* 手提灯（程序化，Hearthmark 描边风格） */
  function miniLantern(ctx, x, y, lit, t) {
    x = Math.round(x);
    y = Math.round(y);
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(x - 2, y - 13, 4, 4);
    ctx.fillRect(x - 7, y - 9, 14, 2);
    ctx.fillRect(x - 7, y + 4, 14, 2);
    ctx.fillRect(x - 6, y - 7, 12, 11);
    ctx.fillStyle = lit ? '#dba12c' : '#5e5568';
    ctx.fillRect(x - 5, y - 6, 10, 9);
    if (lit) {
      ctx.fillStyle = '#ffe270';
      ctx.fillRect(x - 4, y - 5, 8, 7);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 2, y - 3, 4, 4);
      const fl = 1 + Math.sin(t * 11) * 0.08;
      const g = ctx.createRadialGradient(x, y - 1, 1, x, y - 1, 18 * fl);
      g.addColorStop(0, 'rgba(255,226,112,.85)');
      g.addColorStop(1, 'rgba(255,180,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y - 1, 18 * fl, 0, TAU);
      ctx.fill();
    }
  }

  /* ---------------- NPC：ansimuz tiny-rpg-town ----------------
   * npc.png = 48x64，3 列 x 4 行 16x16 帧；每行一种 NPC，每列一帧 idle。 */
  const NPC_ROW = { granny: 1, watch: 0, traveler: 3, alt: 2 };
  function drawNpc(ctx, row, x, y, t, k, seed, bob) {
    const img = IMG.npc;
    const kk = k || K;
    if (!img) return;
    // npc.png 每一行的 3 帧是「转身」动画（正面 → 侧身 → 背面），不是待机呼吸。
    // 循环播放会变成 NPC 一直在转圈，所以固定用第 0 帧（正面），
    // 只用整数像素的缓慢起伏表现「还活着」。
    const up = bob === undefined ? Math.round(Math.sin(t * 2.2 + (seed || 0))) : bob;
    ctx.fillStyle = 'rgba(18,10,22,.30)';
    ctx.beginPath();
    ctx.ellipse(Math.round(x), Math.round(y) - 1, Math.round(9 * (kk / K)), 3, 0, 0, TAU);
    ctx.fill();
    spr(ctx, img, 0, row * 16, 16, 16, 8, 16, x, y - up, kk, false);
  }

  /* 程序化像素猫（ansimuz 没有猫；游戏里的猫是黑猫「芝麻」） */
  function clCat(ctx, x, y, t, o) {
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
    ctx.fillStyle = 'rgba(18,10,22,.28)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 8, 2.5, 0, 0, TAU);
    ctx.fill();
    const P = (px, py, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(px * S, py * S, w * S, h * S);
    };
    const BK = '#1b1622', DK = '#2e2638', MD = '#453a52', EY = '#ffe270', PK = '#e05a47';
    /* 尺寸：原版是 26×25 美术像素（屏幕 52×50），比主角 42×46 还大、比 NPC 高 56%，
     * 视觉权重压过了它实际做的事。先缩到 20×19（屏幕 40×38），实测仍然比灯柱还宽，
     * 再缩到 18×17（屏幕 36×34），与暗夜像素那套的猫（35×28）基本一致。
     * 像素密度不变（仍是 1 美术像素 = 2 屏幕像素），只是把造型画小一号。 */
    // 尾巴（在身后）
    P(-8, -6 + tail, 2, 2, DK);
    P(-10, -9 + tail, 2, 3, BK);
    P(-10, -11 + tail, 2, 2, BK);
    // 身体
    P(-7, -6, 12, 5, BK);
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
    P(-1, -13, 8, 7, BK);
    P(-1, -7, 8, 1, DK);
    // 耳
    P(-1, -15, 2, 2, BK);
    P(5, -15, 2, 2, BK);
    P(0, -14, 1, 1, PK);
    P(5, -14, 1, 1, PK);
    // 脸
    P(1, -11, 2, 2, EY);
    P(4, -11, 2, 2, EY);
    P(2, -10, 1, 1, BK);
    P(5, -10, 1, 1, BK);
    P(2, -8, 3, 1, MD);
    P(3, -9, 1, 1, PK);
    ctx.restore();
  }

  /* ---------------- 怪物：真帧动画 ----------------
   * monster-anim-pack：64x64 cell，锚点 (32,60) = 脚底；
   * 20 行 = 4 方向 x 5 动画；帧数 idle 4 / walk|fly 6 / attack 6 / hurt 3 / death 7。 */
  const DIRS = ['down', 'left', 'right', 'up'];
  const ANIMS = ['idle', 'walk', 'attack', 'hurt', 'death'];
  const DUR = {
    idle: [260, 170, 240, 180],
    walk: [110, 90, 120, 110, 90, 120],
    fly: [90, 70, 80, 90, 70, 80],
    attack: [110, 240, 70, 170, 110, 130],
    hurt: [80, 120, 150],
    death: [80, 120, 110, 110, 130, 170, 1000],
  };
  const MON = {
    bat: { img: 'bat', move: 'fly', hover: 22 },
    slime: { img: 'slime', move: 'walk', hover: 0 },
    gob: { img: 'gob', move: 'walk', hover: 0 },
    ghost: { img: 'ghost', move: 'fly', hover: 6 },
    beetle: { img: 'beetle', move: 'walk', hover: 0 },
  };

  function monFrame(anim, ms) {
    const d = DUR[anim] || DUR.idle;
    let total = 0;
    for (let i = 0; i < d.length; i++) total += d[i];
    let tt = ms % total;
    for (let i = 0; i < d.length; i++) {
      if (tt < d[i]) return i;
      tt -= d[i];
    }
    return d.length - 1;
  }

  /* 画一帧怪物。frame 可显式指定（用于把游戏状态映射到攻击帧） */
  function drawMon(ctx, key, x, y, dir, anim, ms, k, o) {
    const m = MON[key];
    const img = m && IMG[m.img];
    if (!img) return false;
    o = o || {};
    const di = Math.max(0, DIRS.indexOf(dir));
    const ai = Math.max(0, ANIMS.indexOf(anim));
    const row = di * 5 + ai;
    const f = o.frame !== undefined ? o.frame : monFrame(anim, ms);
    const kk = k || 1;
    const flash = o.flash || 0;
    ctx.save();
    if (flash > 0.02) ctx.filter = 'brightness(' + (1 + flash * 1.5).toFixed(2) + ') saturate(' + (1 - flash * 0.7).toFixed(2) + ')';
    if (o.alpha !== undefined) ctx.globalAlpha = o.alpha;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, f * 64, row * 64, 64, 64, Math.round(x - 32 * kk), Math.round(y - 60 * kk), 64 * kk, 64 * kk);
    ctx.restore();
    return true;
  }

  /* 朝向：优先用速度向量，没有就看向玩家 */
  function dirOf(vx, vy, ex, ey) {
    if (Math.abs(vx) > 0.5 || Math.abs(vy) > 0.5) {
      return Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : vy < 0 ? 'up' : 'down';
    }
    if (typeof Game !== 'undefined' && Game.player) {
      const dx = Game.player.x - ex, dy = Game.player.y - ey;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      }
    }
    return 'down';
  }

  /* ---------------- STYLE_IMPL.classic ---------------- */
  const CLASSIC_IMPL = {
    humanoid(ctx, x, y, id, t, o) {
      o = o || {};
      const s = o.scaleMul || 1;
      const c = typeof CHARS !== 'undefined' && CHARS[id];
      const base = c && c.scale ? c.scale : 1;
      if (id === 'keeper') {
        // 灯塔看守：幽灵体
        const fy = Math.round(Math.sin(t * 2) * 3) - 4;
        drawMon(ctx, 'ghost', x, y + fy, o.faceY < -0.1 ? 'up' : 'down', 'idle', t * 1000, 1, { alpha: 0.86 });
        return;
      }
      const row = NPC_ROW[id];
      if (row === undefined) {
        drawNpc(ctx, 0, x, y, t, K * s, o.seed);
        return;
      }
      const k = Math.round(K * s * base);
      const flip = (o.faceX || 0) < -0.1;
      // 呼吸起伏与 drawNpc 内部保持一致，手持道具才不会被身体「甩下」
      const bob = Math.round(Math.sin(t * 2.2 + (o.seed || 0)));
      drawNpc(ctx, row, x, y + (id === 'granny' ? 2 : 0), t, k, o.seed, bob);
      // 程序化小道具，让四个 NPC 一眼能分开
      const X = Math.round(x), Y = Math.round(y) - bob;
      if (id === 'granny') {
        // 拐杖
        ctx.fillStyle = '#1b1622';
        ctx.fillRect(X + (flip ? -15 : 12), Y - 22, 4, 24);
        ctx.fillStyle = '#9a6236';
        ctx.fillRect(X + (flip ? -14 : 13), Y - 21, 2, 22);
        ctx.fillStyle = '#9a6236';
        ctx.fillRect(X + (flip ? -18 : 12), Y - 23, 8, 3);
      } else if (id === 'watch') {
        // 长矛
        ctx.fillStyle = '#1b1622';
        ctx.fillRect(X + (flip ? -16 : 13), Y - 44, 4, 46);
        ctx.fillStyle = '#9a6236';
        ctx.fillRect(X + (flip ? -15 : 14), Y - 34, 2, 36);
        ctx.fillStyle = '#c4bfcb';
        ctx.fillRect(X + (flip ? -16 : 13), Y - 48, 4, 10);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(X + (flip ? -15 : 14), Y - 47, 2, 5);
      } else if (id === 'traveler') {
        // 背包
        ctx.fillStyle = '#1b1622';
        ctx.fillRect(X + (flip ? 8 : -18), Y - 24, 12, 18);
        ctx.fillStyle = '#6b3d27';
        ctx.fillRect(X + (flip ? 9 : -17), Y - 23, 10, 16);
        ctx.fillStyle = '#c98f55';
        ctx.fillRect(X + (flip ? 9 : -17), Y - 23, 10, 3);
      }
    },

    player(ctx, x, y, p, t) {
      const flip = (p.faceX || 0) < -0.1;
      drawHero(ctx, x, y, p, t, K);
      miniLantern(ctx, x + (flip ? -15 : 15), y - 14, p.lit !== false, t);
    },

    cat(ctx, x, y, t, o) {
      clCat(ctx, x, y, t, o);
    },

    moth(ctx, x, y, t, o) {
      // 兜底（正常走 Enemy.prototype.draw 补丁，能拿到朝向与状态）
      drawMon(ctx, 'bat', x, y - 22, 'down', 'fly', t * 1000 + (o && o.seed ? o.seed * 300 : 0), 1);
    },

    blob(ctx, x, y, t, o) {
      drawMon(ctx, 'slime', x, y, 'down', 'idle', t * 1000 + (o && o.seed ? o.seed * 300 : 0), 1);
    },

    spitter(ctx, x, y, t, o) {
      const open = (o && o.open) || 0;
      drawMon(ctx, 'gob', x, y, 'down', open > 0.5 ? 'attack' : 'idle', t * 1000 + (o && o.seed ? o.seed * 300 : 0), 1, {
        frame: open > 0.5 ? Math.min(5, Math.floor(open * 6)) : undefined,
      });
    },

    boss(ctx, x, y, t, o) {
      o = o || {};
      const stun = o.stun || 0;
      const bob = Math.round(Math.sin(t * 2.2) * 5);
      const flap = Math.sin(t * (stun ? 3 : 7));
      const cy = y + 14 + bob;
      ctx.save();
      // 冷光
      const g = ctx.createRadialGradient(x, cy - 34, 6, x, cy - 34, 96);
      g.addColorStop(0, stun ? 'rgba(170,160,190,.40)' : 'rgba(200,130,255,.42)');
      g.addColorStop(1, 'rgba(120,60,220,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, cy - 34, 96, 0, TAU);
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
      ctx.restore();
      // 身体：bat_night 2×（92x64 内容），用 fly 动画
      drawMon(ctx, 'bat', x, cy + 8, 'down', stun ? 'hurt' : 'fly', t * 1000, 2, { frame: stun ? 1 : undefined });
    },

    /* 由 Enemy.prototype.draw 补丁调用：能拿到完整状态，做真动画 */
    enemy(ctx, e, t) {
      const flash = e.flash > 0 ? clamp(e.flash / 0.14, 0, 1) * 0.85 : 0;
      const seed = e.seed || 0;
      const dir = dirOf(e.vx || 0, e.vy || 0, e.x, e.y);
      const ms = t * 1000 + seed * 300;
      if (e.type === 'moth') {
        ctx.fillStyle = 'rgba(18,10,22,.28)';
        ctx.beginPath();
        ctx.ellipse(Math.round(e.x), Math.round(e.y), 12, 4, 0, 0, TAU);
        ctx.fill();
        const moving = Math.abs(e.vx || 0) > 4 || Math.abs(e.vy || 0) > 4;
        drawMon(ctx, 'bat', e.x, e.y - (e.oy || 0), dir, moving ? 'fly' : 'idle', ms, 1, { flash });
      } else if (e.type === 'blob') {
        let anim = 'idle', frame;
        if (e.state === 'windup') {
          anim = 'attack';
          frame = Math.min(5, Math.floor(clamp(e.st / 0.45, 0, 0.999) * 6));
        } else if (e.state === 'lunge') {
          anim = 'attack';
          frame = 5;
        } else if (e.state === 'chase') anim = 'walk';
        drawMon(ctx, 'slime', e.x, e.y, dir, anim, ms, 1, { flash, frame });
      } else {
        const open = e.open || 0;
        if (open > 0.35) {
          drawMon(ctx, 'gob', e.x, e.y, dir, 'attack', ms, 1, { flash, frame: Math.min(5, Math.floor(clamp((open - 0.35) / 0.65, 0, 0.999) * 6)) });
        } else {
          drawMon(ctx, 'gob', e.x, e.y, dir, 'idle', ms, 1, { flash });
        }
      }
    },
  };

  /* ---------------- STYLE_TOK.classic ---------------- */
  const CLASSIC_TOK = {
    ink: '#f1e2b6',
    body: '#dcc08a',
    dim: 'rgba(220,192,138,.72)',
    accent: '#ffe270',
    badge: '#8a5a14',
    badgeInk: '#f1e2b6',
  };
  const DARK_INK = '#3f2419'; // 羊皮纸面板上的文字
  const LIGHT_SHADOW = 'rgba(241,226,182,.85)';

  /* ---------------- STYLE_UI.classic ---------------- */
  const UIIMG = Object.create(null);
  const UIFILES = {
    wood_a: 'panel_wood_a.png',
    wood_b: 'panel_wood_b.png',
    wood_c: 'panel_wood_c.png',
    wood_d: 'panel_wood_d.png',
    stone: 'panel_stone.png',
    parch: 'panel_parchment.png',
    dlg: 'dialogue_box.png',
    nameplate: 'name_plate.png',
    pframe: 'portrait_frame.png',
    carrow: 'choice_arrow.png',
    dnext0: 'dialogue_next_0.png',
    dnext1: 'dialogue_next_1.png',
    dnext2: 'dialogue_next_2.png',
    dnext3: 'dialogue_next_3.png',
    barframe: 'bar_frame.png',
    fill_hp: 'bar_fill_hp.png',
    fill_mp: 'bar_fill_mp.png',
    fill_xp: 'bar_fill_xp.png',
    icon_hp: 'bar_icon_hp.png',
    icon_mp: 'bar_icon_mp.png',
    icon_xp: 'bar_icon_xp.png',
    btn_wood_n: 'btn_wood_normal.png',
    btn_wood_h: 'btn_wood_hover.png',
    btn_wood_p: 'btn_wood_pressed.png',
    btn_parch_n: 'btn_parch_normal.png',
    btn_parch_h: 'btn_parch_hover.png',
    btn_parch_p: 'btn_parch_pressed.png',
    btn_stone_n: 'btn_stone_normal.png',
    btn_stone_p: 'btn_stone_pressed.png',
    tab_on: 'tab_wood_active.png',
    tab_off: 'tab_wood_inactive.png',
    slot_n: 'slot_normal.png',
    slot_h: 'slot_hover.png',
    slot_s: 'slot_selected.png',
    slot_rare: 'slot_rare.png',
    slot_epic: 'slot_epic.png',
    mm_frame: 'minimap_frame.png',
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
              console.warn('[classic-pack] UI 素材缺失：' + UIFILES[k]);
              res();
            };
            im.src = resolve(BASE + 'assets/ui/' + UIFILES[k]);
          })
      )
    );
  }
  /* 图标表：icons-A.png = 128x192 = 8 列 x 12 行 16px */
  function loadIcons() {
    return new Promise((res) => {
      const im = new Image();
      im.onload = () => {
        IMG.icons = im;
        res();
      };
      im.onerror = () => {
        console.warn('[classic-pack] 图标表缺失');
        res();
      };
      im.src = resolve(BASE + 'assets/icons/icons-A.png');
    });
  }
  /* 图标名 → 源坐标（取自 hearthmark atlas.json 的 sheetRect） */
  const ICON = {
    sword: [0, 0], axe: [32, 0], bow: [80, 0], staff: [96, 0],
    helmet: [0, 16], chestplate: [16, 16], round_shield: [48, 16], kite_shield: [64, 16], boots: [80, 16],
    health_potion: [0, 32], mana_potion: [16, 32], stamina_vial: [32, 32], luck_tonic: [64, 32],
    apple: [0, 48], mushroom: [96, 48],
    iron_key: [0, 64], gold_key: [16, 64], crystal_key: [48, 64],
    ruby: [0, 80], sapphire: [16, 80], emerald: [32, 80], amethyst: [48, 80], topaz: [64, 80], diamond: [80, 80], coin_pile: [112, 80],
    scroll_red: [0, 96], open_scroll: [64, 96], map: [80, 96], tome_red: [96, 96],
    pickaxe: [0, 112], torch: [48, 112], lantern: [64, 112], compass: [112, 112],
    fireball: [0, 128], ice_shard: [16, 128], lightning: [32, 128], heal: [48, 128], ward: [64, 128], arcane_orb: [96, 128], holy_light: [16, 144],
    burning: [64, 144], stunned: [96, 144], cursed: [80, 160], haste: [32, 160], attack_up: [48, 160], defense_up: [64, 160],
    gold_coin: [0, 176], wood_log: [48, 176], herb: [96, 176],
  };
  function icon(ctx, name, cx, cy, k) {
    const im = IMG.icons;
    const p = ICON[name];
    if (!im || !p) return false;
    const kk = k || K;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, p[0], p[1], 16, 16, Math.round(cx - 8 * kk), Math.round(cy - 8 * kk), 16 * kk, 16 * kk);
    return true;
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
    if (mw < 0 || mh < 0 || ew <= 0 || eh <= 0) return;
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
  function ctext(ctx, s, x, y, color, size, align, shadow) {
    ctx.font = (size || 24) + 'px ' + CFONT;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = shadow || 'rgba(27,22,34,.9)';
    ctx.fillText(s, Math.round(x) + 2, Math.round(y) + 2);
    ctx.fillStyle = color || CLASSIC_TOK.ink;
    ctx.fillText(s, Math.round(x), Math.round(y));
  }

  /* 折行：UI.wrap 是逐字符硬切，会把「-22%」「0/3」这类 ASCII 串从中间劈开，
   * 而且最后一行常常只剩一两个字。这里做两件事：
   *   1) 把连续 ASCII 当作不可拆的整体（避头标点仍不许落在行首）
   *   2) 末行孤字时逐级收窄重排，只要行数不变、末行不孤字就采用更均衡的那一版 */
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
        if (tk.length === 1 && NO_HEAD.indexOf(tk) >= 0) { cur = test; continue; }
        lines.push(cur);
        cur = tk.trim() === '' && tk.length === 1 ? '' : tk;
      } else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }
  function balanceWrap(text, font, maxW) {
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

  /* 血条：Hearthmark bar_frame 做外框，bar_fill_* 做填充 */
  function hbar(ctx, x, y, w, h, ratio, fillKey) {
    x = Math.round(x);
    y = Math.round(y);
    w = Math.round(w);
    h = Math.round(h);
    nine(ctx, UIIMG.barframe, x, y, w, h, 2, 2);
    const ix = x + 4, iy = y + 4, iw = w - 8, ih = h - 8;
    if (iw <= 0 || ih <= 0) return;
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(ix, iy, iw, ih);
    const fw = Math.round(iw * clamp(ratio, 0, 1));
    const f = UIIMG[fillKey];
    if (fw > 0 && f) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(ix, iy, fw, ih);
      ctx.clip();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(f, 0, 0, 4, 4, ix, iy, fw, ih);
      ctx.restore();
    }
  }

  /* 按键帽（程序化，Hearthmark 配色） */
  /* 程序化键帽（Hearthmark 配色）。size 是高度，wide 是宽度（默认正方形）。
   * 多字符标签（Esc / Shift）必须传 wide，否则文字会溢出边框。 */
  function keyCap(ctx, label, x, y, size, wide) {
    const s = size || 28;
    const w = wide || s;
    x = Math.round(x);
    y = Math.round(y);
    ctx.fillStyle = '#1b1622';
    ctx.fillRect(x, y, w, s);
    ctx.fillStyle = '#8a5a14';
    ctx.fillRect(x + 2, y + 2, w - 4, s - 4);
    ctx.fillStyle = '#dba12c';
    ctx.fillRect(x + 2, y + 2, w - 4, s - 8);
    ctx.fillStyle = '#ffe270';
    ctx.fillRect(x + 2, y + 2, w - 4, 2);
    ctx.font = Math.round(s * 0.62) + 'px ' + CFONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#3f2419';
    ctx.fillText(label, x + w / 2, y + s / 2 - 2);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }

  /* 继续箭头动画（dialogue_next_0..3，9x9） */
  function dnext(ctx, x, y, t) {
    const seq = [0, 1, 2, 3, 2, 1];
    const i = seq[Math.floor(t * 6) % seq.length];
    const im = UIIMG['dnext' + i] || UIIMG.dnext0;
    if (!im) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(im, 0, 0, im.width, im.height, Math.round(x), Math.round(y), im.width * 2, im.height * 2);
  }

  const CLASSIC_UI = {
    panel(ctx, x, y, w, h, o) {
      nine(ctx, UIIMG.wood_a, x, y, w, h, 8);
      if (o && o.hot) {
        ctx.strokeStyle = 'rgba(255,226,112,.95)';
        ctx.lineWidth = 3;
        ctx.strokeRect(Math.round(x) + 6, Math.round(y) + 6, Math.round(w) - 12, Math.round(h) - 12);
      }
    },

    hud(ctx, t) {
      const p = Game.player;
      const ratio = p.oilRatio;
      const x = 12, y = 10, w = 312, h = 124;
      nine(ctx, UIIMG.wood_a, x, y, w, h, 8);

      // 头像框（金色 portrait_frame）+ 主角正面
      const fsz = 96, fx = x + 14, fy = y + 14;
      ctx.fillStyle = '#262f3d';
      ctx.fillRect(fx + 8, fy + 8, fsz - 16, fsz - 16);
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx + 8, fy + 8, fsz - 16, fsz - 16);
      ctx.clip();
      drawHero(ctx, fx + fsz / 2, fy + fsz - 10, { faceX: 0, faceY: 1, moving: false, walk: 0 }, t, 3);
      ctx.restore();
      nine(ctx, UIIMG.pframe, fx, fy, fsz, fsz, 4);

      const tx = x + 124;
      // 第一行：灯油数值（带血条图标）
      icon(ctx, 'lantern', tx + 9, y + 36, 2);
      ctext(ctx, '灯油', tx + 24, y + 44, CLASSIC_TOK.body, 20);
      ctext(ctx, Math.ceil(p.oil) + ' / ' + p.maxOil, tx + 74, y + 46, ratio < 0.25 ? '#f5a77f' : CLASSIC_TOK.accent, 24);
      // 第二行：灯油条（bar_fill_xp 是琥珀色，正好当灯油）
      hbar(ctx, tx, y + 56, 172, 22, ratio, 'fill_xp');
      // 第三行：等级 + 经验条 + 余烬
      ctext(ctx, 'Lv.' + p.level, tx, y + 102, CLASSIC_TOK.ink, 18);
      hbar(ctx, tx + 52, y + 86, 56, 16, clamp(p.xp / p.xpNeed(), 0, 1), 'fill_mp');
      if (!icon(ctx, 'burning', x + w - 82, y + 92, 2)) {
        ctx.fillStyle = '#dba12c';
        ctx.fillRect(x + w - 90, y + 84, 16, 16);
      }
      ctext(ctx, String(Save.stats.embers), x + w - 22, y + 102, CLASSIC_TOK.accent, 20, 'right');
    },

    quest(ctx, t) {
      const q = Game.quest;
      if (!q) return;
      const w = 292, x = W - w - 12, y = 10;
      const lines = q._cl || (q._cl = balanceWrap(q.text, '20px ' + CFONT, w - 40));
      const h = 56 + lines.length * 28 + (q.prog ? 26 : 0);
      nine(ctx, UIIMG.wood_a, x, y, w, h, 8);
      // 任务图标：卷轴
      nine(ctx, UIIMG.slot_n, x + 16, y + 14, 40, 40, 2);
      icon(ctx, 'open_scroll', x + 36, y + 34, 2);
      ctext(ctx, q.title, x + 66, y + 44, CLASSIC_TOK.accent, 22);
      for (let i = 0; i < lines.length; i++) ctext(ctx, lines[i], x + 24, y + 76 + i * 28, CLASSIC_TOK.ink, 20);
      if (q.prog) ctext(ctx, q.prog(), x + 24, y + 76 + lines.length * 28, '#8bd05a', 20);
    },

    dialogue(ctx, t) {
      const d = Game.dlg;
      if (!d) return;
      const line = d.lines[d.i];
      const w = 896, h = 160, x = (W - w) / 2, y = H - h - 16;
      nine(ctx, UIIMG.dlg, x, y, w, h, 5);

      // 头像：金色 portrait_frame
      const fsz = 112, fx = x + 22, fy = y + 24;
      ctx.fillStyle = '#262f3d';
      ctx.fillRect(fx + 8, fy + 8, fsz - 16, fsz - 16);
      ctx.save();
      ctx.beginPath();
      ctx.rect(fx + 8, fy + 8, fsz - 16, fsz - 16);
      ctx.clip();
      if (line.p === 'cat') clCat(ctx, fx + fsz / 2, fy + fsz - 14, t, { dir: 1 });
      else if (line.p === 'sign') {
        if (IMG.sign) spr(ctx, IMG.sign, 0, 0, IMG.sign.width, IMG.sign.height, IMG.sign.width / 2, IMG.sign.height, fx + fsz / 2, fy + fsz - 14, 3);
      } else if (line.p === 'player') drawHero(ctx, fx + fsz / 2, fy + fsz - 10, { faceX: 0, faceY: 1, moving: false, walk: 0 }, t, 4);
      else CLASSIC_IMPL.humanoid(ctx, fx + fsz / 2, fy + fsz - 12, line.p, t, { faceX: 0, faceY: 1, scaleMul: 2.4 });
      ctx.restore();
      nine(ctx, UIIMG.pframe, fx, fy, fsz, fsz, 4);

      // 名牌
      const nx = x + 152, ny = y + 16;
      ctx.font = '24px ' + CFONT;
      const nw = Math.ceil(ctx.measureText(line.name).width) + 56;
      nine(ctx, UIIMG.nameplate, nx, ny, nw, 40, 4);
      ctext(ctx, line.name, nx + 28, ny + 28, CLASSIC_TOK.ink, 24);

      // 正文（打字机）
      const tx = nx + 6, ty = ny + 70;
      const maxW = w - (nx - x) - 60;
      if (!line._clWrap) line._clWrap = balanceWrap(line.text || '', '24px ' + CFONT, maxW);
      let left = Math.floor(d.shown);
      for (let i = 0; i < line._clWrap.length; i++) {
        const s = line._clWrap[i];
        if (left <= 0) break;
        ctext(ctx, left >= s.length ? s : s.substr(0, left), tx, ty + i * 32, CLASSIC_TOK.ink, 24);
        left -= s.length;
      }

      // 选项
      UI.choiceRects = [];
      if (line.choices && d.done) {
        const n = line.choices.length;
        const cw = 268, ch = 44;
        for (let i = 0; i < n; i++) {
          const cx = x + w - cw - 22, cy = y - 14 - (n - i) * (ch + 10);
          const sel = d.sel === i;
          nine(ctx, sel ? UIIMG.btn_wood_h : UIIMG.btn_wood_n, cx, cy, cw, ch, 4);
          if (sel && UIIMG.carrow) {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(UIIMG.carrow, 0, 0, 6, 9, cx + 12, cy + 13, 18, 27);
          }
          ctext(ctx, (sel ? '' : '　') + line.choices[i], cx + (sel ? 38 : 22), cy + 30, sel ? DARK_INK : CLASSIC_TOK.ink, 22, 'left', sel ? LIGHT_SHADOW : undefined);
          UI.choiceRects.push({ x: cx, y: cy, w: cw, h: ch, i });
        }
      } else if (d.done) {
        dnext(ctx, x + w - 58, y + h - 42, t);
      }
      // 按键提示
      keyCap(ctx, 'E', x + w - 140, y + h - 46, 28);
      ctext(ctx, '继续', x + w - 100, y + h - 22, 'rgba(220,192,138,.85)', 18);
    },

    prompt(ctx, x, y, label, t) {
      const bob = Math.round(Math.sin(t * 5) * 2);
      ctx.font = '22px ' + CFONT;
      const tw = Math.ceil(ctx.measureText(label).width);
      const w = tw + 84, h = 48;
      const px = clamp(x - w / 2, 6, W - w - 6), py = y - 36 + bob;
      nine(ctx, UIIMG.btn_parch_n, px, py, w, h, 4);
      keyCap(ctx, 'E', px + 14, py + 10, 28);
      ctext(ctx, label, px + 54, py + 33, DARK_INK, 22, 'left', LIGHT_SHADOW);
    },

    bossBar(ctx, b, t) {
      const w = 460, x = (W - w) / 2, y = H - 76;
      const veil = b.veil;
      const ph = veil ? 100 : 76;
      nine(ctx, UIIMG.stone, x - 24, y - 44, w + 48, ph, 8);
      ctext(ctx, '蚀灯蛾后', W / 2, y - 14, veil ? '#c8a8f0' : CLASSIC_TOK.accent, 24, 'center');
      hbar(ctx, x, y, w, 24, clamp(b.hp / b.maxHp, 0, 1), veil ? 'fill_mp' : 'fill_hp');
      if (UIIMG.icon_hp) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(UIIMG[veil ? 'icon_mp' : 'icon_hp'], 0, 0, 9, 9, x - 10, y + 2, 18, 18);
      }
      if (veil) ctext(ctx, '暗幕庇护 · 点亮灯柱破除', W / 2, y + 46, '#c8a8f0', 18, 'center');
    },

    toast(ctx, tt, y) {
      // 暂停 / 升级 / 结局这类全屏界面下不画飘字，避免压住标题
      if (typeof Game !== 'undefined' && (Game.state === 'paused' || Game.state === 'levelup' || Game.state === 'ending')) return;
      ctx.font = '22px ' + CFONT;
      const tw = Math.ceil(ctx.measureText(tt.text).width);
      const w = tw + 56, x = (W - w) / 2;
      nine(ctx, UIIMG.wood_b, x, y - 23, w, 46, 8);
      ctext(ctx, tt.text, W / 2, y + 8, tt.color === '#f3e6c9' ? CLASSIC_TOK.ink : tt.color, 22, 'center');
    },
  };

  /* ---------------- 注册 ---------------- */
  function register() {
    if (typeof STYLE_IMPL === 'undefined' || typeof STYLE_UI === 'undefined') {
      console.warn('[classic-pack] 未找到 STYLE_IMPL / STYLE_UI，请确认 classic.js 放在 style-ui.js 之后');
      return false;
    }
    STYLE_IMPL.classic = CLASSIC_IMPL;
    STYLE_UI.classic = CLASSIC_UI;
    if (typeof STYLE_TOK !== 'undefined') STYLE_TOK.classic = CLASSIC_TOK;
    if (typeof STYLE !== 'undefined' && STYLE.label) STYLE.label.classic = '经典像素';
    return true;
  }

  /* ---------------- 敌人绘制补丁 ----------------
   * Enemy.prototype.draw 只把 {seed, tilt|sq|open} 传给绘制函数，拿不到朝向与状态。
   * 这里包一层，在 classic 主题下改走 CLASSIC_IMPL.enemy(ctx, this, t)，
   * 其余主题原样调用。 */
  function patchActors() {
    if (typeof Enemy === 'undefined' || !Enemy.prototype) return;
    if (Enemy.prototype.__classicPatched) return;
    Enemy.prototype.__classicPatched = true;
    const orig = Enemy.prototype.draw;
    Enemy.prototype.draw = function (ctx, t) {
      if (typeof STYLE === 'undefined' || STYLE.name !== 'classic') return orig.call(this, ctx, t);
      CLASSIC_IMPL.enemy(ctx, this, t);
    };
  }

  BOOT.wait.push(loadAll(), loadFonts(), loadUI(), loadIcons());
  BOOT.register.push(register);
  BOOT.mounts.push(patchActors);
  try {
    /* URL ?theme=classic 强制；打包成单文件时也可用 window.__DEFAULT_STYLE 指定默认主题。
     * 必须在 boot 时再强制一次：style-ui.js 读 localStorage 时本包还没注册。 */
    (function () {
      let q = null;
      try { q = new URLSearchParams(location.search).get('theme'); } catch (e) {}
      if (q === 'classic' || (!q && window.__DEFAULT_STYLE === 'classic')) BOOT.force.push('classic');
    })();
  } catch (e) {}

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookBoot);
  else hookBoot();

  window.ClassicPack = {
    IMG, UIIMG, K, CFONT, DARK_INK, LIGHT_SHADOW, TOK: CLASSIC_TOK, ICON,
    tsrc, tile, tileFoot, spr, drawHero, drawNpc, clCat, miniLantern,
    drawMon, monFrame, dirOf, MON, DUR, DIRS, ANIMS,
    nine, ctext, balanceWrap, hbar, keyCap, dnext, icon, CLASSIC_IMPL,
    ready: () => ready,
  };
})();
