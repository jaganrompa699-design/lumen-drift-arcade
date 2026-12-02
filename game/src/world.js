// LUMEN DRIFT — the world: player, enemies, orbs, waves, collisions and scoring.
// Pure logic: no DOM, no canvas, no Math.random. Every random draw comes from the seeded
// RNG, so the same seed and the same inputs always play the same game.
import { ENEMY, FIELD, ORB, PLAYER, POWERUP, WAVE } from './config.js';
import { makeRng, pick, randInt, randRange } from './random.js';

export const EVENT_OVER = 1;
export const EVENT_HIT = 2;
export const EVENT_WAVE_CLEAR = 4;
export const EVENT_POWERUP = 8;

export const KIND_DRIFTER = 'drifter';
export const KIND_WEAVER = 'weaver';
export const KIND_DIVER = 'diver';
export const KIND_EMBER = 'ember';
export const KIND_SHARD = 'shard';
export const KIND_ELITE = 'elite';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const ENEMY_LABEL = {
  drifter: 'METEOR',
  weaver: 'WEAVER',
  diver: 'DIVER',
  ember: 'EMBER',
  shard: 'SHARD',
  elite: 'ELITE',
};

function waveComposition(rng, wave) {
  const count = WAVE.baseCount + WAVE.perWave * (wave - 1);
  const kinds = [KIND_DRIFTER];
  if (wave >= 2) kinds.push(KIND_WEAVER, KIND_WEAVER);
  if (wave >= 3) kinds.push(KIND_DIVER, KIND_DIVER);
  if (wave >= 4) kinds.push(KIND_EMBER, KIND_EMBER);
  if (wave >= 5) kinds.push(KIND_ELITE);
  const list = [];
  for (let i = 0; i < count; i += 1) list.push(pick(rng, kinds));
  return list;
}

export class World {
  constructor(seed) {
    this.seed = seed >>> 0;
    this.rng = makeRng(this.seed);
    this.reset();
  }

  reset() {
    this.rng = makeRng(this.seed);
    this.screen = SCREEN_TITLE;
    this.score = 0;
    this.best = 0;
    this.chain = 1;
    this.lives = PLAYER.startLives;
    this.wave = 0;
    this.time = 0;
    this.shake = 0;
    this.deathCause = '';
    this.player = {
      x: FIELD.width / 2,
      y: FIELD.height - 90,
      invulnerable: 0,
      spread: 0,
      shield: 0,
      fireCooldown: 0,
      tilt: 0,
    };
    this.bullets = [];
    this.enemies = [];
    this.orbs = [];
    this.powerups = [];
    this.particles = [];
    this.popups = [];
    this.stars = [];
    for (let i = 0; i < 90; i += 1) {
      this.stars.push({
        x: this.rng() * FIELD.width,
        y: this.rng() * FIELD.height,
        size: randRange(this.rng, 0.6, 2.2),
        speed: randRange(this.rng, 8, 42),
        twinkle: randRange(this.rng, 0, Math.PI * 2),
      });
    }
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.wavePhase = 'idle';
    this.breatherTimer = 0;
    this.banner = '';
    this.bannerTimer = 0;
    this.stats = { shots: 0, kills: 0, orbs: 0, grazes: 0, wavesCleared: 0 };
  }

  startGame() {
    this.reset();
    this.screen = SCREEN_PLAY;
    this.beginWave(1);
  }

  beginWave(n) {
    this.wave = n;
    this.spawnQueue = waveComposition(this.rng, n);
    this.waveTotal = this.spawnQueue.length;
    this.waveKills = 0;
    this.spawnTimer = 0.4;
    this.wavePhase = 'spawning';
    this.banner = `WAVE ${n}`;
    this.bannerTimer = 1.6;
  }

  spawnEnemy(kind) {
    const def = ENEMY[kind];
    const speedScale = 1 + WAVE.speedScalePerWave * (this.wave - 1);
    const enemy = {
      kind,
      x: randRange(this.rng, 30, FIELD.width - 30),
      y: -30,
      vx: 0,
      vy: def.speed * speedScale * randRange(this.rng, 0.85, 1.2),
      hp: def.hp,
      radius: def.radius,
      score: def.score,
      orbChance: def.orbChance,
      phase: randRange(this.rng, 0, Math.PI * 2),
      state: 'enter',
      stateTimer: randRange(this.rng, 0.5, 1.4),
      grazed: false,
      flash: 0,
    };
    if (kind === KIND_WEAVER) enemy.vx = randRange(this.rng, 70, 130) * (this.rng() < 0.5 ? -1 : 1);
    if (kind === KIND_DIVER) enemy.vy *= 0.7;
    this.enemies.push(enemy);
  }

