// The screenshot scenes behind ?shot=start|play|power|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot,
// so the frame is what a short game really looks like and the same seed always gives the
// same frame. The power scene additionally hands the player the two timed power-ups the
// game itself grants, so the shot shows them mid-flight. The end scene really plays until
// the ship is lost: it parks in a corner, stops firing, and lets the field catch it.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 6;
const PLAY_CAP_SECONDS = 60;
const POWER_CAP_SECONDS = 30;
const END_LIMIT_SECONDS = 180;

/** True once the field is busy mid-wave: enemies up, shots in the air, no breather gap. */
function isBusyFrame(world) {
  return (
    world.wave >= 2 &&
    world.wavePhase !== 'breather' &&
    world.enemies.length >= 6 &&
    world.bullets.length >= 3 &&
    world.score > 0
  );
}

/**
 * Steer like a decent player: dodge what is about to land on the ship, chase a close
 * orb, otherwise line up under the nearest enemy so the shots connect.
 */
function autopilot(state) {
  const p = state.player;
  let danger = null;
  for (const e of state.enemies) {
    if (e.y > p.y - 280 && e.y < p.y + 10 && Math.abs(e.x - p.x) < 80) {
      if (!danger || e.y > danger.y) danger = e;
    }
  }
  let targetX = FIELD.width / 2;
  if (danger) {
    targetX = p.x < danger.x ? p.x - 170 : p.x + 170;
  } else {
    // A meteor about to slip past the line is urgent — but so is an orb about to drop:
    // chase whichever is closer to the bottom edge.
    let leaking = null;
    for (const e of state.enemies) {
      if (e.y > FIELD.height - 240 && (!leaking || e.y > leaking.y)) leaking = e;
    }
    let orb = null;
    for (const o of state.orbs) {
      if (Math.abs(o.x - p.x) < 200 && (!orb || o.y > orb.y)) orb = o;
    }
    if (leaking && (!orb || leaking.y >= orb.y)) {
      targetX = leaking.x;
    } else if (orb) {
      targetX = orb.x;
    } else if (leaking) {
      targetX = leaking.x;
    } else {
      let prey = null;
      for (const e of state.enemies) {
        if (!prey || e.y > prey.y) prey = e;
      }
      if (prey) targetX = prey.x;
    }
  }
  const dx = targetX - p.x;
  const mx = dx > 10 ? 1 : dx < -10 ? -1 : 0;
  const my = p.y < FIELD.height - 110 ? 1 : 0;
  return { x: mx, y: my };
}

/** The reckless pilot: chases orbs, never dodges — it always gets caught in the end. */
function recklessPilot(state) {
  const p = state.player;
  let orb = null;
  for (const o of state.orbs) {
    if (!orb || o.y > orb.y) orb = o;
  }
  const dx = orb ? orb.x - p.x : 0;
  return { x: dx > 12 ? 1 : dx < -12 ? -1 : 0, y: 0 };
}

/**
 * Set `world` to the named scene and return the screen it really reached.
 * start: the title screen over a drifting starfield. play: mid-wave action.
 * power: mid-wave action with triple shot and shield live. end: the game-over screen.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    world.startGame();
    for (let i = 0; i < PLAY_CAP_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world), true) & EVENT_OVER) break;
      if (isBusyFrame(world)) break;
    }
    return { screen: world.screen };
  }
  if (name === 'power') {
    world.startGame();
    for (let i = 0; i < POWER_CAP_SECONDS / STEP; i += 1) {
      if (world.step(STEP, autopilot(world), true) & EVENT_OVER) break;
      if (isBusyFrame(world)) break;
    }
    world.player.spread = PLAYER.spreadSeconds;
    world.player.shield = PLAYER.shieldSeconds;
    world.spawnPowerup(world.player.x - 90, world.player.y - 190, 'spread');
    world.spawnPowerup(world.player.x + 90, world.player.y - 230, 'shield');
    world.chain = 5;
    for (let i = 0; i < 3 / STEP; i += 1) {
      if (world.step(STEP, autopilot(world), true) & EVENT_OVER) break;
      if (world.enemies.length >= 4 && world.bullets.length >= 3) break;
    }
    return { screen: world.screen };
  }
  if (name === 'end') {
    world.startGame();
    world.beginWave(6);
    for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
      let move;
      if (i < 40 / STEP) {
        move = recklessPilot(world);
      } else {
        // Park in the corner and stop firing: divers home in, the rest rain down.
        const dx = 60 - world.player.x;
        move = { x: dx > 10 ? 1 : dx < -10 ? -1 : 0, y: 0 };
      }
      if (world.step(STEP, move, i < 40 / STEP) & EVENT_OVER) break;
    }
    return { screen: world.screen };
  }
  for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false);
  return { screen: SCREEN_TITLE };
}
