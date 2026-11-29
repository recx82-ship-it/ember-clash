// Ember Clash — audio.js
// Every sound is synthesized live with WebAudio: oscillators for thuds and
// zaps, filtered noise for impacts. There are no audio files and no network
// requests. The context is created lazily on the first user gesture so the
// browser's autoplay rules are respected.
(function () {
  'use strict';

  var ctx = null;
  var master = null;
  var muted = false;
  var droneNodes = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    var t = ctx.currentTime;
    var osc = ctx.createOscillator();
    var g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, filterFreq, type) {
    if (!ensure() || muted) return;
    var t = ctx.currentTime;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var filter = ctx.createBiquadFilter();
    filter.type = type || 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    var g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
  }

  var Sounds = {
    unlock: function () { ensure(); },
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; },
    jab: function () { noise(0.08, 0.22, 2400, 'bandpass'); tone(180, 0.07, 'square', 0.10, 90); },
    kick: function () { noise(0.12, 0.3, 1400, 'lowpass'); tone(120, 0.12, 'sine', 0.28, 55); },
    sweep: function () { noise(0.14, 0.26, 900, 'lowpass'); tone(95, 0.14, 'triangle', 0.22, 50); },
    block: function () { tone(320, 0.06, 'square', 0.12, 260); noise(0.05, 0.12, 3200, 'highpass'); },
    jump: function () { tone(220, 0.12, 'sine', 0.10, 480); },
    dash: function () { noise(0.10, 0.16, 1800, 'bandpass'); },
    special: function () { tone(140, 0.35, 'sawtooth', 0.16, 880); noise(0.25, 0.18, 2600, 'bandpass'); },
    projectile: function () { tone(520, 0.22, 'sawtooth', 0.10, 180); },
    ko: function () {
      tone(220, 0.5, 'sawtooth', 0.22, 40);
      noise(0.45, 0.35, 700, 'lowpass');
      tone(55, 0.6, 'sine', 0.3, 30);
    },
    round: function () { tone(440, 0.12, 'square', 0.14); tone(660, 0.18, 'square', 0.14); },
    select: function () { tone(520, 0.07, 'square', 0.12); tone(780, 0.10, 'square', 0.12); },
    move: function () { tone(300, 0.05, 'square', 0.08, 340); },
    win: function () {
      var notes = [523, 659, 784, 1047];
      for (var i = 0; i < notes.length; i++) {
        (function (f, delay) {
          setTimeout(function () { tone(f, 0.22, 'triangle', 0.16); }, delay);
        })(notes[i], i * 110);
      }
    },
    // A low dusk drone under the fight: two detuned sines through a slow LFO.
    startDrone: function () {
      if (!ensure() || muted || droneNodes) return;
      var g = ctx.createGain();
      g.gain.value = 0.045;
      var o1 = ctx.createOscillator();
      var o2 = ctx.createOscillator();
      o1.type = 'sine'; o1.frequency.value = 55;
      o2.type = 'sine'; o2.frequency.value = 55.7;
      var lfo = ctx.createOscillator();
      var lfoGain = ctx.createGain();
      lfo.frequency.value = 0.08;
      lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain);
      lfoGain.connect(g.gain);
      o1.connect(g); o2.connect(g); g.connect(master);
      o1.start(); o2.start(); lfo.start();
      droneNodes = { o1: o1, o2: o2, lfo: lfo, g: g };
    },
    stopDrone: function () {
      if (!droneNodes) return;
      try { droneNodes.o1.stop(); droneNodes.o2.stop(); droneNodes.lfo.stop(); } catch (e) { /* already stopped */ }
      droneNodes = null;
    },
  };

  window.EC.Audio = Sounds;
})();
