import {
  Player, Monster, Star, Bullet, Explosion, ExplosionParticle, Platform, BackgroundElement
} from './types';
import {
  GRAVITY, PLAYER_SPEED, JUMP_FORCE, CANVAS_WIDTH, CANVAS_HEIGHT, SCROLL_THRESHOLD
} from './constants';

// ── COLLISION ─────────────────────────────────────────────────────────────────
function rectOverlap(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// ── PLAYER PHYSICS ────────────────────────────────────────────────────────────
export function updatePlayer(
  player: Player,
  keys: Set<string>,
  platforms: Platform[],
  cameraX: number,
  levelLength: number,
  onDie: () => void
): number {
  if (player.dead) {
    player.deathTimer--;
    player.vy += GRAVITY;
    player.y += player.vy;
    if (player.deathTimer <= 0) onDie();
    return cameraX;
  }

  if (player.invincible > 0) player.invincible--;

  // Horizontal
  let moving = false;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) {
    player.vx = -PLAYER_SPEED;
    player.facingRight = false;
    moving = true;
  } else if (keys.has('ArrowRight') || keys.has('KeyD')) {
    player.vx = PLAYER_SPEED;
    player.facingRight = true;
    moving = true;
  } else {
    player.vx *= 0.82;
    if (Math.abs(player.vx) < 0.5) player.vx = 0;
  }
  player.isRunning = moving && player.onGround;

  // Jump
  if ((keys.has('ArrowUp') || keys.has('KeyW') || keys.has('KeyZ')) && player.onGround) {
    player.vy = JUMP_FORCE;
    player.onGround = false;
    player.isJumping = true;
  }
  // Variable jump height
  if (!keys.has('ArrowUp') && !keys.has('KeyW') && !keys.has('KeyZ') && player.vy < -6) {
    player.vy += 0.8;
  }

  // Gravity
  player.vy += GRAVITY;
  if (player.vy > 18) player.vy = 18;

  player.x += player.vx;
  player.y += player.vy;

  // Anim
  player.animTimer++;
  if (player.isRunning && player.animTimer % 8 === 0) player.animFrame = (player.animFrame + 1) % 4;
  if (player.onGround) player.isJumping = false;

  // Platform collision
  player.onGround = false;
  for (const p of platforms) {
    if (p.type === 'lava') continue; // lava handled separately
    if (!rectOverlap(player.x, player.y, player.width, player.height, p.x, p.y, p.width, p.height)) continue;

    const overlapLeft = (player.x + player.width) - p.x;
    const overlapRight = (p.x + p.width) - player.x;
    const overlapTop = (player.y + player.height) - p.y;
    const overlapBottom = (p.y + p.height) - player.y;

    const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

    if (minOverlap === overlapTop && player.vy >= 0) {
      player.y = p.y - player.height;
      player.vy = 0;
      player.onGround = true;
      // Move with moving platform
      if (p.moving && p.vx) player.x += p.vx;
    } else if (minOverlap === overlapBottom && player.vy < 0) {
      player.y = p.y + p.height;
      player.vy = 2;
    } else if (minOverlap === overlapLeft) {
      player.x = p.x - player.width;
      player.vx = 0;
    } else if (minOverlap === overlapRight) {
      player.x = p.x + p.width;
      player.vx = 0;
    }
  }

  // Bounds
  if (player.x < 0) player.x = 0;
  if (player.x + player.width > levelLength) player.x = levelLength - player.width;

  // Fall into lava / off screen -> die
  if (player.y > CANVAS_HEIGHT + 40) {
    if (player.invincible <= 0) {
      player.dead = true;
      player.deathTimer = 80;
      player.vy = -10;
    }
  }
  // Lava collision
  for (const p of platforms) {
    if (p.type !== 'lava') continue;
    if (rectOverlap(player.x, player.y + player.height - 10, player.width, 10, p.x, p.y, p.width, p.height)) {
      if (player.invincible <= 0) {
        player.dead = true;
        player.deathTimer = 80;
        player.vy = -10;
      }
    }
  }

  // Camera scroll
  const screenX = player.x - cameraX;
  if (screenX > SCROLL_THRESHOLD) cameraX = player.x - SCROLL_THRESHOLD;
  if (screenX < 120) cameraX = player.x - 120;
  cameraX = Math.max(0, Math.min(cameraX, levelLength - CANVAS_WIDTH));

  return cameraX;
}

// ── MOVING PLATFORMS ──────────────────────────────────────────────────────────
export function updateMovingPlatforms(platforms: Platform[]) {
  platforms.forEach(p => {
    if (!p.moving || p.startX === undefined) return;
    p.x += p.vx ?? 0;
    if (p.vx !== undefined && p.moveDir !== undefined && p.moveRange !== undefined) {
      const dist = p.x - p.startX;
      if (dist > p.moveRange || dist < 0) {
        p.vx = -p.vx;
        p.moveDir = -p.moveDir;
      }
    }
  });
}

