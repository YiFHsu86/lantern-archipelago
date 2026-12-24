(function (global) {
  'use strict';

  function createAudio() {
    let ctx = null;
    let enabled = true;
    let masterGain = null;
    let seaGain = null;
    let started = false;

    function ensureContext() {
      if (!enabled) return null;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        try {
          ctx = new AudioCtx();
          masterGain = ctx.createGain();
          masterGain.gain.value = 0.35;
          masterGain.connect(ctx.destination);
          startSeaAmbience();
          started = true;
        } catch (e) {
          return null;
        }
      }
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function startSeaAmbience() {
      if (!ctx || !masterGain) return;
      const bufSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < bufSize; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 2.4;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 320;

      seaGain = ctx.createGain();
      seaGain.gain.value = 0.09;

      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.16;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.04;
      lfo.connect(lfoGain);
      lfoGain.connect(seaGain.gain);
      lfo.start();

      noise.connect(filter);
      filter.connect(seaGain);
      seaGain.connect(masterGain);
      noise.start();
    }

    function tone(freq, dur, type, vol, slideTo) {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(vol || 0.2, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    function noiseBurst(dur, freq, vol) {
      const c = ensureContext();
      if (!c || !masterGain) return;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = freq || 600;
      const g = c.createGain();
      g.gain.value = vol || 0.12;
      src.connect(f);
      f.connect(g);
      g.connect(masterGain);
      src.start();
    }

    return {
      unlock: function () {
        ensureContext();
      },
      toggle: function () {
        enabled = !enabled;
        if (masterGain && ctx) {
          masterGain.gain.setTargetAtTime(enabled ? 0.35 : 0.0, ctx.currentTime, 0.05);
        }
        return enabled;
      },
      isEnabled: function () {
        return enabled;
      },
      isStarted: function () {
        return started;
      },
      playFootstep: function () {
        noiseBurst(0.05, 420 + Math.random() * 160, 0.06);
      },
      playBoard: function () {
        tone(170, 0.16, 'triangle', 0.22, 240);
        noiseBurst(0.14, 720, 0.1);
      },
      playDisembark: function () {
        tone(230, 0.14, 'triangle', 0.2, 150);
        noiseBurst(0.09, 500, 0.08);
      },
      playPulse: function () {
        tone(523.25, 0.35, 'sine', 0.18, 659.25);
        tone(783.99, 0.45, 'triangle', 0.1, 783.99);
      },
      playQuestStep: function () {
        const notes = [523.25, 659.25, 783.99];
        notes.forEach(function (n, idx) {
          setTimeout(function () {
            tone(n, 0.32, 'triangle', 0.22);
          }, idx * 95);
        });
      },
      playLighthouseLit: function () {
        const notes = [392.0, 493.88, 587.33, 783.99, 987.77];
        notes.forEach(function (n, idx) {
          setTimeout(function () {
            tone(n, 0.75, 'triangle', 0.24);
          }, idx * 120);
        });
      }
    };
  }

  global.LanternAudio = { createAudio };
})(window);
