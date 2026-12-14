'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — art.js
 * 剪纸 / 皮影风格的全程序化美术：地面、道具、角色、敌人、Boss
 * 所有图形都由路径 + 分层纸片阴影构成，不依赖任何外部图片
 * ============================================================ */

const PAL = {
  bg: '#070914',
  grass: '#22394b',
  path: '#4b465c',
  cliff: '#171c36',
  cliffTop: '#283058',
  cliffFace: '#0e1226',
  water: '#123049',
  pine1: '#101d30',
  pine2: '#17293e',
  pine3: '#1e364c',
  leaf1: '#18273f',
  leaf2: '#213450',
  trunk: '#231b2b',
  paper: '#f3e6c9',
  ink: '#1b1626',
  ember: '#ffb24a',
  emberHot: '#ffe2a0',
  flame: '#ff7a2f',
  crimson: '#d2443e',
  teal: '#4fb3a5',
  gold: '#e8c36a',
};

const ART = { flash: 0, t: 0 };

const _rgbCache = {};
function rgb(hex) {
  let c = _rgbCache[hex];
  if (!c) {
    const n = parseInt(hex.slice(1), 16);
    c = _rgbCache[hex] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  return c;
}
function rgba(hex, a) {
  const c = rgb(hex);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}
function mix(h1, h2, t) {
  const a = rgb(h1), b = rgb(h2);
  return (
    'rgb(' +
    Math.round(a[0] + (b[0] - a[0]) * t) + ',' +
    Math.round(a[1] + (b[1] - a[1]) * t) + ',' +
    Math.round(a[2] + (b[2] - a[2]) * t) + ')'
  );
}

/* 纸片：先画一层偏移的暗影，再画本体，最后描一道纸边高光 */
function paper(ctx, pathFn, fill, o) {
  o = o || {};
  const sh = o.sh === undefined ? 2 : o.sh;
  if (ART.flash > 0 && fill.charAt(0) === '#') fill = mix(fill, '#fff4d8', ART.flash);
  if (sh) {
    ctx.save();
    ctx.translate(sh * 0.5, sh);
    ctx.beginPath();
    pathFn(ctx);
    ctx.fillStyle = 'rgba(3,4,12,' + (o.shA || 0.42) + ')';
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  pathFn(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  if (o.edge) {
    ctx.strokeStyle = o.edge;
    ctx.lineWidth = o.lw || 1;
    ctx.stroke();
  }
}

/* ================= 地面（预渲染成一张大图） ================= */
function isPathCh(ch) {
  return ch === ',' || ch === '>' || ch === 'G' || ch === 'P';
}

function buildGroundCanvas(tiles, w, h, seed) {
  const cv = document.createElement('canvas');
  cv.width = w * TS;
  cv.height = h * TS;
  const g = cv.getContext('2d');
  const rnd = mulberry(seed);
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : tiles[y][x]);
  const blot = (px, py, cols, n) => {
    for (let k = 0; k < n; k++) {
      g.fillStyle = cols[(rnd() * cols.length) | 0];
      g.beginPath();
      g.ellipse(px + rnd() * TS, py + rnd() * TS, 5 + rnd() * 10, 3 + rnd() * 6, rnd() * 3, 0, TAU);
      g.fill();
    }
  };

  // pass 1：底色
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = tiles[y][x], px = x * TS, py = y * TS;
      if (ch === '#') {
        g.fillStyle = PAL.cliff;
        g.fillRect(px, py, TS, TS);
      } else if (ch === '~') {
        g.fillStyle = PAL.water;
        g.fillRect(px, py, TS, TS);
      } else if (isPathCh(ch)) {
        g.fillStyle = PAL.path;
        g.fillRect(px, py, TS, TS);
        blot(px, py, ['rgba(96,88,116,.20)', 'rgba(20,16,30,.24)'], 3);
      } else {
        g.fillStyle = PAL.grass;
        g.fillRect(px, py, TS, TS);
        blot(px, py, ['rgba(58,100,108,.17)', 'rgba(8,16,28,.24)'], 3);
      }
    }
  }

  // pass 2：小路的毛边
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!isPathCh(tiles[y][x])) continue;
      const px = x * TS, py = y * TS;
      const dirs = [
        [0, -1, 0, 1],
        [0, 1, 0, -1],
        [-1, 0, 1, 0],
        [1, 0, -1, 0],
      ];
      g.save();
      g.beginPath();
      g.rect(px, py, TS, TS);
      g.clip();
      for (const d of dirs) {
        if (isPathCh(at(x + d[0], y + d[1]))) continue;
        g.fillStyle = PAL.grass;
        for (let i = 0; i < 4; i++) {
          const along = 4 + i * 8 + rnd() * 4;
          const depth = 2 + rnd() * 5;
          const cx = px + (d[0] ? (d[0] > 0 ? TS - depth + 4 : depth - 4) : along);
          const cy = py + (d[1] ? (d[1] > 0 ? TS - depth + 4 : depth - 4) : along);
          g.beginPath();
          g.arc(cx, cy, 5 + rnd() * 3, 0, TAU);
          g.fill();
        }
      }
      g.restore();
    }
  }

  // pass 3：岩壁明暗 + 投影
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (tiles[y][x] !== '#') continue;
      const px = x * TS, py = y * TS;
      if (at(x, y - 1) !== '#') {
        g.fillStyle = PAL.cliffTop;
        g.fillRect(px, py, TS, 7);
        g.fillStyle = 'rgba(150,175,230,.16)';
        g.fillRect(px, py + 1, TS, 2);
      }
      if (at(x, y + 1) !== '#') {
        g.fillStyle = PAL.cliffFace;
        g.fillRect(px, py + TS - 13, TS, 13);
        g.strokeStyle = 'rgba(120,140,200,.12)';
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 0; i < 3; i++) {
          const lx = px + 4 + rnd() * 24;
          g.moveTo(lx, py + TS - 12);
          g.lineTo(lx + (rnd() - 0.5) * 4, py + TS);
        }
        g.stroke();
      }
      if (at(x - 1, y) !== '#') {
        g.fillStyle = 'rgba(150,175,230,.07)';
        g.fillRect(px, py, 3, TS);
      }
      if (at(x + 1, y) !== '#') {
        g.fillStyle = 'rgba(0,0,0,.22)';
        g.fillRect(px + TS - 4, py, 4, TS);
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (tiles[y][x] === '#' || at(x, y - 1) !== '#') continue;
      const px = x * TS, py = y * TS;
      const gr = g.createLinearGradient(0, py, 0, py + 16);
      gr.addColorStop(0, 'rgba(3,4,12,.55)');
      gr.addColorStop(1, 'rgba(3,4,12,0)');
      g.fillStyle = gr;
      g.fillRect(px, py, TS, 16);
    }
  }

  // pass 4：草叶、花、高草、木桥
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = tiles[y][x], px = x * TS, py = y * TS;
      if (ch === '~' || ch === '#') continue;
      if (ch === 'B') {
        g.fillStyle = '#4a3a44';
        g.fillRect(px, py, TS, TS);
        g.strokeStyle = 'rgba(20,14,24,.5)';
        g.lineWidth = 1;
        g.beginPath();
        for (let i = 1; i < 4; i++) {
          g.moveTo(px + i * 8, py);
          g.lineTo(px + i * 8, py + TS);
        }
        g.stroke();
        g.fillStyle = 'rgba(240,220,180,.10)';
        g.fillRect(px, py, TS, 3);
        continue;
      }
      if (!isPathCh(ch)) {
        g.strokeStyle = 'rgba(86,140,146,.42)';
        g.lineWidth = 1;
        const n = ch === 'g' ? 9 : 2;
        for (let i = 0; i < n; i++) {
          const gx = px + rnd() * TS, gy = py + rnd() * TS;
          const hgt = ch === 'g' ? 6 + rnd() * 7 : 3 + rnd() * 3;
          g.beginPath();
          g.moveTo(gx - 1.5, gy);
          g.quadraticCurveTo(gx, gy - hgt * 0.6, gx + rnd() * 3 - 1, gy - hgt);
          g.moveTo(gx + 1.5, gy);
          g.quadraticCurveTo(gx + 2, gy - hgt * 0.5, gx + 3 + rnd() * 2, gy - hgt * 0.8);
          g.stroke();
        }
      }
      if (ch === 'f') {
        const cols = ['#f3e6c9', '#e8a0a0', '#a8dcd4', '#e8c36a'];
        for (let i = 0; i < 4; i++) {
          const fx = px + 4 + rnd() * 24, fy = py + 4 + rnd() * 24;
          g.strokeStyle = 'rgba(86,140,146,.6)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(fx, fy);
          g.lineTo(fx, fy + 4);
          g.stroke();
          g.fillStyle = cols[(rnd() * cols.length) | 0];
          g.beginPath();
          g.arc(fx, fy, 1.6 + rnd() * 0.8, 0, TAU);
          g.fill();
        }
      }
    }
  }
  return cv;
}

