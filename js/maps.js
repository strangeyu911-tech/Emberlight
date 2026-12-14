'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — maps.js
 * 三张地图：栖灯村 / 雾林 / 灯塔之顶
 * 地形用字符画描述（外框自动补），雾林与灯塔由种子化生成器雕出
 * ============================================================ */

/* ---- 栖灯村（内部 34x22）---- */
const VILLAGE_ROWS = [
  '..........T.....GG.....T..........',
  '........f.......,,.......f........',
  '............HH..,,..HH............',
  '............HH..,,..HH............',
  '......f.........,,.........f......',
  'T...............,,...............T',
  '..............,,,,,,..............',
  '..............,,oo,,..............',
  '..............,,oo,,..............',
  '.............,,,,,,,,.............',
  '....HH..........,,..........HH....',
  '....HH..........,,..........HH....',
  '................,,................',
  '..........f.....,,.....f..........',
  '......g.........,,.........g......',
  'T...............,,...............T',
  '......HH........,,........HH......',
  '......HH........,,........HH......',
  '................,,................',
  '.........f......,,......f.........',
  '................,,................',
  '..........T.....,,.....T..........',
];

/* ---- 雾林（内部 42x28，程序生成）---- */
function genMistwood() {
  const Wd = 42, Hd = 28;
  const rnd = mulberry(2026);
  const g = [];
  for (let y = 0; y < Hd; y++) {
    const r = [];
    for (let x = 0; x < Wd; x++) r.push('.');
    g.push(r);
  }
  const set = (x, y, c) => {
    if (x >= 0 && y >= 0 && x < Wd && y < Hd) g[y][x] = c;
  };
  const get = (x, y) => (x < 0 || y < 0 || x >= Wd || y >= Hd ? '#' : g[y][x]);

  // 横贯东西的岩脊，只留两个缺口
  for (let x = 0; x < Wd; x++) {
    set(x, 10, '#');
    set(x, 11, '#');
  }
  for (let x = 5; x <= 8; x++) {
    set(x, 10, ',');
    set(x, 11, ',');
  }
  for (let x = 30; x <= 34; x++) {
    set(x, 10, ',');
    set(x, 11, ',');
  }

  // 森林
  for (let y = 0; y < Hd; y++) {
    for (let x = 0; x < Wd; x++) {
      if (g[y][x] !== '.') continue;
      const r = rnd();
      if (r < 0.33) g[y][x] = rnd() < 0.28 ? 't' : 'T';
      else if (r < 0.37) g[y][x] = 'r';
    }
  }

  const along = (pts, fn) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.ceil(len * 3);
      for (let k = 0; k <= n; k++) fn(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n);
    }
  };
  const disc = (cx, cy, rad, fn) => {
    const r = Math.ceil(rad);
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= rad) fn(x, y);
      }
    }
  };
  const isTree = (c) => c === 'T' || c === 't' || c === 'r';

  const pathA = [[20.5, 27.6], [20.5, 24], [17, 22], [10, 22], [7.5, 18], [8, 14.5], [7, 12.5], [7, 9], [10, 7], [14, 5.5], [18, 4.5], [20.5, 3], [20.5, 0.4]];
  const pathB = [[20.5, 24], [25, 22], [30, 18], [33, 14], [32.5, 11], [32, 8.5], [30, 6.5], [25, 5], [20.5, 3]];
  const clearings = [[20.5, 23.5, 3.4], [9, 14.5, 3.3], [32.5, 8, 3.3], [14, 5, 3.1], [34.5, 22.5, 2.8], [37.5, 3.5, 2.6], [3.5, 3.5, 2.6]];

  for (const p of [pathA, pathB]) {
    along(p, (px, py) => disc(px, py, 2.3, (x, y) => { if (isTree(get(x, y))) set(x, y, '.'); }));
    along(p, (px, py) => disc(px, py, 1.25, (x, y) => { if (get(x, y) !== '#') set(x, y, ','); }));
  }
  for (const c of clearings) {
    disc(c[0], c[1], c[2], (x, y) => { if (isTree(get(x, y))) set(x, y, '.'); });
    disc(c[0], c[1], c[2] * 0.55, (x, y) => { if (get(x, y) !== '#') set(x, y, ','); });
  }

  // 池塘（只吃草地，不吃路）
  const ponds = [[27, 20.5, 3, 1.8], [12.5, 8.6, 2.4, 1.4], [37, 15, 2.2, 1.6]];
  for (const p of ponds) {
    for (let y = Math.floor(p[1] - p[3]); y <= Math.ceil(p[1] + p[3]); y++) {
      for (let x = Math.floor(p[0] - p[2]); x <= Math.ceil(p[0] + p[2]); x++) {
        const dx = (x + 0.5 - p[0]) / p[2], dy = (y + 0.5 - p[1]) / p[3];
        if (dx * dx + dy * dy <= 1 && get(x, y) === '.') set(x, y, '~');
      }
    }
  }

  // 花草点缀
  for (let y = 0; y < Hd; y++) {
    for (let x = 0; x < Wd; x++) {
      if (g[y][x] !== '.') continue;
      const r = rnd();
      if (r < 0.07) g[y][x] = 'f';
      else if (r < 0.16) g[y][x] = 'g';
    }
  }
  return g.map((r) => r.join(''));
}

