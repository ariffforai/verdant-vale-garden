// VERDANT VALE — boot, game loop and staged-shot entry point.
// One job: wire the canvas, input and world together and run the game at
// fixed 1/60 s steps. ?seed=N fixes the weather pattern.
// ?shot=cover|harvest|drought|festival renders one staged scene and sets
// window.__shotReady for a screenshot.

import { createWorld, update, handleClick, endDay, nearestBed, nearPond, buySeed, refillCan, waterBed, harvestBed } from './world.js';
import { drawWorld } from './render.js';
import { stageShot } from './shots.js';
import { sfx, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1');
const shot = params.get('shot');

// --- Staged screenshot mode: one deterministic render, then stop ---
if (shot) {
  const world = stageShot(shot);
  if (world) {
    drawWorld(ctx, world);
    window.__shotReady = true;
  } else {
    document.title = `unknown shot: ${shot}`;
  }
} else {
  // --- Play mode ---
  const { createInput } = await import('./input.js');
  const input = createInput(canvas);
  let world = createWorld(seed);
  let last = performance.now();

  function pressEnter() {
    if (world.mode === 'title') { world.mode = 'play'; sfx.dayEnd(); }
    else if (world.mode === 'summary') { world.mode = 'play'; }
    else if (world.mode === 'festival') { world = createWorld(seed); }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Fixed-step updates keep the simulation deterministic.
    update(world, dt, input);
    for (const click of input.drainClicks()) {
      unlockAudio();
      if (world.mode === 'summary' || world.mode === 'festival') { pressEnter(); continue; }
      if (world.mode !== 'play') continue;
      const result = handleClick(world, click.x, click.y);
      if (result === 'plant') sfx.plant();
      else if (result === 'water') sfx.water();
      else if (result === 'harvest') sfx.harvest();
      else if (result === 'coin') sfx.coin();
      else if (result === 'shoo') sfx.shoo();
      else if (result === 'dayEnd') sfx.dayEnd();
    }
    if (input.pressed('Enter')) pressEnter();
    if (input.pressed('p') || input.pressed('Escape')) {
      world.mode = world.mode === 'paused' ? 'play' : world.mode === 'play' ? 'paused' : world.mode;
    }
    if (world.mode === 'play') {
      if (input.pressed('n')) { endDay(world); sfx.dayEnd(); }
      if (input.pressed('b')) {
        const crop = world.selected;
        if (buySeed(world, crop)) sfx.coin();
      }
      if (input.pressed('r') && nearPond(world)) { if (refillCan(world)) sfx.water(); }
      if (input.pressed(' ')) {
        const i = nearestBed(world);
        if (i >= 0 && waterBed(world, i)) sfx.water();
      }
      if (input.pressed('e')) {
        const i = nearestBed(world);
        if (i >= 0 && harvestBed(world, i)) sfx.harvest();
      }
      for (let k = 0; k < 5; k++) {
        if (input.pressed(String(k + 1))) {
          world.selected = ['lettuce', 'carrot', 'tomato', 'pumpkin', 'moonmelon'][k];
        }
      }
    }
    drawWorld(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.__shotReady = true;
}
