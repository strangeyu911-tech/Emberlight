'use strict';
/* 地图校验：行长一致 + 关键对象可达 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..', 'js');
const code = fs.readFileSync(path.join(root, 'core.js'), 'utf8') + '\n' + fs.readFileSync(path.join(root, 'maps.js'), 'utf8');
const sandbox = { console, Save: { gates: {}, lanterns: {} }, Math, Uint8Array, Object, Array };
vm.createContext(sandbox);
vm.runInContext(code + '\nthis.__exp = { MAPS, World, TS, SOLID_CH };', sandbox);
const { MAPS, World, TS, SOLID_CH } = sandbox.__exp;

let bad = 0;
for (const id of Object.keys(MAPS)) {
  const def = MAPS[id];
  console.log('\n=== ' + id + ' (' + def.name + ') ===');
  const lens = def.rows.map((r) => r.length);
  const w = lens[0];
  def.rows.forEach((r, i) => {
    if (r.length !== w) {
      bad++;
      console.log('  !! row ' + i + ' len=' + r.length + ' expected ' + w + '  [' + r + ']');
    }
  });
  if (lens.some((l) => l !== w)) continue;
  const built = World.buildTiles(def);
  const tiles = built.tiles, W = built.w, H = built.h;
  const walk = (x, y) => x >= 0 && y >= 0 && x < W && y < H && SOLID_CH.indexOf(tiles[y][x]) < 0;
  const sp = def.spawns.default;
  const sx = Math.floor(sp[0]) + 1, sy = Math.floor(sp[1]) + 1;
  const seen = new Set();
  const q = [[sx, sy]];
  seen.add(sx + ',' + sy);
  while (q.length) {
    const [x, y] = q.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (walk(nx, ny) && !seen.has(k)) {
        seen.add(k);
        q.push([nx, ny]);
      }
    }
  }
  const reach = (x, y) => seen.has(x + ',' + y);
  const near = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => reach(x + dx, y + dy));
  const chk = (label, ok, extra) => {
    if (!ok) {
      bad++;
      console.log('  !! unreachable/blocked: ' + label + (extra || ''));
    }
  };
  if (!walk(sx, sy)) chk('spawn', false);
  for (const l of def.lanterns || []) chk('lantern ' + l.id, near(Math.floor(l.x) + 1, Math.floor(l.y) + 1));
  for (const n of def.npcs || []) chk('npc ' + n.id, near(Math.floor(n.x) + 1, Math.floor(n.y) + 1));
  for (const e of def.enemies || []) chk('enemy ' + e.type + '@' + e.x + ',' + e.y, reach(Math.floor(e.x) + 1, Math.floor(e.y) + 1));
  for (const k of def.wicks || []) chk('wick ' + k.id, reach(Math.floor(k.x) + 1, Math.floor(k.y) + 1));
  for (const s of def.signs || []) chk('sign', near(Math.floor(s.x) + 1, Math.floor(s.y) + 1));
  for (const s of Object.keys(def.spawns)) chk('spawn ' + s, reach(Math.floor(def.spawns[s][0]) + 1, Math.floor(def.spawns[s][1]) + 1));
  if (def.core) chk('core', near(Math.floor(def.core.x) + 1, Math.floor(def.core.y) + 1));
  for (const ex of def.exits || []) for (const t of ex.tiles) chk('exit ' + ex.to, reach(t[0], t[1]));
  console.log('  size ' + W + 'x' + H + ', reachable tiles: ' + seen.size + ', enemies: ' + (def.enemies || []).length);
  if (process.argv[2] === '-v') {
    for (let y = 0; y < H; y++) {
      let line = '';
      for (let x = 0; x < W; x++) {
        let ch = tiles[y][x];
        for (const l of def.lanterns || []) if (Math.floor(l.x) + 1 === x && Math.floor(l.y) + 1 === y) ch = 'L';
        for (const n of def.npcs || []) if (Math.floor(n.x) + 1 === x && Math.floor(n.y) + 1 === y) ch = 'N';
        for (const e of def.enemies || []) if (Math.floor(e.x) + 1 === x && Math.floor(e.y) + 1 === y) ch = 'E';
        for (const k of def.wicks || []) if (Math.floor(k.x) + 1 === x && Math.floor(k.y) + 1 === y) ch = 'W';
        if (x === sx && y === sy) ch = 'P';
        line += ch;
      }
      console.log('  ' + String(y).padStart(2) + ' ' + line);
    }
  }
}
console.log(bad ? '\nFAILED: ' + bad + ' problem(s)' : '\nALL OK');
process.exit(bad ? 1 : 0);
