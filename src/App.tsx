import { useEffect, useRef, useCallback, useState } from 'react';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './game/constants';
import { Player, Monster, Star, Bullet, Explosion } from './game/types';
import { LEVELS } from './game/levels';
import {
  updatePlayer, updateMonsters, updateBullets, updateExplosions,
  updateMovingPlatforms, checkPlayerMonsterCollision, checkStarCollection, fireBullet
} from './game/engine';
import {
  drawBackground, drawBgElements, drawPlatforms, drawPlayer,
  drawBullets, drawMonsters, drawStars, drawExplosions, drawHUD
} from './game/renderer';

const AMMO_INFINITE = Infinity;

function createPlayer(): Player {
  return {
    x: 80, y: 300, width: 32, height: 52,
    vx: 0, vy: 0,
    onGround: false, facingRight: true,
    animFrame: 0, animTimer: 0,
    isRunning: false, isJumping: false,
    invincible: 0, lives: 3, dead: false, deathTimer: 0,
  };
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gameRef = useRef({
    player: createPlayer(),
    cameraX: 0,
    bullets: [] as Bullet[],
    explosions: [] as Explosion[],
    monsters: [] as Monster[],
    stars: [] as Star[],
    platforms: LEVELS[0].platforms,
    bgElements: LEVELS[0].bgElements,
    bgColors: LEVELS[0].bgColors,
    levelLength: LEVELS[0].levelLength,
    levelName: LEVELS[0].name,
    score: 0,
    coins: 0,
    level: 1,
    ammo: AMMO_INFINITE,
    tick: 0,
    keys: new Set<string>(),
    shooting: false,
    shootCooldown: 0,
    gameOver: false,
    levelComplete: false,
    paused: false,
    showMenu: true,
    allMonstersDefeated: false,
    levelCompleteTimer: 0,
    gameOverTimer: 0,
    canJump: false,
    lastJumpKey: false,
    particlesTimer: 0,
  });
  const animRef = useRef<number>(0);
  const [uiState, setUiState] = useState<{
    showMenu: boolean;
    gameOver: boolean;
    levelComplete: boolean;
    gameWon: boolean;
    level: number;
    score: number;
    lives: number;
    paused: boolean;
  }>({
    showMenu: true,
    gameOver: false,
    levelComplete: false,
    gameWon: false,
    level: 1,
    score: 0,
    lives: 3,
    paused: false,
  });

  // Load level
  const loadLevel = useCallback((levelIndex: number) => {
    const g = gameRef.current;
    const ldata = LEVELS[levelIndex];
    // Deep copy
    g.monsters = ldata.monsters.map(m => ({
      ...m,
      monsterBullets: [],
    }));
    g.stars = ldata.stars.map(s => ({ ...s }));
    g.platforms = ldata.platforms.map(p => ({ ...p }));
    g.bgElements = ldata.bgElements;
    g.bgColors = ldata.bgColors;
    g.levelLength = ldata.levelLength;
    g.levelName = ldata.name;
    g.bullets = [];
    g.explosions = [];
    g.cameraX = 0;
    g.allMonstersDefeated = false;
    g.levelComplete = false;
    g.levelCompleteTimer = 0;
  }, []);

  // Start game
  const startGame = useCallback(() => {
    const g = gameRef.current;
    g.player = createPlayer();
    g.score = 0;
    g.coins = 0;
    g.level = 1;
    g.ammo = AMMO_INFINITE;
    g.gameOver = false;
    g.paused = false;
    g.showMenu = false;
    g.levelComplete = false;
    loadLevel(0);
    setUiState(s => ({ ...s, showMenu: false, gameOver: false, levelComplete: false, gameWon: false, level: 1, score: 0, lives: 3 }));
  }, [loadLevel]);

  const nextLevel = useCallback(() => {
    const g = gameRef.current;
    if (g.level >= LEVELS.length) {
      // Game won!
      g.gameOver = false;
      g.showMenu = false;
      setUiState(s => ({ ...s, gameWon: true, levelComplete: false }));
      return;
    }
    g.level++;
    const livesToKeep = g.player.lives;
    g.player = createPlayer();
    g.player.lives = livesToKeep;
    loadLevel(g.level - 1);
    setUiState(s => ({ ...s, levelComplete: false, level: g.level }));
  }, [loadLevel]);

  const respawnPlayer = useCallback(() => {
    const g = gameRef.current;
    const currentLives = g.player.lives;
    if (currentLives <= 0) {
      g.gameOver = true;
      g.showMenu = false;
      setUiState(s => ({ ...s, gameOver: true, showMenu: false }));
      return;
    }
    const newPlayer = createPlayer();
    newPlayer.lives = currentLives;
    newPlayer.invincible = 180;
    g.player = newPlayer;
    g.cameraX = 0;
    g.bullets = [];
    setUiState(s => ({ ...s, lives: currentLives }));
  }, []);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent, down: boolean) => {
      const g = gameRef.current;
      if (down) g.keys.add(e.code);
      else g.keys.delete(e.code);

      if (down && e.code === 'Space') {
        g.shooting = true;
        e.preventDefault();
      }
      if (down && (e.code === 'ArrowUp' || e.code === 'KeyW' || e.code === 'KeyZ')) {
        e.preventDefault();
      }
      if (down && e.code === 'Escape') {
        if (!g.showMenu && !g.gameOver) {
          g.paused = !g.paused;
          setUiState(s => ({ ...s, paused: g.paused }));
        }
      }
      if (down && e.code === 'Enter') {
        if (g.showMenu) startGame();
        if (g.gameOver) startGame();
        if (g.levelComplete) nextLevel();
      }
    };
    const kd = (e: KeyboardEvent) => handleKey(e, true);
    const ku = (e: KeyboardEvent) => handleKey(e, false);
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    return () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }, [startGame, nextLevel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const gameLoop = () => {
      const g = gameRef.current;
      g.tick++;

      if (g.showMenu || g.gameOver || g.paused) {
        // Draw static frame
        drawBackground(ctx, g.bgColors, g.cameraX, g.levelLength);
        drawBgElements(ctx, g.bgElements, g.cameraX);
        drawPlatforms(ctx, g.platforms, g.cameraX, g.tick);
        drawHUD(ctx, g.score, g.player.lives, g.coins, g.level, g.stars, g.ammo);
        animRef.current = requestAnimationFrame(gameLoop);
        return;
      }

      if (g.levelComplete) {
        g.levelCompleteTimer++;
        if (g.levelCompleteTimer > 180) {
          nextLevel();
        }
        drawBackground(ctx, g.bgColors, g.cameraX, g.levelLength);
        drawBgElements(ctx, g.bgElements, g.cameraX);
        drawPlatforms(ctx, g.platforms, g.cameraX, g.tick);
        drawStars(ctx, g.stars, g.cameraX, g.tick);
        drawPlayer(ctx, g.player, g.cameraX, g.tick);
        drawHUD(ctx, g.score, g.player.lives, g.coins, g.level, g.stars, g.ammo);

        // Level complete overlay
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        const prog = Math.min(g.levelCompleteTimer / 60, 1);
        const scale = 0.5 + prog * 0.5;
        ctx.translate(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
        ctx.scale(scale, scale);
        ctx.shadowColor = '#f1c40f';
        ctx.shadowBlur = 40;
        ctx.fillStyle = '#f1c40f';
        ctx.font = 'bold 64px Arial';
        ctx.textAlign = 'center';
        ctx.fillText('LEVEL CLEAR!', 0, -30);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = '28px Arial';
        ctx.fillText(`Score: ${g.score}`, 0, 20);
        ctx.fillStyle = '#aaffaa';
        ctx.font = '22px Arial';
        ctx.fillText(g.levelCompleteTimer > 120 ? 'Next Level...' : 'All Monsters Defeated!', 0, 60);
        ctx.restore();

        animRef.current = requestAnimationFrame(gameLoop);
        return;
      }

      // ── UPDATE ────────────────────────────────────────────────────────────
      // Moving platforms
      updateMovingPlatforms(g.platforms);

      // Player
      g.cameraX = updatePlayer(g.player, g.keys, g.platforms, g.cameraX, g.levelLength, () => {
        respawnPlayer();
      });

      // Shooting
      g.shootCooldown = Math.max(0, g.shootCooldown - 1);
      if ((g.keys.has('Space') || g.shooting) && g.shootCooldown <= 0) {
        g.ammo = fireBullet(g.player, g.bullets, g.ammo);
        g.shootCooldown = 14;
        g.shooting = false;
      }

      // Bullets
      const newExplosions = updateBullets(g.bullets, g.monsters, g.platforms, (m) => {
        const pts = m.type === 'boss' ? 1000 : m.type === 'spiny' ? 400 : m.type === 'koopa' ? 300 : 200;
        g.score += pts;
        g.coins += m.type === 'boss' ? 5 : 1;
      });
      g.explosions.push(...newExplosions);

      // Monsters
      updateMonsters(g.monsters, g.platforms, g.player, g.cameraX);

      // Player-monster collision
      checkPlayerMonsterCollision(g.player, g.monsters, g.explosions, (m) => {
        const pts = m.type === 'boss' ? 1000 : 300;
        g.score += pts;
      });

      // Stars
      const starsGot = checkStarCollection(g.player, g.stars);
      if (starsGot > 0) g.score += starsGot * 500;

      // Explosions
      updateExplosions(g.explosions);

      // Check level complete
      const aliveMonsters = g.monsters.filter(m => m.alive).length;
      if (aliveMonsters === 0 && g.monsters.length > 0 && !g.levelComplete) {
        g.levelComplete = true;
        g.levelCompleteTimer = 0;
      }

      // Update UI state periodically
      if (g.tick % 30 === 0) {
        setUiState(s => ({ ...s, score: g.score, lives: g.player.lives }));
      }

      // ── DRAW ──────────────────────────────────────────────────────────────
      drawBackground(ctx, g.bgColors, g.cameraX, g.levelLength);
      drawBgElements(ctx, g.bgElements, g.cameraX);
      drawPlatforms(ctx, g.platforms, g.cameraX, g.tick);
      drawStars(ctx, g.stars, g.cameraX, g.tick);
      drawMonsters(ctx, g.monsters, g.cameraX, g.tick);
      drawBullets(ctx, g.bullets, g.cameraX);
      drawExplosions(ctx, g.explosions, g.cameraX);
      drawPlayer(ctx, g.player, g.cameraX, g.tick);
      drawHUD(ctx, g.score, g.player.lives, g.coins, g.level, g.stars, g.ammo);

      // CRT scanline effect
      ctx.save();
      ctx.globalAlpha = 0.04;
      for (let y = 0; y < CANVAS_HEIGHT; y += 4) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, y, CANVAS_WIDTH, 2);
      }
      ctx.restore();

      // Damage flash
      if (g.player.invincible > 90) {
        ctx.save();
        ctx.fillStyle = `rgba(255,0,0,${(g.player.invincible - 90) / 30 * 0.3})`;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.restore();
      }

      // Lava glow at bottom of screen
      const lavaGlow = ctx.createLinearGradient(0, CANVAS_HEIGHT - 40, 0, CANVAS_HEIGHT);
      lavaGlow.addColorStop(0, 'transparent');
      lavaGlow.addColorStop(1, 'rgba(255,80,0,0.15)');
      ctx.fillStyle = lavaGlow;
      ctx.fillRect(0, CANVAS_HEIGHT - 40, CANVAS_WIDTH, 40);

      // Monsters remaining counter
      if (aliveMonsters > 0) {
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(CANVAS_WIDTH - 200, CANVAS_HEIGHT - 40, 200, 35);
        ctx.fillStyle = '#ff6666';
        ctx.font = 'bold 14px "Courier New"';
        ctx.textAlign = 'right';
        ctx.fillText(`☠ Enemies: ${aliveMonsters}`, CANVAS_WIDTH - 10, CANVAS_HEIGHT - 16);
        ctx.restore();
      }

      animRef.current = requestAnimationFrame(gameLoop);
    };

    animRef.current = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animRef.current);
  }, [nextLevel, respawnPlayer]);

  const handleTouchShoot = () => { gameRef.current.shooting = true; };
  const handleTouchLeft = (down: boolean) => {
    const g = gameRef.current;
    if (down) g.keys.add('ArrowLeft'); else g.keys.delete('ArrowLeft');
  };
  const handleTouchRight = (down: boolean) => {
    const g = gameRef.current;
    if (down) g.keys.add('ArrowRight'); else g.keys.delete('ArrowRight');
  };
  const handleTouchJump = (down: boolean) => {
    const g = gameRef.current;
    if (down) { g.keys.add('ArrowUp'); } else g.keys.delete('ArrowUp');
  };

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col items-center justify-center select-none">
      {/* Title bar */}
      <div className="mb-2 text-center">
        <h1 className="text-3xl font-black text-yellow-400 tracking-widest drop-shadow-lg"
          style={{ textShadow: '0 0 20px #f1c40f, 0 2px 4px #000' }}>
          🔥 SUPER MARIO BLASTER 🔥
        </h1>
        <p className="text-red-400 text-sm font-mono mt-1">Arm Mario. Kill the Monsters. Clear the Level.</p>
      </div>

      {/* Canvas */}
      <div className="relative" style={{ border: '3px solid #f1c40f', boxShadow: '0 0 40px #f1c40f55, 0 0 80px #ff000033' }}>
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          className="block"
          style={{ imageRendering: 'pixelated' }}
        />

        {/* MENU OVERLAY */}
        {uiState.showMenu && (
          <div className="absolute inset-0 flex flex-col items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.85)' }}>
            <div className="text-center">
              <div className="text-7xl mb-4 animate-bounce">🔥</div>
              <h2 className="text-5xl font-black text-yellow-400 mb-2"
                style={{ textShadow: '0 0 30px #f1c40f' }}>
                SUPER MARIO
              </h2>
              <h3 className="text-3xl font-black text-red-500 mb-6"
                style={{ textShadow: '0 0 20px #e74c3c' }}>
                ⚡ BLASTER ⚡
              </h3>
              <div className="bg-black bg-opacity-60 rounded-xl p-6 mb-6 text-left max-w-md mx-auto border border-yellow-400 border-opacity-40">
                <p className="text-yellow-300 font-bold text-center mb-3">🎮 CONTROLS</p>
                <div className="text-gray-300 text-sm font-mono space-y-1">
                  <p>← → Arrow Keys → Move</p>
                  <p>↑ Arrow / W / Z → Jump</p>
                  <p>SPACE → 🔫 Shoot Weapon</p>
                  <p>ESC → Pause</p>
                  <p>ENTER → Confirm</p>
                </div>
                <div className="mt-4 pt-3 border-t border-gray-700">
                  <p className="text-red-400 font-bold text-sm">⚠ Kill ALL monsters to clear a level!</p>
                  <p className="text-green-400 text-sm">★ Collect stars for bonus points</p>
                  <p className="text-purple-400 text-sm">☠ Beware of BOSS enemies!</p>
                </div>
              </div>
              <button
                onClick={startGame}
                className="px-10 py-4 text-2xl font-black text-black rounded-full cursor-pointer"
                style={{
                  background: 'linear-gradient(135deg, #f1c40f, #e67e22)',
                  boxShadow: '0 0 30px #f1c40f, 0 4px 0 #8b6914',
                  textShadow: 'none',
                  border: 'none',
                  animation: 'pulse 1.5s infinite'
                }}
              >
                🎮 PLAY NOW!
              </button>
              <p className="text-gray-500 text-sm mt-4 font-mono">or press ENTER to start</p>
            </div>
          </div>
        )}

        {/* GAME OVER OVERLAY */}
        {uiState.gameOver && (
          <div className="absolute inset-0 flex flex-col items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.9)' }}>
            <div className="text-center">
              <div className="text-6xl mb-4">💀</div>
              <h2 className="text-6xl font-black text-red-500 mb-2"
                style={{ textShadow: '0 0 40px #e74c3c' }}>
                GAME OVER
              </h2>
              <p className="text-yellow-400 text-2xl font-mono mb-2">Score: {uiState.score.toLocaleString()}</p>
              <p className="text-gray-400 mb-8 font-mono">You were no match for the monsters...</p>
              <button
                onClick={startGame}
                className="px-8 py-3 text-xl font-black text-black rounded-full cursor-pointer mr-4"
                style={{ background: 'linear-gradient(135deg, #e74c3c, #c0392b)', border: 'none' }}
              >
                🔄 Try Again
              </button>
              <p className="text-gray-500 text-sm mt-4 font-mono">or press ENTER</p>
            </div>
          </div>
        )}

        {/* WIN OVERLAY */}
        {uiState.gameWon && (
          <div className="absolute inset-0 flex flex-col items-center justify-center"
            style={{ background: 'radial-gradient(ellipse at center, rgba(20,20,60,0.95) 0%, rgba(0,0,0,0.98) 100%)' }}>
            <div className="text-center">
              <div className="text-7xl mb-4" style={{ animation: 'bounce 0.8s infinite' }}>🏆</div>
              <h2 className="text-5xl font-black mb-2"
                style={{ background: 'linear-gradient(135deg, #f1c40f, #e67e22, #e74c3c)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', textShadow: 'none' }}>
                YOU WIN!
              </h2>
              <p className="text-2xl text-yellow-300 font-bold mb-1">🎉 All Levels Conquered! 🎉</p>
              <p className="text-yellow-400 text-xl font-mono mb-2">Final Score: {uiState.score.toLocaleString()}</p>
              <p className="text-green-400 text-lg font-mono mb-6">Mario saved the world from monsters!</p>
              <div className="flex gap-8 justify-center mb-6 text-4xl">
                <span>⭐</span><span>🔫</span><span>💥</span><span>🏆</span>
              </div>
              <button
                onClick={startGame}
                className="px-10 py-4 text-xl font-black text-black rounded-full cursor-pointer"
                style={{ background: 'linear-gradient(135deg, #f1c40f, #e67e22)', border: 'none', boxShadow: '0 0 30px #f1c40f' }}
              >
                🎮 Play Again
              </button>
            </div>
          </div>
        )}

        {/* PAUSE OVERLAY */}
        {uiState.paused && !uiState.gameOver && !uiState.showMenu && (
          <div className="absolute inset-0 flex flex-col items-center justify-center"
            style={{ background: 'rgba(0,0,0,0.7)' }}>
            <h2 className="text-5xl font-black text-white mb-4"
              style={{ textShadow: '0 0 20px #fff' }}>
              ⏸ PAUSED
            </h2>
            <button
              onClick={() => {
                gameRef.current.paused = false;
                setUiState(s => ({ ...s, paused: false }));
              }}
              className="px-8 py-3 text-xl font-bold text-black rounded-full cursor-pointer"
              style={{ background: 'linear-gradient(135deg, #2ecc71, #27ae60)', border: 'none' }}
            >
              ▶ Resume
            </button>
            <p className="text-gray-400 text-sm mt-3 font-mono">ESC to toggle pause</p>
          </div>
        )}
      </div>

      {/* Mobile controls */}
      <div className="mt-4 flex items-center gap-6">
        <div className="flex gap-2">
          <button
            onPointerDown={() => handleTouchLeft(true)}
            onPointerUp={() => handleTouchLeft(false)}
            onPointerLeave={() => handleTouchLeft(false)}
            className="w-14 h-14 rounded-xl text-2xl font-bold text-white flex items-center justify-center cursor-pointer active:scale-95"
            style={{ background: 'rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.3)', userSelect: 'none' }}
          >◀</button>
          <button
            onPointerDown={() => handleTouchRight(true)}
            onPointerUp={() => handleTouchRight(false)}
            onPointerLeave={() => handleTouchRight(false)}
            className="w-14 h-14 rounded-xl text-2xl font-bold text-white flex items-center justify-center cursor-pointer active:scale-95"
            style={{ background: 'rgba(255,255,255,0.15)', border: '2px solid rgba(255,255,255,0.3)', userSelect: 'none' }}
          >▶</button>
        </div>
        <button
          onPointerDown={() => handleTouchJump(true)}
          onPointerUp={() => handleTouchJump(false)}
          onPointerLeave={() => handleTouchJump(false)}
          className="w-14 h-14 rounded-full text-xl font-bold text-black flex items-center justify-center cursor-pointer active:scale-95"
          style={{ background: 'linear-gradient(135deg, #3498db, #2980b9)', border: '2px solid #5dade2', userSelect: 'none' }}
        >↑</button>
        <button
          onPointerDown={handleTouchShoot}
          className="w-16 h-16 rounded-full text-2xl font-bold text-black flex items-center justify-center cursor-pointer active:scale-95"
          style={{ background: 'linear-gradient(135deg, #f1c40f, #e67e22)', border: '2px solid #f39c12', boxShadow: '0 0 15px #f1c40f88', userSelect: 'none' }}
        >🔫</button>
      </div>

      {/* Info bar */}
      <div className="mt-3 flex gap-8 text-sm font-mono">
        <span className="text-yellow-400">⭐ Score: {uiState.score.toLocaleString()}</span>
        <span className="text-red-400">❤️ Lives: {uiState.lives}</span>
        <span className="text-blue-400">🎮 Level: {uiState.level}/{LEVELS.length}</span>
        <span className="text-green-400">SPACE = Shoot</span>
      </div>
    </div>
  );
}
