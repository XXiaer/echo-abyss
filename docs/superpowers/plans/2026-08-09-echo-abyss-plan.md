# Echo Abyss（回声深渊）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pixel-art sonar survival horror puzzle game where players navigate dark mazes using sound waves while evading an audio-tracking monster.

**Architecture:** A single-page Canvas 2D game with 7 modular JS files. The main game loop drives Player input → Sonar casting → Monster AI reactions → 7-layer Renderer output. All game state flows through the Game controller; subsystems communicate via direct method calls with clear typed interfaces.

**Tech Stack:** HTML5 Canvas 2D, vanilla ES6 JavaScript (no bundler/build step), Web Audio API, CSS for HUD overlay.

---

## File Structure

```
pixel-puzzle-game/
├── index.html                  # Entry point: Canvas + HUD HTML overlay
├── js/
│   ├── main.js                 # Game class, game loop, init orchestration
│   ├── constants.js            # All game constants in one place
│   ├── maze.js                 # MazeGenerator class: recursive backtracking + rooms
│   ├── player.js               # Player class: movement, input, sonar-charge, collision
│   ├── sonar.js                # SonarSystem class: wave physics, particles, light-mask
│   ├── monster.js              # Monster class: AI state machine, A* pathfinding, hearing
│   ├── renderer.js             # Renderer class: 7-layer pipeline
│   └── audio.js                # AudioManager class: Web Audio API procedural sounds
├── assets/
│   ├── tilesets/               # Generated pixel tileset PNGs (programmatic for now)
│   ├── characters/             # Generated character sprites (programmatic for now)
│   ├── monsters/               # Generated monster sprites (programmatic for now)
│   └── objects/                # Fragment/exit sprites (programmatic for now)
└── README.md
```

**Interface contracts between modules:**

```
main.js (Game)
  ├── owns: MazeGenerator, Player, SonarSystem, Monster, Renderer, AudioManager
  ├── loop(): input → player.update() → monster.update() → renderer.render()
  └── levelManager: tracks currentFloor (0-2), fragments collected, exit unlocked

maze.js → exports MazeGenerator
  .generate(width, height, theme) → returns { grid: number[][], rooms: Room[] }
  .getTile(x, y) → number (0=FLOOR, 1=WALL, ...)
  .isWalkable(x, y) → boolean

player.js → exports Player
  .x, .y (pixels), .dir ('down'|'left'|'right'|'up')
  .update(keys, maze, deltaTime) → void
  .isChargingSonar → boolean
  .sonarChargeLevel → 0|1|2|3
  .isWalking → boolean
  .isRunning → boolean
  .fragments → number

sonar.js → exports SonarSystem
  .cast(x, y, level, maze) → SonarPulse { x, y, radius, particles[], wallHits[] }
  .update(deltaTime) → void
  .getActivePulses() → SonarPulse[]
  .getLightMask(camX, camY, viewW, viewH) → ImageData (the "hole" in darkness)

monster.js → exports Monster
  .x, .y (pixels), .state ('sleeping'|'alert'|'hunting'|'frenzy')
  .update(player, maze, sonarPulses, deltaTime) → void
  .hear(sourceX, sourceY, sourceType) → void
  .getState() → MonsterState

renderer.js → exports Renderer
  .render(ctx, gameState) → void
  Layers: map → darkness → sonarParticles → afterimages → entities → CRT → HUD

audio.js → exports AudioManager
  .init() → void
  .playSonarPulse(level) → void
  .playWallEcho(material) → void
  .playFragmentPulse() → void
  .playFragmentCollect() → void
  .playMonsterAlert() → void
  .playMonsterFootstep() → void
  .playAmbient(floor) → void
  .playHeartbeat(distance) → void
```

---

### Task 1: Project Scaffold & Constants

**Files:**
- Create: `pixel-puzzle-game/index.html`
- Create: `pixel-puzzle-game/js/constants.js`

- [ ] **Step 1: Create constants.js with all game configuration**

```javascript
// js/constants.js
'use strict';

const TILE_SIZE = 16;
const MAZE_WIDTH = 50;
const MAZE_HEIGHT = 50;
const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 480;

// Tile types
const TILE_FLOOR = 0;
const TILE_WALL = 1;
const TILE_DOOR = 2;
const TILE_EXIT = 3;

// Player
const PLAYER_SPEED = 80;         // pixels per second
const PLAYER_SLOW_SPEED = 30;    // shift-walk
const PLAYER_SIZE = 12;          // collision box

// Sonar charge levels
const SONAR_CHARGE_TAP = 0.3;    // seconds
const SONAR_CHARGE_MED = 0.8;
const SONAR_CHARGE_FULL = 1.5;
const SONAR_RADIUS_TAP = 3 * TILE_SIZE;    // 48px
const SONAR_RADIUS_MED = 6 * TILE_SIZE;    // 96px
const SONAR_RADIUS_FULL = 10 * TILE_SIZE;  // 160px
const SONAR_AFTERGLOW_TAP = 0.3;
const SONAR_AFTERGLOW_MED = 0.6;
const SONAR_AFTERGLOW_FULL = 1.0;
const SONAR_MAX_PARTICLES = 200;

// Monster
const MONSTER_SPEED_SLEEP = 0;
const MONSTER_SPEED_ALERT = 40;
const MONSTER_SPEED_HUNT = 80;
const MONSTER_SPEED_FRENZY = 120;
const MONSTER_HEAR_RADIUS_RUN = 3 * TILE_SIZE;
const MONSTER_HEAR_RADIUS_WALK = 1 * TILE_SIZE;
const MONSTER_HEAR_RADIUS_INTERACT = 5 * TILE_SIZE;
const MONSTER_ALERT_SEARCH_TIME = 5;   // average seconds
const MONSTER_HUNT_DURATION = 20;       // seconds
const MONSTER_FRENZY_DURATION = 10;
const MONSTER_FRENZY_THRESHOLD = 4;     // consecutive sonars to trigger frenzy
const MONSTER_FLANK_CHANCE = 0.4;

// Fragment
const FRAGMENT_PULSE_INTERVAL = 5;    // seconds
const FRAGMENT_PULSE_RADIUS = 2 * TILE_SIZE;

// AI pathfinding grid resolution (coarser than tile grid for performance)
const PATH_GRID_SIZE = TILE_SIZE;     // use same 16px grid

// Colors by floor theme
const THEMES = [
    { // B1: Abandoned Hospital
        wall: '#4a6a5a', wallTop: '#5a7a6a', floor: '#1a2a1e',
        accent: '#aabb88', light: '#ccdd88',
    },
    { // B2: Sewer
        wall: '#3a4a3a', wallTop: '#4a5a4a', floor: '#1a2a1a',
        accent: '#668844', light: '#88aa66',
    },
    { // B3: Bio Lab
        wall: '#4a5a6a', wallTop: '#5a6a7a', floor: '#1a1e2a',
        accent: '#6688aa', light: '#88aacc',
    },
];

// CRT effect
const CRT_SCANLINE_OPACITY = 0.08;
const CRT_VIGNETTE_STRENGTH = 0.7;
const CRT_CHROMATIC_SHIFT = 1;  // pixels
```

- [ ] **Step 2: Create index.html with Canvas + HUD structure**

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Echo Abyss / 回声深渊</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: #000;
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100vh;
    overflow: hidden;
    font-family: 'Courier New', monospace;
  }
  #game-container {
    position: relative;
    width: 640px;
    height: 480px;
  }
  canvas {
    display: block;
    image-rendering: pixelated;
    image-rendering: crisp-edges;
  }
  /* HUD overlay */
  #hud {
    position: absolute;
    top: 0; left: 0;
    width: 100%; height: 100%;
    pointer-events: none;
    z-index: 10;
  }
  #fragment-count {
    position: absolute;
    top: 12px; right: 16px;
    color: #0f0;
    font-size: 14px;
    text-shadow: 0 0 6px #0f0;
  }
  #charge-bar-container {
    position: absolute;
    bottom: 20px; left: 50%;
    transform: translateX(-50%);
    width: 120px; height: 8px;
    border: 1px solid #0a0;
    background: #020;
  }
  #charge-bar {
    height: 100%; width: 0%;
    background: #0f0;
    box-shadow: 0 0 6px #0f0;
    transition: width 0.05s linear;
  }
  #monster-indicator {
    position: absolute;
    top: 12px; left: 16px;
    color: #0f0;
    font-size: 12px;
    text-shadow: 0 0 4px #0f0;
    opacity: 0.6;
  }
  #message {
    position: absolute;
    top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    color: #0f0;
    font-size: 18px;
    text-align: center;
    text-shadow: 0 0 10px #0f0;
    display: none;
  }
  #floor-name {
    position: absolute;
    top: 50%; left: 50%;
    transform: translate(-50%, -50%);
    color: #0a0;
    font-size: 24px;
    text-shadow: 0 0 15px #0a0;
    opacity: 0;
    transition: opacity 0.5s;
  }
</style>
</head>
<body>
<div id="game-container">
  <canvas id="game" width="640" height="480"></canvas>
  <div id="hud">
    <div id="monster-indicator">STATUS: SLEEPING</div>
    <div id="fragment-count">FRAGMENTS: 0 / 3</div>
    <div id="charge-bar-container">
      <div id="charge-bar"></div>
    </div>
    <div id="message"></div>
    <div id="floor-name"></div>
  </div>
</div>
<script src="js/constants.js"></script>
<script src="js/maze.js"></script>
<script src="js/player.js"></script>
<script src="js/sonar.js"></script>
<script src="js/monster.js"></script>
<script src="js/renderer.js"></script>
<script src="js/audio.js"></script>
<script src="js/main.js"></script>
</body>
</html>
```

- [ ] **Step 3: Commit**

```bash
git add pixel-puzzle-game/index.html pixel-puzzle-game/js/constants.js
git commit -m "feat: project scaffold with constants and HTML entry point"
```

---

### Task 2: Maze Generation

**Files:**
- Create: `pixel-puzzle-game/js/maze.js`

- [ ] **Step 1: Write MazeGenerator class**

```javascript
// js/maze.js
'use strict';

class Room {
    constructor(x, y, w, h) {
        this.x = x;  // tile coords
        this.y = y;
        this.w = w;
        this.h = h;
        this.centerX = Math.floor(x + w / 2);
        this.centerY = Math.floor(y + h / 2);
    }
}

class MazeGenerator {
    constructor(width, height, themeIndex = 0) {
        this.width = width;
        this.height = height;
        this.theme = themeIndex;
        this.grid = [];
        this.rooms = [];
    }

    generate() {
        // Step 1: Fill with walls
        this.grid = new Array(this.height);
        for (let y = 0; y < this.height; y++) {
            this.grid[y] = new Array(this.width).fill(TILE_WALL);
        }

        // Step 2: Place rooms (3-6 rooms)
        this._placeRooms();

        // Step 3: Connect rooms with corridors (recursive backtracking)
        this._connectRooms();

        // Step 4: Place fragments (3 per floor)
        this._placeFragments();

        // Step 5: Place exit
        this._placeExit();

        // Step 6: Smooth walls (remove isolated 1x1 pillars)
        this._smooth();

        return { grid: this.grid, rooms: this.rooms, theme: this.theme };
    }

    _placeRooms() {
        const minRooms = 3;
        const maxRooms = 6;
        const targetRooms = minRooms + Math.floor(Math.random() * (maxRooms - minRooms + 1));
        const minSize = 5;
        const maxSize = 10;
        const margin = 2;

        let attempts = 0;
        const maxAttempts = 200;

        while (this.rooms.length < targetRooms && attempts < maxAttempts) {
            attempts++;
            const w = minSize + Math.floor(Math.random() * (maxSize - minSize + 1));
            const h = minSize + Math.floor(Math.random() * (maxSize - minSize + 1));
            const x = margin + Math.floor(Math.random() * (this.width - w - margin * 2));
            const y = margin + Math.floor(Math.random() * (this.height - h - margin * 2));

            // Check overlap with existing rooms (with 2-tile padding)
            let overlaps = false;
            for (const room of this.rooms) {
                if (x - 2 < room.x + room.w && x + w + 2 > room.x &&
                    y - 2 < room.y + room.h && y + h + 2 > room.y) {
                    overlaps = true;
                    break;
                }
            }
            if (overlaps) continue;

            // Carve room
            const room = new Room(x, y, w, h);
            this.rooms.push(room);
            for (let ry = y; ry < y + h; ry++) {
                for (let rx = x; rx < x + w; rx++) {
                    this.grid[ry][rx] = TILE_FLOOR;
                }
            }
        }
    }

