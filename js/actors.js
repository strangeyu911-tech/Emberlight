'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — actors.js
 * 提灯人 / NPC / 芝麻 / 敌人 / Boss
 * 核心设定：灯油就是生命，也决定你的光圈大小
 * ============================================================ */

class Actor {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.hw = 9;
    this.hh = 7;
    this.dead = false;
    this.seed = Math.random() * 100;
  }
}

/* ================= 提灯人 ================= */
class Player extends Actor {
  constructor() {
    super(0, 0);
    this.faceX = 0;
    this.faceY = 1;
    this.walk = 0;
    this.moving = false;
    this.perks = { oil: 0, dmg: 0, range: 0, swift: 0, leech: 0, magnet: 0, burst: 0, guard: 0 };
    this.reset();
  }

  reset() {
    this.oil = 100;
    this.level = 1;
    this.xp = 0;
    this.swingT = -1;
    this.swingDur = 0.2;
    this.swingAng = 0;
    this.swingDir = 1;
    this.combo = 0;
    this.comboT = 0;
    this.atkCd = 0;
    this.heavy = false;
    this.hitSet = new Set();
    this.dashT = 0;
    this.dashCd = 0;
    this.dashDX = 0;
    this.dashDY = 1;
    this.invuln = 0;
    this.kbx = 0;
    this.kby = 0;
    this.channel = null;
    this.hasLantern = false;
    this.dead = false;
    this.recalc();
    this.oil = this.maxOil;
  }

  recalc() {
    const p = this.perks;
    this.maxOil = 100 + 25 * p.oil + (Save.flags.wickGift ? 30 : 0);
    this.dmg = 10 * (1 + 0.3 * p.dmg);
    this.range = 50 * (1 + 0.16 * p.range);
    this.speed = 154 * (1 + 0.08 * p.swift);
    this.dashCdMax = 0.72 * Math.pow(0.78, p.swift) * (Save.flags.wickGift ? 0.85 : 1);
    this.leech = 3 * p.leech;
    this.magnetR = 100 * (1 + p.magnet);
    this.emberMul = 1 + 0.5 * p.magnet;
    this.armor = Math.max(0.4, 1 - 0.2 * p.guard);
  }

  get oilRatio() {
    return clamp(this.oil / this.maxOil, 0, 1);
  }

  get lightR() {
    const base = this.hasLantern ? 172 : 74;
    return base * (0.42 + 0.58 * this.oilRatio) * (1 + 0.06 * this.perks.range);
  }

  xpNeed() {
    return 5 + this.level * 4;
  }

  addXp(n) {
    this.xp += n;
    Save.stats.embers += n;
    while (this.level < 9 && this.xp >= this.xpNeed()) {
      this.xp -= this.xpNeed();
      this.level++;
      Game.queueLevelUp();
    }
    if (this.level >= 9) this.xp = 0;
  }

  heal(n) {
    this.oil = Math.min(this.maxOil, this.oil + n);
  }

  hurt(dmg, fx, fy) {
    if (this.dead || this.invuln > 0 || this.dashT > 0 || Game.state !== 'play' || Game.god) return false;
    const d = Math.max(1, Math.round(dmg * this.armor));
    this.oil -= d;
    this.invuln = 0.9;
    const a = Math.atan2(this.y - 12 - fy, this.x - fx);
    this.kbx = Math.cos(a) * 270;
    this.kby = Math.sin(a) * 270;
    if (this.channel) {
      this.channel = null;
      Game.toast('点灯被打断了！', '#ff8a7a');
    }
    Save.stats.hits++;
    Game.onPlayerHurt(d);
    if (this.oil <= 0) {
      this.oil = 0;
      this.dead = true;
      Game.onPlayerDead();
    }
    return true;
  }

