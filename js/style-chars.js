'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — style-chars.js
 * 三套可切换的人物美术方案（互不相同的造型语言，而不是换皮）：
 *   puppet  皮影戏    —— 侧脸、镂空透光、染色皮片、铜钉关节、操纵杆
 *   paper   剪纸灯彩  —— 白芯纸边、花边剪口、铜扣关节、折痕与衬纸
 *   print   灯影版画  —— 粗墨线、套色错版、排线阴影、朱砂点色
 * ============================================================ */

const STYLE = {
  name: 'puppet',
  label: { puppet: '皮影戏', paper: '剪纸灯彩', print: '灯影版画' },
};

const INK = '#150e14';

/* 通用：翅膀轮廓（三套方案共用骨架，各自上色） */
function mothWingPath(p, k) {
  p.moveTo(0, -2);
  p.bezierCurveTo(-8, -16 * k - 4, -24, -14 * k - 2, -22, -2 * k);
  p.bezierCurveTo(-20, 6 * k, -10, 5, -2, 2);
  p.closePath();
  p.moveTo(0, -2);
  p.bezierCurveTo(8, -16 * k - 4, 24, -14 * k - 2, 22, -2 * k);
  p.bezierCurveTo(20, 6 * k, 10, 5, 2, 2);
  p.closePath();
  p.moveTo(-1, 1);
  p.bezierCurveTo(-12, 4, -17, 12 * k, -9, 14 * k);
  p.bezierCurveTo(-5, 11, -2, 6, -1, 3);
  p.closePath();
  p.moveTo(1, 1);
  p.bezierCurveTo(12, 4, 17, 12 * k, 9, 14 * k);
  p.bezierCurveTo(5, 11, 2, 6, 1, 3);
  p.closePath();
}
function bossWingPath(p, flap) {
  p.moveTo(5, -8);
  p.bezierCurveTo(30, -70 - flap * 30, 96, -64 - flap * 40, 104, -22 - flap * 20);
  p.bezierCurveTo(88, 4, 44, 10, 5, 4);
  p.closePath();
  p.moveTo(5, 2);
  p.bezierCurveTo(44, 8, 78, 34, 56, 62);
  p.bezierCurveTo(32, 56, 14, 30, 5, 10);
  p.closePath();
}

/* ============================================================
 * 方案一：皮影戏
 * ============================================================ */
const PUPPET = { leather: '#1b1016', rim: 'rgba(255,196,120,.5)', brass: '#d9b25a', face: 'rgba(255,228,176,.94)' };
const PU_CHARS = {
  player: { dye: '#c8362e', scale: 1 },
  granny: { dye: '#a8323a', shawl: '#e2a03c', scale: 1.0, hunch: 4, bun: true, cane: true },
  watch: { dye: '#2f8f86', hat: 'cone', spear: true, scale: 1.1 },
  traveler: { dye: '#c98a2e', hat: 'straw', pack: true, scale: 1.02 },
  keeper: { dye: '#58b8ae', hat: 'tall', ghost: true, scale: 1.14 },
};

