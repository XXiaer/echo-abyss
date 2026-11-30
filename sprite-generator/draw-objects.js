// draw-objects.js — Fragment crystals, exit gates, particles, CRT texture
'use strict';

const PixelBuffer = require('./pixel-buffer');
const P = require('./palette');

function px(buf, x, y, c) { if (buf.inBounds(x, y)) buf.pset(x, y, c); }

// ============================================================
// FRAGMENT — Pulsing green crystal (16×16, 4 frames)
// ============================================================
function drawFragment(frame) {
    const buf = new PixelBuffer(16, 16);
    const F = P.fragment;
    const pulse = 0.4 + 0.6 * Math.sin((frame / 4) * Math.PI * 2); // 0.4→1.0

    // Crystal diamond shape
    const cx = 8, cy = 8;
    const r = 5 + pulse * 2; // size pulses

    // Diamond fill
    for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
            if (Math.abs(dx) + Math.abs(dy) <= r) {
                const brightness = (r - Math.abs(dx) - Math.abs(dy)) / r;
                const color = P.blend(F.crystal[3], F.crystal[1], brightness);
                const alpha = Math.floor(180 + pulse * 75);
                px(buf, cx + dx, cy + dy, { r: color.r, g: color.g, b: color.b, a: alpha });
            }
        }
    }

    // Core (bright center)
    px(buf, cx, cy, { r: F.core.r, g: F.core.g, b: F.core.b, a: Math.floor(200 + pulse * 55) });
    px(buf, cx - 1, cy, { r: F.glow[0].r, g: F.glow[0].g, b: F.glow[0].b, a: Math.floor(180 + pulse * 75) });
    px(buf, cx + 1, cy, { r: F.glow[0].r, g: F.glow[0].g, b: F.glow[0].b, a: Math.floor(180 + pulse * 75) });
    px(buf, cx, cy - 1, { r: F.glow[0].r, g: F.glow[0].g, b: F.glow[0].b, a: Math.floor(180 + pulse * 75) });
    px(buf, cx, cy + 1, { r: F.glow[0].r, g: F.glow[0].g, b: F.glow[0].b, a: Math.floor(180 + pulse * 75) });

    // Outer glow
    for (let angle = 0; angle < Math.PI * 2; angle += 0.3) {
        const gx = Math.round(cx + Math.cos(angle) * (r + 1));
        const gy = Math.round(cy + Math.sin(angle) * (r + 1));
        px(buf, gx, gy, { r: F.glow[2].r, g: F.glow[2].g, b: F.glow[2].b, a: Math.floor(60 + pulse * 60) });
    }

    // Outline (clean diamond edges)
    for (let angle = 0; angle < Math.PI * 2; angle += 0.15) {
        const ex = Math.round(cx + Math.cos(angle) * r);
        const ey = Math.round(cy + Math.sin(angle) * r);
        px(buf, ex, ey, { r: F.crystal[0].r, g: F.crystal[0].g, b: F.crystal[0].b, a: Math.floor(100 + pulse * 80) });
    }

    return buf;
}