  update(dt) {
    if (this.dead) return;
    this.invuln = Math.max(0, this.invuln - dt);
    this.dashCd = Math.max(0, this.dashCd - dt);
    this.atkCd = Math.max(0, this.atkCd - dt);
    this.comboT = Math.max(0, this.comboT - dt);

    if (this.kbx || this.kby) {
      World.move(this, this.kbx * dt, this.kby * dt);
      const k = Math.pow(0.0012, dt);
      this.kbx *= k;
      this.kby *= k;
      if (Math.abs(this.kbx) + Math.abs(this.kby) < 10) this.kbx = this.kby = 0;
    }

    if (this.channel) {
      this.channel.t += dt;
      this.moving = false;
      const L = this.channel.L;
      if (Math.random() < dt * 40) {
        const lp = lanternLightPos(L);
        FX.spawn({
          x: lp.x + rand(-10, 10), y: lp.y + rand(-6, 10), vx: rand(-8, 8), vy: rand(-50, -20),
          life: rand(0.4, 0.8), max: 0.8, size: rand(1.5, 3), color: '#ffd98a', add: true, grav: 0, drag: 0.5, type: 'dot', grow: 0,
        });
      }
      if (this.channel.t >= this.channel.dur) {
        this.channel = null;
        Game.onLanternLit(L);
      }
      return;
    }

    const ax = Input.axis();

    // 冲刺
    if (this.dashT > 0) {
      this.dashT -= dt;
      World.move(this, this.dashDX * 440 * dt, this.dashDY * 440 * dt);
      this.moving = true;
      for (let i = 0; i < 2; i++) {
        FX.spawn({
          x: this.x + rand(-6, 6), y: this.y - rand(4, 28), vx: -this.dashDX * 30, vy: -this.dashDY * 30,
          life: 0.28, max: 0.28, size: rand(4, 8), color: '#f3e6c9', add: false, grav: 0, drag: 1, type: 'soft', grow: -10,
        });
      }
      if (this.dashT <= 0) {
        this.invuln = Math.max(this.invuln, 0.1);
        if (this.perks.burst) Game.dashBurst(this.x, this.y - 12);
      }
      return;
    }
    if (Input.act('dash') && this.dashCd <= 0) {
      let dx = ax.x, dy = ax.y;
      if (!dx && !dy) {
        dx = this.faceX;
        dy = this.faceY;
      }
      const l = Math.hypot(dx, dy) || 1;
      this.dashDX = dx / l;
      this.dashDY = dy / l;
      this.dashT = 0.16;
      this.dashCd = this.dashCdMax;
      this.swingT = -1;
      this.faceX = dx / l;
      this.faceY = dy / l;
      AudioSys.sfx.dash();
      FX.burst(this.x, this.y - 4, 8, { s0: 20, s1: 70, l0: 0.25, l1: 0.45, z0: 2, z1: 4, cols: ['#c9b89a', '#8a7a6a'], drag: 3 });
      return;
    }

    // 挥灯
    if (this.swingT >= 0) {
      this.swingT += dt;
      const prog = this.swingT / this.swingDur;
      if (prog < 0.4) World.move(this, Math.cos(this.swingAng) * this.swingMove * dt, Math.sin(this.swingAng) * this.swingMove * dt);
      if (prog >= 0.15 && prog <= 0.8) this.swingHits();
      if (prog >= 1) this.swingT = -1;
    } else if (Input.act('attack') && this.atkCd <= 0) {
      this.startSwing();
    }

    // 移动
    let sp = this.speed;
    if (this.swingT >= 0) sp *= 0.35;
    if (ax.x || ax.y) {
      const l = Math.hypot(ax.x, ax.y);
      const mx = ax.x / l, my = ax.y / l;
      World.move(this, mx * sp * dt, my * sp * dt);
      if (this.swingT < 0) {
        this.faceX = mx;
        this.faceY = my;
      }
      this.moving = true;
      this.walk += dt * 11;
    } else {
      this.moving = false;
    }

    // 灯下回油
    if (this.oil < this.maxOil) {
      for (const L of World.lanterns) {
        if (!L.lit) continue;
        const lp = lanternLightPos(L);
        if (dist(this.x, this.y, lp.x, lp.y) < 150) {
          this.heal(dt * 6);
          break;
        }
      }
    }
  }

  startSwing() {
    if (this.comboT <= 0) this.combo = 0;
    const heavy = this.combo === 2;
    this.heavy = heavy;
    this.swingDur = heavy ? 0.3 : 0.2;
    this.swingT = 0;
    this.swingAng = Math.atan2(this.faceY, this.faceX);
    this.swingDir = this.combo % 2 === 0 ? 1 : -1;
    this.atkCd = heavy ? 0.36 : 0.23;
    this.comboT = 0.8;
    this.combo = (this.combo + 1) % 3;
    this.swingMove = heavy ? 170 : 90;
    this.hitSet.clear();
    AudioSys.sfx.swing(heavy);
  }