function puShape(ctx, pathFn, fill, o) {
  o = o || {};
  if (ART.flash > 0 && fill.charAt(0) === '#') fill = mix(fill, '#fff4d8', ART.flash);
  if (o.sh !== 0) {
    ctx.save();
    ctx.translate(1, 2.5);
    ctx.beginPath();
    pathFn(ctx);
    ctx.fillStyle = 'rgba(3,4,12,.4)';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  pathFn(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = o.rim || PUPPET.rim;
  ctx.lineWidth = o.lw || 1;
  ctx.stroke();
}
function puCut(ctx, pathFn, color) {
  ctx.beginPath();
  pathFn(ctx);
  ctx.fillStyle = color || 'rgba(255,200,125,.9)';
  ctx.fill();
}
function puPin(ctx, x, y) {
  ctx.fillStyle = PUPPET.brass;
  ctx.beginPath();
  ctx.arc(x, y, 1.4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.55)';
  ctx.beginPath();
  ctx.arc(x, y, 0.55, 0, TAU);
  ctx.fill();
}
/* 侧脸（皮影永远侧身） */
function puHeadPath(p, hy) {
  p.moveTo(3.5, hy + 8.5);
  p.quadraticCurveTo(7.6, hy + 7, 7.6, hy + 3);
  p.lineTo(10.2, hy + 1.2);
  p.lineTo(7.4, hy - 0.8);
  p.quadraticCurveTo(7.6, hy - 6, 3.5, hy - 8.6);
  p.quadraticCurveTo(-3, hy - 10.6, -7, hy - 6.5);
  p.quadraticCurveTo(-9.6, hy - 1, -7.5, hy + 4);
  p.quadraticCurveTo(-5, hy + 8.5, 3.5, hy + 8.5);
}

function puppetHumanoid(ctx, x, y, id, t, o) {
  const c = PU_CHARS[id];
  o = o || {};
  const fx = o.faceX || 0, mv = o.moving ? 1 : 0, ph = o.walk || 0;
  const s = (c.scale || 1) * (o.scaleMul || 1);
  const flip = fx < -0.1 ? -1 : 1;
  const bob = Math.sin(ph * 2) * 1.2 * mv + (c.ghost ? Math.sin(t * 2) * 2 - 3 : 0) - (c.hunch || 0) * 0.4;
  const sw = Math.sin(ph) * 5 * mv;
  const sway = Math.sin(t * 2.1 + (o.seed || 0)) * 0.8;
  const hy = -33 + bob + (c.hunch || 0);
  const L = PUPPET.leather;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * flip, s);
  if (c.ghost) ctx.globalAlpha = 0.85;

  ctx.fillStyle = 'rgba(3,4,12,.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 12, 4.5, 0, 0, TAU);
  ctx.fill();

  // 操纵杆
  ctx.strokeStyle = 'rgba(18,10,14,.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(9, -14 + bob);
  ctx.lineTo(16 + sway * 2, 30);
  ctx.moveTo(-4, -22 + bob);
  ctx.lineTo(-9, 30);
  ctx.stroke();

  // 腿与翘头靴
  if (!c.ghost) {
    puShape(ctx, (p) => { p.moveTo(-5.5, -9); p.lineTo(-1, -9); p.lineTo(-1.5 - sw * 0.5, -1.5); p.lineTo(1.5 - sw * 0.5, 0.5); p.lineTo(-6 - sw * 0.5, 0.5); p.lineTo(-6 - sw * 0.5, -1.5); p.closePath(); }, L);
    puShape(ctx, (p) => { p.moveTo(1, -9); p.lineTo(5.5, -9); p.lineTo(5.5 + sw * 0.5, -1.5); p.lineTo(8.5 + sw * 0.5, 0.5); p.lineTo(1 + sw * 0.5, 0.5); p.lineTo(1 + sw * 0.5, -1.5); p.closePath(); }, L);
  }

  if (c.pack) {
    puShape(ctx, (p) => roundRect(p, -16, -27 + bob, 10, 16, 3), '#3a2418');
    puCut(ctx, (p) => { p.rect(-14, -23 + bob, 6, 1.4); p.rect(-14, -19 + bob, 6, 1.4); });
  }

  // 袍身
  if (!c.ghost) {
    puShape(ctx, (p) => {
      p.moveTo(-6, -27 + bob);
      p.lineTo(6.5, -27 + bob);
      p.quadraticCurveTo(10, -16 + bob * 0.5, 11 + sway, -6);
      p.quadraticCurveTo(8.2 + sway, -2.5, 5.5 + sway, -6);
      p.quadraticCurveTo(2.8 + sway, -2.5, 0 + sway, -6);
      p.quadraticCurveTo(-2.8 + sway, -2.5, -5.5 + sway, -6);
      p.quadraticCurveTo(-8.2 + sway, -2.5, -11 + sway, -6);
      p.quadraticCurveTo(-9.5 + sway, -16 + bob * 0.5, -6, -27 + bob);
    }, L);
  } else {
    puShape(ctx, (p) => {
      p.moveTo(-6, -27 + bob);
      p.lineTo(6.5, -27 + bob);
      p.quadraticCurveTo(10, -15 + bob * 0.5, 8, -6);
      p.quadraticCurveTo(5, 2 + Math.sin(t * 3) * 1.5, 2, 6 + Math.cos(t * 3) * 1.5);
      p.quadraticCurveTo(-1, -1, -4, 5 + Math.sin(t * 3.4) * 1.5);
      p.quadraticCurveTo(-8, -2, -9, -8);
      p.quadraticCurveTo(-9.5, -16 + bob * 0.5, -6, -27 + bob);
    }, L);
  }
  // 染色皮片
  ctx.globalAlpha *= 0.86;
  puShape(ctx, (p) => {
    p.moveTo(-3.2, -24.5 + bob);
    p.lineTo(4.2, -24.5 + bob);
    p.quadraticCurveTo(6.5, -16 + bob * 0.5, 6.6 + sway, -9.5);
    p.lineTo(-5.6 + sway, -9.5);
    p.quadraticCurveTo(-5.5 + sway, -16 + bob * 0.5, -3.2, -24.5 + bob);
  }, c.dye, { sh: 0, rim: 'rgba(255,220,160,.35)' });
  ctx.globalAlpha /= 0.86;
  // 镂空
  puCut(ctx, (p) => { p.arc(0.6 + sway * 0.4, -20 + bob, 1.5, 0, TAU); p.arc(0.8 + sway * 0.6, -15.5 + bob, 1.1, 0, TAU); p.arc(1 + sway * 0.8, -12, 1.1, 0, TAU); });
  puCut(ctx, (p) => { for (let i = -2; i <= 2; i++) p.arc(i * 4 + sway, -7.6, 0.75, 0, TAU); }, 'rgba(255,200,125,.75)');
  if (c.shawl) {
    puShape(ctx, (p) => { p.moveTo(-7.5, -27 + bob); p.lineTo(7.5, -27 + bob); p.lineTo(0, -15 + bob); p.closePath(); }, c.shawl, { sh: 0, rim: 'rgba(255,230,170,.5)' });
    puCut(ctx, (p) => { p.arc(0, -22 + bob, 1.3, 0, TAU); });
  }

  // 手臂（两节）
  ctx.lineCap = 'round';
  ctx.strokeStyle = L;
  ctx.lineWidth = 3.4;
  const hx = 10.5, hyy = -14 + bob - sw * 0.25;
  ctx.beginPath();
  ctx.moveTo(3.5, -23 + bob);
  ctx.lineTo(7, -18.5 + bob + sw * 0.2);
  ctx.lineTo(hx, hyy);
  ctx.stroke();
  puPin(ctx, 3.5, -23 + bob);
  puPin(ctx, 7, -18.5 + bob + sw * 0.2);
  puPin(ctx, -2.5, -8);
  puPin(ctx, 2.5, -8);

  if (c.cane) {
    ctx.strokeStyle = '#3a2418';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(hx, hyy - 2);
    ctx.lineTo(13, 1);
    ctx.stroke();
  }
  if (c.spear) {
    ctx.strokeStyle = '#3a2418';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(12, 1);
    ctx.lineTo(12, -50 + bob);
    ctx.stroke();
    puShape(ctx, (p) => { p.moveTo(12, -62 + bob); p.lineTo(16, -49 + bob); p.lineTo(8, -49 + bob); p.closePath(); }, '#cfd6e6', { sh: 0 });
  }

  // 头
  puShape(ctx, (p) => puHeadPath(p, hy), PUPPET.face, { sh: 1, rim: L, lw: 1.5 });
  // 发
  puShape(ctx, (p) => {
    p.moveTo(5.2, hy - 7);
    p.quadraticCurveTo(-2, hy - 12, -8, hy - 6.5);
    p.quadraticCurveTo(-10.5, hy - 1, -8, hy + 3.5);
    p.quadraticCurveTo(-5.5, hy - 1, -3.5, hy - 3.2);
    p.quadraticCurveTo(-1, hy - 1.2, 0.8, hy - 4.2);
    p.quadraticCurveTo(3, hy - 2.6, 5.2, hy - 7);
  }, L, { sh: 0, rim: 'rgba(255,196,120,.35)' });
  if (id === 'player') puShape(ctx, (p) => p.arc(-3.5, hy - 11.5, 3, 0, TAU), L, { sh: 0 });
  if (c.bun) {
    puShape(ctx, (p) => p.arc(-9, hy - 5, 4.6, 0, TAU), '#3a2a34', { sh: 0 });
    puCut(ctx, (p) => p.arc(-9, hy - 5, 1.2, 0, TAU));
  }
  // 眉眼（镂空）
  ctx.fillStyle = L;
  ctx.beginPath();
  ctx.ellipse(4.6, hy - 1.6, 2, 1.05, -0.15, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = L;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(2.4, hy - 4);
  ctx.quadraticCurveTo(4.6, hy - 5, 6.6, hy - 3.8);
  ctx.moveTo(5.4, hy + 5);
  ctx.lineTo(7, hy + 4.7);
  ctx.stroke();
  ctx.fillStyle = 'rgba(200,54,46,.55)';
  ctx.beginPath();
  ctx.arc(3.2, hy + 3.2, 1.6, 0, TAU);
  ctx.fill();

  if (c.hat === 'cone') {
    puShape(ctx, (p) => { p.moveTo(-15, hy - 4.5); p.quadraticCurveTo(1, hy - 8.5, 16, hy - 4.5); p.lineTo(1.5, hy - 20); p.closePath(); }, L);
    puCut(ctx, (p) => { for (let i = -2; i <= 2; i++) p.arc(i * 4.5 + 1, hy - 6.4 - Math.abs(i) * -0.4, 0.8, 0, TAU); });
  } else if (c.hat === 'straw') {
    puShape(ctx, (p) => { p.moveTo(-15, hy - 5); p.quadraticCurveTo(1, hy - 9, 17, hy - 5); p.quadraticCurveTo(1, hy - 2.5, -15, hy - 5); }, '#d9a03c', { sh: 0, rim: L, lw: 1.2 });
    puShape(ctx, (p) => { p.moveTo(-6, hy - 6); p.quadraticCurveTo(1, hy - 15, 8, hy - 6); p.closePath(); }, '#c08a2e', { sh: 0, rim: L, lw: 1.2 });
  } else if (c.hat === 'tall') {
    puShape(ctx, (p) => p.rect(-6.5, hy - 22, 12, 15), L);
    puCut(ctx, (p) => { p.rect(-4, hy - 19, 7, 1.3); p.rect(-4, hy - 15.5, 7, 1.3); }, 'rgba(160,240,230,.85)');
    puShape(ctx, (p) => p.rect(-9, hy - 8.5, 18, 2.4), L, { sh: 0 });
  }
  ctx.restore();
}

function puppetPlayer(ctx, x, y, p, t) {
  const fx = p.faceX || 0, mv = p.moving ? 1 : 0, ph = p.walk || 0;
  const flip = fx < -0.1 ? -1 : 1;
  const bob = Math.sin(ph * 2) * 1.2 * mv;
  puppetHumanoid(ctx, x, y, 'player', t, { faceX: fx, faceY: p.faceY, walk: ph, moving: mv, seed: 1.3 });
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  // 飘带
  const tw = Math.sin(t * 5) * 2 + mv * 4;
  puShape(ctx, (q) => {
    q.moveTo(-3, -27 + bob);
    q.quadraticCurveTo(-12 - tw, -27 + bob, -17 - tw, -19 + bob + Math.sin(t * 6) * 1.5);
    q.lineTo(-13.5 - tw, -16 + bob);
    q.quadraticCurveTo(-9, -22 + bob, -3, -23.5 + bob);
    q.closePath();
  }, '#c8362e', { sh: 0, rim: 'rgba(255,220,160,.45)' });
  puCut(ctx, (q) => { q.arc(-9 - tw * 0.6, -23 + bob, 0.8, 0, TAU); q.arc(-13 - tw * 0.8, -20 + bob, 0.8, 0, TAU); });
  // 灯杖
  ctx.strokeStyle = '#3a2418';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(10.5, -12 + bob);
  ctx.lineTo(13, -45 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#1b1016';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(13, -45 + bob);
  ctx.lineTo(13, -41 + bob);
  ctx.stroke();
  drawPaperLantern(ctx, 13, -32 + bob, 1.05, p.lit !== false, t);
  ctx.restore();
}

function puppetCat(ctx, x, y, t, o) {
  const dir = o.dir || 1, mv = o.moving ? 1 : 0, ph = o.walk || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * 1.15, 1.15);
  ctx.fillStyle = 'rgba(3,4,12,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 11, 3.5, 0, 0, TAU);
  ctx.fill();
  const bob = Math.sin(ph * 2) * mv, tw = Math.sin(t * 3.2) * 4, sw = Math.sin(ph) * 3 * mv;
  const L = PUPPET.leather;
  ctx.lineCap = 'round';
  ctx.strokeStyle = L;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -8 + bob);
  ctx.quadraticCurveTo(-18, -9 + bob, -17 + tw * 0.4, -21 + bob + tw * 0.3);
  ctx.stroke();
  puShape(ctx, (p) => { p.rect(-8 + sw, -5, 3, 5.5); p.rect(-3 - sw, -5, 3, 5.5); p.rect(2 + sw, -5, 3, 5.5); p.rect(6.5 - sw, -5, 3, 5.5); }, L, { sh: 0 });
  puShape(ctx, (p) => p.ellipse(-1, -9 + bob, 10.5, 6, 0, 0, TAU), L);
  puCut(ctx, (p) => { p.arc(-4, -9 + bob, 0.9, 0, TAU); p.arc(0, -10.5 + bob, 0.9, 0, TAU); p.arc(3.5, -8.5 + bob, 0.9, 0, TAU); });
  const hx = 9, hy = -14 + bob;
  puShape(ctx, (p) => {
    p.moveTo(hx - 6, hy + 3);
    p.quadraticCurveTo(hx - 7, hy - 5, hx - 4.5, hy - 10);
    p.lineTo(hx - 1, hy - 6.5);
    p.lineTo(hx + 2.5, hy - 10.5);
    p.lineTo(hx + 5.5, hy - 4);
    p.quadraticCurveTo(hx + 7.5, hy + 1, hx + 5, hy + 4.5);
    p.quadraticCurveTo(hx, hy + 6.5, hx - 6, hy + 3);
  }, L);
  const blink = (t * 0.6) % 4 < 0.12;
  if (!blink) puCut(ctx, (p) => p.ellipse(hx + 2.4, hy - 1, 1.9, 1.5, -0.2, 0, TAU));
  puCut(ctx, (p) => { p.moveTo(hx + 5.5, hy + 1.5); p.lineTo(hx + 10, hy + 0.5); p.lineTo(hx + 5.5, hy + 2.6); p.closePath(); }, 'rgba(255,200,125,.7)');
  puPin(ctx, hx - 2, hy + 4.5);
  ctx.restore();
}

function puppetMoth(ctx, x, y, t, o) {
  const flap = Math.abs(Math.sin(t * 17 + (o.seed || 0)));
  const k = 0.3 + 0.7 * flap;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.tilt || 0);
  puShape(ctx, (p) => mothWingPath(p, k), PUPPET.leather, { rim: 'rgba(255,120,120,.55)' });
  ctx.fillStyle = '#c8362e';
  ctx.beginPath();
  ctx.arc(-14, -7 * k, 3.4, 0, TAU);
  ctx.arc(14, -7 * k, 3.4, 0, TAU);
  ctx.fill();
  puCut(ctx, (p) => { p.arc(-14, -7 * k, 1.3, 0, TAU); p.arc(14, -7 * k, 1.3, 0, TAU); });
  puCut(ctx, (p) => { for (let i = 0; i < 3; i++) { p.arc(-9 - i * 3.5, 3 + i * 2.2 * k, 0.7, 0, TAU); p.arc(9 + i * 3.5, 3 + i * 2.2 * k, 0.7, 0, TAU); } }, 'rgba(255,150,150,.8)');
  puShape(ctx, (p) => p.ellipse(0, 1, 3.4, 7.5, 0, 0, TAU), '#120a10', { sh: 0 });
  ctx.strokeStyle = '#120a10';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-1, -6);
  ctx.quadraticCurveTo(-5, -13, -8, -12);
  ctx.moveTo(1, -6);
  ctx.quadraticCurveTo(5, -13, 8, -12);
  ctx.stroke();
  puCut(ctx, (p) => { p.arc(-1.5, -4, 1.1, 0, TAU); p.arc(1.5, -4, 1.1, 0, TAU); }, '#ff6a6a');
  puPin(ctx, 0, 0);
  ctx.restore();
}

