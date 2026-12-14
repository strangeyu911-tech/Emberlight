'use strict';
/* 把游戏打包成单个 HTML 文件（发微信 / 放网站都能直接用）。
 *
 *   node tools/pack.js --themes classic --out dist/emberlight-classic.html
 *   node tools/pack.js --themes classic,kenney --out dist/emberlight.html
 *
 * 做法：
 *   1. 把 index.html 里的 <script src> 全部内联（只保留 --themes 指定的主题包，其余整段删掉）
 *   2. 把保留主题包的 assets/ 全部转成 data URI，写进 window.__ASSET_MAP
 *      键是「包名/assets/相对路径」—— 各包加载器里的 resolve() 会先查这张表
 *   3. 注入 window.__DEFAULT_STYLE，让默认主题就是打包的那套
 *
 * 不改任何玩法逻辑；开发目录里的多文件结构保持原样，随时可以继续改。
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

const themes = arg('themes', 'classic')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const outPath = path.resolve(ROOT, arg('out', 'dist/emberlight.html'));
const ALL_PACKS = ['pixel', 'kenney', 'classic'];

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.json': 'application/json',
  '.txt': 'text/plain',
};

/* 递归收集素材文件（跳过授权文件与预览图，它们只在开发目录里有意义） */
function walk(dir, base, acc) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(full, base, acc);
    else if (ent.isFile()) {
      const rel = path.relative(base, full).split(path.sep).join('/');
      if (/^LICENSE|^OFL\.txt$|^README/i.test(ent.name)) continue;
      acc.push({ full, rel });
    }
  }
  return acc;
}

function buildAssetMap() {
  const map = {};
  let bytes = 0;
  for (const t of themes) {
    const pack = t + '-pack';
    const adir = path.join(ROOT, pack, 'assets');
    if (!fs.existsSync(adir)) {
      console.error('找不到素材目录：' + adir);
      process.exit(1);
    }
    for (const f of walk(adir, adir, [])) {
      const mime = MIME[path.extname(f.rel).toLowerCase()];
      if (!mime) continue;
      const buf = fs.readFileSync(f.full);
      bytes += buf.length;
      map[pack + '/assets/' + f.rel] = 'data:' + mime + ';base64,' + buf.toString('base64');
    }
  }
  return { map, bytes };
}

function inlineScripts(html) {
  const dropped = [];
  const out = html.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
    const pack = ALL_PACKS.find((p) => src.startsWith(p + '-pack/'));
    if (pack && !themes.includes(pack)) {
      dropped.push(src);
      return '<!-- 已移除（未打包的主题）：' + src + ' -->';
    }
    const file = path.join(ROOT, src);
    if (!fs.existsSync(file)) {
      console.error('找不到脚本：' + src);
      process.exit(1);
    }
    // 内联脚本里不能出现字面的 </script>，否则会提前结束标签
    const code = fs.readFileSync(file, 'utf8').replace(/<\/script/gi, '<\\/script');
    return '<script>\n/* ---- ' + src + ' ---- */\n' + code + '\n</script>';
  });
  return { html: out, dropped };
}

function main() {
  const indexFile = path.join(ROOT, 'index.html');
  let html = fs.readFileSync(indexFile, 'utf8');

  const { map, bytes } = buildAssetMap();
  const { html: inlined, dropped } = inlineScripts(html);

  // 注入映射表与默认主题（放在第一个 <script> 之前，保证所有包都能读到）
  const inject =
    '<script>\n' +
    '/* 打包注入：素材内联表 + 默认主题（由 tools/pack.js 生成，勿手改） */\n' +
    'window.__DEFAULT_STYLE = ' + JSON.stringify(themes[0]) + ';\n' +
    'window.__ASSET_MAP = ' + JSON.stringify(map) + ';\n' +
    '</script>\n';
  const at = inlined.indexOf('<script>');
  const final = at >= 0 ? inlined.slice(0, at) + inject + inlined.slice(at) : inject + inlined;

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, final);

  const mb = (n) => (n / 1048576).toFixed(2) + ' MB';
  console.log('主题：' + themes.join(', '));
  console.log('素材：' + Object.keys(map).length + ' 个文件，原始 ' + mb(bytes));
  if (dropped.length) console.log('移除脚本：' + dropped.join(', '));
  console.log('输出：' + outPath + '（' + mb(fs.statSync(outPath).size) + '）');
}

main();