  swingHits() {
    const cx = this.x, cy = this.y - 14;
    const range = this.range * (this.heavy ? 1.3 : 1), arc = this.heavy ? 3.4 : 2.3;
    const dmg = this.dmg * (this.heavy ? 1.8 : 1);
    const inArc = (tx, ty, tr) => {
      const d = dist(cx, cy, tx, ty);
      if (d > range + tr) return false;
      if (d < 22) return true;
      return Math.abs(angDiff(this.swingAng, Math.atan2(ty - cy, tx - cx))) <= arc / 2;
    };
    const es = Game.enemies;
    for (let i = 0; i < es.length; i++) {
      const e = es[i];
      if (e.dead || this.hitSet.has(e)) continue;
      if (!inArc(e.x, e.y - e.oy, e.r)) continue;
      this.hitSet.add(e);
      e.damage(dmg, this.x, this.y, this.heavy);
    }
    const ss = Game.shots;
    for (let i = 0; i < ss.length; i++) {
      const s = ss[i];
      if (s.dead || this.hitSet.has(s)) continue;
      if (!inArc(s.x, s.y, s.r + 4)) continue;
      this.hitSet.add(s);
      s.dead = true;
      FX.burst(s.x, s.y, 8, { s0: 30, s1: 120, l0: 0.2, l1: 0.4, z0: 1.5, z1: 3, cols: ['#ffb24a', '#ffe2a0'], add: true, drag: 3 });
      AudioSys.sfx.block();
    }
  }

  draw(ctx, t) {
    if (this.dead) return;
    if (this.invuln > 0 && this.dashT <= 0 && Math.floor(t * 22) % 2 === 0) return;
    drawPlayer(ctx, this.x, this.y, this, t);
  }
}

/* ================= NPC ================= */
const NPC_INFO = {
  granny: { name: '灯匠婆婆', char: 'granny' },
  watch: { name: '守夜人阿烬', char: 'watch' },
  cat: { name: '芝麻', char: 'cat' },
  traveler: { name: '迷路的旅人', char: 'traveler' },
  keeper: { name: '灯塔看守', char: 'keeper' },
};

class NPC extends Actor {
  constructor(def) {
    super((def.x + 1) * TS, (def.y + 1) * TS + 8);
    this.id = def.id;
    this.info = NPC_INFO[def.id];
    this.name = this.info.name;
    this.faceX = 0;
    this.faceY = 1;
  }
  update() {
    const p = Game.player;
    const dx = p.x - this.x, dy = p.y - this.y;
    if (Math.abs(dx) + Math.abs(dy) < 110) {
      if (Math.abs(dx) > Math.abs(dy)) {
        this.faceX = dx > 0 ? 1 : -1;
        this.faceY = 0;
      } else {
        this.faceX = 0;
        this.faceY = dy > 0 ? 1 : -1;
      }
    }
  }
  draw(ctx, t) {
    if (this.id === 'cat') drawCat(ctx, this.x, this.y, t, { dir: this.faceX < 0 ? -1 : 1 });
    else drawHumanoid(ctx, this.x, this.y, this.info.char, t, { faceX: this.faceX, faceY: this.faceY, seed: this.seed });
  }
}

/* ================= 敌人 ================= */
class Enemy extends Actor {
  constructor(type, x, y, id, group) {
    super(x, y);
    this.type = type;
    this.id = id;
    this.group = group || null;
    this.kbx = 0;
    this.kby = 0;
    this.stun = 0;
    this.flash = 0;
    this.aggro = false;
    this.homeX = x;
    this.homeY = y;
    this.oy = 14;
    this.r = 14;
    this.dmg = 8;
    this.embers = 2;
    this.vx = 0;
    if (type === 'moth') {
      this.hp = this.maxHp = 20;
      this.r = 15;
      this.oy = 22;
      this.dmg = 8;
      this.speed = 80;
      this.embers = 2;
      this.wob = rand(0, 10);
    } else if (type === 'blob') {
      this.hp = this.maxHp = 42;
      this.r = 17;
      this.oy = 12;
      this.dmg = 14;
      this.speed = 50;
      this.embers = 4;
      this.state = 'chase';
      this.st = 0;
      this.sq = 0;
    } else if (type === 'spitter') {
      this.hp = this.maxHp = 30;
      this.r = 14;
      this.oy = 20;
      this.dmg = 10;
      this.embers = 3;
      this.cd = rand(1, 2.2);
      this.open = 0;
    }
  }