function puppetBlob(ctx, x, y, t, o) {
  const sq = o.sq || 0;
  const w = 17 * (1 + sq * 0.28), h = 26 * (1 - sq * 0.22);
  const wob = Math.sin(t * 6 + (o.seed || 0)) * 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(3,4,12,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.9, 4, 0, 0, TAU);
  ctx.fill();
  puShape(ctx, (p) => {
    p.moveTo(-w, 0);
    p.bezierCurveTo(-w - 2, -h * 0.7, -w * 0.55 + wob, -h, wob, -h);
    p.bezierCurveTo(w * 0.55 + wob, -h, w + 2, -h * 0.7, w, 0);
    p.quadraticCurveTo(0, 4, -w, 0);
  }, '#171226', { rim: 'rgba(170,140,255,.5)' });
  // 镂空锯齿嘴
  puCut(ctx, (p) => {
    const my = -h * 0.34;
    p.moveTo(-w * 0.55, my);
    for (let i = 0; i < 6; i++) p.lineTo(-w * 0.55 + (i + 0.5) * (w * 1.1 / 6), my + 4.5);
    for (let i = 5; i >= 0; i--) p.lineTo(-w * 0.55 + (i + 0.5) * (w * 1.1 / 6), my - 0.5);
    p.closePath();
  }, '#ff5a6a');
  // 镂空眼
  puCut(ctx, (p) => { p.ellipse(-5.5, -h * 0.66, 2.6, 3.2, 0.3, 0, TAU); p.ellipse(5.5, -h * 0.66, 2.6, 3.2, -0.3, 0, TAU); });
  puCut(ctx, (p) => { p.arc(-w * 0.5, -h * 0.2, 0.8, 0, TAU); p.arc(w * 0.5, -h * 0.2, 0.8, 0, TAU); p.arc(0, -h * 0.12, 0.8, 0, TAU); }, 'rgba(190,160,255,.8)');
  ctx.restore();
}

function puppetSpitter(ctx, x, y, t, o) {
  const open = o.open || 0;
  ctx.save();
  ctx.translate(x, y);
  for (let i = -1; i <= 1; i++) {
    puShape(ctx, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(i * 16 - 6, -10, i * 22, -3); p.quadraticCurveTo(i * 10 + 4, 3, 0, 0); }, '#15202c', { sh: 1, rim: 'rgba(140,220,190,.4)' });
  }
  const sway = Math.sin(t * 1.8 + (o.seed || 0)) * 2;
  ctx.strokeStyle = '#1b1016';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.quadraticCurveTo(sway, -14, sway, -24);
  ctx.stroke();
  const bx = sway, by = -27;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * (0.35 + open * 0.6);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(a);
    puShape(ctx, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(-6, -9, 0, -16 - open * 3); p.quadraticCurveTo(6, -9, 0, 0); }, i % 2 ? '#3a1a3a' : '#2a1230', { sh: 1, rim: 'rgba(240,130,170,.5)' });
    puCut(ctx, (p) => p.ellipse(0, -9 - open, 1, 3.2, 0, 0, TAU), 'rgba(255,150,180,.85)');
    ctx.restore();
  }
  ctx.fillStyle = open > 0.05 ? '#ff5a6a' : '#7a2a3a';
  ctx.beginPath();
  ctx.arc(bx, by - 2, 3.5 + open * 3, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function puppetBoss(ctx, x, y, t, o) {
  const stun = o.stun || 0;
  const flap = stun ? -0.35 + Math.sin(t * 20) * 0.04 : Math.sin(t * 4.2) * 0.22;
  ctx.save();
  ctx.translate(x, y);
  for (let m = 1; m >= -1; m -= 2) {
    ctx.save();
    ctx.scale(m, 1);
    puShape(ctx, (p) => bossWingPath(p, flap), '#1b1024', { sh: 3, rim: 'rgba(255,150,150,.6)' });
    // 染色皮片
    ctx.globalAlpha = 0.85;
    puShape(ctx, (p) => { p.moveTo(12, -8); p.bezierCurveTo(32, -52 - flap * 26, 84, -50 - flap * 32, 94, -24 - flap * 18); p.bezierCurveTo(80, -2, 44, 4, 12, 0); p.closePath(); }, '#8a2a4a', { sh: 0, rim: 'rgba(255,200,170,.4)' });
    ctx.globalAlpha = 1;
    // 蕾丝镂空
    puCut(ctx, (p) => { p.arc(64, -30 - flap * 20, 8, 0, TAU); }, '#e2a03c');
    puCut(ctx, (p) => { p.arc(64, -30 - flap * 20, 4, 0, TAU); }, '#1b1024');
    puCut(ctx, (p) => {
      for (let i = 0; i < 9; i++) {
        const a = -2.5 + i * 0.2;
        p.arc(48 + Math.cos(a) * 34, -14 - flap * 14 + Math.sin(a) * 24, 1.6, 0, TAU);
      }
      for (let i = 0; i < 5; i++) p.arc(26 + i * 7, -16 - flap * 10 + i * 2, 1.5, 0, TAU);
      p.arc(40, 30, 3.5, 0, TAU);
      p.arc(30, 20, 2, 0, TAU);
      p.arc(50, 42, 2, 0, TAU);
    }, 'rgba(255,190,150,.9)');
    ctx.restore();
  }
  puShape(ctx, (p) => p.ellipse(0, 30, 11, 26, 0, 0, TAU), '#150c1e', { sh: 2, rim: 'rgba(255,150,150,.5)' });
  puCut(ctx, (p) => { for (let i = 0; i < 4; i++) { p.moveTo(-6 + i, 18 + i * 9); p.quadraticCurveTo(0, 21 + i * 9, 6 - i, 18 + i * 9); p.quadraticCurveTo(0, 19 + i * 9, -6 + i, 18 + i * 9); } }, 'rgba(255,190,150,.8)');
  puShape(ctx, (p) => p.ellipse(0, 0, 14, 17, 0, 0, TAU), '#1b1024', { sh: 2, rim: 'rgba(255,150,150,.6)' });
  puShape(ctx, (p) => p.arc(0, -20, 10, 0, TAU), '#150c1e', { sh: 1.5, rim: 'rgba(255,150,150,.6)' });
  ctx.strokeStyle = '#150c1e';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -28);
  ctx.quadraticCurveTo(-14, -48, -24, -44);
  ctx.moveTo(4, -28);
  ctx.quadraticCurveTo(14, -48, 24, -44);
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(-10 - i * 5, -42 - i);
    ctx.lineTo(-13 - i * 6, -52 - i);
    ctx.moveTo(10 + i * 5, -42 - i);
    ctx.lineTo(13 + i * 6, -52 - i);
  }
  ctx.stroke();
  ctx.fillStyle = stun ? '#8a7a9a' : '#ff4d5a';
  ctx.beginPath();
  ctx.ellipse(-4, -20, 2.6, 3.4, 0.3, 0, TAU);
  ctx.ellipse(4, -20, 2.6, 3.4, -0.3, 0, TAU);
  ctx.ellipse(-7.5, -15, 1.4, 1.8, 0.3, 0, TAU);
  ctx.ellipse(7.5, -15, 1.4, 1.8, -0.3, 0, TAU);
  ctx.fill();
  puPin(ctx, -10, 2);
  puPin(ctx, 10, 2);
  puPin(ctx, 0, 14);
  ctx.restore();
}

