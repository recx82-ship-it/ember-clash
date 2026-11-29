// Ember Clash — game.js
// The match itself: states (title → select → fight → round end → win),
// hit resolution, blocking and chip damage, projectiles and specials,
// screen shake, hitstop and slow-mo K.O., the CPU opponent, and the
// ?shot=1..4 staging hook that freezes deterministic renders for the
// screenshots. Fighter movement lives in fighter.js; this file decides
// what happens when two fighters meet.
(function () {
  'use strict';

  var CFG = window.EC.CONFIG;
  var Input = window.EC.Input;
  var Audio = window.EC.Audio;
  var Particles = window.EC.Particles;
  var Stage = window.EC.Stage;
  var Render = window.EC.Render;
  var Fighter = window.EC.Fighter;

  var projectiles = [];
  var groundWaves = [];

  var Game = {
    state: 'title', // title | select | fight | roundEnd | matchEnd
    fighters: [],
    round: 1,
    timeLeft: CFG.roundTime,
    time: 0,
    banner: null, // { text, sub, color, t, dur }
    hitstopT: 0,
    shakeT: 0,
    shakeMag: 0,
    slowmoT: 0,
    frozen: false,
    cpuMode: false,
    selectCursor: [0, 3],
    selectLocked: [-1, -1],
    winner: -1,
    roundWinner: -1,
    ai: { thinkT: 0, plan: 'approach', planT: 0, attackCooldown: 0, wantSpecial: false },
    shotMode: 0,
  };

  function showBanner(text, sub, color, dur) {
    Game.banner = { text: text, sub: sub || '', color: color || '#ffd21f', t: 0, dur: dur || 1.1 };
  }

  function makeFighters(i1, i2) {
    var d1 = CFG.fighters[i1];
    var d2 = CFG.fighters[i2];
    var f1 = new Fighter(d1, 0, 420, 1);
    var f2 = new Fighter(d2, 1, 860, -1);
    return [f1, f2];
  }

  function startMatch() {
    Game.fighters = makeFighters(Game.selectLocked[0], Game.selectLocked[1]);
    Game.round = 1;
    Game.timeLeft = CFG.roundTime;
    Game.winner = -1;
    Game.roundWinner = -1;
    Game.fighters[0].roundsWon = 0;
    Game.fighters[1].roundsWon = 0;
    projectiles.length = 0;
    groundWaves.length = 0;
    Particles.clear();
    startRound();
  }

  function startRound() {
    var f1 = Game.fighters[0];
    var f2 = Game.fighters[1];
    f1.resetForRound(420, 1);
    f2.resetForRound(860, -1);
    Game.timeLeft = CFG.roundTime;
    Game.state = 'fight';
    Game.hitstopT = 0;
    Game.slowmoT = 0;
    Game.roundWinner = -1;
    showBanner('ROUND ' + Game.round, '', '#ffffff', 0.9);
    setTimeout(function () {
      if (Game.state === 'fight') {
        showBanner('FIGHT!', '', '#ff3d00', 0.7);
        Audio.round();
      }
    }, 900);
    Audio.startDrone();
  }

  function endRound(winnerIndex, byTimeout) {
    if (Game.state !== 'fight') return;
    Game.state = 'roundEnd';
    Game.roundWinner = winnerIndex;
    Game.slowmoT = 1.4;
    var loser = Game.fighters[1 - winnerIndex];
    var winner = Game.fighters[winnerIndex];
    if (loser.state !== 'ko') {
      loser.state = 'ko';
      loser.stateT = 0;
    }
    winner.state = 'win';
    winner.stateT = 0;
    winner.roundsWon++;
    Particles.spawnBurst(loser.x, loser.y - 90, loser.def.color);
    Game.shakeT = 0.5;
    Game.shakeMag = 14;
    Audio.ko();
    Audio.stopDrone();
    showBanner(byTimeout ? 'TIME UP' : 'K.O.!', winner.def.name + ' takes round ' + Game.round, '#ff3d00', 2.2);
    setTimeout(function () {
      if (Game.state !== 'roundEnd') return;
      if (winner.roundsWon >= CFG.roundsToWin) {
        Game.state = 'matchEnd';
        Game.winner = winnerIndex;
        Audio.win();
      } else {
        Game.round++;
        startRound();
      }
    }, 2400);
  }

  // ---- specials ------------------------------------------------------------
  // Called by a fighter that paid the super cost. Returns true when the
  // special actually went off.
  function castSpecial(f) {
    var spec = f.def.special;
    var dir = f.facing;
    if (spec.kind === 'projectile') {
      projectiles.push({
        x: f.x + dir * 40, y: f.y - 118, vx: dir * spec.speed,
        damage: spec.damage, owner: f.player, color: f.def.accent, r: 16, t: 0,
      });
      Audio.projectile();
      f.state = 'attack';
      f.stateT = 0;
      f.attack = { name: 'special', t: 0, def: { startup: 0.1, active: 0.05, recovery: 0.3, damage: 0, range: 0, reach: 0, hitstun: 0, blockstun: 0, meter: 0 }, hitDone: true };
      return true;
    }
    if (spec.kind === 'lunge') {
      f.state = 'dash';
      f.stateT = 0;
      f.dashT = 0.34;
      f.vx = dir * spec.speed;
      f.attack = { name: 'special', t: 0, def: { startup: 0.08, active: 0.26, recovery: 0.2, damage: spec.damage, range: 70, reach: 60, hitstun: 0.42, blockstun: 0.24, meter: 0 }, hitDone: false };
      return true;
    }
    if (spec.kind === 'groundwave') {
      groundWaves.push({
        x: f.x + dir * 50, y: CFG.groundY, vx: dir * spec.speed,
        damage: spec.damage, owner: f.player, color: f.def.accent, w: 70, t: 0,
      });
      Audio.projectile();
      f.state = 'attack';
      f.stateT = 0;
      f.attack = { name: 'special', t: 0, def: { startup: 0.14, active: 0.05, recovery: 0.34, damage: 0, range: 0, reach: 0, hitstun: 0, blockstun: 0, meter: 0 }, hitDone: true };
      return true;
    }
    if (spec.kind === 'dashthrough') {
      f.state = 'dash';
      f.stateT = 0;
      f.dashT = 0.3;
      f.vx = dir * spec.speed;
      f.invulnT = 0.32;
      f.attack = { name: 'special', t: 0, def: { startup: 0.02, active: 0.28, recovery: 0.15, damage: spec.damage, range: 60, reach: 52, hitstun: 0.4, blockstun: 0.22, meter: 0 }, hitDone: false };
      return true;
    }
    return false;
  }

  // ---- hits ----------------------------------------------------------------
  function boxesOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function resolveAttack(att, def) {
    var box = att.attackBox();
    if (!box || att.attack.hitDone) return;
    // A special lunge / dash-through hits with the fighter's own body.
    if (att.attack.name === 'special' && (att.def.special.kind === 'lunge' || att.def.special.kind === 'dashthrough')) {
      box = { x: att.x - 30, y: att.y - 150, w: 60, h: 150 };
    }
    var hurt = def.hurtBox();
    if (!boxesOverlap(box, hurt)) return;
    att.attack.hitDone = true;
    var a = att.attack.def;
    var isSweep = att.attack.name === 'sweep';
    var blocking = def.blocking && def.onGround && (!isSweep || def.crouching);
    var hitX = def.x - def.facing * 20;
    var hitY = def.y - 110;
    if (blocking) {
      def.blockChip(CFG.chipDamage);
      def.gainMeter(5);
      att.gainMeter(3);
      Particles.spawnSpark(hitX, hitY, '#9fd8ff', 0.5);
      Audio.block();
      Game.hitstopT = 0.03;
      Game.shakeT = 0.12;
      Game.shakeMag = 3;
      if (def.hp <= 0) endRound(att.player, false);
      return;
    }
    def.takeHit(a.damage, a.hitstun, att.x);
    def.gainMeter(6);
    att.gainMeter(a.meter);
    Particles.spawnSpark(hitX, hitY, att.def.accent, a.damage >= 10 ? 1 : 0.6);
    if (a.damage >= 10) Particles.spawnDust(def.x, def.y, 5);
    if (att.attack.name === 'jab') Audio.jab();
    else if (att.attack.name === 'kick') Audio.kick();
    else Audio.special();
    Game.hitstopT = CFG.hitstop[att.attack.name] || 0.06;
    Game.shakeT = 0.22;
    Game.shakeMag = a.damage >= 10 ? 9 : 5;
    if (def.hp <= 0) endRound(att.player, false);
  }

  function resolveProjectiles(dt) {
    for (var i = projectiles.length - 1; i >= 0; i--) {
      var p = projectiles[i];
      p.t += dt;
      p.x += p.vx * dt;
      Particles.spawnTrail(p.x, p.y, p.color);
      var foe = Game.fighters[1 - p.owner];
      var hurt = foe.hurtBox();
      var hit = p.x + p.r > hurt.x && p.x - p.r < hurt.x + hurt.w &&
        p.y + p.r > hurt.y && p.y - p.r < hurt.y + hurt.h;
      if (hit && foe.state !== 'ko') {
        var blocking = foe.blocking && foe.onGround;
        if (blocking) {
          foe.blockChip(CFG.chipDamage);
          Particles.spawnSpark(p.x, p.y, '#9fd8ff', 0.5);
          Audio.block();
        } else {
          foe.takeHit(p.damage, 0.34, p.x - Math.sign(p.vx) * 10);
          Particles.spawnSpark(p.x, p.y, p.color, 1);
          Game.hitstopT = CFG.hitstop.special;
          Game.shakeT = 0.22;
          Game.shakeMag = 8;
          Audio.kick();
          if (foe.hp <= 0) endRound(p.owner, false);
        }
        projectiles.splice(i, 1);
        continue;
      }
      if (p.x < 20 || p.x > 1260 || p.t > 3) projectiles.splice(i, 1);
    }
    for (var j = groundWaves.length - 1; j >= 0; j--) {
      var w = groundWaves[j];
      w.t += dt;
      w.x += w.vx * dt;
      if (Math.random() < 0.5) Particles.spawnDust(w.x, CFG.groundY, 1);
      var foe2 = Game.fighters[1 - w.owner];
      var hurt2 = foe2.hurtBox();
      var inWave = Math.abs(foe2.x - w.x) < w.w / 2 + 20 && hurt2.y + hurt2.h > CFG.groundY - 46;
      if (inWave && foe2.onGround && foe2.state !== 'ko') {
        var blocking2 = foe2.blocking && foe2.crouching;
        if (blocking2) {
          foe2.blockChip(CFG.chipDamage);
          Audio.block();
        } else {
          foe2.takeHit(w.damage, 0.36, w.x - Math.sign(w.vx) * 10);
          Particles.spawnSpark(foe2.x, CFG.groundY - 40, w.color, 1);
          Game.hitstopT = CFG.hitstop.special;
          Game.shakeT = 0.22;
          Game.shakeMag = 8;
          if (foe2.hp <= 0) endRound(w.owner, false);
        }
        groundWaves.splice(j, 1);
        continue;
      }
      if (w.x < 0 || w.x > 1280 || w.t > 3) groundWaves.splice(j, 1);
    }
  }

  // ---- CPU -----------------------------------------------------------------
  function cpuInput(f, foe, dt) {
    var ai = Game.ai;
    ai.thinkT -= dt;
    if (ai.attackCooldown > 0) ai.attackCooldown -= dt;
    if (ai.thinkT <= 0) {
      ai.thinkT = 0.28 + Math.random() * 0.3;
      var dist = Math.abs(foe.x - f.x);
      var r = Math.random();
      if (f.meter >= CFG.specialCost && dist < 260 && r < 0.3) ai.plan = 'special';
      else if (dist < 95 && r < 0.4) ai.plan = 'attack';
      else if (dist < 150 && r < 0.3) ai.plan = 'retreat';
      else if (r < 0.12) ai.plan = 'jump';
      else ai.plan = 'approach';
      ai.planT = 0.5 + Math.random() * 0.5;
    }
    ai.planT -= dt;
    var toward = foe.x > f.x ? 1 : -1;
    var input = { left: false, right: false, up: false, down: false,
      jabPressed: false, kickPressed: false, sweepPressed: false,
      specialPressed: false, dashPressed: false };
    if (ai.plan === 'approach') {
      if (toward === 1) input.right = true; else input.left = true;
    } else if (ai.plan === 'retreat') {
      if (toward === 1) input.left = true; else input.right = true;
    } else if (ai.plan === 'jump') {
      input.up = true;
      if (toward === 1) input.right = true; else input.left = true;
    } else if (ai.plan === 'attack') {
      var d = Math.abs(foe.x - f.x);
      if (d > 80) {
        if (toward === 1) input.right = true; else input.left = true;
      } else if (ai.attackCooldown <= 0) {
        var pick = Math.random();
        if (pick < 0.45) input.jabPressed = true;
        else if (pick < 0.8) input.kickPressed = true;
        else input.sweepPressed = true;
        // One swing, then a beat: the player must get a chance to answer.
        ai.attackCooldown = 0.55 + Math.random() * 0.35;
        ai.plan = 'approach';
      }
      // Sometimes hold block while the foe swings.
      if (foe.attack && Math.random() < 0.3) {
        if (toward === 1) input.left = true; else input.right = true;
      }
    } else if (ai.plan === 'special') {
      input.specialPressed = true;
      ai.plan = 'approach';
    }
    return input;
  }

  function playerInput(idx) {
    var i = idx;
    return {
      left: Input.action(i, 'left'),
      right: Input.action(i, 'right'),
      up: Input.action(i, 'up'),
      down: Input.action(i, 'down'),
      jabPressed: Input.actionPressed(i, 'jab'),
      kickPressed: Input.actionPressed(i, 'kick'),
      sweepPressed: Input.actionPressed(i, 'sweep'),
      specialPressed: Input.actionPressed(i, 'special'),
      dashPressed: Input.actionPressed(i, 'dash'),
    };
  }

  // ---- update --------------------------------------------------------------
  function update(dt) {
    Game.time += dt;
    if (Game.banner) {
      Game.banner.t += dt;
      if (Game.banner.t > Game.banner.dur) Game.banner = null;
    }
    if (Game.state === 'title') {
      if (Input.wasPressed('Enter')) {
        Audio.unlock();
        Audio.select();
        Game.cpuMode = false;
        Game.state = 'select';
        Game.selectCursor = [0, 3];
        Game.selectLocked = [-1, -1];
      } else if (Input.wasPressed('KeyC')) {
        Audio.unlock();
        Audio.select();
        Game.cpuMode = true;
        Game.state = 'select';
        Game.selectCursor = [0, 3];
        Game.selectLocked = [-1, -1];
      }
      return;
    }
    if (Game.state === 'select') {
      if (Input.wasPressed('Escape')) { Game.state = 'title'; return; }
      // P1 cursor.
      if (Game.selectLocked[0] < 0) {
        if (Input.actionPressed(0, 'left')) { Game.selectCursor[0] = (Game.selectCursor[0] + 3) % 4; Audio.move(); }
        if (Input.actionPressed(0, 'right')) { Game.selectCursor[0] = (Game.selectCursor[0] + 1) % 4; Audio.move(); }
        if (Input.actionPressed(0, 'jab')) {
          Game.selectLocked[0] = Game.selectCursor[0];
          Audio.select();
          if (Game.cpuMode) {
            var pick;
            do { pick = Math.floor(Math.random() * 4); } while (pick === Game.selectLocked[0]);
            Game.selectLocked[1] = pick;
            startMatch();
            return;
          }
        }
      }
      // P2 cursor (human only).
      if (!Game.cpuMode && Game.selectLocked[1] < 0) {
        if (Input.actionPressed(1, 'left')) { Game.selectCursor[1] = (Game.selectCursor[1] + 3) % 4; Audio.move(); }
        if (Input.actionPressed(1, 'right')) { Game.selectCursor[1] = (Game.selectCursor[1] + 1) % 4; Audio.move(); }
        if (Input.actionPressed(1, 'jab')) { Game.selectLocked[1] = Game.selectCursor[1]; Audio.select(); }
      }
      if (Game.selectLocked[0] >= 0 && Game.selectLocked[1] >= 0 &&
          Game.selectLocked[0] !== Game.selectLocked[1]) {
        startMatch();
      }
      return;
    }
    if (Game.state === 'matchEnd') {
      if (Input.wasPressed('Enter')) { Game.state = 'select'; Game.selectLocked = [-1, -1]; Game.selectCursor = [0, 3]; }
      return;
    }
    if (Game.state === 'roundEnd') {
      // Let the K.O. slow-mo play out; the setTimeout in endRound moves on.
      if (Game.slowmoT > 0) Game.slowmoT -= dt;
      Particles.update(dt, 1280, CFG.groundY);
      return;
    }
    if (Game.state !== 'fight') return;

    // Hitstop freezes the fighters but not the banner timer.
    if (Game.hitstopT > 0) {
      Game.hitstopT -= dt;
      Particles.update(dt * 0.2, 1280, CFG.groundY);
      return;
    }
    if (Game.slowmoT > 0) {
      Game.slowmoT -= dt;
      dt *= 0.3;
    }

    Game.timeLeft -= dt;
    if (Game.timeLeft <= 0) {
      Game.timeLeft = 0;
      var f1 = Game.fighters[0], f2 = Game.fighters[1];
      if (f1.hp === f2.hp) endRound(0, true);
      else endRound(f1.hp > f2.hp ? 0 : 1, true);
      return;
    }

    var p1 = Game.fighters[0];
    var p2 = Game.fighters[1];
    p1.facing = p2.x >= p1.x ? 1 : -1;
    p2.facing = p1.x >= p2.x ? 1 : -1;

    p1.update(dt, playerInput(0));
    if (Game.cpuMode) {
      p2.update(dt, cpuInput(p2, p1, dt));
    } else {
      p2.update(dt, playerInput(1));
    }

    // Fighters cannot walk through each other.
    var minGap = 52;
    if (Math.abs(p1.x - p2.x) < minGap && p1.onGround && p2.onGround) {
      var mid = (p1.x + p2.x) / 2;
      var dir = p1.x < p2.x ? -1 : 1;
      p1.x = mid + dir * minGap / 2;
      p2.x = mid - dir * minGap / 2;
    }

    resolveAttack(p1, p2);
    resolveAttack(p2, p1);
    resolveProjectiles(dt);
    Particles.update(dt, 1280, CFG.groundY);

    if (Game.shakeT > 0) Game.shakeT -= dt;
  }

  // ---- draw ----------------------------------------------------------------
  function draw(ctx) {
    ctx.save();
    if (Game.shakeT > 0) {
      var m = Game.shakeMag * (Game.shakeT / 0.5);
      ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
    }
    Stage.draw(ctx, Game.time, CFG.groundY);
    if (Game.state === 'fight' || Game.state === 'roundEnd' || Game.state === 'matchEnd') {
      // Draw the farther fighter first (simple painter's order by x).
      var order = Game.fighters.slice().sort(function (a, b) { return a.x - b.x; });
      for (var i = 0; i < order.length; i++) order[i].draw(ctx);
      drawProjectiles(ctx);
      Particles.draw(ctx);
      Render.drawHud(ctx, Game);
    }
    if (Game.state === 'title') Render.drawTitle(ctx, Game);
    if (Game.state === 'select') Render.drawSelect(ctx, Game);
    if (Game.state === 'matchEnd') Render.drawWin(ctx, Game);
    if (Game.banner && Game.state !== 'title' && Game.state !== 'select') {
      var b = Game.banner;
      var appear = Math.min(1, b.t / 0.12);
      var fade = b.t > b.dur - 0.25 ? Math.max(0, (b.dur - b.t) / 0.25) : 1;
      ctx.globalAlpha = appear * fade;
      var scale = 1 + (1 - appear) * 0.5;
      Render.bigBanner(ctx, b.text, b.sub, b.color, scale);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawProjectiles(ctx) {
    for (var i = 0; i < projectiles.length; i++) {
      var p = projectiles[i];
      var grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 10);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, p.color);
      grad.addColorStop(1, 'rgba(255, 61, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 10, 0, Math.PI * 2);
      ctx.fill();
    }
    for (var j = 0; j < groundWaves.length; j++) {
      var w = groundWaves[j];
      ctx.fillStyle = w.color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(w.x - w.w / 2, CFG.groundY);
      ctx.quadraticCurveTo(w.x, CFG.groundY - 64, w.x + w.w / 2, CFG.groundY);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#d6f7a0';
      ctx.beginPath();
      ctx.arc(w.x, CFG.groundY - 52, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---- screenshots -----------------------------------------------------------
  // ?shot=1..4 freezes a deterministic render of the game's own code:
  // 1 = mid-fight (cover), 2 = character select, 3 = K.O. moment,
  // 4 = special in flight. Called once by main.js; update() then does
  // nothing because Game.frozen is set.
  function stageShot(n) {
    Game.shotMode = n;
    Game.frozen = true;
    Particles.clear();
    projectiles.length = 0;
    groundWaves.length = 0;
    if (n === 2) {
      Game.state = 'select';
      Game.cpuMode = false;
      Game.selectCursor = [0, 3];
      Game.selectLocked = [0, -1];
      Game.time = 3;
      return;
    }
    Game.fighters = makeFighters(0, 3); // ASH vs VOLT
    Game.fighters[0].roundsWon = 0;
    Game.fighters[1].roundsWon = 0;
    Game.round = 2;
    Game.time = 18;
    Game.state = 'fight';
    var f1 = Game.fighters[0];
    var f2 = Game.fighters[1];
    if (n === 1) {
      // Mid-fight: ASH mid-kick, VOLT reeling, sparks at the impact point.
      f1.x = 560; f1.facing = 1;
      f2.x = 660; f2.facing = -1;
      f1.hp = 78; f2.hp = 64;
      f1.meter = 52; f2.meter = 28;
      Game.timeLeft = 42;
      f1.startAttack('kick');
      f1.attack.t = f1.attack.def.startup + 0.01;
      f2.state = 'hit'; f2.stateT = 0.1; f2.flashT = 0.12;
      Particles.spawnSpark(660, 480, '#ff7a2f', 0.9);
      Game.banner = null;
    } else if (n === 3) {
      // K.O.: VOLT down, ASH standing in victory, banner up.
      f1.x = 560; f1.facing = 1;
      f2.x = 700; f2.facing = -1;
      f1.hp = 41; f2.hp = 0;
      f1.meter = 88; f2.meter = 12;
      Game.timeLeft = 23;
      f1.state = 'win'; f1.stateT = 0.4;
      f2.state = 'ko'; f2.stateT = 0.8;
      Game.roundWinner = 0;
      f1.roundsWon = 1;
      // A tight spark burst at the fallen fighter — no big flash disc,
      // so the K.O. moment stays readable in the frozen screenshot.
      Particles.spawnSpark(700, 500, '#ffd21f', 1);
      Particles.spawnSpark(700, 540, '#ff7a2f', 0.7);
      Particles.spawnDust(700, 600, 8);
      showBanner('K.O.!', 'ASH takes round 2', '#ff3d00', 10);
      Game.banner.t = 0.4;
    } else if (n === 4) {
      // Special: Ember Bolt in flight, ASH in cast pose.
      f1.x = 420; f1.facing = 1;
      f2.x = 880; f2.facing = -1;
      f1.hp = 92; f2.hp = 85;
      f1.meter = 65; f2.meter = 44;
      Game.timeLeft = 51;
      f1.state = 'attack'; f1.stateT = 0.2;
      f1.attack = { name: 'special', t: 0.2, def: { startup: 0.1, active: 0.05, recovery: 0.3, damage: 0, range: 0, reach: 0, hitstun: 0, blockstun: 0, meter: 0 }, hitDone: true };
      projectiles.push({ x: 640, y: 482, vx: 540, damage: 12, owner: 0, color: '#ff3d00', r: 16, t: 0.3 });
      Particles.spawnTrail(600, 482, '#ff3d00');
      Particles.spawnTrail(570, 482, '#ff7a2f');
      Game.banner = null;
    }
  }

  window.EC.Game = Game;
  window.EC.Game.castSpecial = castSpecial;
  window.EC.Game.stageShot = stageShot;
  window.EC.Game.startMatch = startMatch;
  window.EC.Game.update = update;
  window.EC.Game.draw = draw;
})();
