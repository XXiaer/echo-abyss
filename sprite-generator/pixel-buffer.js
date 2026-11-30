// pixel-buffer.js — Pure JavaScript pixel buffer (no canvas dependency needed)
// Renders pixel art to raw RGBA buffers, exports via pngjs
'use strict';

class PixelBuffer {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.data = new Uint8ClampedArray(width * height * 4);
        // Initialize transparent
        for (let i = 0; i < this.data.length; i += 4) {
            this.data[i + 3] = 0; // alpha=0 (transparent)
        }
    }

    // Get pixel index
    idx(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return -1;
        return (y * this.width + x) * 4;
    }

    // Check if coordinates are within bounds
    inBounds(x, y) {
        return x >= 0 && x < this.width && y >= 0 && y < this.height;
    }

    // Set a single pixel
    pset(x, y, color) {
        const i = this.idx(x, y);
        if (i < 0) return;
        this.data[i] = color.r;
        this.data[i + 1] = color.g;
        this.data[i + 2] = color.b;
        this.data[i + 3] = color.a !== undefined ? color.a : 255;
    }

    // Get a pixel color
    pget(x, y) {
        const i = this.idx(x, y);
        if (i < 0) return null;
        return {
            r: this.data[i],
            g: this.data[i + 1],
            b: this.data[i + 2],
            a: this.data[i + 3],
        };
    }

    // Fill a rectangle
    fillRect(x, y, w, h, color) {
        for (let dy = 0; dy < h; dy++) {
            for (let dx = 0; dx < w; dx++) {
                this.pset(x + dx, y + dy, color);
            }
        }
    }

    // Draw horizontal line
    hline(x, y, len, color) {
        for (let dx = 0; dx < len; dx++) {
            this.pset(x + dx, y, color);
        }
    }

    // Draw vertical line
    vline(x, y, len, color) {
        for (let dy = 0; dy < len; dy++) {
            this.pset(x, y + dy, color);
        }
    }

    // Draw a circle outline (Bresenham-ish, simplified)
    circle(x, y, r, color, fill = false) {
        for (let dy = -r; dy <= r; dy++) {
            for (let dx = -r; dx <= r; dx++) {
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (fill) {
                    if (dist <= r) this.pset(x + dx, y + dy, color);
                } else {
                    if (dist >= r - 1 && dist <= r + 0.5) this.pset(x + dx, y + dy, color);
                }
            }
        }
    }

    // Fill entire buffer with a color
    fill(color) {
        for (let i = 0; i < this.data.length; i += 4) {
            this.data[i] = color.r;
            this.data[i + 1] = color.g;
            this.data[i + 2] = color.b;
            this.data[i + 3] = color.a !== undefined ? color.a : 255;
        }
    }

    // Copy from another PixelBuffer at offset (blit)
    blit(src, dstX, dstY) {
        for (let y = 0; y < src.height; y++) {
            for (let x = 0; x < src.width; x++) {
                const si = src.idx(x, y);
                if (src.data[si + 3] > 0) { // alpha-blend if source has opacity
                    this.pset(dstX + x, dstY + y, {
                        r: src.data[si],
                        g: src.data[si + 1],
                        b: src.data[si + 2],
                        a: src.data[si + 3],
                    });
                }
            }
        }
    }

    // Clear to transparent
    clear() {
        for (let i = 0; i < this.data.length; i += 4) {
            this.data[i] = this.data[i + 1] = this.data[i + 2] = 0;
            this.data[i + 3] = 0;
        }
    }

    // Convert to PNG buffer using pngjs
    toPNG() {
        const { PNG } = require('pngjs');
        const png = new PNG({ width: this.width, height: this.height });
        // Copy data
        for (let i = 0; i < this.data.length; i++) {
            png.data[i] = this.data[i];
        }
        return PNG.sync.write(png);
    }

    // Save to file
    save(path) {
        const fs = require('fs');
        fs.writeFileSync(path, this.toPNG());
        console.log(`  Saved: ${path} (${this.width}×${this.height})`);
    }
}

module.exports = PixelBuffer;