/* ============================================================
 * 方案二：剪纸灯彩
 * ============================================================ */
const PA_CHARS = {
  player: { cloak: '#f6ead0', lining: '#c8373a', hair: '#231a2c', skin: '#fbf1dc', legs: '#2c2438', scale: 1, hood: true },
  granny: { cloak: '#6e3a4a', shawl: '#b8373a', lining: '#e2a03c', hair: '#d9d3de', skin: '#f3e0c4', legs: '#2c2438', scale: 1.02, hunch: 3, bun: true, cane: true },
  watch: { cloak: '#2f7f86', lining: '#e8c36a', hair: '#231a2c', skin: '#eccfae', legs: '#2c2438', scale: 1.1, hat: 'cone', spear: true },
  traveler: { cloak: '#c98f45', lining: '#7a4b2a', hair: '#3a2a2a', skin: '#f0d8b8', legs: '#2c2438', scale: 1.02, hat: 'straw', pack: true },
  keeper: { cloak: '#7fd6cc', lining: '#e9fff9', hair: '#e9fff9', skin: '#fff3c8', legs: '#7fd6cc', scale: 1.14, lanternHead: true, ghost: true },
};

function paPiece(ctx, pathFn, fill, o) {
  o = o || {};
  if (ART.flash > 0 && fill.charAt(0) === '#') fill = mix(fill, '#fff4d8', ART.flash);
  const sh = o.sh === undefined ? 1.6 : o.sh;
  if (sh) {
    ctx.save();
    ctx.translate(sh * 0.6, sh);
    ctx.beginPath();
    pathFn(ctx);
    ctx.fillStyle = 'rgba(3,4,12,.45)';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  pathFn(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = o.edge || 'rgba(255,249,234,.95)';
  ctx.lineWidth = o.lw || 1.1;
  ctx.stroke();
}
function paBrad(ctx, x, y) {
  ctx.fillStyle = '#e8c36a';
  ctx.beginPath();
  ctx.arc(x, y, 1.6, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.beginPath();
  ctx.arc(x - 0.5, y - 0.5, 0.55, 0, TAU);
  ctx.fill();
}
/* 花边剪口（锯齿）下摆 */
function paHem(p, x0, x1, y, n, depth) {
  for (let i = 0; i < n; i++) {
    const xa = x0 + ((x1 - x0) * i) / n, xb = x0 + ((x1 - x0) * (i + 1)) / n;
    p.lineTo((xa + xb) / 2, y + depth);
    p.lineTo(xb, y);
  }
}

function paperHumanoid(ctx, x, y, id, t, o) {
  const c = PA_CHARS[id];
  o = o || {};
  const fx = o.faceX || 0, fy = o.faceY === undefined ? 1 : o.faceY;
  const mv = o.moving ? 1 : 0, ph = o.walk || 0;
  const s = (c.scale || 1) * (o.scaleMul || 1);
  const bob = Math.sin(ph * 2) * 1.3 * mv + (c.ghost ? Math.sin(t * 2) * 2 - 3 : 0) - (c.hunch || 0) * 0.3;
  const sw = Math.sin(ph) * 4 * mv;
  const sway = Math.sin(t * 2.1 + (o.seed || 0)) * 1;
  const hy = -33 + bob + (c.hunch || 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (fx < -0.1 ? -1 : 1), s);
  if (c.ghost) ctx.globalAlpha = 0.86;

  ctx.fillStyle = 'rgba(3,4,12,.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 12, 4.5, 0, 0, TAU);
  ctx.fill();

  if (!c.ghost) {
    paPiece(ctx, (p) => { p.rect(-6.5 + sw * 0.6, -9, 5.5, 9); p.rect(1 - sw * 0.6, -9, 5.5, 9); }, c.legs, { sh: 0, edge: 'rgba(255,249,234,.35)' });
  } else {
    paPiece(ctx, (p) => {
      p.moveTo(-10, -8);
      p.quadraticCurveTo(-7, -1, -5, 3 + Math.sin(t * 3) * 1.5);
      p.quadraticCurveTo(-1, -3, 2, 4 + Math.cos(t * 3) * 1.5);
      p.quadraticCurveTo(6, -2, 10, -8);
      p.closePath();
    }, c.cloak);
  }
  if (c.pack) paPiece(ctx, (p) => roundRect(p, -16, -28 + bob, 10, 16, 3), '#7a5234');

  // 尖顶兜帽（主角）
  if (c.hood) {
    paPiece(ctx, (p) => {
      p.moveTo(-9.5, -24 + bob);
      p.quadraticCurveTo(-12, -38 + bob, -3, -50 + bob);
      p.quadraticCurveTo(7, -44 + bob, 9.5, -26 + bob);
      p.closePath();
    }, c.lining);
  }

  // 斗篷（锯齿下摆）
  paPiece(ctx, (p) => {
    p.moveTo(-8, -27 + bob);
    p.lineTo(8, -27 + bob);
    p.quadraticCurveTo(12 + sway, -15 + bob * 0.5, 12.5 + sway, -7);
    paHem(p, 12.5 + sway, -12.5 + sway, -7, 7, 3.2);
    p.quadraticCurveTo(-12 + sway, -15 + bob * 0.5, -8, -27 + bob);
  }, c.cloak);
  // 衬纸
  paPiece(ctx, (p) => { p.moveTo(-2.5, -25 + bob); p.lineTo(3.5, -25 + bob); p.lineTo(6 + sway, -10); p.lineTo(-4 + sway, -10); p.closePath(); }, c.lining, { sh: 0, edge: 'rgba(255,249,234,.5)' });
  // 折痕
  ctx.strokeStyle = 'rgba(60,30,40,.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0.5, -26 + bob);
  ctx.lineTo(1 + sway, -8);
  ctx.stroke();
  // 云纹剪花
  ctx.strokeStyle = 'rgba(255,249,234,.75)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(-7 + sway * 0.6, -15 + bob * 0.5, 2.2, 0.4, 4.6);
  ctx.moveTo(8.5 + sway * 0.6, -17 + bob * 0.5);
  ctx.arc(8.5 + sway * 0.6, -14.5 + bob * 0.5, 2.2, -1.2, 2.6);
  ctx.stroke();
  paBrad(ctx, -6.5, -24 + bob);
  paBrad(ctx, 6.5, -24 + bob);

  if (c.shawl) {
    paPiece(ctx, (p) => { p.moveTo(-10, -28 + bob); p.lineTo(10, -28 + bob); p.lineTo(0, -12 + bob); p.closePath(); }, c.shawl);
    ctx.fillStyle = 'rgba(255,249,234,.8)';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(i * 4, -20 + bob + Math.abs(i) * -1.5, 0.9, 0, TAU);
      ctx.fill();
    }
  }

  // 头
  if (c.lanternHead) {
    ctx.strokeStyle = '#2c2438';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -43 + bob);
    ctx.lineTo(0, -40 + bob);
    ctx.stroke();
    drawPaperLantern(ctx, 0, -32 + bob, 1.55, true, t);
    ctx.fillStyle = '#2c2438';
    ctx.beginPath();
    ctx.arc(-2.4, -32 + bob, 1, 0, TAU);
    ctx.arc(2.4, -32 + bob, 1, 0, TAU);
    ctx.fill();
  } else {
    paPiece(ctx, (p) => p.arc(0, hy, 9, 0, TAU), c.skin);
    if (fy < -0.3) {
      paPiece(ctx, (p) => p.arc(0, hy, 9.4, 0, TAU), c.hair, { sh: 0 });
    } else {
      // 扇贝刘海
      paPiece(ctx, (p) => {
        p.arc(0, hy - 1, 9.5, Math.PI, TAU);
        p.quadraticCurveTo(7, hy - 1.5, 5.5, hy - 3.2);
        p.quadraticCurveTo(3.5, hy - 0.8, 1.5, hy - 3.4);
        p.quadraticCurveTo(-0.5, hy - 0.8, -2.5, hy - 3.4);
        p.quadraticCurveTo(-4.5, hy - 0.8, -6.5, hy - 3.2);
        p.quadraticCurveTo(-8, hy - 1.5, -9.5, hy - 1);
        p.closePath();
      }, c.hair, { sh: 0 });
      const blink = (t * 0.7 + (o.seed || 0)) % 3.7 < 0.12;
      const ex = fx * 2.2;
      ctx.fillStyle = '#231a2c';
      if (blink) {
        ctx.fillRect(-4.8 + ex, hy + 1.8, 3, 0.9);
        ctx.fillRect(1.8 + ex, hy + 1.8, 3, 0.9);
      } else {
        ctx.beginPath();
        ctx.ellipse(-3.3 + ex, hy + 2.2, 1.3, 1.8, 0, 0, TAU);
        ctx.ellipse(3.3 + ex, hy + 2.2, 1.3, 1.8, 0, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(216,80,90,.42)';
      ctx.beginPath();
      ctx.arc(-5.9 + ex, hy + 5, 1.9, 0, TAU);
      ctx.arc(5.9 + ex, hy + 5, 1.9, 0, TAU);
      ctx.fill();
    }
    if (c.bun) paPiece(ctx, (p) => p.arc(-4, hy - 10.5, 4.8, 0, TAU), c.hair, { sh: 0 });
    if (c.hat === 'cone') {
      paPiece(ctx, (p) => { p.moveTo(-16, hy - 3); p.quadraticCurveTo(0, hy - 9, 16, hy - 3); p.lineTo(0, hy - 21); p.closePath(); }, '#d9b25a');
      ctx.strokeStyle = 'rgba(60,30,40,.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < 4; i++) {
        ctx.moveTo(-16 + i * 4, hy - 3 - i * 1.2);
        ctx.lineTo(16 - i * 4, hy - 3 - i * 1.2);
      }
      ctx.stroke();
    } else if (c.hat === 'straw') {
      paPiece(ctx, (p) => p.ellipse(0, hy - 5, 16, 4.2, 0, 0, TAU), '#e2b96a');
      paPiece(ctx, (p) => { p.arc(0, hy - 6, 7.5, Math.PI, TAU); p.closePath(); }, '#d0a550', { sh: 0 });
    }
  }
  if (c.cane) {
    ctx.strokeStyle = '#4a3028';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -14 + bob);
    ctx.lineTo(13, 1);
    ctx.moveTo(10, -14 + bob);
    ctx.quadraticCurveTo(7, -18 + bob, 5, -15 + bob);
    ctx.stroke();
  }
  if (c.spear) {
    ctx.strokeStyle = '#4a3028';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, 1);
    ctx.lineTo(13, -50 + bob);
    ctx.stroke();
    paPiece(ctx, (p) => { p.moveTo(13, -62 + bob); p.lineTo(17, -49 + bob); p.lineTo(9, -49 + bob); p.closePath(); }, '#dfe6f2', { sh: 0 });
  }
  ctx.restore();
}

