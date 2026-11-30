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