/* ---- 灯塔之顶（内部 30x22）---- */
function genLighthouse() {
  const Wd = 30, Hd = 22;
  const g = [];
  for (let y = 0; y < Hd; y++) {
    const r = [];
    for (let x = 0; x < Wd; x++) r.push('#');
    g.push(r);
  }
  const set = (x, y, c) => {
    if (x >= 0 && y >= 0 && x < Wd && y < Hd) g[y][x] = c;
  };
  for (let y = 1; y <= 9; y++) for (let x = 10; x <= 19; x++) set(x, y, '.');
  for (let y = 1; y <= 7; y++) for (let x = 13; x <= 16; x++) set(x, y, 'L');
  for (let y = 8; y <= 19; y++) {
    for (let x = 0; x < Wd; x++) {
      const dx = (x + 0.5 - 15) / 12.2, dy = (y + 0.5 - 13.8) / 6.4;
      if (dx * dx + dy * dy <= 1) set(x, y, '.');
    }
  }
  for (let y = 6; y <= 20; y++) {
    for (let x = 0; x < Wd; x++) {
      const d = Math.hypot(x + 0.5 - 15, (y + 0.5 - 13.6) * 1.15);
      if (d < 6.4) set(x, y, ',');
      else if (d < 7) set(x, y, '.');
    }
  }
  for (let y = 8; y <= 9; y++) for (let x = 13; x <= 16; x++) set(x, y, ',');
  for (let y = 19; y <= 21; y++) {
    set(14, y, ',');
    set(15, y, ',');
  }
  const rnd = mulberry(31);
  for (let y = 0; y < Hd; y++) {
    for (let x = 0; x < Wd; x++) {
      if (g[y][x] !== '.') continue;
      const r = rnd();
      if (r < 0.12) g[y][x] = 'f';
      else if (r < 0.2) g[y][x] = 'g';
    }
  }
  return g.map((r) => r.join(''));
}