  damage(d, fromX, fromY, heavy) {
    if (this.dead) return;
    this.hp -= d;
    this.flash = 0.14;
    this.aggro = true;
    if (this.type !== 'spitter') {
      const a = Math.atan2(this.y - this.oy - fromY + 14, this.x - fromX);
      const kb = heavy ? 280 : 190;
      this.kbx = Math.cos(a) * kb;
      this.kby = Math.sin(a) * kb;
      this.stun = heavy ? 0.32 : 0.17;
    }
    Game.onEnemyHit(this, d, heavy);
    if (this.hp <= 0) this.die();
  }

  die() {
    this.dead = true;
    Save.dead[this.id] = true;
    Game.onEnemyKilled(this);
  }

  applyKnock(dt) {
    if (this.kbx || this.kby) {
      World.move(this, this.kbx * dt, this.kby * dt);
      const k = Math.pow(0.0015, dt);
      this.kbx *= k;
      this.kby *= k;
      if (Math.abs(this.kbx) + Math.abs(this.kby) < 8) this.kbx = this.kby = 0;
    }
  }

  update(dt) {
    this.flash = Math.max(0, this.flash - dt);
    const p = Game.player;
    if (this.stun > 0) {
      this.stun -= dt;
      this.applyKnock(dt);
      if (this.type === 'blob') this.sq = approach(this.sq, 0, dt * 4);
      return;
    }
    const dx = p.x - this.x, dy = p.y - 12 - (this.y - this.oy);
    const d = Math.hypot(dx, dy) || 1;

    if (this.type === 'moth') {
      this.applyKnock(dt);
      if (!this.aggro) {
        if (d < 200) this.aggro = true;
        else {
          this.wob += dt * 2;
          World.move(this, Math.cos(this.wob) * 18 * dt, Math.sin(this.wob * 1.3) * 12 * dt);
          return;
        }
      }
      this.wob += dt * 5.5;
      const nx = dx / d, ny = dy / d;
      const wv = Math.sin(this.wob) * 0.75;
      this.vx = (nx - ny * wv) * this.speed;
      const vy = (ny + nx * wv) * this.speed;
      World.move(this, this.vx * dt, vy * dt);
      if (d < this.r + 11 && !p.dead) {
        if (p.hurt(this.dmg, this.x, this.y - this.oy)) {
          this.kbx = -nx * 200;
          this.kby = -ny * 200;
        }
      }
    } else if (this.type === 'blob') {
      this.applyKnock(dt);
      this.st += dt;
      if (this.state === 'chase') {
        this.sq = approach(this.sq, Math.sin(this.st * 7) * 0.18, dt * 3);
        if (!this.aggro) {
          if (d < 190) this.aggro = true;
          else return;
        }
        World.move(this, (dx / d) * this.speed * dt, (dy / d) * this.speed * dt);
        if (d < 100) {
          this.state = 'windup';
          this.st = 0;
        }
      } else if (this.state === 'windup') {
        this.sq = -clamp(this.st / 0.45, 0, 1);
        if (this.st >= 0.45) {
          this.state = 'lunge';
          this.st = 0;
          this.lx = dx / d;
          this.ly = dy / d;
          AudioSys.sfx.dash();
        }
      } else if (this.state === 'lunge') {
        this.sq = 1;
        World.move(this, this.lx * 340 * dt, this.ly * 340 * dt);
        if (d < this.r + 11 && !p.dead) p.hurt(this.dmg, this.x, this.y - 10);
        if (this.st >= 0.28) {
          this.state = 'rest';
          this.st = 0;
        }
      } else {
        this.sq = approach(this.sq, 0, dt * 5);
        if (this.st >= 0.65) {
          this.state = 'chase';
          this.st = 0;
        }
      }
    } else if (this.type === 'spitter') {
      if (!this.aggro) {
        if (d < 240) this.aggro = true;
        else return;
      }
      this.cd -= dt;
      if (this.cd < 0.55) this.open = approach(this.open, 1, dt * 4);
      else this.open = approach(this.open, 0, dt * 3);
      if (this.cd <= 0 && !p.dead) {
        this.cd = 2.4;
        const ox = this.x, oy = this.y - 30;
        const a = Math.atan2(p.y - 14 - oy, p.x - ox);
        Game.shots.push({ x: ox, y: oy, vx: Math.cos(a) * 150, vy: Math.sin(a) * 150, r: 6, dmg: this.dmg, life: 3.4, dead: false, kind: 'orb' });
        AudioSys.sfx.shoot();
      }
    }
  }