function paperPlayer(ctx, x, y, p, t) {
  const fx = p.faceX || 0, mv = p.moving ? 1 : 0, ph = p.walk || 0;
  const flip = fx < -0.1 ? -1 : 1;
  const bob = Math.sin(ph * 2) * 1.3 * mv;
  paperHumanoid(ctx, x, y, 'player', t, { faceX: fx, faceY: p.faceY, walk: ph, moving: mv, seed: 1.3 });
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  const tw = Math.sin(t * 5) * 2 + mv * 4;
  paPiece(ctx, (q) => {
    q.moveTo(-5, -26 + bob);
    q.quadraticCurveTo(-13 - tw, -25 + bob, -17 - tw, -17 + bob + Math.sin(t * 6) * 1.5);
    q.lineTo(-13.5 - tw, -14 + bob);
    q.quadraticCurveTo(-9, -21 + bob, -4, -23 + bob);
    q.closePath();
  }, '#c8373a', { sh: 0 });
  ctx.strokeStyle = '#4a3028';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9, -9 + bob);
  ctx.lineTo(13, -44 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#231a2c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(13, -44 + bob);
  ctx.lineTo(13, -40 + bob);
  ctx.stroke();
  drawPaperLantern(ctx, 13, -31 + bob, 1.05, p.lit !== false, t);
  ctx.restore();
}

function paperCat(ctx, x, y, t, o) {
  const dir = o.dir || 1, mv = o.moving ? 1 : 0, ph = o.walk || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * 1.15, 1.15);
  ctx.fillStyle = 'rgba(3,4,12,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 11, 3.5, 0, 0, TAU);
  ctx.fill();
  const bob = Math.sin(ph * 2) * mv, tw = Math.sin(t * 3.2) * 4, sw = Math.sin(ph) * 3 * mv;
  const body = '#1d1728';
  ctx.lineCap = 'round';
  ctx.strokeStyle = body;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -8 + bob);
  ctx.quadraticCurveTo(-17, -10 + bob, -16 + tw * 0.4, -19 + bob + tw * 0.3);
  ctx.stroke();
  paPiece(ctx, (p) => { p.rect(-8 + sw, -5, 3.2, 5.5); p.rect(-3 - sw, -5, 3.2, 5.5); p.rect(2 + sw, -5, 3.2, 5.5); p.rect(6.5 - sw, -5, 3.2, 5.5); }, body, { sh: 0, edge: 'rgba(255,249,234,.3)' });
  paPiece(ctx, (p) => p.ellipse(-1, -9 + bob, 10.5, 6, 0, 0, TAU), body);
  paPiece(ctx, (p) => p.ellipse(5.5, -8 + bob, 3.4, 4, 0, 0, TAU), '#f6ead0', { sh: 0 });
  const hx = 9, hy = -14 + bob;
  paPiece(ctx, (p) => {
    p.moveTo(hx - 6.2, hy + 1);
    p.lineTo(hx - 5.2, hy - 10);
    p.lineTo(hx - 0.5, hy - 6);
    p.lineTo(hx + 4.4, hy - 10.5);
    p.lineTo(hx + 6.2, hy + 1);
    p.quadraticCurveTo(hx + 5, hy + 6.5, hx, hy + 6.5);
    p.quadraticCurveTo(hx - 5.5, hy + 6, hx - 6.2, hy + 1);
  }, body);
  const blink = (t * 0.6) % 4 < 0.12;
  ctx.fillStyle = '#ffc24a';
  if (blink) {
    ctx.fillRect(hx - 3.4, hy - 0.4, 2.6, 0.9);
    ctx.fillRect(hx + 1, hy - 0.4, 2.6, 0.9);
  } else {
    ctx.beginPath();
    ctx.ellipse(hx - 2.1, hy, 1.5, 1.9, 0, 0, TAU);
    ctx.ellipse(hx + 2.3, hy, 1.5, 1.9, 0, 0, TAU);
    ctx.fill();
  }
  paBrad(ctx, hx - 1, hy + 5.5);
  ctx.restore();
}

