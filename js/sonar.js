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
