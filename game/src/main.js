// Ember Clash — main.js
// Bootstrap: canvas setup, the frame loop, and the ?shot= hook. The loop
// clamps dt so a slow frame cannot teleport a fighter, and it drains the
// input edges at the end of every frame. Nothing here loads over the
// network: every script is a file under game/.
(function () {
  'use strict';

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var Game = window.EC.Game;
  var Input = window.EC.Input;

  // Expose the live game for automated playtests (window.__EC).
  window.__EC = { game: Game, input: Input };

  var params = new URLSearchParams(window.location.search);
  var shot = parseInt(params.get('shot') || '0', 10);
  if (shot >= 1 && shot <= 4) {
    Game.stageShot(shot);
    Game.draw(ctx);
    // Keep repainting the same frozen frame so a screenshot tool that
    // waits still sees the staged moment.
    (function repaint() {
      Game.draw(ctx);
      requestAnimationFrame(repaint);
    })();
    return;
  }

  var last = performance.now();
  function frame(now) {
    var dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    if (!Game.frozen) Game.update(dt);
    Game.draw(ctx);
    Input.endFrame();
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', function (e) {
    if (e.code === 'KeyM') {
      var muted = window.EC.Audio.toggleMute();
      var note = document.getElementById('mute-note');
      if (note) note.textContent = muted ? 'Muted (M to unmute)' : '';
    }
  });

  requestAnimationFrame(frame);
})();
