// Ember Clash — config.js
// Every tunable number and every fighter definition lives here, and nowhere
// else. The rest of the game reads from EC.CONFIG so a balance tweak is a
// one-line change in this file.
(function () {
  'use strict';

  var CONFIG = {
    canvasWidth: 1280,
    canvasHeight: 720,
    groundY: 600,
    roundTime: 60,
    roundsToWin: 2,
    walkBounds: { left: 70, right: 1210 },
    gravity: 2400,
    specialCost: 35,
    chipDamage: 1,
    hitstop: { jab: 0.055, kick: 0.075, sweep: 0.08, special: 0.11 },
    // Frames are seconds here: startup / active / recovery.
    attacks: {
      jab:   { startup: 0.06, active: 0.05, recovery: 0.12, damage: 0, range: 62, reach: 46, hitstun: 0.26, blockstun: 0.16, meter: 7 },
      kick:  { startup: 0.10, active: 0.06, recovery: 0.18, damage: 0, range: 84, reach: 62, hitstun: 0.32, blockstun: 0.20, meter: 10 },
      sweep: { startup: 0.12, active: 0.07, recovery: 0.24, damage: 0, range: 78, reach: 58, hitstun: 0.36, blockstun: 0.22, meter: 9 },
    },
    dash: { speed: 720, time: 0.16, cooldown: 0.45 },
    // P1: WASD + F/G/V/H + Left Shift. P2: arrows + ,/./ slash / quote + Right Shift.
    controls: [
      { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
        jab: 'KeyF', kick: 'KeyG', sweep: 'KeyV', special: 'KeyH', dash: 'ShiftLeft' },
      { left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
        jab: 'Comma', kick: 'Period', sweep: 'Slash', special: 'Quote', dash: 'ShiftRight' },
    ],
    fighters: [
      {
        id: 'ASH', name: 'ASH', title: 'Ember Knight',
        color: '#ff7a2f', dark: '#8a3410', light: '#ffc46b', accent: '#ff3d00',
        speed: 265, jumpVel: 790, weight: 1.0,
        jab: 5, kick: 9, sweep: 7,
        special: { name: 'Ember Bolt', kind: 'projectile', damage: 12, speed: 540 },
        blurb: 'Balanced knight of the rooftop flame. Hurls a burning bolt.',
        silhouette: 'horned-helm',
      },
      {
        id: 'GALE', name: 'GALE', title: 'Storm Duelist',
        color: '#2fd6c8', dark: '#0e6b62', light: '#a5fff4', accent: '#00b3ff',
        speed: 325, jumpVel: 830, weight: 0.92,
        jab: 4, kick: 8, sweep: 6,
        special: { name: 'Cyclone Rush', kind: 'lunge', damage: 14, speed: 780 },
        blurb: 'Fast duelist who rides the storm. Lunges in a spinning rush.',
        silhouette: 'scarf',
      },
      {
        id: 'BRAMBLE', name: 'BRAMBLE', title: 'Thorn Warden',
        color: '#8ecb4a', dark: '#3f6b1d', light: '#d6f7a0', accent: '#5da32a',
        speed: 205, jumpVel: 710, weight: 1.25,
        jab: 7, kick: 12, sweep: 10,
        special: { name: 'Root Slam', kind: 'groundwave', damage: 13, speed: 430 },
        blurb: 'Heavy warden of the old rooftop garden. Slams a root wave along the floor.',
        silhouette: 'spikes',
      },
      {
        id: 'VOLT', name: 'VOLT', title: 'Spark Runner',
        color: '#ffd21f', dark: '#8a6d00', light: '#fff3a0', accent: '#ffe600',
        speed: 365, jumpVel: 870, weight: 0.85,
        jab: 4, kick: 7, sweep: 6,
        special: { name: 'Arc Dash', kind: 'dashthrough', damage: 10, speed: 980 },
        blurb: 'Fastest runner on the roof. Dashes clean through the foe in a spark.',
        silhouette: 'bolt-crest',
      },
    ],
  };

  window.EC = window.EC || {};
  window.EC.CONFIG = CONFIG;
})();
