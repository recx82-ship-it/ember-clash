// Ember Clash — input.js
// Keyboard state and per-player control mapping. Both players share one
// keyboard; each player's keys are read from CONFIG.controls. The game polls
// "pressed this frame" edges through Input.wasPressed, which the match loop
// drains every frame, so a tap is never lost between frames.
(function () {
  'use strict';

  var held = Object.create(null);
  var pressed = Object.create(null);

  function onKeyDown(e) {
    if (e.repeat) return;
    if (!held[e.code]) pressed[e.code] = true;
    held[e.code] = true;
    // Keep the page from scrolling on arrows / space while fighting.
    if (e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' || e.code === 'Space') {
      e.preventDefault();
    }
  }

  function onKeyUp(e) {
    held[e.code] = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', function () {
    for (var k in held) held[k] = false;
  });

  // Read one player's mapped action: 'left' | 'right' | 'up' | 'down' |
  // 'jab' | 'kick' | 'sweep' | 'special' | 'dash'.
  function action(playerIndex, name) {
    var map = window.EC.CONFIG.controls[playerIndex];
    return !!held[map[name]];
  }

  // True only on the frame the key went down.
  function actionPressed(playerIndex, name) {
    var map = window.EC.CONFIG.controls[playerIndex];
    return !!pressed[map[name]];
  }

  function anyPressed(codes) {
    for (var i = 0; i < codes.length; i++) {
      if (pressed[codes[i]]) return true;
    }
    return false;
  }

  function isDown(code) {
    return !!held[code];
  }

  function wasPressed(code) {
    return !!pressed[code];
  }

  // Called at the end of every frame: edges live for exactly one frame.
  function endFrame() {
    for (var k in pressed) pressed[k] = false;
  }

  window.EC.Input = {
    action: action,
    actionPressed: actionPressed,
    anyPressed: anyPressed,
    isDown: isDown,
    wasPressed: wasPressed,
    endFrame: endFrame,
  };
})();
