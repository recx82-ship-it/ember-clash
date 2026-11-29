// Ember Clash — particles.js
// Hit sparks, dust, drifting embers and K.O. bursts. Particles are pure
// visual feedback: they never affect the match, and they are drawn after the
// fighters so the impact always reads on top.
(function () {
  'use strict';

  var parts = [];
  var embers = [];

  function spawnSpark(x, y, color, power) {
    var n = 10 + Math.floor(power * 10);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 120 + Math.random() * 320 * power;
      parts.push({
        kind: 'spark', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0.22 + Math.random() * 0.18, max: 0.4,
        color: color, size: 2 + Math.random() * 3,
      });
    }
    // One bright core flash at the impact point.
    parts.push({ kind: 'flash', x: x, y: y, vx: 0, vy: 0, life: 0.09, max: 0.09, color: '#ffffff', size: 14 + power * 16 });
  }

  function spawnDust(x, y, count) {
    for (var i = 0; i < (count || 6); i++) {
      parts.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 90, vy: -20 - Math.random() * 50,
        life: 0.4 + Math.random() * 0.3, max: 0.7,
        color: '#c9b8a3', size: 4 + Math.random() * 6,
      });
    }
  }

  function spawnBurst(x, y, color) {
    for (var i = 0; i < 46; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 90 + Math.random() * 480;
      parts.push({
        kind: 'spark', x: x, y: y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120,
        life: 0.5 + Math.random() * 0.5, max: 1.0,
        color: Math.random() < 0.5 ? color : '#ffd76b', size: 2 + Math.random() * 4,
      });
    }
    parts.push({ kind: 'flash', x: x, y: y, vx: 0, vy: 0, life: 0.16, max: 0.16, color: '#ffffff', size: 60 });
    parts.push({ kind: 'ring', x: x, y: y, vx: 0, vy: 0, life: 0.4, max: 0.4, color: color, size: 10 });
  }

  function spawnTrail(x, y, color) {
    parts.push({
      kind: 'trail', x: x, y: y, vx: 0, vy: 0,
      life: 0.22, max: 0.22, color: color, size: 9 + Math.random() * 5,
    });
  }

  // Ambient embers drift up across the rooftop forever; seeded lazily.
  function update(dt, width, groundY) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 900 * dt;
      if (p.kind === 'dust') { p.vx *= 0.96; p.vy *= 0.96; }
      if (p.kind === 'ring') p.size += 620 * dt;
    }
    if (embers.length < 26) {
      embers.push({
        x: Math.random() * width, y: groundY + Math.random() * 40,
        vy: -(14 + Math.random() * 30), vx: (Math.random() - 0.5) * 12,
        size: 1.5 + Math.random() * 2.5, phase: Math.random() * Math.PI * 2,
      });
    }
    for (var j = 0; j < embers.length; j++) {
      var e = embers[j];
      e.y += e.vy * dt;
      e.x += e.vx * dt + Math.sin(e.phase + performance.now() / 900) * 8 * dt;
      if (e.y < 60) { e.y = groundY + 20; e.x = Math.random() * width; }
    }
  }

  function draw(ctx) {
    // Embers behind everything.
    for (var j = 0; j < embers.length; j++) {
      var e = embers[j];
      var tw = 0.45 + 0.35 * Math.sin(e.phase + performance.now() / 500);
      ctx.globalAlpha = Math.max(0.1, tw);
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var t = Math.max(0, p.life / p.max);
      if (p.kind === 'spark') {
        ctx.globalAlpha = t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size * 0.7;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        ctx.stroke();
      } else if (p.kind === 'flash') {
        ctx.globalAlpha = t * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + t * 0.5), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'ring') {
        ctx.globalAlpha = t;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 4 * t + 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'dust') {
        ctx.globalAlpha = t * 0.4;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1.6 - t * 0.6), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'trail') {
        ctx.globalAlpha = t * 0.8;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * t, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function clear() {
    parts.length = 0;
  }

  window.EC.Particles = {
    spawnSpark: spawnSpark,
    spawnDust: spawnDust,
    spawnBurst: spawnBurst,
    spawnTrail: spawnTrail,
    update: update,
    draw: draw,
    clear: clear,
  };
})();