  draw(ctx, t) {
    ART.flash = this.flash > 0 ? clamp(this.flash / 0.14, 0, 1) * 0.85 : 0;
    if (this.type === 'moth') {
      ctx.fillStyle = 'rgba(3,4,12,.3)';
      ctx.beginPath();
      ctx.ellipse(this.x, this.y, 11, 4, 0, 0, TAU);
      ctx.fill();
      drawMoth(ctx, this.x, this.y - this.oy, t, { seed: this.seed, tilt: clamp(this.vx * 0.004, -0.4, 0.4) });
    } else if (this.type === 'blob') {
      drawBlob(ctx, this.x, this.y, t, { seed: this.seed, sq: this.sq });
    } else {
      drawSpitter(ctx, this.x, this.y, t, { seed: this.seed, open: this.open });
    }
    ART.flash = 0;
  }
}

/* ================= 蚀灯蛾后 ================= */
class Boss extends Actor {
  constructor(x, y, id) {
    super(x, y);
    this.type = 'boss';
    this.id = id;
    this.hp = this.maxHp = 300;
    this.r = 44;
    this.oy = 46;
    this.hw = 20;
    this.hh = 14;
    this.dmg = 16;
    this.embers = 30;
    this.state = 'sleep';
    this.st = 0;
    this.veil = true;
    this.veilA = 1;
    this.pillars = 0;
    this.homeX = x;
    this.homeY = y;
    this.ang = 0;
    this.atk = 0;
    this.atkCd = 1.5;
    this.dvx = 0;
    this.dvy = 1;
    this.vol = 0;
    this.stunDur = 0;
    this.lift = 1;
    this.flash = 0;
    this.roared = false;
  }

  get centerY() {
    return this.y - this.oy * this.lift;
  }

  wake() {
    if (this.state !== 'sleep') return;
    this.state = 'intro';
    this.st = 0;
  }

  resetFight() {
    this.hp = this.maxHp;
    this.state = 'idle';
    this.st = 0;
    this.atkCd = 1.5;
    this.x = this.homeX;
    this.y = this.homeY;
    this.veil = true;
    this.veilA = 1;
    this.pillars = 0;
    this.dead = false;
    this.lift = 1;
  }

