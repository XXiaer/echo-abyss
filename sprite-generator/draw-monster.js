// draw-monster.js — Tracker monster sprite generator
// 40×40 sprites, 4 directions, 4 states (sleeping/alert/hunting/frenzy)
'use strict';

const PixelBuffer = require('./pixel-buffer');
const M = require('./palette').monster;

const OL = M.outline;
const CT = M.coat;
const HD = M.hood;
const EY = M.eye;
const EG = M.eye_glow;
const LG = M.leg;
const PT = M.particle;
const FD = M.fade;

function px(buf, x, y, c) { if (buf.inBounds(x, y)) buf.pset(x, y, c); }

// ============================================================
// MONSTER — SLEEPING (hunched, dim eye)
// ============================================================
function drawMonsterSleeping() {
    const buf = new PixelBuffer(40, 40);

    // In sleeping state, the monster is more compressed vertically (hunched)
    // Head/hood lowered, coat pooled around feet

    // ---- HOOD (rows 0-10) ----
    // Hood is pulled low, almost covering the eye entirely
    buf.fillRect(10, 0, 20, 1, OL);        // hood top outline
    buf.fillRect(8, 1, 24, 1, OL);
    buf.fillRect(7, 2, 3, 1, OL);
    buf.fillRect(30, 2, 3, 1, OL);
    buf.fillRect(7, 3, 26, 1, HD[0]);
    buf.fillRect(7, 4, 26, 1, HD[1]);
    buf.fillRect(8, 5, 24, 2, HD[1]);
    // Hood drapes down sides
    buf.fillRect(6, 3, 1, 8, OL);
    buf.fillRect(33, 3, 1, 8, OL);
    buf.fillRect(7, 6, 26, 1, HD[0]);
    buf.fillRect(8, 7, 24, 2, CT[0]);     // hood transitions to coat
    // Inner darkness (face area — almost completely hidden)
    buf.fillRect(12, 4, 16, 6, CT[0]);     // darkness
    buf.fillRect(13, 5, 14, 4, { r: 0, g: 0, b: 0, a: 255 }); // pure black face

    // ---- RED EYE (very dim, barely visible, slit-like) ----
    // In sleeping the eye is just a faint horizontal slit
    buf.fillRect(18, 7, 4, 1, { r: EY[3].r, g: EY[3].g, b: EY[3].b, a: 50 });
    buf.fillRect(19, 8, 2, 1, { r: EY[3].r, g: EY[3].g, b: EY[3].b, a: 30 });

    // ---- COAT BODY (rows 8-30) — hunched/shorter ----
    buf.fillRect(7, 8, 26, 1, OL);
    buf.fillRect(5, 9, 2, 22, OL);         // left edge
    buf.fillRect(33, 9, 2, 22, OL);        // right edge
    buf.fillRect(7, 31, 26, 1, OL);        // bottom

    // Coat fill — dark, textured
    buf.fillRect(7, 9, 26, 22, CT[0]);
    buf.fillRect(8, 10, 24, 20, CT[1]);
    // Worn/torn edges
    buf.fillRect(6, 12, 1, 3, CT[0]);
    buf.fillRect(33, 15, 1, 4, CT[0]);
    // Folds in coat
    buf.vline(15, 12, 14, CT[0]);
    buf.vline(25, 10, 16, CT[0]);
    buf.vline(20, 14, 10, CT[2]);

    // ---- ARMS (tucked inside coat when sleeping) ----
    // Sleeve bulges visible
    buf.fillRect(5, 14, 4, 8, CT[1]);
    buf.fillRect(6, 15, 3, 6, CT[2]);
    buf.fillRect(30, 14, 5, 8, CT[1]);
    buf.fillRect(31, 15, 3, 6, CT[2]);
    // Sleeve outlines
    buf.vline(5, 14, 7, OL);
    buf.vline(34, 14, 7, OL);

    // ---- LEGS (rows 30-38) ----
    buf.fillRect(10, 31, 8, 7, OL);
    buf.fillRect(22, 31, 8, 7, OL);
    buf.fillRect(11, 31, 7, 7, LG[0]);
    buf.fillRect(23, 31, 7, 7, LG[0]);
    // Feet/boots
    buf.fillRect(9, 37, 10, 3, OL);
    buf.fillRect(21, 37, 10, 3, OL);
    buf.fillRect(10, 37, 9, 2, LG[1]);
    buf.fillRect(22, 37, 9, 2, LG[1]);

    return buf;
}

