// Ember Clash — fighter.js
// One fighter: its body, its state machine and its procedural sprite.
// A fighter is a thick-limb stylised figure drawn from its definition in
// config.js — silhouette, colours and proportions differ per fighter, so
// each one reads at a glance. The match loop in game.js owns hits; this
// file owns movement, poses and what an attack looks like.
(function () {
  'use strict';

  var CFG = null;
  function config() {
    if (!CFG) CFG = window.EC.CONFIG;
    return CFG;
  }

  // States: idle, walk, jump, crouch, attack, block, hit, ko, win, dash.
  function Fighter(def, playerIndex, x, facing) {
    this.def = def;
    this.player = playerIndex;
    this.x = x;
    this.y = config().groundY;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = facing right, -1 = facing left
    this.onGround = true;
    this.state = 'idle';
    this.stateT = 0;
    this.hp = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.attack = null; // { name, t, def, hitDone }
    this.attackId = 0;
    this.blocking = false;
    this.crouching = false;
    this.walkPhase = 0;
    this.dashT = 0;
    this.dashCooldown = 0;
    this.invulnT = 0;
    this.width = 46;
    this.height = 168;
    this.flashT = 0;
  }

  Fighter.prototype.hurtTop = function () {
    return this.y - (this.crouching || this.state === 'ko' ? 96 : this.height);
  };

  Fighter.prototype.hurtBox = function () {
    var top = this.hurtTop();
    return {
      x: this.x - this.width / 2,
      y: top,
      w: this.width,
      h: this.y - top,
    };
  };

  // The active attack's reach box, or null when no attack is swinging.
  Fighter.prototype.attackBox = function () {
    if (!this.attack) return null;
    var a = this.attack.def;
    var t = this.attack.t;
    if (t < a.startup || t > a.startup + a.active) return null;
    var reach = a.reach + (this.attack.name === 'kick' ? 14 : 0);
    var h = this.attack.name === 'sweep' ? 34 : 44;
    var yTop = this.attack.name === 'sweep' ? this.y - 34 : this.y - 128;
    var x0 = this.facing === 1 ? this.x + 10 : this.x - 10 - reach;
    return { x: x0, y: yTop, w: reach, h: h };
  };

  Fighter.prototype.isBusy = function () {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko' || this.state === 'win';
  };

  Fighter.prototype.canAct = function () {
    return !this.isBusy() && this.state !== 'dash';
  };

  Fighter.prototype.startAttack = function (name) {
    var base = config().attacks[name];
    if (!base) return false;
    var dmg = this.def[name];
    var def = {
      startup: base.startup, active: base.active, recovery: base.recovery,
      damage: dmg, range: base.range, reach: base.reach,
      hitstun: base.hitstun, blockstun: base.blockstun, meter: base.meter,
    };
    this.attack = { name: name, t: 0, def: def, hitDone: false };
    this.attackId++;
    this.state = 'attack';
    this.stateT = 0;
    this.vx = 0;
    return true;
  };

  Fighter.prototype.takeHit = function (dmg, hitstun, fromX) {
    if (this.invulnT > 0 || this.state === 'ko') return;
    this.hp = Math.max(0, this.hp - dmg);
    this.state = 'hit';
    this.stateT = 0;
    this.hitstunT = hitstun || 0.3;
    this.attack = null;
    this.flashT = 0.12;
    // Knockback away from the attacker, scaled by weight.
    var dir = this.x < fromX ? -1 : 1;
    this.vx = dir * 190 / this.def.weight;
    if (this.hp <= 0) this.state = 'ko';
  };

  Fighter.prototype.blockChip = function (dmg) {
    this.hp = Math.max(0, this.hp - dmg);
    this.flashT = 0.08;
    if (this.hp <= 0) this.state = 'ko';
  };

  Fighter.prototype.gainMeter = function (n) {
    this.meter = Math.min(100, this.meter + n);
  };

  Fighter.prototype.startDash = function (dir) {
    if (this.dashCooldown > 0 || !this.onGround) return false;
    this.state = 'dash';
    this.stateT = 0;
    this.dashT = config().dash.time;
    this.dashCooldown = config().dash.cooldown;
    this.vx = dir * config().dash.speed;
    window.EC.Audio.dash();
    return true;
  };

  Fighter.prototype.update = function (dt, input) {
    var cfg = config();
    this.stateT += dt;
    if (this.flashT > 0) this.flashT -= dt;
    if (this.invulnT > 0) this.invulnT -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;

    // Attack timeline.
    if (this.attack) {
      this.attack.t += dt;
      var a = this.attack.def;
      if (this.attack.t >= a.startup + a.active + a.recovery) {
        this.attack = null;
        if (this.state === 'attack') { this.state = 'idle'; this.stateT = 0; }
      }
    }

    // Hitstun ends by itself, after the duration the hit imposed.
    if (this.state === 'hit' && this.stateT > (this.hitstunT || 0.3)) {
      this.state = 'idle';
      this.stateT = 0;
    }

    if (this.state === 'ko' || this.state === 'win') {
      this.vx *= 0.8;
      this.x += this.vx * dt;
      return;
    }

    if (this.state === 'dash') {
      this.x += this.vx * dt;
      this.dashT -= dt;
      if (this.dashT <= 0) {
        this.state = 'idle';
        this.stateT = 0;
        this.vx = 0;
      }
    } else if (this.canAct()) {
      var left = input.left, right = input.right;
      var dir = 0;
      if (left) dir -= 1;
      if (right) dir += 1;
      // Moving away from the opponent while standing still is a block.
      this.blocking = dir === -this.facing && this.onGround;
      this.crouching = !!input.down && this.onGround;
      if (this.crouching) {
        this.vx = 0;
        this.state = 'crouch';
      } else if (dir !== 0) {
        this.vx = dir * this.def.speed * (this.blocking ? 0 : 1);
        this.state = 'walk';
        this.walkPhase += dt * 11;
      } else {
        this.vx = 0;
        this.state = 'idle';
      }
      if (input.up && this.onGround) {
        this.vy = -this.def.jumpVel;
        this.onGround = false;
        this.state = 'jump';
        window.EC.Audio.jump();
      }
      if (input.dashPressed) {
        var dashDir = dir !== 0 ? dir : this.facing;
        this.startDash(dashDir);
      }
      if (input.jabPressed) { this.startAttack('jab'); window.EC.Audio.jab(); }
      else if (input.kickPressed) { this.startAttack('kick'); window.EC.Audio.kick(); }
      else if (input.sweepPressed) { this.startAttack('sweep'); window.EC.Audio.sweep(); }
      else if (input.specialPressed) { this.trySpecial(); }
    }

    // Gravity and floor.
    if (!this.onGround) {
      this.vy += cfg.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= cfg.groundY) {
        this.y = cfg.groundY;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
        window.EC.Particles.spawnDust(this.x, this.y, 4);
      }
    }
    this.x += this.vx * dt;
    // Keep both fighters inside the rooftop.
    if (this.x < cfg.walkBounds.left) this.x = cfg.walkBounds.left;
    if (this.x > cfg.walkBounds.right) this.x = cfg.walkBounds.right;
  };

  Fighter.prototype.trySpecial = function () {
    if (this.meter < config().specialCost) return false;
    this.meter -= config().specialCost;
    window.EC.Audio.special();
    return window.EC.Game.castSpecial(this);
  };

  Fighter.prototype.resetForRound = function (x, facing) {
    this.x = x;
    this.y = config().groundY;
    this.vx = 0; this.vy = 0;
    this.facing = facing;
    this.onGround = true;
    this.state = 'idle';
    this.stateT = 0;
    this.hp = 100;
    this.meter = 0;
    this.attack = null;
    this.blocking = false;
    this.crouching = false;
    this.invulnT = 0;
    this.flashT = 0;
  };

  // ---- sprite ------------------------------------------------------------
  // A thick-limb figure: torso, head with the fighter's silhouette marker,
  // arms and legs as rotated rounded bars. Poses come from the state and the
  // attack timeline, so a jab reads as an extended arm and a sweep as a low
  // extended leg.
  Fighter.prototype.draw = function (ctx) {
    var d = this.def;
    var flip = this.facing === 1 ? 1 : -1;
    var bob = this.state === 'idle' ? Math.sin(this.stateT * 3.2) * 2 : 0;
    var crouchDrop = (this.state === 'crouch' || (this.attack && this.attack.name === 'sweep')) ? 34 : 0;

    var skin = '#e8b98a';
    var dark = d.dark;
    var col = d.color;
    var light = d.light;

    function limb(x1, y1, x2, y2, w, color) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Shadow on the roof (drawn unflipped, before the body).
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    var airH = Math.max(0, config().groundY - this.y);
    var shScale = Math.max(0.4, 1 - airH / 500);
    ctx.beginPath();
    ctx.ellipse(this.x, config().groundY + 8, 46 * shScale, 8 * shScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Body, in the fighter's facing direction.
    ctx.save();
    ctx.translate(this.x, this.y - crouchDrop);
    if (this.state === 'ko') {
      // Lying flat on the roof, head away from the winner.
      ctx.rotate(-flip * Math.PI / 2 * 0.94);
      ctx.translate(0, -6);
    } else if (this.state === 'hit') {
      ctx.rotate(-flip * 0.14 * Math.min(1, this.stateT * 6));
    } else if (this.state === 'jump') {
      ctx.rotate(flip * 0.06);
    }
    ctx.scale(flip, 1);
    if (this.invulnT > 0 && Math.floor(this.invulnT * 18) % 2 === 0) ctx.globalAlpha = 0.45;
    if (this.flashT > 0) ctx.globalAlpha = 0.85;

    var hipY = -78 + bob * 0.4;
    var shoulderY = -132 + bob;
    var headY = -152 + bob;

    // Legs.
    var walkSwing = this.state === 'walk' ? Math.sin(this.walkPhase) * 16 : 0;
    if (this.state === 'jump') {
      limb(-6, hipY, -22, -26, 13, dark);
      limb(6, hipY, 26, -34, 13, dark);
    } else if (this.attack && this.attack.name === 'sweep' && this.attack.t < this.attack.def.startup + this.attack.def.active) {
      // Sweep: one leg stretched low along the floor.
      limb(-6, hipY, -18, -6, 13, dark);
      limb(6, hipY, 62, -14, 14, col);
      limb(62, -14, 74, -10, 12, skin);
    } else if (this.attack && this.attack.name === 'kick' && this.attack.t < this.attack.def.startup + this.attack.def.active) {
      // Kick: front leg extended at chest height.
      limb(-6, hipY, -16, -4, 13, dark);
      limb(6, hipY, 58, -108, 14, col);
      limb(58, -108, 72, -106, 12, skin);
    } else {
      limb(-6, hipY, -14 + walkSwing, -2, 13, dark);
      limb(6, hipY, 14 - walkSwing, -2, 13, dark);
    }

    // Torso: a broad rounded plate in the fighter's colour.
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.roundRect(-24, shoulderY - 6, 48, hipY - shoulderY + 14, 12);
    ctx.fill();
    // Belt and chest light.
    ctx.fillStyle = dark;
    ctx.fillRect(-24, hipY - 8, 48, 10);
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.roundRect(-16, shoulderY + 4, 32, 16, 6);
    ctx.fill();

    // Arms.
    var armFrontY = shoulderY + 12;
    if (this.attack && this.attack.name === 'jab' && this.attack.t < this.attack.def.startup + this.attack.def.active) {
      // Jab: front arm snapped straight out.
      limb(8, armFrontY, 62, armFrontY - 4, 12, col);
      limb(62, armFrontY - 4, 72, armFrontY - 4, 10, skin);
      limb(-8, armFrontY, -20, armFrontY + 16, 11, dark);
    } else if (this.attack && (this.attack.name === 'kick' || this.attack.name === 'sweep')) {
      limb(8, armFrontY, 22, armFrontY + 26, 11, col);
      limb(-8, armFrontY, -22, armFrontY + 22, 11, dark);
    } else if (this.state === 'block' || this.blocking) {
      // Block: both forearms crossed in front of the face.
      limb(8, armFrontY, 26, shoulderY - 6, 12, col);
      limb(-8, armFrontY, 24, shoulderY + 2, 12, dark);
      limb(26, shoulderY - 6, 34, shoulderY - 16, 9, skin);
    } else if (this.attack && this.attack.name === 'special') {
      // Special cast: both arms thrust forward, palms open.
      limb(8, armFrontY, 44, armFrontY - 6, 12, col);
      limb(-8, armFrontY, 40, armFrontY + 8, 12, dark);
      limb(44, armFrontY - 6, 54, armFrontY - 8, 10, skin);
      limb(40, armFrontY + 8, 50, armFrontY + 6, 10, skin);
    } else {
      var swing = this.state === 'walk' ? Math.sin(this.walkPhase) * 8 : Math.sin(this.stateT * 3.2) * 3;
      limb(8, armFrontY, 20 + swing, armFrontY + 34, 11, col);
      limb(-8, armFrontY, -20 - swing, armFrontY + 34, 11, dark);
    }

    // Head.
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(4, headY, 17, 0, Math.PI * 2);
    ctx.fill();
    // Eyes: determined, looking toward the foe.
    ctx.fillStyle = '#1c1216';
    ctx.fillRect(12, headY - 4, 5, 4);
    // Silhouette marker — what makes each fighter distinct at a glance.
    ctx.fillStyle = col;
    if (d.silhouette === 'horned-helm') {
      ctx.beginPath();
      ctx.moveTo(-12, headY - 8);
      ctx.lineTo(-26, headY - 30);
      ctx.lineTo(-6, headY - 16);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(16, headY - 10);
      ctx.lineTo(28, headY - 28);
      ctx.lineTo(18, headY - 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-13, headY - 14, 30, 7);
    } else if (d.silhouette === 'scarf') {
      ctx.fillRect(-13, headY - 14, 30, 7);
      ctx.beginPath();
      ctx.moveTo(-12, headY - 8);
      ctx.quadraticCurveTo(-38, headY + 6 + Math.sin(this.stateT * 5) * 4, -30, headY + 34);
      ctx.lineTo(-18, headY + 30);
      ctx.quadraticCurveTo(-26, headY + 8, -12, headY - 2);
      ctx.closePath();
      ctx.fill();
    } else if (d.silhouette === 'spikes') {
      for (var sp = 0; sp < 3; sp++) {
        var sx = -10 + sp * 11;
        ctx.beginPath();
        ctx.moveTo(sx - 5, headY - 10);
        ctx.lineTo(sx, headY - 30 - (sp === 1 ? 6 : 0));
        ctx.lineTo(sx + 5, headY - 10);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillRect(-14, headY - 12, 32, 8);
      // Shoulder thorns.
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(-24, shoulderY + 2);
      ctx.lineTo(-34, shoulderY - 14);
      ctx.lineTo(-16, shoulderY - 4);
      ctx.closePath();
      ctx.fill();
    } else if (d.silhouette === 'bolt-crest') {
      ctx.beginPath();
      ctx.moveTo(-12, headY - 10);
      ctx.lineTo(4, headY - 34);
      ctx.lineTo(10, headY - 12);
      ctx.lineTo(24, headY - 30);
      ctx.lineTo(18, headY - 8);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(-13, headY - 14, 30, 6);
    }

    // Hit flash: a white overlay while the fighter reels.
    if (this.flashT > 0) {
      ctx.globalAlpha = Math.min(0.7, this.flashT * 5);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(-24, headY - 20, 48, hipY + 78 - (headY - 20), 12);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  };

  window.EC.Fighter = Fighter;
})();