/* 水面（逐帧动画） */
function drawWater(ctx, tiles, w, h, camX, camY, t) {
  const x0 = Math.max(0, Math.floor(camX / TS)), x1 = Math.min(w - 1, Math.floor((camX + W) / TS));
  const y0 = Math.max(0, Math.floor(camY / TS)), y1 = Math.min(h - 1, Math.floor((camY + H) / TS));
  const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? '#' : tiles[y][x]);
  ctx.lineWidth = 1.2;
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      if (tiles[y][x] !== '~') continue;
      const px = x * TS, py = y * TS;
      if (at(x, y - 1) !== '~') {
        ctx.fillStyle = 'rgba(3,6,16,.5)';
        ctx.fillRect(px, py, TS, 5);
        ctx.fillStyle = 'rgba(170,225,235,.34)';
        ctx.fillRect(px, py + 5 + Math.sin(t * 2 + x) * 0.8, TS, 1.6);
      }
      ctx.strokeStyle = 'rgba(120,190,215,.26)';
      for (let i = 0; i < 2; i++) {
        const ph = (t * 0.3 + x * 0.37 + y * 0.61 + i * 0.5) % 1;
        const yy = py + 11 + i * 12 + Math.sin(t * 1.3 + x + i) * 1.5;
        const len = 4 + 8 * Math.sin(ph * Math.PI);
        ctx.beginPath();
        ctx.moveTo(px + 16 - len, yy);
        ctx.quadraticCurveTo(px + 16, yy - 2.5, px + 16 + len, yy);
        ctx.stroke();
      }
    }
  }
}

/* ================= 场景道具 ================= */
function drawPine(ctx, x, y, s) {
  paper(ctx, (p) => p.rect(x - 3 * s, y - 14 * s, 6 * s, 14 * s), PAL.trunk, { sh: 0 });
  const tiers = [[10, 25, 30], [24, 21, 26], [37, 16, 24]];
  const c = [PAL.pine3, PAL.pine2, PAL.pine1];
  for (let i = 0; i < 3; i++) {
    const ty = y - tiers[i][0] * s, hw = tiers[i][1] * s, ht = tiers[i][2] * s;
    paper(
      ctx,
      (p) => {
        p.moveTo(x, ty - ht);
        p.quadraticCurveTo(x + hw * 0.45, ty - ht * 0.35, x + hw, ty);
        p.quadraticCurveTo(x + hw * 0.5, ty + 6 * s, x, ty + 4 * s);
        p.quadraticCurveTo(x - hw * 0.5, ty + 6 * s, x - hw, ty);
        p.quadraticCurveTo(x - hw * 0.45, ty - ht * 0.35, x, ty - ht);
      },
      c[i],
      { edge: 'rgba(150,205,200,' + (0.1 + i * 0.05) + ')' }
    );
  }
}

function drawRoundTree(ctx, x, y, s) {
  paper(ctx, (p) => p.rect(x - 3.5 * s, y - 20 * s, 7 * s, 20 * s), PAL.trunk, { sh: 0 });
  const blobs = [[0, -36, 17], [-12, -27, 12], [12, -27, 12], [-6, -45, 11], [7, -44, 12]];
  for (let i = 0; i < blobs.length; i++) {
    const b = blobs[i];
    paper(ctx, (p) => p.arc(x + b[0] * s, y + b[1] * s, b[2] * s, 0, TAU), i % 2 ? PAL.leaf2 : PAL.leaf1, {
      sh: i === 0 ? 2 : 0,
      edge: 'rgba(150,205,200,.13)',
    });
  }
}

