'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — game.js
 * 主循环 / 状态机 / 任务链 / 对话脚本 / 地图流转 / 渲染合成
 * ============================================================ */

const STEP = 1 / 60;

const Save = {
  flags: {},
  lanterns: {},
  gates: {},
  dead: {},
  wickTaken: {},
  checkpoint: null,
  stats: { time: 0, kills: 0, deaths: 0, hits: 0, embers: 0, wicks: 0 },
};

const PERKS = [
  { id: 'oil', name: '炽芯', desc: '灯油上限 +25，并立刻补满', max: 4 },
  { id: 'dmg', name: '烈焰', desc: '挥灯伤害 +30%', max: 4 },
  { id: 'range', name: '广照', desc: '挥灯范围 +16%，光圈更大', max: 3 },
  { id: 'swift', name: '轻足', desc: '移动更快，冲刺冷却 -22%', max: 3 },
  { id: 'leech', name: '回油', desc: '每驱散一只蚀影，灯油 +3', max: 3 },
  { id: 'magnet', name: '聚光', desc: '吸取范围翻倍，余烬经验 +50%', max: 2 },
  { id: 'burst', name: '余晖', desc: '冲刺结束时迸发一圈光，灼伤周围蚀影', max: 3 },
  { id: 'guard', name: '护灯', desc: '受到的灯油损耗 -20%', max: 3 },
];

const mistLit = () => (Save.lanterns.m1 ? 1 : 0) + (Save.lanterns.m2 ? 1 : 0) + (Save.lanterns.m3 ? 1 : 0);
const pillarsLit = () => (Save.lanterns.p1 ? 1 : 0) + (Save.lanterns.p2 ? 1 : 0) + (Save.lanterns.p3 ? 1 : 0);

const QUESTS = {
  granny: { title: '醒来的孩子', text: '与灯匠婆婆交谈', target: () => Game.npcPos('granny') },
  train: { title: '试灯', text: '去找守夜人阿烬', target: () => Game.npcPos('watch') },
  moths: { title: '试灯', text: '击败草地上的扑影蛾', prog: () => Math.min(2, Save.flags.mothKills || 0) + ' / 2', target: () => Game.nearestEnemy('train') },
  villageLamp: { title: '村口的灯', text: '点亮村口的灯柱', target: () => Game.lanternPos('v1') },
  toMist: { title: '穿过雾林', text: '雾墙已散，向北进入雾林', target: () => Game.exitPos('mistwood') },
  mistLamps: { title: '雾林长明灯', text: '清除缠影，点亮三座长明灯', prog: () => mistLit() + ' / 3', target: () => Game.nextMistLantern() },
  toLight: { title: '灯塔之顶', text: '向北登上灯塔', target: () => Game.exitPos('lighthouse') },
  boss: { title: '蚀灯蛾后', text: '点亮三座灯柱，破除暗幕', prog: () => pillarsLit() + ' / 3', target: () => Game.nextPillar() },
  boss2: { title: '蚀灯蛾后', text: '趁暗幕破碎，击败蛾后', target: () => Game.bossPos() },
  final: { title: '长夜已尽', text: '点亮长明灯塔', target: () => Game.corePos() },
};

/* ---------------- 对话脚本 ---------------- */
const WHO = {
  granny: '灯匠婆婆',
  watch: '守夜人阿烬',
  cat: '芝麻',
  traveler: '迷路的旅人',
  keeper: '灯塔看守',
  player: '提灯人',
  sign: '路牌',
};
function L(p, text, extra) {
  const o = { p, name: WHO[p], text };
  if (extra) Object.assign(o, extra);
  return o;
}

const SAY = {
  granny() {
    const f = Save.flags;
    if (!f.gotLantern) {
      return {
        lines: [
          L('granny', '……是谁家的孩子？这么晚了，还抱着一盏没点着的灯。'),
          L('granny', '长夜来了。塔上的灯熄了，林子里的灯也一盏一盏地灭……蚀影就趁着黑，把什么都吞掉。'),
          L('player', '那……我手里的这盏呢？'),
          L('granny', '这是最后一盏了。灯油就是你的气力——油尽，灯灭，人也就回不来了。'),
          L('granny', '拿着它去找守夜人阿烬，他在东边草地上。先学会挥灯，再去把村口的灯柱点亮。'),
          L('granny', '灯亮了，雾墙才会散。去吧，孩子。'),
        ],
        onEnd() {
          f.gotLantern = true;
          const p = Game.player;
          p.hasLantern = true;
          p.recalc();
          p.oil = p.maxOil;
          AudioSys.sfx.lantern();
          const lp = playerLightPos(p);
          FX.ring(lp.x, lp.y, 10, 220, '#ffd98a', 0.8, 5);
          FX.burst(lp.x, lp.y, 30, { s0: 30, s1: 160, l0: 0.4, l1: 1.1, z0: 1.5, z1: 3.5, cols: ['#ffd98a', '#ffb24a', '#fff6d8'], add: true, drag: 1.8 });
          UI.toast('获得「提灯」· 你的光圈变大了', '#ffe2a0');
          UI.toast('J 挥灯 · K 冲刺 · E 交互', '#a8dcd4');
          Game.refreshQuest();
        },
      };
    }
    if (!Save.lanterns.v1) {
      return {
        lines: [
          L('granny', '灯油就是命。站在点亮的灯下，油会慢慢回来。'),
          L('granny', '被黑影缠住的灯柱点不着——先把缠着它的东西赶走。'),
        ],
      };
    }
    return { lines: [L('granny', '村口的灯亮了，雾墙散了。顺着大路往北，穿过雾林，就能望见灯塔。')] };
  },

  watch() {
    const f = Save.flags;
    if (!f.trainStarted) {
      return {
        lines: [
          L('watch', '哦，婆婆把灯给你了。那你可得学会用它。'),
          L('watch', '挥灯驱影，连按三下，第三下最亮。冲刺能穿过它们的身子——别硬扛。'),
          L('watch', '东边草地上有两只扑影蛾。去试试手，别让它们扑灭你的灯。'),
        ],
        onEnd() {
          f.trainStarted = true;
          Game.spawnTrainMoths();
          Game.refreshQuest();
        },
      };
    }
    if ((f.mothKills || 0) < 2) return { lines: [L('watch', '别让它们近身。挥灯！冲刺！')] };
    return {
      lines: [
        L('watch', '干得漂亮。记住：灯柱被黑影缠住的时候点不着，先清干净。'),
        L('watch', '林子里有位迷路的旅人，你要是捡到灯芯，去问问林口的他。'),
      ],
      onEnd() {
        if (!f.watchDone) {
          f.watchDone = true;
          Game.player.addXp(3);
          UI.toast('获得 余烬 ×3', '#ffe2a0');
        }
      },
    };
  },

  cat() {
    return {
      lines: [
        L('cat', '喵。'),
        L('player', '……你也睡不着吗？'),
        L('cat', '喵呜。', {
          choices: ['摸摸它的头', '「跟我一起走吗？」'],
          onChoice(i) {
            const n = Game.npcPos('cat');
            if (i === 0) {
              AudioSys.sfx.purr();
              if (n) {
                for (let k = 0; k < 5; k++) {
                  FX.spawn({ x: n.x + rand(-10, 10), y: n.y - 26, vx: rand(-12, 12), vy: rand(-50, -25), life: 1, max: 1, size: 3, color: '#ff8a9a', add: true, grav: 0, drag: 0.6, type: 'dot', grow: 0 });
                }
              }
            } else AudioSys.sfx.meow();
          },
        }),
        L('cat', '芝麻蹭了蹭你的脚踝，跟了上来。'),
      ],
      onEnd() {
        Save.flags.catJoined = true;
        Game.joinCat();
      },
    };
  },

  traveler() {
    const f = Save.flags, n = Save.stats.wicks;
    if (!f.wickQuest) {
      return {
        lines: [
          L('traveler', '谢天谢地……是活人。我在这片林子里转了三天了。'),
          L('traveler', '三座长明灯都灭了，雾越来越浓。我还丢了三根灯芯——那可是我回家的指望。'),
          L('traveler', '要是你捡到了，能还给我吗？我不会让你白跑。'),
        ],
        onEnd() {
          f.wickQuest = true;
          UI.toast('支线：旅人的灯芯 (0/3)', '#a8dcd4');
          Game.refreshQuest();
        },
      };
    }
    if (n >= 3 && !f.wickGift) {
      return {
        lines: [
          L('traveler', '三根都在！太好了，太好了……'),
          L('traveler', '这是我用旧灯芯搓的新芯子，你拿去。灯会更耐烧，人也能跑得更远。'),
        ],
        onEnd() {
          f.wickGift = true;
          const p = Game.player;
          p.recalc();
          p.oil = p.maxOil;
          AudioSys.sfx.levelup();
          FX.ring(p.x, p.y - 14, 10, 160, '#ffd98a', 0.8, 5);
          UI.toast('获得「旅人的灯芯」· 灯油上限 +30 · 冲刺更快', '#ffe2a0');
        },
      };
    }
    if (n >= 3) return { lines: [L('traveler', '灯塔就在北边山顶。蛾后怕光——把灯柱都点亮，它的暗幕就撑不住了。')] };
    return { lines: [L('traveler', n > 0 ? '还差 ' + (3 - n) + ' 根……它们应该掉在林子的三个角落里。' : '灯芯应该掉在林子的三个角落里……拜托你了。')] };
  },

  keeper() {
    const f = Save.flags;
    if (f.bossDead) return { lines: [L('keeper', '长夜……终于要结束了。去把塔点亮吧。')] };
    if (!f.keeperTalked) {
      return {
        lines: [
          L('keeper', '……很多年没有人提着灯上来了。'),
          L('keeper', '塔里的火被蛾后吞了。它用暗幕裹着自己，寻常的挥灯伤不了它。'),
          L('keeper', '看见那三根灯柱了吗？点亮它们，暗幕就会碎。'),
          L('keeper', '小心它的俯冲——地上出现影线的时候，就该跑了。'),
        ],
        onEnd() {
          f.keeperTalked = true;
        },
      };
    }
    return { lines: [L('keeper', '点亮三根灯柱，破它的暗幕。别让灯油烧尽了。')] };
  },
};

