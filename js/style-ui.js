'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — style-ui.js
 * 三套界面方案：左上状态 / 右上目标 / 对话框 / 提示 / Boss 血条 / 通用面板
 *   puppet 皮影戏   —— 漆木横梁、吊绳、镂空灯、幕布戏台
 *   paper  剪纸灯彩 —— 毛边纸签、麻绳孔、花边、蜡封
 *   print  灯影版画 —— 枯笔墨条、朱丝栏、竖排、朱印
 * ============================================================ */

function decklePath(ctx, x, y, w, h, seed, amp) {
  const r = mulberry(seed || 1);
  const step = 9;
  ctx.beginPath();
  let first = true;
  const pt = (px, py) => {
    if (first) {
      ctx.moveTo(px, py);
      first = false;
    } else ctx.lineTo(px, py);
  };
  for (let px = x; px <= x + w; px += step) pt(px, y + (r() - 0.5) * amp);
  for (let py = y; py <= y + h; py += step) pt(x + w + (r() - 0.5) * amp, py);
  for (let px = x + w; px >= x; px -= step) pt(px, y + h + (r() - 0.5) * amp);
  for (let py = y + h; py >= y; py -= step) pt(x + (r() - 0.5) * amp, py);
  ctx.closePath();
}

function brushPath(ctx, x, y, w, h, seed) {
  const r = mulberry(seed || 3);
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 2);
  for (let px = x + 18; px < x + w - 12; px += 22) ctx.quadraticCurveTo(px - 8, y + (r() - 0.5) * 3, px + 6, y + (r() - 0.5) * 2);
  ctx.lineTo(x + w, y + 3);
  for (let i = 0; i < 6; i++) {
    const yy = y + 4 + (i * (h - 8)) / 5;
    ctx.lineTo(x + w - r() * 14, yy);
    ctx.lineTo(x + w - 2 - r() * 6, yy + (h - 8) / 10);
  }
  for (let px = x + w - 20; px > x + 12; px -= 22) ctx.quadraticCurveTo(px + 8, y + h + (r() - 0.5) * 3, px - 6, y + h + (r() - 0.5) * 2);
  ctx.quadraticCurveTo(x - 5, y + h * 0.75, x - 3, y + h * 0.5);
  ctx.quadraticCurveTo(x - 5, y + h * 0.25, x + 6, y + 2);
  ctx.closePath();
}

function vText(ctx, str, cx, y, font, color, gap) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chars = Array.from(str);
  for (let i = 0; i < chars.length; i++) ctx.fillText(chars[i], cx, y + i * gap);
}

function parseProg(s) {
  const m = /(\d+)\s*\/\s*(\d+)/.exec(s || '');
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/* ============================================================
 * 方案一：皮影戏
 * ============================================================ */
function plank(ctx, x, y, w, h, o) {
  o = o || {};
  ctx.fillStyle = 'rgba(3,4,12,.55)';
  roundRect(ctx, x + 3, y + 5, w, h, 4);
  ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#301b22');
  g.addColorStop(1, '#1c1014');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.save();
  roundRect(ctx, x, y, w, h, 4);
  ctx.clip();
  const r = mulberry(((x * 7 + y * 13) | 0) + 11);
  ctx.strokeStyle = 'rgba(255,200,140,.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const yy = y + 6 + r() * (h - 12);
    ctx.moveTo(x, yy);
    ctx.bezierCurveTo(x + w * 0.3, yy + (r() - 0.5) * 5, x + w * 0.6, yy + (r() - 0.5) * 5, x + w, yy + (r() - 0.5) * 3);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = o.hot ? '#ffd98a' : 'rgba(217,178,90,.62)';
  ctx.lineWidth = o.hot ? 2.5 : 1.4;
  roundRect(ctx, x + 3.5, y + 3.5, w - 7, h - 7, 3);
  ctx.stroke();
  const cs = [[x + 8, y + 8], [x + w - 8, y + 8], [x + 8, y + h - 8], [x + w - 8, y + h - 8]];
  for (const c of cs) {
    ctx.fillStyle = '#d9b25a';
    ctx.beginPath();
    ctx.arc(c[0], c[1], 2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.45)';
    ctx.beginPath();
    ctx.arc(c[0] + 0.5, c[1] + 0.6, 0.8, 0, TAU);
    ctx.fill();
  }
}

function puOilLantern(ctx, x, y, w, h, ratio, t) {
  const low = ratio < 0.25;
  const body = (p) => {
    p.moveTo(x + w * 0.22, y + 5);
    p.bezierCurveTo(x - w * 0.14, y + h * 0.3, x - w * 0.14, y + h * 0.72, x + w * 0.22, y + h - 5);
    p.lineTo(x + w * 0.78, y + h - 5);
    p.bezierCurveTo(x + w * 1.14, y + h * 0.72, x + w * 1.14, y + h * 0.3, x + w * 0.78, y + 5);
    p.closePath();
  };
  ctx.save();
  ctx.translate(2, 3);
  ctx.beginPath();
  body(ctx);
  ctx.fillStyle = 'rgba(3,4,12,.5)';
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  body(ctx);
  ctx.fillStyle = '#1a0f14';
  ctx.fill();
  const fy = y + h - 5 - (h - 10) * ratio;
  ctx.save();
  ctx.beginPath();
  body(ctx);
  ctx.clip();
  const g = ctx.createLinearGradient(0, fy, 0, y + h);
  g.addColorStop(0, '#ffe2a0');
  g.addColorStop(1, low ? '#d8432f' : '#ff8a2f');
  ctx.fillStyle = g;
  ctx.fillRect(x - 4, fy + Math.sin(t * 4) * 1.2, w + 8, h);
  ctx.restore();
  ctx.strokeStyle = '#1b1014';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  body(ctx);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (const k of [0.3, 0.5, 0.7]) {
    ctx.moveTo(x + w * k, y + 5);
    ctx.quadraticCurveTo(x + w * (k + (k - 0.5) * 0.55), y + h / 2, x + w * k, y + h - 5);
  }
  ctx.stroke();
  if (ratio > 0.02) {
    const fl = 1 + Math.sin(t * 12) * 0.12;
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, fy - 3, 3.2 * fl, 5.5 * fl, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#d9b25a';
  roundRect(ctx, x + w * 0.2, y, w * 0.6, 6, 2);
  ctx.fill();
  roundRect(ctx, x + w * 0.2, y + h - 6, w * 0.6, 6, 2);
  ctx.fill();
  const sw = Math.sin(t * 2.2) * 1.5;
  ctx.strokeStyle = '#c8362e';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + h);
  ctx.lineTo(x + w / 2 + sw, y + h + 12);
  ctx.stroke();
  ctx.fillStyle = '#c8362e';
  ctx.beginPath();
  ctx.arc(x + w / 2 + sw, y + h + 13, 2.2, 0, TAU);
  ctx.fill();
}

function miniLantern(ctx, cx, cy, lit) {
  ctx.fillStyle = lit ? '#ffb24a' : '#2a1c22';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 5, 6.5, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = lit ? '#ffe2a0' : 'rgba(217,178,90,.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#d9b25a';
  ctx.fillRect(cx - 3, cy - 8, 6, 2);
  ctx.fillRect(cx - 3, cy + 6, 6, 2);
  if (lit) {
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, TAU);
    ctx.fill();
  }
}