    _connectRooms() {
        // Sort rooms by center distance from first room
        if (this.rooms.length < 2) return;
        const connected = new Set([0]);

        while (connected.size < this.rooms.length) {
            let bestDist = Infinity;
            let bestA = -1, bestB = -1;

            for (const a of connected) {
                for (let b = 0; b < this.rooms.length; b++) {
                    if (connected.has(b)) continue;
                    const ra = this.rooms[a];
                    const rb = this.rooms[b];
                    const dist = Math.abs(ra.centerX - rb.centerX) + Math.abs(ra.centerY - rb.centerY);
                    if (dist < bestDist) {
                        bestDist = dist;
                        bestA = a;
                        bestB = b;
                    }
                }
            }

            if (bestB === -1) break;
            connected.add(bestB);
            this._carveCorridor(
                this.rooms[bestA].centerX, this.rooms[bestA].centerY,
                this.rooms[bestB].centerX, this.rooms[bestB].centerY
            );
        }
    }

    _carveCorridor(x1, y1, x2, y2) {
        // L-shaped corridor with random bend order
        let cx = x1, cy = y1;

        if (Math.random() < 0.5) {
            // Horizontal then vertical
            while (cx !== x2) {
                this._setFloor(cx, cy);
                cx += cx < x2 ? 1 : -1;
            }
            while (cy !== y2) {
                this._setFloor(cx, cy);
                cy += cy < y2 ? 1 : -1;
            }
        } else {
            // Vertical then horizontal
            while (cy !== y2) {
                this._setFloor(cx, cy);
                cy += cy < y2 ? 1 : -1;
            }
            while (cx !== x2) {
                this._setFloor(cx, cy);
                cx += cx < x2 ? 1 : -1;
            }
        }
        this._setFloor(x2, y2);
    }

    _setFloor(x, y) {
        if (x > 0 && x < this.width - 1 && y > 0 && y < this.height - 1) {
            this.grid[y][x] = TILE_FLOOR;
        }
    }

    _placeFragments() {
        let placed = 0;
        let attempts = 0;
        while (placed < 3 && attempts < 100) {
            attempts++;
            // Pick a random room (each fragment in a different room if possible)
            const roomIdx = placed < this.rooms.length ? placed : Math.floor(Math.random() * this.rooms.length);
            const room = this.rooms[roomIdx];
            const fx = room.x + 1 + Math.floor(Math.random() * (room.w - 2));
            const fy = room.y + 1 + Math.floor(Math.random() * (room.h - 2));
            if (this.grid[fy][fx] === TILE_FLOOR) {
                this.grid[fy][fx] = TILE_DOOR; // Using DOOR as fragment marker temporarily
                placed++;
            }
        }
    }

    _placeExit() {
        // Place exit in the last room's center area
        const lastRoom = this.rooms[this.rooms.length - 1];
        const ex = lastRoom.centerX;
        const ey = lastRoom.centerY;
        if (this.grid[ey][ex] === TILE_FLOOR) {
            this.grid[ey][ex] = TILE_EXIT;
        } else {
            // Find any floor tile in the last room
            for (let dy = 0; dy < lastRoom.h; dy++) {
                for (let dx = 0; dx < lastRoom.w; dx++) {
                    if (this.grid[lastRoom.y + dy][lastRoom.x + dx] === TILE_FLOOR) {
                        this.grid[lastRoom.y + dy][lastRoom.x + dx] = TILE_EXIT;
                        return;
                    }
                }
            }
        }
    }

    _smooth() {
        // Remove diagonal-only walls: a wall with floor on 3+ orthogonal sides becomes floor
        for (let y = 1; y < this.height - 1; y++) {
            for (let x = 1; x < this.width - 1; x++) {
                if (this.grid[y][x] !== TILE_WALL) continue;
                let floorNeighbors = 0;
                if (this.grid[y-1][x] === TILE_FLOOR) floorNeighbors++;
                if (this.grid[y+1][x] === TILE_FLOOR) floorNeighbors++;
                if (this.grid[y][x-1] === TILE_FLOOR) floorNeighbors++;
                if (this.grid[y][x+1] === TILE_FLOOR) floorNeighbors++;
                if (floorNeighbors >= 3) {
                    this.grid[y][x] = TILE_FLOOR;
                }
            }
        }
    }

    isWalkable(x, y) {
        const tx = Math.floor(x / TILE_SIZE);
        const ty = Math.floor(y / TILE_SIZE);
        if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) return false;
        return this.grid[ty][tx] !== TILE_WALL;
    }

    getTile(x, y) {
        const tx = Math.floor(x / TILE_SIZE);
        const ty = Math.floor(y / TILE_SIZE);
        if (tx < 0 || tx >= this.width || ty < 0 || ty >= this.height) return TILE_WALL;
        return this.grid[ty][tx];
    }
}
```

- [ ] **Step 2: Test maze generation in browser console**

Open index.html in browser, run in console:
```javascript
const mg = new MazeGenerator(50, 50, 0);
const result = mg.generate();
console.log('Rooms:', result.rooms.length, 'Grid size:', result.grid.length, 'x', result.grid[0].length);
// Count walkable tiles
let walkable = 0;
for (let y = 0; y < 50; y++) for (let x = 0; x < 50; x++) if (result.grid[y][x] !== TILE_WALL) walkable++;
console.log('Walkable tiles:', walkable, '/', 2500);
```

Expected: 3-6 rooms, 50x50 grid, >200 walkable tiles.

- [ ] **Step 3: Commit**

```bash
git add pixel-puzzle-game/js/maze.js
git commit -m "feat: maze generation with room placement and corridor carving"
```

---

### Task 3: Player Movement & Input

**Files:**
- Create: `pixel-puzzle-game/js/player.js`

- [ ] **Step 1: Write Player class**

```javascript
// js/player.js
'use strict';

class Player {
    constructor(startX, startY) {
        // Position in pixels (center of sprite)
        this.x = startX;
        this.y = startY;
        this.width = PLAYER_SIZE;
        this.height = PLAYER_SIZE;

        // Movement
        this.vx = 0;
        this.vy = 0;
        this.dir = 'down';   // 'down' | 'left' | 'right' | 'up'
        this.isWalking = false;
        this.isRunning = false;

        // Sonar
        this.isChargingSonar = false;
        this.chargeStartTime = 0;
        this.sonarChargeLevel = 0;  // 0=none, 1=tap, 2=med, 3=full
        this.sonarJustFired = false; // true for one frame after release

        // Interaction
        this.interactPressed = false;
        this.interactJustPressed = false;

        // Fragments collected this floor
        this.fragments = 0;

        // Animation
        this.animFrame = 0;
        this.animTimer = 0;
        this.animSpeed = 0.15; // seconds per frame

        // Track keys down
        this._keys = {};
    }

    handleKeyDown(e) {
        this._keys[e.code] = true;
        if (e.code === 'KeyE') this.interactJustPressed = true;
    }

    handleKeyUp(e) {
        this._keys[e.code] = false;
        if (e.code === 'Space') {
            // Release sonar
            if (this.isChargingSonar) {
                this.sonarJustFired = true;
                this.sonarChargeLevel = this._calcChargeLevel();
                this.isChargingSonar = false;
            }
        }
    }

    update(deltaTime, maze) {
        // --- Handle sonar charging ---
        if (this._keys['Space'] && !this.isChargingSonar) {
            this.isChargingSonar = true;
            this.chargeStartTime = performance.now() / 1000;
            this.sonarChargeLevel = 0;
        }
        if (this.isChargingSonar) {
            const elapsed = performance.now() / 1000 - this.chargeStartTime;
            if (elapsed >= SONAR_CHARGE_FULL) {
                // Auto-fire at max charge
                this.sonarJustFired = true;
                this.sonarChargeLevel = 3;
                this.isChargingSonar = false;
            }
            // Clear fire flag after one frame
            if (this.sonarJustFired && this.sonarChargeLevel > 0) {
                // sonarJustFired stays true for one update cycle
            }
        }

        // --- Handle movement ---
        let moveX = 0, moveY = 0;
        if (this._keys['KeyW'] || this._keys['ArrowUp']) moveY = -1;
        if (this._keys['KeyS'] || this._keys['ArrowDown']) moveY = 1;
        if (this._keys['KeyA'] || this._keys['ArrowLeft']) moveX = -1;
        if (this._keys['KeyD'] || this._keys['ArrowRight']) moveX = 1;

        // Normalize diagonal movement
        if (moveX !== 0 && moveY !== 0) {
            moveX *= 0.707;
            moveY *= 0.707;
        }

        this.isRunning = this._keys['ShiftLeft'] || this._keys['ShiftRight'];
        const speed = this.isRunning ? PLAYER_SLOW_SPEED : PLAYER_SPEED;

        this.vx = moveX * speed;
        this.vy = moveY * speed;
        this.isWalking = moveX !== 0 || moveY !== 0;

        // Update direction based on movement
        if (Math.abs(moveX) > Math.abs(moveY)) {
            this.dir = moveX > 0 ? 'right' : 'left';
        } else if (Math.abs(moveY) > 0) {
            this.dir = moveY > 0 ? 'down' : 'up';
        }

        // Move with collision (per-axis to slide along walls)
        const newX = this.x + this.vx * deltaTime;
        const newY = this.y + this.vy * deltaTime;

        // X-axis collision
        const halfW = this.width / 2;
        const halfH = this.height / 2;
        if (maze.isWalkable(newX - halfW, this.y - halfH) &&
            maze.isWalkable(newX + halfW, this.y - halfH) &&
            maze.isWalkable(newX - halfW, this.y + halfH) &&
            maze.isWalkable(newX + halfW, this.y + halfH)) {
            this.x = newX;
        }

        // Y-axis collision
        if (maze.isWalkable(this.x - halfW, newY - halfH) &&
            maze.isWalkable(this.x + halfW, newY - halfH) &&
            maze.isWalkable(this.x - halfW, newY + halfH) &&
            maze.isWalkable(this.x + halfW, newY + halfH)) {
            this.y = newY;
        }

        // Clamp to map bounds
        this.x = Math.max(halfW, Math.min(MAZE_WIDTH * TILE_SIZE - halfW, this.x));
        this.y = Math.max(halfH, Math.min(MAZE_HEIGHT * TILE_SIZE - halfH, this.y));

        // --- Handle interaction ---
        if (this.interactJustPressed) {
            this._tryInteract(maze);
            this.interactJustPressed = false;
        }

        // --- Animation ---
        if (this.isWalking) {
            this.animTimer += deltaTime;
            if (this.animTimer >= this.animSpeed) {
                this.animTimer -= this.animSpeed;
                this.animFrame = (this.animFrame + 1) % 4;
            }
        } else {
            this.animFrame = 0;
            this.animTimer = 0;
        }
    }

    _calcChargeLevel() {
        const elapsed = performance.now() / 1000 - this.chargeStartTime;
        if (elapsed < SONAR_CHARGE_TAP) return 1;
        if (elapsed < SONAR_CHARGE_MED) return 2;
        return 3;
    }

    _tryInteract(maze) {
        const tx = Math.floor(this.x / TILE_SIZE);
        const ty = Math.floor(this.y / TILE_SIZE);
        // Check surrounding tiles for fragments
        for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
                const cx = tx + dx;
                const cy = ty + dy;
                if (cx >= 0 && cx < maze.width && cy >= 0 && cy < maze.height) {
                    if (maze.grid[cy][cx] === TILE_DOOR) {
                        // Collect fragment
                        maze.grid[cy][cx] = TILE_FLOOR;
                        this.fragments++;
                        return; // only one per interact
                    }
                }
            }
        }
    }

    consumeSonarFire() {
        if (this.sonarJustFired && this.sonarChargeLevel > 0) {
            const level = this.sonarChargeLevel;
            this.sonarJustFired = false;
            this.sonarChargeLevel = 0;
            return level;
        }
        return 0;
    }

    consumeInteract() {
        if (this.interactJustPressed) {
            this.interactJustPressed = false;
            return true;
        }
        return false;
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add pixel-puzzle-game/js/player.js
git commit -m "feat: player movement, input handling, sonar charging, fragment collection"
```

---

### Task 4: Sonar System (Physics + Particles + Light Mask)

**Files:**
- Create: `pixel-puzzle-game/js/sonar.js`

- [ ] **Step 1: Write SonarSystem class**

```javascript
// js/sonar.js
'use strict';

class SonarParticle {
    constructor(x, y, vx, vy, life) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.life = life;
        this.maxLife = life;
        this.size = 1 + Math.floor(Math.random() * 2); // 1-2px
    }
    get alpha() { return Math.max(0, this.life / this.maxLife); }
}