function paperMoth(ctx, x, y, t, o) {
  const flap = Math.abs(Math.sin(t * 17 + (o.seed || 0)));
  const k = 0.3 + 0.7 * flap;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.tilt || 0);
  paPiece(ctx, (p) => mothWingPath(p, k), '#2a1c44');
  paPiece(ctx, (p) => { p.ellipse(-13, -6 * k, 6, 4 * k + 1, -0.4, 0, TAU); p.ellipse(13, -6 * k, 6, 4 * k + 1, 0.4, 0, TAU); }, '#c8373a', { sh: 0 });
  // 打孔
  ctx.fillStyle = 'rgba(255,249,234,.9)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(-18 + i * 3.6, -2 * k + (i % 2) * 2, 0.8, 0, TAU);
    ctx.arc(18 - i * 3.6, -2 * k + (i % 2) * 2, 0.8, 0, TAU);
    ctx.fill();
  }
  paPiece(ctx, (p) => p.ellipse(0, 1, 3.4, 7.5, 0, 0, TAU), '#140e20', { sh: 0, edge: 'rgba(255,249,234,.4)' });
  ctx.strokeStyle = '#140e20';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-1, -6);
  ctx.quadraticCurveTo(-5, -13, -8, -12);
  ctx.moveTo(1, -6);
  ctx.quadraticCurveTo(5, -13, 8, -12);
  ctx.stroke();
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.arc(-1.5, -4, 1.2, 0, TAU);
  ctx.arc(1.5, -4, 1.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paperBlob(ctx, x, y, t, o) {
  const sq = o.sq || 0;
  const w = 17 * (1 + sq * 0.28), h = 26 * (1 - sq * 0.22);
  const wob = Math.sin(t * 6 + (o.seed || 0)) * 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(3,4,12,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.9, 4, 0, 0, TAU);
  ctx.fill();
  paPiece(ctx, (p) => {
    p.moveTo(-w, 0);
    p.bezierCurveTo(-w - 2, -h * 0.7, -w * 0.55 + wob, -h, wob, -h);
    p.bezierCurveTo(w * 0.55 + wob, -h, w + 2, -h * 0.7, w, 0);
    p.quadraticCurveTo(0, 4, -w, 0);
  }, '#1c2448');
  paPiece(ctx, (p) => { p.ellipse(-w * 0.3, -h * 0.72, w * 0.28, h * 0.16, -0.5, 0, TAU); }, '#34407a', { sh: 0 });
  // 锯齿嘴纸条
  paPiece(ctx, (p) => {
    const my = -h * 0.36;
    p.moveTo(-w * 0.6, my);
    for (let i = 0; i < 6; i++) p.lineTo(-w * 0.6 + (i + 0.5) * (w * 1.2 / 6), my + 4.5);
    for (let i = 5; i >= 0; i--) p.lineTo(-w * 0.6 + (i + 0.5) * (w * 1.2 / 6), my - 0.5);
    p.closePath();
  }, '#ff5a6a', { sh: 0 });
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.ellipse(-5.5, -h * 0.62, 2.4, 3.2, 0.3, 0, TAU);
  ctx.ellipse(5.5, -h * 0.62, 2.4, 3.2, -0.3, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#1c2448';
  ctx.beginPath();
  ctx.arc(-5.2, -h * 0.6, 1.1, 0, TAU);
  ctx.arc(5.8, -h * 0.6, 1.1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function paperSpitter(ctx, x, y, t, o) {
  const open = o.open || 0;
  ctx.save();
  ctx.translate(x, y);
  for (let i = -1; i <= 1; i++) {
    paPiece(ctx, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(i * 16 - 6, -10, i * 22, -3); p.quadraticCurveTo(i * 10 + 4, 3, 0, 0); }, i === 0 ? '#2f6f66' : '#27594f', { sh: 1 });
  }
  const sway = Math.sin(t * 1.8 + (o.seed || 0)) * 2;
  ctx.strokeStyle = '#231a2c';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.quadraticCurveTo(sway, -14, sway, -24);
  ctx.stroke();
  const bx = sway, by = -27;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * (0.35 + open * 0.6);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(a);
    paPiece(ctx, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(-6, -9, 0, -16 - open * 3); p.quadraticCurveTo(6, -9, 0, 0); }, i % 2 ? '#6a2a5a' : '#54204a', { sh: 1 });
    ctx.restore();
  }
  paPiece(ctx, (p) => p.arc(bx, by - 2, 3.6 + open * 3, 0, TAU), open > 0.05 ? '#ff5a6a' : '#9a3444', { sh: 0 });
  ctx.restore();
}

function paperBoss(ctx, x, y, t, o) {
  const stun = o.stun || 0;
  const flap = stun ? -0.35 + Math.sin(t * 20) * 0.04 : Math.sin(t * 4.2) * 0.22;
  ctx.save();
  ctx.translate(x, y);
  for (let m = 1; m >= -1; m -= 2) {
    ctx.save();
    ctx.scale(m, 1);
    paPiece(ctx, (p) => bossWingPath(p, flap), '#2a1c44', { sh: 3 });
    paPiece(ctx, (p) => { p.moveTo(14, -8); p.bezierCurveTo(34, -48 - flap * 26, 80, -46 - flap * 32, 90, -24 - flap * 18); p.bezierCurveTo(78, -4, 44, 2, 14, -1); p.closePath(); }, '#6a2a5a', { sh: 0 });
    paPiece(ctx, (p) => { p.moveTo(14, 6); p.bezierCurveTo(40, 12, 64, 32, 50, 52); p.bezierCurveTo(34, 46, 20, 28, 14, 12); p.closePath(); }, '#3a2a6a', { sh: 0 });
    // 剪纸团花
    ctx.save();
    ctx.translate(62, -28 - flap * 20);
    paPiece(ctx, (p) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; p.ellipse(Math.cos(a) * 7, Math.sin(a) * 7, 4, 2.4, a, 0, TAU); } }, '#c8373a', { sh: 0 });
    ctx.restore();
    paPiece(ctx, (p) => p.arc(62, -28 - flap * 20, 4, 0, TAU), '#ffe9a8', { sh: 0 });
    ctx.fillStyle = 'rgba(255,249,234,.9)';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(24 + i * 9, -6 - flap * 6 + Math.sin(i) * 3, 1.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  paPiece(ctx, (p) => p.ellipse(0, 30, 11, 26, 0, 0, TAU), '#1a1228', { sh: 2 });
  ctx.strokeStyle = 'rgba(255,249,234,.55)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-9 + i, 18 + i * 9);
    ctx.quadraticCurveTo(0, 22 + i * 9, 9 - i, 18 + i * 9);
    ctx.stroke();
  }
  paPiece(ctx, (p) => p.ellipse(0, 0, 14, 17, 0, 0, TAU), '#2a1c44', { sh: 2 });
  paPiece(ctx, (p) => p.arc(0, -20, 10, 0, TAU), '#1a1228', { sh: 1.5 });
  ctx.strokeStyle = '#1a1228';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-4, -28);
  ctx.quadraticCurveTo(-14, -48, -24, -44);
  ctx.moveTo(4, -28);
  ctx.quadraticCurveTo(14, -48, 24, -44);
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(-10 - i * 5, -42 - i);
    ctx.lineTo(-13 - i * 6, -52 - i);
    ctx.moveTo(10 + i * 5, -42 - i);
    ctx.lineTo(13 + i * 6, -52 - i);
  }
  ctx.stroke();
  ctx.fillStyle = stun ? '#8a7a9a' : '#ff4d5a';
  ctx.beginPath();
  ctx.ellipse(-4, -20, 2.6, 3.4, 0.3, 0, TAU);
  ctx.ellipse(4, -20, 2.6, 3.4, -0.3, 0, TAU);
  ctx.ellipse(-7.5, -15, 1.4, 1.8, 0.3, 0, TAU);
  ctx.ellipse(7.5, -15, 1.4, 1.8, -0.3, 0, TAU);
  ctx.fill();
  paBrad(ctx, -10, 2);
  paBrad(ctx, 10, 2);
  ctx.restore();
}

/* ============================================================
 * 方案三：灯影版画
 * ============================================================ */
const PR_CHARS = {
  player: { robe: '#f0e2c0', sash: '#d8432f', hair: INK, skin: '#f6ecd4', legs: '#2c3a6b', scale: 1 },
  granny: { robe: '#7a3a4a', sash: '#e0a23a', hair: '#d9d3de', skin: '#f0dcc0', legs: '#2c3a6b', scale: 1.02, hunch: 3, bun: true, cane: true },
  watch: { robe: '#2c3a6b', sash: '#e0a23a', hair: INK, skin: '#eccfae', legs: '#1f2948', scale: 1.1, hat: 'cone', spear: true },
  traveler: { robe: '#c98a3a', sash: '#3d6b5c', hair: '#2a1c1c', skin: '#f0d8b8', legs: '#2c3a6b', scale: 1.02, hat: 'straw', pack: true },
  keeper: { robe: '#8fd6cc', sash: '#f6ecd4', hair: '#e9fff9', skin: '#e9fff9', legs: '#8fd6cc', scale: 1.14, ghost: true },
};

function prShape(ctx, pathFn, fill, lw, noFill) {
  if (!noFill) {
    if (ART.flash > 0 && fill.charAt(0) === '#') fill = mix(fill, '#fff4d8', ART.flash);
    ctx.save();
    ctx.translate(1.5, 1); // 套色错版
    ctx.beginPath();
    pathFn(ctx);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  pathFn(ctx);
  ctx.strokeStyle = INK;
  ctx.lineWidth = lw || 2;
  ctx.lineJoin = 'round';
  ctx.stroke();
}
function prHatch(ctx, pathFn, x0, y0, x1, y1, gap, alpha) {
  ctx.save();
  ctx.beginPath();
  pathFn(ctx);
  ctx.clip();
  ctx.strokeStyle = 'rgba(21,14,20,' + (alpha || 0.5) + ')';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let d = x0 - (y1 - y0); d < x1; d += gap) {
    ctx.moveTo(d, y1);
    ctx.lineTo(d + (y1 - y0), y0);
  }
  ctx.stroke();
  ctx.restore();
}