const PU_UI = {
  panel(ctx, x, y, w, h, o) {
    plank(ctx, x, y, w, h, o);
  },
  hud(ctx, t) {
    const p = Game.player, ratio = p.oilRatio;
    // 顶梁
    ctx.fillStyle = '#170c11';
    ctx.fillRect(0, 0, 322, 10);
    ctx.fillStyle = 'rgba(217,178,90,.75)';
    ctx.fillRect(0, 8.5, 322, 1.5);
    ctx.fillStyle = '#d9b25a';
    ctx.fillRect(310, 0, 12, 10);
    ctx.fillStyle = 'rgba(0,0,0,.4)';
    ctx.fillRect(313, 3, 6, 4);
    // 吊绳
    ctx.strokeStyle = '#4a2c20';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(48, 10);
    ctx.lineTo(48, 22);
    ctx.moveTo(110, 10);
    ctx.lineTo(110, 22);
    ctx.moveTo(288, 10);
    ctx.lineTo(288, 22);
    ctx.stroke();
    puOilLantern(ctx, 26, 22, 44, 60, ratio, t);
    // 木牌
    const px = 92, py = 22, pw = 226, ph = 60;
    plank(ctx, px, py, pw, ph);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 12px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(217,178,90,.9)';
    ctx.fillText('灯 油', px + 16, py + 19);
    ctx.font = 'bold 22px ' + FONT_BODY;
    ctx.fillStyle = ratio < 0.25 ? '#ff8a7a' : '#ffe2a0';
    const oilTxt = Math.ceil(p.oil) + ' / ' + p.maxOil;
    ctx.fillText(oilTxt, px + 16, py + 45);
    // 右列：余烬 + 等级 + 铜槽经验（按油量数字宽度让位，避免压字）
    const rx = Math.max(px + 132, px + 16 + ctx.measureText(oilTxt).width + 12);
    const bw = Math.max(40, px + pw - 16 - rx);
    drawEmber(ctx, rx + 8, py + 15, t, 1.1);
    ctx.fillStyle = '#ffe2a0';
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillText(String(Save.stats.embers), rx + 18, py + 20);
    ctx.fillStyle = '#120a0e';
    roundRect(ctx, rx, py + 30, bw, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#d9b25a';
    roundRect(ctx, rx, py + 30, Math.max(4, bw * clamp(p.xp / p.xpNeed(), 0, 1)), 6, 3);
    ctx.fill();
    ctx.font = 'bold 12px ' + FONT_BODY;
    ctx.fillStyle = '#f3e6c9';
    ctx.fillText('Lv.' + p.level, rx, py + 50);
  },
  quest(ctx, t) {
    const q = Game.quest;
    if (!q) return;
    const key = STYLE.name + q.text;
    const lines = q._lc && q._lc[0] === key ? q._lc[1] : (q._lc = [key, UI.wrap(q.text, '17px ' + FONT_TITLE, 228)], q._lc[1]);
    const prog = q.prog ? q.prog() : null;
    const pp = parseProg(prog);
    const w = 262, x = W - w - 14, h = 46 + lines.length * 23 + (prog ? 26 : 0), y = 16;
    ctx.strokeStyle = '#4a2c20';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 34, 0);
    ctx.lineTo(x + 34, y);
    ctx.moveTo(x + w - 34, 0);
    ctx.lineTo(x + w - 34, y);
    ctx.stroke();
    plank(ctx, x, y, w, h);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillStyle = '#d9b25a';
    ctx.fillText('◆ ' + q.title, x + 18, y + 24);
    ctx.font = '17px ' + FONT_TITLE;
    ctx.fillStyle = '#f3e6c9';
    for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], x + 18, y + 50 + i * 23);
    if (prog) {
      const yy = y + 50 + lines.length * 23 - 4;
      if (pp) {
        for (let i = 0; i < pp[1]; i++) miniLantern(ctx, x + 26 + i * 18, yy - 5, i < pp[0]);
        ctx.font = 'bold 14px ' + FONT_BODY;
        ctx.fillStyle = '#ffe2a0';
        ctx.fillText(prog, x + 26 + pp[1] * 18 + 4, yy);
      } else {
        ctx.font = 'bold 14px ' + FONT_BODY;
        ctx.fillStyle = '#ffe2a0';
        ctx.fillText(prog, x + 18, yy);
      }
    }
  },
  dialogue(ctx, t) {
    const d = Game.dlg, line = d.lines[d.i];
    const x = 40, y = 384, w = 880, h = 136;
    ctx.fillStyle = 'rgba(3,4,12,.5)';
    ctx.fillRect(x + 4, y + 8, w, h);
    // 幕布
    const g = ctx.createRadialGradient(x + w * 0.45, y + h * 0.5, 30, x + w * 0.5, y + h * 0.5, w * 0.62);
    g.addColorStop(0, 'rgba(255,238,200,.97)');
    g.addColorStop(1, 'rgba(222,180,122,.95)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(120,70,30,.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < w; i += 5) {
      ctx.moveTo(x + i, y);
      ctx.lineTo(x + i, y + h);
    }
    for (let j = 0; j < h; j += 5) {
      ctx.moveTo(x, y + j);
      ctx.lineTo(x + w, y + j);
    }
    ctx.stroke();
    // 皮影
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.fillStyle = 'rgba(90,50,20,.16)';
    ctx.beginPath();
    ctx.ellipse(x + 84, y + h - 6, 46, 16, 0, 0, TAU);
    ctx.fill();
    const id = line.p;
    if (id === 'cat') styleImpl().cat(ctx, x + 72, y + h - 16, t, { dir: 1 });
    else if (id === 'sign') drawSign(ctx, x + 82, y + h - 26);
    else if (id === 'player') styleImpl().player(ctx, x + 78, y + h + 2, { faceX: 1, faceY: 1, walk: 0, moving: false, lit: true }, t);
    else styleImpl().humanoid(ctx, x + 78, y + h + 2, id, t, { faceX: 1, faceY: 1, scaleMul: 2.6, seed: 2 });
    ctx.restore();
    // 上下横梁
    const beam = (by, bh) => {
      const bg = ctx.createLinearGradient(0, by, 0, by + bh);
      bg.addColorStop(0, '#3a2028');
      bg.addColorStop(1, '#1c1014');
      ctx.fillStyle = bg;
      ctx.fillRect(x - 10, by, w + 20, bh);
      ctx.fillStyle = 'rgba(217,178,90,.7)';
      ctx.fillRect(x - 10, by + bh - 1.5, w + 20, 1.5);
      ctx.fillStyle = '#d9b25a';
      for (let i = 0; i <= 10; i++) {
        ctx.beginPath();
        ctx.arc(x + 20 + i * 84, by + bh / 2 - 1, 2, 0, TAU);
        ctx.fill();
      }
    };
    // 垂幔
    ctx.fillStyle = '#8a1f24';
    for (let i = 0; i < 22; i++) {
      const cx = x + 20 + i * 40;
      ctx.beginPath();
      ctx.arc(cx, y + 2, 20, 0, Math.PI);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(232,195,106,.8)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 22; i++) {
      ctx.beginPath();
      ctx.arc(x + 20 + i * 40, y + 2, 17, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
    beam(y - 12, 14);
    beam(y + h - 2, 12);

    // 竖挂名牌
    const nx = x + 150, nw = 32, nh = Array.from(line.name).length * 19 + 16;
    ctx.strokeStyle = '#4a2c20';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(nx + nw / 2, y + 4);
    ctx.lineTo(nx + nw / 2, y + 12);
    ctx.stroke();
    plank(ctx, nx, y + 12, nw, nh);
    vText(ctx, line.name, nx + nw / 2, y + 12 + 17, 'bold 16px ' + FONT_TITLE, '#ffd98a', 19);

    // 文本
    ctx.font = '21px ' + FONT_TITLE;
    ctx.fillStyle = '#3a2016';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let left = Math.floor(d.shown);
    for (let i = 0; i < line.wrapped.length; i++) {
      const s = line.wrapped[i];
      if (left <= 0) break;
      ctx.fillText(left >= s.length ? s : s.substr(0, left), nx + nw + 18, y + 46 + i * 30);
      left -= s.length;
    }
    if (line.choices && d.done) UI.drawChoices(ctx, d, line, x + w - 270, y - 6 - line.choices.length * 42, '#f3e6c9', '#f3e6c9', '#ffd98a');
    else if (d.done) {
      const lx = x + w - 44 + Math.sin(t * 3) * 3;
      ctx.strokeStyle = '#3a2016';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lx, y + h - 34);
      ctx.lineTo(lx, y + h - 26);
      ctx.stroke();
      drawPaperLantern(ctx, lx, y + h - 18, 0.9, true, t);
    }
  },
  prompt(ctx, x, y, label, t) {
    const bob = Math.sin(t * 5) * 2;
    ctx.font = 'bold 14px ' + FONT_BODY;
    const w = ctx.measureText(label).width + 50;
    const px = clamp(x - w / 2, 6, W - w - 6), py = y - 26 + bob;
    plank(ctx, px, py, w, 26);
    ctx.fillStyle = '#d9b25a';
    ctx.beginPath();
    ctx.arc(px + 16, py + 13, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1c1014';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', px + 16, py + 14);
    ctx.fillStyle = '#f3e6c9';
    ctx.textAlign = 'left';
    ctx.fillText(label, px + 32, py + 14);
  },
  bossBar(ctx, b, t) {
    const w = 460, x = (W - w) / 2, y = H - 54;
    plank(ctx, x - 8, y - 26, w + 16, 52);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px ' + FONT_TITLE;
    ctx.fillStyle = '#ffd98a';
    ctx.fillText('蚀 灯 蛾 后', W / 2, y - 13);
    ctx.fillStyle = '#120a0e';
    roundRect(ctx, x, y - 3, w, 12, 6);
    ctx.fill();
    const k = clamp(b.hp / b.maxHp, 0, 1);
    ctx.fillStyle = b.veil ? '#7a4ab8' : '#c8362e';
    roundRect(ctx, x, y - 3, Math.max(8, w * k), 12, 6);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)';
    roundRect(ctx, x + 2, y - 1, Math.max(4, w * k - 4), 3, 2);
    ctx.fill();
    if (b.veil) {
      ctx.font = 'bold 12px ' + FONT_BODY;
      ctx.fillStyle = '#d7b4ff';
      ctx.fillText('暗幕庇护 · 点亮灯柱破除', W / 2, y + 17);
    }
  },
  toast(ctx, tt, y) {
    ctx.font = 'bold 15px ' + FONT_BODY;
    const w = ctx.measureText(tt.text).width + 44;
    plank(ctx, W / 2 - w / 2, y - 14, w, 28);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = tt.color;
    ctx.fillText(tt.text, W / 2, y + 1);
  },
};

