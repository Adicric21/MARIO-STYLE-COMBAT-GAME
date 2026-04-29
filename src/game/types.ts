export interface Vector2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Platform extends Rect {
  type: 'ground' | 'brick' | 'question' | 'pipe' | 'lava' | 'solid' | 'moving';
  hasCoin?: boolean;
  hit?: boolean;
  moving?: boolean;
  moveDir?: number;
  moveRange?: number;
  startX?: number;
  vx?: number;
  vy?: number;
}

export interface Star {
  x: number;
  y: number;
  collected: boolean;
  floatOffset: number;
  floatSpeed: number;
}

export interface Coin {
  x: number;
  y: number;
  collected: boolean;
  animFrame: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  trail: Array<{x: number, y: number}>;
}

export interface Explosion {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  particles: ExplosionParticle[];
}

export interface ExplosionParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export interface Monster {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  type: 'goomba' | 'koopa' | 'spiny' | 'piranha' | 'boss';
  animFrame: number;
  animTimer: number;
  dir: number;
  onGround: boolean;
  flashTimer: number;
  moveTimer: number;
  shootTimer?: number;
  monsterBullets?: MonsterBullet[];
}

export interface MonsterBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

export interface Player {
  x: number;
  y: number;
  width: number;
  height: number;
  vx: number;
  vy: number;
  onGround: boolean;
  facingRight: boolean;
  animFrame: number;
  animTimer: number;
  isRunning: boolean;
  isJumping: boolean;
  invincible: number;
  lives: number;
  dead: boolean;
  deathTimer: number;
}

export interface BackgroundElement {
  x: number;
  y: number;
  type: 'cloud' | 'star' | 'mountain' | 'building' | 'chimney';
  size: number;
  speed: number;
  color?: string;
}

export interface GameState {
  level: number;
  score: number;
  coins: number;
  lives: number;
  gameOver: boolean;
  levelComplete: boolean;
  paused: boolean;
  showMenu: boolean;
}