// ============================================================
// MONSTER — ALERT (upright, glowing eye, standing)
// ============================================================
function drawMonsterAlert() {
    const buf = new PixelBuffer(40, 40);

    // ---- HOOD (upright, eye partially visible) ----
    buf.fillRect(12, 0, 16, 1, OL);
    buf.fillRect(10, 1, 20, 1, OL);
    buf.fillRect(9, 2, 3, 1, OL);
    buf.fillRect(28, 2, 3, 1, OL);
    buf.fillRect(9, 3, 22, 2, HD[0]);
    buf.fillRect(10, 4, 20, 2, HD[1]);
    // Hood raised — more of "face" visible as shadow
    buf.fillRect(8, 3, 1, 6, OL);
    buf.fillRect(31, 3, 1, 6, OL);
    buf.fillRect(9, 5, 22, 2, HD[0]);
    // Face area (shadow)
    buf.fillRect(10, 6, 20, 4, CT[0]);
    buf.fillRect(12, 7, 16, 3, { r: 5, g: 2, b: 2, a: 255 });

    // ---- RED EYE (glowing, pulsing brightness — drawn at max for sprite) ----
    buf.fillRect(17, 6, 6, 4, OL);
    buf.fillRect(18, 7, 4, 2, EY[1]);  // red glow
    buf.fillRect(18, 6, 4, 1, EY[0]);  // brightest point
    // Small glow halo
    buf.fillRect(16, 5, 8, 1, { r: EY[0].r, g: EY[0].g, b: EY[0].b, a: 80 });
    buf.fillRect(16, 9, 8, 2, { r: EY[0].r, g: EY[0].g, b: EY[0].b, a: 60 });
    buf.fillRect(15, 6, 2, 4, { r: EY[0].r, g: EY[0].g, b: EY[0].b, a: 60 });
    buf.fillRect(23, 6, 2, 4, { r: EY[0].r, g: EY[0].g, b: EY[0].b, a: 60 });

    // ---- COAT BODY (rows 10-33, upright stance) ----
    buf.fillRect(7, 10, 26, 1, OL);
    buf.fillRect(5, 11, 2, 23, OL);
    buf.fillRect(33, 11, 2, 23, OL);
    buf.fillRect(7, 34, 26, 1, OL);

    buf.fillRect(7, 11, 26, 23, CT[0]);
    buf.fillRect(8, 12, 24, 21, CT[1]);
    buf.fillRect(9, 12, 22, 1, CT[2]); // chest highlight
    // Coat folds
    buf.vline(14, 14, 16, CT[0]);
    buf.vline(24, 12, 18, CT[0]);
    buf.vline(19, 16, 12, CT[2]);

    // ---- ARMS (visible, slightly raised in alert) ----
    // Left arm
    buf.fillRect(4, 12, 4, 9, OL);
    buf.fillRect(5, 13, 3, 7, CT[1]);
    // Right arm
    buf.fillRect(32, 12, 4, 9, OL);
    buf.fillRect(33, 13, 3, 7, CT[0]);
    // Hands/claws
    buf.fillRect(3, 19, 3, 3, OL);
    buf.fillRect(34, 19, 3, 3, OL);
    buf.fillRect(4, 20, 2, 1, CT[2]);

    // ---- LEGS (upright) ----
    buf.fillRect(11, 34, 7, 5, OL);
    buf.fillRect(22, 34, 7, 5, OL);
    buf.fillRect(12, 34, 6, 5, LG[0]);
    buf.fillRect(23, 34, 6, 5, LG[0]);
    // Feet
    buf.fillRect(10, 38, 9, 2, OL);
    buf.fillRect(21, 38, 9, 2, OL);
    buf.fillRect(11, 38, 8, 2, LG[1]);

    return buf;
}