  damage(d, fromX, fromY, heavy) {
    if (this.dead || this.state === 'sleep' || this.state === 'intro') return;
    if (this.veil) {
      this.flash = 0.08;
      Game.onBossBlocked(this);
      return;
    }
    const mul = this.state === 'stunned' || this.state === 'recover' ? 1.5 : 1;
    const dd = d * mul;
    this.hp -= dd;
    this.flash = 0.14;
    Game.onEnemyHit(this, dd, heavy);
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      this.state = 'dead';
      this.st = 0;
      Save.dead[this.id] = true;
      Game.onBossDead(this);
    }
  }

  onPillarLit(n) {
    this.pillars = n;
    this.state = 'stunned';
    this.st = 0;
    this.flash = 0.3;
    if (n >= 3) {
      this.veil = false;
      this.stunDur = 4.5;
    } else this.stunDur = 1.5;
  }

  nextAttack() {
    const order = ['volley', 'tele', 'volley', 'summon'];
    let a = order[this.atk % order.length];
    this.atk++;
    if (a === 'summon') {
      let moths = 0;
      for (const e of Game.enemies) if (!e.dead && e.type === 'moth' && e.summoned) moths++;
      if (moths >= 2) a = 'tele';
    }
    this.state = a;
    this.st = 0;
    this.vol = 0;
  }

  fireFan() {
    const p = Game.player;
    const cx = this.x, cy = this.centerY;
    const base = Math.atan2(p.y - 14 - cy, p.x - cx);
    const n = this.veil ? 5 : 7;
    const spread = this.veil ? 0.95 : 1.25;
    const sp = this.veil ? 185 : 215;
    for (let i = 0; i < n; i++) {
      const a = base + (i / (n - 1) - 0.5) * spread;
      Game.shots.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 7, dmg: 12, life: 3.6, dead: false, kind: 'bolt' });
    }
    AudioSys.sfx.shoot();
    FX.burst(cx, cy, 10, { s0: 40, s1: 140, l0: 0.2, l1: 0.5, z0: 1.5, z1: 3.5, cols: ['#ff5a7a', '#b06cff'], add: true, drag: 2.5 });
  }

  update(dt) {
    this.flash = Math.max(0, this.flash - dt);
    this.st += dt;
    const p = Game.player;
    const cx = this.x, cy = this.centerY;
    const d = dist(cx, cy, p.x, p.y - 14);
    this.veilA = approach(this.veilA, this.veil ? 1 : 0, dt * 2.5);
    this.lift = approach(this.lift, this.state === 'stunned' ? 0.45 : 1, dt * 3);
    const A = World.def.arena;
    const ax = (A.x + 1) * TS, ay = (A.y + 1) * TS, ar = A.r * TS;

    switch (this.state) {
      case 'sleep':
        break;
      case 'intro':
        if (this.st > 0.6 && !this.roared) {
          this.roared = true;
          AudioSys.sfx.roar();
          Game.shake = 12;
          FX.ring(cx, cy, 20, 260, '#b06cff', 0.9, 5);
        }
        if (this.st > 2.2) {
          this.state = 'idle';
          this.st = 0;
          this.atkCd = 1.0;
        }
        break;
      case 'idle': {
        this.ang += dt * 0.6;
        const tx = ax + Math.cos(this.ang) * 150, ty = ay + Math.sin(this.ang * 1.3) * 60;
        const k = 1 - Math.pow(0.02, dt);
        this.x = lerp(this.x, tx, k);
        this.y = lerp(this.y, ty, k);
        this.atkCd -= dt;
        if (this.atkCd <= 0 && !p.dead) this.nextAttack();
        break;
      }
      case 'volley': {
        const times = this.veil ? [0.5, 1.05] : [0.4, 0.8, 1.2];
        while (this.vol < times.length && this.st >= times[this.vol]) {
          this.fireFan();
          this.vol++;
        }
        if (this.st > times[times.length - 1] + 0.45) {
          this.state = 'idle';
          this.atkCd = this.veil ? 1.7 : 1.0;
        }
        break;
      }
      case 'tele':
        if (this.st < 0.75) {
          const l = d || 1;
          this.dvx = (p.x - cx) / l;
          this.dvy = (p.y - 14 - cy) / l;
        } else {
          this.state = 'dive';
          this.st = 0;
          AudioSys.sfx.dash();
        }
        break;
      case 'dive': {
        this.x += this.dvx * 570 * dt;
        this.y += this.dvy * 570 * dt;
        const ex = (this.x - ax) / (ar - 30), ey = (this.y - ay) / ((ar - 30) * 0.62);
        const em = Math.hypot(ex, ey);
        if (em > 1) {
          this.x = ax + (ex / em) * (ar - 30);
          this.y = ay + (ey / em) * (ar - 30) * 0.62;
          this.st = 99;
        }
        if (d < this.r + 6 && !p.dead) p.hurt(this.dmg + 4, cx, cy);
        if (this.st > 0.5) {
          this.state = 'recover';
          this.st = 0;
          Game.shake = Math.max(Game.shake, 5);
        }
        break;
      }
      case 'recover':
        if (this.st > (this.veil ? 1.3 : 0.9)) {
          this.state = 'idle';
          this.atkCd = 0.6;
        }
        break;
      case 'summon':
        if (this.st > 0.7) {
          for (let i = 0; i < 2; i++) {
            const a = rand(0, TAU);
            const m = new Enemy('moth', clamp(cx + Math.cos(a) * 70, ax - ar + 40, ax + ar - 40), clamp(cy + 40 + Math.sin(a) * 50, ay - ar + 40, ay + ar - 40), 'sum' + Date.now() + i, null);
            m.summoned = true;
            m.aggro = true;
            Game.enemies.push(m);
            FX.burst(m.x, m.y - 22, 12, { s0: 20, s1: 90, l0: 0.3, l1: 0.6, z0: 2, z1: 4, cols: ['#b06cff', '#ff5a7a'], add: true, drag: 2 });
          }
          AudioSys.sfx.shoot();
          this.state = 'idle';
          this.atkCd = 1.4;
        }
        break;
      case 'dead':
        this.flash = Math.floor(this.st * 22) % 2 ? 0.14 : 0;
        break;
      case 'stunned':
        if (this.st > this.stunDur) {
          this.state = 'idle';
          this.atkCd = 0.8;
        }
        break;
      default:
        break;
    }
  }

  draw(ctx, t) {
    ART.flash = this.flash > 0 ? clamp(this.flash / 0.14, 0, 1) * 0.85 : 0;
    ctx.fillStyle = 'rgba(3,4,12,.4)';
    ctx.beginPath();
    ctx.ellipse(this.x, this.y + 4, 54, 15, 0, 0, TAU);
    ctx.fill();
    drawBoss(ctx, this.x, this.centerY, t, { stun: this.state === 'stunned' || this.state === 'dead' ? 1 : 0 });
    ART.flash = 0;
  }
}
