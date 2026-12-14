'use strict';
/* 三套美术方案对比截图：node tools/themes.js [puppet|paper|print ...] */
const path = require('path');
const { open, sleep } = require('./cdp');
const OUT = process.env.OUT || 'C:\\Temp\\shots';
require('fs').mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:8765/index.html';
const themes = process.argv.slice(2).length ? process.argv.slice(2) : ['puppet', 'paper', 'print'];

async function run(theme) {
  const tag = 'T_' + theme;
  const errs = [];
  let s = await open(BASE + '?map=village&god=1&theme=' + theme);
  const tp = (expr) => s.eval('(()=>{' + expr + '})()');
  const shot = (n) => s.shot(path.join(OUT, tag + '_' + n + '.png'));
  const clearLv = async () => {
    for (let i = 0; i < 8; i++) {
      if ((await s.eval('Game.state')) !== 'levelup') break;
      await s.press('Digit1');
      await sleep(350);
    }
  };
  try {
    await sleep(3600);
    console.log(theme, 'style=', await s.eval('STYLE.name'));
    await shot('01_village');

    // 点灯
    await tp('const l=World.lanterns[0];Game.player.x=l.x+30;Game.player.y=l.y+26;');
    await sleep(300);
    await shot('02_prompt');
    await s.press('KeyE');
    await sleep(1400);
    await shot('03_lamp_lit');

    // 对话
    await tp('const n=Game.npcs.find(n=>n.id==="granny");Game.player.x=n.x;Game.player.y=n.y+34;');
    await sleep(400);
    await s.press('KeyE');
    await sleep(1000);
    await shot('04_dialogue');
    for (let i = 0; i < 18; i++) {
      if ((await s.eval('Game.state')) !== 'dialogue') break;
      await s.press('KeyE', 50);
      await sleep(240);
    }
    await sleep(400);
    await clearLv();

    // 成长三选一
    await tp('Game.player.addXp(Game.player.xpNeed());');
    await sleep(900);
    await shot('05_levelup');
    await clearLv();

    // 守夜人（另一个 NPC 造型）
    await tp('const n=Game.npcs.find(n=>n.id==="watch");Game.player.x=n.x;Game.player.y=n.y+34;');
    await sleep(500);
    await shot('06_watch');
  } catch (e) {
    console.log('TEST ERROR (village/' + theme + ')', e.message);
  }
  errs.push(...s.errors);
  await s.close();

  // 雾林战斗
  s = await open(BASE + '?map=mistwood&god=1&theme=' + theme);
  try {
    await sleep(3600);
    await s.shot(path.join(OUT, tag + '_07_mistwood.png'));
    await s.eval('(()=>{const e=Game.enemies.find(e=>e.type==="blob");Game.player.x=e.x-56;Game.player.y=e.y+10;Game.player.faceX=1;Game.player.faceY=0;})()');
    await sleep(900);
    await s.shot(path.join(OUT, tag + '_08_blob.png'));
    for (let i = 0; i < 3; i++) {
      await s.press('KeyJ', 40);
      await sleep(130);
    }
    await s.shot(path.join(OUT, tag + '_09_fight.png'));
    await s.eval('(()=>{const e=Game.enemies.find(e=>e.type==="spitter");if(e){Game.player.x=e.x-70;Game.player.y=e.y+12;Game.player.faceX=1;Game.player.faceY=0;}})()');
    await sleep(700);
    await s.shot(path.join(OUT, tag + '_10_spitter.png'));
    await s.eval('(()=>{const e=Game.enemies.find(e=>e.type==="moth");if(e){Game.player.x=e.x-40;Game.player.y=e.y+16;Game.player.faceX=1;Game.player.faceY=0;}})()');
    await sleep(600);
    await s.shot(path.join(OUT, tag + '_11_moth.png'));
  } catch (e) {
    console.log('TEST ERROR (mistwood/' + theme + ')', e.message);
  }
  errs.push(...s.errors);
  await s.close();

  // Boss
  s = await open(BASE + '?map=lighthouse&god=1&theme=' + theme);
  try {
    await sleep(3600);
    await s.shot(path.join(OUT, tag + '_12_lighthouse.png'));
    await s.eval('(()=>{Game.player.x=15.5*32+60;Game.player.y=17.5*32;})()');
    await s.hold('KeyW', 900);
    await sleep(3200);
    await s.shot(path.join(OUT, tag + '_13_boss.png'));
  } catch (e) {
    console.log('TEST ERROR (lighthouse/' + theme + ')', e.message);
  }
  errs.push(...s.errors);
  await s.close();

  console.log('JS errors (' + theme + '):', JSON.stringify(errs));
}

(async () => {
  for (const t of themes) await run(t);
})();