// ============================================================
// MONSTER — HUNTING (leaning forward, bright eye + glow, arms reaching)
// ============================================================
function drawMonsterHunting() {
    const buf = new PixelBuffer(40, 40);

    // ---- HOOD (hood thrown back, eye fully exposed, leaning forward) ----
    buf.fillRect(11, 1, 18, 1, OL);      // hood upper
    buf.fillRect(9, 2, 22, 1, OL);
    buf.fillRect(8, 3, 3, 1, OL);
    buf.fillRect(29, 3, 3, 1, OL);
    // Hood is pushed back, exposing the eye
    buf.fillRect(9, 3, 22, 2, HD[0]);
    buf.fillRect(10, 4, 20, 1, HD[1]);
    // Face shadow area
    buf.fillRect(9, 5, 22, 3, CT[0]);
    buf.fillRect(11, 6, 18, 2, { r: 5, g: 2, b: 2, a: 255 });

    // ---- RED EYE (BRIGHT, large, horizontal oval, with glow) ----
    buf.fillRect(15, 5, 10, 5, OL);       // eye socket outline
    buf.fillRect(16, 6, 8, 3, EY[0]);     // blazing red eye
    buf.fillRect(16, 7, 8, 1, EY[1]);
    // Eye pupil
    buf.fillRect(17, 6, 2, 3, { r: 255, g: 80, b: 30, a: 255 }); // brightest
    // Big eye glow (radiating)
    const glowColors = [
        { r: EY[0].r, g: EY[0].g, b: EY[0].b, a: 100 },
        { r: EY[0].r, g: EY[0].g, b: EY[0].b, a: 60 },
        { r: EY[0].r, g: EY[0].g, b: EY[0].b, a: 30 },
    ];
    // Glow ring 1
    buf.fillRect(14, 4, 12, 1, { r: 255, g: 20, b: 0, a: 80 });
    buf.fillRect(13, 5, 2, 5, { r: 255, g: 20, b: 0, a: 60 });
    buf.fillRect(25, 5, 2, 5, { r: 255, g: 20, b: 0, a: 60 });
    buf.fillRect(14, 10, 12, 1, { r: 255, g: 20, b: 0, a: 40 });
    // Glow ring 2
    buf.fillRect(12, 4, 2, 7, { r: 255, g: 10, b: 0, a: 30 });
    buf.fillRect(26, 4, 2, 7, { r: 255, g: 10, b: 0, a: 30 });
    buf.fillRect(14, 11, 12, 1, { r: 255, g: 10, b: 0, a: 20 });

    // ---- COAT BODY (rows 8-33, leaning forward = shifted up and compressed) ----
    buf.fillRect(6, 8, 28, 1, OL);       // shoulders
    buf.fillRect(4, 9, 2, 24, OL);
    buf.fillRect(34, 9, 2, 24, OL);
    buf.fillRect(6, 33, 28, 1, OL);

    buf.fillRect(6, 9, 28, 24, CT[0]);
    buf.fillRect(7, 10, 26, 22, CT[1]);
    buf.fillRect(8, 10, 24, 1, CT[2]);   // shoulder highlight
    buf.vline(13, 12, 16, CT[0]);
    buf.vline(22, 11, 17, CT[0]);
    buf.vline(18, 15, 12, CT[2]);

    // ---- ARMS REACHING FORWARD ----
    // Left arm (reaching outward)
    buf.fillRect(2, 13, 4, 7, OL);
    buf.fillRect(1, 14, 3, 5, CT[0]);
    buf.fillRect(0, 17, 4, 3, OL);
    // Right arm
    buf.fillRect(34, 13, 4, 7, OL);
    buf.fillRect(35, 14, 3, 5, CT[1]);
    buf.fillRect(36, 17, 4, 3, OL);

    // ---- LEGS (striding / on the move) ----
    buf.fillRect(10, 33, 8, 6, OL);
    buf.fillRect(22, 33, 8, 6, OL);
    buf.fillRect(11, 33, 7, 6, LG[0]);
    buf.fillRect(23, 33, 7, 6, LG[0]);
    buf.fillRect(11, 34, 7, 1, LG[1]);   // highlight
    // Feet
    buf.fillRect(9, 38, 10, 2, OL);
    buf.fillRect(21, 38, 10, 2, OL);
    buf.fillRect(10, 38, 9, 2, LG[1]);

    return buf;
}

