'use strict';
/* 把 pixel-pack/assets/ui/*.json 三份图集描述预编译成 pixel-pack/atlas-data.js。
 *
 * 为什么需要：pixel.js 原本用 fetch() 读图集 JSON，而 file://（双击打开）下
 * 浏览器禁止 fetch —— 整个图集拿不到，所有 atlasFrame() 返回 false，
 * 界面就退化成代码里的兜底色块（左下角键帽变黄方块、金币变黄圆、任务图标变黄方块）。
 *
 * 做法：把 JSON 变成一个普通 <script>，用 script 标签加载，file:// 下也能用。
 * 素材更新后重跑：node tools/gen-atlas.js
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const UI = path.join(ROOT, 'pixel-pack', 'assets', 'ui');
const NAMES = ['ui_icons', 'ui_prompts', 'ui_hud'];

const out = {};
let bytes = 0;
for (const n of NAMES) {
  const f = path.join(UI, n + '.json');
  if (!fs.existsSync(f)) {
    console.error('找不到：' + f);
    process.exit(1);
  }
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  out[n] = j.frames || j;
  bytes += fs.statSync(f).size;
}

const code =
  "'use strict';\n" +
  '/* 自动生成，勿手改 —— 由 tools/gen-atlas.js 从 assets/ui/*.json 生成。\n' +
  ' * 作用：让图集帧数据在 file:// 下也能加载（fetch 在 file:// 下会被浏览器拒绝）。\n' +
  ' * 必须在 pixel-pack/pixel.js 之前引入。 */\n' +
  'window.__PX_ATLAS = ' + JSON.stringify(out) + ';\n';

const dest = path.join(ROOT, 'pixel-pack', 'atlas-data.js');
fs.writeFileSync(dest, code);
console.log('帧数：' + NAMES.map((n) => n + '=' + Object.keys(out[n]).length).join('  '));
console.log('输出：' + dest + '（' + (fs.statSync(dest).size / 1024).toFixed(1) + ' KB，源 JSON ' + (bytes / 1024).toFixed(1) + ' KB）');
