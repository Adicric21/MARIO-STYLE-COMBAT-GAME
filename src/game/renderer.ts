import { Platform, Player, Monster, Star, Bullet, Explosion, BackgroundElement } from './types';
import { TILE_SIZE as T, CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';

// ── DRAW BACKGROUND ──────────────────────────────────────────────────────────
export function drawBackground(ctx: CanvasRenderingContext2D, bgColors: string[], cameraX: number, levelLength: number) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, bgColors[0] || '#1a0505');
  grad.addColorStop(0.5, bgColors[1] || '#2d0a0a');
  grad.addColorStop(1, bgColors[2] || '#3d0f0f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Stars / dots in sky
  ctx.save();
  for (let i = 0; i < 80; i++) {
    const sx = ((i * 137.5 + 50) % levelLength) - cameraX * 0.05;
    const sy = (i * 53.7) % (CANVAS_HEIGHT * 0.6);
    const size = 0.5 + (i % 3) * 0.7;
    const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(Date.now() / 600 + i));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = i % 5 === 0 ? '#ff8888' : i % 3 === 0 ? '#ffcc88' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx, sy, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ── DRAW BACKGROUND ELEMENTS ─────────────────────────────────────────────────
export function drawBgElements(ctx: CanvasRenderingContext2D, elements: BackgroundElement[], cameraX: number) {
  elements.forEach(el => {
    const sx = el.x - cameraX * el.speed;
    if (sx < -300 || sx > CANVAS_WIDTH + 300) return;

    ctx.save();
    if (el.type === 'cloud') {
      drawCloud(ctx, sx, el.y, el.size, el.color || '#ff4400');
    } else if (el.type === 'chimney') {
      drawChimney(ctx, sx, el.y, el.size, el.color || '#333');
    } else if (el.type === 'mountain') {
      drawMountain(ctx, sx, el.y, el.size, el.color || '#3d0000');
    } else if (el.type === 'building') {
      drawBuilding(ctx, sx, el.y, el.size, el.color || '#1a0a2e');
    }
    ctx.restore();
  });
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 20;
  const r = 30 * size;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + r * 0.7, y - r * 0.3, r * 0.7, 0, Math.PI * 2);
  ctx.arc(x - r * 0.7, y - r * 0.2, r * 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawChimney(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const w = 24 * size, h = 80 * size;
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y - h, w, h);
  // Smoke
  for (let i = 0; i < 5; i++) {
    const smokeY = y - h - i * 20 - ((Date.now() / 30 + i * 10) % 20);
    const alpha = 0.4 - i * 0.07;
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = '#ff6600';
    ctx.shadowColor = '#ff4400';
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(x + (i % 2 === 0 ? -5 : 5), smokeY, 8 + i * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawMountain(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const w = 120 * size, h = 200 * size;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x - w / 2, y);
  ctx.lineTo(x + w / 2, y);
  ctx.closePath();
  ctx.fill();
  // Lava glow on top
  ctx.fillStyle = '#ff4400';
  ctx.shadowColor = '#ff4400';
  ctx.shadowBlur = 30;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(x, y - h + 10, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

function drawBuilding(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const w = 60 * size, h = 150 * size;
  ctx.fillStyle = color;
  ctx.fillRect(x - w / 2, y - h, w, h);
  // Windows
  ctx.fillStyle = '#ffcc00';
  ctx.shadowColor = '#ffcc00';
  ctx.shadowBlur = 8;
  ctx.globalAlpha = 0.7;
  for (let wy = 0; wy < 5; wy++) {
    for (let wx = 0; wx < 2; wx++) {
      if (Math.random() > 0.3) {
        ctx.fillRect(x - w / 2 + 8 + wx * 22, y - h + 10 + wy * 25, 12, 10);
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
}

// ── DRAW PLATFORMS ────────────────────────────────────────────────────────────
export function drawPlatforms(ctx: CanvasRenderingContext2D, platforms: Platform[], cameraX: number, tick: number) {
  platforms.forEach(p => {
    const sx = p.x - cameraX;
    if (sx + p.width < -10 || sx > CANVAS_WIDTH + 10) return;

    if (p.type === 'ground') {
      drawGround(ctx, sx, p.y, p.width);
    } else if (p.type === 'brick') {
      drawBrick(ctx, sx, p.y, p.width);
    } else if (p.type === 'question') {
      drawQuestion(ctx, sx, p.y, p.width, tick);
    } else if (p.type === 'pipe') {
      drawPipe(ctx, sx, p.y, p.width, p.height);
    } else if (p.type === 'lava') {
      drawLava(ctx, sx, p.y, p.width, tick);
    } else if (p.type === 'solid' || p.type === 'moving') {
      drawSolid(ctx, sx, p.y, p.width);
    }
  });
}

function drawGround(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  // Top soil
  ctx.fillStyle = '#5c3d11';
  ctx.fillRect(x, y, w, 8);
  // Main ground
  const grad = ctx.createLinearGradient(x, y + 8, x, y + T);
  grad.addColorStop(0, '#4a2c0a');
  grad.addColorStop(1, '#2d1a05');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y + 8, w, T - 8);
  // Crack pattern
  ctx.strokeStyle = '#3a2208';
  ctx.lineWidth = 1;
  for (let i = 0; i < w; i += 20) {
    ctx.beginPath();
    ctx.moveTo(x + i, y + 8);
    ctx.lineTo(x + i + 10, y + T);
    ctx.stroke();
  }
}

function drawBrick(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const bw = T;
  for (let i = 0; i < w / bw; i++) {
    const bx = x + i * bw;
    // Base
    const grad = ctx.createLinearGradient(bx, y, bx, y + T);
    grad.addColorStop(0, '#d44000');
    grad.addColorStop(0.5, '#c03800');
    grad.addColorStop(1, '#8b2000');
    ctx.fillStyle = grad;
    ctx.fillRect(bx + 1, y + 1, bw - 2, T - 2);
    // Highlight
    ctx.fillStyle = 'rgba(255,120,60,0.4)';
    ctx.fillRect(bx + 2, y + 2, bw - 4, 4);
    // Border
    ctx.strokeStyle = '#6b1800';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, y + 0.5, bw - 1, T - 1);
    // Inner mortar lines
    ctx.fillStyle = '#6b1800';
    ctx.fillRect(bx, y + T / 2, bw, 2);
  }
}

function drawQuestion(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, tick: number) {
  const bw = T;
  for (let i = 0; i < w / bw; i++) {
    const bx = x + i * bw;
    const pulse = Math.sin(tick / 15 + i) * 0.15 + 0.85;
    const grad = ctx.createLinearGradient(bx, y, bx, y + T);
    grad.addColorStop(0, `hsl(45,100%,${60 * pulse}%)`);
    grad.addColorStop(1, `hsl(35,100%,${40 * pulse}%)`);
    ctx.fillStyle = grad;
    ctx.fillRect(bx + 1, y + 1, bw - 2, T - 2);
    // Glow
    ctx.shadowColor = '#ffaa00';
    ctx.shadowBlur = 12 * pulse;
    ctx.strokeStyle = '#cc7700';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx + 1, y + 1, bw - 2, T - 2);
    ctx.shadowBlur = 0;
    // ? mark
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', bx + bw / 2, y + T / 2);
  }
}

function drawPipe(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, _h: number) {
  // Pipe body
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#1e8449');
  grad.addColorStop(0.3, '#27ae60');
  grad.addColorStop(0.7, '#2ecc71');
  grad.addColorStop(1, '#1e8449');
  ctx.fillStyle = grad;
  ctx.fillRect(x + 2, y, w - 4, T);
  // Rim at top
  ctx.fillStyle = '#145a32';
  ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = '#1e8449';
  ctx.fillRect(x, y + 8, 3, T - 8);
  ctx.fillRect(x + w - 3, y + 8, 3, T - 8);
  // Highlight
  ctx.fillStyle = 'rgba(100,255,150,0.25)';
  ctx.fillRect(x + 6, y + 4, 6, T - 8);
}

function drawLava(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, tick: number) {
  // Lava base
  const grad = ctx.createLinearGradient(x, y, x, y + T);
  grad.addColorStop(0, '#ff4500');
  grad.addColorStop(0.5, '#cc2200');
  grad.addColorStop(1, '#660000');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, T);
  // Animated glow on top
  ctx.shadowColor = '#ff6600';
  ctx.shadowBlur = 20;
  for (let i = 0; i < w; i += 16) {
    const waveY = y + 4 + Math.sin((tick / 8 + i / 20)) * 4;
    ctx.fillStyle = `rgba(255,${80 + Math.sin(tick / 5 + i) * 40},0,0.8)`;
    ctx.beginPath();
    ctx.arc(x + i + 8, waveY, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
}

function drawSolid(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  const grad = ctx.createLinearGradient(x, y, x, y + T);
  grad.addColorStop(0, '#95a5a6');
  grad.addColorStop(1, '#5d6d7e');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, T);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.fillRect(x, y, w, 4);
  ctx.strokeStyle = '#4a5568';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, T);
}

// ── DRAW PLAYER (MARIO) ───────────────────────────────────────────────────────
export function drawPlayer(ctx: CanvasRenderingContext2D, player: Player, cameraX: number, tick: number) {
  const sx = player.x - cameraX;
  const sy = player.y;
  const flicker = player.invincible > 0 && Math.floor(tick / 4) % 2 === 0;
  if (flicker) return;

  ctx.save();
  if (!player.facingRight) {
    ctx.translate(sx + player.width / 2, sy + player.height / 2);
    ctx.scale(-1, 1);
    ctx.translate(-(player.width / 2), -(player.height / 2));
  } else {
    ctx.translate(sx, sy);
  }

  const x = 0, y = 0;
  const W = player.width, H = player.height;
  const frame = player.isRunning ? Math.floor(tick / 8) % 4 : 0;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(W / 2, H + 2, W / 2, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Shoes
  ctx.fillStyle = '#2c1810';
  ctx.fillRect(x + 1, y + H - 8, 12, 8);
  ctx.fillRect(x + W - 13, y + H - 8, 12, 8);

  // Legs (animated)
  ctx.fillStyle = '#2980b9';
  const legOffset = player.isJumping ? 0 : Math.sin(frame * Math.PI / 2) * 4;
  ctx.fillRect(x + 2, y + H - 18, 12, 12);
  ctx.fillRect(x + W - 14, y + H - 18, 12, 12);

  // Body / Overalls
  const bodyGrad = ctx.createLinearGradient(x, y + H - 22, x, y + H - 6);
  bodyGrad.addColorStop(0, '#3498db');
  bodyGrad.addColorStop(1, '#2472a4');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(x + 2, y + H - 22, W - 4, 14);

  // Overall straps
  ctx.fillStyle = '#1abc9c';
  ctx.fillRect(x + 5, y + H - 26, 5, 8);
  ctx.fillRect(x + W - 10, y + H - 26, 5, 8);

  // Shirt (red)
  const shirtGrad = ctx.createLinearGradient(x, y + H - 32, x, y + H - 20);
  shirtGrad.addColorStop(0, '#e74c3c');
  shirtGrad.addColorStop(1, '#c0392b');
  ctx.fillStyle = shirtGrad;
  ctx.fillRect(x + 1, y + H - 32, W - 2, 12);

  // Head
  ctx.fillStyle = '#f0c080';
  ctx.beginPath();
  ctx.ellipse(x + W / 2, y + H - 38, 13, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hat
  const hatGrad = ctx.createLinearGradient(x, y + H - 54, x, y + H - 40);
  hatGrad.addColorStop(0, '#c0392b');
  hatGrad.addColorStop(1, '#e74c3c');
  ctx.fillStyle = '#e74c3c';
  ctx.fillRect(x + 1, y + H - 52, W - 2, 16);
  ctx.fillStyle = '#c0392b';
  ctx.fillRect(x - 2, y + H - 40, W + 4, 5);
  // Hat 'M' logo
  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 10px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('M', x + W / 2, y + H - 44);

  // Eyes
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(x + W / 2 - 5, y + H - 40, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x + W / 2 - 4.2, y + H - 40.5, 1, 0, Math.PI * 2);
  ctx.fill();

  // Mustache
  ctx.fillStyle = '#4a2c0a';
  ctx.fillRect(x + W / 2 - 8, y + H - 36, 16, 3);

  // Weapon - GUN (held in right hand)
  drawWeapon(ctx, x, y, W, H, player.isJumping, frame);

  // Leg animation
  if (player.isRunning && !player.isJumping) {
    ctx.fillStyle = '#2980b9';
    ctx.fillRect(x + 2, y + H - 18 + legOffset, 12, 3);
    ctx.fillRect(x + W - 14, y + H - 18 - legOffset, 12, 3);
  }

  ctx.restore();
}

function drawWeapon(ctx: CanvasRenderingContext2D, x: number, y: number, W: number, H: number, jumping: boolean, frame: number) {
  const gx = x + W - 4;
  const gy = y + H - 30 + (jumping ? -4 : Math.sin(frame) * 2);
  // Gun handle
  ctx.fillStyle = '#2c1810';
  ctx.fillRect(gx, gy + 8, 8, 12);
  // Gun barrel
  const barrelGrad = ctx.createLinearGradient(gx, gy, gx + 20, gy);
  barrelGrad.addColorStop(0, '#555');
  barrelGrad.addColorStop(1, '#888');
  ctx.fillStyle = barrelGrad;
  ctx.fillRect(gx, gy, 22, 7);
  // Highlight on barrel
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.fillRect(gx + 2, gy + 1, 16, 2);
  // Muzzle glow
  ctx.shadowColor = '#ffaa00';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#ffcc00';
  ctx.beginPath();
  ctx.arc(gx + 22, gy + 3.5, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Trigger
  ctx.fillStyle = '#888';
  ctx.fillRect(gx + 5, gy + 7, 3, 5);
}

// ── DRAW BULLETS ──────────────────────────────────────────────────────────────
export function drawBullets(ctx: CanvasRenderingContext2D, bullets: Bullet[], cameraX: number) {
  bullets.forEach(b => {
    if (!b.active) return;
    const sx = b.x - cameraX;
    // Trail
    b.trail.forEach((t, i) => {
      const alpha = (i / b.trail.length) * 0.6;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 2 === 0 ? '#ff8800' : '#ffff00';
      ctx.beginPath();
      ctx.arc(t.x - cameraX, t.y, 3 - i * 0.3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    // Bullet core
    ctx.shadowColor = '#ffff00';
    ctx.shadowBlur = 15;
    ctx.fillStyle = '#ffff00';
    ctx.beginPath();
    ctx.arc(sx, b.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(sx - 1, b.y - 1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  });
}

// ── DRAW MONSTERS ─────────────────────────────────────────────────────────────
export function drawMonsters(ctx: CanvasRenderingContext2D, monsters: Monster[], cameraX: number, tick: number) {
  monsters.forEach(m => {
    if (!m.alive) return;
    const sx = m.x - cameraX;
    if (sx + m.width < -20 || sx > CANVAS_WIDTH + 20) return;
    ctx.save();
    const flash = m.flashTimer > 0 && Math.floor(tick / 3) % 2 === 0;
    if (flash) ctx.globalAlpha = 0.4;

    if (m.type === 'goomba') drawGoomba(ctx, sx, m.y, m.width, m.height, m.animFrame, m.dir);
    else if (m.type === 'koopa') drawKoopa(ctx, sx, m.y, m.width, m.height, m.animFrame, m.dir);
    else if (m.type === 'spiny') drawSpiny(ctx, sx, m.y, m.width, m.height, m.animFrame, m.dir);
    else if (m.type === 'boss') drawBoss(ctx, sx, m.y, m.width, m.height, m.animFrame, m.dir, tick);

    ctx.globalAlpha = 1;
    // HP bar
    if (m.maxHp > 2) {
      const barW = m.width;
      const hpRatio = m.hp / m.maxHp;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(sx, m.y - 10, barW, 5);
      const hpGrad = ctx.createLinearGradient(sx, 0, sx + barW, 0);
      hpGrad.addColorStop(0, '#e74c3c');
      hpGrad.addColorStop(hpRatio, '#2ecc71');
      ctx.fillStyle = hpGrad;
      ctx.fillRect(sx, m.y - 10, barW * hpRatio, 5);
    }
    ctx.restore();

    // Monster bullets
    m.monsterBullets?.forEach(mb => {
      if (!mb.active) return;
      const mbx = mb.x - cameraX;
      ctx.shadowColor = '#ff00ff';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#ff00ff';
      ctx.beginPath();
      ctx.arc(mbx, mb.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  });
}

function drawGoomba(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frame: number, dir: number) {
  const walk = Math.sin(frame * 0.3) * 3;
  // Body
  const grad = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w / 2);
  grad.addColorStop(0, '#d35400');
  grad.addColorStop(1, '#873600');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2 + 4, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Feet
  ctx.fillStyle = '#2c1810';
  ctx.beginPath();
  ctx.ellipse(x + 8, y + h - 2, 8, 5, -0.3 + walk * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + w - 8, y + h - 2, 8, 5, 0.3 - walk * 0.1, 0, Math.PI * 2);
  ctx.fill();
  // Eyes
  const eyeOffset = dir < 0 ? -2 : 2;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x + w / 2 - 7 + eyeOffset, y + h / 2 - 4, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w / 2 + 7 + eyeOffset, y + h / 2 - 4, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(x + w / 2 - 6 + eyeOffset, y + h / 2 - 3, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w / 2 + 8 + eyeOffset, y + h / 2 - 3, 3, 0, Math.PI * 2); ctx.fill();
  // Angry eyebrows
  ctx.strokeStyle = '#000'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(x + w / 2 - 13 + eyeOffset, y + h / 2 - 10); ctx.lineTo(x + w / 2 - 1 + eyeOffset, y + h / 2 - 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w / 2 + 1 + eyeOffset, y + h / 2 - 7); ctx.lineTo(x + w / 2 + 13 + eyeOffset, y + h / 2 - 10); ctx.stroke();
  // Fangs
  ctx.fillStyle = '#fff';
  ctx.fillRect(x + w / 2 - 8 + eyeOffset, y + h / 2 + 4, 5, 7);
  ctx.fillRect(x + w / 2 + 3 + eyeOffset, y + h / 2 + 4, 5, 7);
}

function drawKoopa(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frame: number, dir: number) {
  // Shell
  const shellGrad = ctx.createRadialGradient(x + w / 2, y + h * 0.55, 0, x + w / 2, y + h * 0.55, w * 0.5);
  shellGrad.addColorStop(0, '#2ecc71');
  shellGrad.addColorStop(1, '#1a8a4a');
  ctx.fillStyle = shellGrad;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h * 0.6, w * 0.48, h * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Shell pattern
  ctx.strokeStyle = '#155e3a';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + h * 0.22); ctx.lineTo(x + w / 2, y + h * 0.95); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w / 2 - w * 0.4, y + h * 0.6); ctx.lineTo(x + w / 2 + w * 0.4, y + h * 0.6); ctx.stroke();
  // Head
  ctx.fillStyle = '#f0c080';
  ctx.beginPath();
  ctx.ellipse(x + w / 2 + (dir < 0 ? -w * 0.2 : w * 0.2), y + h * 0.22, w * 0.28, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eyes
  ctx.fillStyle = '#e74c3c';
  ctx.beginPath(); ctx.arc(x + w / 2 + (dir < 0 ? -w * 0.28 : w * 0.12), y + h * 0.17, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(x + w / 2 + (dir < 0 ? -w * 0.27 : w * 0.13), y + h * 0.17, 2.5, 0, Math.PI * 2); ctx.fill();
  // Legs
  ctx.fillStyle = '#f0c080';
  const legSwing = Math.sin(frame * 0.25) * 5;
  ctx.fillRect(x + 5, y + h - 14, 10, 14 + legSwing * 0.5);
  ctx.fillRect(x + w - 15, y + h - 14, 10, 14 - legSwing * 0.5);
  ctx.fillStyle = '#333';
  ctx.fillRect(x + 4, y + h - 4, 12, 5);
  ctx.fillRect(x + w - 16, y + h - 4, 12, 5);
}

function drawSpiny(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frame: number, _dir: number) {
  // Body
  const grad = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w / 2);
  grad.addColorStop(0, '#e74c3c');
  grad.addColorStop(1, '#8e1a0a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2 + 2, w / 2 - 2, 0, Math.PI * 2);
  ctx.fill();
  // Spikes
  ctx.fillStyle = '#ff6b6b';
  ctx.shadowColor = '#ff0000';
  ctx.shadowBlur = 10;
  const numSpikes = 8;
  for (let i = 0; i < numSpikes; i++) {
    const angle = (i / numSpikes) * Math.PI * 2 + frame * 0.05;
    const bx = x + w / 2 + Math.cos(angle) * (w / 2 - 4);
    const by = y + h / 2 + 2 + Math.sin(angle) * (h / 2 - 4);
    const tx = x + w / 2 + Math.cos(angle) * (w / 2 + 8);
    const ty = y + h / 2 + 2 + Math.sin(angle) * (h / 2 + 8);
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(tx, ty);
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ff6b6b';
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  // Eyes (glowing)
  ctx.shadowColor = '#ff0000';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#ff0000';
  ctx.beginPath(); ctx.arc(x + w / 2 - 7, y + h / 2 - 4, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w / 2 + 7, y + h / 2 - 4, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(x + w / 2 - 6, y + h / 2 - 5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w / 2 + 8, y + h / 2 - 5, 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
}

function drawBoss(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frame: number, dir: number, tick: number) {
  ctx.save();
  // Aura / glow
  const aura = Math.sin(tick / 10) * 0.3 + 0.7;
  ctx.shadowColor = '#ff0000';
  ctx.shadowBlur = 30 * aura;

  // Body
  const bodyGrad = ctx.createRadialGradient(x + w / 2, y + h / 2, 0, x + w / 2, y + h / 2, w / 2);
  bodyGrad.addColorStop(0, '#8e44ad');
  bodyGrad.addColorStop(0.5, '#6c1e8e');
  bodyGrad.addColorStop(1, '#2c0a3e');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2 + 8, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crown/horns
  ctx.fillStyle = '#f1c40f';
  ctx.shadowColor = '#f1c40f';
  ctx.shadowBlur = 15;
  ctx.beginPath();
  ctx.moveTo(x + w / 2 - 20, y + 8);
  ctx.lineTo(x + w / 2 - 14, y - 16);
  ctx.lineTo(x + w / 2 - 6, y + 4);
  ctx.lineTo(x + w / 2, y - 20);
  ctx.lineTo(x + w / 2 + 6, y + 4);
  ctx.lineTo(x + w / 2 + 14, y - 16);
  ctx.lineTo(x + w / 2 + 20, y + 8);
  ctx.closePath();
  ctx.fill();

  // Eyes - 3 of them!
  ctx.shadowColor = '#ff0000';
  ctx.shadowBlur = 20;
  [[x + w / 2 - 16, y + h / 3], [x + w / 2, y + h / 3 - 5], [x + w / 2 + 16, y + h / 3]].forEach(([ex, ey]) => {
    ctx.fillStyle = '#ff0000';
    ctx.beginPath(); ctx.arc(ex, ey, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.arc(ex + (dir < 0 ? -1 : 1), ey, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff8888';
    ctx.beginPath(); ctx.arc(ex - 1.5, ey - 1.5, 1.5, 0, Math.PI * 2); ctx.fill();
  });

  // Arms with claws
  ctx.shadowColor = '#8e44ad';
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#6c1e8e';
  const armSwing = Math.sin(frame * 0.15) * 8;
  // Left arm
  ctx.beginPath();
  ctx.ellipse(x + 6, y + h * 0.5 + armSwing, 10, 18, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Right arm
  ctx.beginPath();
  ctx.ellipse(x + w - 6, y + h * 0.5 - armSwing, 10, 18, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Claws
  ctx.strokeStyle = '#ff4444';
  ctx.lineWidth = 2.5;
  [-12, -6, 0, 6].forEach(offset => {
    ctx.beginPath();
    ctx.moveTo(x + 5, y + h * 0.6 + armSwing + 10 + offset);
    ctx.lineTo(x - 5, y + h * 0.6 + armSwing + 20 + offset);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + w - 5, y + h * 0.6 - armSwing + 10 + offset);
    ctx.lineTo(x + w + 5, y + h * 0.6 - armSwing + 20 + offset);
    ctx.stroke();
  });

  // Mouth with teeth
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2 + 14, 14, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#fff';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + w / 2 + i * 6, y + h / 2 + 14);
    ctx.lineTo(x + w / 2 + i * 6 + 3, y + h / 2 + 22);
    ctx.lineTo(x + w / 2 + i * 6 - 3, y + h / 2 + 22);
    ctx.closePath();
    ctx.fill();
  }

  ctx.shadowBlur = 0;
  ctx.restore();
}

// ── DRAW STARS ────────────────────────────────────────────────────────────────
export function drawStars(ctx: CanvasRenderingContext2D, stars: Star[], cameraX: number, tick: number) {
  stars.forEach(s => {
    if (s.collected) return;
    const sx = s.x - cameraX;
    if (sx < -30 || sx > CANVAS_WIDTH + 30) return;
    const floatY = s.y + Math.sin(tick * s.floatSpeed + s.floatOffset) * 5;

    ctx.save();
    ctx.translate(sx, floatY);
    ctx.rotate(tick * 0.04);

    // Glow
    const glowAmt = 0.6 + 0.4 * Math.sin(tick * 0.1);
    ctx.shadowColor = '#f1c40f';
    ctx.shadowBlur = 20 * glowAmt;

    // Star shape
    ctx.fillStyle = `hsl(48,100%,${55 + 15 * glowAmt}%)`;
    drawStarShape(ctx, 0, 0, 14, 6, 5);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
  });
}

function drawStarShape(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, points: number) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const r = i % 2 === 0 ? outerR : innerR;
    if (i === 0) ctx.moveTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
    else ctx.lineTo(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r);
  }
  ctx.closePath();
}

// ── DRAW EXPLOSIONS ───────────────────────────────────────────────────────────
export function drawExplosions(ctx: CanvasRenderingContext2D, explosions: Explosion[], cameraX: number) {
  explosions.forEach(ex => {
    const sx = ex.x - cameraX;
    // Ring
    ctx.save();
    ctx.globalAlpha = ex.alpha;
    ctx.strokeStyle = `hsl(${30 + ex.radius * 2}, 100%, 60%)`;
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff8800';
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(sx, ex.y, ex.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Particles
    ex.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(p.x - cameraX, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  });
}

// ── DRAW HUD ──────────────────────────────────────────────────────────────────
export function drawHUD(ctx: CanvasRenderingContext2D, score: number, lives: number, coins: number, level: number, stars: Star[], ammo: number) {
  const totalStars = stars.length;
  const collectedStars = stars.filter(s => s.collected).length;

  ctx.save();
  // HUD background
  const hudGrad = ctx.createLinearGradient(0, 0, 0, 55);
  hudGrad.addColorStop(0, 'rgba(0,0,0,0.85)');
  hudGrad.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = hudGrad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 55);
  ctx.strokeStyle = 'rgba(255,200,0,0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 54, CANVAS_WIDTH, 0);

  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.textBaseline = 'middle';

  // Level
  ctx.fillStyle = '#ff6666';
  ctx.fillText(`LEVEL ${level}`, 14, 18);
  ctx.fillStyle = '#ffcc00';
  ctx.font = '13px "Courier New", monospace';
  ctx.fillText('LAVA BLASTER', 14, 38);

  // Score
  ctx.fillStyle = '#f1c40f';
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillText(`⭐ ${score.toString().padStart(7, '0')}`, 200, 18);

  // Stars
  ctx.fillStyle = '#f1c40f';
  ctx.font = '14px "Courier New", monospace';
  ctx.fillText(`★ ${collectedStars}/${totalStars}`, 200, 38);

  // Lives
  ctx.fillStyle = '#e74c3c';
  ctx.font = 'bold 16px "Courier New", monospace';
  ctx.fillText(`❤️  x${lives}`, 420, 18);

  // Coins
  ctx.fillStyle = '#f39c12';
  ctx.font = '14px "Courier New", monospace';
  ctx.fillText(`🪙 x${coins}`, 420, 38);

  // Ammo
  ctx.fillStyle = '#ffff00';
  ctx.font = 'bold 14px "Courier New", monospace';
  ctx.shadowColor = '#ffff00';
  ctx.shadowBlur = 8;
  ctx.fillText(`🔫 AMMO: ${ammo === Infinity ? '∞' : ammo}`, 600, 18);
  ctx.shadowBlur = 0;

  // Controls hint
  ctx.fillStyle = 'rgba(200,200,200,0.7)';
  ctx.font = '11px "Courier New", monospace';
  ctx.fillText('← → Move  ↑/Z Jump  SPACE Shoot', 600, 38);

  ctx.restore();
}