// ── MONSTERS ──────────────────────────────────────────────────────────────────
export function updateMonsters(
  monsters: Monster[],
  platforms: Platform[],
  player: Player,
  cameraX: number
) {
  monsters.forEach(m => {
    if (!m.alive) return;
    // Only update monsters near camera
    if (m.x - cameraX < -200 || m.x - cameraX > CANVAS_WIDTH + 200) return;

    m.flashTimer = Math.max(0, m.flashTimer - 1);
    m.animTimer++;
    if (m.animTimer % 12 === 0) m.animFrame++;

    // Piranha plants don't move
    if (m.type === 'piranha') return;

    // Gravity
    m.vy += GRAVITY * 0.9;
    if (m.vy > 16) m.vy = 16;

    // Horizontal movement
    m.x += m.vx;
    m.y += m.vy;
    m.dir = m.vx < 0 ? -1 : 1;

    // Platform collision
    m.onGround = false;
    for (const p of platforms) {
      if (p.type === 'lava' || p.type === 'pipe') continue;
      if (!rectOverlap(m.x, m.y, m.width, m.height, p.x, p.y, p.width, p.height)) continue;

      const overlapTop = (m.y + m.height) - p.y;
      const overlapBottom = (p.y + p.height) - m.y;
      const overlapLeft = (m.x + m.width) - p.x;
      const overlapRight = (p.x + p.width) - m.x;
      const minO = Math.min(overlapTop, overlapBottom, overlapLeft, overlapRight);

      if (minO === overlapTop && m.vy >= 0) {
        m.y = p.y - m.height;
        m.vy = 0;
        m.onGround = true;
      } else if (minO === overlapBottom) {
        m.y = p.y + p.height; m.vy = 1;
      } else if (minO === overlapLeft || minO === overlapRight) {
        m.vx = -m.vx; // Reverse direction at walls
      }
    }

    // Edge detection - reverse at platform edges
    if (m.onGround) {
      // edge detection check

      let onEdge = true;
      for (const p of platforms) {
        if (p.type === 'lava' || p.type === 'pipe') continue;
        const checkX = m.vx > 0 ? m.x + m.width + 2 : m.x - 2;
        if (checkX >= p.x && checkX <= p.x + p.width &&
          Math.abs((m.y + m.height) - (p.y)) < 5) {
          onEdge = false;
          break;
        }
      }
      if (onEdge && m.type !== 'boss') m.vx = -m.vx;
    }

    // Boss shooting
    if ((m.type === 'boss' || m.type === 'koopa') && m.shootTimer !== undefined) {
      m.shootTimer--;
      if (m.shootTimer <= 0) {
        m.shootTimer = m.type === 'boss' ? 80 : 150;
        if (!m.monsterBullets) m.monsterBullets = [];
        const dx = player.x - m.x;
        const dy = player.y - m.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        const speed = m.type === 'boss' ? 4.5 : 3;
        if (dist < 600) {
          m.monsterBullets.push({
            x: m.x + m.width / 2,
            y: m.y + m.height / 2,
            vx: (dx / dist) * speed,
            vy: (dy / dist) * speed,
            active: true,
          });
          // Boss fires 3 bullets in a spread
          if (m.type === 'boss') {
            [-0.3, 0.3].forEach(angle => {
              const cos = Math.cos(angle), sin = Math.sin(angle);
              m.monsterBullets!.push({
                x: m.x + m.width / 2, y: m.y + m.height / 2,
                vx: (dx / dist * cos - dy / dist * sin) * speed,
                vy: (dx / dist * sin + dy / dist * cos) * speed,
                active: true,
              });
            });
          }
        }
      }
    }

    // Update monster bullets
    m.monsterBullets?.forEach(mb => {
      if (!mb.active) return;
      mb.x += mb.vx;
      mb.y += mb.vy;
      mb.vy += GRAVITY * 0.3;
      if (mb.x < 0 || mb.x > 9999 || mb.y > CANVAS_HEIGHT + 100) mb.active = false;
      // Check player hit
      if (!player.dead && player.invincible <= 0 &&
        rectOverlap(player.x, player.y, player.width, player.height, mb.x - 5, mb.y - 5, 10, 10)) {
        mb.active = false;
        player.invincible = 120;
        player.lives--;
        if (player.lives <= 0) {
          player.dead = true;
          player.deathTimer = 80;
          player.vy = -10;
        }
      }
    });

    // Monster falls into lava -> kill it
    if (m.y > CANVAS_HEIGHT + 50) m.alive = false;
  });
}

// ── BULLETS ───────────────────────────────────────────────────────────────────
export function fireBullet(player: Player, bullets: Bullet[], ammo: number): number {
  if (ammo <= 0) return ammo;
  bullets.push({
    x: player.x + (player.facingRight ? player.width + 10 : -10),
    y: player.y + player.height - 28,
    vx: player.facingRight ? 14 : -14,
    vy: -1,
    active: true,
    trail: [],
  });
  return ammo === Infinity ? Infinity : ammo - 1;
}

