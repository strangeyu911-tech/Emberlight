'use strict';
/* 冒烟测试：标题 → 开场 → 村庄 → 与婆婆对话 */
const path = require('path');
const { open, sleep } = require('./cdp');
const OUT = process.env.OUT || 'C:\\Temp\\shots';
require('fs').mkdirSync(OUT, { recursive: true });

(async () => {
  const s = await open('http://127.0.0.1:8765/index.html');
  const st = () => s.eval('JSON.stringify({state:Game.state, q:Game.questId, map:World.id, x:Math.round(Game.player.x), y:Math.round(Game.player.y), oil:Math.round(Game.player.oil), lv:Game.player.level})');
  try {
    await sleep(1200);
    await s.shot(path.join(OUT, '01_title.png'));
    await s.press('Enter');
    await sleep(1500);
    await s.shot(path.join(OUT, '02_intro.png'));
    console.log('after start:', await st());
    await s.press('Enter');
    await sleep(2200);
    console.log('in village:', await st());
    await s.shot(path.join(OUT, '03_village_dark.png'));

    // 走到婆婆身边
    await s.eval('(()=>{const n=Game.npcs.find(n=>n.id==="granny");Game.player.x=n.x;Game.player.y=n.y+34;})()');
    await sleep(400);
    await s.shot(path.join(OUT, '04_near_granny.png'));
    await s.press('KeyE');
    await sleep(900);
    console.log('dialogue:', await st());
    await s.shot(path.join(OUT, '05_dialogue.png'));
    for (let i = 0; i < 16; i++) {
      await s.press('KeyE', 50);
      await sleep(260);
    }
    await sleep(500);
    console.log('after talk:', await st());
    await s.shot(path.join(OUT, '06_after_talk.png'));
  } catch (e) {
    console.log('TEST ERROR', e.message);
  }
  console.log('JS errors:', JSON.stringify(s.errors));
  if (s.logs.length) console.log('console:', s.logs.slice(0, 20).join('\n'));
  await s.close();
})();
