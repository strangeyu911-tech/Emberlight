'use strict';
/* ============================================================
 * 烬灯 EMBERLIGHT — audio.js
 * 全程序化合成：环境音乐（生成式五声音阶）+ 全部音效，零外部素材
 * ============================================================ */

const AudioSys = (() => {
  let ctx = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
  let muted = false;
  let mode = 'none', step = 0, nextT = 0;

  // A 小调五声 / A 大调五声
  const MINOR = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
  const MAJOR = [220.0, 246.94, 277.18, 329.63, 369.99, 440.0, 493.88, 554.37, 659.25, 739.99];
  const MOTIF = [0, -1, 2, -1, 4, 3, -1, 2, 0, -1, 5, -1, 4, -1, 2, -1, 0, -1, 3, -1, 2, -1, 1, -1];
  const MOTIF2 = [4, -1, -1, 5, -1, 4, 2, -1, 3, -1, -1, 2, -1, 1, 0, -1];
  const ARP = [0, 2, 4, 2, 5, 4, 2, 4, 0, 2, 4, 5, 7, 5, 4, 2];
  const ROOTS = [110.0, 87.31, 130.81, 98.0]; // Am F C G

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        ctx = new AC();
      } catch (e) {
        ctx = null;
        return;
      }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.5;
      sfxBus.connect(master);
      musBus = ctx.createGain();
      musBus.gain.value = 0.3;
      musBus.connect(master);
      // 简单回声，给音乐一点空间感
      const delay = ctx.createDelay(1);
      delay.delayTime.value = 0.34;
      const fb = ctx.createGain();
      fb.gain.value = 0.38;
      const wet = ctx.createGain();
      wet.gain.value = 0.55;
      musBus.connect(delay);
      delay.connect(fb);
      fb.connect(delay);
      delay.connect(wet);
      wet.connect(master);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      nextT = ctx.currentTime + 0.1;
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(sfxBus);
    o.start(t);
    o.stop(t + dur + 0.03);
  }

  function noise(dur, vol, f1, f2, q, type, delay) {
    if (!ctx) return;
    const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type || 'bandpass';
    f.Q.value = q || 1;
    f.frequency.setValueAtTime(f1, t);
    if (f2) f.frequency.exponentialRampToValueAtTime(Math.max(30, f2), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(sfxBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.03);
  }

  // 音乐音符
  function mNote(freq, t, dur, vol, type, bus) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'triangle';
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus || musBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function mPad(freqs, t, dur, vol) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 520;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + dur * 0.35);
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    f.connect(g);
    g.connect(musBus);
    freqs.forEach((fr, i) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = fr;
      o.detune.value = i % 2 ? 7 : -7;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }
  function mHat(t, vol) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 6000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    s.connect(f);
    f.connect(g);
    g.connect(musBus);
    s.start(t, Math.random() * 0.5);
    s.stop(t + 0.08);
  }

  function stepDur() {
    return mode === 'boss' ? 0.19 : mode === 'dawn' ? 0.42 : mode === 'title' ? 0.5 : 0.46;
  }

  function playStep(i, t) {
    if (mode === 'night' || mode === 'title') {
      const bar = Math.floor(i / 8) % 4;
      if (i % 8 === 0) {
        const r = ROOTS[bar];
        mPad([r, r * 1.5, r * 2, r * (bar === 0 ? 1.2 : 1.25)], t, stepDur() * 8.4, 0.05);
        mNote(r / 2, t, stepDur() * 6, 0.16, 'sine');
      }
      const useSecond = Math.floor(i / 16) % 2 === 1;
      const m = (useSecond ? MOTIF2 : MOTIF)[i % 16];
      if (m >= 0) {
        const idx = clamp(m + (bar === 1 ? -1 : 0), 0, MINOR.length - 1);
        mNote(MINOR[idx], t, 1.3, mode === 'title' ? 0.11 : 0.09, 'triangle');
        if (mode === 'title' && i % 4 === 0) mNote(MINOR[idx] * 2, t + 0.02, 0.9, 0.03, 'sine');
      }
    } else if (mode === 'boss') {
      const bar = Math.floor(i / 16) % 4;
      if (i % 16 === 0) {
        const r = ROOTS[bar];
        mPad([r, r * 1.2, r * 1.5], t, stepDur() * 16.5, 0.055);
      }
      if (i % 2 === 0) mNote(ROOTS[bar] / 2, t, 0.22, 0.22, 'square');
      mNote(MINOR[ARP[i % 16] + (bar === 3 ? 1 : 0)] / 2, t, 0.2, 0.085, 'sawtooth');
      if (i % 2 === 1) mHat(t, 0.05);
      if (i % 4 === 0) mNote(MINOR[5], t, 0.3, 0.06, 'triangle');
    } else if (mode === 'dawn') {
      const bar = Math.floor(i / 8) % 4;
      if (i % 8 === 0) {
        const r = [220.0, 174.61, 261.63, 196.0][bar];
        mPad([r, r * 1.25, r * 1.5, r * 2], t, stepDur() * 8.4, 0.06);
        mNote(r / 2, t, stepDur() * 6, 0.14, 'sine');
      }
      const seq = [0, 2, 4, 5, 7, 5, 4, 2];
      if (i % 2 === 0 || Math.random() < 0.4) {
        const idx = clamp(seq[(i + bar * 3) % 8] + (bar === 2 ? 1 : 0), 0, MAJOR.length - 1);
        mNote(MAJOR[idx], t, 1.5, 0.1, 'triangle');
        mNote(MAJOR[idx] * 2, t + 0.03, 1.0, 0.03, 'sine');
      }
    }
  }

  function setMode(m) {
    if (mode === m) return;
    mode = m;
    step = 0;
    if (ctx) nextT = ctx.currentTime + 0.15;
  }

  function update() {
    if (!ctx || muted || mode === 'none' || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (nextT < now) nextT = now + 0.05;
    let guard = 0;
    while (nextT < now + 0.3 && guard++ < 16) {
      playStep(step, nextT);
      nextT += stepDur();
      step++;
    }
  }

  function toggleMute() {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 0.9;
    return muted;
  }

  // ---------------- 音效 ----------------
  let pickChain = 0, pickLast = 0;
  const sfx = {
    swing(heavy) {
      noise(heavy ? 0.2 : 0.13, heavy ? 0.34 : 0.24, heavy ? 1800 : 1400, heavy ? 260 : 420, 0.9);
      tone(heavy ? 190 : 260, heavy ? 0.16 : 0.1, 'triangle', 0.07, heavy ? 90 : 140);
    },
    hit(heavy) {
      noise(0.09, 0.42, 2600, 700, 0.7);
      tone(heavy ? 130 : 180, 0.12, 'sine', 0.42, 55);
      if (heavy) tone(660, 0.12, 'triangle', 0.12, 330, 0.01);
    },
    block() {
      tone(150, 0.1, 'square', 0.1, 110);
      noise(0.06, 0.18, 900, 500, 2);
    },
    kill() {
      noise(0.22, 0.3, 1600, 180, 0.8);
      tone(320, 0.25, 'sawtooth', 0.12, 60);
    },
    pickup() {
      const now = performance.now();
      if (now - pickLast > 900) pickChain = 0;
      pickLast = now;
      const f = MINOR[clamp(4 + pickChain, 0, MINOR.length - 1)] * 2;
      pickChain = Math.min(pickChain + 1, 5);
      tone(f, 0.14, 'triangle', 0.16);
      tone(f * 1.5, 0.1, 'sine', 0.07, 0, 0.03);
    },
    lantern() {
      noise(0.7, 0.3, 300, 3200, 0.6);
      [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, 0.9, 'triangle', 0.16, 0, 0.08 + i * 0.09));
      tone(110, 1.1, 'sine', 0.3, 0, 0.05);
    },
    hurt() {
      tone(300, 0.24, 'sawtooth', 0.22, 90);
      noise(0.16, 0.3, 1200, 300, 0.8);
    },
    dash() {
      noise(0.16, 0.2, 500, 2400, 0.7);
    },
    blip(pitch) {
      tone(520 + (pitch || 0) * 60 + Math.random() * 40, 0.035, 'square', 0.035);
    },
    select() {
      tone(660, 0.06, 'triangle', 0.12);
    },
    confirm() {
      tone(523.25, 0.09, 'triangle', 0.16);
      tone(783.99, 0.14, 'triangle', 0.16, 0, 0.07);
    },
    levelup() {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.5, 'triangle', 0.18, 0, i * 0.075));
      noise(0.6, 0.12, 800, 5000, 0.5);
    },
    quest() {
      tone(587.33, 0.16, 'triangle', 0.16);
      tone(880, 0.3, 'triangle', 0.16, 0, 0.12);
    },
    roar() {
      tone(95, 1.0, 'sawtooth', 0.32, 42);
      tone(142, 0.9, 'square', 0.12, 60);
      noise(0.9, 0.34, 400, 90, 0.6, 'lowpass');
    },
    gate() {
      noise(1.1, 0.26, 4000, 300, 0.5);
      [880, 659.25, 523.25, 392].forEach((f, i) => tone(f, 0.6, 'sine', 0.12, 0, i * 0.11));
    },
    shoot() {
      tone(420, 0.14, 'square', 0.07, 160);
      noise(0.08, 0.12, 900, 400, 1.2);
    },
    shatter() {
      noise(0.9, 0.5, 5000, 500, 0.5);
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, 0, i * 0.04));
      tone(80, 0.8, 'sine', 0.4, 40);
    },
    death() {
      tone(220, 1.0, 'triangle', 0.25, 55);
      tone(164.8, 1.2, 'sine', 0.2, 41, 0.15);
      noise(0.8, 0.16, 1200, 120, 0.6);
    },
    meow() {
      tone(760, 0.13, 'triangle', 0.12, 980);
      tone(980, 0.24, 'triangle', 0.12, 620, 0.12);
    },
    purr() {
      for (let i = 0; i < 6; i++) tone(70 + (i % 2) * 14, 0.09, 'sawtooth', 0.06, 0, i * 0.085);
    },
    dawn() {
      [220, 277.18, 329.63, 440, 554.37, 659.25].forEach((f, i) => tone(f, 2.4, 'triangle', 0.14, 0, i * 0.16));
      noise(1.8, 0.16, 400, 6000, 0.5);
    },
    denie() {
      tone(196, 0.12, 'square', 0.09, 150);
    },
  };

  return {
    unlock,
    update,
    setMode,
    toggleMute,
    sfx,
    get muted() {
      return muted;
    },
    get mode() {
      return mode;
    },
  };
})();
