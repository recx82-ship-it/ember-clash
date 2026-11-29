// Ember Clash — render.js
// Everything that is not the stage or a fighter: health bars, super meters,
// the round timer, round pips, banners (ROUND 1 / FIGHT! / K.O.), and the
// title, character-select and win screens. All text is canvas text — no
// fonts are loaded over the network.
(function () {
  'use strict';

  var W = 1280;
  var H = 720;

  function bar(ctx, x, y, w, h, frac, color, dark, flip) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 14, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 6);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 4);
    ctx.fill();
    var fw = Math.max(0, w * Math.min(1, Math.max(0, frac)));
    if (fw > 0) {
      var grad = ctx.createLinearGradient(x, y, x + w, y);
      grad.addColorStop(0, color);
      grad.addColorStop(1, '#ffffff');
      ctx.fillStyle = grad;
      ctx.beginPath();
      if (flip) {
        ctx.roundRect(x + w - fw, y, fw, h, 4);
      } else {
        ctx.roundRect(x, y, fw, h, 4);
      }
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 6);
    ctx.stroke();
    ctx.restore();
  }

  function drawHud(ctx, game) {
    var f1 = game.fighters[0];
    var f2 = game.fighters[1];

    // Health bars, angled toward the centre.
    bar(ctx, 40, 26, 480, 26, f1.hp / 100, f1.def.color, '#3a0d0d', false);
    bar(ctx, 760, 26, 480, 26, f2.hp / 100, f2.def.color, '#3a0d0d', true);

    // Names and round pips.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(f1.def.name + '  ·  ' + f1.def.title, 44, 82);
    ctx.textAlign = 'right';
    ctx.fillText(f2.def.title + '  ·  ' + f2.def.name, 1236, 82);
    for (var i = 0; i < 2; i++) {
      ctx.fillStyle = i < f1.roundsWon ? '#ffd21f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(56 + i * 26, 100, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = i < f2.roundsWon ? '#ffd21f' : 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(1224 - i * 26, 100, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Timer in the middle.
    ctx.fillStyle = 'rgba(10, 6, 14, 0.85)';
    ctx.beginPath();
    ctx.arc(640, 52, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd76b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffd76b';
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(Math.max(0, Math.ceil(game.timeLeft))), 640, 64);

    // Super meters along the bottom corners.
    bar(ctx, 40, 668, 300, 14, f1.meter / 100, '#b06bff', '#241433', false);
    bar(ctx, 940, 668, 300, 14, f2.meter / 100, '#b06bff', '#241433', true);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#e9d5ff';
    ctx.textAlign = 'left';
    ctx.fillText('SUPER — ' + f1.def.special.name + '  (' + Math.floor(f1.meter) + '%)', 44, 660);
    ctx.textAlign = 'right';
    ctx.fillText('SUPER — ' + f2.def.special.name + '  (' + Math.floor(f2.meter) + '%)', 1236, 660);

    // "SPECIAL READY" flash when a meter is full enough.
    if (f1.meter >= 35) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(game.time * 6);
      ctx.fillStyle = '#ffd21f';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('◆ SPECIAL READY — press H', 44, 700);
      ctx.globalAlpha = 1;
    }
    if (f2.meter >= 35) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(game.time * 6);
      ctx.fillStyle = '#ffd21f';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText("◆ SPECIAL READY — press '", 1236, 700);
      ctx.globalAlpha = 1;
    }
  }

  function bigBanner(ctx, text, sub, color, scale) {
    ctx.save();
    ctx.translate(W / 2, 300);
    ctx.scale(scale, scale);
    ctx.textAlign = 'center';
    ctx.font = '900 110px system-ui, sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(10, 6, 14, 0.9)';
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    if (sub) {
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeText(sub, 0, 52);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sub, 0, 52);
    }
    ctx.restore();
  }

  function drawTitle(ctx, game) {
    ctx.fillStyle = 'rgba(16, 8, 24, 0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.font = '900 96px system-ui, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(10, 6, 14, 0.9)';
    ctx.strokeText('EMBER CLASH', 640, 210);
    var grad = ctx.createLinearGradient(420, 140, 860, 230);
    grad.addColorStop(0, '#ff7a2f');
    grad.addColorStop(0.5, '#ffd21f');
    grad.addColorStop(1, '#ff3d00');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', 640, 210);
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText('Four fighters. One rooftop. Dusk falls — fight for it.', 640, 262);

    var pulse = 0.65 + 0.35 * Math.sin(game.time * 3);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('ENTER — 2 Players (same keyboard)', 640, 380);
    ctx.fillText('C — Versus CPU', 640, 424);
    ctx.globalAlpha = 1;

    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = '#d8c8de';
    ctx.fillText('P1: A/D move · W jump · S crouch · F jab · G kick · V sweep · H special · Shift dash', 640, 520);
    ctx.fillText('P2: ←/→ move · ↑ jump · ↓ crouch · , jab · . kick · / sweep · \' special · Shift dash', 640, 552);
    ctx.fillText('Block by holding away from your foe. Sweeps beat a standing block — crouch to stop them.', 640, 584);
    ctx.fillText('Best of 3 rounds · 60 seconds · Special costs 35 super', 640, 616);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#9a8aa0';
    ctx.fillText('M — mute · An original game: art, sounds and fighters made for this bounty.', 640, 664);
  }

  function fighterCard(ctx, x, y, w, h, def, selected, cursor) {
    ctx.save();
    ctx.fillStyle = selected ? 'rgba(255, 210, 31, 0.16)' : 'rgba(12, 7, 18, 0.72)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = cursor ? '#ffd21f' : 'rgba(255,255,255,0.35)';
    ctx.lineWidth = cursor ? 4 : 2;
    ctx.stroke();
    // Big colour panel with the fighter's silhouette marker.
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.roundRect(x + 14, y + 14, w - 28, 150, 10);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.name[0], x + w / 2, y + 118);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(def.name, x + w / 2, y + 206);
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillStyle = '#e9d5ff';
    ctx.fillText(def.title, x + w / 2, y + 234);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#d8c8de';
    wrapText(ctx, def.blurb, x + w / 2, y + 264, w - 36, 21);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = def.light;
    ctx.fillText('Special: ' + def.special.name, x + w / 2, y + h - 18);
    ctx.restore();
  }

  function wrapText(ctx, text, cx, y, maxW, lineH) {
    var words = text.split(' ');
    var line = '';
    var yy = y;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, cx, yy);
        line = words[i];
        yy += lineH;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, cx, yy);
  }

  function drawSelect(ctx, game) {
    ctx.fillStyle = 'rgba(16, 8, 24, 0.55)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(10, 6, 14, 0.9)';
    ctx.strokeText('CHOOSE YOUR FIGHTER', 640, 92);
    ctx.fillText('CHOOSE YOUR FIGHTER', 640, 92);

    var defs = window.EC.CONFIG.fighters;
    var cardW = 260, cardH = 380, gap = 28;
    var total = defs.length * cardW + (defs.length - 1) * gap;
    var x0 = (W - total) / 2;
    for (var i = 0; i < defs.length; i++) {
      var x = x0 + i * (cardW + gap);
      var p1Here = game.selectCursor[0] === i;
      var p2Here = game.selectCursor[1] === i;
      fighterCard(ctx, x, 130, cardW, cardH, defs[i],
        game.selectLocked[0] === i || game.selectLocked[1] === i,
        p1Here || p2Here);
      // Cursor tags.
      if (p1Here || game.selectLocked[0] === i) {
        ctx.fillStyle = '#ff7a2f';
        ctx.font = '900 20px system-ui, sans-serif';
        ctx.fillText(game.selectLocked[0] === i ? 'P1 ✓' : 'P1', x + cardW / 2, 118);
      }
      if (p2Here || game.selectLocked[1] === i) {
        ctx.fillStyle = '#2fd6c8';
        ctx.font = '900 20px system-ui, sans-serif';
        ctx.fillText(game.selectLocked[1] === i ? 'P2 ✓' : 'P2', x + cardW / 2, p1Here || game.selectLocked[0] === i ? 96 : 118);
      }
    }
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText(game.cpuMode
      ? 'P1: A/D to pick, F to lock in — the CPU picks its own fighter.'
      : 'P1: A/D to pick, F to lock in · P2: ←/→ to pick, , to lock in', 640, 570);
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillStyle = '#d8c8de';
    ctx.fillText('Esc — back to title', 640, 606);
  }

  function drawWin(ctx, game) {
    ctx.fillStyle = 'rgba(16, 8, 24, 0.6)';
    ctx.fillRect(0, 0, W, H);
    var winner = game.fighters[game.winner];
    ctx.textAlign = 'center';
    ctx.font = '900 84px system-ui, sans-serif';
    ctx.lineWidth = 12;
    ctx.strokeStyle = 'rgba(10, 6, 14, 0.9)';
    ctx.strokeText(winner.def.name + ' WINS', 640, 300);
    ctx.fillStyle = winner.def.color;
    ctx.fillText(winner.def.name + ' WINS', 640, 300);
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(winner.def.title + ' takes the rooftop, ' + winner.roundsWon + ' rounds to ' +
      game.fighters[1 - game.winner].roundsWon + '.', 640, 360);
    var pulse = 0.65 + 0.35 * Math.sin(game.time * 3);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('ENTER — fight again', 640, 450);
    ctx.globalAlpha = 1;
  }

  window.EC.Render = {
    drawHud: drawHud,
    bigBanner: bigBanner,
    drawTitle: drawTitle,
    drawSelect: drawSelect,
    drawWin: drawWin,
  };
})();