function drawRock(ctx, x, y, s) {
  paper(
    ctx,
    (p) => {
      p.moveTo(x - 12 * s, y);
      p.lineTo(x - 9 * s, y - 12 * s);
      p.lineTo(x + 1 * s, y - 16 * s);
      p.lineTo(x + 11 * s, y - 9 * s);
      p.lineTo(x + 13 * s, y);
      p.closePath();
    },
    '#232a44',
    { edge: 'rgba(170,190,230,.22)' }
  );
  ctx.fillStyle = 'rgba(255,255,255,.06)';
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 12 * s);
  ctx.lineTo(x + 1 * s, y - 16 * s);
  ctx.lineTo(x - 1 * s, y - 6 * s);
  ctx.closePath();
  ctx.fill();
}

function drawFence(ctx, x, y) {
  paper(
    ctx,
    (p) => {
      p.rect(x - 16, y - 17, 32, 3);
      p.rect(x - 16, y - 10, 32, 3);
      p.rect(x - 14, y - 23, 4, 23);
      p.rect(x + 10, y - 23, 4, 23);
    },
    '#3a2c3a',
    { sh: 1, edge: 'rgba(220,200,170,.14)' }
  );
}

function drawSign(ctx, x, y) {
  paper(ctx, (p) => p.rect(x - 2, y - 18, 4, 18), '#2e2230', { sh: 0 });
  paper(ctx, (p) => roundRect(p, x - 13, y - 33, 26, 17, 2), '#5b4650', { sh: 1.5, edge: 'rgba(240,220,180,.28)' });
  ctx.strokeStyle = 'rgba(20,14,24,.6)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 28);
  ctx.lineTo(x + 8, y - 28);
  ctx.moveTo(x - 8, y - 23.5);
  ctx.lineTo(x + 4, y - 23.5);
  ctx.stroke();
}

function drawHouse(ctx, x, y, w, h, lit, t) {
  const bw = w * TS, bh = h * TS, base = y + bh;
  const wallTop = y + bh * 0.46;
  paper(ctx, (p) => p.rect(x + 5, wallTop, bw - 10, base - wallTop), '#3d3142', { sh: 3, edge: 'rgba(230,210,180,.16)' });
  ctx.strokeStyle = 'rgba(20,14,24,.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x + 5, wallTop + 6);
  ctx.lineTo(x + bw - 5, wallTop + 6);
  ctx.stroke();
  paper(
    ctx,
    (p) => {
      p.moveTo(x + bw / 2 - 8, base);
      p.lineTo(x + bw / 2 - 8, base - 16);
      p.quadraticCurveTo(x + bw / 2, base - 25, x + bw / 2 + 8, base - 16);
      p.lineTo(x + bw / 2 + 8, base);
      p.closePath();
    },
    '#1c1626',
    { sh: 0, edge: 'rgba(255,220,160,.22)' }
  );
  const wins = [[x + 11, wallTop + 11], [x + bw - 25, wallTop + 11]];
  for (const wn of wins) {
    const wx = wn[0], wy = wn[1];
    if (lit) {
      const g = ctx.createRadialGradient(wx + 7, wy + 6, 1, wx + 7, wy + 6, 16);
      g.addColorStop(0, 'rgba(255,200,110,.55)');
      g.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = g;
      ctx.fillRect(wx - 10, wy - 10, 34, 34);
      ctx.fillStyle = '#ffc766';
    } else ctx.fillStyle = '#191728';
    roundRect(ctx, wx, wy, 14, 13, 2);
    ctx.fill();
    ctx.strokeStyle = '#2a2030';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(wx + 7, wy);
    ctx.lineTo(wx + 7, wy + 13);
    ctx.moveTo(wx, wy + 6.5);
    ctx.lineTo(wx + 14, wy + 6.5);
    ctx.stroke();
  }
  const ry0 = y - 8, ry1 = wallTop + 8;
  paper(
    ctx,
    (p) => {
      p.moveTo(x - 9, ry1);
      p.lineTo(x + 7, ry0);
      p.lineTo(x + bw - 7, ry0);
      p.lineTo(x + bw + 9, ry1);
      const n = 6, sw = (bw + 18) / n;
      for (let i = 0; i < n; i++) {
        const sx = x + bw + 9 - sw * (i + 1);
        p.quadraticCurveTo(sx + sw / 2, ry1 + 8, sx, ry1);
      }
      p.closePath();
    },
    '#7a2f3d',
    { sh: 3, edge: 'rgba(255,200,170,.25)' }
  );
  ctx.strokeStyle = 'rgba(30,12,20,.32)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 4; i++) {
    const f = i / 4;
    const yy = ry0 + (ry1 - ry0) * f;
    const inset = 7 - 16 * f;
    ctx.beginPath();
    ctx.moveTo(x + inset, yy);
    ctx.lineTo(x + bw - inset, yy);
    ctx.stroke();
  }
}

function drawWell(ctx, x, y, w, h) {
  const cx = x + (w * TS) / 2, base = y + h * TS - 6;
  paper(ctx, (p) => { p.rect(cx - 20, base - 46, 4, 40); p.rect(cx + 16, base - 46, 4, 40); }, '#2e2230', { sh: 0 });
  paper(ctx, (p) => p.ellipse(cx, base - 8, 24, 12, 0, 0, TAU), '#2b3150', { sh: 3, edge: 'rgba(170,190,230,.22)' });
  ctx.fillStyle = '#0b0f20';
  ctx.beginPath();
  ctx.ellipse(cx, base - 10, 18, 7, 0, 0, TAU);
  ctx.fill();
  paper(
    ctx,
    (p) => {
      p.moveTo(cx - 24, base - 8);
      p.quadraticCurveTo(cx, base + 8, cx + 24, base - 8);
      p.lineTo(cx + 24, base - 2);
      p.quadraticCurveTo(cx, base + 14, cx - 24, base - 2);
      p.closePath();
    },
    '#343b5e',
    { sh: 0, edge: 'rgba(170,190,230,.16)' }
  );
  ctx.strokeStyle = '#1b1626';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx, base - 46);
  ctx.lineTo(cx, base - 16);
  ctx.stroke();
  paper(ctx, (p) => p.rect(cx - 4, base - 20, 8, 7), '#4a3a44', { sh: 0 });
  paper(ctx, (p) => { p.moveTo(cx - 29, base - 42); p.lineTo(cx, base - 62); p.lineTo(cx + 29, base - 42); p.closePath(); }, '#7a2f3d', {
    sh: 2,
    edge: 'rgba(255,200,170,.22)',
  });
}

