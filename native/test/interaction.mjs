import assert from 'node:assert/strict';
import page from '../entry/src/main/js/MainAbility/pages/index/index.js';

function animator() {
  return {
    starts: 0,
    playing: false,
    start() { this.playing = true; this.starts++; },
    stop() { this.playing = false; },
    getState() { return this.playing ? 'playing' : 'stopped'; }
  };
}

const orange = animator();
const pet = animator();
const screen = { ...page, ...page.data, $refs: { orange, pet } };
const tap = (x, y) => screen.tap({ globalX: x, globalY: y });
let now = 100;
let timer = 0;
const callbacks = new Map();
const originalNow = Date.now;
const originalSetInterval = globalThis.setInterval;
const originalClearInterval = globalThis.clearInterval;
function advance(ms) {
  now += ms;
  for (const callback of callbacks.values()) callback();
}

try {
  Date.now = () => now;
  globalThis.setInterval = callback => { callbacks.set(++timer, callback); return timer; };
  globalThis.clearInterval = id => callbacks.delete(id);
  screen.onInit();
  assert.equal(screen.orangeFrames.length, 48);
  assert.equal(screen.orangeFrames[0].src, '/common/frames/f01.png');
  assert.equal(screen.petFrames.length, 16);
  assert.equal(screen.petFrames.at(-1).src, '/common/frames/f48.png');

  tap(230, 55);
  assert.equal(screen.action, '');
  tap(215, 140);
  tap(215, 140);
  assert.equal(orange.starts, 1);
  tap(185, 255);
  assert.equal(orange.playing, true);
  assert.equal(pet.starts, 0);
  orange.stop();
  tap(185, 255);
  tap(215, 140);
  assert.equal(pet.playing, true);
  assert.equal(orange.starts, 1);
  pet.stop();
  tap(185, 255);
  assert.equal(pet.starts, 2);

  tap(330, 365);
  assert.equal(pet.playing, true);
  assert.equal(screen.duckVisible, true);
  assert.equal(callbacks.size, 1);
  advance(180);
  const before = screen.duckPose;
  tap(130, 385);
  assert.equal(callbacks.size, 1);
  assert.ok(Math.hypot(screen.duckPose.x - before.x, screen.duckPose.y - before.y) < 2);
  advance(12000);
  assert.equal(screen.duckPose.done, true);
  assert.equal(callbacks.size, 0);
  assert.equal(screen.duckVisible, true);

  tap(330, 365);
  screen.onHide();
  assert.equal(screen.action, '');
  assert.equal(pet.playing, false);
  assert.equal(callbacks.size, 0);
  assert.equal(screen.duckVisible, false);
  assert.equal(screen.duckPose, null);
  tap(215, 140);
  assert.equal(orange.starts, 2);
  tap(330, 365);
  screen.onDestroy();
  assert.equal(callbacks.size, 0);
} finally {
  Date.now = originalNow;
  globalThis.setInterval = originalSetInterval;
  globalThis.clearInterval = originalClearInterval;
}
