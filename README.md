# Mario-Style Combat Game

A fast-paced, action-packed platformer game inspired by classic Mario games, built with React, TypeScript, and Vite. Battle monsters, collect power-ups, and navigate challenging levels in this modern web-based gaming experience.

## Features

- **Dynamic Platforming**: Jump, run, and navigate through multiple levels with various platform types
- **Combat System**: Fire projectiles at enemies and defeat monsters to progress
- **Monster Variety**: Fight different enemy types including Goombas, Koopas, Spinys, Piranhas, and Boss encounters
- **Power-ups & Collectibles**: Gather stars and coins to increase your score
- **Smooth Animations**: Fluid character and enemy animations with parallax scrolling backgrounds
- **Multiple Levels**: Progress through increasingly challenging levels with unique layouts
- **Responsive Controls**: Keyboard-based controls for precision platforming gameplay
- **HUD System**: Real-time display of lives, score, ammo, and level information
- **Visual Effects**: Explosions, particle effects, and dynamic color schemes

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn package manager

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd mario-style-combat-game
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm run dev
```

The game will be available at `http://localhost:5173`

## How to Play

### Controls

- **Arrow Keys** or **A/D**: Move left and right
- **Space/W**: Jump
- **Ctrl/X**: Fire projectile weapon
- **R**: Restart level

### Gameplay Mechanics

- **Jumping**: Press spacebar or W to jump. Hold for higher jumps
- **Combat**: Use Ctrl or X to fire projectiles at enemies
- **Collecting**: Walk over stars and coins to collect them
- **Lives System**: You start with 3 lives. Lose all lives to game over
- **Score**: Defeat enemies, collect items, and complete levels to increase your score

### Monster Types

- **Goomba** (Purple): Basic enemy that walks back and forth
- **Koopa** (Red): Armored enemy that also fires projectiles
- **Spiny** (Red)**: Spiked enemy with increased toughness
- **Piranha** (Green): Plant-like enemy that lurks in pipes
- **Boss**: Powerful final enemy with multiple attack patterns

### Level Objectives

- Defeat all monsters in the level
- Collect stars for bonus points
- Reach the end of each level to progress
- Maintain at least one life to survive

## Building for Production

Build the optimized production bundle:

```bash
npm run build
```

The output will be in the `dist/` directory.

### Preview Build

To preview the production build locally:

```bash
npm run preview
```

## Project Structure

```
src/
├── App.tsx                 # Main game component
├── main.tsx               # React entry point
├── index.css              # Global styles
├── game/
│   ├── engine.ts         # Game logic and physics
│   ├── renderer.ts       # Canvas rendering
│   ├── types.ts          # TypeScript interfaces
│   ├── constants.ts      # Game constants and colors
│   ├── levels.ts         # Level definitions
│   └── [assets]          # Game resources
└── utils/
    └── cn.ts             # Utility functions
```

## Technology Stack

- **Frontend Framework**: React 19.2
- **Language**: TypeScript 5.9
- **Build Tool**: Vite 7.2
- **Styling**: Tailwind CSS 4.1
- **Canvas**: HTML5 Canvas API for game rendering
- **UI Utilities**: clsx & tailwind-merge for class management

## Game Architecture

### Engine (`engine.ts`)
Handles core game logic including:
- Player movement and physics
- Monster AI and behavior
- Collision detection
- Bullet mechanics
- Explosion effects

### Renderer (`renderer.ts`)
Manages all visual rendering:
- Background and parallax effects
- Platform rendering
- Character and monster animation
- Projectiles and explosions
- HUD and UI elements

### Types (`types.ts`)
Defines all game data structures:
- Player, Monster, Bullet entities
- Platform and level definitions
- Game state interfaces

### Constants (`constants.ts`)
Centralizes configuration:
- Canvas dimensions and physics constants
- Color palette for all game elements
- Performance settings

### Levels (`levels.ts`)
Defines level layouts including:
- Platform positioning and types
- Monster placements
- Collectible locations
- Background elements

## Performance Considerations

- **Canvas Rendering**: Optimized 2D canvas-based rendering for smooth 60 FPS gameplay
- **Entity Management**: Efficient pooling and recycling of game objects
- **Collision Detection**: AABB (Axis-Aligned Bounding Box) collision system
- **Animation**: Frame-based animation system with minimal overhead

## Browser Compatibility

- Chrome/Edge (recommended for best performance)
- Firefox
- Safari
- Any modern browser supporting:
  - HTML5 Canvas
  - ES2020+ JavaScript
  - CSS Grid/Flexbox

## Contributing

Feel free to fork this repository and submit pull requests for improvements, bug fixes, or new features.

## License

This project is open source and available under the MIT License.

## Troubleshooting

### Game not loading?
- Clear your browser cache
- Check that Node.js is installed: `node --version`
- Reinstall dependencies: `rm -rf node_modules && npm install`

### Performance issues?
- Close other browser tabs
- Update your graphics drivers
- Try a different browser

### Controls not working?
- Ensure the game canvas is focused (click on the game area)
- Check your keyboard layout settings

## Roadmap

- [ ] Additional levels with increasing difficulty
- [ ] Power-up system (invincibility, speed boost)
- [ ] Sound effects and background music
- [ ] Mobile touch controls
- [ ] Leaderboard system
- [ ] Difficulty settings