/* ================= 灯 ================= */
function drawPaperLantern(ctx, x, y, s, lit, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(Math.sin(t * 2.6 + x * 0.1) * 0.08);
  paper(
    ctx,
    (p) => {
      p.moveTo(-5, -6);
      p.quadraticCurveTo(-8, 0, -5, 6);
      p.lineTo(5, 6);
      p.quadraticCurveTo(8, 0, 5, -6);
      p.closePath();
    },
    lit ? '#ff9d3c' : '#4a2c3a',
    { sh: 1.5, edge: lit ? 'rgba(255,235,180,.75)' : 'rgba(200,160,170,.32)' }
  );
  if (lit) {
    ctx.fillStyle = 'rgba(255,244,200,.9)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 3, 4, 0, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = lit ? '#e8c36a' : '#3a2c3a';
  ctx.fillRect(-4, -8.5, 8, 2.5);
  ctx.fillRect(-4, 5.5, 8, 2.5);
  ctx.restore();
}

function lanternLightPos(L) {
  if (L.kind === 'post') return { x: L.x + 15, y: L.y - 30 };
  if (L.kind === 'stone') return { x: L.x, y: L.y - 39 };
  return { x: L.x, y: L.y - 50 };
}

function drawLantern(ctx, L, t) {
  const x = L.x, y = L.y, lit = L.lit;
  if (L.kind === 'post') {
    paper(ctx, (p) => { p.rect(x - 3, y - 46, 6, 46); p.rect(x - 3, y - 45, 21, 4); }, '#2e2230', { sh: 2, edge: 'rgba(240,220,180,.16)' });
    ctx.strokeStyle = '#1b1626';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 15, y - 41);
    ctx.lineTo(x + 15, y - 39);
    ctx.stroke();
    drawPaperLantern(ctx, x + 15, y - 30, 1.3, lit, t);
    return;
  }
  const stone = L.kind === 'stone';
  const top = stone ? 48 : 60;
  if (stone) {
    paper(ctx, (p) => { p.rect(x - 13, y - 8, 26, 8); p.rect(x - 8, y - 14, 16, 6); p.rect(x - 5, y - 30, 10, 16); }, '#2f3554', {
      sh: 2,
      edge: 'rgba(170,190,230,.22)',
    });
  } else {
    paper(ctx, (p) => { p.rect(x - 13, y - 7, 26, 7); p.rect(x - 8, y - 13, 16, 6); p.rect(x - 4.5, y - 40, 9, 27); }, '#2f3554', {
      sh: 2,
      edge: 'rgba(170,190,230,.22)',
    });
    // 符文
    ctx.strokeStyle = lit ? '#ffe2a0' : 'rgba(170,190,230,.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 30);
    ctx.lineTo(x + 2, y - 26);
    ctx.lineTo(x - 2, y - 22);
    ctx.moveTo(x + 2, y - 30);
    ctx.lineTo(x - 2, y - 26);
    ctx.lineTo(x + 2, y - 22);
    ctx.stroke();
  }
  paper(ctx, (p) => p.rect(x - 11, y - top, 22, 18), lit ? '#ffcf7a' : '#1a1c30', {
    sh: 2,
    edge: lit ? 'rgba(255,240,200,.7)' : 'rgba(170,190,230,.28)',
  });
  ctx.strokeStyle = '#1b1626';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y - top);
  ctx.lineTo(x, y - top + 18);
  ctx.moveTo(x - 11, y - top + 9);
  ctx.lineTo(x + 11, y - top + 9);
  ctx.stroke();
  if (lit) {
    const fl = 1 + Math.sin(t * 11 + x) * 0.12;
    ctx.fillStyle = 'rgba(255,250,220,.95)';
    ctx.beginPath();
    ctx.ellipse(x, y - top + 9, 4 * fl, 5.5 * fl, 0, 0, TAU);
    ctx.fill();
  }
  paper(
    ctx,
    (p) => {
      p.moveTo(x - 18, y - top);
      p.quadraticCurveTo(x - 6, y - top - 4, x, y - top - 15);
      p.quadraticCurveTo(x + 6, y - top - 4, x + 18, y - top);
      p.closePath();
    },
    '#232a44',
    { sh: 2, edge: 'rgba(170,190,230,.28)' }
  );
  paper(ctx, (p) => p.arc(x, y - top - 16, 2.6, 0, TAU), lit ? '#e8c36a' : '#232a44', { sh: 0 });
}