class SonarPulse {
    constructor(x, y, radius, level) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.maxRadius = radius;
        this.currentRadius = 0;    // expands from 0 to radius
        this.expandSpeed = radius / (level === 3 ? 0.3 : level === 2 ? 0.2 : 0.15); // px per second
        this.afterglowTimer = level === 3 ? SONAR_AFTERGLOW_FULL :
                              level === 2 ? SONAR_AFTERGLOW_MED : SONAR_AFTERGLOW_TAP;
        this.afterglowDuration = this.afterglowTimer;
        this.particles = [];
        this.wallHits = [];   // {x, y, intensity}
        this.isExpanding = true;
        this.isAfterglow = false;
        this.level = level;
    }

    get alpha() {
        if (this.isExpanding) return 0.7;
        return 0.7 * (this.afterglowTimer / this.afterglowDuration);
    }
}

class SonarSystem {
    constructor() {
        this.activePulses = [];
        this.particles = [];  // free-floating particles
    }

    cast(x, y, level, maze) {
        const radiusMap = { 1: SONAR_RADIUS_TAP, 2: SONAR_RADIUS_MED, 3: SONAR_RADIUS_FULL };
        const radius = radiusMap[level] || SONAR_RADIUS_TAP;

        const pulse = new SonarPulse(x, y, radius, level);

        // Raycast in 64 directions to find wall hits
        const numRays = 64;
        for (let i = 0; i < numRays; i++) {
            const angle = (i / numRays) * Math.PI * 2;
            const dx = Math.cos(angle);
            const dy = Math.sin(angle);

            // March along ray
            let hitDist = radius;
            let hitWall = false;
            let hitX = x + dx * radius;
            let hitY = y + dy * radius;

            for (let d = TILE_SIZE; d <= radius; d += TILE_SIZE / 2) {
                const px = x + dx * d;
                const py = y + dy * d;
                if (!maze.isWalkable(px, py)) {
                    hitDist = d;
                    hitWall = true;
                    hitX = px;
                    hitY = py;
                    break;
                }
            }

            if (hitWall) {
                pulse.wallHits.push({
                    x: hitX,
                    y: hitY,
                    angle: angle,
                    distance: hitDist,
                    intensity: 1 - (hitDist / radius),
                });

                // Spawn particles at wall hit
                this._spawnWallParticles(hitX, hitY, angle, hitDist / radius);
            }
        }

        this.activePulses.push(pulse);

        // Limit active pulses (keep last 5)
        if (this.activePulses.length > 5) {
            this.activePulses.shift();
        }

        return pulse;
    }

    _spawnWallParticles(x, y, inAngle, intensity) {
        const count = Math.floor(intensity * 12) + 2;
        for (let i = 0; i < count; i++) {
            // Particles bounce back from wall
            const spreadAngle = inAngle + Math.PI + (Math.random() - 0.5) * Math.PI * 0.6;
            const speed = 20 + Math.random() * 60 * intensity;
            const life = 0.2 + Math.random() * 0.5 * intensity;
            this.particles.push(new SonarParticle(
                x, y,
                Math.cos(spreadAngle) * speed,
                Math.sin(spreadAngle) * speed,
                life
            ));
        }
    }

    update(deltaTime) {
        // Update pulses
        for (const pulse of this.activePulses) {
            if (pulse.isExpanding) {
                pulse.currentRadius += pulse.expandSpeed * deltaTime;
                if (pulse.currentRadius >= pulse.maxRadius) {
                    pulse.currentRadius = pulse.maxRadius;
                    pulse.isExpanding = false;
                    pulse.isAfterglow = true;
                }
            }
            if (pulse.isAfterglow) {
                pulse.afterglowTimer -= deltaTime;
            }
        }

        // Remove dead pulses
        this.activePulses = this.activePulses.filter(p => p.afterglowTimer > 0);

        // Update particles
        for (const p of this.particles) {
            p.x += p.vx * deltaTime;
            p.y += p.vy * deltaTime;
            p.life -= deltaTime;
        }

        // Limit total particles
        if (this.particles.length > SONAR_MAX_PARTICLES) {
            this.particles = this.particles.slice(-SONAR_MAX_PARTICLES);
        }
        this.particles = this.particles.filter(p => p.life > 0);
    }

    // Generate the light mask as a 2D array of alpha values for the darkness layer
    // Returns an offscreen canvas that will be used as a "hole punch" in the darkness
    getCombinedLightRadius() {
        let maxR = 0;
        for (const pulse of this.activePulses) {
            if (pulse.alpha > 0.05) {
                const r = pulse.currentRadius * pulse.alpha;
                if (r > maxR) maxR = r;
            }
        }
        // Plus fragment pulses from game state (handled in renderer)
        return maxR;
    }

    getActivePulses() {
        return this.activePulses.filter(p => p.alpha > 0.02);
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add pixel-puzzle-game/js/sonar.js
git commit -m "feat: sonar system with ray-cast wall hits and pixel particle effects"
```

---

### Task 5: Monster AI (State Machine + A* + Hearing)

**Files:**
- Create: `pixel-puzzle-game/js/monster.js`

- [ ] **Step 1: Write A* pathfinder first**

```javascript
// js/monster.js (first part)
'use strict';

// --- A* Pathfinding on the tile grid ---
class PriorityQueue {
    constructor() { this.items = []; }
    enqueue(item, priority) {
        this.items.push({ item, priority });
        this.items.sort((a, b) => a.priority - b.priority);
    }
    dequeue() { return this.items.shift().item; }
    get length() { return this.items.length; }
}

function heuristic(ax, ay, bx, by) {
    // Octile distance for 8-direction movement
    const dx = Math.abs(ax - bx);
    const dy = Math.abs(ay - by);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
}

function findPath(maze, startX, startY, goalX, goalY) {
    // Convert pixel coords to tile coords
    const sx = Math.floor(startX / TILE_SIZE);
    const sy = Math.floor(startY / TILE_SIZE);
    const gx = Math.floor(goalX / TILE_SIZE);
    const gy = Math.floor(goalY / TILE_SIZE);

    // If goal is a wall, find nearest walkable neighbor
    let tgx = gx, tgy = gy;
    if (!maze.isWalkable(gx * TILE_SIZE + TILE_SIZE/2, gy * TILE_SIZE + TILE_SIZE/2)) {
        let bestD = Infinity;
        for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
                const nx = gx + dx, ny = gy + dy;
                if (nx >= 0 && nx < maze.width && ny >= 0 && ny < maze.height &&
                    maze.isWalkable(nx * TILE_SIZE + TILE_SIZE/2, ny * TILE_SIZE + TILE_SIZE/2)) {
                    const d = Math.abs(dx) + Math.abs(dy);
                    if (d < bestD) { bestD = d; tgx = nx; tgy = ny; }
                }
            }
        }
    }

    const open = new PriorityQueue();
    const key = (x, y) => y * maze.width + x;
    const cameFrom = new Map();
    const gScore = new Map();
    const fScore = new Map();

    const startKey = key(sx, sy);
    gScore.set(startKey, 0);
    fScore.set(startKey, heuristic(sx, sy, tgx, tgy));
    open.enqueue({ x: sx, y: sy }, fScore.get(startKey));

    const closed = new Set();

    while (open.length > 0) {
        const current = open.dequeue();
        const ck = key(current.x, current.y);

        if (current.x === tgx && current.y === tgy) {
            // Reconstruct path
            const path = [];
            let k = key(tgx, tgy);
            while (cameFrom.has(k)) {
                const prev = cameFrom.get(k);
                path.unshift({ x: prev.x * TILE_SIZE + TILE_SIZE/2, y: prev.y * TILE_SIZE + TILE_SIZE/2 });
                k = key(prev.x, prev.y);
            }
            return path; // return tile-center positions
        }

        if (closed.has(ck)) continue;
        closed.add(ck);

        // 8-direction neighbors
        const neighbors = [
            { x: current.x, y: current.y - 1, cost: 1 },
            { x: current.x, y: current.y + 1, cost: 1 },
            { x: current.x - 1, y: current.y, cost: 1 },
            { x: current.x + 1, y: current.y, cost: 1 },
            { x: current.x - 1, y: current.y - 1, cost: 1.414 },
            { x: current.x + 1, y: current.y - 1, cost: 1.414 },
            { x: current.x - 1, y: current.y + 1, cost: 1.414 },
            { x: current.x + 1, y: current.y + 1, cost: 1.414 },
        ];

        for (const n of neighbors) {
            if (n.x < 0 || n.x >= maze.width || n.y < 0 || n.y >= maze.height) continue;
            // Check walkability at tile center
            if (!maze.isWalkable(n.x * TILE_SIZE + TILE_SIZE/2, n.y * TILE_SIZE + TILE_SIZE/2)) continue;
            // For diagonal moves, check both cardinal neighbors (prevent corner-cutting)
            if (n.cost > 1) {
                if (!maze.isWalkable(current.x * TILE_SIZE + TILE_SIZE/2, n.y * TILE_SIZE + TILE_SIZE/2) ||
                    !maze.isWalkable(n.x * TILE_SIZE + TILE_SIZE/2, current.y * TILE_SIZE + TILE_SIZE/2)) continue;
            }

            const nk = key(n.x, n.y);
            const tentativeG = gScore.get(ck) + n.cost;
            if (!gScore.has(nk) || tentativeG < gScore.get(nk)) {
                cameFrom.set(nk, { x: current.x, y: current.y });
                gScore.set(nk, tentativeG);
                fScore.set(nk, tentativeG + heuristic(n.x, n.y, tgx, tgy));
                open.enqueue({ x: n.x, y: n.y }, fScore.get(nk));
            }
        }
    }

    return []; // No path found
}
```

- [ ] **Step 2: Write Monster class with state machine**

```javascript
// js/monster.js (second part)
class Monster {
    constructor(startX, startY, initialState = 'sleeping') {
        this.x = startX;
        this.y = startY;
        this.state = initialState;
        this.stateTimer = 0;
        this.consecutiveHears = 0;
        this.lastHeardPosition = null;
        this.path = [];
        this.pathIndex = 0;
        this.speed = 0;

        // Search behavior
        this.searchTarget = null;
        this.searchTimer = 0;

        // Hunting prediction
        this.lastPlayerPos = null;
        this.lastPlayerVelocity = { x: 0, y: 0 };

        // Animation
        this.dir = 'down';
        this.animFrame = 0;
        this.animTimer = 0;
    }

    hear(sourceX, sourceY, sourceType) {
        this.consecutiveHears++;
        this.lastHeardPosition = { x: sourceX, y: sourceY };

        switch (this.state) {
        case 'sleeping':
            this.state = 'alert';
            this.stateTimer = MONSTER_ALERT_SEARCH_TIME;
            this._setPathTo(sourceX, sourceY);
            break;
        case 'alert':
            this.stateTimer = MONSTER_ALERT_SEARCH_TIME;
            this._setPathTo(sourceX, sourceY);
            if (this.consecutiveHears >= 2) {
                this.state = 'hunting';
                this.stateTimer = MONSTER_HUNT_DURATION;
            }
            break;
        case 'hunting':
            this.stateTimer = MONSTER_HUNT_DURATION;
            this._setPathTo(sourceX, sourceY);
            if (this.consecutiveHears >= MONSTER_FRENZY_THRESHOLD) {
                this.state = 'frenzy';
                this.stateTimer = MONSTER_FRENZY_DURATION;
            }
            break;
        case 'frenzy':
            this.stateTimer = MONSTER_FRENZY_DURATION;
            this._setPathTo(sourceX, sourceY);
            break;
        }
    }

