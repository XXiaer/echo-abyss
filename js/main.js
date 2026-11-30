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
        this.fragments = [];
        this.exitUnlocked = false;
        this.gameOver = false;
        this.victory = false;
        this.floorTransition = false;
        this.floorTransitionTimer = 0;
        this.started = false; // title screen flag

        // Timing
        this.lastTime = 0;
        this.monsterFootstepTimer = 0;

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
        // Start game on first keypress from title screen
        if (!this.started && e.code === 'Space') {
            this.started = true;
            this._loadFloor(0);
            return;
        }
        if (!this.started) return;

        this.player.handleKeyDown(e);
    }

    _onKeyUp(e) {
        if (!this.started) return;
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
        const deltaTime = Math.min(0.1, (timestamp - this.lastTime) / 1000);
        this.lastTime = timestamp;

        if (this.started && !this.gameOver && !this.victory) {
            this._update(deltaTime);
        }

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

            // Play wall echoes
            for (const hit of pulse.wallHits) {
                this.audio.playWallEcho(0);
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

        // Check if monster caught player
        if (this.monster.caughtPlayer(this.player)) {
            this._triggerGameOver();
            return;
        }

        // Check fragment collection (auto-collect when very close)
        for (const frag of this.fragments) {
            if (frag.collected) continue;
            const dx = this.player.x - frag.x;
            const dy = this.player.y - frag.y;
            if (Math.sqrt(dx * dx + dy * dy) < TILE_SIZE * 1.2) {
                frag.collected = true;
                this.player.fragments++;
                this.audio.playFragmentCollect();
                this.monster.hear(frag.x, frag.y, 'fragment');

                // Clear tile marker
                const tx = Math.floor(frag.x / TILE_SIZE);
                const ty = Math.floor(frag.y / TILE_SIZE);
                this.maze.grid[ty][tx] = TILE_FLOOR;
            }
        }

        // Check if all fragments collected -> unlock exit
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
                    this._nextFloor();
                    return;
                }
            }
        }

        // Fragment pulse sounds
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
        this._showMessage('TRACKER CAUGHT YOU\n\nPress R to retry', 0);
    }

    _triggerVictory() {
        this.victory = true;
        this.audio.stopAmbient();
        this.audio.playVictory();
        this._showMessage('RESONANCE DEVICE ACTIVATED\n\nYOU ESCAPED THE ABYSS\n\nPress R to play again', 0);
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
        const ctx = this.renderer.ctx;

        if (!this.started) {
            // Title screen
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
            ctx.fillStyle = '#0f0';
            ctx.font = '28px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.fillText('ECHO ABYSS', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 50);
            ctx.font = '16px "Courier New", monospace';
            ctx.fillText('回声深渊', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 15);

            // Animated subtitle
            const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 800);
            ctx.fillStyle = `rgba(0, 255, 0, ${0.4 + pulse * 0.6})`;
            ctx.font = '12px "Courier New", monospace';
            ctx.fillText('PRESS SPACE TO BEGIN', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 30);

            ctx.font = '10px "Courier New", monospace';
            ctx.fillStyle = 'rgba(0, 180, 0, 0.7)';
            ctx.fillText('WASD: Move  |  SPACE: Sonar  |  SHIFT: Sneak  |  E: Interact', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 55);
            ctx.textAlign = 'start';
            return;
        }

        const gameState = {
            maze: this.maze,
            player: this.player,
            sonar: this.sonar,
            monster: this.monster,
            fragments: this.fragments,
            currentFloor: this.currentFloor,
        };

        this.renderer.render(gameState);
        this.renderer.renderCRT(ctx);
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
        }
    });
});
