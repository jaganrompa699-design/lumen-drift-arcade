// LUMEN DRIFT — bootstrap: the frame loop, screen flow and sound wiring.
// With ?shot=start|play|power|end&seed=N the game stages one deterministic scene and
// draws a single frame instead of running, so screenshots are reproducible.
import { FIELD, STEP } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { drawGame } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_HIT, EVENT_OVER, EVENT_POWERUP, EVENT_WAVE_CLEAR, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, World } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '', 10);
const seed = Number.isFinite(seedParam) ? seedParam : (Date.now() % 2147483647);
const world = new World(seed);
const input = new Input(canvas);
const sounds = new SoundBank();

let paused = false;
let lastTime = 0;
let accumulator = 0;

function announce(text) {
  if (statusLine) statusLine.textContent = text;
}

function handleEvents(events) {
  if (events & EVENT_WAVE_CLEAR) sounds.waveClear();
  if (events & EVENT_POWERUP) sounds.powerup();
  if (events & EVENT_HIT) sounds.hit();
  if (events & EVENT_OVER) {
    sounds.stopMusic();
    sounds.gameOver();
    announce(`Game over. Final score ${world.score}, wave ${world.wave}. Press R to play again.`);
  }
}

function startPlaying() {
  sounds.unlock();
  sounds.startMusic();
  world.startGame();
  paused = false;
  announce(`Wave 1. Score 0, 3 lives. Catch orbs, dodge meteors.`);
}

function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;

  if (input.wasPressed('m') || input.wasPressed('M')) {
    sounds.unlock();
    const muted = sounds.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }

  if (world.screen === SCREEN_TITLE) {
    if (input.wasPressed('Enter') || input.wasPressed(' ') || input.wasPressed('pointer')) startPlaying();
  } else if (world.screen === SCREEN_OVER) {
    if (input.wasPressed('r') || input.wasPressed('R') || input.wasPressed('Enter') || input.wasPressed('pointer')) startPlaying();
  } else if (world.screen === SCREEN_PLAY) {
    if (input.wasPressed('p') || input.wasPressed('P') || input.wasPressed('Escape')) {
      paused = !paused;
      announce(paused ? 'Paused.' : 'Resumed.');
    }
    if (input.wasPressed('r') || input.wasPressed('R')) startPlaying();
  }

  if (!paused && world.screen === SCREEN_PLAY) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const move = input.moveVector(world.player.x, world.player.y);
      const events = world.step(STEP, move, input.firing());
      handleEvents(events);
    }
  } else if (world.screen === SCREEN_TITLE) {
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      world.step(STEP, { x: 0, y: 0 }, false);
    }
  }

  drawGame(ctx, world, paused);
  input.endFrame();
}

// Screenshot mode: stage the scene, draw one frame, stop. No loop, no sound.
const shot = params.get('shot');
if (shot) {
  const staged = stageShot(shot, world);
  world.screen = staged.screen;
  if (staged.screen === SCREEN_OVER) world.best = Math.max(world.best, world.score);
  drawGame(ctx, world, false);
  document.title = `LUMEN DRIFT — shot ${shot}`;
  window.__shotReady = true;
} else {
  announce('LUMEN DRIFT. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

// Exposed for play-testing: the live world, input and sound bank.
window.__game = { world, input, sounds, startPlaying };
