'use strict';
/* 全流程巡检：村庄点灯 → 战斗 → 雾林 → Boss → 结局，逐段截图 + 状态断言 */
const path = require('path');
const { open, sleep } = require('./cdp');
const OUT = process.env.OUT || 'C:\\Temp\\shots';
require('fs').mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:8765/index.html';
const results = [];
const check = (name, ok, extra) => {
  results.push((ok ? 'PASS ' : 'FAIL ') + name + (extra ? '  ' + extra : ''));
};

(async () => {
  let s = await open(BASE + '?map=village');
  const st = () => s.eval('JSON.stringify({state:Game.state,q:Game.questId,map:World.id,x:Math.round(Game.player.x),y:Math.round(Game.player.y),oil:Math.round(Game.player.oil),lv:Game.player.level,xp:Game.player.xp,en:Game.enemies.filter(e=>!e.dead).length})');
  const tp = (expr) => s.eval('(()=>{' + expr + '})()');
  const shot = (n) => s.shot(path.join(OUT, n + '.png'));
  const clearLv = async () => {
    for (let i = 0; i < 8; i++) {
      if ((await s.eval('Game.state')) !== 'levelup') break;
      await s.press('Digit1');
      await sleep(350);
    }
  };
  const closeDlg = async () => {
    for (let i = 0; i < 30; i++) {
      if ((await s.eval('Game.state')) !== 'dialogue') break;
      await s.press('KeyE', 50);
      await sleep(240);
    }
    await clearLv();
  };
  // 反复尝试点灯（读条可能被打断）
  const lightIt = async (id) => {
    for (let k = 0; k < 8; k++) {
      if (await s.eval('!!Save.lanterns.' + id)) return true;
      await closeDlg();
      await tp('const l=World.lanterns.find(l=>l.id==="' + id + '");Game.player.x=l.x+32;Game.player.y=l.y+22;');
      await sleep(250);
      await s.press('KeyE');
      await sleep(1300);
    }
    return await s.eval('!!Save.lanterns.' + id);
  };
  try {
    await sleep(1500);
    await shot('10_village');
    check('village loaded', (await st()).includes('"map":"village"'));

    // 点亮村口灯柱
    await tp('const l=World.lanterns[0];Game.player.x=l.x+30;Game.player.y=l.y+26;');
    await sleep(300);
    await shot('11_lamp_prompt');
    await s.press('KeyE');
    await sleep(900);
    await shot('12_lamp_lit');
    await sleep(1200);
    await shot('13_gate_gone');
    check('village lamp lit', await s.eval('!!Save.lanterns.v1'), await st());
    check('gate opened', await s.eval('World.gates[0].open'));

    // 战斗
    await tp('const e=Game.enemies.find(e=>e.group==="train");Game.player.x=e.x-30;Game.player.y=e.y+8;Game.player.faceX=1;Game.player.faceY=0;');
    await sleep(200);
    await s.press('KeyJ');
    await sleep(90);
    await shot('14_swing');
    for (let i = 0; i < 40; i++) {
      const n = await s.eval('Game.enemies.filter(e=>!e.dead&&e.group==="train").length');
      if (n === 0) break;
      await tp('const e=Game.enemies.find(e=>!e.dead&&e.group==="train");if(e){Game.player.x=e.x-26;Game.player.y=e.y+8;Game.player.faceX=1;Game.player.faceY=0;}');
      await s.press('KeyJ', 40);
      await sleep(120);
    }
    await sleep(600);
    await shot('15_after_fight');
    check('training moths killed', (await s.eval('Save.flags.mothKills')) >= 2, await st());
    await sleep(1500);
    if ((await s.eval('Game.state')) === 'levelup') {
      await shot('16_levelup');
      await s.press('Digit1');
      await sleep(400);
      check('levelup picked', (await st()).includes('"state":"play"'), await st());
    }
    // 冲刺
    await s.hold('KeyD', 60);
    await s.press('KeyK');
    await sleep(80);
    await shot('17_dash');
    // 猫
    await tp('const n=Game.npcs.find(n=>n.id==="cat");Game.player.x=n.x+30;Game.player.y=n.y+10;');
    await sleep(300);
    await s.press('KeyE');
    await sleep(700);
    await s.press('KeyE');
    await sleep(400);
    await s.press('KeyE');
    await sleep(400);
    await s.press('KeyE');
    await sleep(400);
    await s.press('KeyE');
    await sleep(600);
    await shot('18_cat_choice');
    await s.press('KeyE');
    await sleep(500);
    await s.press('KeyE');
    await sleep(500);
    await s.press('KeyE');
    await sleep(600);
    check('cat joined', await s.eval('!!Save.flags.catJoined'), await st());
    await shot('19_cat_follow');
  } catch (e) {
    console.log('TEST ERROR (village)', e.message);
  }
  check('no render errors (village)', (await s.eval('Game.renderErrors||0')) === 0, 'n=' + (await s.eval('Game.renderErrors||0')));
  check('no render errors (village)', (await s.eval('Game.renderErrors||0')) === 0, 'n=' + (await s.eval('Game.renderErrors||0')));
  console.log('JS errors (village):', JSON.stringify(s.errors));
  await s.close();

  // ---------------- 雾林 ----------------
  s = await open(BASE + '?map=mistwood&god=1');
  try {
    await sleep(1500);
    await shot('20_mistwood_start');
    await tp('const l=World.lanterns.find(l=>l.id==="m1");Game.player.x=l.x+34;Game.player.y=l.y+20;');
    await sleep(300);
    await s.press('KeyE');
    await sleep(500);
    await shot('21_lamp_blocked');
    check('guard blocks lamp', !(await s.eval('Save.lanterns.m1')));
    await s.eval('Game.enemies.forEach(e=>{if(e.group==="l1")e.damage(999,0,0,false)})');
    await sleep(700);
    await clearLv();
    await tp('const l=World.lanterns.find(l=>l.id==="m1");Game.player.x=l.x+34;Game.player.y=l.y+20;');
    await sleep(200);
    await s.press('KeyE');
    await sleep(1100);
    await shot('22_lamp_lit');
    check('m1 lit after guards', await s.eval('!!Save.lanterns.m1'));
    // 战斗场面
    await tp('const e=Game.enemies.find(e=>e.type==="blob");Game.player.x=e.x-60;Game.player.y=e.y+10;Game.player.faceX=1;Game.player.faceY=0;');
    await sleep(900);
    await shot('23_blob_windup');
    for (let i = 0; i < 6; i++) {
      await s.press('KeyJ', 40);
      await sleep(200);
    }
    await shot('24_blob_fight');
    // 旅人
    await tp('const n=Game.npcs.find(n=>n.id==="traveler");Game.player.x=n.x+30;Game.player.y=n.y+8;');
    await sleep(300);
    await s.press('KeyE');
    await sleep(800);
    await shot('25_traveler');
    await closeDlg();
    // 灯芯
    await tp('const k=Game.pickups.find(k=>k.kind==="wick");Game.player.x=k.x;Game.player.y=k.y;');
    await sleep(600);
    check('wick picked', (await s.eval('Save.stats.wicks')) === 1);
    await shot('26_wick');
    // 其余两盏灯
    await s.eval('Game.enemies.forEach(e=>{if(e.group==="l2"||e.group==="l3")e.damage(999,0,0,false)})');
    await sleep(500);
    await clearLv();
    await lightIt('m2');
    await lightIt('m3');
    await clearLv();
    check('all mist lamps lit', (await s.eval('mistLit()')) === 3);
    await sleep(1500);
    await shot('27_mist_gate_open');
    check('mist gate open', await s.eval('World.gates[0].open'));
    // 走向出口
    await tp('Game.player.x=(20.5+1)*32;Game.player.y=2.2*32;');
    await s.hold('KeyW', 1500);
    await sleep(1500);
    check('entered lighthouse', (await s.eval('World.id')) === 'lighthouse', await s.eval('JSON.stringify({map:World.id,state:Game.state})'));
  } catch (e) {
    console.log('TEST ERROR (mistwood)', e.message);
  }
  check('no render errors (mistwood)', (await s.eval('Game.renderErrors||0')) === 0, 'n=' + (await s.eval('Game.renderErrors||0')));
  check('no render errors (mistwood)', (await s.eval('Game.renderErrors||0')) === 0, 'n=' + (await s.eval('Game.renderErrors||0')));
  console.log('JS errors (mistwood):', JSON.stringify(s.errors));
  await s.close();

  // ---------------- 灯塔 / Boss ----------------
  s = await open(BASE + '?map=lighthouse&god=1');
  try {
    await sleep(1500);
    await shot('30_lighthouse_start');
    await tp('Game.player.x=15.5*32+60;Game.player.y=17.5*32;');
    await s.hold('KeyW', 900);
    await sleep(600);
    await shot('31_boss_intro');
    check('boss active', await s.eval('Game.bossActive'));
    await sleep(2600);
    await shot('32_boss_fight');
    // 俯冲预警
    for (let i = 0; i < 60; i++) {
      if ((await s.eval('Game.bossRef.state')) === 'tele') break;
      await sleep(150);
    }
    await sleep(350);
    await shot('33_boss_telegraph');
    // 点灯柱
    for (const id of ['p1', 'p2', 'p3']) {
      await tp('const l=World.lanterns.find(l=>l.id==="' + id + '");Game.player.x=l.x+30;Game.player.y=l.y+22;');
      await sleep(250);
      await clearLv();
      await s.press('KeyE');
      await sleep(400);
      if (id === 'p1') await shot('34_pillar_channel');
      await sleep(900);
      if (id === 'p1') await shot('35_pillar_beam');
      await lightIt(id);
    }
    await sleep(500);
    await shot('36_veil_broken');
    check('veil broken', await s.eval('Game.bossRef.veil===false'));
    check('quest boss2', (await s.eval('Game.questId')) === 'boss2');
    // 攻击 Boss
    for (let i = 0; i < 140; i++) {
      const hp = await s.eval('Game.bossRef.hp');
      if (hp <= 0) break;
      await tp('const b=Game.bossRef;Game.player.x=b.x-40;Game.player.y=b.y+30;Game.player.faceX=1;Game.player.faceY=0;');
      await s.press('KeyJ', 40);
      await sleep(110);
      if (i === 10) await shot('37_boss_hit');
    }
    await sleep(300);
    await shot('38_boss_dead');
    check('boss dead', await s.eval('!!Save.flags.bossDead'));
    await sleep(1500);
    if ((await s.eval('Game.state')) === 'levelup') {
      await s.press('Digit1');
      await sleep(400);
    }
    await clearLv();
    await tp('const c=Game.corePos();Game.player.x=c.x;Game.player.y=c.y+26;');
    await sleep(400);
    await shot('39_core_prompt');
    await s.press('KeyE');
    await sleep(900);
    await shot('40_cutscene1');
    await sleep(1200);
    await shot('41_cutscene2');
    await sleep(2500);
    await shot('42_cutscene3');
    await sleep(2600);
    await shot('43_ending');
    check('ending reached', (await s.eval('Game.state')) === 'ending', await s.eval('Game.state'));
  } catch (e) {
    console.log('TEST ERROR (lighthouse)', e.message);
  }
  check('no render errors (lighthouse)', (await s.eval('Game.renderErrors||0')) === 0, 'n=' + (await s.eval('Game.renderErrors||0')));
  check('no render errors (lighthouse)', (await s.eval('Game.renderErrors||0')) === 0, 'n=' + (await s.eval('Game.renderErrors||0')));
  console.log('JS errors (lighthouse):', JSON.stringify(s.errors));
  await s.close();

  console.log('\n' + results.join('\n'));
})();