// ============================================================
// MONSTER — FRENZY (elongated, blazing eye, orbiting red particles)
// ============================================================
function drawMonsterFrenzy() {
    const buf = drawMonsterHunting(); // Start from hunting pose

    // Enhance: even brighter eye
    for (let y = 5; y < 10; y++) {
        for (let x = 15; x < 25; x++) {
            const c = buf.pget(x, y);
            if (c && c.r > 200 && c.g < 50 && c.b < 30) {
                // Make eye pure white hot
                buf.pset(x, y, { r: 255, g: 200, b: 180, a: 255 });
            }
        }
    }

    // Elongate body (stretch vertically)
    // Expand coat lower portion
    buf.fillRect(6, 30, 28, 4, CT[0]);
    buf.fillRect(7, 31, 26, 3, CT[1]);
    buf.vline(4, 30, 4, OL);
    buf.vline(34, 30, 4, OL);

    // ---- ORBITING RED PARTICLES ----
    // 4 particles in a circle around the monster center (~x=20, y=22)
    const centerX = 20, centerY = 22;
    const particlePositions = [
        { angle: 0, dist: 18 },
        { angle: Math.PI / 2, dist: 18 },
        { angle: Math.PI, dist: 18 },
        { angle: 1.5 * Math.PI, dist: 18 },
    ];
    for (const pp of particlePositions) {
        const px = Math.round(centerX + Math.cos(pp.angle) * pp.dist);
        const py = Math.round(centerY + Math.sin(pp.angle) * pp.dist);
        buf.fillRect(px - 1, py - 1, 3, 3, PT[0]);
        buf.fillRect(px, py, 1, 1, PT[1]); // bright core
        // Small trail
        buf.pset(px + 1, py, { r: PT[0].r, g: PT[0].g, b: PT[0].b, a: 128 });
        buf.pset(px, py + 1, { r: PT[0].r, g: PT[0].g, b: PT[0].b, a: 128 });
    }

    // Additional random red dots (frenzy energy)
    for (let i = 0; i < 8; i++) {
        const rx = 8 + Math.floor(Math.random() * 24);
        const ry = 4 + Math.floor(Math.random() * 36);
        buf.pset(rx, ry, { r: 255, g: 0, b: 0, a: 60 + Math.floor(Math.random() * 120) });
        buf.pset(rx + 1, ry, { r: 255, g: 30, b: 0, a: 40 + Math.floor(Math.random() * 80) });
    }

    return buf;
}

// ============================================================
// BUILD MONSTER SPRITE SHEET
// ============================================================
function buildMonsterSpriteSheet() {
    const COLS = 4; // 4 states
    const ROWS = 1;
    const FW = 40;
    const FH = 40;
    const sheet = new PixelBuffer(FW * COLS, FH * ROWS);

    const sprites = [
        drawMonsterSleeping,
        drawMonsterAlert,
        drawMonsterHunting,
        drawMonsterFrenzy,
    ];

    for (let col = 0; col < COLS; col++) {
        const sprite = sprites[col]();
        sheet.blit(sprite, col * FW, 0);
    }

    return sheet;
}

module.exports = { drawMonsterSleeping, drawMonsterAlert, drawMonsterHunting, drawMonsterFrenzy, buildMonsterSpriteSheet };