/* 蚀雾墙（未散时挡住去路） */
function drawGate(ctx, gate, t) {
  if (gate.alpha <= 0.01) return;
  for (const tl of gate.tiles) {
    const px = tl[0] * TS + 16, py = tl[1] * TS + 16;
    for (let i = 0; i < 5; i++) {
      const a = t * (0.6 + i * 0.13) + i * 1.7 + tl[0];
      const ox = Math.sin(a) * 10, oy = Math.cos(a * 0.8) * 8;
      const r = 17 + 6 * Math.sin(a * 1.3);
      const g = ctx.createRadialGradient(px + ox, py + oy, 2, px + ox, py + oy, r);
      g.addColorStop(0, 'rgba(64,28,96,' + 0.92 * gate.alpha + ')');
      g.addColorStop(1, 'rgba(24,10,46,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(px + ox, py + oy, r, 0, TAU);
      ctx.fill();
    }
    if (Math.sin(t * 2.3 + tl[0] * 2) > -0.6) {
      ctx.fillStyle = 'rgba(255,90,100,' + 0.9 * gate.alpha + ')';
      ctx.beginPath();
      ctx.ellipse(px - 5, py - 2, 2.4, 1.5, 0.3, 0, TAU);
      ctx.ellipse(px + 5, py - 2, 2.4, 1.5, -0.3, 0, TAU);
      ctx.fill();
    }
  }
}

/* ================= 灯塔 ================= */
function drawLighthouse(ctx, x, y, lit, t) {
  const bw = 4 * TS, bh = 7 * TS, cx = x + bw / 2, base = y + bh, top = y;
  const body = (p) => {
    p.moveTo(cx - 46, base);
    p.lineTo(cx - 30, top + 64);
    p.lineTo(cx + 30, top + 64);
    p.lineTo(cx + 46, base);
    p.closePath();
  };
  paper(ctx, body, '#565068', { sh: 4, edge: 'rgba(230,220,240,.22)' });
  ctx.save();
  ctx.beginPath();
  body(ctx);
  ctx.clip();
  ctx.fillStyle = '#8a3442';
  ctx.fillRect(cx - 50, base - 72, 100, 26);
  ctx.fillRect(cx - 50, base - 142, 100, 22);
  ctx.fillStyle = 'rgba(0,0,0,.18)';
  ctx.fillRect(cx + 14, top + 60, 40, bh);
  ctx.restore();
  paper(
    ctx,
    (p) => {
      p.moveTo(cx - 11, base);
      p.lineTo(cx - 11, base - 22);
      p.quadraticCurveTo(cx, base - 34, cx + 11, base - 22);
      p.lineTo(cx + 11, base);
      p.closePath();
    },
    '#1c1626',
    { sh: 0, edge: 'rgba(255,220,160,.35)' }
  );
  const wins = [[cx, base - 98], [cx, base - 158]];
  for (const wn of wins) {
    paper(
      ctx,
      (p) => {
        p.moveTo(wn[0] - 5, wn[1] + 6);
        p.lineTo(wn[0] - 5, wn[1] - 3);
        p.quadraticCurveTo(wn[0], wn[1] - 10, wn[0] + 5, wn[1] - 3);
        p.lineTo(wn[0] + 5, wn[1] + 6);
        p.closePath();
      },
      lit ? '#ffd98a' : '#191728',
      { sh: 0 }
    );
  }
  paper(ctx, (p) => p.rect(cx - 40, top + 56, 80, 9), '#2a2740', { sh: 2, edge: 'rgba(230,220,240,.22)' });
  ctx.strokeStyle = '#2a2740';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = -3; i <= 3; i++) {
    ctx.moveTo(cx + i * 11, top + 56);
    ctx.lineTo(cx + i * 11, top + 44);
  }
  ctx.moveTo(cx - 38, top + 44);
  ctx.lineTo(cx + 38, top + 44);
  ctx.stroke();
  paper(ctx, (p) => p.rect(cx - 22, top + 14, 44, 42), lit ? '#fff0c0' : '#1a1c30', { sh: 2, edge: 'rgba(230,220,240,.32)' });
  ctx.strokeStyle = '#2a2740';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    ctx.moveTo(cx + i * 11, top + 14);
    ctx.lineTo(cx + i * 11, top + 56);
  }
  ctx.stroke();
  paper(ctx, (p) => { p.moveTo(cx - 28, top + 16); p.lineTo(cx, top - 6); p.lineTo(cx + 28, top + 16); p.closePath(); }, '#8a3442', {
    sh: 2,
    edge: 'rgba(255,200,170,.28)',
  });
  paper(ctx, (p) => p.arc(cx, top - 8, 3, 0, TAU), '#e8c36a', { sh: 0 });
}