function printHumanoid(ctx, x, y, id, t, o) {
  const c = PR_CHARS[id];
  o = o || {};
  const fx = o.faceX || 0, fy = o.faceY === undefined ? 1 : o.faceY;
  const mv = o.moving ? 1 : 0, ph = o.walk || 0;
  const s = (c.scale || 1) * (o.scaleMul || 1);
  const bob = Math.sin(ph * 2) * 1.3 * mv + (c.ghost ? Math.sin(t * 2) * 2 - 3 : 0) - (c.hunch || 0) * 0.3;
  const sw = Math.sin(ph) * 4 * mv;
  const sway = Math.sin(t * 2.1 + (o.seed || 0)) * 1;
  const hy = -33 + bob + (c.hunch || 0);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (fx < -0.1 ? -1 : 1), s);
  if (c.ghost) ctx.globalAlpha = 0.86;

  ctx.fillStyle = 'rgba(3,4,12,.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 12, 4.5, 0, 0, TAU);
  ctx.fill();

  if (!c.ghost) {
    prShape(ctx, (p) => { p.rect(-6.5 + sw * 0.6, -9, 5.5, 9); p.rect(1 - sw * 0.6, -9, 5.5, 9); }, c.legs, 1.8);
  } else {
    prShape(ctx, (p) => {
      p.moveTo(-9, -9);
      p.quadraticCurveTo(-6, -2, -4, 3 + Math.sin(t * 3) * 1.5);
      p.quadraticCurveTo(0, -3, 3, 4 + Math.cos(t * 3) * 1.5);
      p.quadraticCurveTo(7, -2, 9, -9);
      p.closePath();
    }, c.robe, 1.8);
  }
  if (c.pack) prShape(ctx, (p) => roundRect(p, -16, -28 + bob, 10, 16, 3), '#7a5234', 1.8);

  const robe = (p) => {
    p.moveTo(-8, -27 + bob);
    p.lineTo(8, -27 + bob);
    p.quadraticCurveTo(12 + sway, -15 + bob * 0.5, 12.5 + sway, -5);
    p.quadraticCurveTo(0, -2, -12.5 + sway, -5);
    p.quadraticCurveTo(-12 + sway, -15 + bob * 0.5, -8, -27 + bob);
  };
  prShape(ctx, robe, c.robe, 2.2);
  prHatch(ctx, robe, -13, -27, 0, -4, 3.2, 0.45);
  // 腰带
  prShape(ctx, (p) => { p.moveTo(-11.5 + sway, -10); p.quadraticCurveTo(0, -7, 11.5 + sway, -10); p.lineTo(11.8 + sway, -7.5); p.quadraticCurveTo(0, -4.5, -11.8 + sway, -7.5); p.closePath(); }, c.sash, 1.4);
  // 衣襟
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-3, -27 + bob);
  ctx.lineTo(4 + sway, -10);
  ctx.stroke();

  // 头
  prShape(ctx, (p) => p.arc(0, hy, 9, 0, TAU), c.skin, 2.2);
  if (fy < -0.3) {
    prShape(ctx, (p) => p.arc(0, hy, 9, 0, TAU), c.hair, 2.2);
  } else {
    prShape(ctx, (p) => {
      p.arc(0, hy - 1, 9.3, Math.PI, TAU);
      p.quadraticCurveTo(4, hy - 3, -9.3, hy - 1.5);
      p.closePath();
    }, c.hair, 1.6);
    // 刻线
    ctx.strokeStyle = 'rgba(246,236,212,.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let i = -2; i <= 2; i++) {
      ctx.moveTo(i * 2.6, hy - 7.5);
      ctx.lineTo(i * 2.9, hy - 4.2);
    }
    ctx.stroke();
    const ex = fx * 2.2;
    const blink = (t * 0.7 + (o.seed || 0)) % 3.7 < 0.12;
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    if (blink) {
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-4.8 + ex, hy + 2.2);
      ctx.lineTo(-1.8 + ex, hy + 2.2);
      ctx.moveTo(1.8 + ex, hy + 2.2);
      ctx.lineTo(4.8 + ex, hy + 2.2);
      ctx.stroke();
    } else {
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-3.6 + ex, hy + 0.8);
      ctx.lineTo(-3 + ex, hy + 3.4);
      ctx.moveTo(3.6 + ex, hy + 0.8);
      ctx.lineTo(3 + ex, hy + 3.4);
      ctx.stroke();
    }
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(-5.6 + ex, hy - 1.6);
    ctx.lineTo(-1.6 + ex, hy - 0.8);
    ctx.moveTo(5.6 + ex, hy - 1.6);
    ctx.lineTo(1.6 + ex, hy - 0.8);
    ctx.stroke();
    ctx.fillStyle = '#d8432f';
    ctx.beginPath();
    ctx.arc(-6 + ex, hy + 4.8, 1.7, 0, TAU);
    ctx.arc(6 + ex, hy + 4.8, 1.7, 0, TAU);
    ctx.fill();
  }
  if (c.bun) prShape(ctx, (p) => p.arc(-4, hy - 10.5, 4.8, 0, TAU), c.hair, 1.8);
  if (c.hat === 'cone') {
    prShape(ctx, (p) => { p.moveTo(-16, hy - 3); p.quadraticCurveTo(0, hy - 9, 16, hy - 3); p.lineTo(0, hy - 21); p.closePath(); }, '#e0a23a', 2.2);
    prHatch(ctx, (p) => { p.moveTo(-16, hy - 3); p.quadraticCurveTo(0, hy - 9, 16, hy - 3); p.lineTo(0, hy - 21); p.closePath(); }, -16, hy - 21, 16, hy - 3, 3, 0.4);
  } else if (c.hat === 'straw') {
    prShape(ctx, (p) => p.ellipse(0, hy - 5, 16, 4.2, 0, 0, TAU), '#e0b060', 2);
    prShape(ctx, (p) => { p.arc(0, hy - 6, 7.5, Math.PI, TAU); p.closePath(); }, '#c98a3a', 2);
  }
  if (c.cane) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(10, -14 + bob);
    ctx.lineTo(13, 1);
    ctx.stroke();
  }
  if (c.spear) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, 1);
    ctx.lineTo(13, -50 + bob);
    ctx.stroke();
    prShape(ctx, (p) => { p.moveTo(13, -62 + bob); p.lineTo(17, -49 + bob); p.lineTo(9, -49 + bob); p.closePath(); }, '#f6ecd4', 1.6);
  }
  ctx.restore();
}