/* ============================================================
 * 方案二：剪纸灯彩
 * ============================================================ */
function paperSheet(ctx, x, y, w, h, seed, fill) {
  ctx.save();
  ctx.translate(2.5, 4);
  decklePath(ctx, x, y, w, h, seed, 2.4);
  ctx.fillStyle = 'rgba(3,4,12,.5)';
  ctx.fill();
  ctx.restore();
  decklePath(ctx, x, y, w, h, seed, 2.4);
  ctx.fillStyle = fill || '#f6ead0';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,252,240,.9)';
  ctx.lineWidth = 1;
  ctx.stroke();
}
function starPath(ctx, cx, cy, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i / 10) * TAU, rr = i % 2 ? r * 0.45 : r;
    if (i) ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    else ctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
}

const PA_UI = {
  panel(ctx, x, y, w, h, o) {
    o = o || {};
    paperSheet(ctx, x, y, w, h, ((x * 3 + y * 5) | 0) + 7, '#f6ead0');
    if (o.hot) {
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
    } else {
      ctx.strokeStyle = 'rgba(200,55,58,.5)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([7, 5]);
      ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
      ctx.setLineDash([]);
    }
  },
  hud(ctx, t) {
    const p = Game.player, ratio = p.oilRatio;
    const x = 14, y = 12, w = 276, h = 84;
    ctx.save();
    ctx.translate(x + w / 2, y);
    ctx.rotate(-0.012);
    ctx.translate(-(x + w / 2), -y);
    paperSheet(ctx, x, y, w, h, 21);
    // 孔与麻绳
    ctx.fillStyle = '#0e0b18';
    ctx.beginPath();
    ctx.arc(x + 15, y + 14, 4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#b99a6a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + 15, y + 14);
    ctx.quadraticCurveTo(x + 10, y - 2, x + 18, y - 14);
    ctx.stroke();
    // 灯笼形开窗
    const lx = x + 30, ly = y + 14, lw = 42, lh = 56;
    const win = (q) => {
      q.moveTo(lx + lw * 0.25, ly + 4);
      q.bezierCurveTo(lx - lw * 0.12, ly + lh * 0.3, lx - lw * 0.12, ly + lh * 0.72, lx + lw * 0.25, ly + lh - 4);
      q.lineTo(lx + lw * 0.75, ly + lh - 4);
      q.bezierCurveTo(lx + lw * 1.12, ly + lh * 0.72, lx + lw * 1.12, ly + lh * 0.3, lx + lw * 0.75, ly + 4);
      q.closePath();
    };
    ctx.beginPath();
    win(ctx);
    ctx.fillStyle = '#1c1630';
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    win(ctx);
    ctx.clip();
    const fy = ly + lh - 4 - (lh - 8) * ratio;
    const g = ctx.createLinearGradient(0, fy, 0, ly + lh);
    g.addColorStop(0, '#ffd98a');
    g.addColorStop(1, ratio < 0.25 ? '#c8373a' : '#ff8a2f');
    ctx.fillStyle = g;
    ctx.fillRect(lx - 4, fy + Math.sin(t * 4) * 1.2, lw + 8, lh);
    ctx.restore();
    ctx.beginPath();
    win(ctx);
    ctx.strokeStyle = '#c8373a';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#c8373a';
    ctx.fillRect(lx + lw * 0.22, ly - 1, lw * 0.56, 5);
    ctx.fillRect(lx + lw * 0.22, ly + lh - 4, lw * 0.56, 5);
    // 手写感文字
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '14px ' + FONT_TITLE;
    ctx.fillStyle = 'rgba(42,32,48,.65)';
    ctx.fillText('灯 油', x + 88, y + 28);
    ctx.font = 'bold 24px ' + FONT_TITLE;
    ctx.fillStyle = ratio < 0.25 ? '#c8373a' : '#2a2030';
    ctx.fillText(Math.ceil(p.oil) + ' / ' + p.maxOil, x + 88, y + 54);
    // 缝线经验
    const sx0 = x + 88, sx1 = x + 190, sy = y + 68;
    ctx.strokeStyle = 'rgba(42,32,48,.3)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(sx0, sy);
    ctx.lineTo(sx1, sy);
    ctx.stroke();
    ctx.setLineDash([]);
    const kx = sx0 + (sx1 - sx0) * clamp(p.xp / p.xpNeed(), 0, 1);
    ctx.strokeStyle = '#2f7f86';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const xx = sx0 + ((kx - sx0) * i) / 5;
      ctx.moveTo(xx - 2, sy - 4);
      ctx.lineTo(xx + 2, sy + 4);
    }
    ctx.stroke();
    // 纸花等级
    const rx = x + 232, ry = y + 36;
    ctx.fillStyle = 'rgba(3,4,12,.35)';
    ctx.beginPath();
    ctx.arc(rx + 1.5, ry + 2.5, 23, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.arc(rx + Math.cos(a) * 19, ry + Math.sin(a) * 19, 5.5, 0, TAU);
    }
    ctx.fillStyle = '#c8373a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,249,234,.95)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(255,249,234,.85)';
    ctx.fillText('Lv', rx, ry - 9);
    ctx.font = 'bold 20px ' + FONT_BODY;
    ctx.fillStyle = '#fff9ea';
    ctx.fillText(String(p.level), rx, ry + 5);
    // 余烬贴纸
    const ex = x + 258, ey = y + 68;
    ctx.fillStyle = '#ffb24a';
    ctx.beginPath();
    ctx.arc(ex, ey, 13, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#fff9ea';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.font = 'bold 12px ' + FONT_BODY;
    ctx.fillStyle = '#2a2030';
    ctx.fillText(String(Save.stats.embers), ex, ey + 1);
    ctx.restore();
  },
  quest(ctx, t) {
    const q = Game.quest;
    if (!q) return;
    const key = STYLE.name + q.text;
    const lines = q._lc && q._lc[0] === key ? q._lc[1] : (q._lc = [key, UI.wrap(q.text, '18px ' + FONT_TITLE, 226)], q._lc[1]);
    const prog = q.prog ? q.prog() : null;
    const pp = parseProg(prog);
    const w = 262, x = W - w - 16, h = 50 + lines.length * 24 + (prog ? 28 : 0), y = 16;
    ctx.save();
    ctx.translate(x + w / 2, y);
    ctx.rotate(0.014);
    ctx.translate(-(x + w / 2), -y);
    paperSheet(ctx, x, y, w, h, 33);
    // 纸胶带
    ctx.save();
    ctx.translate(x + w / 2, y + 1);
    ctx.rotate(-0.05);
    ctx.fillStyle = 'rgba(79,179,165,.82)';
    ctx.fillRect(-38, -9, 76, 18);
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = -34; i < 36; i += 8) {
      ctx.moveTo(i, -9);
      ctx.lineTo(i + 6, 9);
    }
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillStyle = '#c8373a';
    ctx.fillText('✂ ' + q.title, x + 20, y + 36);
    ctx.font = '18px ' + FONT_TITLE;
    ctx.fillStyle = '#2a2030';
    for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], x + 20, y + 62 + i * 24);
    if (prog) {
      const yy = y + 62 + lines.length * 24 - 4;
      if (pp) {
        for (let i = 0; i < pp[1]; i++) {
          starPath(ctx, x + 28 + i * 22, yy - 5, 8);
          if (i < pp[0]) {
            ctx.fillStyle = '#c8373a';
            ctx.fill();
          }
          ctx.strokeStyle = i < pp[0] ? '#fff9ea' : 'rgba(42,32,48,.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        ctx.font = 'bold 14px ' + FONT_BODY;
        ctx.fillStyle = '#2a2030';
        ctx.fillText(prog, x + 28 + pp[1] * 22 + 2, yy);
      } else {
        ctx.font = 'bold 14px ' + FONT_BODY;
        ctx.fillStyle = '#2f7f86';
        ctx.fillText(prog, x + 20, yy);
      }
    }
    ctx.restore();
  },
  dialogue(ctx, t) {
    const d = Game.dlg, line = d.lines[d.i];
    const x = 40, y = 380, w = 880, h = 140;
    paperSheet(ctx, x, y, w, h, 45);
    // 折痕
    for (const fy of [0.34, 0.67]) {
      const g = ctx.createLinearGradient(0, y + h * fy - 4, 0, y + h * fy + 4);
      g.addColorStop(0, 'rgba(90,60,40,0)');
      g.addColorStop(0.5, 'rgba(90,60,40,.16)');
      g.addColorStop(1, 'rgba(90,60,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x + 4, y + h * fy - 4, w - 8, 8);
    }
    // 垫纸花边头像
    const cx = x + 74, cy = y + h / 2, R = 50;
    ctx.fillStyle = 'rgba(3,4,12,.3)';
    ctx.beginPath();
    ctx.arc(cx + 2, cy + 3, R + 6, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      ctx.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 9, 0, TAU);
    }
    ctx.fillStyle = '#c8373a';
    ctx.fill();
    ctx.strokeStyle = '#fff9ea';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R - 3, 0, TAU);
    ctx.clip();
    ctx.fillStyle = '#2a2140';
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
    const id = line.p;
    if (id === 'cat') styleImpl().cat(ctx, cx - 10, cy + 30, t, { dir: 1 });
    else if (id === 'sign') drawSign(ctx, cx, cy + 30);
    else if (id === 'player') styleImpl().player(ctx, cx - 6, cy + 56, { faceX: 0, faceY: 1, walk: 0, moving: false, lit: true }, t);
    else styleImpl().humanoid(ctx, cx, cy + 58, id, t, { faceX: 0, faceY: 1, scaleMul: 2.4 });
    ctx.restore();
    ctx.strokeStyle = '#fff9ea';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, R - 3, 0, TAU);
    ctx.stroke();
    // 蜡封
    const sx = cx + 36, sy = cy + 34;
    ctx.fillStyle = '#8a1f24';
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      ctx.arc(sx + Math.cos(a) * 12, sy + Math.sin(a) * 12, 5 + (i % 2) * 1.5, 0, TAU);
    }
    ctx.fill();
    ctx.fillStyle = '#c8373a';
    ctx.beginPath();
    ctx.arc(sx, sy, 13, 0, TAU);
    ctx.fill();
    ctx.font = 'bold 15px ' + FONT_TITLE;
    ctx.fillStyle = '#ffe2a0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Array.from(line.name)[0], sx, sy + 1);
    // 名字纸条
    const nx = x + 146, ny = y + 16;
    ctx.font = 'bold 18px ' + FONT_TITLE;
    const nw = ctx.measureText(line.name).width + 26;
    ctx.fillStyle = '#fff9ea';
    ctx.fillRect(nx, ny, nw, 28);
    ctx.strokeStyle = '#2a2030';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(nx, ny, nw, 28);
    ctx.fillStyle = '#c8373a';
    ctx.textAlign = 'left';
    ctx.fillText(line.name, nx + 13, ny + 15);
    // 文本
    ctx.font = '21px ' + FONT_TITLE;
    ctx.fillStyle = '#2a2030';
    let left = Math.floor(d.shown);
    for (let i = 0; i < line.wrapped.length; i++) {
      const s = line.wrapped[i];
      if (left <= 0) break;
      ctx.fillText(left >= s.length ? s : s.substr(0, left), nx, ny + 52 + i * 30);
      left -= s.length;
    }
    if (line.choices && d.done) UI.drawChoices(ctx, d, line, x + w - 270, y - 6 - line.choices.length * 42, '#f6ead0', '#2a2030', '#c8373a');
    else if (d.done) {
      // 折角
      const fl = Math.sin(t * 7) * 2;
      ctx.fillStyle = '#e2d0a8';
      ctx.beginPath();
      ctx.moveTo(x + w - 2, y + h - 2);
      ctx.lineTo(x + w - 30 - fl, y + h - 2);
      ctx.lineTo(x + w - 2, y + h - 30 - fl);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(42,32,48,.4)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  },
  prompt(ctx, x, y, label, t) {
    const bob = Math.sin(t * 5) * 2;
    ctx.font = 'bold 14px ' + FONT_BODY;
    const w = ctx.measureText(label).width + 50;
    const px = clamp(x - w / 2, 6, W - w - 6), py = y - 26 + bob;
    paperSheet(ctx, px, py, w, 27, 51);
    ctx.fillStyle = '#c8373a';
    ctx.beginPath();
    ctx.arc(px + 16, py + 13.5, 9, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff9ea';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('E', px + 16, py + 14.5);
    ctx.fillStyle = '#2a2030';
    ctx.textAlign = 'left';
    ctx.fillText(label, px + 32, py + 14.5);
  },
  bossBar(ctx, b, t) {
    const w = 460, x = (W - w) / 2, y = H - 52;
    paperSheet(ctx, x - 10, y - 26, w + 20, 54, 61);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 17px ' + FONT_TITLE;
    ctx.fillStyle = '#2a2030';
    ctx.fillText('蚀 灯 蛾 后', W / 2, y - 13);
    ctx.fillStyle = '#2a2140';
    roundRect(ctx, x, y - 3, w, 12, 6);
    ctx.fill();
    const k = clamp(b.hp / b.maxHp, 0, 1);
    ctx.fillStyle = b.veil ? '#8a5ac8' : '#c8373a';
    roundRect(ctx, x, y - 3, Math.max(8, w * k), 12, 6);
    ctx.fill();
    ctx.strokeStyle = '#fff9ea';
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.stroke();
    ctx.setLineDash([]);
    if (b.veil) {
      ctx.font = 'bold 12px ' + FONT_BODY;
      ctx.fillStyle = '#6a3aa8';
      ctx.fillText('暗幕庇护 · 点亮灯柱破除', W / 2, y + 17);
    }
  },
  toast(ctx, tt, y) {
    ctx.font = 'bold 15px ' + FONT_BODY;
    const w = ctx.measureText(tt.text).width + 44;
    paperSheet(ctx, W / 2 - w / 2, y - 14, w, 28, 71);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = tt.color === '#f3e6c9' ? '#2a2030' : tt.color === '#ffe2a0' ? '#a8323a' : tt.color === '#ff8a7a' ? '#c8373a' : '#2f7f86';
    ctx.fillText(tt.text, W / 2, y + 1);
  },
};