function drawLighthouseBeams(ctx, lx, ly, t, a) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 2; k++) {
    const ang = t * 0.55 + k * Math.PI;
    const len = 760;
    const g = ctx.createLinearGradient(lx, ly, lx + Math.cos(ang) * len, ly + Math.sin(ang) * len);
    g.addColorStop(0, 'rgba(255,232,170,' + 0.42 * a + ')');
    g.addColorStop(1, 'rgba(255,232,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + Math.cos(ang - 0.1) * len, ly + Math.sin(ang - 0.1) * len);
    ctx.lineTo(lx + Math.cos(ang + 0.1) * len, ly + Math.sin(ang + 0.1) * len);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/* ================= 角色（纸偶） ================= */
const CHARS = {
  player: { cloak: '#f3e6c9', trim: '#d2443e', hair: '#1b1626', skin: '#f7ecd6', legs: '#2c2438', scale: 1 },
  granny: { cloak: '#8c3b46', trim: '#d9a05b', hair: '#cfc9d6', skin: '#f0dcc0', legs: '#2c2438', scale: 1.02, hunch: 3, bun: true, cane: true },
  watch: { cloak: '#2f6f73', trim: '#e8c36a', hair: '#1b1626', skin: '#e9cfae', legs: '#2c2438', scale: 1.1, hat: 'cone', spear: true },
  traveler: { cloak: '#b98a4a', trim: '#7a4b2a', hair: '#3a2a2a', skin: '#f0d8b8', legs: '#2c2438', scale: 1.02, hat: 'straw', pack: true },
  keeper: { cloak: '#3f8f8a', trim: '#cfeee8', hair: '#d8f0ea', skin: '#cfeee8', legs: '#3f8f8a', scale: 1.14, hat: 'tall', ghost: true },
};

function drawHumanoid(ctx, x, y, id, t, o) {
  const c = CHARS[id];
  o = o || {};
  const fx = o.faceX || 0, fy = o.faceY === undefined ? 1 : o.faceY;
  const mv = o.moving ? 1 : 0, ph = o.walk || 0;
  const s = (c.scale || 1) * (o.scaleMul || 1);
  const bob = Math.sin(ph * 2) * 1.3 * mv + (c.ghost ? Math.sin(t * 2) * 2 - 3 : 0) - (c.hunch || 0) * 0.3;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (fx < -0.1 ? -1 : 1), s);
  if (c.ghost) ctx.globalAlpha = 0.82;

  ctx.fillStyle = 'rgba(3,4,12,.42)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 12, 4.5, 0, 0, TAU);
  ctx.fill();

  const sw = Math.sin(ph) * 4 * mv;
  if (!c.ghost) {
    paper(ctx, (p) => { p.rect(-6.5 + sw * 0.6, -9, 5.5, 9); p.rect(1 - sw * 0.6, -9, 5.5, 9); }, c.legs, { sh: 0 });
  } else {
    paper(
      ctx,
      (p) => {
        p.moveTo(-9, -10);
        p.quadraticCurveTo(-6, -2, -4, 3 + Math.sin(t * 3) * 1.5);
        p.quadraticCurveTo(0, -3, 3, 4 + Math.cos(t * 3) * 1.5);
        p.quadraticCurveTo(7, -2, 9, -10);
        p.closePath();
      },
      c.cloak,
      { sh: 0 }
    );
  }
  if (c.pack) paper(ctx, (p) => roundRect(p, -15, -27 + bob, 9, 15, 3), '#6b4a34', { sh: 1, edge: 'rgba(255,230,190,.22)' });

  const sway = Math.sin(t * 2.1 + (o.seed || 0)) * 1.1;
  paper(
    ctx,
    (p) => {
      p.moveTo(-8, -27 + bob);
      p.lineTo(8, -27 + bob);
      p.quadraticCurveTo(12.5 + sway, -15 + bob * 0.5, 12 + sway, -5);
      p.quadraticCurveTo(0, -2.5, -12 + sway, -5);
      p.quadraticCurveTo(-12.5 + sway, -15 + bob * 0.5, -8, -27 + bob);
    },
    c.cloak,
    { sh: 2, edge: 'rgba(255,240,210,.27)' }
  );
  ctx.strokeStyle = c.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-11 + sway, -9);
  ctx.quadraticCurveTo(0, -6.5, 11 + sway, -9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,24,40,.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -25 + bob);
  ctx.lineTo(0, -8);
  ctx.stroke();

  const hy = -33 + bob + (c.hunch || 0);
  paper(ctx, (p) => p.arc(0, hy, 9, 0, TAU), c.skin, { sh: 1.5 });

  if (fy < -0.3) {
    paper(ctx, (p) => p.arc(0, hy, 9.3, 0, TAU), c.hair, { sh: 0 });
  } else {
    paper(
      ctx,
      (p) => {
        p.arc(0, hy - 1, 9.4, Math.PI, TAU);
        p.quadraticCurveTo(3, hy - 3.5, -9.4, hy - 1.5);
        p.closePath();
      },
      c.hair,
      { sh: 0 }
    );
    const blink = (t * 0.7 + (o.seed || 0)) % 3.7 < 0.12;
    const ex = fx * 2.2;
    ctx.fillStyle = '#1b1626';
    if (blink) {
      ctx.fillRect(-4.8 + ex, hy + 1.6, 3, 0.9);
      ctx.fillRect(1.8 + ex, hy + 1.6, 3, 0.9);
    } else {
      ctx.beginPath();
      ctx.arc(-3.3 + ex, hy + 2, 1.5, 0, TAU);
      ctx.arc(3.3 + ex, hy + 2, 1.5, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(210,90,80,.25)';
    ctx.beginPath();
    ctx.arc(-5.8 + ex, hy + 4.6, 1.8, 0, TAU);
    ctx.arc(5.8 + ex, hy + 4.6, 1.8, 0, TAU);
    ctx.fill();
  }
  if (c.bun) paper(ctx, (p) => p.arc(-4, hy - 10, 4.6, 0, TAU), c.hair, { sh: 0 });
  if (id === 'player') paper(ctx, (p) => p.arc(-1, hy - 10.5, 3.2, 0, TAU), c.hair, { sh: 0 });

  if (c.hat === 'cone') {
    paper(ctx, (p) => { p.moveTo(-16, hy - 3); p.quadraticCurveTo(0, hy - 9, 16, hy - 3); p.lineTo(0, hy - 21); p.closePath(); }, '#c9a66b', {
      sh: 1.5,
      edge: 'rgba(255,240,210,.35)',
    });
  } else if (c.hat === 'straw') {
    paper(ctx, (p) => p.ellipse(0, hy - 5, 16, 4.2, 0, 0, TAU), '#d2b06a', { sh: 1.5, edge: 'rgba(255,240,210,.35)' });
    paper(ctx, (p) => { p.arc(0, hy - 6, 7.5, Math.PI, TAU); p.closePath(); }, '#c29c58', { sh: 0 });
  } else if (c.hat === 'tall') {
    paper(ctx, (p) => p.rect(-6, hy - 21, 12, 14), '#2f6f73', { sh: 1, edge: 'rgba(207,238,232,.4)' });
    paper(ctx, (p) => p.rect(-8, hy - 8, 16, 2.5), '#2f6f73', { sh: 0 });
  }
  if (c.cane) {
    ctx.strokeStyle = '#3a2a2a';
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
    ctx.strokeStyle = '#3a2a2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, 1);
    ctx.lineTo(13, -50 + bob);
    ctx.stroke();
    paper(ctx, (p) => { p.moveTo(13, -62 + bob); p.lineTo(17, -49 + bob); p.lineTo(9, -49 + bob); p.closePath(); }, '#cfd6e6', { sh: 0 });
  }
  ctx.restore();
}

/* 提灯人（主角）：纸偶 + 围巾 + 灯杖 */
function drawPlayer(ctx, x, y, p, t) {
  const fx = p.faceX || 0, mv = p.moving ? 1 : 0, ph = p.walk || 0;
  const bob = Math.sin(ph * 2) * 1.3 * mv;
  const flip = fx < -0.1 ? -1 : 1;
  drawHumanoid(ctx, x, y, 'player', t, { faceX: fx, faceY: p.faceY, walk: ph, moving: mv, seed: 1.3 });
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  // 围巾
  const tw = Math.sin(t * 5) * 2 + mv * 4;
  ctx.fillStyle = PAL.crimson;
  roundRect(ctx, -7.5, -28 + bob, 15, 4.2, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-6, -26 + bob);
  ctx.quadraticCurveTo(-13 - tw, -24 + bob, -16 - tw, -16 + bob + Math.sin(t * 6) * 1.5);
  ctx.lineTo(-12.5 - tw, -14 + bob);
  ctx.quadraticCurveTo(-10, -21 + bob, -5, -23 + bob);
  ctx.closePath();
  ctx.fill();
  // 灯杖
  const sx = 13;
  ctx.strokeStyle = '#2e2230';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(8, -9 + bob);
  ctx.lineTo(sx, -44 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#1b1626';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(sx, -44 + bob);
  ctx.lineTo(sx, -40 + bob);
  ctx.stroke();
  drawPaperLantern(ctx, sx, -31 + bob, 1.05, p.lit !== false, t);
  ctx.restore();
}

function playerLightPos(p) {
  const flip = (p.faceX || 0) < -0.1 ? -1 : 1;
  return { x: p.x + 13 * flip, y: p.y - 31 };
}

/* 芝麻（黑猫） */
function drawCat(ctx, x, y, t, o) {
  o = o || {};
  const dir = o.dir || 1, mv = o.moving ? 1 : 0, ph = o.walk || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * 1.15, 1.15);
  ctx.fillStyle = 'rgba(3,4,12,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 1.5, 11, 3.5, 0, 0, TAU);
  ctx.fill();
  const bob = Math.sin(ph * 2) * mv;
  const tw = Math.sin(t * 3.2) * 4;
  ctx.strokeStyle = '#17131f';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-9, -8 + bob);
  ctx.quadraticCurveTo(-17, -10 + bob, -16 + tw * 0.4, -19 + bob + tw * 0.3);
  ctx.stroke();
  const sw = Math.sin(ph) * 3 * mv;
  paper(ctx, (p) => { p.rect(-8 + sw, -5, 3.2, 5.5); p.rect(-3 - sw, -5, 3.2, 5.5); p.rect(2 + sw, -5, 3.2, 5.5); p.rect(6.5 - sw, -5, 3.2, 5.5); }, '#17131f', { sh: 0 });
  paper(ctx, (p) => p.ellipse(-1, -9 + bob, 10.5, 6, 0, 0, TAU), '#17131f', { sh: 1.5, edge: 'rgba(200,190,230,.25)' });
  ctx.fillStyle = '#e9dfc8';
  ctx.beginPath();
  ctx.ellipse(6, -8 + bob, 3.2, 3.8, 0, 0, TAU);
  ctx.fill();
  const hx = 9, hy = -14 + bob;
  paper(ctx, (p) => p.arc(hx, hy, 6.2, 0, TAU), '#17131f', { sh: 1, edge: 'rgba(200,190,230,.25)' });
  paper(
    ctx,
    (p) => {
      p.moveTo(hx - 5.5, hy - 3);
      p.lineTo(hx - 4.2, hy - 10);
      p.lineTo(hx - 0.5, hy - 5.5);
      p.closePath();
      p.moveTo(hx + 0.5, hy - 5.5);
      p.lineTo(hx + 4.4, hy - 10);
      p.lineTo(hx + 5.6, hy - 3);
      p.closePath();
    },
    '#17131f',
    { sh: 0 }
  );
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
  ctx.restore();
}

/* ================= 敌人 ================= */
function drawMoth(ctx, x, y, t, o) {
  const flap = Math.abs(Math.sin(t * 17 + (o.seed || 0)));
  const k = 0.3 + 0.7 * flap;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(o.tilt || 0);
  paper(
    ctx,
    (p) => {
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
    },
    '#1c1334',
    { sh: 2, edge: 'rgba(230,110,120,.5)' }
  );
  ctx.fillStyle = '#d2443e';
  ctx.beginPath();
  ctx.arc(-14, -7 * k, 2.6, 0, TAU);
  ctx.arc(14, -7 * k, 2.6, 0, TAU);
  ctx.fill();
  paper(ctx, (p) => p.ellipse(0, 1, 3.4, 7.5, 0, 0, TAU), '#0e0a1c', { sh: 0 });
  ctx.strokeStyle = '#0e0a1c';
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

function drawBlob(ctx, x, y, t, o) {
  const sq = o.sq || 0;
  const w = 17 * (1 + sq * 0.28), h = 26 * (1 - sq * 0.22);
  const wob = Math.sin(t * 6 + (o.seed || 0)) * 1.2;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(3,4,12,.4)';
  ctx.beginPath();
  ctx.ellipse(0, 2, w * 0.9, 4, 0, 0, TAU);
  ctx.fill();
  paper(
    ctx,
    (p) => {
      p.moveTo(-w, 0);
      p.bezierCurveTo(-w - 2, -h * 0.7, -w * 0.55 + wob, -h, wob, -h);
      p.bezierCurveTo(w * 0.55 + wob, -h, w + 2, -h * 0.7, w, 0);
      p.quadraticCurveTo(0, 4, -w, 0);
    },
    '#131a38',
    { sh: 2, edge: 'rgba(120,150,230,.45)' }
  );
  ctx.fillStyle = 'rgba(160,190,255,.13)';
  ctx.beginPath();
  ctx.ellipse(-w * 0.35, -h * 0.72, w * 0.22, h * 0.14, -0.5, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ff4d5a';
  ctx.beginPath();
  ctx.ellipse(-5.5, -h * 0.5, 2.6, 3.6, 0.35, 0, TAU);
  ctx.ellipse(5.5, -h * 0.5, 2.6, 3.6, -0.35, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawSpitter(ctx, x, y, t, o) {
  const open = o.open || 0;
  ctx.save();
  ctx.translate(x, y);
  for (let i = -1; i <= 1; i++) {
    paper(
      ctx,
      (p) => {
        p.moveTo(0, 0);
        p.quadraticCurveTo(i * 16 - 6, -10, i * 22, -3);
        p.quadraticCurveTo(i * 10 + 4, 3, 0, 0);
      },
      i === 0 ? '#1a2a3a' : '#162232',
      { sh: 1, edge: 'rgba(120,190,170,.28)' }
    );
  }
  const sway = Math.sin(t * 1.8 + (o.seed || 0)) * 2;
  ctx.strokeStyle = '#1c1830';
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
    paper(
      ctx,
      (p) => {
        p.moveTo(0, 0);
        p.quadraticCurveTo(-6, -9, 0, -16 - open * 3);
        p.quadraticCurveTo(6, -9, 0, 0);
      },
      i % 2 ? '#2a1640' : '#20103a',
      { sh: 1, edge: 'rgba(220,110,150,.45)' }
    );
    ctx.restore();
  }
  ctx.fillStyle = open > 0.05 ? '#ff5a6a' : '#7a2a3a';
  ctx.beginPath();
  ctx.arc(bx, by - 2, 3.5 + open * 3, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function drawBoss(ctx, x, y, t, o) {
  const stun = o.stun || 0;
  const flap = stun ? -0.35 + Math.sin(t * 20) * 0.04 : Math.sin(t * 4.2) * 0.22;
  ctx.save();
  ctx.translate(x, y);
  const wingPath = (p) => {
    p.moveTo(5, -8);
    p.bezierCurveTo(30, -70 - flap * 30, 96, -64 - flap * 40, 104, -22 - flap * 20);
    p.bezierCurveTo(88, 4, 44, 10, 5, 4);
    p.closePath();
    p.moveTo(5, 2);
    p.bezierCurveTo(44, 8, 78, 34, 56, 62);
    p.bezierCurveTo(32, 56, 14, 30, 5, 10);
    p.closePath();
  };
  for (let m = 1; m >= -1; m -= 2) {
    ctx.save();
    ctx.scale(m, 1);
    paper(ctx, wingPath, '#1d1236', { sh: 3, edge: 'rgba(240,130,140,.55)' });
    ctx.strokeStyle = 'rgba(243,230,201,.3)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(12, -6);
    ctx.bezierCurveTo(34, -46, 78, -44, 90, -22);
    ctx.moveTo(12, 6);
    ctx.bezierCurveTo(40, 12, 62, 32, 50, 50);
    ctx.stroke();
    ctx.fillStyle = '#d2443e';
    ctx.beginPath();
    ctx.arc(64, -30 - flap * 20, 8, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#0e0a1c';
    ctx.beginPath();
    ctx.arc(64, -30 - flap * 20, 4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#e8c36a';
    ctx.beginPath();
    ctx.arc(40, -22 - flap * 12, 3, 0, TAU);
    ctx.arc(44, 30, 3.5, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  paper(ctx, (p) => p.ellipse(0, 30, 11, 26, 0, 0, TAU), '#120c24', { sh: 2, edge: 'rgba(240,130,140,.4)' });
  ctx.strokeStyle = 'rgba(243,230,201,.3)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(-9 + i, 18 + i * 9);
    ctx.quadraticCurveTo(0, 22 + i * 9, 9 - i, 18 + i * 9);
    ctx.stroke();
  }
  paper(ctx, (p) => p.ellipse(0, 0, 14, 17, 0, 0, TAU), '#1a1030', { sh: 2, edge: 'rgba(240,130,140,.5)' });
  paper(ctx, (p) => p.arc(0, -20, 10, 0, TAU), '#120c24', { sh: 1.5, edge: 'rgba(240,130,140,.5)' });
  ctx.strokeStyle = '#120c24';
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
  ctx.restore();
}

/* 暗幕（Boss 护盾，光照后绘制） */
function drawBossVeil(ctx, x, y, t, a) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(0, 0, 40, 0, 0, 96);
  g.addColorStop(0, 'rgba(120,40,190,0)');
  g.addColorStop(0.7, 'rgba(120,40,190,' + 0.16 * a + ')');
  g.addColorStop(1, 'rgba(120,40,190,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, TAU);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 9]);
  ctx.lineDashOffset = -t * 30;
  ctx.strokeStyle = 'rgba(190,110,255,' + 0.7 * a + ')';
  ctx.beginPath();
  ctx.arc(0, 0, 78, 0, TAU);
  ctx.stroke();
  ctx.lineDashOffset = t * 22;
  ctx.strokeStyle = 'rgba(255,90,110,' + 0.55 * a + ')';
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, TAU);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

/* ================= 拾取物 ================= */
function drawEmber(ctx, x, y, t, s) {
  ctx.fillStyle = 'rgba(255,170,70,.45)';
  ctx.beginPath();
  ctx.arc(x, y, 4.8 * s, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#ffe2a0';
  ctx.beginPath();
  ctx.arc(x, y, 2.3 * s, 0, TAU);
  ctx.fill();
}

function drawWick(ctx, x, y, t) {
  const bob = Math.sin(t * 2.4) * 3;
  ctx.save();
  ctx.translate(x, y - 12 + bob);
  ctx.rotate(Math.sin(t * 1.3) * 0.2);
  paper(ctx, (p) => { p.moveTo(0, -10); p.quadraticCurveTo(10, -4, 0, 10); p.quadraticCurveTo(-10, 4, 0, -10); }, '#ffe2a0', {
    sh: 2,
    edge: 'rgba(255,255,255,.7)',
  });
  ctx.strokeStyle = '#b8762f';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-2, -4);
  ctx.quadraticCurveTo(3, 0, -2, 4);
  ctx.stroke();
  ctx.restore();
}

/* ================= 挥灯弧光（光照后叠加绘制） ================= */
function drawSwing(ctx, x, y, ang, prog, range, arc, heavy, dirSign) {
  const head = ease.outCubic(Math.min(1, prog * 1.7));
  const fade = 1 - clamp((prog - 0.4) / 0.6, 0, 1);
  if (fade <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  const N = 14;
  const a0 = ang - (arc / 2) * dirSign;
  for (let i = 0; i < N; i++) {
    const f0 = i / N, f1 = (i + 1) / N;
    if (f1 > head) break;
    ctx.strokeStyle = 'rgba(255,' + Math.round(165 + 70 * f1) + ',' + Math.round(70 + 90 * f1) + ',' + (0.8 * f1 * fade) + ')';
    ctx.lineWidth = (heavy ? 22 : 15) * (0.3 + 0.7 * Math.sin(f1 * Math.PI));
    ctx.beginPath();
    ctx.arc(0, 0, range * (0.8 + 0.12 * f1), a0 + arc * f0 * dirSign, a0 + arc * f1 * dirSign + 0.03 * dirSign);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,248,220,' + 0.7 * fade + ')';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, range * 0.93, a0, a0 + arc * head * dirSign);
  ctx.stroke();
  ctx.restore();
}

/* ================= 薄雾 ================= */
const _fogRnd = mulberry(77);
const _fogBlobs = [];
for (let i = 0; i < 22; i++) {
  _fogBlobs.push({ x: _fogRnd() * 1600, y: _fogRnd() * 1200, r: 90 + _fogRnd() * 130, sp: 8 + _fogRnd() * 14, ph: _fogRnd() * 6 });
}
function drawFog(ctx, camX, camY, t, density) {
  for (let i = 0; i < _fogBlobs.length; i++) {
    const b = _fogBlobs[i];
    const wx = (b.x + t * b.sp) % 1600, wy = b.y + Math.sin(t * 0.3 + b.ph) * 20;
    const X = (((wx - camX) % 1600) + 1600) % 1600 - 320;
    const Y = (((wy - camY) % 1200) + 1200) % 1200 - 330;
    const g = ctx.createRadialGradient(X, Y, 0, X, Y, b.r);
    g.addColorStop(0, 'rgba(150,205,205,' + 0.09 * density + ')');
    g.addColorStop(1, 'rgba(150,205,205,0)');
    ctx.fillStyle = g;
    ctx.fillRect(X - b.r, Y - b.r, b.r * 2, b.r * 2);
  }
}

/* ================= 对话头像 ================= */
function drawPortrait(ctx, id, cx, cy, r, t) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.clip();
  const g = ctx.createRadialGradient(cx, cy - r * 0.2, 2, cx, cy, r);
  g.addColorStop(0, '#54405a');
  g.addColorStop(1, '#191428');
  ctx.fillStyle = g;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  if (id === 'cat') drawCat(ctx, cx - 10, cy + r * 0.55, t, { dir: 1 });
  else if (id === 'sign') drawSign(ctx, cx, cy + r * 0.78);
  else if (id === 'player') drawPlayer(ctx, cx - 6, cy + r * 1.02, { faceX: 0, faceY: 1, walk: 0, moving: false }, t);
  else drawHumanoid(ctx, cx, cy + r * 1.04, id, t, { faceX: 0, faceY: 1, scaleMul: 2.25 });
  ctx.restore();
  ctx.strokeStyle = PAL.gold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(27,22,38,.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 2.5, 0, TAU);
  ctx.stroke();
}