// ============================================================
// EXIT GATE — Locked and Unlocked (32×32, 2 frames)
// ============================================================
function drawExitGate(unlocked) {
    const buf = new PixelBuffer(32, 32);
    const EX = P.exit;

    // Arch frame
    const frameColor = EX.frame[2];
    const shadowColor = EX.frame[0];

    // Pillars (left and right)
    buf.fillRect(4, 6, 4, 26, frameColor);
    buf.fillRect(24, 6, 4, 26, frameColor);
    // Pillar edges
    buf.vline(4, 6, 26, EX.frame[3]);  // left highlight
    buf.vline(8, 6, 26, shadowColor);   // inner shadow left
    buf.vline(24, 6, 26, EX.frame[3]);  // right highlight outer
    buf.vline(28, 6, 26, shadowColor);  // right shadow
    // Arch top (curved)
    buf.fillRect(4, 2, 24, 5, frameColor);
    buf.fillRect(4, 2, 24, 1, EX.frame[3]);
    buf.fillRect(4, 6, 24, 1, EX.frame[3]);
    // Arch curve
    buf.fillRect(6, 0, 20, 3, frameColor);
    buf.fillRect(8, 0, 16, 1, EX.frame[3]);
    px(buf, 4, 1, frameColor); px(buf, 5, 1, frameColor);
    px(buf, 26, 1, frameColor); px(buf, 27, 1, frameColor);
    // Arch inner edge
    buf.fillRect(5, 1, 2, 4, shadowColor);
    buf.fillRect(25, 1, 2, 4, shadowColor);

    // Doorway (dark interior)
    buf.fillRect(8, 7, 16, 24, { r: 5, g: 5, b: 5, a: 255 });

    // Gate glow (locked = red, unlocked = green)
    const glowColor = unlocked ? EX.unlocked : EX.locked;
    const brightGlow = unlocked ? { r: 20, g: 180, b: 40, a: 180 } : { r: 180, g: 20, b: 20, a: 180 };

    // Vertical bars / energy field — drawn below in the conditional blocks
    if (!unlocked) {
        // Locked: red bars blocking passage
        for (let bx = 9; bx < 24; bx += 5) {
            buf.fillRect(bx, 8, 2, 20, glowColor);
            buf.fillRect(bx, 8, 1, 20, { r: 255, g: 40, b: 20, a: 200 }); // bright edge
        }
        // Lock rune/symbol in center
        buf.fillRect(13, 16, 6, 6, glowColor);
        buf.fillRect(14, 17, 4, 4, { r: 255, g: 60, b: 40, a: 220 });
        // Cross
        buf.hline(14, 18, 4, { r: 0, g: 0, b: 0, a: 180 });
        buf.vline(15, 17, 4, { r: 0, g: 0, b: 0, a: 180 });
    } else {
        // Unlocked: green glow, open archway with resonance waves
        buf.fillRect(9, 14, 14, 1, brightGlow);
        buf.fillRect(10, 16, 12, 1, brightGlow);
        buf.fillRect(11, 18, 10, 1, brightGlow);
        // Resonance symbol (circle + dot)
        buf.circle(16, 16, 4, { r: 30, g: 220, b: 60, a: 200 }, false);
        buf.circle(16, 16, 1, { r: 50, g: 255, b: 80, a: 220 }, true);
        // Floor glow
        for (let y = 22; y < 30; y++) {
            for (let x = 9; x < 24; x++) {
                if ((x + y) % 3 === 0) {
                    px(buf, x, y, { r: 20, g: 160, b: 40, a: 30 + Math.floor(Math.random() * 40) });
                }
            }
        }
    }

    return buf;
}

// ============================================================
// SONAR PARTICLE (4×4)
// ============================================================
function drawSonarParticle() {
    const buf = new PixelBuffer(4, 4);
    const core = { r: 0, g: 255, b: 80, a: 255 };
    buf.fillRect(1, 1, 2, 2, core);
    buf.pset(0, 1, { r: 0, g: 200, b: 60, a: 180 });
    buf.pset(3, 1, { r: 0, g: 200, b: 60, a: 180 });
    buf.pset(1, 0, { r: 0, g: 200, b: 60, a: 180 });
    buf.pset(2, 0, { r: 0, g: 200, b: 60, a: 180 });
    buf.pset(1, 3, { r: 0, g: 200, b: 60, a: 180 });
    buf.pset(2, 3, { r: 0, g: 200, b: 60, a: 180 });
    return buf;
}

// ============================================================
// WALL HIT SPARK (4×4, 2 frames)
// ============================================================
function drawWallSpark(frame) {
    const buf = new PixelBuffer(4, 4);
    const alpha = frame === 0 ? 255 : 120;
    buf.pset(1, 1, { r: 100, g: 255, b: 120, a: alpha });
    buf.pset(2, 1, { r: 100, g: 255, b: 120, a: alpha });
    buf.pset(1, 2, { r: 150, g: 255, b: 160, a: alpha });
    buf.pset(2, 2, { r: 200, g: 255, b: 200, a: Math.min(255, alpha + 55) });
    return buf;
}

// ============================================================
// CRT SCANLINE TEXTURE (640×2)
// ============================================================
function drawCRTSscanline() {
    const buf = new PixelBuffer(640, 2);
    // Row 0: dark line, Row 1: slightly less dark
    buf.fillRect(0, 0, 640, 1, { r: 0, g: 0, b: 0, a: Math.round(255 * 0.08) });
    buf.fillRect(0, 1, 640, 1, { r: 0, g: 0, b: 0, a: Math.round(255 * 0.04) });
    return buf;
}

// ============================================================
// BUILD SPRITESHEETS
// ============================================================
function buildFragmentSheet() {
    const FW = 16, FH = 16;
    const sheet = new PixelBuffer(FW * 4, FH);
    for (let f = 0; f < 4; f++) {
        const sprite = drawFragment(f);
        sheet.blit(sprite, f * FW, 0);
    }
    return sheet;
}

function buildObjectsSheet() {
    const sheet = new PixelBuffer(128, 64);
    // Row 0: exit locked, exit unlocked, particle, spark0, spark1
    sheet.blit(drawExitGate(false), 0, 0);
    sheet.blit(drawExitGate(true), 32, 0);
    sheet.blit(drawSonarParticle(), 64, 4);
    sheet.blit(drawWallSpark(0), 72, 4);
    sheet.blit(drawWallSpark(1), 80, 4);
    return sheet;
}

module.exports = { drawFragment, drawExitGate, drawSonarParticle, drawWallSpark, drawCRTSscanline, buildFragmentSheet, buildObjectsSheet };
