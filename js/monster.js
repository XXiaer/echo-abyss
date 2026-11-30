// js/monster.js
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

// --- Monster class with state machine ---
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
            break;
        case 'alert':
            this.stateTimer = MONSTER_ALERT_SEARCH_TIME;
            if (this.consecutiveHears >= 2) {
                this.state = 'hunting';
                this.stateTimer = MONSTER_HUNT_DURATION;
            }
            break;
        case 'hunting':
            this.stateTimer = MONSTER_HUNT_DURATION;
            if (this.consecutiveHears >= MONSTER_FRENZY_THRESHOLD) {
                this.state = 'frenzy';
                this.stateTimer = MONSTER_FRENZY_DURATION;
            }
            break;
        case 'frenzy':
            this.stateTimer = MONSTER_FRENZY_DURATION;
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
        if ((this.state === 'hunting' || this.state === 'frenzy') && this.lastHeardPosition) {
            const predictTime = this.state === 'frenzy' ? 0.3 : 1.5;
            const predX = player.x + this.lastPlayerVelocity.x * predictTime;
            const predY = player.y + this.lastPlayerVelocity.y * predictTime;
            this._setPathTo(predX, predY, maze);
        } else if (this.lastHeardPosition && this.state !== 'sleeping') {
            // Set path to last heard position on state entry
            this._setPathTo(this.lastHeardPosition.x, this.lastHeardPosition.y, maze);
        }

        // In alert with no path, do random search around last heard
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
                        // Will recalculate next frame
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

        // Decay consecutive hears over time in sleeping state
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