function printPlayer(ctx, x, y, p, t) {
  const fx = p.faceX || 0, mv = p.moving ? 1 : 0, ph = p.walk || 0;
  const flip = fx < -0.1 ? -1 : 1;
  const bob = Math.sin(ph * 2) * 1.3 * mv;
  printHumanoid(ctx, x, y, 'player', t, { faceX: fx, faceY: p.faceY, walk: ph, moving: mv, seed: 1.3 });
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  const tw = Math.sin(t * 5) * 2 + mv * 4;
  prShape(ctx, (q) => {
    q.moveTo(-5, -26 + bob);
    q.quadraticCurveTo(-13 - tw, -25 + bob, -17 - tw, -17 + bob + Math.sin(t * 6) * 1.5);
    q.lineTo(-13.5 - tw, -14 + bob);
    q.quadraticCurveTo(-9, -21 + bob, -4, -23 + bob);
    q.closePath();
  }, '#d8432f', 1.6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(9, -9 + bob);
  ctx.lineTo(13, -44 + bob);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(13, -44 + bob);
  ctx.lineTo(13, -40 + bob);
  ctx.stroke();
  drawPaperLantern(ctx, 13, -31 + bob, 1.05, p.lit !== false, t);
  ctx.restore();
}

function printCat(ctx, x, y, t, o) {
  const dir = o.dir || 1, mv = o.moving ? 1 : 0, ph = o.walk || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * 1.15, 1.15);
  ctx.fillStyle = 'rgba(3,4,12,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 11, 3.5, 0, 0, TAU);
  ctx.fill();
  const bob = Math.sin(ph * 2) * mv, tw = Math.sin(t * 3.2) * 4, sw = Math.sin(ph) * 3 * mv;
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-9, -8 + bob);
  ctx.quadraticCurveTo(-17, -10 + bob, -16 + tw * 0.4, -19 + bob + tw * 0.3);
  ctx.stroke();
  prShape(ctx, (p) => { p.rect(-8 + sw, -5, 3.2, 5.5); p.rect(-3 - sw, -5, 3.2, 5.5); p.rect(2 + sw, -5, 3.2, 5.5); p.rect(6.5 - sw, -5, 3.2, 5.5); }, '#1d1728', 1.4);
  prShape(ctx, (p) => p.ellipse(-1, -9 + bob, 10.5, 6, 0, 0, TAU), '#1d1728', 2);
  const hx = 9, hy = -14 + bob;
  prShape(ctx, (p) => {
    p.moveTo(hx - 6.2, hy + 1);
    p.lineTo(hx - 5.2, hy - 10);
    p.lineTo(hx - 0.5, hy - 6);
    p.lineTo(hx + 4.4, hy - 10.5);
    p.lineTo(hx + 6.2, hy + 1);
    p.quadraticCurveTo(hx + 5, hy + 6.5, hx, hy + 6.5);
    p.quadraticCurveTo(hx - 5.5, hy + 6, hx - 6.2, hy + 1);
  }, '#1d1728', 2);
  const blink = (t * 0.6) % 4 < 0.12;
  ctx.fillStyle = '#e0a23a';
  if (blink) {
    ctx.fillRect(hx - 3.4, hy - 0.4, 2.6, 0.9);
    ctx.fillRect(hx + 1, hy - 0.4, 2.6, 0.9);
  } else {
    ctx.beginPath();
    ctx.ellipse(hx - 2.1, hy, 1.5, 1.9, 0, 0, TAU);
    ctx.ellipse(hx + 2.3, hy, 1.5, 1.9, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = '#d8432f';
  ctx.beginPath();
  ctx.arc(hx - 1, hy + 5.5, 1.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function printMoth(ctx, x, y, t, o) {
  const flap = Math.abs(Math.sin(t * 17 + (o.seed || 0)));
  const k = 0.3 + 0.7 * flap;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.tilt || 0);
  const w = (p) => mothWingPath(p, k);
  prShape(ctx, w, '#2c3a6b', 2);
  prHatch(ctx, w, -24, -18, 24, 14, 3, 0.4);
  ctx.fillStyle = '#d8432f';
  ctx.beginPath();
  ctx.arc(-14, -7 * k, 3, 0, TAU);
  ctx.arc(14, -7 * k, 3, 0, TAU);
  ctx.fill();
  prShape(ctx, (p) => p.ellipse(0, 1, 3.4, 7.5, 0, 0, TAU), '#f0e2c0', 1.6);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-1, -6);
  ctx.quadraticCurveTo(-5, -13, -8, -12);
  ctx.moveTo(1, -6);
  ctx.quadraticCurveTo(5, -13, 8, -12);
  ctx.stroke();
  ctx.fillStyle = '#d8432f';
  ctx.beginPath();
  ctx.arc(-1.5, -4, 1.2, 0, TAU);
  ctx.arc(1.5, -4, 1.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function printBlob(ctx, x, y, t, o) {
  const sq = o.sq || 0;
  const w = 17 * (1 + sq * 0.28), h = 26 * (1 - sq * 0.22);
  const wob = Math.sin(t * 6 + (o.seed || 0)) * 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(3,4,12,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.9, 4, 0, 0, TAU);
  ctx.fill();
  const b = (p) => {
    p.moveTo(-w, 0);
    p.bezierCurveTo(-w - 2, -h * 0.7, -w * 0.55 + wob, -h, wob, -h);
    p.bezierCurveTo(w * 0.55 + wob, -h, w + 2, -h * 0.7, w, 0);
    p.quadraticCurveTo(0, 4, -w, 0);
  };
  prShape(ctx, b, '#2c3a6b', 2.4);
  prHatch(ctx, b, -w - 2, -h, w + 2, 2, 3.4, 0.5);
  prShape(ctx, (p) => {
    const my = -h * 0.36;
    p.moveTo(-w * 0.6, my);
    for (let i = 0; i < 6; i++) p.lineTo(-w * 0.6 + (i + 0.5) * (w * 1.2 / 6), my + 4.5);
    for (let i = 5; i >= 0; i--) p.lineTo(-w * 0.6 + (i + 0.5) * (w * 1.2 / 6), my - 0.5);
    p.closePath();
  }, '#d8432f', 1.2);
  ctx.fillStyle = '#f6ecd4';
  ctx.beginPath();
  ctx.ellipse(-5.5, -h * 0.64, 2.8, 3.4, 0.3, 0, TAU);
  ctx.ellipse(5.5, -h * 0.64, 2.8, 3.4, -0.3, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-5.5, -h * 0.64, 2.8, 3.4, 0.3, 0, TAU);
  ctx.ellipse(5.5, -h * 0.64, 2.8, 3.4, -0.3, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(-5.2, -h * 0.63, 1.1, 0, TAU);
  ctx.arc(5.8, -h * 0.63, 1.1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function printSpitter(ctx, x, y, t, o) {
  const open = o.open || 0;
  ctx.save();
  ctx.translate(x, y);
  for (let i = -1; i <= 1; i++) {
    prShape(ctx, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(i * 16 - 6, -10, i * 22, -3); p.quadraticCurveTo(i * 10 + 4, 3, 0, 0); }, i === 0 ? '#3d6b5c' : '#2f5548', 1.8);
  }
  const sway = Math.sin(t * 1.8 + (o.seed || 0)) * 2;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.quadraticCurveTo(sway, -14, sway, -24);
  ctx.stroke();
  const bx = sway, by = -27;
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * (0.35 + open * 0.6);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(a);
    prShape(ctx, (p) => { p.moveTo(0, 0); p.quadraticCurveTo(-6, -9, 0, -16 - open * 3); p.quadraticCurveTo(6, -9, 0, 0); }, i % 2 ? '#d8432f' : '#b8342a', 1.8);
    ctx.restore();
  }
  prShape(ctx, (p) => p.arc(bx, by - 2, 3.6 + open * 3, 0, TAU), open > 0.05 ? '#f6ecd4' : '#e0a23a', 1.6);
  ctx.restore();
}

function printBoss(ctx, x, y, t, o) {
  const stun = o.stun || 0;
  const flap = stun ? -0.35 + Math.sin(t * 20) * 0.04 : Math.sin(t * 4.2) * 0.22;
  ctx.save();
  ctx.translate(x, y);
  for (let m = 1; m >= -1; m -= 2) {
    ctx.save();
    ctx.scale(m, 1);
    const w = (p) => bossWingPath(p, flap);
    prShape(ctx, w, '#2c3a6b', 3);
    prHatch(ctx, w, 5, -70, 104, 62, 4.5, 0.42);
    prShape(ctx, (p) => { p.moveTo(14, -8); p.bezierCurveTo(34, -48 - flap * 26, 80, -46 - flap * 32, 90, -24 - flap * 18); p.bezierCurveTo(78, -4, 44, 2, 14, -1); p.closePath(); }, '#b8342a', 1.8);
    prShape(ctx, (p) => { p.moveTo(14, 6); p.bezierCurveTo(40, 12, 64, 32, 50, 52); p.bezierCurveTo(34, 46, 20, 28, 14, 12); p.closePath(); }, '#e0a23a', 1.8);
    prShape(ctx, (p) => p.arc(62, -28 - flap * 20, 9, 0, TAU), '#f0e2c0', 2);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(62, -28 - flap * 20, 4, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      ctx.moveTo(22 + i * 10, -8 - flap * 6);
      ctx.lineTo(26 + i * 10, -3 - flap * 6);
    }
    ctx.stroke();
    ctx.restore();
  }
  const ab = (p) => p.ellipse(0, 30, 11, 26, 0, 0, TAU);
  prShape(ctx, ab, '#f0e2c0', 2.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-9 + i, 18 + i * 9);
    ctx.quadraticCurveTo(0, 22 + i * 9, 9 - i, 18 + i * 9);
    ctx.stroke();
  }
  prShape(ctx, (p) => p.ellipse(0, 0, 14, 17, 0, 0, TAU), '#2c3a6b', 2.6);
  prShape(ctx, (p) => p.arc(0, -20, 10, 0, TAU), '#f0e2c0', 2.4);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-4, -28);
  ctx.quadraticCurveTo(-14, -48, -24, -44);
  ctx.moveTo(4, -28);
  ctx.quadraticCurveTo(14, -48, 24, -44);
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(-10 - i * 5, -42 - i);
    ctx.lineTo(-13 - i * 6, -52 - i);
    ctx.moveTo(10 + i * 5, -42 - i);
    ctx.lineTo(13 + i * 6, -52 - i);
  }
  ctx.stroke();
  ctx.fillStyle = stun ? '#8a7a9a' : '#d8432f';
  ctx.beginPath();
  ctx.ellipse(-4, -20, 2.6, 3.4, 0.3, 0, TAU);
  ctx.ellipse(4, -20, 2.6, 3.4, -0.3, 0, TAU);
  ctx.ellipse(-7.5, -15, 1.4, 1.8, 0.3, 0, TAU);
  ctx.ellipse(7.5, -15, 1.4, 1.8, -0.3, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/* ================= 分发 ================= */
const STYLE_IMPL = {
  puppet: { humanoid: puppetHumanoid, player: puppetPlayer, cat: puppetCat, moth: puppetMoth, blob: puppetBlob, spitter: puppetSpitter, boss: puppetBoss },
  paper: { humanoid: paperHumanoid, player: paperPlayer, cat: paperCat, moth: paperMoth, blob: paperBlob, spitter: paperSpitter, boss: paperBoss },
  print: { humanoid: printHumanoid, player: printPlayer, cat: printCat, moth: printMoth, blob: printBlob, spitter: printSpitter, boss: printBoss },
};
function styleImpl() {
  return STYLE_IMPL[STYLE.name] || STYLE_IMPL.puppet;
}
