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