const MAPS = {
  village: {
    id: 'village',
    name: '栖灯村',
    sub: '灯火将熄的村落',
    seed: 11,
    music: 'night',
    ambient: 0.74,
    fog: 0,
    rows: VILLAGE_ROWS,
    spawns: { default: [16.5, 20], north: [16.5, 2.2] },
    exits: [{ side: 'top', cols: [16, 17], to: 'mistwood', toSpawn: 'south', gate: 'villageGate' }],
    houses: [
      { x: 12, y: 2, w: 2, h: 2 },
      { x: 20, y: 2, w: 2, h: 2 },
      { x: 4, y: 10, w: 2, h: 2 },
      { x: 28, y: 10, w: 2, h: 2 },
      { x: 6, y: 16, w: 2, h: 2 },
      { x: 26, y: 16, w: 2, h: 2 },
    ],
    wells: [{ x: 16, y: 7, w: 2, h: 2 }],
    lanterns: [{ id: 'v1', kind: 'post', name: '村口灯柱', x: 14, y: 2 }],
    npcs: [
      { id: 'granny', x: 13, y: 10.5 },
      { id: 'watch', x: 25, y: 12.5 },
      { id: 'cat', x: 9, y: 12.5 },
    ],
    enemies: [
      { type: 'moth', x: 27, y: 6.5, group: 'train' },
      { type: 'moth', x: 29.5, y: 8.5, group: 'train' },
    ],
    signs: [{ x: 18.5, y: 4.5, text: '北：雾林。\n灯不亮，雾不散。' }],
  },

  mistwood: {
    id: 'mistwood',
    name: '雾林',
    sub: '蚀影吞没的林间',
    seed: 2026,
    music: 'night',
    ambient: 0.82,
    fog: 1,
    rows: genMistwood(),
    spawns: { default: [20.5, 26.3], south: [20.5, 26.3], north: [20.5, 1.9] },
    exits: [
      { side: 'bottom', cols: [20, 21], to: 'village', toSpawn: 'north' },
      { side: 'top', cols: [20, 21], to: 'lighthouse', toSpawn: 'south', gate: 'mistGate' },
    ],
    lanterns: [
      { id: 'm1', kind: 'stone', name: '林口长明灯', x: 9, y: 14.5, guard: 'l1' },
      { id: 'm2', kind: 'stone', name: '东林长明灯', x: 32.5, y: 8, guard: 'l2' },
      { id: 'm3', kind: 'stone', name: '北岭长明灯', x: 14, y: 5, guard: 'l3' },
    ],
    npcs: [{ id: 'traveler', x: 18.5, y: 24.5 }],
    enemies: [
      { type: 'moth', x: 17, y: 19 },
      { type: 'moth', x: 24, y: 19.5 },
      { type: 'spitter', x: 13, y: 17.5 },
      { type: 'blob', x: 7.5, y: 20 },
      { type: 'blob', x: 11, y: 24.5 },
      { type: 'moth', x: 6.5, y: 12.5, group: 'l1' },
      { type: 'moth', x: 11.5, y: 12.5, group: 'l1' },
      { type: 'spitter', x: 5.5, y: 16.5, group: 'l1' },
      { type: 'blob', x: 31.5, y: 23.5 },
      { type: 'blob', x: 36.5, y: 22 },
      { type: 'moth', x: 37, y: 24 },
      { type: 'moth', x: 8, y: 8 },
      { type: 'blob', x: 11, y: 5.5 },
      { type: 'spitter', x: 11.5, y: 3, group: 'l3' },
      { type: 'blob', x: 16.5, y: 6.5, group: 'l3' },
      { type: 'moth', x: 17, y: 3.5, group: 'l3' },
      { type: 'moth', x: 23, y: 7.5 },
      { type: 'moth', x: 26, y: 3.5 },
      { type: 'spitter', x: 27, y: 7.5 },
      { type: 'blob', x: 29, y: 3.5 },
      { type: 'moth', x: 35, y: 7, group: 'l2' },
      { type: 'moth', x: 30, y: 9.5, group: 'l2' },
      { type: 'spitter', x: 36, y: 9.5, group: 'l2' },
      { type: 'blob', x: 38.5, y: 5 },
    ],
    wicks: [
      { id: 'w1', x: 34.5, y: 22.5 },
      { id: 'w2', x: 37.5, y: 3.5 },
      { id: 'w3', x: 3.5, y: 3.5 },
    ],
    signs: [{ x: 22.6, y: 25.4, text: '林中三座长明灯。\n缠影不散，灯不可点。' }],
  },

  lighthouse: {
    id: 'lighthouse',
    name: '灯塔之顶',
    sub: '长夜的心脏',
    seed: 7,
    music: 'night',
    ambient: 0.82,
    fog: 0.35,
    rows: genLighthouse(),
    spawns: { default: [14.5, 20.4], south: [14.5, 20.4] },
    exits: [{ side: 'bottom', cols: [14, 15], to: 'mistwood', toSpawn: 'north' }],
    lighthouse: { x: 13, y: 1, w: 4, h: 7 },
    lanterns: [
      { id: 'p1', kind: 'pillar', name: '西灯柱', x: 7, y: 11.5 },
      { id: 'p2', kind: 'pillar', name: '东灯柱', x: 22, y: 11.5 },
      { id: 'p3', kind: 'pillar', name: '南灯柱', x: 14.5, y: 18 },
    ],
    npcs: [{ id: 'keeper', x: 12.6, y: 19.3 }],
    enemies: [{ type: 'boss', x: 14.5, y: 12 }],
    core: { x: 14.5, y: 8.8 },
    arena: { x: 14.5, y: 13.2, r: 8.6 },
  },
};