/* ================= Game ================= */
const Game = {
  canvas: null,
  ctx: null,
  scale: 1,
  state: 'boot',
  t: 0,
  st: 0,
  player: new Player(),
  enemies: [],
  npcs: [],
  shots: [],
  pickups: [],
  cat: null,
  cam: { x: 0, y: 0 },
  shake: 0,
  hitstop: 0,
  quest: null,
  questId: '',
  dlg: null,
  levelUps: [],
  lvOpts: null,
  lvSel: -1,
  fade: { a: 1, dir: -1, cb: null },
  mapCard: null,
  ambientK: 1,
  dawn: 0,
  flashScreen: 0,
  bossRef: null,
  bossActive: false,
  interact: null,
  beams: [],
  drawList: [],
  god: false,
  startMap: null,
  csLit: false,
  blockT: 0,

  /* ---------------- 启动 ---------------- */
  boot() {
    this.canvas = document.getElementById('game');
    this.ctx = this.canvas.getContext('2d');
    Light.init();
    UI.init();
    Input.init(this.canvas);
    window.addEventListener('resize', () => this.resize());
    this.resize();

    const q = new URLSearchParams(location.search);
    if (q.get('map')) {
      this.startNew(q.get('map'), q.get('god') === '1', q.get('lanterns'));
    } else {
      this.setState('title');
      this.fade.a = 1;
      this.fade.dir = -1;
    }
    const bootEl = document.getElementById('boot');
    if (bootEl) bootEl.style.display = 'none';

    let last = performance.now(), acc = 0;
    const frame = (now) => {
      requestAnimationFrame(frame);
      let dt = (now - last) / 1000;
      last = now;
      if (dt > 0.1) dt = 0.1;
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) {
        this.update(STEP);
        if (this.hitstop <= 0) Input.endFrame();
        acc -= STEP;
        n++;
      }
      if (n === 5) acc = 0;
      try {
        this.render();
      } catch (e) {
        // 单帧出错不应卡死游戏：记录后继续下一帧
        this.renderErrors = (this.renderErrors || 0) + 1;
        if (this.renderErrors <= 3) console.error('render error', e);
      }
    };
    requestAnimationFrame(frame);
  },

  resize() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.style.width = Math.floor(W * s) + 'px';
    this.canvas.style.height = Math.floor(H * s) + 'px';
    const k = Math.max(0.5, Math.min(dpr * s, 2));
    this.canvas.width = Math.round(W * k);
    this.canvas.height = Math.round(H * k);
    this.scale = k;
  },

  setState(s) {
    this.state = s;
    this.st = 0;
  },

  toast(text, color) {
    UI.toast(text, color);
  },

  /* ---------------- 开局 ---------------- */
  startNew(startMap, god, lanterns) {
    Save.flags = {};
    Save.lanterns = {};
    Save.gates = {};
    Save.dead = {};
    Save.wickTaken = {};
    Save.checkpoint = null;
    Save.stats = { time: 0, kills: 0, deaths: 0, hits: 0, embers: 0, wicks: 0 };
    this.player.reset();
    this.cat = null;
    this.levelUps = [];
    this.dlg = null;
    this.god = !!god;
    this.startMap = startMap || null;
    if (startMap) {
      const f = Save.flags;
      f.gotLantern = true;
      f.trainStarted = true;
      f.mothKills = 2;
      Save.lanterns.v1 = true;
      Save.gates.villageGate = true;
      this.player.hasLantern = true;
      if (startMap !== 'village') f.mistEntered = true;
      if (startMap === 'lighthouse') {
        f.bossEntered = true;
        Save.lanterns.m1 = Save.lanterns.m2 = Save.lanterns.m3 = true;
        Save.gates.mistGate = true;
      }
      if (lanterns) for (const id of lanterns.split(',')) Save.lanterns[id] = true;
      this.player.recalc();
      this.player.oil = this.player.maxOil;
      this.enterMap(startMap, 'default', false);
      return;
    }
    this.setState('intro');
    this.fade.a = 1;
    this.fade.dir = -1;
  },

  beginPlay() {
    AudioSys.setMode('night');
    this.enterMap(this.startMap || 'village', 'default', true);
  },

  fadeTo(cb) {
    this.fade.dir = 1;
    this.fade.cb = cb;
  },

  updateFade(dt) {
    const f = this.fade;
    if (f.dir === 1) {
      f.a = Math.min(1, f.a + dt * 2.6);
      if (f.a >= 1) {
        const cb = f.cb;
        f.cb = null;
        f.dir = -1;
        if (cb) cb();
      }
    } else if (f.dir === -1) {
      f.a = Math.max(0, f.a - dt * 2.2);
      if (f.a <= 0) f.dir = 0;
    }
  },

  /* ---------------- 地图流转 ---------------- */
  enterMap(id, spawnKey, withFade) {
    const doLoad = () => {
      World.load(id);
      const sp = World.def.spawns[spawnKey] || World.def.spawns.default;
      const p = this.player;
      p.x = (sp[0] + 1) * TS;
      p.y = (sp[1] + 1) * TS;
      p.kbx = p.kby = 0;
      p.swingT = -1;
      p.channel = null;
      p.dashT = 0;
      this.enemies = [];
      this.npcs = [];
      this.shots = [];
      this.pickups = [];
      this.bossRef = null;
      this.bossActive = false;
      this.beams = [];
      this.interact = null;
      FX.clear();

      World.def.npcs.forEach((n) => {
        if (n.id === 'cat' && Save.flags.catJoined) return;
        this.npcs.push(new NPC(n));
      });
      World.def.enemies.forEach((e, i) => {
        const eid = id + ':' + i;
        if (Save.dead[eid]) return;
        if (e.group === 'train' && !Save.flags.trainStarted) return;
        const ex = (e.x + 1) * TS, ey = (e.y + 1) * TS;
        if (e.type === 'boss') {
          const b = new Boss(ex, ey, eid);
          const n = pillarsLit();
          b.pillars = n;
          if (n >= 3) b.veil = false;
          this.bossRef = b;
          this.enemies.push(b);
        } else this.enemies.push(new Enemy(e.type, ex, ey, eid, e.group));
      });
      (World.def.wicks || []).forEach((w) => {
        if (Save.wickTaken[w.id]) return;
        this.pickups.push({ kind: 'wick', id: w.id, x: (w.x + 1) * TS, y: (w.y + 1) * TS + 8, t: 0 });
      });
      if (Save.flags.catJoined) this.spawnCat();

      this.cam.x = clamp(p.x - W / 2, 0, Math.max(0, World.pxW - W));
      this.cam.y = clamp(p.y - 16 - H / 2, 0, Math.max(0, World.pxH - H));
      Save.checkpoint = { map: id, x: p.x, y: p.y, spawnKey };
      this.ambientK = 1;
      this.dawn = 0;
      this.mapCard = { name: World.def.name, sub: World.def.sub, t: 0 };
      AudioSys.setMode(World.def.music);
      if (id === 'mistwood') Save.flags.mistEntered = true;
      if (id === 'lighthouse') Save.flags.bossEntered = true;
      if (id === 'village' && !Save.flags.gotLantern) UI.toast('WASD / 方向键 移动 · 走近发光的人影按 E', '#a8dcd4');
      this.refreshQuest(true);
      this.setState('play');
    };
    if (withFade) this.fadeTo(doLoad);
    else doLoad();
  },

  /* ---------------- 任务 ---------------- */
  setQuest(id, silent) {
    const q = QUESTS[id];
    const changed = this.questId !== id;
    this.questId = id;
    this.quest = q;
    if (changed && !silent) {
      UI.toast('新目标：' + q.text, '#ffe2a0');
      AudioSys.sfx.quest();
    }
  },

  refreshQuest(silent) {
    const f = Save.flags;
    let id;
    if (!f.gotLantern) id = 'granny';
    else if (!f.trainStarted) id = 'train';
    else if ((f.mothKills || 0) < 2) id = 'moths';
    else if (!Save.lanterns.v1) id = 'villageLamp';
    else if (!f.mistEntered) id = 'toMist';
    else if (mistLit() < 3) id = 'mistLamps';
    else if (!f.bossEntered) id = 'toLight';
    else if (!f.bossDead) id = f.bossPhase2 ? 'boss2' : 'boss';
    else id = 'final';
    this.setQuest(id, silent);
  },

  npcPos(id) {
    const n = this.npcs.find((q) => q.id === id);
    return n ? { x: n.x, y: n.y - 20 } : null;
  },
  lanternPos(id) {
    const l = World.lanterns.find((q) => q.id === id);
    return l && !l.lit ? { x: l.x, y: l.y - 30 } : null;
  },
  exitPos(to) {
    const ex = World.exits.find((e) => e.to === to);
    if (!ex) return null;
    return { x: (ex.tiles[0][0] + 0.5) * TS, y: (ex.tiles[0][1] + 0.5) * TS };
  },
  nearestEnemy(group) {
    const p = this.player;
    let best = null, bd = 1e9;
    for (const e of this.enemies) {
      if (e.dead || e.group !== group) continue;
      const d = dist(p.x, p.y, e.x, e.y);
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best ? { x: best.x, y: best.y - best.oy } : null;
  },
  nextMistLantern() {
    const p = this.player;
    let best = null, bd = 1e9;
    for (const l of World.lanterns) {
      if (l.lit || l.id[0] !== 'm') continue;
      const d = dist(p.x, p.y, l.x, l.y);
      if (d < bd) {
        bd = d;
        best = l;
      }
    }
    return best ? { x: best.x, y: best.y - 40 } : null;
  },
  nextPillar() {
    const p = this.player;
    let best = null, bd = 1e9;
    for (const l of World.lanterns) {
      if (l.lit || l.kind !== 'pillar') continue;
      const d = dist(p.x, p.y, l.x, l.y);
      if (d < bd) {
        bd = d;
        best = l;
      }
    }
    return best ? { x: best.x, y: best.y - 50 } : null;
  },
  bossPos() {
    const b = this.bossRef;
    return b && !b.dead ? { x: b.x, y: b.centerY } : null;
  },
  corePos() {
    const c = World.def.core;
    return c ? { x: (c.x + 1) * TS, y: (c.y + 1) * TS } : null;
  },

  /* ---------------- 对话 ---------------- */
  startDialogue(script) {
    const lines = script.lines.map((l) => {
      const chars = Array.from(l.text);
      return Object.assign({}, l, {
        chars,
        wrapped: UI.wrap(l.text, '20px ' + FONT_BODY, 700),
      });
    });
    this.dlg = { lines, i: 0, shown: 0, done: false, sel: 0, onEnd: script.onEnd };
    this.setState('dialogue');
    this.player.moving = false;
    this.player.swingT = -1;
    AudioSys.sfx.select();
  },

  endDialogue() {
    const d = this.dlg;
    this.dlg = null;
    this.setState('play');
    if (d && d.onEnd) d.onEnd();
    if (this.player.dead) this.onPlayerDead();
  },

  updateDialogue(dt) {
    const d = this.dlg, line = d.lines[d.i];
    if (!d.done) {
      const before = Math.floor(d.shown);
      d.shown = Math.min(line.chars.length, d.shown + dt * 48);
      if (Math.floor(d.shown) !== before) AudioSys.sfx.blip(line.p === 'player' ? 3 : line.p === 'cat' ? 7 : 0);
      if (d.shown >= line.chars.length) d.done = true;
    }
    const adv = Input.act('talk') || Input.act('attack') || Input.mouse.clicked;
    if (line.choices) {
      if (!d.done) {
        if (adv) {
          d.shown = line.chars.length;
          d.done = true;
        }
        return;
      }
      const n = line.choices.length;
      if (Input.hit('KeyW', 'ArrowUp')) {
        d.sel = (d.sel + n - 1) % n;
        AudioSys.sfx.select();
      }
      if (Input.hit('KeyS', 'ArrowDown')) {
        d.sel = (d.sel + 1) % n;
        AudioSys.sfx.select();
      }
      let pick = -1;
      const m = Input.mouse;
      for (const r of UI.choiceRects) {
        if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) {
          d.sel = r.i;
          if (m.clicked) pick = r.i;
        }
      }
      if (Input.act('talk') || Input.act('attack')) pick = d.sel;
      if (pick >= 0) {
        AudioSys.sfx.confirm();
        if (line.onChoice) line.onChoice(pick);
        d.i++;
        d.shown = 0;
        d.done = false;
        if (d.i >= d.lines.length) this.endDialogue();
      }
      return;
    }
    if (adv) {
      if (!d.done) {
        d.shown = line.chars.length;
        d.done = true;
      } else {
        d.i++;
        d.shown = 0;
        d.done = false;
        if (d.i >= d.lines.length) this.endDialogue();
      }
    }
  },

  /* ---------------- 成长 ---------------- */
  queueLevelUp() {
    this.levelUps.push(1);
  },

  openLevelUp() {
    const pool = PERKS.filter((p) => this.player.perks[p.id] < p.max);
    const opts = [];
    while (opts.length < 3 && pool.length) opts.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    if (!opts.length) {
      this.levelUps.length = 0;
      this.player.heal(30);
      return;
    }
    this.lvOpts = opts;
    this.lvSel = -1;
    this.setState('levelup');
    AudioSys.sfx.levelup();
    FX.ring(this.player.x, this.player.y - 14, 10, 140, '#ffd98a', 0.7, 5);
  },

  updateLevelUp() {
    const o = this.lvOpts;
    let pick = -1;
    if (o[0] && Input.act('one')) pick = 0;
    if (o[1] && Input.act('two')) pick = 1;
    if (o[2] && Input.act('three')) pick = 2;
    const m = Input.mouse;
    for (const r of UI.levelRects) {
      if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) {
        this.lvSel = r.i;
        if (m.clicked) pick = r.i;
      }
    }
    if (pick < 0) return;
    const pk = o[pick], p = this.player;
    p.perks[pk.id]++;
    p.recalc();
    if (pk.id === 'oil') p.oil = p.maxOil;
    else p.heal(15);
    AudioSys.sfx.confirm();
    FX.ring(p.x, p.y - 14, 8, 120, '#ffe2a0', 0.5, 4);
    UI.toast(pk.name + ' · ' + pk.desc, '#ffe2a0');
    this.lvOpts = null;
    this.levelUps.shift();
    this.setState('play');
  },

  dashBurst(x, y) {
    const p = this.player;
    FX.ring(x, y, 10, 82, '#ffd98a', 0.35, 5);
    FX.burst(x, y, 12, { s0: 60, s1: 200, l0: 0.15, l1: 0.35, z0: 1.5, z1: 3, cols: ['#ffd98a', '#fff6d8'], add: true, drag: 3, type: 'streak' });
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (dist(x, y, e.x, e.y - e.oy) < 82 + e.r) e.damage(8 * p.perks.burst, x, y, false);
    }
  },

  /* ---------------- 事件回调 ---------------- */
  onEnemyHit(e, d, heavy) {
    const cy = e.y - e.oy;
    this.hitstop = Math.max(this.hitstop, heavy ? 0.07 : 0.04);
    this.shake = Math.max(this.shake, heavy ? 7 : 3.5);
    FX.burst(e.x, cy, heavy ? 14 : 8, { s0: 60, s1: 240, l0: 0.12, l1: 0.32, z0: 1.5, z1: 3, cols: ['#fff6d8', '#ffd98a', '#ffb24a'], add: true, drag: 3, type: 'streak' });
    FX.text(e.x + rand(-8, 8), cy - 18, String(Math.round(d)), heavy ? '#ffd98a' : '#fff6d8', heavy ? 21 : 15);
    AudioSys.sfx.hit(heavy);
  },

  onBossBlocked(b) {
    FX.burst(b.x, b.centerY, 6, { s0: 40, s1: 130, l0: 0.15, l1: 0.35, z0: 1.5, z1: 3, cols: ['#b06cff', '#ff5a7a'], add: true, drag: 3 });
    if (this.t - this.blockT > 0.25) {
      this.blockT = this.t;
      FX.text(b.x + rand(-20, 20), b.centerY - 50, '暗幕', '#d7b4ff', 15);
      AudioSys.sfx.block();
    }
  },

  onEnemyKilled(e) {
    Save.stats.kills++;
    const cy = e.y - e.oy;
    FX.burst(e.x, cy, e.type === 'blob' ? 26 : 18, { s0: 40, s1: 190, l0: 0.3, l1: 0.7, z0: 2, z1: 5, cols: ['#1c1334', '#2a1640', '#3a2a5a'], drag: 2.6, grav: 120 });
    FX.burst(e.x, cy, 12, { s0: 30, s1: 150, l0: 0.3, l1: 0.8, z0: 1.5, z1: 3, cols: ['#ffd98a', '#ffb24a'], add: true, drag: 2 });
    FX.ring(e.x, cy, 8, 60, '#ffd98a', 0.4, 3);
    AudioSys.sfx.kill();
    for (let i = 0; i < e.embers; i++) {
      this.pickups.push({ kind: 'ember', x: e.x + rand(-8, 8), y: cy + rand(-8, 8), vx: rand(-90, 90), vy: rand(-130, -30), t: rand(0, 6), value: 1 });
    }
    if (this.player.leech) this.player.heal(this.player.leech);
    if (e.group === 'train') {
      Save.flags.mothKills = (Save.flags.mothKills || 0) + 1;
      this.refreshQuest();
    } else if (e.group && e.group[0] === 'l' && !this.guardsAlive(e.group)) {
      UI.toast('缠影已散 · 可以点灯了', '#ffe2a0');
      AudioSys.sfx.quest();
    }
  },

  onBossDead(b) {
    this.hitstop = 0.22;
    this.shake = 18;
    AudioSys.sfx.shatter();
    AudioSys.setMode('night');
    FX.ring(b.x, b.centerY, 20, 380, '#ffd98a', 1.1, 8);
    FX.ring(b.x, b.centerY, 20, 240, '#ffffff', 0.8, 5);
    FX.burst(b.x, b.centerY, 70, { s0: 60, s1: 320, l0: 0.5, l1: 1.4, z0: 2, z1: 5, cols: ['#ffd98a', '#ffb24a', '#fff6d8', '#b06cff'], add: true, drag: 1.6, grav: -20 });
    this.shots.length = 0;
    for (const e of this.enemies) {
      if (e.summoned && !e.dead) {
        e.dead = true;
        FX.burst(e.x, e.y - 22, 10, { s0: 30, s1: 120, l0: 0.3, l1: 0.6, z0: 2, z1: 4, cols: ['#1c1334', '#3a2a5a'], drag: 2.5 });
      }
    }
    for (let i = 0; i < b.embers; i++) {
      this.pickups.push({ kind: 'ember', x: b.x + rand(-30, 30), y: b.centerY + rand(-20, 20), vx: rand(-160, 160), vy: rand(-200, -40), t: rand(0, 6), value: 1 });
    }
    Save.flags.bossDead = true;
    this.bossActive = false;
    this.mapCard = { name: '蚀灯蛾后', sub: '已被驱散', t: 0 };
    this.refreshQuest();
  },

  onPlayerHurt(d) {
    const p = this.player;
    this.shake = Math.max(this.shake, 9);
    this.hitstop = Math.max(this.hitstop, 0.06);
    FX.burst(p.x, p.y - 14, 14, { s0: 50, s1: 200, l0: 0.2, l1: 0.5, z0: 1.5, z1: 3.5, cols: ['#ff5a4a', '#ffb24a', '#fff6d8'], add: true, drag: 2.5 });
    FX.text(p.x, p.y - 44, '-' + d, '#ff7a6a', 18);
    AudioSys.sfx.hurt();
  },

  onPlayerDead() {
    if (this.state === 'dead') return;
    Save.stats.deaths++;
    this.setState('dead');
    this.dlg = null;
    this.lvOpts = null;
    this.levelUps.length = 0;
    AudioSys.sfx.death();
    AudioSys.setMode('none');
    const p = this.player;
    FX.burst(p.x, p.y - 14, 30, { s0: 20, s1: 120, l0: 0.5, l1: 1.4, z0: 1.5, z1: 4, cols: ['#ffb24a', '#ff7a2f', '#ffd98a'], add: true, drag: 1.5, grav: -40 });
  },

  respawn() {
    const c = Save.checkpoint, p = this.player;
    p.dead = false;
    p.oil = p.maxOil;
    p.invuln = 1.6;
    p.kbx = p.kby = 0;
    p.swingT = -1;
    this.shots.length = 0;
    if (c && c.map !== World.id) {
      this.enterMap(c.map, c.spawnKey || 'default', true);
      return;
    }
    if (c) {
      p.x = c.x;
      p.y = c.y;
    }
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.summoned) {
        e.dead = true;
        continue;
      }
      e.aggro = false;
      e.x = e.homeX;
      e.y = e.homeY;
      e.kbx = e.kby = 0;
      if (e.type === 'boss') {
        e.resetFight();
        const n = pillarsLit();
        e.pillars = n;
        if (n >= 3) e.veil = false;
      }
    }
    this.bossActive = false;
    AudioSys.setMode(World.def.music);
    if (this.cat) {
      this.cat.x = p.x - 22;
      this.cat.y = p.y + 8;
    }
    this.cam.x = clamp(p.x - W / 2, 0, Math.max(0, World.pxW - W));
    this.cam.y = clamp(p.y - 16 - H / 2, 0, Math.max(0, World.pxH - H));
    this.setState('play');
    UI.toast('在上一盏亮着的灯下醒来', '#ffe2a0');
  },

  onLanternLit(L) {
    if (L.lit) return;
    L.lit = true;
    Save.lanterns[L.id] = true;
    const p = this.player;
    Save.checkpoint = { map: World.id, x: p.x, y: p.y, spawnKey: 'default' };
    p.oil = p.maxOil;
    AudioSys.sfx.lantern();
    const lp = lanternLightPos(L);
    FX.ring(lp.x, lp.y, 10, 270, '#ffd98a', 0.9, 6);
    FX.ring(lp.x, lp.y, 10, 150, '#ffffff', 0.6, 3);
    FX.burst(lp.x, lp.y, 46, { s0: 30, s1: 210, l0: 0.5, l1: 1.3, z0: 1.5, z1: 4, cols: ['#ffd98a', '#ffb24a', '#fff6d8'], add: true, drag: 1.6, grav: -30 });
    this.shake = Math.max(this.shake, 6);
    this.flashScreen = 0.3;

    if (L.id === 'v1') {
      Save.flags.villageLit = true;
      if (World.openGate('villageGate')) {
        AudioSys.sfx.gate();
        UI.toast('村口灯柱亮了 · 雾墙消散', '#ffe2a0');
      }
    } else if (L.id[0] === 'm') {
      const n = mistLit();
      UI.toast('长明灯已点亮 (' + n + '/3)', '#ffe2a0');
      if (n >= 3 && World.openGate('mistGate')) {
        AudioSys.sfx.gate();
        UI.toast('北岭的雾墙散了 · 灯塔就在前方', '#ffe2a0');
      }
    } else if (L.kind === 'pillar') {
      const n = pillarsLit(), b = this.bossRef;
      if (b && !b.dead) {
        b.onPillarLit(n);
        this.beams.push({ x1: lp.x, y1: lp.y, life: 0.7, max: 0.7 });
        this.shake = Math.max(this.shake, n >= 3 ? 16 : 8);
        if (n >= 3) {
          AudioSys.sfx.shatter();
          FX.ring(b.x, b.centerY, 30, 320, '#ffd98a', 1, 8);
          FX.burst(b.x, b.centerY, 60, { s0: 80, s1: 320, l0: 0.4, l1: 1.1, z0: 2, z1: 5, cols: ['#b06cff', '#ffd98a', '#ffffff'], add: true, drag: 1.8 });
          Save.flags.bossPhase2 = true;
          UI.toast('暗幕破碎！趁现在攻击蛾后', '#ffe2a0');
        } else UI.toast('灯柱亮起 (' + n + '/3) · 暗幕出现了裂痕', '#ffe2a0');
      }
    }
    this.refreshQuest();
  },

  guardsAlive(group) {
    for (const e of this.enemies) if (!e.dead && e.group === group) return true;
    return false;
  },

  spawnTrainMoths() {
    World.def.enemies.forEach((e, i) => {
      if (e.group !== 'train') return;
      const eid = 'village:' + i;
      if (Save.dead[eid] || this.enemies.some((q) => q.id === eid)) return;
      const en = new Enemy(e.type, (e.x + 1) * TS, (e.y + 1) * TS, eid, e.group);
      this.enemies.push(en);
      FX.burst(en.x, en.y - 22, 16, { s0: 20, s1: 110, l0: 0.4, l1: 0.8, z0: 2, z1: 5, cols: ['#1c1334', '#3a2a5a'], drag: 2 });
    });
  },

  joinCat() {
    const i = this.npcs.findIndex((n) => n.id === 'cat');
    if (i >= 0) this.npcs.splice(i, 1);
    World.npcTiles = World.npcTiles.filter((n) => n[2] !== 'cat');
    World.rebuildSolid();
    this.spawnCat();
    AudioSys.sfx.meow();
    UI.toast('芝麻跟上了你 · 它会带你去找附近没点亮的灯', '#ffe2a0');
  },

  spawnCat() {
    const p = this.player;
    // 切地图 / 复活会重新生成猫，但冷却必须继承 —— 否则玩家每换一次地图就能再摸一次
    const prev = this.cat || {};
    this.cat = {
      x: p.x - 24, y: p.y + 8, hw: 6, hh: 5, dir: 1, walk: 0, moving: false,
      bubble: 0, bubbleKind: 'lamp', stuck: 0,
      // 叼余烬
      mode: 'follow', target: null, carry: null,
      // 扑击
      pounceCd: Math.max(prev.pounceCd || 0, 1.5), pounceT: 0, pvx: 0, pvy: 0,
      // 领路（跑向没点亮的灯）：冷却同样不随重新生成重置
      guideCd: prev.guideCd || 0, guideT: 0, guideStuck: 0, arrived: false,
      // 摸猫冷却与「找灯加成」剩余时间（都不随重新生成重置）
      petCd: prev.petCd || 0,
      boostT: prev.boostT || 0,
    };
  },

  findUnlitLantern(x, y, r) {
    let best = null, bd = r;
    for (const l of World.lanterns) {
      if (l.lit) continue;
      const d = dist(x, y, l.x, l.y);
      if (d < bd) {
        bd = d;
        best = l;
      }
    }
    return best;
  },

  /* ---------------- 交互 ---------------- */
  findInteract() {
    const p = this.player;
    let best = null, bd = 1e9;
    const consider = (x, y, r, obj) => {
      const d = dist(p.x, p.y, x, y);
      if (d < r && d < bd) {
        bd = d;
        best = obj;
      }
    };
    for (const l of World.lanterns) {
      if (l.lit) continue;
      consider(l.x, l.y, 50, { type: 'lantern', L: l, label: l.kind === 'pillar' ? '点亮灯柱' : '点灯', x: l.x, y: l.y - (l.kind === 'post' ? 58 : l.kind === 'stone' ? 76 : 92) });
    }
    for (const n of this.npcs) consider(n.x, n.y, 52, { type: 'npc', n, label: '交谈', x: n.x, y: n.y - 56 });
    for (const s of World.signs) consider(s.x, s.y, 44, { type: 'sign', s, label: '查看', x: s.x, y: s.y - 46 });
    if (World.def.core && Save.flags.bossDead && !Save.flags.coreLit) {
      const c = this.corePos();
      consider(c.x, c.y, 64, { type: 'core', label: '点亮长明灯塔', x: c.x, y: c.y - 46 });
    }
    // 猫排在最后：只有身边没有灯 / NPC / 招牌 / 灯塔可交互时才轮到「摸猫」
    if (!best && this.cat && this.cat.petCd <= 0 && this.cat.mode === 'follow') {
      consider(this.cat.x, this.cat.y, 34, { type: 'cat', label: '摸摸芝麻', x: this.cat.x, y: this.cat.y - 30 });
    }
    return best;
  },

  doInteract(it) {
    if (it.type === 'npc') this.startDialogue(SAY[it.n.id]());
    else if (it.type === 'sign') this.startDialogue({ lines: [L('sign', it.s.text)] });
    else if (it.type === 'lantern') {
      const l = it.L;
      if (l.guard && this.guardsAlive(l.guard)) {
        AudioSys.sfx.denie();
        UI.toast('灯柱被黑影缠住了——先赶走缠着它的东西', '#ff8a7a');
        const lp = lanternLightPos(l);
        FX.burst(lp.x, lp.y, 14, { s0: 20, s1: 90, l0: 0.3, l1: 0.7, z0: 3, z1: 7, cols: ['#1c1334', '#3a2a5a', '#b06cff'], drag: 2 });
        return;
      }
      this.player.channel = { L: l, t: 0, dur: l.kind === 'pillar' ? 0.9 : 0.5 };
      AudioSys.sfx.select();
    } else if (it.type === 'core') this.startCutscene();
    else if (it.type === 'cat') {
      const c = this.cat;
      // 摸猫不回血：灯油就是生命值，给回血等于把猫变成奶妈，战斗难度就没了。
      // 改成不碰战斗数值的事 —— 猫高兴了，接下来 30 秒更卖力地帮你找没点亮的灯。
      c.petCd = 20;
      c.boostT = 30;
      c.bubble = 1.5;
      c.bubbleKind = 'heart';
      AudioSys.sfx.meow();
      FX.burst(c.x, c.y - 16, 10, { s0: 20, s1: 80, l0: 0.3, l1: 0.7, z0: 1, z1: 4, cols: ['#ff9ab4', '#ffe2a0'], add: true, drag: 2 });
      UI.toast('芝麻蹭了蹭你 · 接下来 30 秒它会更卖力地帮你找灯', '#ffe2a0');
    }
  },

  /* ---------------- 结局演出 ---------------- */
  startCutscene() {
    Save.flags.coreLit = true;
    this.csLit = false;
    this.setState('cutscene');
    this.player.faceX = 0;
    this.player.faceY = -1;
    this.player.moving = false;
    AudioSys.sfx.select();
  },

  updateCutscene(dt) {
    const p = this.player, st = this.st;
    const lh = World.lighthouse;
    const lx = lh.x + (lh.w * TS) / 2, ly = lh.y + 35;
    const lp = playerLightPos(p);
    if (st < 1.3) {
      for (let i = 0; i < 3; i++) {
        const k = Math.random();
        FX.spawn({
          x: lerp(lp.x, lx, k) + rand(-4, 4), y: lerp(lp.y, ly + 180, k) + rand(-4, 4), vx: rand(-10, 10), vy: rand(-30, -10),
          life: rand(0.3, 0.7), max: 0.7, size: rand(1.5, 3.5), color: '#ffe2a0', add: true, grav: 0, drag: 1, type: 'dot', grow: 0,
        });
      }
    }
    if (st >= 1.3 && !this.csLit) {
      this.csLit = true;
      Save.lanterns.core = true;
      AudioSys.sfx.dawn();
      AudioSys.setMode('dawn');
      this.shake = 14;
      this.flashScreen = 0.6;
      FX.ring(lx, ly, 20, 520, '#fff6d8', 1.4, 9);
      FX.ring(lx, ly, 20, 320, '#ffd98a', 1, 6);
      FX.burst(lx, ly, 90, { s0: 60, s1: 360, l0: 0.6, l1: 1.8, z0: 2, z1: 5, cols: ['#fff6d8', '#ffd98a', '#ffb24a'], add: true, drag: 1.4, grav: -20 });
    }
    if (st > 1.3) {
      this.dawn = clamp((st - 1.3) / 3, 0, 1);
      this.ambientK = 1 - this.dawn;
    }
    if (st > 6.4) this.setState('ending');
  },

  /* ---------------- 主更新 ---------------- */
  update(dt) {
    this.t += dt;
    this.st += dt;
    ART.t = this.t;
    AudioSys.update();
    if (Input.act('mute')) UI.toast(AudioSys.toggleMute() ? '已静音' : '声音已开启');
    UI.update(dt);
    this.updateFade(dt);

    switch (this.state) {
      case 'title':
        if (Input.hit('KeyT')) {
          const order = Object.keys(STYLE.label).filter((k) => STYLE_IMPL[k]);
          const next = order[(order.indexOf(STYLE.name) + 1) % order.length];
          setStyle(next);
          AudioSys.unlock();
          AudioSys.sfx.select();
          UI.toast('美术方案 · ' + STYLE.label[next], '#ffe2a0');
        }
        if (this.st > 0.6 && (Input.act('talk') || Input.act('attack') || Input.mouse.clicked)) {
          AudioSys.unlock();
          AudioSys.sfx.confirm();
          AudioSys.setMode('night');
          this.startNew();
        }
        break;
      case 'intro':
        if (this.st > 7.6 || (this.st > 0.5 && (Input.act('talk') || Input.act('attack') || Input.mouse.clicked))) this.beginPlay();
        break;
      case 'play':
        this.updatePlay(dt);
        break;
      case 'dialogue':
        FX.update(dt);
        this.updateDialogue(dt);
        break;
      case 'levelup':
        FX.update(dt);
        this.updateLevelUp();
        break;
      case 'paused':
        if (Input.act('pause') || Input.act('talk')) this.setState('play');
        break;
      case 'dead':
        FX.update(dt);
        if (this.st > 2.4) this.respawn();
        break;
      case 'cutscene':
        FX.update(dt);
        this.updateCutscene(dt);
        break;
      case 'ending':
        if (this.st > 2.5 && (Input.act('talk') || Input.act('attack') || Input.mouse.clicked)) {
          AudioSys.sfx.confirm();
          AudioSys.setMode('title');
          this.setState('title');
        }
        break;
      default:
        break;
    }
    this.shake *= Math.pow(0.0006, dt);
    if (this.shake < 0.2) this.shake = 0;
    this.flashScreen = Math.max(0, this.flashScreen - dt * 1.4);
  },

  updatePlay(dt) {
    if (Input.act('pause')) {
      this.setState('paused');
      return;
    }
    if (this.levelUps.length) {
      this.openLevelUp();
      return;
    }
    if (this.hitstop > 0) {
      this.hitstop -= dt;
      FX.update(dt);
      return;
    }
    Save.stats.time += dt;
    const p = this.player;
    p.update(dt);
    FX.update(dt);

    // 敌人
    const es = this.enemies;
    for (let i = es.length - 1; i >= 0; i--) {
      const e = es[i];
      e.update(dt);
      if (e.dead && !(e.type === 'boss' && e.st < 1.4)) es.splice(i, 1);
    }
    for (let i = 0; i < es.length; i++) {
      const a = es[i];
      if (a.dead || a.type === 'spitter' || a.type === 'boss') continue;
      for (let j = i + 1; j < es.length; j++) {
        const b = es[j];
        if (b.dead || b.type === 'spitter' || b.type === 'boss') continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d < 24 && d > 0.01) {
          const push = (24 - d) * 0.5;
          World.move(a, (-dx / d) * push, (-dy / d) * push);
          World.move(b, (dx / d) * push, (dy / d) * push);
        }
      }
    }

    // 弹幕
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (Math.random() < dt * 34) {
        FX.spawn({ x: s.x, y: s.y, vx: rand(-10, 10), vy: rand(-10, 10), life: 0.3, max: 0.3, size: s.r * 0.55, color: '#ff5a7a', add: true, grav: 0, drag: 1, type: 'dot', grow: -6 });
      }
      if (s.dead || s.life <= 0 || World.solidAt(s.x, s.y)) {
        FX.burst(s.x, s.y, 6, { s0: 20, s1: 90, l0: 0.15, l1: 0.35, z0: 1.5, z1: 3, cols: ['#ff5a7a', '#b06cff'], add: true, drag: 3 });
        this.shots.splice(i, 1);
        continue;
      }
      if (!p.dead && dist(s.x, s.y, p.x, p.y - 14) < s.r + 9) {
        if (p.hurt(s.dmg, s.x, s.y)) {
          FX.burst(s.x, s.y, 8, { s0: 30, s1: 120, l0: 0.15, l1: 0.35, z0: 1.5, z1: 3, cols: ['#ff5a7a', '#b06cff'], add: true, drag: 3 });
          this.shots.splice(i, 1);
        }
      }
    }

    // 拾取
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const k = this.pickups[i];
      k.t += dt;
      if (k.carried) {
        // 被猫叼着：跟着猫嘴走，不参与物理与拾取判定
        const c = this.cat;
        if (c && c.carry === k) {
          k.x = c.x + c.dir * 7;
          k.y = c.y - 15;
        } else k.carried = false;
        continue;
      }
      if (k.kind === 'ember') {
        const dx = p.x - k.x, dy = p.y - 14 - k.y, d = Math.hypot(dx, dy) || 1;
        if (d < p.magnetR) {
          const sp = 240 + (p.magnetR - d) * 3.5;
          k.vx = lerp(k.vx, (dx / d) * sp, 0.22);
          k.vy = lerp(k.vy, (dy / d) * sp, 0.22);
        } else {
          k.vx *= Math.pow(0.02, dt);
          k.vy = k.vy * Math.pow(0.05, dt) + 160 * dt;
        }
        k.x += k.vx * dt;
        k.y += k.vy * dt;
        if (d < 15 && !p.dead) {
          p.addXp(k.value * p.emberMul);
          p.heal(1.2);
          AudioSys.sfx.pickup();
          FX.burst(k.x, k.y, 3, { s0: 20, s1: 70, l0: 0.15, l1: 0.3, z0: 1, z1: 2, cols: ['#ffe2a0'], add: true, drag: 3 });
          this.pickups.splice(i, 1);
        }
      } else if (!p.dead && dist(p.x, p.y - 10, k.x, k.y - 8) < 26) {
        Save.wickTaken[k.id] = true;
        Save.stats.wicks++;
        AudioSys.sfx.quest();
        FX.ring(k.x, k.y - 12, 6, 90, '#ffe2a0', 0.5, 4);
        FX.burst(k.x, k.y - 12, 20, { s0: 30, s1: 140, l0: 0.3, l1: 0.8, z0: 1.5, z1: 3, cols: ['#ffe2a0', '#fff6d8'], add: true, drag: 2 });
        UI.toast('捡到「旅人的灯芯」(' + Save.stats.wicks + '/3)', '#ffe2a0');
        if (Save.stats.wicks >= 3) UI.toast('三根灯芯凑齐了 · 回林口找旅人', '#a8dcd4');
        this.pickups.splice(i, 1);
      }
    }

    for (const n of this.npcs) n.update(dt);
    if (this.cat) this.updateCat(dt);

    // 雾墙消散
    for (const g of World.gates) {
      const target = g.open ? 0 : 1;
      if (g.alpha === target) continue;
      g.alpha = approach(g.alpha, target, dt * 0.9);
      if (Math.random() < dt * 40) {
        const tl = g.tiles[(Math.random() * g.tiles.length) | 0];
        FX.spawn({
          x: tl[0] * TS + rand(0, TS), y: tl[1] * TS + rand(0, TS), vx: rand(-20, 20), vy: rand(-70, -20),
          life: rand(0.5, 1), max: 1, size: rand(5, 11), color: '#5a2a8a', add: false, grav: 0, drag: 1, type: 'soft', grow: -6,
        });
      }
    }

    // 亮灯飘火
    for (const l of World.lanterns) {
      if (!l.lit || Math.random() > dt * 5) continue;
      const lp = lanternLightPos(l);
      FX.spawn({ x: lp.x + rand(-8, 8), y: lp.y + rand(-6, 6), vx: rand(-6, 6), vy: rand(-34, -14), life: rand(0.6, 1.3), max: 1.3, size: rand(1, 2.2), color: '#ffd98a', add: true, grav: 0, drag: 0.4, type: 'dot', grow: 0 });
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }

    // Boss
    const b = this.bossRef, A = World.def.arena;
    if (b && !b.dead && A) {
      const ax = (A.x + 1) * TS, ay = (A.y + 1) * TS, rx = A.r * TS, ry = A.r * TS * 0.62;
      if (!this.bossActive && p.y < ay + ry * 0.5) {
        this.bossActive = true;
        b.wake();
        AudioSys.setMode('boss');
        this.mapCard = { name: '蚀灯蛾后', sub: '吞灯之蛾 · 暗幕不破不可伤', t: 0 };
        this.refreshQuest(true);
      }
      if (this.bossActive) {
        const dx = (p.x - ax) / rx, dy = (p.y - ay) / ry, m = Math.hypot(dx, dy);
        if (m > 1) {
          p.x = ax + (dx / m) * rx;
          p.y = ay + (dy / m) * ry;
        }
      }
    }

    // 交互
    if (!p.dead) {
      const it = this.findInteract();
      this.interact = it;
      if (it && Input.act('talk')) this.doInteract(it);
    }

    // 出口
    if (this.state === 'play') {
      const tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS);
      for (const ex of World.exits) {
        for (const tl of ex.tiles) {
          if (tl[0] === tx && tl[1] === ty) {
            AudioSys.sfx.select();
            this.enterMap(ex.to, ex.toSpawn, true);
            return;
          }
        }
      }
    }

    // 镜头
    const k = 1 - Math.pow(0.0006, dt);
    const tx2 = clamp(p.x - W / 2 + p.faceX * 24, 0, Math.max(0, World.pxW - W));
    const ty2 = clamp(p.y - 18 - H / 2 + p.faceY * 16, 0, Math.max(0, World.pxH - H));
    this.cam.x = lerp(this.cam.x, tx2, k);
    this.cam.y = lerp(this.cam.y, ty2, k);
  },

  /* 猫能找到的最值得叼的余烬：
   * - 太近（玩家磁吸范围内）留给玩家自己吸
   * - 太远猫跑过去玩家也看不到，不值得
   * 在这两者之间挑离猫最近的一个 */
  findEmberForCat() {
    const c = this.cat, p = this.player;
    let best = null, bd = 440;
    for (const k of this.pickups) {
      if (k.kind !== 'ember' || k.carried) continue;
      const dp = Math.hypot(p.x - k.x, p.y - 14 - k.y);
      if (dp < p.magnetR + 24 || dp > 460) continue;
      const d = dist(c.x, c.y, k.x, k.y);
      if (d < bd) { bd = d; best = k; }
    }
    return best;
  },

  /* 猫能扑的最近敌人 */
  findPounceTarget() {
    const c = this.cat;
    let best = null, bd = 132;
    for (const e of this.enemies) {
      if (e.dead) continue;
      const d = dist(c.x, c.y, e.x, e.y - e.oy);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  },

  updateCat(dt) {
    const c = this.cat, p = this.player;
    c.bubble = Math.max(0, c.bubble - dt);
    c.pounceCd = Math.max(0, c.pounceCd - dt);
    c.petCd = Math.max(0, c.petCd - dt);
    c.boostT = Math.max(0, (c.boostT || 0) - dt);
    c.guideCd = Math.max(0, (c.guideCd || 0) - dt);
    const dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy);

    // 离得太远直接跟上来（叼着东西时也一样，不然会丢）
    if (d > 340 && c.mode !== 'pounce') {
      c.x = p.x - p.faceX * 24;
      c.y = p.y - p.faceY * 18;
      if (c.carry) { c.carry.carried = false; c.carry = null; c.mode = 'follow'; }
      if (c.mode === 'guide') { c.mode = 'follow'; c.target = null; c.guideCd = 12; }
    }

    /* ---------- 领路：跑向没点亮的灯，在灯旁停下 ----------
     * 原来这里是「原地对着灯冒感叹号」：气泡间隔 1.5s、持续 1.8s，等于 100% 时间都在显示，
     * 而且这个分支直接 return，猫会停在原地不跟随 —— 玩家看到的是一只顶着符号不动的猫，
     * 既抢注意力又看不懂。改成一次性的行为：跑过去、停在灯旁、叫一声。
     * 玩家看到猫往哪儿跑就知道灯在哪儿，不需要解码任何图标。 */
    if (c.mode === 'guide') {
      const L = c.target;
      if (!L || L.lit || c.guideT <= 0 || d > 300) {
        c.mode = 'follow';
        c.target = null;
        c.guideCd = 12;
      } else {
        c.guideT -= dt;
        // 灯所在的那一格是实心的，瞄格子中心，猫会停在紧挨着灯的任意一侧
        const gx = L.tx * TS + TS / 2, gy = L.ty * TS + TS / 2;
        const lx = gx - c.x, ly = gy - c.y, ld = Math.hypot(lx, ly) || 1;
        if (ld > 36) {
          const sp = Math.min(260, 120 + ld * 1.4);
          const ox = c.x, oy = c.y;
          World.move(c, (lx / ld) * sp * dt, (ly / ld) * sp * dt);
          c.moving = true;
          c.walk += dt * 22;
          if (Math.abs(lx) > 3) c.dir = lx > 0 ? 1 : -1;
          // 走不动（被地形挡住）就别硬撑，直接收工
          if (dist(ox, oy, c.x, c.y) < 0.3) c.guideStuck += dt;
          else c.guideStuck = 0;
          if (c.guideStuck > 1.2) { c.mode = 'follow'; c.target = null; c.guideCd = 12; }
        } else {
          // 到灯旁：停下、面向灯，只在刚到的那一下叫一声（气泡不再常驻）
          if (!c.arrived) {
            c.arrived = true;
            c.bubble = 1.2;
            c.bubbleKind = 'lamp';
            AudioSys.sfx.meow();
          }
          c.moving = false;
          if (Math.abs(lx) > 3) c.dir = lx > 0 ? 1 : -1;
          // 玩家走近了就回去接着跟
          if (d < 90) { c.mode = 'follow'; c.target = null; c.guideCd = 10; }
        }
        return;
      }
    }

    /* ---------- 扑击：优先级最高 ---------- */
    if (c.mode === 'pounce') {
      c.pounceT -= dt;
      World.move(c, c.pvx * dt, c.pvy * dt);
      c.moving = true;
      c.walk += dt * 30;
      for (const e of this.enemies) {
        if (e.dead) continue;
        if (dist(c.x, c.y, e.x, e.y - e.oy) < e.r + 12) {
          e.damage(6, c.x, c.y, false);
          AudioSys.sfx.hit(false);
          FX.burst(c.x, c.y - 10, 8, { s0: 40, s1: 120, l0: 0.15, l1: 0.35, z0: 1, z1: 3, cols: ['#fff6d8', '#ffe2a0'], add: true, drag: 3 });
          // 扑完弹开
          c.pvx = -c.pvx * 0.35;
          c.pvy = -c.pvy * 0.35;
          c.pounceT = Math.min(c.pounceT, 0.08);
          c.pounceCd = 2.6;
          break;
        }
      }
      if (c.pounceT <= 0) {
        c.mode = 'follow';
        if (c.pounceCd < 1.2) c.pounceCd = 1.2;
      }
      return;
    }

    /* ---------- 叼余烬 ---------- */
    if (c.mode === 'fetch') {
      const k = c.target;
      // 目标被玩家吸走了 / 消失了 → 放弃
      if (!k || !this.pickups.includes(k) || k.carried || k.collected) {
        c.mode = 'follow';
        c.target = null;
      } else {
        const ex = k.x - c.x, ey = k.y - c.y, ed = Math.hypot(ex, ey) || 1;
        const sp = Math.min(300, 150 + ed * 1.5);
        World.move(c, (ex / ed) * sp * dt, (ey / ed) * sp * dt);
        c.moving = true;
        c.walk += dt * 22;
        if (Math.abs(ex) > 3) c.dir = ex > 0 ? 1 : -1;
        if (ed < 18) {
          k.carried = true;
          k.vx = 0;
          k.vy = 0;
          c.carry = k;
          c.target = null;
          c.mode = 'return';
          AudioSys.sfx.pickup();
        }
        return;
      }
    }
    if (c.mode === 'return') {
      const k = c.carry;
      if (!k || !this.pickups.includes(k)) {
        c.carry = null;
        c.mode = 'follow';
      } else {
        const sp = Math.min(280, 130 + d * 1.5);
        if (d > 34) {
          World.move(c, (dx / d) * sp * dt, (dy / d) * sp * dt);
          c.moving = true;
          c.walk += dt * 22;
          if (Math.abs(dx) > 3) c.dir = dx > 0 ? 1 : -1;
        } else {
          // 到手：放下，让玩家的磁吸把它收走
          k.carried = false;
          k.x = c.x + c.dir * 10;
          k.y = c.y - 6;
          k.vx = c.dir * 40;
          k.vy = -40;
          c.carry = null;
          c.mode = 'follow';
          c.bubble = 1.1;
          c.bubbleKind = 'ember';
          AudioSys.sfx.meow();
        }
        return;
      }
    }

    /* ---------- 找活干：先扑击，再叼余烬，最后才去领路 ----------
     * 领路排在最后：它只是「灯在那边」的提示，而扑击和叼余烬是猫真正在做事。
     * 原实现把提示放在最前面并且直接 return，猫一有没点亮的灯就什么都不干了。 */
    if (c.pounceCd <= 0 && !p.dead && this.state === 'play') {
      const e = this.findPounceTarget();
      if (e) {
        const ex = e.x - c.x, ey = e.y - e.oy - c.y, ed = Math.hypot(ex, ey) || 1;
        c.mode = 'pounce';
        c.pounceT = 0.3;
        c.pvx = (ex / ed) * 430;
        c.pvy = (ey / ed) * 430;
        if (Math.abs(ex) > 3) c.dir = ex > 0 ? 1 : -1;
        AudioSys.sfx.swing(false);
        return;
      }
    }
    if (!p.dead && this.state === 'play') {
      const k = this.findEmberForCat();
      if (k) {
        c.mode = 'fetch';
        c.target = k;
        return;
      }
    }
    // 领路：刚被摸过的话找得更远（210 → 400）
    if (c.guideCd <= 0 && !p.channel && !p.dead && this.state === 'play') {
      const hint = this.findUnlitLantern(c.x, c.y, c.boostT > 0 ? 400 : 210);
      if (hint) {
        c.mode = 'guide';
        c.target = hint;
        c.guideT = 9;
        c.guideStuck = 0;
        c.arrived = false;
        return;
      }
    }

    /* ---------- 默认：跟着走 ---------- */
    if (d > 46) {
      const sp = Math.min(200, 70 + d * 1.3);
      const ox = c.x, oy = c.y;
      World.move(c, (dx / d) * sp * dt, (dy / d) * sp * dt);
      c.moving = true;
      c.walk += dt * 15;
      if (Math.abs(dx) > 3) c.dir = dx > 0 ? 1 : -1;
      if (dist(ox, oy, c.x, c.y) < 0.3) c.stuck += dt;
      else c.stuck = 0;
      if (c.stuck > 1) {
        c.x = p.x - p.faceX * 22;
        c.y = p.y - p.faceY * 16;
        c.stuck = 0;
      }
    } else c.moving = false;
  },

  /* ---------------- 渲染 ---------------- */
  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    switch (this.state) {
      case 'boot':
        ctx.fillStyle = PAL.bg;
        ctx.fillRect(0, 0, W, H);
        break;
      case 'title':
        UI.drawTitle(ctx, this.t);
        break;
      case 'intro':
        UI.drawIntro(ctx, this.t);
        break;
      case 'ending':
        UI.drawEnding(ctx, this.t);
        break;
      default:
        this.renderWorld(ctx, this.t);
        this.drawOverlays(ctx);
        UI.drawToasts(ctx);
        break;
    }
    UI.drawFade(ctx);
    if (this.state !== 'boot') UI.drawGrain(ctx);
  },

  drawOverlays(ctx) {
    const t = this.t;
    switch (this.state) {
      case 'play':
        UI.drawHUD(ctx, t);
        UI.drawQuest(ctx, t);
        if (!(this.bossRef && this.bossActive && !this.bossRef.dead)) UI.drawControlsHint(ctx, t);
        if (this.bossRef && this.bossActive && !this.bossRef.dead) UI.drawBossBar(ctx, this.bossRef, t);
        UI.drawMapCard(ctx, t);
        break;
      case 'dialogue':
        UI.drawHUD(ctx, t);
        UI.drawQuest(ctx, t);
        UI.drawDialogue(ctx, t);
        break;
      case 'levelup':
        UI.drawHUD(ctx, t);
        UI.drawLevelUp(ctx, t);
        break;
      case 'paused':
        UI.drawPause(ctx, t);
        break;
      case 'dead':
        UI.drawDeath(ctx, t);
        break;
      case 'cutscene':
        UI.drawCutsceneText(ctx, t);
        break;
      default:
        break;
    }
  },

  renderWorld(ctx, t) {
    const p = this.player;
    const shx = this.shake > 0 ? rand(-1, 1) * this.shake : 0, shy = this.shake > 0 ? rand(-1, 1) * this.shake : 0;
    const camX = clamp(Math.round(this.cam.x + shx), 0, Math.max(0, World.pxW - W));
    const camY = clamp(Math.round(this.cam.y + shy), 0, Math.max(0, World.pxH - H));

    ctx.fillStyle = PAL.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.drawImage(World.ground, -camX, -camY);

    ctx.save();
    ctx.translate(-camX, -camY);
    drawWater(ctx, World.tiles, World.w, World.h, camX, camY, t);

    // 收集可绘制物并按 y 排序
    const list = this.drawList;
    list.length = 0;
    const x0 = camX - 90, x1 = camX + W + 90, y0 = camY - 160, y1 = camY + H + 130;
    const props = World.props;
    for (let i = 0; i < props.length; i++) {
      const pr = props[i];
      if (pr.x < x0 || pr.x > x1 || pr.sortY < y0 || pr.sortY > y1) continue;
      list.push(pr);
    }
    for (const l of World.lanterns) list.push({ kind: 'lantern', sortY: l.y, ref: l });
    for (const k of this.pickups) list.push({ kind: 'pickup', sortY: k.y, ref: k });
    for (const s of this.shots) list.push({ kind: 'shot', sortY: s.y + 40, ref: s });
    for (const e of this.enemies) list.push({ kind: 'enemy', sortY: e.y + (e.type === 'moth' ? 30 : 0), ref: e });
    for (const n of this.npcs) list.push({ kind: 'npc', sortY: n.y, ref: n });
    if (this.cat) list.push({ kind: 'cat', sortY: this.cat.y, ref: this.cat });
    if (this.state !== 'dead') list.push({ kind: 'player', sortY: p.y, ref: p });
    list.sort((a, b) => a.sortY - b.sortY);

    const houseLit = World.id === 'village' && !!Save.flags.villageLit;
    for (let i = 0; i < list.length; i++) {
      const o = list[i];
      switch (o.kind) {
        case 'pine':
          drawPine(ctx, o.x, o.y, o.s);
          break;
        case 'tree':
          drawRoundTree(ctx, o.x, o.y, o.s);
          break;
        case 'rock':
          drawRock(ctx, o.x, o.y, o.s);
          break;
        case 'fence':
          drawFence(ctx, o.x, o.y);
          break;
        case 'sign':
          drawSign(ctx, o.x, o.y);
          break;
        case 'house':
          drawHouse(ctx, o.x, o.y, o.w, o.h, houseLit, t);
          break;
        case 'well':
          drawWell(ctx, o.x, o.y, o.w, o.h);
          break;
        case 'lighthouse':
          drawLighthouse(ctx, o.x, o.y, !!Save.lanterns.core, t);
          break;
        case 'lantern':
          drawLantern(ctx, o.ref, t);
          break;
        case 'pickup':
          if (o.ref.kind === 'wick') drawWick(ctx, o.ref.x, o.ref.y, t);
          else drawEmber(ctx, o.ref.x, o.ref.y, t, 1);
          break;
        case 'shot': {
          const s = o.ref;
          ctx.fillStyle = '#1a0c24';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r + 1.5, 0, TAU);
          ctx.fill();
          ctx.fillStyle = s.kind === 'bolt' ? '#ff5a7a' : '#ff8a5a';
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 0.6, 0, TAU);
          ctx.fill();
          break;
        }
        case 'enemy':
          o.ref.draw(ctx, t);
          break;
        case 'npc':
          o.ref.draw(ctx, t);
          break;
        case 'cat':
          drawCat(ctx, o.ref.x, o.ref.y, t, o.ref);
          break;
        case 'player':
          o.ref.draw(ctx, t);
          break;
        default:
          break;
      }
    }

    // 俯冲预警线
    const b = this.bossRef;
    if (b && !b.dead && b.state === 'tele') {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const a = clamp(b.st / 0.75, 0, 1);
      ctx.strokeStyle = 'rgba(255,70,90,' + (0.25 + 0.5 * a) + ')';
      ctx.lineWidth = 6 + a * 10;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -t * 120;
      ctx.beginPath();
      ctx.moveTo(b.x, b.centerY);
      ctx.lineTo(b.x + b.dvx * 420, b.centerY + b.dvy * 420);
      ctx.stroke();
      ctx.restore();
    }

    for (const g of World.gates) drawGate(ctx, g, t);
    FX.drawPre(ctx, camX, camY);
    ctx.restore();

    if (World.def.fog) drawFog(ctx, camX, camY, t, World.def.fog);

    // ---- 光照 ----
    Light.clear();
    const fl = 1 + Math.sin(t * 11) * 0.015 + Math.sin(t * 23.7) * 0.01;
    if (!p.dead) {
      const lp = playerLightPos(p);
      Light.add(lp.x, lp.y, p.lightR * fl, 1, p.hasLantern ? '#ffb24a' : '#8a9ad8');
    }
    for (const l of World.lanterns) {
      const lp = lanternLightPos(l);
      if (l.lit) Light.add(lp.x, lp.y, (l.kind === 'pillar' ? 250 : 215) * fl, 1, '#ffb24a');
      else Light.add(lp.x, lp.y, 46, 0.55, '#7a8ae0');
    }
    for (const g of World.gates) {
      if (g.open) continue;
      for (const tl of g.tiles) Light.add(tl[0] * TS + 16, tl[1] * TS + 16, 50, 0.6 * g.alpha, '#8a4aff');
    }
    if (houseLit) {
      for (const pr of World.props) {
        if (pr.kind === 'house') Light.add(pr.x + (pr.w * TS) / 2, pr.y + pr.h * TS * 0.62, 74, 0.75, '#ffb24a');
      }
    }
    for (const n of this.npcs) Light.add(n.x, n.y - 20, 62, 0.6, '#8a9ad8');
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.type === 'boss') Light.add(e.x, e.centerY, 100, 0.75, e.veil ? '#b06cff' : '#ff7a6a');
      else if (e.aggro) Light.add(e.x, e.y - e.oy, 30, 0.5, '#ff5060');
    }
    for (const s of this.shots) Light.add(s.x, s.y, 40, 0.7, '#ff5a7a');
    for (const k of this.pickups) {
      if (k.kind === 'wick') Light.add(k.x, k.y - 12, 76, 0.9, '#ffd98a');
      else Light.add(k.x, k.y, 22, 0.7, '#ffb24a');
    }
    if (World.lighthouse) {
      const lh = World.lighthouse;
      const lx = lh.x + (lh.w * TS) / 2, ly = lh.y + 35;
      if (Save.lanterns.core) Light.add(lx, ly, 620, 1, '#ffd98a');
      else if (Save.flags.bossDead) Light.add(lx, ly + 190, 90, 0.8, '#ffd98a');
    }
    Light.render(ctx, camX, camY, World.def.ambient * this.ambientK);

    // ---- 光照后叠加 ----
    if (b && !b.dead) drawBossVeil(ctx, b.x - camX, b.centerY - camY, t, b.veilA);
    if (World.lighthouse && Save.lanterns.core) {
      const lh = World.lighthouse;
      drawLighthouseBeams(ctx, lh.x + (lh.w * TS) / 2 - camX, lh.y + 35 - camY, t, this.dawn || 1);
    }
    for (const bm of this.beams) {
      const a = bm.life / bm.max;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,224,150,' + a + ')';
      ctx.lineWidth = 4 + a * 14;
      ctx.beginPath();
      ctx.moveTo(bm.x1 - camX, bm.y1 - camY);
      ctx.lineTo(b.x - camX, b.centerY - camY);
      ctx.stroke();
      ctx.restore();
    }
    if (p.swingT >= 0) {
      drawSwing(ctx, p.x - camX, p.y - 14 - camY, p.swingAng, p.swingT / p.swingDur, p.range * (p.heavy ? 1.3 : 1), p.heavy ? 3.4 : 2.3, p.heavy, p.swingDir);
    }
    if (p.channel) {
      const lp = lanternLightPos(p.channel.L);
      const k = p.channel.t / p.channel.dur;
      ctx.strokeStyle = 'rgba(255,226,160,.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lp.x - camX, lp.y - camY, 22, -Math.PI / 2, -Math.PI / 2 + TAU * k);
      ctx.stroke();
    }
    FX.drawPost(ctx, camX, camY);

    if (this.cat && this.cat.bubble > 0) UI.drawCatBubble(ctx, this.cat.x - camX, this.cat.y - camY, t, this.cat.bubbleKind);
    if (this.interact && this.state === 'play' && !p.channel) {
      UI.drawPrompt(ctx, this.interact.x - camX, this.interact.y - camY, this.interact.label, t);
    }
    this.drawObjectiveArrow(ctx, camX, camY, t);

    // 暗角 / 低油警示 / 黎明
    const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.36, W / 2, H / 2, H * 0.9);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(2,3,10,.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
    if (p.oilRatio < 0.3 && !p.dead) {
      const a = (0.3 - p.oilRatio) / 0.3;
      const rg = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.85);
      rg.addColorStop(0, 'rgba(200,40,40,0)');
      rg.addColorStop(1, 'rgba(200,40,40,' + a * (0.3 + 0.15 * Math.sin(t * 6)) + ')');
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.dawn > 0) {
      const dg = ctx.createLinearGradient(0, 0, 0, H);
      dg.addColorStop(0, 'rgba(255,170,120,' + 0.16 * this.dawn + ')');
      dg.addColorStop(1, 'rgba(255,220,150,' + 0.3 * this.dawn + ')');
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, W, H);
    }
    if (this.flashScreen > 0) {
      ctx.fillStyle = 'rgba(255,244,214,' + this.flashScreen + ')';
      ctx.fillRect(0, 0, W, H);
    }
  },

  drawObjectiveArrow(ctx, camX, camY, t) {
    if (this.state !== 'play' || !this.quest || !this.quest.target) return;
    const tg = this.quest.target();
    if (!tg) return;
    const sx = tg.x - camX, sy = tg.y - camY;
    if (sx > 40 && sx < W - 40 && sy > 50 && sy < H - 60) return;
    const cx = W / 2, cy = H / 2;
    const ang = Math.atan2(sy - cy, sx - cx);
    const rx = W / 2 - 46, ry = H / 2 - 46;
    const k = Math.min(rx / Math.abs(Math.cos(ang) || 1e-6), ry / Math.abs(Math.sin(ang) || 1e-6));
    UI.drawArrow(ctx, cx + Math.cos(ang) * k, cy + Math.sin(ang) * k, ang, t);
  },
};

window.addEventListener('DOMContentLoaded', () => Game.boot());