  spawnOrb(x, y) {
    this.orbs.push({
      x,
      y,
      vx: randRange(this.rng, -ORB.drift, ORB.drift),
      vy: ORB.fallSpeed * randRange(this.rng, 0.85, 1.15),
      radius: ORB.radius,
      phase: randRange(this.rng, 0, Math.PI * 2),
    });
  }

  spawnPowerup(x, y, forceKind) {
    const kind = forceKind || pick(this.rng, POWERUP.kinds);
    this.powerups.push({ x, y, vy: POWERUP.fallSpeed, radius: POWERUP.radius, kind, phase: 0 });
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = this.rng() * Math.PI * 2;
      const v = randRange(this.rng, speed * 0.3, speed);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: randRange(this.rng, 0.3, 0.8),
        maxLife: 0.8,
        size: randRange(this.rng, 2, 5),
        color,
      });
    }
  }

  popup(x, y, text, color) {
    this.popups.push({ x, y, text, color, life: 1.0 });
  }

  addScore(base, x, y, label) {
    const gained = base * this.chain;
    this.score += gained;
    if (label) this.popup(x, y, `${label} +${gained}`, '#ffe45e');
    return gained;
  }

  killEnemy(enemy, index) {
    this.enemies.splice(index, 1);
    this.stats.kills += 1;
    this.waveKills += 1;
    const color = enemy.kind === KIND_ELITE ? '#c77dff' : enemy.kind === KIND_EMBER ? '#ff3d00' : '#ffb3c1';
    this.burst(enemy.x, enemy.y, color, enemy.kind === KIND_ELITE ? 26 : 14, 190);
    this.addScore(enemy.score, enemy.x, enemy.y, ENEMY_LABEL[enemy.kind]);
    if (this.rng() < enemy.orbChance) this.spawnOrb(enemy.x, enemy.y);
    if (enemy.kind === KIND_EMBER) {
      for (let i = 0; i < 2; i += 1) {
        this.enemies.push({
          kind: KIND_SHARD,
          x: enemy.x + (i === 0 ? -14 : 14),
          y: enemy.y,
          vx: (i === 0 ? -1 : 1) * randRange(this.rng, 90, 150),
          vy: ENEMY.shard.speed,
          hp: 1,
          radius: ENEMY.shard.radius,
          score: ENEMY.shard.score,
          orbChance: ENEMY.shard.orbChance,
          phase: 0,
          state: 'enter',
          stateTimer: 0,
          grazed: false,
          flash: 0,
        });
      }
    }
    if (enemy.kind === KIND_ELITE) this.spawnPowerup(enemy.x, enemy.y);
  }

  hurtPlayer(cause) {
    const p = this.player;
    if (p.invulnerable > 0) return 0;
    if (p.shield > 0) {
      p.shield = 0;
      p.invulnerable = 1.2;
      this.shake = 10;
      this.popup(p.x, p.y - 30, 'SHIELD DOWN!', '#7dffd4');
      this.burst(p.x, p.y, '#7dffd4', 18, 220);
      return EVENT_HIT;
    }
    this.lives -= 1;
    this.chain = 1;
    this.deathCause = cause;
    this.shake = 16;
    this.burst(p.x, p.y, '#ffd23f', 30, 260);
    this.burst(p.x, p.y, '#ff5470', 18, 200);
    if (this.lives <= 0) {
      this.screen = SCREEN_OVER;
      this.best = Math.max(this.best, this.score);
      return EVENT_OVER | EVENT_HIT;
    }
    p.invulnerable = PLAYER.invulnerableSeconds;
    p.spread = 0;
    return EVENT_HIT;
  }

  step(dt, move, firing) {
    let events = 0;
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 40);
    if (this.bannerTimer > 0) this.bannerTimer -= dt;

    for (const star of this.stars) {
      star.y += star.speed * dt;
      star.twinkle += dt * 2;
      if (star.y > FIELD.height) {
        star.y = -2;
        star.x = this.rng() * FIELD.width;
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.985;
      pt.vy *= 0.985;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i -= 1) {
      const pop = this.popups[i];
      pop.y -= 34 * dt;
      pop.life -= dt * 0.9;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    if (this.screen !== SCREEN_PLAY) return events;

    const p = this.player;
    p.invulnerable = Math.max(0, p.invulnerable - dt);
    p.spread = Math.max(0, p.spread - dt);
    p.shield = Math.max(0, p.shield - dt);

    // --- player movement ---
    const nx = p.x + move.x * PLAYER.speed * dt;
    const ny = p.y + move.y * PLAYER.speed * dt;
    p.x = Math.min(FIELD.width - PLAYER.radius - 6, Math.max(PLAYER.radius + 6, nx));
    p.y = Math.min(FIELD.height - PLAYER.radius - 8, Math.max(FIELD.topHud + PLAYER.radius, ny));
    p.tilt += ((move.x * 0.35) - p.tilt) * Math.min(1, dt * 12);

    // --- firing: hold Space / click / touch to fire; standing still fires nothing ---
    p.fireCooldown -= dt;
    if (firing && p.fireCooldown <= 0) {
      p.fireCooldown = PLAYER.fireInterval;
      this.stats.shots += 1;
      const shots = p.spread > 0 ? [-0.16, 0, 0.16] : [0];
      for (const angle of shots) {
        this.bullets.push({
          x: p.x + Math.sin(angle) * 10,
          y: p.y - 18,
          vx: Math.sin(angle) * PLAYER.bulletSpeed,
          vy: -Math.cos(angle) * PLAYER.bulletSpeed,
          radius: PLAYER.bulletRadius,
        });
      }
    }

    // --- spawning ---
    if (this.wavePhase === 'spawning') {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const interval = Math.max(
          WAVE.spawnIntervalMin,
          WAVE.spawnIntervalStart - 0.07 * (this.wave - 1),
        );
        this.spawnTimer = interval * randRange(this.rng, 0.8, 1.25);
        const kind = this.spawnQueue.shift();
        if (kind) this.spawnEnemy(kind);
        if (this.spawnQueue.length === 0) this.wavePhase = 'fighting';
      }
    } else if (this.wavePhase === 'fighting' && this.enemies.length === 0) {
      // The clear bonus is earned, not given: at least half the wave must be shot down.
      // A ship that hides while the field leaks past survives the wave, but earns nothing.
      const earned = this.waveKills >= Math.ceil(this.waveTotal / 2);
      const bonus = earned ? WAVE.clearBonusPerWave * this.wave : 0;
      this.score += bonus;
      this.stats.wavesCleared += 1;
      this.banner = earned ? `WAVE ${this.wave} CLEAR  +${bonus}` : `WAVE ${this.wave} SURVIVED`;
      this.bannerTimer = WAVE.breatherSeconds;
      this.wavePhase = 'breather';
      this.breatherTimer = WAVE.breatherSeconds;
      events |= EVENT_WAVE_CLEAR;
      if (this.wave % POWERUP.lifeEveryWaves === 0 && earned) {
        this.spawnPowerup(randRange(this.rng, 80, FIELD.width - 80), 90, 'life');
      }
    } else if (this.wavePhase === 'breather') {
      this.breatherTimer -= dt;
      if (this.breatherTimer <= 0) this.beginWave(this.wave + 1);
    }

    // --- bullets ---
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20 || b.x < -20 || b.x > FIELD.width + 20) this.bullets.splice(i, 1);
    }

    // --- enemies ---
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      e.flash = Math.max(0, e.flash - dt * 6);
      e.phase += dt * 3;
      if (e.kind === KIND_WEAVER) {
        e.x += e.vx * dt;
        if (e.x < e.radius + 4 || e.x > FIELD.width - e.radius - 4) e.vx *= -1;
        e.y += e.vy * dt;
      } else if (e.kind === KIND_DIVER) {
        if (e.state === 'enter') {
          e.y += e.vy * dt;
          e.stateTimer -= dt;
          if (e.stateTimer <= 0) {
            e.state = 'dive';
            e.vx = (p.x - e.x) * 1.6;
            e.vy = randRange(this.rng, 300, 360);
          }
        } else {
          // Homing dive: steer toward the player's current x the whole way down.
          e.vx = Math.max(-280, Math.min(280, (p.x - e.x) * 2.2));
          e.x += e.vx * dt;
          e.y += e.vy * dt;
        }
      } else if (e.kind === KIND_SHARD) {
        e.x += e.vx * dt;
        e.y += e.vy * dt;
        if (e.x < e.radius || e.x > FIELD.width - e.radius) e.vx *= -1;
      } else {
        e.y += e.vy * dt;
        e.x += Math.sin(e.phase) * 14 * dt;
      }
      // Graze: a near miss pays for risk.
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (!e.grazed && dist < e.radius + PLAYER.radius + ORB.grazeRadius && dist > e.radius + PLAYER.radius) {
        e.grazed = true;
        this.stats.grazes += 1;
        this.score += ORB.grazeScore;
        this.popup(p.x, p.y - 26, `GRAZE +${ORB.grazeScore}`, '#9aa7c7');
      }
      if (e.y > FIELD.height + 40) {
        // A meteor that slips past the line costs score: shooting everything matters.
        this.enemies.splice(i, 1);
        if (this.score > 0) {
          this.score = Math.max(0, this.score - 25);
          this.popup(Math.min(FIELD.width - 60, Math.max(60, e.x)), FIELD.height - 34, 'LEAKED -25', '#ff5470');
        }
      }
    }

    // --- bullets hit enemies ---
    for (let i = this.bullets.length - 1; i >= 0; i -= 1) {
      const b = this.bullets[i];
      let consumed = false;
      for (let j = this.enemies.length - 1; j >= 0; j -= 1) {
        const e = this.enemies[j];
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        const rr = b.radius + e.radius;
        if (dx * dx + dy * dy < rr * rr) {
          e.hp -= 1;
          e.flash = 1;
          consumed = true;
          if (e.hp <= 0) this.killEnemy(e, j);
          break;
        }
      }
      if (consumed) this.bullets.splice(i, 1);
    }

    // --- orbs ---
    for (let i = this.orbs.length - 1; i >= 0; i -= 1) {
      const o = this.orbs[i];
      o.phase += dt * 4;
      o.x += o.vx * dt + Math.sin(o.phase) * 12 * dt;
      o.x = Math.min(FIELD.width - o.radius, Math.max(o.radius, o.x));
      o.y += o.vy * dt;
      const dx = o.x - p.x;
      const dy = o.y - p.y;
      const rr = o.radius + PLAYER.radius + 6;
      if (dx * dx + dy * dy < rr * rr) {
        this.orbs.splice(i, 1);
        this.stats.orbs += 1;
        this.chain = Math.min(ORB.chainCap, this.chain + 1);
        this.addScore(ORB.baseScore, o.x, o.y, 'LUMEN');
        continue;
      }
      if (o.y > FIELD.height + 20) {
        this.orbs.splice(i, 1);
        if (this.chain > 1) {
          this.chain = 1;
          this.popup(p.x, p.y - 26, 'CHAIN LOST', '#ff5470');
        }
      }
    }

    // --- power-ups ---
    for (let i = this.powerups.length - 1; i >= 0; i -= 1) {
      const u = this.powerups[i];
      u.phase += dt * 3;
      u.y += u.vy * dt;
      const dx = u.x - p.x;
      const dy = u.y - p.y;
      const rr = u.radius + PLAYER.radius + 6;
      if (dx * dx + dy * dy < rr * rr) {
        this.powerups.splice(i, 1);
        events |= EVENT_POWERUP;
        if (u.kind === 'spread') {
          p.spread = PLAYER.spreadSeconds;
          this.popup(p.x, p.y - 30, 'TRIPLE SHOT!', '#7dffd4');
        } else if (u.kind === 'shield') {
          p.shield = PLAYER.shieldSeconds;
          this.popup(p.x, p.y - 30, 'SHIELD UP!', '#7dffd4');
        } else {
          this.lives = Math.min(5, this.lives + 1);
          this.popup(p.x, p.y - 30, '+1 LIFE!', '#ffd23f');
        }
        continue;
      }
      if (u.y > FIELD.height + 20) this.powerups.splice(i, 1);
    }

    // --- enemies hit the player: one clear reason per death ---
    for (let i = this.enemies.length - 1; i >= 0; i -= 1) {
      const e = this.enemies[i];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const rr = e.radius + PLAYER.radius - 3;
      if (dx * dx + dy * dy < rr * rr) {
        const cause = `Hit by a ${ENEMY_LABEL[e.kind].toLowerCase()} — it touched your ship`;
        const result = this.hurtPlayer(cause);
        events |= result;
        if (result & EVENT_OVER) return events;
        this.enemies.splice(i, 1);
        break;
      }
    }

    return events;
  }
}