/* ============================================================
 * 方案三：灯影版画
 * ============================================================ */
function seal(ctx, x, y, s, color) {
  ctx.fillStyle = color || '#d8432f';
  roundRect(ctx, x, y, s, s, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(246,236,212,.85)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x + 2.5, y + 2.5, s - 5, s - 5, 2);
  ctx.stroke();
}

const PR_UI = {
  panel(ctx, x, y, w, h, o) {
    o = o || {};
    ctx.fillStyle = 'rgba(3,4,12,.5)';
    ctx.fillRect(x + 4, y + 6, w, h);
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#d8432f';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
    if (o.hot) {
      ctx.fillStyle = '#d8432f';
      ctx.fillRect(x + 9, y + 9, w - 18, 5);
      ctx.fillRect(x + 9, y + h - 14, w - 18, 5);
    }
    // 版画套色偏差
    ctx.fillStyle = 'rgba(216,67,47,.06)';
    ctx.fillRect(x + 14, y + 14, w - 28, h - 28);
  },
  hud(ctx, t) {
    const p = Game.player, ratio = p.oilRatio;
    const x = 12, y = 12, w = 326, h = 50;
    ctx.save();
    ctx.translate(2, 3);
    brushPath(ctx, x, y, w, h, 5);
    ctx.fillStyle = 'rgba(3,4,12,.5)';
    ctx.fill();
    ctx.restore();
    brushPath(ctx, x, y, w, h, 5);
    ctx.fillStyle = '#1a1218';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = '12px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(246,236,212,.75)';
    ctx.fillText('灯 油', x + 18, y + 20);
    ctx.font = 'bold 19px ' + FONT_BODY;
    ctx.fillStyle = ratio < 0.25 ? '#ff8a7a' : '#f6ecd4';
    ctx.fillText(Math.ceil(p.oil) + ' / ' + p.maxOil, x + 18, y + 40);
    // 朱砂墨槽
    const gx = x + 108, gy = y + 20, gw = 122, gh = 13;
    ctx.strokeStyle = 'rgba(246,236,212,.55)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(gx, gy, gw, gh);
    const fw = Math.max(4, gw * ratio);
    ctx.fillStyle = ratio < 0.25 ? '#ff6a5a' : '#d8432f';
    ctx.fillRect(gx + 1.5, gy + 1.5, fw - 3, gh - 3);
    ctx.fillStyle = 'rgba(246,236,212,.2)';
    for (let i = 0; i < fw - 6; i += 9) ctx.fillRect(gx + 3 + i, gy + 2.5, 2, gh - 5);
    // 等级朱印
    seal(ctx, x + 242, y + 8, 34);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 9px ' + FONT_BODY;
    ctx.fillStyle = 'rgba(246,236,212,.9)';
    ctx.fillText('Lv', x + 259, y + 16);
    ctx.font = 'bold 17px ' + FONT_BODY;
    ctx.fillStyle = '#f6ecd4';
    ctx.fillText(String(p.level), x + 259, y + 30);
    // 铜钱
    const cx = x + 292, cy = y + 25;
    ctx.fillStyle = '#e0a23a';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#1a1218';
    ctx.fillRect(cx - 3, cy - 3, 6, 6);
    ctx.textAlign = 'left';
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillStyle = '#f6ecd4';
    ctx.fillText(String(Save.stats.embers), cx + 14, cy + 1);
  },
  quest(ctx, t) {
    const q = Game.quest;
    if (!q) return;
    const prog = q.prog ? q.prog() : null;
    const pp = parseProg(prog);
    const chars = Array.from(q.text);
    const per = 8;
    const cols = Math.ceil(chars.length / per);
    const w = 26 + cols * 25, x = W - w - 12, y = 14;
    const h = 44 + per * 20 + (prog ? 30 : 0);
    // 轴杆
    ctx.fillStyle = '#1a1218';
    ctx.fillRect(x - 6, y - 6, w + 12, 7);
    ctx.fillRect(x - 6, y + h, w + 12, 7);
    ctx.fillStyle = '#e0a23a';
    ctx.fillRect(x - 9, y - 7, 5, 9);
    ctx.fillRect(x + w + 4, y - 7, 5, 9);
    ctx.fillRect(x - 9, y + h - 1, 5, 9);
    ctx.fillRect(x + w + 4, y + h - 1, 5, 9);
    // 纸心
    ctx.fillStyle = 'rgba(3,4,12,.45)';
    ctx.fillRect(x + 3, y + 4, w, h);
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#d8432f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + 4, y + 3, w - 8, h - 6);
    // 标题印
    seal(ctx, x + w / 2 - 13, y + 8, 26);
    vText(ctx, Array.from(q.title).slice(0, 2).join(''), x + w / 2 - 6, y + 21, 'bold 11px ' + FONT_TITLE, '#f6ecd4', 0);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 11px ' + FONT_TITLE;
    ctx.fillStyle = '#f6ecd4';
    const tc = Array.from(q.title);
    if (tc.length <= 2) ctx.fillText(q.title, x + w / 2, y + 21);
    else {
      ctx.fillText(tc[0], x + w / 2 - 6, y + 21);
      ctx.fillText(tc[1], x + w / 2 + 6, y + 21);
    }
    // 竖排正文（自右向左）
    for (let c = 0; c < cols; c++) {
      const cx = x + w - 22 - c * 25;
      ctx.strokeStyle = 'rgba(216,67,47,.3)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 12.5, y + 40);
      ctx.lineTo(cx - 12.5, y + 40 + per * 20);
      ctx.stroke();
      for (let i = 0; i < per; i++) {
        const ch = chars[c * per + i];
        if (!ch) break;
        ctx.font = '16px ' + FONT_TITLE;
        ctx.fillStyle = '#1a1218';
        ctx.fillText(ch, cx, y + 52 + i * 20);
      }
    }
    if (prog) {
      const yy = y + h - 20;
      if (pp) {
        for (let i = 0; i < pp[1]; i++) {
          ctx.fillStyle = i < pp[0] ? '#d8432f' : 'rgba(26,18,24,.18)';
          ctx.beginPath();
          ctx.arc(x + w / 2 - ((pp[1] - 1) * 11) / 2 + i * 11, yy, 4, 0, TAU);
          ctx.fill();
        }
      } else {
        ctx.font = 'bold 11px ' + FONT_BODY;
        ctx.fillStyle = '#d8432f';
        ctx.fillText(prog, x + w / 2, yy);
      }
    }
  },
  dialogue(ctx, t) {
    const d = Game.dlg, line = d.lines[d.i];
    const x = 40, y = 352, w = 880, h = 170;
    ctx.fillStyle = 'rgba(3,4,12,.5)';
    ctx.fillRect(x + 4, y + 6, w, h);
    ctx.fillStyle = '#f2e6c8';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#d8432f';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 9, y + 9, w - 18, h - 18);
    // 版画头像
    const fx = x + 18, fy = y + 20, fs = 126;
    ctx.fillStyle = '#2a2140';
    ctx.fillRect(fx, fy, fs, fs);
    ctx.save();
    ctx.beginPath();
    ctx.rect(fx, fy, fs, fs);
    ctx.clip();
    const id = line.p;
    if (id === 'cat') styleImpl().cat(ctx, fx + 52, fy + 96, t, { dir: 1 });
    else if (id === 'sign') drawSign(ctx, fx + fs / 2, fy + 98);
    else if (id === 'player') styleImpl().player(ctx, fx + 56, fy + 150, { faceX: 0, faceY: 1, walk: 0, moving: false, lit: true }, t);
    else styleImpl().humanoid(ctx, fx + fs / 2, fy + 152, id, t, { faceX: 0, faceY: 1, scaleMul: 2.9 });
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(fx, fy, fs, fs);
    ctx.lineWidth = 1;
    ctx.strokeRect(fx + 4, fy + 4, fs - 8, fs - 8);
    // 回纹角
    ctx.strokeStyle = '#d8432f';
    ctx.lineWidth = 1.5;
    for (const c of [[fx, fy, 1, 1], [fx + fs, fy, -1, 1], [fx, fy + fs, 1, -1], [fx + fs, fy + fs, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(c[0] + c[2] * 16, c[1] + c[3] * 8);
      ctx.lineTo(c[0] + c[2] * 16, c[1] + c[3] * 16);
      ctx.lineTo(c[0] + c[2] * 8, c[1] + c[3] * 16);
      ctx.lineTo(c[0] + c[2] * 8, c[1] + c[3] * 10);
      ctx.lineTo(c[0] + c[2] * 12, c[1] + c[3] * 10);
      ctx.stroke();
    }
    // 名印（竖）
    const nlen = Array.from(line.name).length;
    const nx = x + 156, ny = y + 18;
    ctx.fillStyle = line.p === 'player' ? '#2c3a6b' : '#d8432f';
    roundRect(ctx, nx, ny, 30, nlen * 20 + 12, 3);
    ctx.fill();
    vText(ctx, line.name, nx + 15, ny + 16, 'bold 16px ' + FONT_TITLE, '#f6ecd4', 20);
    // 竖排正文（每列 5 字，标点避头：标点可悬挂在列尾）
    const per = 5, colW = 36, rowStep = 23;
    const tx0 = x + w - 34;
    const chars = line.chars;
    const n = Math.floor(d.shown);
    if (!line._vcols) {
      const cols = [];
      let cur = [];
      for (const ch of chars) {
        if (cur.length >= per && NO_LINE_START.indexOf(ch) < 0) {
          cols.push(cur);
          cur = [];
        }
        cur.push(ch);
      }
      if (cur.length) cols.push(cur);
      const pos = [];
      cols.forEach((col, c) => col.forEach((ch, r) => pos.push([c, r])));
      line._vcols = { pos, count: cols.length };
    }
    const vc = line._vcols;
    ctx.strokeStyle = 'rgba(216,67,47,.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 0; c * colW < w - 230; c++) {
      ctx.moveTo(tx0 + 18 - c * colW, y + 18);
      ctx.lineTo(tx0 + 18 - c * colW, y + h - 18);
    }
    ctx.stroke();
    ctx.font = '22px ' + FONT_TITLE;
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n && i < vc.pos.length; i++) {
      const p = vc.pos[i];
      ctx.fillText(chars[i], tx0 - p[0] * colW, y + 36 + p[1] * rowStep);
    }
    if (line.choices && d.done) UI.drawChoices(ctx, d, line, x + w - 270, y - 6 - line.choices.length * 42, '#f2e6c8', INK, '#d8432f');
    else if (d.done) {
      ctx.fillStyle = '#d8432f';
      const by = y + h - 30 + Math.sin(t * 7) * 2;
      ctx.beginPath();
      ctx.moveTo(x + 200, by - 7);
      ctx.lineTo(x + 214, by - 7);
      ctx.lineTo(x + 207, by + 4);
      ctx.closePath();
      ctx.fill();
    }
  },
  prompt(ctx, x, y, label, t) {
    const bob = Math.sin(t * 5) * 2;
    ctx.font = 'bold 14px ' + FONT_BODY;
    const w = ctx.measureText(label).width + 52;
    const px = clamp(x - w / 2, 6, W - w - 6), py = y - 26 + bob;
    ctx.save();
    ctx.translate(1.5, 2.5);
    brushPath(ctx, px, py, w, 27, 9);
    ctx.fillStyle = 'rgba(3,4,12,.5)';
    ctx.fill();
    ctx.restore();
    brushPath(ctx, px, py, w, 27, 9);
    ctx.fillStyle = '#1a1218';
    ctx.fill();
    seal(ctx, px + 6, py + 4, 19);
    ctx.fillStyle = '#f6ecd4';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 13px ' + FONT_BODY;
    ctx.fillText('E', px + 15.5, py + 14.5);
    ctx.textAlign = 'left';
    ctx.font = 'bold 14px ' + FONT_BODY;
    ctx.fillText(label, px + 32, py + 14);
  },
  bossBar(ctx, b, t) {
    const w = 470, x = (W - w) / 2, y = H - 54;
    brushPath(ctx, x - 14, y - 30, w + 28, 54, 13);
    ctx.fillStyle = '#1a1218';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 16px ' + FONT_TITLE;
    ctx.fillStyle = '#f6ecd4';
    ctx.fillText('蚀 灯 蛾 后', W / 2, y - 16);
    ctx.strokeStyle = 'rgba(246,236,212,.5)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y - 5, w, 12);
    const k = clamp(b.hp / b.maxHp, 0, 1);
    ctx.fillStyle = b.veil ? '#7a4ab8' : '#d8432f';
    ctx.fillRect(x + 1.5, y - 3.5, Math.max(6, (w - 3) * k), 9);
    if (b.veil) {
      ctx.font = 'bold 12px ' + FONT_BODY;
      ctx.fillStyle = '#d7b4ff';
      ctx.fillText('暗幕庇护 · 点亮灯柱破除', W / 2, y + 16);
    }
  },
  toast(ctx, tt, y) {
    ctx.font = 'bold 15px ' + FONT_BODY;
    const w = ctx.measureText(tt.text).width + 48;
    brushPath(ctx, W / 2 - w / 2, y - 14, w, 28, 17);
    ctx.fillStyle = '#1a1218';
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = tt.color === '#f3e6c9' ? '#f6ecd4' : tt.color;
    ctx.fillText(tt.text, W / 2, y + 1);
  },
};