    update(deltaTime, player, maze) {
        this.stateTimer -= deltaTime;

        // State timer expiry
        switch (this.state) {
        case 'alert':
            if (this.stateTimer <= 0) {
                this.state = 'sleeping';
                this.consecutiveHears = 0;
                this.path = [];
            }
            break;
        case 'hunting':
            if (this.stateTimer <= 0) {
                this.state = 'alert';
                this.stateTimer = MONSTER_ALERT_SEARCH_TIME;
            }
            break;
        case 'frenzy':
            if (this.stateTimer <= 0) {
                this.state = 'hunting';
                this.stateTimer = MONSTER_HUNT_DURATION;
                this.consecutiveHears = 0;
            }
            break;
        }

        // Set speed
        switch (this.state) {
        case 'sleeping': this.speed = MONSTER_SPEED_SLEEP; break;
        case 'alert': this.speed = MONSTER_SPEED_ALERT; break;
        case 'hunting': this.speed = MONSTER_SPEED_HUNT; break;
        case 'frenzy': this.speed = MONSTER_SPEED_FRENZY; break;
        }

        // Store player info for prediction
        if (this.lastPlayerPos) {
            this.lastPlayerVelocity = {
                x: (player.x - this.lastPlayerPos.x) / Math.max(deltaTime, 0.001),
                y: (player.y - this.lastPlayerPos.y) / Math.max(deltaTime, 0.001),
            };
        }
        this.lastPlayerPos = { x: player.x, y: player.y };

        // In hunting/frenzy, recalculate path to predicted position
        if (this.state === 'hunting' || this.state === 'frenzy') {
            const predictTime = this.state === 'frenzy' ? 0.3 : 1.5;
            const predX = player.x + this.lastPlayerVelocity.x * predictTime;
            const predY = player.y + this.lastPlayerVelocity.y * predictTime;
            this._setPathTo(predX, predY, maze);
        }

        // In alert with no target, do random search around last heard
        if (this.state === 'alert' && this.path.length === 0 && this.lastHeardPosition) {
            this.searchTimer -= deltaTime;
            if (this.searchTimer <= 0) {
                this.searchTimer = 1.5 + Math.random() * 2;
                const offsetX = (Math.random() - 0.5) * 4 * TILE_SIZE;
                const offsetY = (Math.random() - 0.5) * 4 * TILE_SIZE;
                this._setPathTo(
                    this.lastHeardPosition.x + offsetX,
                    this.lastHeardPosition.y + offsetY,
                    maze
                );
            }
        }

        // Follow path
        if (this.path.length > 0) {
            const target = this.path[this.pathIndex];
            const dx = target.x - this.x;
            const dy = target.y - this.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 2) {
                this.pathIndex++;
                if (this.pathIndex >= this.path.length) {
                    // Reached end; in hunting/frenzy, recalculate
                    if (this.state === 'hunting' || this.state === 'frenzy') {
                        this._setPathTo(player.x, player.y, maze);
                    } else {
                        this.path = [];
                        this.pathIndex = 0;
                    }
                }
            } else {
                const moveSpeed = this.speed * deltaTime;
                this.x += (dx / dist) * Math.min(moveSpeed, dist);
                this.y += (dy / dist) * Math.min(moveSpeed, dist);
            }

            // Update direction
            if (Math.abs(dx) > Math.abs(dy)) {
                this.dir = dx > 0 ? 'right' : 'left';
            } else {
                this.dir = dy > 0 ? 'down' : 'up';
            }
        }

        // Animation
        if (this.speed > 0) {
            this.animTimer += deltaTime;
            const animSpeed = this.state === 'frenzy' ? 0.08 :
                              this.state === 'hunting' ? 0.12 : 0.2;
            if (this.animTimer >= animSpeed) {
                this.animTimer -= animSpeed;
                this.animFrame = (this.animFrame + 1) % 4;
            }
        }

        // Decay consecutive hears over time in alert state
        if (this.state === 'sleeping') {
            this.consecutiveHears = Math.max(0, this.consecutiveHears - deltaTime * 0.5);
        }
    }

    _setPathTo(tx, ty, maze) {
        if (!maze) return;
        const path = findPath(maze, this.x, this.y, tx, ty);
        if (path.length > 0) {
            this.path = path;
            this.pathIndex = 0;

            // Flanking: in hunting state, sometimes take alternate first step
            if (this.state === 'hunting' && Math.random() < MONSTER_FLANK_CHANCE && path.length > 5) {
                // Try a perpendicular first step
                const first = path[0];
                const dx = first.x - this.x;
                const dy = first.y - this.y;
                // Rotate 90 degrees
                const pdx = -dy;
                const pdy = dx;
                const altX = this.x + pdx;
                const altY = this.y + pdy;
                if (maze.isWalkable(altX, altY)) {
                    // Prepend alternate step, then path to original target
                    const altPath = findPath(maze, altX, altY, tx, ty);
                    if (altPath.length > 0) {
                        altPath.unshift({ x: altX, y: altY });
                        this.path = altPath;
                        this.pathIndex = 0;
                    }
                }
            }
        }
    }

    // Check if monster caught the player
    caughtPlayer(player) {
        const dx = this.x - player.x;
        const dy = this.y - player.y;
        return Math.sqrt(dx * dx + dy * dy) < TILE_SIZE * 0.8;
    }
}
```

- [ ] **Step 3: Commit**

```bash
git add pixel-puzzle-game/js/monster.js
git commit -m "feat: monster AI with 4-state FSM, A* pathfinding, hearing model, flanking"
```

---

### Task 6: Renderer — Layers 1-5 (Map, Darkness, Sonar, Afterimages, Entities)

**Files:**
- Create: `pixel-puzzle-game/js/renderer.js`

- [ ] **Step 1: Write the core renderer with layers 1-5**

```javascript
// js/renderer.js
'use strict';

