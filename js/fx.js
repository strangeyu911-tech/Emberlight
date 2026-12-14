'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — fx.js
 * 粒子 / 飘字 / 光环 / 动态光照（半分辨率光照图 + 暖色叠加辉光）
 * ============================================================ */

const FX = {
  parts: [],
  texts: [],
  rings: [],

  clear() {
    this.parts.length = 0;
    this.texts.length = 0;
    this.rings.length = 0;
  },

  spawn(o) {
    if (this.parts.length < 700) this.parts.push(o);
  },

  burst(x, y, n, o) {
    for (let i = 0; i < n; i++) {
      const a = o.a0 !== undefined ? rand(o.a0, o.a1) : rand(0, TAU);
      const sp = rand(o.s0, o.s1);
      const life = rand(o.l0, o.l1);
      this.spawn({
        x: x + rand(-1, 1) * (o.spread || 0),
        y: y + rand(-1, 1) * (o.spread || 0),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life,
        max: life,
        size: rand(o.z0, o.z1),
        color: o.cols[(Math.random() * o.cols.length) | 0],
        add: !!o.add,
        grav: o.grav || 0,
        drag: o.drag === undefined ? 2.2 : o.drag,
        type: o.type || 'dot',
        grow: o.grow || 0,
      });
    }
  },

  text(x, y, str, color, size) {
    this.texts.push({ x, y, str, color: color || '#fff', size: size || 15, life: 0.9, max: 0.9 });
  },

  ring(x, y, r0, r1, color, dur, lw) {
    this.rings.push({ x, y, r0, r1, color, life: dur || 0.5, max: dur || 0.5, lw: lw || 3 });
  },

  update(dt) {
    const ps = this.parts;
    for (let i = ps.length - 1; i >= 0; i--) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) {
        ps[i] = ps[ps.length - 1];
        ps.pop();
        continue;
      }
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k + p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.size = Math.max(0, p.size + p.grow * dt);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 26 * dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
  },

  /* 光照之前绘制（会被黑暗压暗） */
  drawPre(ctx, camX, camY) {
    const ps = this.parts;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (p.add) continue;
      const a = clamp(p.life / p.max, 0, 1);
      ctx.globalAlpha = a * (p.type === 'soft' ? 0.5 : 0.9);
      ctx.fillStyle = p.color;
      const x = p.x - camX, y = p.y - camY;
      if (p.type === 'streak') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.1, p.size);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - p.vx * 0.035, y - p.vy * 0.035);
        ctx.stroke();
      } else {
        const r = Math.max(0, p.size);
        if (r <= 0.01) continue;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  },

  /* 光照之后绘制（自发光） */
  drawPost(ctx, camX, camY) {
    const ps = this.parts;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (!p.add) continue;
      const a = clamp(p.life / p.max, 0, 1);
      const x = p.x - camX, y = p.y - camY;
      if (p.type === 'streak') {
        ctx.globalAlpha = a;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(0.1, p.size);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - p.vx * 0.04, y - p.vy * 0.04);
        ctx.stroke();
      } else {
        const r = Math.max(0, p.size);
        if (r <= 0.01) continue;
        ctx.globalAlpha = a * (p.type === 'soft' ? 0.35 : 0.9);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
      }
    }
    for (let i = 0; i < this.rings.length; i++) {
      const r = this.rings[i];
      const k = 1 - r.life / r.max;
      ctx.globalAlpha = (1 - k) * 0.85;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = Math.max(0.1, r.lw * (1 - k * 0.6));
      ctx.beginPath();
      ctx.arc(r.x - camX, r.y - camY, Math.max(0, lerp(r.r0, r.r1, ease.outCubic(k))), 0, TAU);
      ctx.stroke();
    }
    ctx.restore();
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < this.texts.length; i++) {
      const t = this.texts[i];
      const a = clamp(t.life / (t.max * 0.5), 0, 1);
      ctx.globalAlpha = a;
      ctx.font = 'bold ' + t.size + 'px ' + FONT_BODY;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = 'rgba(10,8,22,.85)';
      ctx.strokeText(t.str, t.x - camX, t.y - camY);
      ctx.fillStyle = t.color;
      ctx.fillText(t.str, t.x - camX, t.y - camY);
    }
    ctx.globalAlpha = 1;
  },
};

/* ================= 动态光照 ================= */
const Light = {
  list: [],
  cv: null,
  g: null,
  init() {
    this.cv = document.createElement('canvas');
    this.cv.width = W / 2;
    this.cv.height = H / 2;
    this.g = this.cv.getContext('2d');
  },
  clear() {
    this.list.length = 0;
  },
  add(x, y, r, a, color) {
    if (!(r > 0)) return;
    this.list.push({ x, y, r, a: a === undefined ? 1 : a, color: color || '#ffb24a' });
  },
  render(ctx, camX, camY, ambient) {
    const g = this.g, k = 0.5, lw = W * k, lh = H * k;
    g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, lw, lh);
    g.fillStyle = 'rgba(5,7,20,' + ambient + ')';
    g.fillRect(0, 0, lw, lh);
    g.globalCompositeOperation = 'destination-out';
    const L = this.list;
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      const x = (l.x - camX) * k, y = (l.y - camY) * k, r = l.r * k;
      if (x < -r || y < -r || x > lw + r || y > lh + r) continue;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(0,0,0,' + l.a + ')');
      gr.addColorStop(0.5, 'rgba(0,0,0,' + l.a * 0.86 + ')');
      gr.addColorStop(0.8, 'rgba(0,0,0,' + l.a * 0.42 + ')');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.cv, 0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < L.length; i++) {
      const l = L[i];
      if (!l.color) continue;
      const x = l.x - camX, y = l.y - camY, r = l.r * 0.85;
      if (x < -r || y < -r || x > W + r || y > H + r) continue;
      const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, rgba(l.color, 0.2 * l.a));
      gr.addColorStop(1, rgba(l.color, 0));
      ctx.fillStyle = gr;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  },
};
