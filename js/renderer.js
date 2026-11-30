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
        this.camX = Math.max(0, Math.min(MAZE_WIDTH * TILE_SIZE - CANVAS_WIDTH, this.camX));
        this.camY = Math.max(0, Math.min(MAZE_HEIGHT * TILE_SIZE - CANVAS_HEIGHT, this.camY));
    }

    setTheme(themeIndex) {
        this.themeColors = THEMES[themeIndex] || THEMES[0];
    }

    wx(x) { return Math.floor(x - this.camX); }
    wy(y) { return Math.floor(y - this.camY); }

    render(gameState) {
        const { maze, player, sonar, monster, fragments, currentFloor } = gameState;
        const ctx = this.ctx;

        // Clear main canvas
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // --- Layer 1: Map ---
        this._renderMap(maze);

        // --- Layer 2-4: Darkness + Sonar + Afterglow (composited) ---
        this._renderLightMask(maze, player, sonar, fragments);

        // Composite to main canvas
        ctx.drawImage(this.mapCanvas, 0, 0);
        ctx.drawImage(this.lightCanvas, 0, 0);

        // --- Layer 5: Entities ---
        this._renderEntitiesDirect(ctx, player, monster, fragments);

        // --- Layer 3 supplement: Sonar particles ---
        this._renderSonarParticles(ctx, sonar);
    }

    _renderMap(maze) {
        const mc = this.mapCtx;
        const theme = this.themeColors;
        mc.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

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
                    mc.fillStyle = theme.wallTop;
                    mc.fillRect(sx, sy, TILE_SIZE, 3);
                    mc.fillStyle = 'rgba(0,0,0,0.2)';
                    mc.fillRect(sx, sy + TILE_SIZE - 2, TILE_SIZE, 2);

                    if ((tx + ty) % 3 === 0) {
                        mc.fillStyle = 'rgba(0,0,0,0.1)';
                        mc.fillRect(sx, sy + TILE_SIZE/2, TILE_SIZE, 1);
                    }
                } else {
                    mc.fillStyle = theme.floor;
                    mc.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
                    mc.fillStyle = 'rgba(255,255,255,0.03)';
                    mc.fillRect(sx, sy, TILE_SIZE, 1);
                    mc.fillRect(sx, sy, 1, TILE_SIZE);

                    // Exit marker
                    if (maze.grid[ty][tx] === TILE_EXIT) {
                        mc.fillStyle = theme.accent;
                        mc.fillRect(sx + 2, sy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
                        mc.fillStyle = theme.light;
                        mc.fillRect(sx + 4, sy + 4, TILE_SIZE - 8, TILE_SIZE - 8);
                    }
                }
            }
        }
    }

    _renderLightMask(maze, player, sonar, fragments) {
        const lc = this.lightCtx;
        lc.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Full darkness
        lc.fillStyle = '#000';
        lc.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        // Cut holes for sonar
        lc.globalCompositeOperation = 'destination-out';

        const pulses = sonar.getActivePulses();
        for (const pulse of pulses) {
            const sx = this.wx(pulse.x);
            const sy = this.wy(pulse.y);
            const r = Math.max(1, pulse.currentRadius);
            const alpha = pulse.alpha;

            const gradient = lc.createRadialGradient(sx, sy, r * 0.85, sx, sy, r);
            gradient.addColorStop(0, `rgba(0,0,0,${alpha})`);
            gradient.addColorStop(0.85, `rgba(0,0,0,${alpha * 0.7})`);
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            lc.fillStyle = gradient;
            lc.fillRect(sx - r, sy - r, r * 2, r * 2);
        }

        // Fragment pulses
        for (const frag of fragments) {
            if (frag.collected) continue;
            const fx = this.wx(frag.x);
            const fy = this.wy(frag.y);
            const pulsePhase = ((Date.now() / 1000) % FRAGMENT_PULSE_INTERVAL) / FRAGMENT_PULSE_INTERVAL;
            const pulseAlpha = pulsePhase < 0.5 ? pulsePhase * 2 : (1 - pulsePhase) * 2;
            const r = FRAGMENT_PULSE_RADIUS * (0.3 + pulseAlpha * 0.7);

            const gradient = lc.createRadialGradient(fx, fy, r * 0.5, fx, fy, r);
            gradient.addColorStop(0, 'rgba(0,0,0,0.25)');
            gradient.addColorStop(1, 'rgba(0,0,0,0)');
            lc.fillStyle = gradient;
            lc.fillRect(fx - r, fy - r, r * 2, r * 2);
        }

        // Player personal glow
        const px = this.wx(player.x);
        const py = this.wy(player.y);
        const playerGlow = lc.createRadialGradient(px, py, 0, px, py, TILE_SIZE);
        playerGlow.addColorStop(0, 'rgba(0,0,0,0.12)');
        playerGlow.addColorStop(1, 'rgba(0,0,0,0)');
        lc.fillStyle = playerGlow;
        lc.fillRect(px - TILE_SIZE, py - TILE_SIZE, TILE_SIZE * 2, TILE_SIZE * 2);

        lc.globalCompositeOperation = 'source-over';
    }

    _renderSonarParticles(ctx, sonar) {
        for (const p of sonar.particles) {
            const sx = this.wx(p.x);
            const sy = this.wy(p.y);
            if (sx < -4 || sx > CANVAS_WIDTH + 4 || sy < -4 || sy > CANVAS_HEIGHT + 4) continue;

            ctx.fillStyle = `rgba(0, 255, 80, ${p.alpha * 0.8})`;
            ctx.fillRect(sx, sy, p.size, p.size);
        }
    }

    _renderEntitiesDirect(ctx, player, monster, fragments) {
        // Fragments
        const theme = this.themeColors;
        for (const frag of fragments) {
            if (frag.collected) continue;
            const fx = this.wx(frag.x);
            const fy = this.wy(frag.y);

            const pulsePhase = ((Date.now() / 1000) % FRAGMENT_PULSE_INTERVAL) / FRAGMENT_PULSE_INTERVAL;
            const pulse = 0.5 + 0.5 * Math.sin(pulsePhase * Math.PI * 2);

            ctx.save();
            ctx.translate(fx, fy);
            ctx.fillStyle = `rgba(100, 255, 100, ${0.4 + pulse * 0.6})`;
            ctx.beginPath();
            ctx.moveTo(0, -6);
            ctx.lineTo(5, 0);
            ctx.lineTo(0, 6);
            ctx.lineTo(-5, 0);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#0f0';
            ctx.fillRect(-1, -1, 3, 3);
            ctx.restore();
        }

        // Monster
        const mx = this.wx(monster.x);
        const my = this.wy(monster.y);
        if (mx > -30 && mx < CANVAS_WIDTH + 30 && my > -30 && my < CANVAS_HEIGHT + 30) {
            this._drawMonster(ctx, mx, my, monster);
        }

        // Player
        const px = this.wx(player.x);
        const py = this.wy(player.y);
        this._drawPlayer(ctx, px, py, player);
    }

    _drawPlayer(ctx, x, y, player) {
        ctx.save();
        ctx.translate(x, y);

        // Body glow
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 14);
        glow.addColorStop(0, 'rgba(0, 255, 0, 0.25)');
        glow.addColorStop(1, 'rgba(0, 255, 0, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(-14, -14, 28, 28);

        // Body (orange vest)
        ctx.fillStyle = '#ff8800';
        ctx.fillRect(-4, -6, 8, 12);
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(-3, -5, 6, 3);
        // Head
        ctx.fillStyle = '#ddccaa';
        ctx.fillRect(-3, -10, 6, 6);
        // Hard hat
        ctx.fillStyle = '#ffcc00';
        ctx.fillRect(-4, -11, 8, 3);
        ctx.fillStyle = '#ffaa00';
        ctx.fillRect(-2, -12, 4, 1);
        // Eyes
        ctx.fillStyle = '#000';
        if (player.dir === 'down') { ctx.fillRect(-2, -8, 1, 1); ctx.fillRect(2, -8, 1, 1); }
        else if (player.dir === 'up') { ctx.fillRect(-3, -8, 1, 1); ctx.fillRect(3, -8, 1, 1); }
        else if (player.dir === 'left') { ctx.fillRect(-3, -8, 1, 1); ctx.fillRect(0, -8, 1, 1); }
        else { ctx.fillRect(0, -8, 1, 1); ctx.fillRect(3, -8, 1, 1); }
        // Arms
        ctx.fillStyle = '#3344aa';
        ctx.fillRect(-6, -5, 2, 4);
        ctx.fillRect(4, -5, 2, 4);
        // Legs
        ctx.fillStyle = '#333344';
        ctx.fillRect(-3, 5, 2, 5);
        ctx.fillRect(1, 5, 2, 5);
        // Boots
        ctx.fillStyle = '#222';
        ctx.fillRect(-4, 9, 3, 3);
        ctx.fillRect(1, 9, 3, 3);
        // Sonar device
        ctx.fillStyle = '#888';
        ctx.fillRect(5, -5, 1, 4);
        ctx.fillStyle = '#0f0';
        ctx.fillRect(5, -6, 2, 2);
        // Hair
        ctx.fillStyle = '#4a3020';
        if (player.dir === 'up') {
            ctx.fillRect(-3, -12, 6, 3);
            ctx.fillRect(-2, -14, 4, 2);
        } else {
            ctx.fillRect(-3, -12, 6, 2);
        }

        // Charge indicator ring
        if (player.isChargingSonar) {
            const elapsed = (performance.now() / 1000) - player.chargeStartTime;
            const chargePct = Math.min(1, elapsed / SONAR_CHARGE_FULL);
            ctx.strokeStyle = `rgba(0, 255, 0, ${0.3 + chargePct * 0.7})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(0, 0, 9 + chargePct * 5, 0, Math.PI * 2 * chargePct);
            ctx.stroke();
        }

        ctx.restore();
    }

    _drawMonster(ctx, x, y, monster) {
        ctx.save();
        ctx.translate(x, y);

        const scale = 1.3;

        // Body (dark coat)
        ctx.fillStyle = '#2a1a1a';
        ctx.fillRect(-6 * scale, -8 * scale, 12 * scale, 16 * scale);
        ctx.fillStyle = '#1a0a0a';
        ctx.fillRect(-5 * scale, -12 * scale, 10 * scale, 6 * scale);

        // Red eye
        let eyeBrightness;
        switch (monster.state) {
        case 'sleeping': eyeBrightness = 0.15; break;
        case 'alert': eyeBrightness = 0.5 + 0.3 * Math.sin(Date.now() / 200); break;
        case 'hunting': eyeBrightness = 0.8 + 0.2 * Math.sin(Date.now() / 100); break;
        case 'frenzy': eyeBrightness = 1.0; break;
        default: eyeBrightness = 0.3;
        }
        ctx.fillStyle = `rgba(255, 30, 0, ${eyeBrightness})`;
        ctx.fillRect(-2, -11 * scale, 4, 4);

        // Eye glow in hunting/frenzy
        if (monster.state === 'hunting' || monster.state === 'frenzy') {
            const eyeGlow = ctx.createRadialGradient(0, -9 * scale, 1, 0, -9 * scale, 10);
            eyeGlow.addColorStop(0, `rgba(255, 0, 0, ${eyeBrightness * 0.5})`);
            eyeGlow.addColorStop(1, 'rgba(255, 0, 0, 0)');
            ctx.fillStyle = eyeGlow;
            ctx.fillRect(-10, -19 * scale, 20, 20);
        }

        // Hood details
        ctx.fillStyle = '#0f0505';
        ctx.fillRect(-4 * scale, -14 * scale, 8 * scale, 3 * scale);

        // Frenzy particles
        if (monster.state === 'frenzy') {
            for (let i = 0; i < 4; i++) {
                const angle = (Date.now() / 100 + i * 1.57) % (Math.PI * 2);
                const dist = 16;
                const px = Math.cos(angle) * dist;
                const py = Math.sin(angle) * dist;
                ctx.fillStyle = 'rgba(255, 0, 0, 0.5)';
                ctx.fillRect(px, py, 2, 2);
            }
        }

        // Legs
        ctx.fillStyle = '#111';
        ctx.fillRect(-5, 6, 4, 6);
        ctx.fillRect(1, 6, 4, 6);

        ctx.restore();
    }

    // --- CRT Post-Processing ---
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

        // Green tint
        ctx.fillStyle = 'rgba(0, 30, 0, 0.04)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
}
