// Ember Clash — stage.js
// The dusk rooftop arena, drawn procedurally on every frame: a purple-to-
// ember sky, a low sun, two layers of skyline, and the rooftop itself with
// a parapet, an AC unit, a blinking antenna and a water tower. No image
// files, no network — the whole stage is canvas code.
(function () {
  'use strict';

  var W = 1280;
  var H = 720;

  // Fixed skyline silhouettes so the stage is identical every frame.
  var farBuildings = [];
  var nearBuildings = [];
  (function seedSkyline() {
    var x = -20;
    while (x < W + 40) {
      var w = 60 + Math.random() * 90;
      farBuildings.push({ x: x, w: w, h: 150 + Math.random() * 130 });
      x += w + 8 + Math.random() * 30;
    }
    x = -40;
    while (x < W + 60) {
      var w2 = 90 + Math.random() * 110;
      nearBuildings.push({ x: x, w: w2, h: 90 + Math.random() * 90, lit: Math.random() });
      x += w2 + 14 + Math.random() * 40;
    }
  })();

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function draw(ctx, time, groundY) {
    // Sky: deep violet at the top, burning ember at the horizon.
    var sky = ctx.createLinearGradient(0, 0, 0, groundY);
    sky.addColorStop(0, '#241640');
    sky.addColorStop(0.45, '#4a2358');
    sky.addColorStop(0.75, '#a03d55');
    sky.addColorStop(1, '#ff7e4a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, groundY + 2);

    // Stars fading in at the top of the sky.
    ctx.fillStyle = '#ffffff';
    for (var s = 0; s < 40; s++) {
      var sx = (s * 397) % W;
      var sy = (s * 173) % 170;
      ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(s * 1.7 + time * 0.7));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;

    // Low sun, half-sunk behind the skyline, with a warm halo.
    var sunX = 640, sunY = 470, sunR = 74;
    var halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 220);
    halo.addColorStop(0, 'rgba(255, 190, 90, 0.55)');
    halo.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 220, sunY - 220, 440, 440);
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff9d4d';
    ctx.beginPath();
    ctx.arc(sunX, sunY + 8, sunR - 10, 0, Math.PI * 2);
    ctx.fill();

    // Far skyline.
    ctx.fillStyle = '#3a2350';
    for (var i = 0; i < farBuildings.length; i++) {
      var b = farBuildings[i];
      ctx.fillRect(b.x, groundY - b.h, b.w, b.h);
      if (b.w > 70) ctx.fillRect(b.x + b.w * 0.3, groundY - b.h - 14, b.w * 0.22, 14);
    }
    // Near skyline, with a few lit windows.
    ctx.fillStyle = '#2a183c';
    for (var j = 0; j < nearBuildings.length; j++) {
      var n = nearBuildings[j];
      ctx.fillRect(n.x, groundY - n.h, n.w, n.h);
      ctx.fillStyle = 'rgba(255, 214, 120, 0.75)';
      for (var k = 0; k < 4; k++) {
        if (((j * 7 + k * 3) % 5) < 2) {
          ctx.fillRect(n.x + 10 + k * 18, groundY - n.h + 14 + ((j + k) % 3) * 22, 8, 10);
        }
      }
      ctx.fillStyle = '#2a183c';
    }

    // Rooftop floor: dark slabs with a warm edge where the sun hits.
    var floor = ctx.createLinearGradient(0, groundY, 0, H);
    floor.addColorStop(0, '#4a3a4e');
    floor.addColorStop(0.12, '#3a2d3d');
    floor.addColorStop(1, '#241c26');
    ctx.fillStyle = floor;
    ctx.fillRect(0, groundY, W, H - groundY);
    ctx.strokeStyle = 'rgba(255, 160, 90, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, groundY + 1);
    ctx.lineTo(W, groundY + 1);
    ctx.stroke();
    // Slab seams.
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    for (var s2 = 0; s2 < 6; s2++) {
      var lx = 140 + s2 * 200;
      ctx.beginPath();
      ctx.moveTo(lx, groundY + 6);
      ctx.lineTo(lx - 40, H);
      ctx.stroke();
    }

    // Parapet wall at the back of the roof.
    ctx.fillStyle = '#332638';
    ctx.fillRect(0, groundY - 26, W, 26);
    ctx.fillStyle = '#4a3550';
    ctx.fillRect(0, groundY - 30, W, 6);

    // AC unit, left side.
    ctx.fillStyle = '#2c2230';
    roundRect(ctx, 84, groundY - 78, 92, 52, 6);
    ctx.fill();
    ctx.fillStyle = '#1a121d';
    ctx.fillRect(96, groundY - 70, 68, 8);
    ctx.fillRect(96, groundY - 56, 68, 8);
    ctx.fillRect(96, groundY - 42, 68, 8);
    ctx.strokeStyle = '#57405e';
    ctx.lineWidth = 2;
    ctx.strokeRect(84, groundY - 78, 92, 52);

    // Antenna with a blinking red light, right side.
    ctx.strokeStyle = '#241a28';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1150, groundY - 26);
    ctx.lineTo(1150, groundY - 190);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(1150, groundY - 150);
    ctx.lineTo(1112, groundY - 128);
    ctx.moveTo(1150, groundY - 150);
    ctx.lineTo(1188, groundY - 128);
    ctx.stroke();
    var blink = 0.4 + 0.6 * (Math.sin(time * 2.4) > 0 ? 1 : 0.15);
    ctx.globalAlpha = blink;
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath();
    ctx.arc(1150, groundY - 194, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // Water tower silhouette, far right.
    ctx.fillStyle = '#241a2e';
    ctx.fillRect(1206, groundY - 120, 8, 94);
    ctx.fillRect(1226, groundY - 120, 8, 94);
    roundRect(ctx, 1196, groundY - 168, 52, 50, 10);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(1196, groundY - 168);
    ctx.lineTo(1222, groundY - 190);
    ctx.lineTo(1248, groundY - 168);
    ctx.closePath();
    ctx.fill();

    // String lights across the top, swaying gently.
    ctx.strokeStyle = 'rgba(20, 12, 24, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 96);
    ctx.quadraticCurveTo(640, 150, W, 92);
    ctx.stroke();
    for (var b2 = 0; b2 < 13; b2++) {
      var t = b2 / 12;
      var bx = t * W;
      var by = 96 + Math.sin(t * Math.PI) * 52 + Math.sin(time * 1.3 + b2) * 2;
      var cols = ['#ffd76b', '#ff9d5c', '#7fe3d0', '#ff6b81'];
      ctx.fillStyle = cols[b2 % 4];
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.arc(bx, by + 8, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  window.EC.Stage = { draw: draw, width: W, height: H };
})();
