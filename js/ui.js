'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — ui.js
 * 纸片风格 UI：HUD、任务、对话、成长选牌、标题、开场、结局
 * ============================================================ */

const UI = {
  toasts: [],
  mctx: null,
  grain: null,
  titleCache: null,
  levelRects: [],
  choiceRects: [],

  init() {
    this.mctx = document.createElement('canvas').getContext('2d');
    // 纸纹噪点
    const cv = document.createElement('canvas');
    cv.width = 160;
    cv.height = 160;
    const g = cv.getContext('2d');
    const img = g.createImageData(160, 160);
    const rnd = mulberry(5);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = rnd() < 0.5 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 10 + rnd() * 14;
    }
    g.putImageData(img, 0, 0);
    this.grain = cv;
    this.grainPattern = null;
  },

  toast(text, color) {
    this.toasts.push({ text, color: color || '#f3e6c9', life: 3.2, max: 3.2 });
    if (this.toasts.length > 4) this.toasts.shift();
  },

  update(dt) {
    for (let i = this.toasts.length - 1; i >= 0; i--) {
      this.toasts[i].life -= dt;
      if (this.toasts[i].life <= 0) this.toasts.splice(i, 1);
    }
  },

  panel(ctx, x, y, w, h, o) {
    o = o || {};
    const dark = !!o.dark;
    ctx.fillStyle = 'rgba(3,4,12,.5)';
    roundRect(ctx, x + 3, y + 5, w, h, 8);
    ctx.fill();
    ctx.fillStyle = dark ? 'rgba(18,16,38,.9)' : PAL.paper;
    roundRect(ctx, x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(232,195,106,.75)' : 'rgba(27,22,38,.6)';
    ctx.lineWidth = o.hot ? 3.5 : 2;
    ctx.stroke();
    ctx.strokeStyle = dark ? 'rgba(232,195,106,.22)' : 'rgba(27,22,38,.16)';
    ctx.lineWidth = 1;
    roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 5);
    ctx.stroke();
  },

  /* 面板上的文字配色（各美术方案会覆盖） */
  tok() {
    return {
      ink: PAL.ink,
      body: '#3a3048',
      dim: 'rgba(27,22,38,.62)',
      accent: PAL.crimson,
      badge: '#2c2438',
      badgeInk: PAL.paper,
    };
  },

  wrap(text, font, maxW) {
    this.mctx.font = font;
    return wrapText(this.mctx, text, maxW);
  },

  /* ---------------- HUD ---------------- */
  drawHUD(ctx, t) {
    const p = Game.player;
    const x = 14, y = 10;
    this.panel(ctx, x, y, 274, 86, { dark: true });
    const bx = x + 14, by = y + 13, gw = 40, gh = 58;
    roundRect(ctx, bx, by, gw, gh, 12);
    ctx.fillStyle = '#121024';
    ctx.fill();
    const ratio = p.oilRatio;
    ctx.save();
    roundRect(ctx, bx + 3, by + 3, gw - 6, gh - 6, 9);
    ctx.clip();
    const fh = (gh - 6) * ratio;
    const g = ctx.createLinearGradient(0, by + gh - 3 - fh, 0, by + gh - 3);
    g.addColorStop(0, '#ffe2a0');
    g.addColorStop(1, ratio < 0.25 ? '#d2443e' : '#ff8a2f');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(bx, by + gh);
    for (let i = 0; i <= 8; i++) {
      ctx.lineTo(bx + (gw * i) / 8, by + gh - 3 - fh + Math.sin(t * 4 + i * 0.9) * 2);
    }
    ctx.lineTo(bx + gw, by + gh);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2.5;
    roundRect(ctx, bx, by, gw, gh, 12);
    ctx.stroke();
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(bx + 10, by - 5, gw - 20, 6);
    ctx.fillRect(bx + 10, by + gh - 1, gw - 20, 5);

    const tx = bx + gw + 14;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(243,230,201,.75)';
    ctx.fillText('灯油', tx, by + 12);
    ctx.font = 'bold 22px ' + FONT_BODY;
    ctx.fillStyle = ratio < 0.25 ? '#ff8a7a' : '#ffe2a0';
    ctx.fillText(Math.ceil(p.oil) + ' / ' + p.maxOil, tx, by + 37);
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillStyle = PAL.paper;
    ctx.fillText('Lv.' + p.level, tx, by + 56);
    const ex = tx + 40, ey = by + 48, ew = 96;
    ctx.fillStyle = '#121024';
    roundRect(ctx, ex, ey, ew, 8, 4);
    ctx.fill();
    ctx.fillStyle = PAL.teal;
    roundRect(ctx, ex, ey, Math.max(4, ew * clamp(p.xp / p.xpNeed(), 0, 1)), 8, 4);
    ctx.fill();
    // 余烬
    drawEmber(ctx, tx + 156, by + 8, t, 1.1);
    ctx.fillStyle = '#ffe2a0';
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillText(String(Save.stats.embers), tx + 166, by + 13);
  },

  drawQuest(ctx, t) {
    const q = Game.quest;
    if (!q) return;
    const w = 268, x = W - w - 14;
    const lines = q._lines || (q._lines = this.wrap(q.text, '16px ' + FONT_BODY, w - 32));
    const h = 44 + lines.length * 22 + (q.prog ? 22 : 0);
    this.panel(ctx, x, 12, w, h, { dark: true });
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillStyle = PAL.gold;
    ctx.fillText('◆ ' + q.title, x + 16, 34);
    ctx.font = '16px ' + FONT_BODY;
    ctx.fillStyle = PAL.paper;
    for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], x + 16, 58 + i * 22);
    if (q.prog) {
      ctx.font = 'bold 15px ' + FONT_BODY;
      ctx.fillStyle = PAL.teal;
      ctx.fillText(q.prog(), x + 16, 58 + lines.length * 22 + 2);
    }
  },

  drawPrompt(ctx, x, y, label, t) {
    const bob = Math.sin(t * 5) * 2;
    ctx.font = 'bold 14px ' + FONT_BODY;
    const w = ctx.measureText(label).width + 44;
    const px = clamp(x - w / 2, 6, W - w - 6), py = y - 26 + bob;
    ctx.fillStyle = 'rgba(18,16,38,.92)';
    roundRect(ctx, px, py, w, 26, 13);
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = PAL.gold;
    roundRect(ctx, px + 5, py + 4, 22, 18, 4);
    ctx.fill();
    ctx.fillStyle = PAL.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', px + 16, py + 14);
    ctx.fillStyle = PAL.paper;
    ctx.textAlign = 'left';
    ctx.fillText(label, px + 33, py + 14);
  },

  /* kind: 'lamp' 附近有没点亮的灯（默认）｜'ember' 叼到了余烬｜'heart' 被摸了 */
  drawCatBubble(ctx, x, y, t, kind) {
    const bob = Math.sin(t * 6) * 2;
    ctx.fillStyle = PAL.paper;
    ctx.beginPath();
    ctx.arc(x, y - 30 + bob, 10, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 23 + bob);
    ctx.lineTo(x, y - 14 + bob);
    ctx.lineTo(x + 5, y - 23 + bob);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (kind === 'heart') {
      ctx.fillStyle = '#ff7fa0';
      ctx.font = 'bold 14px ' + FONT_BODY;
      ctx.fillText('♥', x, y - 29 + bob);
    } else if (kind === 'ember') {
      ctx.fillStyle = '#e89a2c';
      ctx.beginPath();
      ctx.moveTo(x, y - 37 + bob);
      ctx.lineTo(x + 5, y - 29 + bob);
      ctx.lineTo(x, y - 23 + bob);
      ctx.lineTo(x - 5, y - 29 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffe270';
      ctx.fillRect(x - 1.5, y - 31 + bob, 3, 4);
    } else {
      ctx.fillStyle = PAL.crimson;
      ctx.font = 'bold 15px ' + FONT_BODY;
      ctx.fillText('!', x, y - 30 + bob);
    }
  },

  drawArrow(ctx, x, y, ang, t) {
    const s = 1 + Math.sin(t * 6) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(s, s);
    ctx.fillStyle = 'rgba(18,16,38,.85)';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-6, -8);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-6, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },

  drawBossBar(ctx, b, t) {
    const w = 440, x = (W - w) / 2, y = H - 56;
    ctx.fillStyle = 'rgba(10,8,24,.8)';
    roundRect(ctx, x - 6, y - 24, w + 12, 44, 8);
    ctx.fill();
    ctx.strokeStyle = b.veil ? 'rgba(176,108,255,.8)' : 'rgba(232,195,106,.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 16px ' + FONT_TITLE;
    ctx.fillStyle = PAL.paper;
    ctx.fillText('蚀灯蛾后', W / 2, y - 7);
    ctx.fillStyle = '#1a1430';
    roundRect(ctx, x, y, w, 12, 6);
    ctx.fill();
    const k = clamp(b.hp / b.maxHp, 0, 1);
    const g = ctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, '#d2443e');
    g.addColorStop(1, '#ff7a6a');
    ctx.fillStyle = b.veil ? 'rgba(176,108,255,.55)' : g;
    roundRect(ctx, x, y, Math.max(6, w * k), 12, 6);
    ctx.fill();
    if (b.veil) {
      ctx.font = 'bold 12px ' + FONT_BODY;
      ctx.fillStyle = '#d7b4ff';
      ctx.textAlign = 'left';
      ctx.fillText('暗幕庇护 · 点亮灯柱破除', x, y + 28);
    }
  },

  drawToasts(ctx) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px ' + FONT_BODY;
    for (let i = 0; i < this.toasts.length; i++) {
      const tt = this.toasts[i];
      const a = clamp(tt.life / 0.4, 0, 1) * clamp((tt.max - tt.life) / 0.2, 0, 1);
      const y = 104 + i * 30;
      const w = ctx.measureText(tt.text).width + 36;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(18,16,38,.88)';
      roundRect(ctx, W / 2 - w / 2, y - 13, w, 26, 13);
      ctx.fill();
      ctx.strokeStyle = 'rgba(232,195,106,.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = tt.color;
      ctx.fillText(tt.text, W / 2, y + 1);
    }
    ctx.globalAlpha = 1;
  },

  drawMapCard(ctx, t) {
    const c = Game.mapCard;
    if (!c) return;
    c.t += 1 / 60;
    const a = clamp(c.t / 0.5, 0, 1) * clamp((3.2 - c.t) / 0.7, 0, 1);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 46px ' + FONT_TITLE;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(8,6,20,.7)';
    ctx.strokeText(c.name, W / 2, 170);
    ctx.fillStyle = PAL.paper;
    ctx.fillText(c.name, W / 2, 170);
    ctx.font = '16px ' + FONT_BODY;
    ctx.fillStyle = PAL.gold;
    ctx.fillText('— ' + c.sub + ' —', W / 2, 208);
    ctx.fillStyle = PAL.gold;
    ctx.fillRect(W / 2 - 60, 192, 120, 1.5);
    ctx.globalAlpha = 1;
  },

  drawControlsHint(ctx, t) {
    const a = clamp((26 - Save.stats.time) / 3, 0, 1) * 0.85;
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = '13px ' + FONT_BODY;
    const s = 'WASD / 方向键 移动　·　J / 空格 挥灯　·　K / Shift 冲刺　·　E 交互　·　Esc 暂停';
    const w = ctx.measureText(s).width + 28;
    ctx.fillStyle = 'rgba(18,16,38,.7)';
    roundRect(ctx, 14, H - 36, w, 24, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(243,230,201,.9)';
    ctx.fillText(s, 28, H - 23);
    ctx.globalAlpha = 1;
  },

  /* ---------------- 对话 ---------------- */
  drawDialogue(ctx, t) {
    const d = Game.dlg;
    if (!d) return;
    const line = d.lines[d.i];
    const w = 880, h = 132, x = (W - w) / 2, y = H - h - 18;
    this.panel(ctx, x, y, w, h);
    drawPortrait(ctx, line.p, x + 68, y + h / 2, 46, t);

    const nx = x + 130, ny = y + 16;
    ctx.font = 'bold 18px ' + FONT_TITLE;
    const nw = ctx.measureText(line.name).width + 26;
    ctx.fillStyle = line.p === 'player' ? '#3a3050' : PAL.crimson;
    roundRect(ctx, nx, ny, nw, 27, 5);
    ctx.fill();
    ctx.fillStyle = PAL.paper;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(line.name, nx + 13, ny + 15);

    ctx.font = '20px ' + FONT_BODY;
    ctx.fillStyle = PAL.ink;
    let left = Math.floor(d.shown);
    for (let i = 0; i < line.wrapped.length; i++) {
      const s = line.wrapped[i];
      if (left <= 0) break;
      ctx.fillText(left >= s.length ? s : s.substr(0, left), nx, ny + 50 + i * 28);
      left -= s.length;
    }

    this.choiceRects = [];
    if (line.choices && d.done) {
      ctx.font = 'bold 17px ' + FONT_BODY;
      const n = line.choices.length;
      for (let i = 0; i < n; i++) {
        const cw = 250, ch = 34;
        const cx = x + w - cw - 20, cy = y - 12 - (n - i) * (ch + 8);
        const sel = d.sel === i;
        ctx.fillStyle = 'rgba(3,4,12,.45)';
        roundRect(ctx, cx + 3, cy + 4, cw, ch, 8);
        ctx.fill();
        ctx.fillStyle = sel ? '#ffe2a0' : PAL.paper;
        roundRect(ctx, cx, cy, cw, ch, 8);
        ctx.fill();
        ctx.strokeStyle = sel ? PAL.crimson : 'rgba(27,22,38,.6)';
        ctx.lineWidth = sel ? 3 : 2;
        ctx.stroke();
        ctx.fillStyle = PAL.ink;
        ctx.textAlign = 'left';
        ctx.fillText((sel ? '▶ ' : '　') + line.choices[i], cx + 14, cy + ch / 2 + 1);
        this.choiceRects.push({ x: cx, y: cy, w: cw, h: ch, i });
      }
    } else if (d.done) {
      const by = y + h - 22 + Math.sin(t * 7) * 2;
      ctx.fillStyle = PAL.crimson;
      ctx.beginPath();
      ctx.moveTo(x + w - 34, by - 6);
      ctx.lineTo(x + w - 20, by - 6);
      ctx.lineTo(x + w - 27, by + 4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.textAlign = 'right';
    ctx.font = '12px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(27,22,38,.55)';
    ctx.fillText('E / 空格 继续', x + w - 48, y + h - 18);
  },

  /* ---------------- 成长选牌 ---------------- */
  drawPerkIcon(ctx, id, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = '#231c3a';
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = PAL.gold;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PAL.ember;
    ctx.strokeStyle = PAL.ember;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (id === 'oil') {
      ctx.moveTo(0, -17);
      ctx.bezierCurveTo(13, -2, 12, 15, 0, 15);
      ctx.bezierCurveTo(-12, 15, -13, -2, 0, -17);
      ctx.fill();
    } else if (id === 'dmg') {
      ctx.moveTo(0, -18);
      ctx.bezierCurveTo(14, -4, 13, 15, 0, 15);
      ctx.bezierCurveTo(-13, 15, -14, -4, 0, -18);
      ctx.fill();
      ctx.fillStyle = '#fff6d8';
      ctx.beginPath();
      ctx.ellipse(0, 6, 4.5, 7, 0, 0, TAU);
      ctx.fill();
    } else if (id === 'range') {
      ctx.arc(0, 8, 8, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 8, 16, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 8, 3, 0, TAU);
      ctx.fill();
    } else if (id === 'swift') {
      ctx.moveTo(-12, -10);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-12, 10);
      ctx.moveTo(2, -10);
      ctx.lineTo(12, 0);
      ctx.lineTo(2, 10);
      ctx.stroke();
    } else if (id === 'leech') {
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(11, -1, 10, 13, 0, 13);
      ctx.bezierCurveTo(-10, 13, -11, -1, 0, -14);
      ctx.fill();
      ctx.fillStyle = '#231c3a';
      ctx.fillRect(-1.6, -3, 3.2, 11);
      ctx.fillRect(-5.5, 1, 11, 3.2);
    } else if (id === 'magnet') {
      ctx.arc(0, -2, 11, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, -2);
      ctx.lineTo(-11, -13);
      ctx.moveTo(11, -2);
      ctx.lineTo(11, -13);
      ctx.stroke();
    } else if (id === 'burst') {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        ctx.moveTo(Math.cos(a) * 6, Math.sin(a) * 6);
        ctx.lineTo(Math.cos(a) * 17, Math.sin(a) * 17);
      }
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 4, 0, TAU);
      ctx.fill();
    } else {
      ctx.moveTo(0, -16);
      ctx.lineTo(13, -10);
      ctx.quadraticCurveTo(13, 8, 0, 16);
      ctx.quadraticCurveTo(-13, 8, -13, -10);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -1, 4, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },

  drawLevelUp(ctx, t) {
    const opts = Game.lvOpts;
    if (!opts) return;
    const k = this.tok();
    ctx.fillStyle = 'rgba(5,6,16,.62)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px ' + FONT_TITLE;
    ctx.fillStyle = PAL.paper;
    ctx.fillText('灯火成长', W / 2, 78);
    ctx.font = '15px ' + FONT_BODY;
    ctx.fillStyle = PAL.gold;
    ctx.fillText('选择一项 · 按 1 / 2 / 3 或点击', W / 2, 112);

    const cw = 216, ch = 258, gap = 26;
    const x0 = (W - (cw * 3 + gap * 2)) / 2, y0 = 140;
    this.levelRects = [];
    const m = Input.mouse;
    for (let i = 0; i < opts.length; i++) {
      const o = opts[i];
      const x = x0 + i * (cw + gap), y = y0 + Math.sin(t * 3 + i) * 3;
      const hot = m.x >= x && m.x <= x + cw && m.y >= y && m.y <= y + ch;
      this.panel(ctx, x, y, cw, ch, { hot: hot || Game.lvSel === i });
      this.drawPerkIcon(ctx, o.id, x + cw / 2, y + 58);
      ctx.font = 'bold 24px ' + FONT_TITLE;
      ctx.fillStyle = k.ink;
      ctx.fillText(o.name, x + cw / 2, y + 112);
      ctx.font = '15px ' + FONT_BODY;
      ctx.fillStyle = k.body;
      const lines = o._lines || (o._lines = this.wrap(o.desc, '15px ' + FONT_BODY, cw - 36));
      for (let k2 = 0; k2 < lines.length; k2++) ctx.fillText(lines[k2], x + cw / 2, y + 148 + k2 * 22);
      const lv = Game.player.perks[o.id];
      ctx.font = 'bold 12px ' + FONT_BODY;
      ctx.fillStyle = k.accent;
      ctx.fillText('Lv ' + lv + ' → ' + (lv + 1), x + cw / 2, y + ch - 46);
      ctx.fillStyle = hot || Game.lvSel === i ? k.accent : k.badge;
      roundRect(ctx, x + cw / 2 - 16, y + ch - 32, 32, 22, 5);
      ctx.fill();
      ctx.fillStyle = k.badgeInk;
      ctx.font = 'bold 13px ' + FONT_BODY;
      ctx.fillText(String(i + 1), x + cw / 2, y + ch - 20);
      this.levelRects.push({ x, y, w: cw, h: ch, i });
    }
  },

  /* ---------------- 标题 ---------------- */
  drawTitle(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#060818');
    g.addColorStop(0.55, '#12173a');
    g.addColorStop(1, '#261c3c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const rnd = mulberry(9);
    for (let i = 0; i < 70; i++) {
      const sx = rnd() * W, sy = rnd() * 300, sr = 0.6 + rnd() * 1.3;
      const a = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.6 + rnd() * 1.6) + i));
      ctx.fillStyle = 'rgba(255,244,214,' + a * 0.8 + ')';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
    }
    // 月
    const mx = 800, my = 96;
    const mg = ctx.createRadialGradient(mx, my, 10, mx, my, 90);
    mg.addColorStop(0, 'rgba(220,230,255,.22)');
    mg.addColorStop(1, 'rgba(220,230,255,0)');
    ctx.fillStyle = mg;
    ctx.fillRect(mx - 90, my - 90, 180, 180);
    ctx.fillStyle = '#e8ecff';
    ctx.beginPath();
    ctx.arc(mx, my, 26, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0e1330';
    ctx.beginPath();
    ctx.arc(mx + 11, my - 6, 24, 0, TAU);
    ctx.fill();

    // 远山剪影（纸层）
    const hill = (base, amp, col, seed, edge) => {
      const r = mulberry(seed);
      ctx.beginPath();
      ctx.moveTo(0, H);
      const n = 8;
      for (let i = 0; i <= n; i++) {
        const x = (W * i) / n, y = base - r() * amp - Math.sin(i * 1.3 + seed) * amp * 0.3;
        if (i === 0) ctx.lineTo(x, y);
        else {
          const px = (W * (i - 1)) / n;
          ctx.quadraticCurveTo((px + x) / 2, Math.min(y, base) - amp * 0.5, x, y);
        }
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = edge;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };
    hill(430, 60, '#161c42', 3, 'rgba(160,180,240,.12)');
    hill(470, 50, '#0f1330', 5, 'rgba(160,180,240,.1)');
    hill(505, 40, '#090b1c', 8, 'rgba(160,180,240,.08)');

    // 远处熄灭的灯塔
    const lx = 742, lb = 452;
    ctx.fillStyle = '#0b0e22';
    ctx.beginPath();
    ctx.moveTo(lx - 16, lb);
    ctx.lineTo(lx - 9, lb - 86);
    ctx.lineTo(lx + 9, lb - 86);
    ctx.lineTo(lx + 16, lb);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(lx - 13, lb - 92, 26, 6);
    ctx.fillRect(lx - 8, lb - 112, 16, 20);
    ctx.beginPath();
    ctx.moveTo(lx - 11, lb - 112);
    ctx.lineTo(lx, lb - 126);
    ctx.lineTo(lx + 11, lb - 112);
    ctx.closePath();
    ctx.fill();

    // 松林剪影
    const tr = mulberry(21);
    for (let i = 0; i < 16; i++) {
      const x = 30 + tr() * 900, s = 0.5 + tr() * 0.5;
      if (x > 680 && x < 800) continue;
      drawPine(ctx, x, 508 + tr() * 14, s);
    }

    // 悬着的大灯
    const sw = Math.sin(t * 1.3) * 0.07;
    ctx.save();
    ctx.translate(W / 2, -4);
    ctx.rotate(sw);
    ctx.strokeStyle = '#1b1626';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 44);
    ctx.stroke();
    drawPaperLantern(ctx, 0, 78, 5, true, t);
    ctx.restore();
    const lg = ctx.createRadialGradient(W / 2, 74, 4, W / 2, 74, 210);
    lg.addColorStop(0, 'rgba(255,190,100,.36)');
    lg.addColorStop(1, 'rgba(255,190,100,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(W / 2 - 210, 0, 420, 290);

    // 飞蛾
    for (let i = 0; i < 5; i++) {
      const a = t * (0.5 + i * 0.13) + i * 2.1;
      const x = W / 2 + Math.cos(a) * (150 + i * 34), y = 110 + Math.sin(a * 1.4) * (40 + i * 12);
      ctx.globalAlpha = 0.7;
      drawMoth(ctx, x, y, t, { seed: i * 3 });
      ctx.globalAlpha = 1;
    }

    // 标题字（预渲染带辉光）
    if (!this.titleCache) {
      const cv = document.createElement('canvas');
      cv.width = 520;
      cv.height = 200;
      const c = cv.getContext('2d');
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 118px ' + FONT_TITLE;
      c.shadowColor = 'rgba(255,150,60,.9)';
      c.shadowBlur = 26;
      c.fillStyle = '#f3e6c9';
      c.fillText('烬 灯', 260, 96);
      c.shadowBlur = 0;
      c.fillText('烬 灯', 260, 96);
      this.titleCache = cv;
    }
    ctx.drawImage(this.titleCache, W / 2 - 260, 112);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px ' + FONT_BODY;
    ctx.fillStyle = PAL.gold;
    const sub = 'E M B E R L I G H T';
    ctx.fillText(sub, W / 2, 306);
    ctx.font = '17px ' + FONT_TITLE;
    ctx.fillStyle = 'rgba(243,230,201,.86)';
    ctx.fillText('长夜已至，最后一盏灯在你手里。', W / 2, 340);

    const pa = 0.55 + 0.45 * Math.sin(t * 3.2);
    ctx.globalAlpha = pa;
    ctx.font = 'bold 19px ' + FONT_BODY;
    ctx.fillStyle = '#ffe2a0';
    ctx.fillText('按 Enter / 空格 / 点击  开始', W / 2, 398);
    ctx.globalAlpha = 1;

    ctx.font = '13px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(243,230,201,.62)';
    ctx.fillText('WASD 移动 · J 挥灯 · K 冲刺 · E 交互 · Esc 暂停 · M 静音', W / 2, H - 20);
    if (typeof STYLE !== 'undefined' && STYLE.label) {
      ctx.font = '13px ' + FONT_BODY;
      ctx.fillStyle = 'rgba(255,226,160,.88)';
      ctx.fillText('美术方案：' + STYLE.label[STYLE.name] + '　·　按 T 切换（' + Object.keys(STYLE.label).filter((k) => typeof STYLE_IMPL === 'undefined' || STYLE_IMPL[k]).join(' / ') + '）', W / 2, H - 44);
    }
  },

  /* ---------------- 开场 ---------------- */
  drawIntro(ctx, t) {
    ctx.fillStyle = '#06070f';
    ctx.fillRect(0, 0, W, H);
    const st = Game.st;
    const cards = [
      '长夜降临，灯塔熄了。',
      '蚀影趁着黑，吞掉了林间每一盏灯。',
      '你是村里最后一个提灯的孩子。',
    ];
    const lg = ctx.createRadialGradient(W / 2, H / 2 + 60, 4, W / 2, H / 2 + 60, 240);
    lg.addColorStop(0, 'rgba(255,170,80,' + (0.1 + 0.05 * Math.sin(t * 2)) + ')');
    lg.addColorStop(1, 'rgba(255,170,80,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2 + 60);
    ctx.rotate(Math.sin(t * 1.2) * 0.06);
    drawPaperLantern(ctx, 0, 0, 4, true, t);
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < cards.length; i++) {
      const a = clamp((st - i * 2.5) / 0.6, 0, 1) * clamp((i * 2.5 + 2.4 - st) / 0.5, 0, 1);
      if (a <= 0) continue;
      ctx.globalAlpha = a;
      ctx.font = 'bold 30px ' + FONT_TITLE;
      ctx.fillStyle = PAL.paper;
      ctx.fillText(cards[i], W / 2, 190);
    }
    ctx.globalAlpha = clamp((st - 6.6) / 0.8, 0, 1);
    ctx.font = 'bold 34px ' + FONT_TITLE;
    ctx.fillStyle = '#ffe2a0';
    ctx.fillText('烬 灯', W / 2, 190);
    ctx.globalAlpha = 1;
    ctx.font = '12px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(243,230,201,.45)';
    ctx.fillText('Enter / 点击 跳过', W / 2, H - 22);
  },

  /* ---------------- 结局 ---------------- */
  drawEnding(ctx, t) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2c3c74');
    g.addColorStop(0.45, '#c97b7a');
    g.addColorStop(0.75, '#ffb877');
    g.addColorStop(1, '#ffe2a0');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // 朝阳
    const sy = 400 - Math.min(120, Game.st * 9);
    const sg = ctx.createRadialGradient(W / 2, sy, 10, W / 2, sy, 240);
    sg.addColorStop(0, 'rgba(255,246,214,.95)');
    sg.addColorStop(0.25, 'rgba(255,214,150,.6)');
    sg.addColorStop(1, 'rgba(255,200,120,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, W, H);

    const hill = (base, amp, col, seed) => {
      const r = mulberry(seed);
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let i = 0; i <= 8; i++) {
        const x = (W * i) / 8, y = base - r() * amp;
        if (i === 0) ctx.lineTo(x, y);
        else ctx.quadraticCurveTo(x - W / 16, Math.min(y, base) - amp * 0.5, x, y);
      }
      ctx.lineTo(W, H);
      ctx.closePath();
      ctx.fillStyle = col;
      ctx.fill();
    };
    hill(430, 50, '#8a5a6a', 3);
    hill(470, 44, '#5a3c58', 5);
    hill(508, 34, '#33233e', 8);

    // 点亮的灯塔
    const lx = W / 2, lb = 452;
    ctx.fillStyle = '#2a1f38';
    ctx.beginPath();
    ctx.moveTo(lx - 30, lb);
    ctx.lineTo(lx - 17, lb - 150);
    ctx.lineTo(lx + 17, lb - 150);
    ctx.lineTo(lx + 30, lb);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a3442';
    ctx.fillRect(lx - 26, lb - 60, 52, 20);
    ctx.fillRect(lx - 22, lb - 112, 44, 16);
    ctx.fillStyle = '#2a1f38';
    ctx.fillRect(lx - 24, lb - 158, 48, 9);
    ctx.fillStyle = '#fff6d8';
    ctx.fillRect(lx - 14, lb - 190, 28, 32);
    ctx.fillStyle = '#2a1f38';
    ctx.beginPath();
    ctx.moveTo(lx - 19, lb - 190);
    ctx.lineTo(lx, lb - 212);
    ctx.lineTo(lx + 19, lb - 190);
    ctx.closePath();
    ctx.fill();
    drawLighthouseBeams(ctx, lx, lb - 174, t, 0.9);
    const lg = ctx.createRadialGradient(lx, lb - 174, 4, lx, lb - 174, 150);
    lg.addColorStop(0, 'rgba(255,244,200,.9)');
    lg.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.fillStyle = lg;
    ctx.fillRect(lx - 150, lb - 324, 300, 300);

    // 飞鸟
    ctx.strokeStyle = 'rgba(42,31,56,.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const bx = ((t * (22 + i * 5) + i * 190) % (W + 80)) - 40, by = 110 + i * 24 + Math.sin(t * 1.5 + i) * 8;
      const f = Math.sin(t * 7 + i) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by - f);
      ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 3, by - 3, bx + 8, by - f);
      ctx.stroke();
    }

    // 结语
    const a = clamp((Game.st - 1) / 1.2, 0, 1);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 58px ' + FONT_TITLE;
    ctx.fillStyle = '#fff6e0';
    ctx.shadowColor = 'rgba(60,20,40,.7)';
    ctx.shadowBlur = 14;
    ctx.fillText('长 夜 已 尽', W / 2, 92);
    ctx.shadowBlur = 0;
    ctx.font = '18px ' + FONT_TITLE;
    ctx.fillStyle = 'rgba(255,246,224,.92)';
    ctx.fillText('灯塔重新亮起，雾林里的每一盏灯，都跟着醒了。', W / 2, 142);

    // 统计
    const s = Save.stats;
    const mm = Math.floor(s.time / 60), ss = Math.floor(s.time % 60);
    const pw = 620, ph = 150, px = (W - pw) / 2, py = 372;
    this.panel(ctx, px, py, pw, ph);
    const k = this.tok();
    const cols = [
      ['用时', mm + ' 分 ' + (ss < 10 ? '0' : '') + ss + ' 秒'],
      ['灯油等级', 'Lv.' + Game.player.level],
      ['驱散蚀影', String(s.kills)],
      ['余烬', String(s.embers)],
      ['灯芯', s.wicks + ' / 3'],
      ['熄灭次数', String(s.deaths)],
    ];
    for (let i = 0; i < cols.length; i++) {
      const cx = px + 60 + (i % 3) * 200, cy = py + 40 + Math.floor(i / 3) * 54;
      ctx.font = '13px ' + FONT_BODY;
      ctx.fillStyle = k.dim;
      ctx.fillText(cols[i][0], cx, cy - 12);
      ctx.font = 'bold 22px ' + FONT_BODY;
      ctx.fillStyle = k.ink;
      ctx.fillText(cols[i][1], cx, cy + 10);
    }
    ctx.globalAlpha = 1;

    const rank = s.deaths === 0 && s.time < 600 ? '长夜守灯人' : s.deaths <= 2 ? '提灯者' : '不灭的余烬';
    ctx.font = 'bold 20px ' + FONT_TITLE;
    ctx.fillStyle = '#fff6e0';
    ctx.shadowColor = 'rgba(60,20,40,.8)';
    ctx.shadowBlur = 10;
    ctx.fillText('称号 · ' + rank, W / 2, 196);
    ctx.shadowBlur = 0;

    if (Game.st > 2.5) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3);
      ctx.font = 'bold 15px ' + FONT_BODY;
      ctx.fillStyle = '#fff6e0';
      ctx.fillText('感谢游玩 · 按 Enter 再走一次夜路', W / 2, H - 14);
      ctx.globalAlpha = 1;
    }
  },

  drawPause(ctx, t) {
    ctx.fillStyle = 'rgba(5,6,16,.66)';
    ctx.fillRect(0, 0, W, H);
    const w = 520, h = 330, x = (W - w) / 2, y = (H - h) / 2;
    const k = this.tok();
    this.panel(ctx, x, y, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 34px ' + FONT_TITLE;
    ctx.fillStyle = k.ink;
    ctx.fillText('暂 歇', W / 2, y + 46);
    const rows = [
      ['WASD / 方向键', '移动'],
      ['J / 空格', '挥灯（连按三下，第三下最亮）'],
      ['K / Shift', '冲刺（短暂无敌，可穿过弹幕）'],
      ['E / Enter', '交谈 · 点灯 · 查看'],
      ['Esc / P', '暂停 / 继续'],
      ['M', '静音'],
    ];
    ctx.font = '16px ' + FONT_BODY;
    for (let i = 0; i < rows.length; i++) {
      const yy = y + 100 + i * 30;
      ctx.textAlign = 'right';
      ctx.fillStyle = k.accent;
      ctx.font = 'bold 15px ' + FONT_BODY;
      ctx.fillText(rows[i][0], x + 200, yy);
      ctx.textAlign = 'left';
      ctx.fillStyle = k.body;
      ctx.font = '15px ' + FONT_BODY;
      ctx.fillText(rows[i][1], x + 222, yy);
    }
    ctx.textAlign = 'center';
    ctx.font = '14px ' + FONT_BODY;
    ctx.fillStyle = k.dim;
    ctx.fillText('灯油就是生命 · 站在点亮的灯下会慢慢回油', W / 2, y + h - 62);
    ctx.fillStyle = k.accent;
    ctx.font = 'bold 15px ' + FONT_BODY;
    ctx.fillText('按 Esc 继续', W / 2, y + h - 30);
  },

  drawDeath(ctx, t) {
    const k = clamp(Game.st / 1.2, 0, 1);
    ctx.fillStyle = 'rgba(4,4,12,' + 0.86 * k + ')';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = k;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 44px ' + FONT_TITLE;
    ctx.fillStyle = '#d9c9b0';
    ctx.fillText('灯 火 熄 灭', W / 2, H / 2 - 16);
    ctx.font = '16px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(243,230,201,.7)';
    ctx.fillText('但余烬未冷——你会从上一盏亮着的灯下醒来。', W / 2, H / 2 + 28);
    ctx.globalAlpha = 1;
  },

  drawFade(ctx) {
    const f = Game.fade;
    if (f.a <= 0.001) return;
    ctx.fillStyle = 'rgba(4,5,12,' + f.a + ')';
    ctx.fillRect(0, 0, W, H);
  },

  drawCutsceneText(ctx, t) {
    const st = Game.st;
    const a = clamp((st - 2.6) / 1, 0, 1);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 54px ' + FONT_TITLE;
    ctx.shadowColor = 'rgba(10,6,20,.8)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#fff6e0';
    ctx.fillText('长 夜 已 尽', W / 2, 150);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  },

  drawGrain(ctx) {
    if (!this.grainPattern) this.grainPattern = ctx.createPattern(this.grain, 'repeat');
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = this.grainPattern;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  },
};