const STYLE_UI = { puppet: PU_UI, paper: PA_UI, print: PR_UI };
function styleUI() {
  return STYLE_UI[STYLE.name] || PU_UI;
}

/* 面板上的文字配色：皮影是深色漆木牌（浅字），剪纸/版画是浅色纸面（深字） */
const STYLE_TOK = {
  puppet: { ink: '#ffe2a0', body: '#f3e6c9', dim: 'rgba(243,230,201,.62)', accent: '#e8b04a', badge: '#7a1f24', badgeInk: '#fff6e0' },
  paper: { ink: '#2a2030', body: '#3a2c3c', dim: 'rgba(42,32,48,.62)', accent: '#c8373a', badge: '#2a2140', badgeInk: '#fff9ea' },
  print: { ink: '#1a1218', body: '#2a1e24', dim: 'rgba(26,18,24,.62)', accent: '#d8432f', badge: '#1a1218', badgeInk: '#f6ecd4' },
};
UI.tok = function () {
  return STYLE_TOK[STYLE.name] || STYLE_TOK.puppet;
};

/* ================= 分发：覆盖原有绘制入口 ================= */
UI.panel = function (ctx, x, y, w, h, o) {
  styleUI().panel(ctx, x, y, w, h, o);
};
UI.drawHUD = function (ctx, t) {
  styleUI().hud(ctx, t);
};
UI.drawQuest = function (ctx, t) {
  styleUI().quest(ctx, t);
};
UI.drawDialogue = function (ctx, t) {
  styleUI().dialogue(ctx, t);
};
UI.drawPrompt = function (ctx, x, y, label, t) {
  styleUI().prompt(ctx, x, y, label, t);
};
UI.drawBossBar = function (ctx, b, t) {
  styleUI().bossBar(ctx, b, t);
};
UI.drawToasts = function (ctx) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < this.toasts.length; i++) {
    const tt = this.toasts[i];
    const a = clamp(tt.life / 0.4, 0, 1) * clamp((tt.max - tt.life) / 0.2, 0, 1);
    ctx.globalAlpha = a;
    styleUI().toast(ctx, tt, 112 + i * 32);
  }
  ctx.globalAlpha = 1;
};