export function updateBullets(bullets: Bullet[], monsters: Monster[], platforms: Platform[], onKill: (m: Monster) => void): Explosion[] {
  const newExplosions: Explosion[] = [];

  bullets.forEach(b => {
    if (!b.active) return;
    // Trail
    b.trail.unshift({ x: b.x, y: b.y });
    if (b.trail.length > 7) b.trail.pop();

    b.x += b.vx;
    b.y += b.vy;
    b.vy += 0.12; // slight gravity on bullets

    // Out of range
    if (b.x < 0 || b.x > 99999 || b.y > CANVAS_HEIGHT + 100 || b.y < -100) {
      b.active = false; return;
    }

    // Hit platform
    for (const p of platforms) {
      if (p.type === 'lava' || p.type === 'pipe') continue;
      if (rectOverlap(b.x - 6, b.y - 6, 12, 12, p.x, p.y, p.width, p.height)) {
        b.active = false;
        newExplosions.push(makeExplosion(b.x, b.y, 'small'));
        return;
      }
    }

    // Hit monster
    for (const m of monsters) {
      if (!m.alive) continue;
      if (rectOverlap(b.x - 8, b.y - 8, 16, 16, m.x, m.y, m.width, m.height)) {
        b.active = false;
        m.hp--;
        m.flashTimer = 20;
        if (m.hp <= 0) {
          m.alive = false;
          onKill(m);
          newExplosions.push(makeExplosion(m.x + m.width / 2, m.y + m.height / 2, m.type === 'boss' ? 'big' : 'medium'));
        } else {
          newExplosions.push(makeExplosion(b.x, b.y, 'small'));
        }
        return;
      }
    }
  });

  // Remove inactive
  for (let i = bullets.length - 1; i >= 0; i--) {
    if (!bullets[i].active) bullets.splice(i, 1);
  }

  return newExplosions;
}

function makeExplosion(x: number, y: number, size: 'small' | 'medium' | 'big'): Explosion {
  const counts = { small: 8, medium: 16, big: 30 };
  const maxRadius = { small: 30, medium: 60, big: 120 };
  const particles: ExplosionParticle[] = [];
  const count = counts[size];
  const colors = ['#ff4500', '#ff8800', '#ffcc00', '#ff0000', '#ffffff', '#ff6600'];

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
    const speed = 2 + Math.random() * (size === 'big' ? 8 : size === 'medium' ? 5 : 3);
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (size === 'big' ? 3 : 1),
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 1 + Math.random() * (size === 'big' ? 5 : 3),
      life: 1,
    });
  }
  return { x, y, radius: 0, maxRadius: maxRadius[size], alpha: 1, particles };
}

export function updateExplosions(explosions: Explosion[]) {
  for (let i = explosions.length - 1; i >= 0; i--) {
    const ex = explosions[i];
    ex.radius += (ex.maxRadius - ex.radius) * 0.2;
    ex.alpha -= 0.06;
    ex.particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += GRAVITY * 0.5;
      p.life -= 0.04;
      p.size *= 0.96;
    });
    if (ex.alpha <= 0) explosions.splice(i, 1);
  }
}

// ── PLAYER-MONSTER COLLISION ──────────────────────────────────────────────────
export function checkPlayerMonsterCollision(
  player: Player,
  monsters: Monster[],
  explosions: Explosion[],
  onKill: (m: Monster) => void
) {
  if (player.dead || player.invincible > 0) return;
  for (const m of monsters) {
    if (!m.alive) continue;
    if (rectOverlap(player.x + 4, player.y + 4, player.width - 8, player.height - 8, m.x, m.y, m.width, m.height)) {
      // Stomping (player falls on top)
      const playerBottom = player.y + player.height;
      const monsterTop = m.y;
      if (player.vy > 0 && playerBottom - monsterTop < 20 && player.y < m.y) {
        m.hp -= 2;
        m.flashTimer = 20;
        player.vy = -8;
        if (m.hp <= 0) {
          m.alive = false;
          onKill(m);
          explosions.push(makeExplosion(m.x + m.width / 2, m.y + m.height / 2, 'medium'));
        }
      } else {
        // Player gets hurt
        player.invincible = 120;
        player.lives--;
        player.vx = player.x < m.x ? -6 : 6;
        player.vy = -8;
        if (player.lives <= 0) {
          player.dead = true;
          player.deathTimer = 80;
          player.vy = -10;
        }
      }
    }
  }
}

// ── STAR COLLECTION ───────────────────────────────────────────────────────────
export function checkStarCollection(player: Player, stars: Star[]): number {
  let collected = 0;
  stars.forEach(s => {
    if (s.collected) return;
    if (rectOverlap(player.x, player.y, player.width, player.height, s.x - 14, s.y - 14, 28, 28)) {
      s.collected = true;
      collected++;
    }
  });
  return collected;
}

// ── BACKGROUND ELEMENTS SCROLL ────────────────────────────────────────────────
export function generateParallaxElements(): BackgroundElement[] {
  return []; // Elements are defined per level
}
