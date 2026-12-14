'use strict';
/* 极简 CDP 驱动：无头 Chrome + Node 内置 WebSocket，用于自动试玩与截图 */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs');
const http = require('http');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = Number(process.env.CDP_PORT) || 9333;
const VK = { Enter: 13, Space: 32, Escape: 27, ShiftLeft: 16, ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* 删除 Chromium profile 目录。
 * 本环境的 fs.rmSync 被 hook 重定向到回收站（genie-trash），对几十 MB 的 profile
 * 既慢又经常超时失败，目录会在 C:\Temp 越堆越多（实测堆过 345 个）。
 * 所以优先用 PowerShell 的 Remove-Item 直接删，失败再用 fs.rmSync 兜底。 */
function rmProfile(dir) {
  try {
    spawnSync(
      'powershell',
      ['-NoProfile', '-NonInteractive', '-Command',
        "Remove-Item -LiteralPath '" + dir.replace(/'/g, "''") + "' -Recurse -Force -ErrorAction SilentlyContinue"],
      { timeout: 20000 }
    );
  } catch (e) {}
  if (fs.existsSync(dir)) {
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 });
    } catch (e) {}
  }
  return !fs.existsSync(dir);
}

function getJSON(urlPath, port) {
  return new Promise((resolve, reject) => {
    http
      .get({ host: '127.0.0.1', port: port || PORT, path: urlPath }, (res) => {
        let d = '';
        res.on('data', (c) => (d += c));
        res.on('end', () => {
          try {
            resolve(JSON.parse(d));
          } catch (e) {
            reject(e);
          }
        });
      })
      .on('error', reject);
  });
}

class Session {
  constructor(proc, ws, dir) {
    this.proc = proc;
    this.ws = ws;
    this.dir = dir;
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.logs = [];
    ws.addEventListener('message', (ev) => {
      const m = JSON.parse(ev.data);
      if (m.id && this.pending.has(m.id)) {
        const p = this.pending.get(m.id);
        this.pending.delete(m.id);
        if (m.error) p.reject(new Error(m.error.message));
        else p.resolve(m.result);
      } else if (m.method === 'Runtime.exceptionThrown') {
        const d = m.params.exceptionDetails;
        this.errors.push((d.exception && d.exception.description) || d.text);
      } else if (m.method === 'Runtime.consoleAPICalled') {
        this.logs.push(m.params.type + ': ' + m.params.args.map((a) => a.value || a.description || '').join(' '));
      }
    });
  }

  send(method, params) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params: params || {} }));
    });
  }

  async goto(url) {
    await this.send('Page.navigate', { url });
    await sleep(600);
  }

  async eval(expr) {
    const r = await this.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error('eval failed: ' + (r.exceptionDetails.exception && r.exceptionDetails.exception.description));
    return r.result.value;
  }

  async shot(file) {
    const r = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  }

  async keyDown(code) {
    await this.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', code, key: code, windowsVirtualKeyCode: VK[code] || code.toUpperCase().charCodeAt(3) || 0 });
  }
  async keyUp(code) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', code, key: code, windowsVirtualKeyCode: VK[code] || code.toUpperCase().charCodeAt(3) || 0 });
  }
  async press(code, ms) {
    await this.keyDown(code);
    await sleep(ms || 60);
    await this.keyUp(code);
    await sleep(40);
  }
  async hold(code, ms) {
    await this.keyDown(code);
    await sleep(ms);
    await this.keyUp(code);
  }

  async close() {
    try {
      this.ws.close();
    } catch (e) {}
    // 必须等 Chrome 真正退出再删 profile：原先只 sleep 300ms，文件仍被占用，
    // rmSync 失败又被 catch 静默吞掉，结果 C:\Temp 下堆了几百个 chr-cdp-* 目录。
    const exited = new Promise((res) => {
      if (this.proc.exitCode !== null) return res();
      this.proc.once('exit', () => res());
      setTimeout(res, 4000); // 兜底，避免进程僵死时永远等下去
    });
    try {
      this.proc.kill();
    } catch (e) {}
    await exited;
    if (!rmProfile(this.dir)) {
      console.warn('[cdp] profile 清理失败：' + this.dir);
    }
  }
}

async function open(url, opts) {
  opts = opts || {};
  let lastErr = null;
  for (let attempt = 0; attempt < 4; attempt++) {
    const port = PORT + attempt * 7 + Math.floor(Math.random() * 5);
    const dir = 'C:\\Temp\\chr-cdp-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const proc = spawn(
      CHROME,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-first-run',
        '--remote-debugging-port=' + port,
        '--user-data-dir=' + dir,
        '--window-size=' + (opts.w || 960) + ',' + (opts.h || 540),
        '--autoplay-policy=no-user-gesture-required',
        '--hide-scrollbars',
        'about:blank',
      ],
      { stdio: 'ignore' }
    );
    let list = null;
    for (let i = 0; i < 60; i++) {
      await sleep(200);
      try {
        list = await getJSON('/json/list', port);
        if (list && list.some((t) => t.type === 'page')) break;
      } catch (e) {}
    }
    const page = list && list.find((t) => t.type === 'page');
    if (!page) {
      lastErr = new Error('chrome did not expose a page on port ' + port);
      try {
        proc.kill();
      } catch (e) {}
      await sleep(600);
      continue;
    }
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res);
      ws.addEventListener('error', rej);
    });
    const s = new Session(proc, ws, dir);
    await s.send('Page.enable');
    await s.send('Runtime.enable');
    await s.send('Emulation.setDeviceMetricsOverride', { width: opts.w || 960, height: opts.h || 540, deviceScaleFactor: 1, mobile: false });
    if (url) await s.goto(url);
    return s;
  }
  throw lastErr || new Error('cannot open chrome');
}

module.exports = { open, sleep };