/* 通用选项（成长牌 / 对话分支） */
UI.drawChoices = function (ctx, d, line, cx, cy, bg, fg, accent) {
  this.choiceRects = [];
  ctx.font = 'bold 17px ' + FONT_BODY;
  const n = line.choices.length;
  for (let i = 0; i < n; i++) {
    const cw = 250, ch = 34;
    const y = cy + i * (ch + 8);
    const sel = d.sel === i;
    this.panel(ctx, cx, y, cw, ch, { hot: sel });
    if (sel) {
      ctx.fillStyle = accent;
      ctx.fillRect(cx + 9, y + 9, 5, ch - 18);
    }
    ctx.fillStyle = fg;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((sel ? '▶ ' : '　') + line.choices[i], cx + 22, y + ch / 2 + 1);
    this.choiceRects.push({ x: cx, y, w: cw, h: ch, i });
  }
};

/* 角色入口 */
drawHumanoid = function (ctx, x, y, id, t, o) {
  styleImpl().humanoid(ctx, x, y, id, t, o);
};
drawPlayer = function (ctx, x, y, p, t) {
  styleImpl().player(ctx, x, y, p, t);
};
drawCat = function (ctx, x, y, t, o) {
  styleImpl().cat(ctx, x, y, t, o);
};
drawMoth = function (ctx, x, y, t, o) {
  styleImpl().moth(ctx, x, y, t, o);
};
drawBlob = function (ctx, x, y, t, o) {
  styleImpl().blob(ctx, x, y, t, o);
};
drawSpitter = function (ctx, x, y, t, o) {
  styleImpl().spitter(ctx, x, y, t, o);
};
drawBoss = function (ctx, x, y, t, o) {
  styleImpl().boss(ctx, x, y, t, o);
};

/* 方案切换：标题界面按 T，或 URL 加 ?theme=puppet|paper|print */
function setStyle(name) {
  if (!STYLE_IMPL[name]) return false;
  STYLE.name = name;
  try {
    localStorage.setItem('emberlight.style', name);
  } catch (e) {}
  return true;
}
(function () {
  const q = new URLSearchParams(location.search).get('theme');
  let saved = null;
  try {
    saved = localStorage.getItem('emberlight.style');
  } catch (e) {}
  if (q && STYLE_IMPL[q]) STYLE.name = q;
  else if (saved && STYLE_IMPL[saved]) STYLE.name = saved;
})();