/* ================= 世界：解析地图 / 碰撞 ================= */
const SOLID_CH = '#Ttr~=HL';

const World = {
  def: null,
  id: '',
  w: 0,
  h: 0,
  pxW: 0,
  pxH: 0,
  tiles: [],
  solid: null,
  ground: null,
  props: [],
  lanterns: [],
  gates: [],
  exits: [],
  signs: [],
  lighthouse: null,

  buildTiles(def) {
    const inner = def.rows;
    const ih = inner.length, iw = inner[0].length;
    const w = iw + 2, h = ih + 2;
    const tiles = [];
    for (let y = 0; y < h; y++) {
      const row = [];
      for (let x = 0; x < w; x++) {
        if (y === 0 || y === h - 1 || x === 0 || x === w - 1) row.push('#');
        else row.push(inner[y - 1][x - 1]);
      }
      tiles.push(row);
    }
    for (const ex of def.exits || []) {
      const ty = ex.side === 'top' ? 0 : h - 1;
      ex.tiles = [];
      for (const c of ex.cols) {
        tiles[ty][c + 1] = '>';
        ex.tiles.push([c + 1, ty]);
        if (ex.gate) tiles[ex.side === 'top' ? 1 : h - 2][c + 1] = 'G';
      }
    }
    return { tiles, w, h };
  },

  load(id) {
    const def = MAPS[id];
    this.def = def;
    this.id = id;
    const b = this.buildTiles(def);
    this.tiles = b.tiles;
    this.w = b.w;
    this.h = b.h;
    this.pxW = b.w * TS;
    this.pxH = b.h * TS;
    this.exits = def.exits || [];

    this.gates = [];
    for (const ex of this.exits) {
      if (!ex.gate) continue;
      const gt = [];
      for (const c of ex.cols) gt.push([c + 1, ex.side === 'top' ? 1 : this.h - 2]);
      const open = !!Save.gates[ex.gate];
      this.gates.push({ id: ex.gate, tiles: gt, open, alpha: open ? 0 : 1 });
    }

    this.props = [];
    const rnd = mulberry(def.seed + 99);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const ch = this.tiles[y][x];
        const cx = (x + 0.5) * TS, cy = (y + 1) * TS - 3;
        if (ch === 'T') this.props.push({ kind: 'pine', x: cx + (rnd() - 0.5) * 6, y: cy - 2, s: 0.95 + rnd() * 0.3, sortY: cy - 2 });
        else if (ch === 't') this.props.push({ kind: 'tree', x: cx + (rnd() - 0.5) * 6, y: cy - 2, s: 0.9 + rnd() * 0.3, sortY: cy - 2 });
        else if (ch === 'r') this.props.push({ kind: 'rock', x: cx, y: cy, s: 0.9 + rnd() * 0.3, sortY: cy - 2 });
        else if (ch === '=') this.props.push({ kind: 'fence', x: cx, y: cy, sortY: cy });
      }
    }
    for (const hs of def.houses || []) {
      this.props.push({ kind: 'house', x: (hs.x + 1) * TS, y: (hs.y + 1) * TS, w: hs.w, h: hs.h, sortY: (hs.y + hs.h + 1) * TS - 2 });
    }
    for (const wl of def.wells || []) {
      this.props.push({ kind: 'well', x: (wl.x + 1) * TS, y: (wl.y + 1) * TS, w: wl.w, h: wl.h, sortY: (wl.y + wl.h + 1) * TS - 4 });
    }
    if (def.lighthouse) {
      const lh = def.lighthouse;
      this.lighthouse = { x: (lh.x + 1) * TS, y: (lh.y + 1) * TS, w: lh.w, h: lh.h, sortY: (lh.y + lh.h + 1) * TS - 2 };
      this.props.push({ kind: 'lighthouse', x: this.lighthouse.x, y: this.lighthouse.y, w: lh.w, h: lh.h, sortY: this.lighthouse.sortY });
    } else this.lighthouse = null;

    this.signs = (def.signs || []).map((s) => ({ x: (s.x + 1) * TS, y: (s.y + 1) * TS + 10, text: s.text, sortY: (s.y + 1) * TS + 10 }));
    for (const s of this.signs) this.props.push({ kind: 'sign', x: s.x, y: s.y, sortY: s.sortY });

    this.lanterns = (def.lanterns || []).map((l) => ({
      id: l.id,
      kind: l.kind,
      name: l.name,
      guard: l.guard || null,
      x: (l.x + 1) * TS,
      y: (l.y + 1) * TS + 8,
      tx: Math.floor(l.x) + 1,
      ty: Math.floor(l.y) + 1,
      lit: !!Save.lanterns[l.id],
      channel: 0,
    }));
    this.npcTiles = (def.npcs || []).map((n) => [Math.floor(n.x) + 1, Math.floor(n.y) + 1, n.id]).filter((n) => !(n[2] === 'cat' && Save.flags.catJoined));
    this.coreTile = def.core ? [Math.floor(def.core.x) + 1, Math.floor(def.core.y) + 1] : null;

    this.rebuildSolid();
    this.ground = buildGroundCanvas(this.tiles, this.w, this.h, def.seed);
  },

  rebuildSolid() {
    const s = new Uint8Array(this.w * this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (SOLID_CH.indexOf(this.tiles[y][x]) >= 0) s[y * this.w + x] = 1;
      }
    }
    for (const g of this.gates) {
      if (g.open) continue;
      for (const t of g.tiles) s[t[1] * this.w + t[0]] = 1;
    }
    for (const l of this.lanterns) s[l.ty * this.w + l.tx] = 1;
    for (const n of this.npcTiles) s[n[1] * this.w + n[0]] = 1;
    this.solid = s;
  },

  boxHits(x, y, hw, hh) {
    const x0 = Math.floor((x - hw) / TS), x1 = Math.floor((x + hw) / TS);
    const y0 = Math.floor((y - hh) / TS), y1 = Math.floor((y + hh) / TS);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return true;
        if (this.solid[ty * this.w + tx]) return true;
      }
    }
    return false;
  },

  /* 分轴移动 + 小步长，碰撞稳定不穿墙 */
  move(a, dx, dy) {
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    if (!m) return;
    const steps = Math.ceil(m / 6);
    const sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (sx) {
        a.x += sx;
        if (this.boxHits(a.x, a.y, a.hw, a.hh)) a.x -= sx;
      }
      if (sy) {
        a.y += sy;
        if (this.boxHits(a.x, a.y, a.hw, a.hh)) a.y -= sy;
      }
    }
  },

  solidAt(px, py) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return true;
    return !!this.solid[ty * this.w + tx];
  },

  tileAt(px, py) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) return '#';
    return this.tiles[ty][tx];
  },

  openGate(id) {
    const g = this.gates.find((q) => q.id === id);
    if (!g || g.open) return false;
    g.open = true;
    Save.gates[id] = true;
    this.rebuildSolid();
    return true;
  },
};
