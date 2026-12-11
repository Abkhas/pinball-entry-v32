// Browser entrypoint. Wires the cabinet, the table and the ledger to one canvas and
// exposes a read-only probe so a screenshot driver can confirm what it is seeing.

import { createAudio } from './audio.js';
import { createGame } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';

const canvas = document.getElementById('table');
const audio = createAudio();
const game = createGame(canvas, audio);
const renderer = createRenderer(canvas, game.table);
const input = createInput(canvas);

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.045, Math.max(0.001, (now - last) / 1000));
  last = now;
  const pointer = {
    left: input.leftHeld(),
    right: input.rightHeld(),
    launchHeld: input.launchHeld(),
    x: input.pointer.x,
    y: input.pointer.y,
    actions: input.take(),
  };
  game.update(dt, pointer);
  renderer.draw(game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

window.__collateral = {
  state: () => game.snapshot(),
  ready: true,
};
