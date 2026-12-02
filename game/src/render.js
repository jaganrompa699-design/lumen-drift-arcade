// LUMEN DRIFT — all drawing: starfield, ships, enemies, HUD and screens.
// Canvas 2D only, shapes drawn in code. The HUD is drawn on the canvas so every
// screenshot shows score at the top, lives in a corner and the wave number.
import { FIELD, PALETTE, PLAYER } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const FONT_TITLE = '900 64px "Segoe UI", system-ui, sans-serif';
const FONT_BIG = '800 30px "Segoe UI", system-ui, sans-serif';
const FONT_HUD = '800 26px "Consolas", "SF Mono", monospace';
const FONT_HUD_SMALL = '700 15px "Consolas", "SF Mono", monospace';
const FONT_BODY = '600 19px "Segoe UI", system-ui, sans-serif';
const FONT_SMALL = '600 15px "Segoe UI", system-ui, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255, 77, 109, 0.18)';
  ctx.fill();
  if (!filled) {
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
  ctx.restore();
}

function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.backgroundTop);
  grad.addColorStop(1, PALETTE.backgroundBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const star of world.stars) {
    const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = star.size > 1.6 ? PALETTE.starBright : PALETTE.starDim;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
  // A faint nebula band so the field never looks flat.
  const nebula = ctx.createRadialGradient(720, 150, 20, 720, 150, 320);
  nebula.addColorStop(0, 'rgba(119, 77, 255, 0.14)');
  nebula.addColorStop(1, 'rgba(119, 77, 255, 0)');
  ctx.fillStyle = nebula;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (world.screen === SCREEN_OVER) return;
  const blink = p.invulnerable > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.tilt);
  if (blink) ctx.globalAlpha = 0.35;
  if (p.shield > 0) {
    ctx.beginPath();
    ctx.arc(0, 0, PLAYER.radius + 12 + Math.sin(world.time * 5) * 2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(125, 255, 212, 0.75)';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }
  ctx.shadowColor = PALETTE.playerGlow;
  ctx.shadowBlur = 18;
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.moveTo(0, -PLAYER.radius - 4);
  ctx.lineTo(PLAYER.radius - 3, PLAYER.radius - 2);
  ctx.lineTo(4, PLAYER.radius - 8);
  ctx.lineTo(-4, PLAYER.radius - 8);
  ctx.lineTo(-PLAYER.radius + 3, PLAYER.radius - 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff7d6';
  ctx.beginPath();
  ctx.arc(0, -2, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Engine flame.
  const flame = 10 + Math.sin(world.time * 30) * 4;
  ctx.fillStyle = '#ff9d00';
  ctx.beginPath();
  ctx.moveTo(-5, PLAYER.radius - 6);
  ctx.lineTo(0, PLAYER.radius + flame);
  ctx.lineTo(5, PLAYER.radius - 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  ctx.save();
  ctx.translate(e.x, e.y);
  if (e.flash > 0) ctx.globalAlpha = 0.55 + 0.45 * e.flash;
  const pulse = 1 + Math.sin(time * 6 + e.phase) * 0.06;
  ctx.scale(pulse, pulse);
  if (e.kind === 'drifter') {
    ctx.rotate(Math.sin(e.phase) * 0.3);
    ctx.fillStyle = '#ff4d6d';
    ctx.strokeStyle = '#ff8fa3';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const a = (i / 7) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius : e.radius * 0.62;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5c0a1e';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'weaver') {
    ctx.fillStyle = '#4dc9ff';
    ctx.strokeStyle = '#b8ecff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.lineTo(e.radius, 0);
    ctx.lineTo(0, e.radius);
    ctx.lineTo(-e.radius, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#062a3d';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'diver') {
    ctx.rotate(e.state === 'dive' ? Math.atan2(e.vy, e.vx) + Math.PI / 2 : 0);
    ctx.fillStyle = '#ff9f1c';
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, e.radius);
    ctx.lineTo(e.radius * 0.85, -e.radius * 0.5);
    ctx.lineTo(0, -e.radius * 0.2);
    ctx.lineTo(-e.radius * 0.85, -e.radius * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#4d2700';
    ctx.beginPath();
    ctx.arc(0, 2, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'ember') {
    ctx.fillStyle = '#ff3d00';
    ctx.strokeStyle = '#ffb199';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff3d00';
    ctx.beginPath();
    ctx.arc(0, 0, e.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'shard') {
    ctx.rotate(Math.atan2(e.vy, e.vx));
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.moveTo(e.radius, 0);
    ctx.lineTo(-e.radius, e.radius * 0.7);
    ctx.lineTo(-e.radius * 0.4, 0);
    ctx.lineTo(-e.radius, -e.radius * 0.7);
    ctx.closePath();
    ctx.fill();
  } else {
    // elite: a crowned hexagon, the only gold enemy on the field.
    ctx.fillStyle = '#c77dff';
    ctx.strokeStyle = '#f0d9ff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const x = Math.cos(a) * e.radius;
      const y = Math.sin(a) * e.radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(-8, -e.radius - 8);
    ctx.lineTo(-4, -e.radius + 2);
    ctx.lineTo(0, -e.radius - 8);
    ctx.lineTo(4, -e.radius + 2);
    ctx.lineTo(8, -e.radius - 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawOrb(ctx, o) {
  const glow = 0.75 + 0.25 * Math.sin(o.phase);
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.shadowColor = PALETTE.orb;
  ctx.shadowBlur = 14 * glow;
  ctx.fillStyle = PALETTE.orb;
  ctx.beginPath();
  ctx.arc(0, 0, o.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.orbCore;
  ctx.beginPath();
  ctx.arc(0, 0, o.radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, u) {
  const bob = Math.sin(u.phase) * 2;
  ctx.save();
  ctx.translate(u.x, u.y + bob);
  ctx.shadowColor = '#7dffd4';
  ctx.shadowBlur = 12;
  ctx.fillStyle = u.kind === 'life' ? '#ff4d6d' : '#7dffd4';
  ctx.beginPath();
  ctx.arc(0, 0, u.radius + 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0b1026';
  ctx.font = '900 15px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(u.kind === 'spread' ? '3×' : u.kind === 'shield' ? 'S' : '+', 0, 1);
  ctx.restore();
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.shadowColor = PALETTE.bullet;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = PALETTE.bullet;
  ctx.lineWidth = 3;
  ctx.fillStyle = PALETTE.bullet;
  for (const b of world.bullets) {
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + 12);
    ctx.lineTo(b.x, b.y - 4);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = FONT_SMALL;
  for (const pop of world.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  // Top bar: lives left, score centre, wave right.
  ctx.save();
  ctx.fillStyle = 'rgba(8, 11, 26, 0.94)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.topHud);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(0, FIELD.topHud - 1, FIELD.width, 1);

  ctx.textBaseline = 'middle';
  for (let i = 0; i < 5; i += 1) drawHeart(ctx, 28 + i * 30, 26, 17, i < world.lives);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT_HUD_SMALL;
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 20, 52);

  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT_HUD;
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 24);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT_HUD_SMALL;
  ctx.fillText(`BEST ${String(world.best).padStart(6, '0')}`, FIELD.width / 2, 50);
  if (world.chain > 1) {
    ctx.fillStyle = PALETTE.orb;
    ctx.font = '800 17px "Consolas", monospace';
    ctx.fillText(`CHAIN ×${world.chain}`, FIELD.width / 2, 70);
  }

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT_HUD;
  ctx.fillText(`WAVE ${String(world.wave).padStart(2, '0')}`, FIELD.width - 20, 24);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT_HUD_SMALL;
  const active = [];
  if (world.player.spread > 0) active.push(`TRIPLE ${Math.ceil(world.player.spread)}s`);
  if (world.player.shield > 0) active.push(`SHIELD ${Math.ceil(world.player.shield)}s`);
  ctx.fillText(active.length > 0 ? active.join('   ') : 'MUTE: M   PAUSE: P', FIELD.width - 20, 50);
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerTimer);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = FONT_BIG;
  ctx.shadowColor = '#7d4dff';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(world.banner, FIELD.width / 2, 150);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 20, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#7d4dff';
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_TITLE;
  ctx.fillText('LUMEN DRIFT', FIELD.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.orb;
  ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Catch the light. Dodge the dark.', FIELD.width / 2, 245);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT_BODY;
  const lines = [
    'Move:  ARROWS / WASD  or  MOUSE   •   Hold SPACE / CLICK to fire',
    'Shoot meteors — they drop lumen orbs. Catch orbs to raise your CHAIN (up to ×8).',
    'A dropped orb breaks the chain. A meteor that slips past costs 25 points.',
    'A graze — a near miss — still pays +10. Embers split in two when shot.',
    'Divers dive at you. Elites drop power-ups. 3 lives. Waves get faster and thicker.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 320 + i * 34));
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.player;
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO START', FIELD.width / 2, 540);
  ctx.globalAlpha = 1;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT_SMALL;
  ctx.fillText('P pause   •   M mute   •   R instant restart', FIELD.width / 2, 578);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 20, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = FONT_TITLE;
  ctx.shadowColor = '#ff2244';
  ctx.shadowBlur = 26;
  ctx.fillText('GAME OVER', FIELD.width / 2, 170);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT_BODY;
  ctx.fillText(world.deathCause || 'Your ship was lost to the dark.', FIELD.width / 2, 235);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = '800 24px "Consolas", monospace';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.player;
  ctx.font = '900 56px "Consolas", monospace';
  ctx.fillText(String(world.score).padStart(6, '0'), FIELD.width / 2, 355);
  ctx.fillStyle = PALETTE.hudText;
  ctx.font = FONT_BODY;
  ctx.fillText(
    `Wave ${world.wave}  •  ${world.stats.kills} meteors shot  •  ${world.stats.orbs} orbs caught  •  ${world.stats.grazes} grazes`,
    FIELD.width / 2,
    425,
  );
  ctx.fillStyle = world.score >= world.best && world.score > 0 ? PALETTE.orb : PALETTE.hudDim;
  ctx.font = '800 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    world.score >= world.best && world.score > 0 ? '★ NEW BEST SCORE ★' : `Best: ${String(world.best).padStart(6, '0')}`,
    FIELD.width / 2,
    465,
  );
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.player;
  ctx.font = '800 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R TO PLAY AGAIN', FIELD.width / 2, 545);
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(5, 8, 20, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT_BIG;
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.fillStyle = PALETTE.hudDim;
  ctx.font = FONT_BODY;
  ctx.fillText('Press P to resume', FIELD.width / 2, FIELD.height / 2 + 40);
  ctx.restore();
}

/** Draw one frame of `world` onto `ctx` (the canvas is FIELD.width × FIELD.height). */
export function drawGame(ctx, world, paused) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  for (const o of world.orbs) drawOrb(ctx, o);
  for (const u of world.powerups) drawPowerup(ctx, u);
  for (const e of world.enemies) drawEnemy(ctx, e, world.time);
  drawBullets(ctx, world);
  drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();
  if (world.screen === SCREEN_PLAY || world.screen === SCREEN_OVER) drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  if (world.screen === SCREEN_OVER) drawGameOver(ctx, world);
  if (paused) drawPaused(ctx);
}
