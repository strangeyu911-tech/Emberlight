'use strict';
/* 补充检查：标题界面 T 切换方案 + 对话分支选项在三套方案下的样子 */
const path = require('path');
const { open, sleep } = require('./cdp');
const OUT = process.env.OUT || 'C:\\Temp\\shots';
require('fs').mkdirSync(OUT, { recursive: true });
const BASE = 'http://127.0.0.1:8765/index.html';

(async () => {
  // 1) 标题界面切换
  let s = await open(BASE);
  try {
    await sleep(1500);
    await s.shot(path.join(OUT, 'X_title_0.png'));
    console.log('title style:', await s.eval('STYLE.name'));
    for (let i = 1; i <= 3; i++) {
      await s.press('KeyT');
      await sleep(500);
      console.log('after T x' + i + ':', await s.eval('STYLE.name'));
      await s.shot(path.join(OUT, 'X_title_' + i + '.png'));
    }
  } catch (e) {
    console.log('TEST ERROR (title)', e.message);
  }
  console.log('JS errors (title):', JSON.stringify(s.errors));
  await s.close();

  // 2) 对话分支
  for (const theme of ['puppet', 'paper', 'print']) {
    s = await open(BASE + '?map=village&god=1&theme=' + theme);
    try {
      await sleep(2500);
      await s.eval('(()=>{const n=Game.npcs.find(n=>n.id==="cat");Game.player.x=n.x+30;Game.player.y=n.y+10;})()');
      await sleep(300);
      let got = false;
      for (let i = 0; i < 14 && !got; i++) {
        await s.press('KeyE', 50);
        await sleep(320);
        got = await s.eval('!!(Game.dlg && Game.dlg.done && Game.dlg.lines[Game.dlg.i] && Game.dlg.lines[Game.dlg.i].choices)');
      }
      console.log(theme, 'choices shown:', got);
      await sleep(200);
      await s.shot(path.join(OUT, 'X_' + theme + '_choices.png'));
      // 选第一项并走完
      await s.press('KeyE', 50);
      await sleep(400);
      for (let i = 0; i < 8; i++) {
        if ((await s.eval('Game.state')) !== 'dialogue') break;
        await s.press('KeyE', 50);
        await sleep(280);
      }
      console.log(theme, 'after choice:', await s.eval('JSON.stringify({state:Game.state, cat:!!Save.flags.catJoined})'));
    } catch (e) {
      console.log('TEST ERROR (choices/' + theme + ')', e.message);
    }
    console.log('JS errors (' + theme + '):', JSON.stringify(s.errors));
    await s.close();
  }
})();