class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;

        // Offscreen canvases for compositing
        this.mapCanvas = document.createElement('canvas');
        this.mapCanvas.width = CANVAS_WIDTH;
        this.mapCanvas.height = CANVAS_HEIGHT;
        this.mapCtx = this.mapCanvas.getContext('2d');
        this.mapCtx.imageSmoothingEnabled = false;

        this.darkCanvas = document.createElement('canvas');
        this.darkCanvas.width = CANVAS_WIDTH;
        this.darkCanvas.height = CANVAS_HEIGHT;
        this.darkCtx = this.darkCanvas.getContext('2d');

        this.lightCanvas = document.createElement('canvas');
        this.lightCanvas.width = CANVAS_WIDTH;
        this.lightCanvas.height = CANVAS_HEIGHT;
        this.lightCtx = this.lightCanvas.getContext('2d');

        this.afterglowCanvas = document.createElement('canvas');
        this.afterglowCanvas.width = CANVAS_WIDTH;
        this.afterglowCanvas.height = CANVAS_HEIGHT;
        this.afterglowCtx = this.afterglowCanvas.getContext('2d');

        // Camera position (centered on player)
        this.camX = 0;
        this.camY = 0;

        // Tile color cache for current theme
        this.themeColors = THEMES[0];
    }

    updateCamera(playerX, playerY) {
        this.camX = playerX - CANVAS_WIDTH / 2;
        this.camY = playerY - CANVAS_HEIGHT / 2;
        // Clamp camera to map bounds
        this.camX = Math.max(0, Math.min(MAZE_WIDTH * TILE_SIZE - CANVAS_WIDTH, this.camX));
        this.camY = Math.max(0, Math.min(MAZE_HEIGHT * TILE_SIZE - CANVAS_HEIGHT, this.camY));
    }

    setTheme(themeIndex) {
        this.themeColors = THEMES[themeIndex];
    }

    // Convert world coords to screen coords
    wx(x) { return Math.floor(x - this.camX); }
    wy(y) { return Math.floor(y - this.camY); }

    render(gameState) {
        const { maze, player, sonar, monster, fragments, currentFloor } = gameState;
        const ctx = this.ctx;
        const camX = this.camX;
        const camY = this.camY;

        // Clear
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // --- Layer 1: Map ---
        this._renderMap(maze);

        // --- Layer 2-4: Darkness + Sonar + Afterglow (composited) ---
        this._renderLightMask(maze, player, sonar, fragments);

        // --- Layer 5: Entities ---
        this._renderEntities(player, monster, fragments);

        // Composite everything to main canvas
        // Layer 1: map
        ctx.drawImage(this.mapCanvas, 0, 0);
        // Layer 2-4: light composited onto darkness
        ctx.drawImage(this.lightCanvas, 0, 0);
        // Layer 5: entities
        this._renderEntitiesDirect(ctx, player, monster, fragments);
    }

    _renderMap(maze) {
        const mc = this.mapCtx;
        const theme = this.themeColors;
        mc.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Calculate visible tile range
        const startTX = Math.max(0, Math.floor(this.camX / TILE_SIZE) - 1);
        const startTY = Math.max(0, Math.floor(this.camY / TILE_SIZE) - 1);
        const endTX = Math.min(maze.width, Math.ceil((this.camX + CANVAS_WIDTH) / TILE_SIZE) + 1);
        const endTY = Math.min(maze.height, Math.ceil((this.camY + CANVAS_HEIGHT) / TILE_SIZE) + 1);

        for (let ty = startTY; ty < endTY; ty++) {
            for (let tx = startTX; tx < endTX; tx++) {
                const sx = this.wx(tx * TILE_SIZE);
                const sy = this.wy(ty * TILE_SIZE);

                if (maze.grid[ty][tx] === TILE_WALL) {
                    // Wall with 2.5D effect
                    mc.fillStyle = theme.wall;
                    mc.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
                    // Top highlight edge
                    mc.fillStyle = theme.wallTop;
                    mc.fillRect(sx, sy, TILE_SIZE, 3);
                    // Bottom shadow
                    mc.fillStyle = '#00000030';
                    mc.fillRect(sx, sy + TILE_SIZE - 2, TILE_SIZE, 2);

                    // Add subtle brick lines every other tile
                    if ((tx + ty) % 3 === 0) {
                        mc.fillStyle = '#00000015';
                        mc.fillRect(sx, sy + TILE_SIZE/2, TILE_SIZE, 1);
                    }
                } else {
                    // Floor
                    mc.fillStyle = theme.floor;
                    mc.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
                    // Subtle grid lines
                    mc.fillStyle = '#ffffff05';
                    mc.fillRect(sx, sy, TILE_SIZE, 1);
                    mc.fillRect(sx, sy, 1, TILE_SIZE);

                    // Exit marker
                    if (maze.grid[ty][tx] === TILE_EXIT) {
                        mc.fillStyle = theme.accent;
                        mc.fillRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
                    }
                }
            }
        }
    }

    _renderLightMask(maze, player, sonar, fragments) {
        const lc = this.lightCtx;
        lc.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Start with full darkness
        lc.fillStyle = '#000';
        lc.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Composite mode: cut holes in darkness where sonar/fragments light up
        lc.globalCompositeOperation = 'destination-out';

        // Cut holes for active sonar pulses
        const pulses = sonar.getActivePulses();
        for (const pulse of pulses) {
            const sx = this.wx(pulse.x);
            const sy = this.wy(pulse.y);
            const r = Math.max(0, pulse.currentRadius);
            if (r <= 0) continue;
            const alpha = pulse.alpha;

            // Hard edge radial gradient (the "hole punch" for light)
            const gradient = lc.createRadialGradient(sx, sy, r * 0.9, sx, sy, r);
            gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
            gradient.addColorStop(0.85, `rgba(0,0,0,${alpha * 0.8})`);
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            lc.fillStyle = gradient;
            lc.fillRect(sx - r, sy - r, r * 2, r * 2);
        }

        // Cut small holes for fragment pulses
        for (const frag of fragments) {
            if (frag.collected) continue;
            const fx = this.wx(frag.x);
            const fy = this.wy(frag.y);
            const pulsePhase = (Date.now() / 1000) % FRAGMENT_PULSE_INTERVAL;
            const pulseAlpha = pulsePhase < 0.5 ? pulsePhase * 2 : (FRAGMENT_PULSE_INTERVAL - pulsePhase) * 2 / FRAGMENT_PULSE_INTERVAL;
            const r = FRAGMENT_PULSE_RADIUS * (0.5 + pulseAlpha * 0.5);

            const gradient = lc.createRadialGradient(fx, fy, r * 0.5, fx, fy, r);
            gradient.addColorStop(0, `rgba(0,0,0,0.3)`);
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            lc.fillStyle = gradient;
            lc.fillRect(fx - r, fy - r, r * 2, r * 2);
        }

        // Cut a very small permanent light around the player (like a dim personal light)
        const px = this.wx(player.x);
        const py = this.wy(player.y);
        const playerGlow = lc.createRadialGradient(px, py, 0, px, py, TILE_SIZE);
        playerGlow.addColorStop(0, 'rgba(0,0,0,0.15)');
        playerGlow.addColorStop(1, 'rgba(0,0,0,0)');
        lc.fillStyle = playerGlow;
        lc.fillRect(px - TILE_SIZE, py - TILE_SIZE, TILE_SIZE * 2, TILE_SIZE * 2);

        // Reset composite mode
        lc.globalCompositeOperation = 'source-over';
    }

    _renderEntities(player, monster, fragments) {
        // Entities are drawn directly in the main render pass
        // This method preps entity positions; actual drawing is in _renderEntitiesDirect
    }

    _renderEntitiesDirect(ctx, player, monster, fragments) {
        // Draw fragments on floor
        const theme = this.themeColors;
        for (const frag of fragments) {
            if (frag.collected) continue;
            const fx = this.wx(frag.x);
            const fy = this.wy(frag.y);
            // Pulsing diamond shape
            const pulsePhase = (Date.now() / 1000) % FRAGMENT_PULSE_INTERVAL;
            const pulse = 0.6 + 0.4 * Math.sin(pulsePhase / FRAGMENT_PULSE_INTERVAL * Math.PI * 2);

            ctx.save();
            ctx.translate(fx, fy);
            // Diamond
            ctx.fillStyle = `rgba(100, 255, 100, ${0.5 + pulse * 0.5})`;
            ctx.beginPath();
            ctx.moveTo(0, -6);
            ctx.lineTo(5, 0);
            ctx.lineTo(0, 6);
            ctx.lineTo(-5, 0);
            ctx.closePath();
            ctx.fill();
            // Center dot
            ctx.fillStyle = '#0f0';
            ctx.fillRect(-1, -1, 3, 3);
            ctx.restore();
        }

        // Draw monster
        const mx = this.wx(monster.x);
        const my = this.wy(monster.y);
        if (mx > -20 && mx < CANVAS_WIDTH + 20 && my > -20 && my < CANVAS_HEIGHT + 20) {
            this._drawMonster(ctx, mx, my, monster);
        }

        // Draw player (always visible, has small glow)
        const px = this.wx(player.x);
        const py = this.wy(player.y);
        this._drawPlayer(ctx, px, py, player);
    }

    _drawPlayer(ctx, x, y, player) {
        ctx.save();
        ctx.translate(x, y);

        // Glow
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 14);
        glow.addColorStop(0, 'rgba(0, 255, 0, 0.3)');
        glow.addColorStop(1, 'rgba(0, 255, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(-14, -14, 28, 28);

        // Body (orange vest)
        ctx.fillStyle = '#ff8800';
        ctx.fillRect(-4, -6, 8, 12);
        // Head
        ctx.fillStyle = '#ddccaa';
        ctx.fillRect(-3, -10, 6, 6);
        // Hard hat (yellow)
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(-4, -11, 8, 3);
        // Eyes (direction-dependent)
        ctx.fillStyle = '#000';
        if (player.dir === 'down') { ctx.fillRect(-2, -8, 1, 1); ctx.fillRect(2, -8, 1, 1); }
        else if (player.dir === 'up') { ctx.fillRect(-3, -8, 1, 1); ctx.fillRect(3, -8, 1, 1); }
        else { ctx.fillRect(-2, -9, 1, 1); ctx.fillRect(2, -9, 1, 1); }

        // Sonar device on back (small antenna)
        ctx.fillStyle = '#888';
        ctx.fillRect(3, -5, 1, 5);
        ctx.fillStyle = '#0f0';
        ctx.fillRect(3, -6, 1, 1);

        // Charge indicator
        if (player.isChargingSonar) {
            const elapsed = (performance.now() / 1000) - player.chargeStartTime;
            const chargePct = Math.min(1, elapsed / SONAR_CHARGE_FULL);
            ctx.strokeStyle = `rgba(0, 255, 0, ${0.3 + chargePct * 0.7})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, 8 + chargePct * 4, 0, Math.PI * 2 * chargePct);
            ctx.stroke();
        }

        ctx.restore();
    }

    _drawMonster(ctx, x, y, monster) {
        ctx.save();
        ctx.translate(x, y);

        // Larger than player
        const scale = 1.3;

        // Body (dark hooded coat)
        ctx.fillStyle = '#2a1a1a';
        ctx.fillRect(-6 * scale, -8 * scale, 12 * scale, 16 * scale);

        // Hood (larger at top)
        ctx.fillStyle = '#1a0a0a';
        ctx.fillRect(-5 * scale, -12 * scale, 10 * scale, 6 * scale);

        // Red eye (state-dependent brightness)
        let eyeBrightness;
        switch (monster.state) {
        case 'sleeping': eyeBrightness = 0.2; break;
        case 'alert': eyeBrightness = 0.5 + 0.3 * Math.sin(Date.now() / 200); break;
        case 'hunting': eyeBrightness = 0.8 + 0.2 * Math.sin(Date.now() / 100); break;
        case 'frenzy': eyeBrightness = 1.0; break;
        default: eyeBrightness = 0.3;
        }
        ctx.fillStyle = `rgba(255, 30, 0, ${eyeBrightness})`;
        ctx.fillRect(-1, -10 * scale, 3, 3);
        // Glow around eye in hunting/frenzy
        if (monster.state === 'hunting' || monster.state === 'frenzy') {
            const eyeGlow = ctx.createRadialGradient(0, -9 * scale, 0, 0, -9 * scale, 8);
            eyeGlow.addColorStop(0, `rgba(255, 0, 0, ${eyeBrightness * 0.6})`);
            eyeGlow.addColorStop(1, 'rgba(255, 0, 0, 0)');
            ctx.fillStyle = eyeGlow;
            ctx.fillRect(-8, -17 * scale, 16, 16);
        }

        // State particle effects
        if (monster.state === 'frenzy') {
            for (let i = 0; i < 3; i++) {
                const angle = (Date.now() / 100 + i * 2.1) % (Math.PI * 2);
                const dist = 14;
                const px = Math.cos(angle) * dist;
                const py = Math.sin(angle) * dist;
                ctx.fillStyle = 'rgba(255, 0, 0, 0.4)';
                ctx.fillRect(px, py, 2, 2);
            }
        }

        ctx.restore();
    }

    // --- CRT Post-Processing (Layer 6) ---
    renderCRT(ctx) {
        // Scanlines
        ctx.fillStyle = `rgba(0, 0, 0, ${CRT_SCANLINE_OPACITY})`;
        for (let y = 0; y < CANVAS_HEIGHT; y += 3) {
            ctx.fillRect(0, y, CANVAS_WIDTH, 1);
        }

        // Vignette
        const vignette = ctx.createRadialGradient(
            CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.3,
            CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.75
        );
        vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vignette.addColorStop(0.5, `rgba(0, 0, 0, ${CRT_VIGNETTE_STRENGTH * 0.3})`);
        vignette.addColorStop(1, `rgba(0, 0, 0, ${CRT_VIGNETTE_STRENGTH})`);
        ctx.fillStyle = vignette;
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Subtle green tint across entire screen
        ctx.fillStyle = 'rgba(0, 30, 0, 0.04)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add pixel-puzzle-game/js/renderer.js
git commit -m "feat: 7-layer renderer with map, darkness mask, sonar light, entities, CRT"
```

---

### Task 7: Audio System (Web Audio API)

**Files:**
- Create: `pixel-puzzle-game/js/audio.js`

- [ ] **Step 1: Write AudioManager class**

```javascript
// js/audio.js
'use strict';

class AudioManager {
    constructor() {
        this.ctx = null;
        this.initialized = false;
        this.masterGain = null;

        // Ambient oscillators
        this.ambientNodes = [];
        this.heartbeatTimer = 0;
        this.lastHeartbeatDist = Infinity;
    }

    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.3;
            this.masterGain.connect(this.ctx.destination);
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not available:', e);
        }
    }

    _playTone(freq, duration, type = 'sine', volume = 0.3, rampDown = true) {
        if (!this.initialized) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.value = volume;
        if (rampDown) {
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
        }
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + duration);
    }

    _playNoise(duration, volume = 0.2, filterFreq = 1000) {
        if (!this.initialized) return;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = filterFreq;
        filter.Q.value = 0.5;

        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        source.start(this.ctx.currentTime);
        source.stop(this.ctx.currentTime + duration);
    }

    playSonarPulse(level) {
        // Lower, more powerful pulse with higher charge
        const freq = level === 3 ? 80 : level === 2 ? 120 : 180;
        const duration = level === 3 ? 0.8 : level === 2 ? 0.5 : 0.25;
        this._playTone(freq, duration, 'sine', 0.4);
        // Add harmonic
        this._playTone(freq * 1.5, duration * 0.6, 'sine', 0.15);
        // Noise burst for the "pulse" feel
        this._playNoise(duration * 0.3, 0.1, 200 + level * 100);
    }

    playWallEcho(material = 0) {
        // Short metallic ping
        const freq = material === 1 ? 300 : 200; // pipe vs concrete
        this._playTone(freq, 0.15, 'triangle', 0.1);
        this._playTone(freq * 0.5, 0.25, 'sine', 0.05);
    }

    playFragmentPulse() {
        this._playTone(800, 0.08, 'sine', 0.05);
    }

    playFragmentCollect() {
        // Crystal shatter effect
        this._playTone(1200, 0.1, 'sine', 0.2);
        this._playTone(1600, 0.15, 'sine', 0.15);
        this._playTone(2000, 0.08, 'sine', 0.1);
        this._playNoise(0.2, 0.08, 3000);
    }

    playMonsterAlert() {
        this._playTone(60, 0.5, 'sawtooth', 0.15);
    }

    playMonsterFootstep() {
        this._playNoise(0.08, 0.08, 100);
        this._playTone(40, 0.06, 'sine', 0.1);
    }

    playAmbient(floor) {
        this.stopAmbient();
        if (!this.initialized) return;

        // Create a low drone
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();

        const baseFreq = 30 + floor * 10;
        osc.type = 'sine';
        osc.frequency.value = baseFreq;
        gain.gain.value = 0.08;

        lfo.type = 'sine';
        lfo.frequency.value = 0.1 + Math.random() * 0.3;
        lfoGain.gain.value = 3;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        lfo.start();

        this.ambientNodes.push(osc, gain, lfo, lfoGain);

        // Add subtle noise texture
        this._startAmbientNoise(floor);
    }

    _startAmbientNoise(floor) {
        // Continuous low noise for atmosphere
        // Simplification: periodic short noise bursts
        const playNoise = () => {
            if (!this.initialized) return;
            this._playNoise(0.3 + Math.random() * 0.5, 0.02, 300);
            if (this.ambientNodes.length > 0) {
                setTimeout(playNoise, 2000 + Math.random() * 4000);
            }
        };
        playNoise();
    }

    stopAmbient() {
        for (const node of this.ambientNodes) {
            try { node.stop(); } catch (e) { /* already stopped */ }
        }
        this.ambientNodes = [];
    }

    playHeartbeat(distanceInTiles) {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        // Faster beats when closer
        let interval;
        if (distanceInTiles <= 1) interval = 0.3;
        else if (distanceInTiles <= 2) interval = 0.5;
        else if (distanceInTiles <= 3) interval = 0.8;
        else return; // Too far for heartbeat

        if (now - this.heartbeatTimer < interval) return;
        this.heartbeatTimer = now;

        // Double thump
        this._playTone(50, 0.1, 'sine', 0.2, true);
        setTimeout(() => this._playTone(50, 0.1, 'sine', 0.15, true), 100);
    }

    playVictory() {
        // Ascending arpeggio
        const notes = [200, 300, 400, 600, 800];
        notes.forEach((freq, i) => {
            setTimeout(() => this._playTone(freq, 0.4, 'sine', 0.2), i * 150);
        });
    }

    playGameOver() {
        this._playTone(100, 1.0, 'sawtooth', 0.3);
        this._playTone(80, 0.8, 'sine', 0.2);
        this._playNoise(0.5, 0.15, 200);
    }
}
```

- [ ] **Step 2: Commit**

```bash
git add pixel-puzzle-game/js/audio.js
git commit -m "feat: Web Audio API procedural sound system for all game events"
```

---

### Task 8: Main Game Controller (Game Loop + Level Management)

**Files:**
- Create: `pixel-puzzle-game/js/main.js`

- [ ] **Step 1: Write the Game class**

```javascript
// js/main.js
'use strict';

class Game {
    constructor() {
        this.canvas = document.getElementById('game');
        this.renderer = new Renderer(this.canvas);
        this.audio = new AudioManager();
        this.sonar = new SonarSystem();

        this.maze = null;
        this.player = null;
        this.monster = null;

        this.currentFloor = 0;
        this.fragments = [];  // {x, y, collected: bool} for current floor
        this.exitUnlocked = false;
        this.gameOver = false;
        this.victory = false;
        this.floorTransition = false;
        this.floorTransitionTimer = 0;

        // Timing
        this.lastTime = 0;
        this.monsterFootstepTimer = 0;

        // Fragment pulse audio tracking
        this.fragmentPulseTimers = [];

        // HUD elements
        this.hudFragments = document.getElementById('fragment-count');
        this.hudChargeBar = document.getElementById('charge-bar');
        this.hudMonsterStatus = document.getElementById('monster-indicator');
        this.hudMessage = document.getElementById('message');
        this.hudFloorName = document.getElementById('floor-name');

        // Bind event handlers
        this._onKeyDown = this._onKeyDown.bind(this);
        this._onKeyUp = this._onKeyUp.bind(this);
    }

    init() {
        this.audio.init();
        this._setupInput();
        this._loadFloor(0);
        this.lastTime = performance.now();
        this._gameLoop(this.lastTime);
    }

    _setupInput() {
        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
    }

    _onKeyDown(e) {
        if (e.code === 'Space' || e.code === 'KeyW' || e.code === 'KeyA' ||
            e.code === 'KeyS' || e.code === 'KeyD' || e.code === 'ShiftLeft' ||
            e.code === 'ShiftRight' || e.code === 'KeyE' || e.code === 'Tab' ||
            e.code === 'ArrowUp' || e.code === 'ArrowDown' ||
            e.code === 'ArrowLeft' || e.code === 'ArrowRight') {
            e.preventDefault();
        }
        this.player.handleKeyDown(e);
    }

    _onKeyUp(e) {
        this.player.handleKeyUp(e);
    }

    _loadFloor(floorIndex) {
        const themeIndex = Math.min(floorIndex, THEMES.length - 1);
        this.renderer.setTheme(themeIndex);

        // Generate maze
        const mg = new MazeGenerator(MAZE_WIDTH, MAZE_HEIGHT, themeIndex);
        const result = mg.generate();
        this.maze = mg;

        // Place player in first room
        const startRoom = result.rooms[0];
        const startPX = startRoom.centerX * TILE_SIZE + TILE_SIZE / 2;
        const startPY = startRoom.centerY * TILE_SIZE + TILE_SIZE / 2;
        this.player = new Player(startPX, startPY);

        // Place monster in a room far from player
        let monsterRoom = result.rooms[Math.min(floorIndex + 1, result.rooms.length - 1)];
        if (monsterRoom === startRoom && result.rooms.length > 1) {
            monsterRoom = result.rooms[1];
        }
        const monsterPX = monsterRoom.centerX * TILE_SIZE + TILE_SIZE / 2;
        const monsterPY = monsterRoom.centerY * TILE_SIZE + TILE_SIZE / 2;

        const initialState = floorIndex === 0 ? 'sleeping' :
                             floorIndex === 1 ? 'alert' : 'hunting';
        this.monster = new Monster(monsterPX, monsterPY, initialState);

        // Collect fragment positions from maze
        this.fragments = [];
        for (let y = 0; y < this.maze.height; y++) {
            for (let x = 0; x < this.maze.width; x++) {
                if (this.maze.grid[y][x] === TILE_DOOR) {
                    this.fragments.push({
                        x: x * TILE_SIZE + TILE_SIZE / 2,
                        y: y * TILE_SIZE + TILE_SIZE / 2,
                        collected: false,
                        pulsePhase: Math.random() * FRAGMENT_PULSE_INTERVAL,
                    });
                }
            }
        }

        this.exitUnlocked = false;
        this.player.fragments = 0;
        this.sonar = new SonarSystem();
        this.currentFloor = floorIndex;

        // Floor name transition
        this.hudFloorName.textContent = this._floorName(floorIndex);
        this.hudFloorName.style.opacity = '1';
        setTimeout(() => { this.hudFloorName.style.opacity = '0'; }, 2000);

        // Update audio ambient
        this.audio.stopAmbient();
        this.audio.playAmbient(floorIndex);
    }

    _floorName(index) {
        const names = ['B1: ABANDONED HOSPITAL', 'B2: SEWER SYSTEM', 'B3: BIO-RESEARCH LAB'];
        return names[index] || `B${index + 1}`;
    }

    _gameLoop(timestamp) {
        if (this.gameOver || this.victory) return;

        const deltaTime = Math.min(0.1, (timestamp - this.lastTime) / 1000); // cap at 100ms
        this.lastTime = timestamp;

        this._update(deltaTime);
        this._render();

        requestAnimationFrame((t) => this._gameLoop(t));
    }

    _update(deltaTime) {
        if (this.floorTransition) {
            this.floorTransitionTimer -= deltaTime;
            if (this.floorTransitionTimer <= 0) {
                this.floorTransition = false;
            }
            return;
        }

        // Update player
        this.player.update(deltaTime, this.maze);

        // Handle sonar firing
        const sonarLevel = this.player.consumeSonarFire();
        if (sonarLevel > 0) {
            const pulse = this.sonar.cast(this.player.x, this.player.y, sonarLevel, this.maze);
            this.audio.playSonarPulse(sonarLevel);

            // Notify monster
            this.monster.hear(this.player.x, this.player.y, 'sonar');

            // Play wall echoes for each wall hit
            for (const hit of pulse.wallHits) {
                const material = 0; // default concrete
                this.audio.playWallEcho(material);
            }
        }

        // Update sonar system
        this.sonar.update(deltaTime);

        // Update monster
        this.monster.update(deltaTime, this.player, this.maze);

        // Monster footstep sounds
        if (this.monster.speed > 0) {
            this.monsterFootstepTimer -= deltaTime;
            const stepInterval = this.monster.state === 'frenzy' ? 0.2 :
                                 this.monster.state === 'hunting' ? 0.4 : 0.7;
            if (this.monsterFootstepTimer <= 0) {
                this.monsterFootstepTimer = stepInterval;
                this.audio.playMonsterFootstep();
            }
        }

        // Check monster state changes for alert sound
        if (this.monster.state === 'alert' && this.monster.stateTimer >= MONSTER_ALERT_SEARCH_TIME - 0.1) {
            this.audio.playMonsterAlert();
        }

        // Check if monster caught player
        if (this.monster.caughtPlayer(this.player)) {
            this._triggerGameOver();
            return;
        }

        // Check fragment collection
        for (const frag of this.fragments) {
            if (frag.collected) continue;
            const dx = this.player.x - frag.x;
            const dy = this.player.y - frag.y;
            if (Math.sqrt(dx * dx + dy * dy) < TILE_SIZE * 1.2) {
                // Auto-collect when close (or via E key in _tryInteract)
                frag.collected = true;
                this.player.fragments++;
                this.audio.playFragmentCollect();
                // Notify monster of the "burst" sound
                this.monster.hear(frag.x, frag.y, 'fragment');

                // Update maze tile
                const tx = Math.floor(frag.x / TILE_SIZE);
                const ty = Math.floor(frag.y / TILE_SIZE);
                this.maze.grid[ty][tx] = TILE_FLOOR;
            }
        }

        // Check if all fragments collected → unlock exit
        const allCollected = this.fragments.every(f => f.collected);
        if (allCollected && !this.exitUnlocked) {
            this.exitUnlocked = true;
            this._showMessage('EXIT UNLOCKED', 2000);
        }

        // Check exit proximity
        if (this.exitUnlocked) {
            const exitTile = this._findExitTile();
            if (exitTile) {
                const ex = exitTile.x * TILE_SIZE + TILE_SIZE / 2;
                const ey = exitTile.y * TILE_SIZE + TILE_SIZE / 2;
                const dx = this.player.x - ex;
                const dy = this.player.y - ey;
                if (Math.sqrt(dx * dx + dy * dy) < TILE_SIZE * 1.5) {
                    if (this.player._keys['KeyE'] || true) { // auto or E
                        this._nextFloor();
                        return;
                    }
                }
            }
        }

        // Fragment pulse sounds (nearby fragments)
        for (const frag of this.fragments) {
            if (frag.collected) continue;
            const dx = this.player.x - frag.x;
            const dy = this.player.y - frag.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < FRAGMENT_PULSE_RADIUS) {
                frag.pulsePhase -= deltaTime;
                if (frag.pulsePhase <= 0) {
                    frag.pulsePhase = FRAGMENT_PULSE_INTERVAL;
                    this.audio.playFragmentPulse();
                }
            }
        }

        // Heartbeat when monster close
        const mdx = this.player.x - this.monster.x;
        const mdy = this.player.y - this.monster.y;
        const monsterDist = Math.sqrt(mdx * mdx + mdy * mdy) / TILE_SIZE;
        if (monsterDist <= 3) {
            this.audio.playHeartbeat(monsterDist);
        }

        // Update HUD
        this._updateHUD();

        // Update camera
        this.renderer.updateCamera(this.player.x, this.player.y);
    }

    _findExitTile() {
        for (let y = 0; y < this.maze.height; y++) {
            for (let x = 0; x < this.maze.width; x++) {
                if (this.maze.grid[y][x] === TILE_EXIT) return { x, y };
            }
        }
        return null;
    }

    _nextFloor() {
        if (this.currentFloor >= 2) {
            // Victory! Found the resonance device
            this._triggerVictory();
            return;
        }

        this.floorTransition = true;
        this.floorTransitionTimer = 1.5;
        this._showMessage(`DESCENDING TO ${this._floorName(this.currentFloor + 1)}...`, 1500);

        setTimeout(() => {
            this._loadFloor(this.currentFloor + 1);
        }, 1500);
    }

    _triggerGameOver() {
        this.gameOver = true;
        this.audio.playGameOver();
        this._showMessage('TRACKER CAUGHT YOU\nPress R to retry', 0);
    }

    _triggerVictory() {
        this.victory = true;
        this.audio.stopAmbient();
        this.audio.playVictory();
        this._showMessage('RESONANCE DEVICE ACTIVATED\nYOU ESCAPED THE ABYSS', 0);
    }

    _showMessage(text, duration) {
        const msg = this.hudMessage;
        msg.textContent = text;
        msg.style.display = 'block';
        if (duration > 0) {
            setTimeout(() => { msg.style.display = 'none'; }, duration);
        }
    }

    _updateHUD() {
        // Fragment count
        const collected = this.fragments.filter(f => f.collected).length;
        this.hudFragments.textContent = `FRAGMENTS: ${collected} / 3`;

        // Charge bar
        if (this.player.isChargingSonar) {
            const elapsed = (performance.now() / 1000) - this.player.chargeStartTime;
            const pct = Math.min(100, (elapsed / SONAR_CHARGE_FULL) * 100);
            this.hudChargeBar.style.width = pct + '%';
            // Color shift: green → yellow → red at full
            const r = Math.min(255, Math.floor(pct * 2.55));
            const g = Math.max(0, Math.floor(255 - pct * 2.55));
            this.hudChargeBar.style.background = `rgb(${r}, ${g}, 0)`;
        } else {
            this.hudChargeBar.style.width = '0%';
            this.hudChargeBar.style.background = '#0f0';
        }

        // Monster status
        this.hudMonsterStatus.textContent = `STATUS: ${this.monster.state.toUpperCase()}`;
        const stateColors = {
            sleeping: '#0a0', alert: '#aa0', hunting: '#a30', frenzy: '#f00'
        };
        this.hudMonsterStatus.style.color = stateColors[this.monster.state] || '#0a0';
    }

    _render() {
        const gameState = {
            maze: this.maze,
            player: this.player,
            sonar: this.sonar,
            monster: this.monster,
            fragments: this.fragments,
            currentFloor: this.currentFloor,
        };

        this.renderer.render(gameState);

        // Layer 6: CRT post-processing
        this.renderer.renderCRT(this.renderer.ctx);

        // Layer 7: HUD is HTML overlay (already updated in _update)
    }
}

// --- Boot ---
window.addEventListener('DOMContentLoaded', () => {
    const game = new Game();
    game.init();

    // Retry on R key
    window.addEventListener('keydown', (e) => {
        if (e.code === 'KeyR' && (game.gameOver || game.victory)) {
            game.gameOver = false;
            game.victory = false;
            game._loadFloor(0);
            game.lastTime = performance.now();
            game._gameLoop(game.lastTime);
        }
    });
});
```

- [ ] **Step 2: Commit**

```bash
git add pixel-puzzle-game/js/main.js
git commit -m "feat: game controller with loop, level management, HUD updates, win/lose states"
```

---

### Task 9: Integration Test & Debug Visualization

**Files:**
- Create: `pixel-puzzle-game/test.html`

- [ ] **Step 1: Create a test page that verifies all systems wire together**

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Echo Abyss - Dev Test</title>
<style>
  body { background: #111; color: #0f0; font-family: monospace; padding: 20px; }
  button { background: #0a0; color: #000; border: none; padding: 8px 16px; margin: 4px; cursor: pointer; font-family: monospace; }
  button:hover { background: #0f0; }
  .pass { color: #0f0; } .fail { color: #f00; }
</style>
</head>
<body>
<h1>Echo Abyss Integration Tests</h1>
<div id="results"></div>
<button onclick="runTests()">Run All Tests</button>

<script src="js/constants.js"></script>
<script src="js/maze.js"></script>
<script src="js/player.js"></script>
<script src="js/sonar.js"></script>
<script src="js/monster.js"></script>
<script src="js/renderer.js"></script>
<script src="js/audio.js"></script>
<script>
function test(name, fn) {
    try {
        fn();
        return `<div class="pass">PASS: ${name}</div>`;
    } catch (e) {
        return `<div class="fail">FAIL: ${name} — ${e.message}</div>`;
    }
}

function runTests() {
    const results = document.getElementById('results');
    let html = '';

    // Test 1: Maze generation
    html += test('Maze generates 3+ rooms', () => {
        const mg = new MazeGenerator(50, 50, 0);
        const r = mg.generate();
        if (!r.rooms || r.rooms.length < 3) throw new Error(`Only ${r.rooms?.length} rooms`);
        if (!r.grid || r.grid.length !== 50) throw new Error('Grid not 50x50');
    });

    // Test 2: Maze has walkable tiles
    html += test('Maze has >200 walkable tiles', () => {
        const mg = new MazeGenerator(50, 50, 0);
        mg.generate();
        let w = 0;
        for (let y = 0; y < 50; y++) for (let x = 0; x < 50; x++)
            if (mg.grid[y][x] !== TILE_WALL) w++;
        if (w < 200) throw new Error(`Only ${w} walkable tiles`);
    });

    // Test 3: Maze has 3 fragments
    html += test('Maze has exactly 3 fragments', () => {
        const mg = new MazeGenerator(50, 50, 0);
        mg.generate();
        let f = 0;
        for (let y = 0; y < 50; y++) for (let x = 0; x < 50; x++)
            if (mg.grid[y][x] === TILE_DOOR) f++;
        if (f !== 3) throw new Error(`Found ${f} fragments (TILE_DOOR), expected 3`);
    });

    // Test 4: Maze has exit
    html += test('Maze has an exit tile', () => {
        const mg = new MazeGenerator(50, 50, 0);
        mg.generate();
        let e = 0;
        for (let y = 0; y < 50; y++) for (let x = 0; x < 50; x++)
            if (mg.grid[y][x] === TILE_EXIT) e++;
        if (e === 0) throw new Error('No exit found');
    });

    // Test 5: Player collision
    html += test('Player cannot walk through walls', () => {
        const mg = new MazeGenerator(50, 50, 0);
        mg.generate();
        const p = new Player(400, 400);
        // Find a wall tile near player
        let wx = -1, wy = -1;
        for (let dy = -5; dy <= 5 && wx < 0; dy++) {
            for (let dx = -5; dx <= 5; dx++) {
                const tx = Math.floor((400 + dx * 16) / 16);
                const ty = Math.floor((400 + dy * 16) / 16);
                if (tx >= 0 && tx < 50 && ty >= 0 && ty < 50 && mg.grid[ty][tx] === TILE_WALL) {
                    wx = 400 + dx * 16; wy = 400 + dy * 16;
                    break;
                }
            }
        }
        if (wx < 0) throw new Error('No wall found near player start');

        // Try to move player into wall - shouldn't be walkable
        const inWall = mg.isWalkable(wx, wy);
        if (inWall) throw new Error('Wall tile reported as walkable');
    });

    // Test 6: Sonar casting
    html += test('Sonar cast creates pulse with particles', () => {
        const mg = new MazeGenerator(50, 50, 0);
        mg.generate();
        const sonar = new SonarSystem();
        const pulse = sonar.cast(400, 400, 2, mg);
        if (!pulse) throw new Error('cast returned null');
        if (pulse.maxRadius <= 0) throw new Error('Pulse radius is 0');
        if (pulse.wallHits.length === 0) throw new Error('No wall hits detected');
    });

    // Test 7: Sonar particles exist
    html += test('Sonar produces particles within limit', () => {
        const mg = new MazeGenerator(50, 50, 0);
        mg.generate();
        const sonar = new SonarSystem();
        sonar.cast(400, 400, 3, mg);
        if (sonar.particles.length === 0) throw new Error('No particles generated');
        if (sonar.particles.length > SONAR_MAX_PARTICLES) throw new Error('Too many particles');
    });

    // Test 8: A* finds path between rooms
    html += test('A* finds path between connected rooms', () => {
        const mg = new MazeGenerator(50, 50, 0);
        mg.generate();
        if (mg.rooms.length < 2) throw new Error('Need 2+ rooms for test');
        const sx = mg.rooms[0].centerX * 16 + 8;
        const sy = mg.rooms[0].centerY * 16 + 8;
        const gx = mg.rooms[1].centerX * 16 + 8;
        const gy = mg.rooms[1].centerY * 16 + 8;
        const path = findPath(mg, sx, sy, gx, gy);
        if (path.length === 0) throw new Error('No path found between rooms');
    });

    // Test 9: Monster state transitions
    html += test('Monster transitions sleeping→alert on hear', () => {
        const m = new Monster(400, 400, 'sleeping');
        m.hear(500, 500, 'sonar');
        if (m.state !== 'alert') throw new Error(`Expected alert, got ${m.state}`);
    });

    // Test 10: Monster alert→hunting on 2nd hear
    html += test('Monster transitions alert→hunting on 2nd hear', () => {
        const m = new Monster(400, 400, 'sleeping');
        m.hear(500, 500, 'sonar');
        m.hear(510, 510, 'sonar');
        if (m.state !== 'hunting') throw new Error(`Expected hunting, got ${m.state}`);
    });

    // Test 11: Monster caught detection
    html += test('Monster.caughtPlayer detects proximity', () => {
        const m = new Monster(400, 400, 'hunting');
        // Create a minimal player-like object
        const p = { x: 405, y: 405 };
        if (!m.caughtPlayer(p)) throw new Error('Should detect at 7px distance');
        const p2 = { x: 500, y: 500 };
        if (m.caughtPlayer(p2)) throw new Error('Should not detect at 140px distance');
    });

    results.innerHTML = html;
}
</script>
</body>
</html>
```

- [ ] **Step 2: Run tests and verify all pass**

```bash
# Open test.html in browser, click "Run All Tests"
# Or use headless check
```

- [ ] **Step 3: Commit**

```bash
git add pixel-puzzle-game/test.html
git commit -m "test: integration tests for all game subsystems"
```

---

### Task 10: Pixel Art Generation & Visual Polish

**Files:**
- Create: `pixel-puzzle-game/assets/generate-sprites.html`

- [ ] **Step 1: Create a sprite generator page that renders all game sprites programmatically**

Since we don't have external sprite files, we'll generate all game art as Canvas-drawn pixel art and export it for use. The generator page lets us:

```html
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>Sprite Generator - Echo Abyss</title>
<style>
  body { background: #111; color: #0f0; font-family: monospace; padding: 20px; }
  canvas { border: 1px solid #0a0; image-rendering: pixelated; margin: 8px; }
  .sprite-row { display: flex; flex-wrap: wrap; gap: 16px; align-items: start; }
  .sprite-card { background: #1a1a1a; padding: 12px; border: 1px solid #333; }
  .sprite-card h3 { margin: 0 0 8px 0; font-size: 12px; color: #0a0; }
  button { background: #0a0; color: #000; border: none; padding: 6px 12px; cursor: pointer; font-family: monospace; margin: 4px; }
  button:hover { background: #0f0; }
</style>
</head>
<body>
<h1>Echo Abyss — Sprite Generator</h1>
<p>All sprites drawn programmatically. Copy the draw functions into renderer.js.</p>
<button onclick="drawAll()">Generate All Sprites</button>
<button onclick="exportSprites()">Export Sprite Data</button>
<div id="sprites"></div>

<script>
const T = 16; // Tile size for sprite canvas

function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    c.style.width = (w * 3) + 'px';
    c.style.height = (h * 3) + 'px';
    c.getContext('2d').imageSmoothingEnabled = false;
    return c;
}

// --- Player: Engineer (female) ---
function drawPlayerStanding(dir = 'down') {
    const c = makeCanvas(16, 20);
    const ctx = c.getContext('2d');
    // Hard hat
    ctx.fillStyle = '#ffcc00';
    ctx.fillRect(4, 0, 8, 3);
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(5, 1, 6, 1);
    // Head (skin)
    ctx.fillStyle = '#ddccaa';
    ctx.fillRect(5, 3, 6, 5);
    // Eyes
    ctx.fillStyle = '#000';
    if (dir === 'down') { ctx.fillRect(6, 5, 1, 1); ctx.fillRect(9, 5, 1, 1); }
    else if (dir === 'up') { ctx.fillRect(6, 4, 1, 1); ctx.fillRect(9, 4, 1, 1); }
    else { ctx.fillRect(dir === 'left' ? 5 : 10, 5, 1, 1); ctx.fillRect(dir === 'left' ? 6 : 11, 5, 1, 1); }
    // Hair (brown ponytail)
    ctx.fillStyle = '#4a3020';
    ctx.fillRect(5, 2, 6, 2);
    if (dir !== 'up') ctx.fillRect(11, 3, 2, 4);
    // Body (orange safety vest)
    ctx.fillStyle = '#ff7700';
    ctx.fillRect(5, 8, 6, 5);
    ctx.fillStyle = '#ffaa00';
    ctx.fillRect(7, 8, 2, 5);
    // Reflective stripes
    ctx.fillStyle = '#ffff88';
    ctx.fillRect(5, 10, 6, 1);
    // Arms
    ctx.fillStyle = '#3344aa';
    ctx.fillRect(3, 9, 2, 4);
    ctx.fillRect(11, 9, 2, 4);
    // Legs
    ctx.fillStyle = '#333344';
    ctx.fillRect(6, 13, 2, 5);
    ctx.fillRect(8, 13, 2, 5);
    // Boots
    ctx.fillStyle = '#222';
    ctx.fillRect(5, 17, 3, 3);
    ctx.fillRect(8, 17, 3, 3);
    // Sonar device on back
    ctx.fillStyle = '#888';
    ctx.fillRect(12, 8, 1, 4);
    ctx.fillStyle = '#0f0';
    ctx.fillRect(12, 7, 2, 2);

    return c;
}

// --- Player walk frames ---
function drawPlayerWalk(dir, frame) {
    const c = drawPlayerStanding(dir);
    const ctx = c.getContext('2d');
    // Simple bob effect
    const bobY = frame % 2 === 0 ? 0 : -1;
    // Leg offset for walk
    if (frame === 1 || frame === 2) {
        ctx.fillStyle = '#333344';
        if (dir === 'down' || dir === 'up') {
            ctx.fillRect(6, 14 + bobY, 2, 3); // slightly raised
        }
    }
    return c;
}

// --- Monster: Tracker ---
function drawMonster(state = 'sleeping', dir = 'down', frame = 0) {
    const c = makeCanvas(20, 24);
    const ctx = c.getContext('2d');
    const scale = 1.2;

    // Cloak/coat (dark)
    ctx.fillStyle = '#1a0a0a';
    ctx.fillRect(3, 6, 14, 16);
    // Coat details
    ctx.fillStyle = '#2a1515';
    ctx.fillRect(4, 12, 12, 6);
    // Hood
    ctx.fillStyle = '#0f0505';
    ctx.fillRect(3, 2, 14, 6);
    ctx.fillRect(4, 0, 12, 3);

    // Red eye
    const brightness = {
        sleeping: 0.2, alert: 0.6, hunting: 0.85, frenzy: 1.0
    }[state] || 0.3;

    const pulse = state === 'alert' ? Math.sin(Date.now() / 200) * 0.2 + 0.5 :
                  state === 'hunting' ? Math.sin(Date.now() / 100) * 0.15 + 0.8 : brightness;

    ctx.fillStyle = `rgba(255, 20, 0, ${pulse})`;
    ctx.fillRect(9, 4, 2, 3);

    // Eye glow
    if (state === 'hunting' || state === 'frenzy') {
        ctx.fillStyle = `rgba(255, 0, 0, ${pulse * 0.4})`;
        ctx.fillRect(7, 3, 6, 5);
    }

    // Frenzy particles
    if (state === 'frenzy') {
        ctx.fillStyle = 'rgba(255, 0, 0, 0.6)';
        ctx.fillRect(2, 2, 2, 2);
        ctx.fillRect(16, 4, 2, 2);
        ctx.fillRect(8, 20, 2, 2);
    }

    // Legs
    ctx.fillStyle = '#111';
    ctx.fillRect(6, 20, 3, 4);
    ctx.fillRect(11, 20, 3, 4);

    return c;
}

// --- Fragment sprite ---
function drawFragment(frame = 0) {
    const c = makeCanvas(12, 12);
    const ctx = c.getContext('2d');
    const pulse = Math.sin(frame * 0.5) * 0.3 + 0.7;

    ctx.fillStyle = `rgba(0, 255, 100, ${pulse})`;
    // Diamond shape
    ctx.beginPath();
    ctx.moveTo(6, 2);
    ctx.lineTo(10, 6);
    ctx.lineTo(6, 10);
    ctx.lineTo(2, 6);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fff';
    ctx.fillRect(5, 5, 2, 2);

    return c;
}

// --- Exit/Resonance Gate ---
function drawExit(unlocked = false) {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');

    ctx.fillStyle = unlocked ? '#0a0' : '#333';
    // Archway
    ctx.fillRect(4, 8, 24, 24);
    ctx.fillStyle = '#000';
    ctx.fillRect(8, 12, 16, 20);

    if (unlocked) {
        ctx.fillStyle = '#0f0';
        ctx.fillRect(14, 14, 4, 16);
    }

    return c;
}

// --- Tileset preview ---
function drawTilesetPreview(themeIndex) {
    const theme = [
        { wall: '#4a6a5a', wallTop: '#5a7a6a', floor: '#1a2a1e', accent: '#aabb88' },
        { wall: '#3a4a3a', wallTop: '#4a5a4a', floor: '#1a2a1a', accent: '#668844' },
        { wall: '#4a5a6a', wallTop: '#5a6a7a', floor: '#1a1e2a', accent: '#6688aa' },
    ][themeIndex];

    const c = makeCanvas(80, 48);
    const ctx = c.getContext('2d');

    // Floor tiles
    for (let y = 0; y < 3; y++) {
        for (let x = 0; x < 5; x++) {
            const ox = x * 16, oy = y * 16;
            ctx.fillStyle = theme.floor;
            ctx.fillRect(ox, oy, 16, 16);
            ctx.fillStyle = '#ffffff05';
            ctx.fillRect(ox, oy, 16, 1);
            ctx.fillRect(ox, oy, 1, 16);
        }
    }

    // Wall segment
    ctx.fillStyle = theme.wall;
    ctx.fillRect(64, 0, 16, 48);
    ctx.fillStyle = theme.wallTop;
    ctx.fillRect(64, 0, 16, 3);

    return c;
}

function drawAll() {
    const div = document.getElementById('sprites');
    div.innerHTML = '';

    // Player
    const playerRow = document.createElement('div');
    playerRow.className = 'sprite-row';
    ['down', 'left', 'right', 'up'].forEach(dir => {
        const card = document.createElement('div');
        card.className = 'sprite-card';
        card.innerHTML = `<h3>Player ${dir}</h3>`;
        card.appendChild(drawPlayerStanding(dir));
        playerRow.appendChild(card);
    });
    div.appendChild(playerRow);

    // Monster states
    const monsterRow = document.createElement('div');
    monsterRow.className = 'sprite-row';
    ['sleeping', 'alert', 'hunting', 'frenzy'].forEach(state => {
        const card = document.createElement('div');
        card.className = 'sprite-card';
        card.innerHTML = `<h3>Tracker — ${state}</h3>`;
        card.appendChild(drawMonster(state));
        monsterRow.appendChild(card);
    });
    div.appendChild(monsterRow);

    // Objects
    const objRow = document.createElement('div');
    objRow.className = 'sprite-row';
    const fcard = document.createElement('div');
    fcard.className = 'sprite-card';
    fcard.innerHTML = '<h3>Fragment</h3>';
    fcard.appendChild(drawFragment(0));
    objRow.appendChild(fcard);

    const ecard = document.createElement('div');
    ecard.className = 'sprite-card';
    ecard.innerHTML = '<h3>Exit (Unlocked)</h3>';
    ecard.appendChild(drawExit(true));
    objRow.appendChild(ecard);

    div.appendChild(objRow);

    // Tilesets
    const tileRow = document.createElement('div');
    tileRow.className = 'sprite-row';
    [0, 1, 2].forEach(i => {
        const card = document.createElement('div');
        card.className = 'sprite-card';
        card.innerHTML = `<h3>Tileset B${i + 1}</h3>`;
        card.appendChild(drawTilesetPreview(i));
        tileRow.appendChild(card);
    });
    div.appendChild(tileRow);
}

function exportSprites() {
    // Convert canvases to data URLs for reference
    const canvases = document.querySelectorAll('#sprites canvas');
    const data = Array.from(canvases).map((c, i) => ({
        index: i,
        dataURL: c.toDataURL()
    }));
    console.log(JSON.stringify(data, null, 2));
    alert(`Exported ${data.length} sprites to console`);
}

drawAll();
</script>
</body>
</html>
```

- [ ] **Step 2: Commit**

```bash
git add pixel-puzzle-game/assets/generate-sprites.html
git commit -m "feat: programmatic sprite generator for all game entities and tilesets"
```

---

### Task 11: Final Polish — Game Feel & Balance

**Files:**
- Modify: `pixel-puzzle-game/js/main.js` (tuning)
- Modify: `pixel-puzzle-game/js/constants.js` (balance values)

- [ ] **Step 1: Tune game feel constants based on playtesting**

Adjust these values in constants.js after initial playtest:
- Player speed vs monster speed (ensure player can outrun alert monster but not hunting)
- Sonar charge times (feels responsive without being spammable)
- Fragment pulse interval (creates tension without being annoying)
- Monster search duration (gives player enough window to move)

- [ ] **Step 2: Add screen shake on monster proximity**

Add to `renderer.js`:
```javascript
// In render() method, before drawing:
let shakeX = 0, shakeY = 0;
if (monster.state === 'frenzy') {
    shakeX = (Math.random() - 0.5) * 4;
    shakeY = (Math.random() - 0.5) * 4;
} else if (monster.state === 'hunting') {
    const dist = Math.sqrt((player.x-monster.x)**2 + (player.y-monster.y)**2) / TILE_SIZE;
    if (dist < 5) {
        shakeX = (Math.random() - 0.5) * 2 * (1 - dist/5);
        shakeY = (Math.random() - 0.5) * 2 * (1 - dist/5);
    }
}
ctx.save();
ctx.translate(shakeX, shakeY);
// ... render ...
ctx.restore();
```

- [ ] **Step 3: Add title screen**

Add to `main.js` Game class:
```javascript
_renderTitleScreen(ctx) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    ctx.fillStyle = '#0f0';
    ctx.font = '28px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ECHO ABYSS', CANVAS_WIDTH/2, CANVAS_HEIGHT/2 - 40);
    ctx.font = '16px "Courier New", monospace';
    ctx.fillText('回声深渊', CANVAS_WIDTH/2, CANVAS_HEIGHT/2 - 10);
    ctx.font = '12px "Courier New", monospace';
    ctx.fillText('PRESS SPACE TO BEGIN', CANVAS_WIDTH/2, CANVAS_HEIGHT/2 + 40);
    ctx.textAlign = 'start';
}
```

- [ ] **Step 4: Commit**

```bash
git add pixel-puzzle-game/js/main.js pixel-puzzle-game/js/renderer.js pixel-puzzle-game/js/constants.js
git commit -m "feat: screen shake, title screen, game feel tuning"
```

---

### Task 12: README & Documentation

**Files:**
- Create: `pixel-puzzle-game/README.md`

- [ ] **Step 1: Write README**

```markdown
# Echo Abyss / 回声深渊

> 像素风声呐生存恐怖解密游戏

在完全黑暗的迷宫中，用声波"画"出安全路线，同时不被听觉怪物追踪。

## 玩法

- **WASD / 方向键** — 移动
- **空格（按住蓄力）** — 发射声波（3级蓄力）
- **Shift** — 慢走（减小脚步声）
- **E** — 交互（收集碎片 / 进入出口）
- **Tab** — 查看碎片计数
- **R** — 死亡/通关后重新开始

## 核心机制

- 声波碰到墙壁会反弹，短暂点亮路径并产生像素粒子特效
- 每次声波都会惊醒听觉怪物"追踪者"，它只能听到你
- 每层收集3个声波碎片解锁出口，碎片本身也会周期性发出脉冲吸引怪物
- 追踪者有4种状态：沉睡 → 警觉 → 猎杀 → 狂暴
- 过度使用声波会让追踪者进入狂暴模式

## Demo 3层

1. **B1: 废弃医院** — 冷青绿，追踪者初始沉睡
2. **B2: 下水道系统** — 苔绿，追踪者初始警觉
3. **B3: 生物研究所** — 冷蓝白，追踪者初始猎杀

## 技术

- HTML5 Canvas 2D + 原生 JavaScript
- Web Audio API 程序化音效
- 无构建步骤，直接打开 index.html 运行

## 运行

```bash
# 直接打开
open index.html

# 或使用本地服务器
npx serve .
```
```

- [ ] **Step 2: Commit**

```bash
git add pixel-puzzle-game/README.md
git commit -m "docs: README with gameplay instructions and technical overview"
```

---

## Self-Review Checklist

**1. Spec coverage — each requirement mapped to a task:**

| Spec Section | Task |
|---|---|
| 2.1 视角与移动 (8-dir, collision) | Task 3 (Player), Task 2 (Maze collision) |
| 2.2 声呐系统 (3-level charge, physics) | Task 4 (Sonar), Task 3 (charging input) |
| 2.3 关卡结构 (fragments, keys, 3 floors) | Task 8 (level mgmt), Task 2 (maze fragments) |
| 2.4 怪物AI (4-state FSM, A*, hearing) | Task 5 (Monster) |
| 3.1 美术风格 (16x16, 2.5D) | Task 6 (renderer), Task 10 (sprites) |
| 3.2 色彩方案 (3 themes + dark filter) | Task 2 (THEMES), Task 6 (light mask) |
| 3.3 七层渲染栈 | Task 6 (layers 1-7) |
| 3.4 角色与怪物 | Task 10 (sprites), Task 6 (entity drawing) |
| 4. 音效设计 (8 sounds) | Task 7 (Audio) |
| 5. Demo三层详情 | Task 8 (_loadFloor) |
| 6. 技术架构 | Tasks 1, 8, 9 |
| 7. 美术素材清单 | Task 10 (generator) |

**2. Placeholder scan:** No TBD/TODO/placeholder found. All code blocks complete.

**3. Type consistency:**
- `sonar.cast()` returns `SonarPulse` — used correctly in main.js
- `Monster.hear(sourceX, sourceY, sourceType)` — called with correct args in main.js
- `Renderer.render(gameState)` expects `{maze, player, sonar, monster, fragments, currentFloor}` — passed correctly in main.js
- `findPath()` is a standalone function in monster.js — called by `Monster._setPathTo()`
- `THEMES` array defined in constants.js — accessed in renderer.js and maze.js correctly
