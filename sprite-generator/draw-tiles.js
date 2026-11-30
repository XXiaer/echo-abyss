// draw-tiles.js — Tileset sprite generator (3 themes × 16×16px)
// Each theme: walls (with auto-tile variations), floors, decorative props
'use strict';

const PixelBuffer = require('./pixel-buffer');
const P = require('./palette');

// Helper
function px(buf, x, y, c) { if (buf.inBounds(x, y)) buf.pset(x, y, c); }

// ============================================================
// TILESET BUILDER — creates a spritesheet of 16x16 tiles
// ============================================================

// Draw a single 16x16 wall tile with 2.5D effect
function drawWallTile(theme, variant = 0) {
    const buf = new PixelBuffer(16, 16);
    const wall = theme.wall;
    const shadow = theme.shadow;

    // Base wall colour
    buf.fillRect(0, 0, 16, 16, wall[0]);

    // Top edge highlight (2.5D effect — light from top-left)
    buf.fillRect(0, 0, 16, 3, wall[3]);   // bright top
    buf.fillRect(0, 0, 16, 1, wall[4]);   // brightest edge
    buf.fillRect(0, 1, 16, 1, wall[3]);

    // Left edge highlight
    buf.fillRect(0, 0, 1, 16, wall[2]);
    buf.fillRect(0, 3, 1, 13, wall[1]);

    // Bottom edge shadow
    buf.fillRect(0, 14, 16, 2, wall[0]);
    buf.fillRect(0, 15, 16, 1, shadow);

    // Right edge shadow
    buf.fillRect(15, 0, 1, 16, wall[0]);

    // Variant details
    switch (variant) {
        case 0: // Basic wall
            // Brick lines
            buf.hline(1, 7, 14, { r: 0, g: 0, b: 0, a: 30 });
            buf.hline(1, 11, 14, { r: 0, g: 0, b: 0, a: 25 });
            // Brick offsets
            buf.hline(5, 7, 8, { r: 0, g: 0, b: 0, a: 20 });
            buf.hline(3, 11, 10, { r: 0, g: 0, b: 0, a: 20 });
            break;
        case 1: // Cracked wall
            // Base brick pattern
            buf.hline(1, 7, 14, { r: 0, g: 0, b: 0, a: 30 });
            buf.hline(1, 11, 14, { r: 0, g: 0, b: 0, a: 25 });
            // Crack line
            px(buf, 6, 3, wall[0]);
            px(buf, 7, 4, wall[0]); px(buf, 7, 3, wall[0]);
            px(buf, 8, 5, wall[0]); px(buf, 8, 4, wall[0]);
            px(buf, 9, 6, wall[0]);
            px(buf, 10, 7, wall[0]); px(buf, 10, 6, shadow);
            px(buf, 11, 8, shadow);
            px(buf, 12, 9, shadow);
            break;
        case 2: // Wall with vent
            buf.hline(1, 7, 14, { r: 0, g: 0, b: 0, a: 30 });
            buf.hline(1, 11, 14, { r: 0, g: 0, b: 0, a: 25 });
            // Metal vent
            buf.fillRect(9, 5, 5, 4, { r: 60, g: 60, b: 65, a: 255 });
            buf.fillRect(10, 6, 1, 2, { r: 40, g: 40, b: 45, a: 255 });
            buf.fillRect(12, 6, 1, 2, { r: 40, g: 40, b: 45, a: 255 });
            buf.fillRect(9, 5, 5, 1, { r: 80, g: 80, b: 85, a: 255 });
            break;
        case 3: // Wall with stain/mold
            buf.hline(1, 7, 14, { r: 0, g: 0, b: 0, a: 30 });
            buf.hline(1, 11, 14, { r: 0, g: 0, b: 0, a: 25 });
            // Dark stain near bottom
            for (let y = 10; y < 15; y++) {
                for (let x = 2; x < 13; x++) {
                    if (Math.random() < 0.3) {
                        px(buf, x, y, { r: 15, g: 25, b: 15, a: 120 + Math.floor(Math.random() * 80) });
                    }
                }
            }
            break;
    }

    return buf;
}

// Draw a 16x16 floor tile
function drawFloorTile(theme, variant = 0) {
    const buf = new PixelBuffer(16, 16);
    const fl = theme.floor;

    // Base floor
    buf.fillRect(0, 0, 16, 16, fl[0]);

    // Subtle grid lines
    buf.hline(0, 0, 16, { r: fl[3].r, g: fl[3].g, b: fl[3].b, a: 20 });
    buf.vline(0, 0, 16, { r: fl[3].r, g: fl[3].g, b: fl[3].b, a: 20 });

    // Center highlight (top-left light)
    buf.fillRect(1, 1, 14, 14, fl[1]);
    buf.fillRect(2, 2, 12, 12, fl[2]);

    // Variant
    switch (variant) {
        case 0: // Clean floor
            buf.fillRect(3, 3, 10, 10, fl[3]);
            buf.fillRect(4, 4, 8, 8, fl[fl.length - 1]);
            break;
        case 1: // Cracked floor
            buf.fillRect(3, 3, 10, 10, fl[2]);
            // Cracks
            px(buf, 5, 3, fl[0]); px(buf, 6, 4, fl[0]);
            px(buf, 7, 5, fl[0]); px(buf, 7, 6, fl[0]);
            px(buf, 8, 7, fl[0]);
            px(buf, 10, 10, fl[0]); px(buf, 11, 11, fl[0]);
            break;
        case 2: // Dirty/stained floor
            buf.fillRect(3, 3, 10, 10, fl[2]);
            for (let y = 4; y < 11; y++) {
                for (let x = 4; x < 11; x++) {
                    if (Math.random() < 0.2) {
                        px(buf, x, y, { r: fl[0].r, g: fl[0].g, b: fl[0].b, a: 60 + Math.floor(Math.random() * 80) });
                    }
                }
            }
            break;
        case 3: // Floor with small debris
            buf.fillRect(3, 3, 10, 10, fl[2]);
            buf.fillRect(3, 3, 10, 10, fl[3]);  // bright center
            px(buf, 12, 8, fl[0]); px(buf, 13, 9, fl[0]);
            px(buf, 5, 6, fl[0]);
            break;
        default:
            buf.fillRect(3, 3, 10, 10, fl[3]);
            break;
    }

    return buf;
}

// Draw a decorative prop tile
function drawPropTile(theme, propType) {
    const buf = new PixelBuffer(16, 16);
    buf.fillRect(0, 0, 16, 16, { r: 0, g: 0, b: 0, a: 0 }); // transparent bg

    const accent = theme.accent;

    switch (propType) {
        case 'bed': // Hospital bed (2×2 = 4 tiles — we just draw one)
            // Bed frame
            buf.fillRect(2, 6, 12, 8, { r: 180, g: 175, b: 165, a: 255 });
            buf.fillRect(3, 7, 10, 6, { r: 210, g: 205, b: 195, a: 255 }); // white sheet
            buf.fillRect(1, 5, 14, 2, { r: 140, g: 135, b: 125, a: 255 }); // headboard
            // Pillow
            buf.fillRect(2, 6, 5, 2, { r: 230, g: 230, b: 225, a: 255 });
            break;
        case 'cabinet': // Medicine cabinet
            buf.fillRect(3, 2, 10, 12, { r: 140, g: 135, b: 125, a: 255 });
            buf.fillRect(4, 3, 8, 4, { r: 180, g: 175, b: 165, a: 255 }); // door
            buf.fillRect(4, 8, 8, 5, { r: 180, g: 175, b: 165, a: 255 }); // lower
            buf.fillRect(7, 5, 2, 1, { r: 100, g: 100, b: 100, a: 255 });  // handle
            break;
        case 'sink': // Sink
            buf.fillRect(4, 6, 8, 7, { r: 200, g: 200, b: 200, a: 255 });
            buf.fillRect(5, 5, 6, 2, { r: 230, g: 230, b: 230, a: 255 }); // basin rim
            buf.fillRect(6, 7, 4, 3, { r: 180, g: 190, b: 200, a: 255 });  // water hint
            break;
        case 'gurney': // Gurney/stretcher
            buf.fillRect(3, 8, 10, 1, { r: 160, g: 150, b: 140, a: 255 }); // rail
            buf.fillRect(2, 9, 2, 3, { r: 120, g: 120, b: 120, a: 255 });   // wheel
            buf.fillRect(12, 9, 2, 3, { r: 120, g: 120, b: 120, a: 255 });
            buf.fillRect(2, 4, 12, 2, { r: 210, g: 205, b: 195, a: 255 });   // mattress
            break;
        case 'pipe': // Pipe (sewer)
            buf.fillRect(5, 0, 6, 16, { r: 140, g: 110, b: 80, a: 255 });
            buf.fillRect(6, 0, 4, 16, { r: 160, g: 130, b: 90, a: 255 });   // highlight
            buf.fillRect(7, 0, 2, 16, { r: 180, g: 150, b: 100, a: 255 });
            break;
        case 'valve': // Valve (red — sewer)
            buf.fillRect(4, 4, 8, 8, { r: 200, g: 30, b: 30, a: 255 });
            buf.fillRect(7, 2, 2, 3, { r: 120, g: 120, b: 120, a: 255 });   // stem
            buf.fillRect(5, 6, 6, 4, { r: 170, g: 25, b: 25, a: 255 });
            break;
        case 'grate': // Floor grate (sewer)
            buf.fillRect(2, 2, 12, 12, { r: 70, g: 70, b: 75, a: 255 });
            buf.fillRect(3, 3, 10, 10, { r: 40, g: 40, b: 45, a: 255 });
            buf.hline(3, 5, 10, { r: 60, g: 60, b: 65, a: 255 });
            buf.hline(3, 7, 10, { r: 60, g: 60, b: 65, a: 255 });
            buf.hline(3, 9, 10, { r: 60, g: 60, b: 65, a: 255 });
            break;
        case 'barrel': // Barrel (sewer)
            buf.fillRect(3, 3, 10, 11, { r: 120, g: 90, b: 50, a: 255 });
            buf.fillRect(4, 4, 8, 9, { r: 140, g: 105, b: 60, a: 255 });
            buf.hline(3, 4, 10, { r: 160, g: 120, b: 70, a: 255 });
            buf.hline(3, 5, 10, { r: 160, g: 120, b: 70, a: 255 });
            buf.hline(3, 10, 10, { r: 100, g: 75, b: 40, a: 255 });
            break;
        case 'terminal': // Computer terminal (biolab)
            buf.fillRect(4, 6, 8, 8, { r: 60, g: 65, b: 75, a: 255 });
            buf.fillRect(5, 7, 6, 4, { r: 10, g: 30, b: 50, a: 255 });       // screen
            buf.fillRect(6, 8, 4, 2, { r: 0, g: 200, b: 100, a: 255 }); // green text
            buf.fillRect(3, 5, 10, 2, { r: 80, g: 85, b: 95, a: 255 });      // top
            break;
        case 'cryo': // Cryo tank (biolab)
            buf.fillRect(4, 4, 8, 10, { r: 100, g: 110, b: 120, a: 255 });
            buf.fillRect(5, 5, 6, 6, { r: 50, g: 180, b: 150, a: 128 });     // green liquid
            buf.fillRect(5, 5, 6, 6, { r: 60, g: 200, b: 170, a: 100 });
            buf.fillRect(5, 7, 6, 2, { r: 30, g: 120, b: 100, a: 150 });
            break;
        case 'warning': // Warning light/stripe (biolab)
            // Yellow-black diagonal stripes
            for (let y = 0; y < 16; y++) {
                for (let x = 0; x < 16; x++) {
                    const isYellow = ((x + y) % 6) < 3;
                    px(buf, x, y, isYellow ? { r: 240, g: 210, b: 0, a: 255 } : { r: 20, g: 20, b: 20, a: 255 });
                }
            }
            break;
    }

    return buf;
}

// ============================================================
// BUILD COMPLETE TILESET SPRITESHEET
// ============================================================
function buildTileset(themeName) {
    let theme;
    switch (themeName) {
        case 'hospital': theme = P.hospital; break;
        case 'sewer': theme = P.sewer; break;
        case 'biolab': theme = P.biolab; break;
        default: theme = P.hospital;
    }

    // Layout: 8 columns × N rows
    // Row 0: wall variants (4) + floor variants (4)
    // Row 1: wall variants continued (4) + props (4)
    // Each tile is 16×16
    const COLS = 8;
    const FW = 16, FH = 16;

    // Determine row count based on props
    const propTypes = getPropsForTheme(themeName);
    const totalTiles = 4 + 4 + 4 + propTypes.length; // 4 walls + 4 floors + 4 more walls + props
    const ROWS = Math.ceil(totalTiles / COLS);
    const sheet = new PixelBuffer(FW * COLS, FH * ROWS);

    let tileIdx = 0;
    // Wall tiles (8 variants: different textures, cracks, vents)
    for (let v = 0; v < 4; v++) {
        const tile = drawWallTile(theme, v);
        const col = tileIdx % COLS;
        const row = Math.floor(tileIdx / COLS);
        sheet.blit(tile, col * FW, row * FH);
        tileIdx++;
    }
    // Floor tiles (4 variants)
    for (let v = 0; v < 4; v++) {
        const tile = drawFloorTile(theme, v);
        const col = tileIdx % COLS;
        const row = Math.floor(tileIdx / COLS);
        sheet.blit(tile, col * FW, row * FH);
        tileIdx++;
    }
    // Additional wall variants
    for (let v = 0; v < 4; v++) {
        const tile = drawWallTile(theme, v + 1);
        const col = tileIdx % COLS;
        const row = Math.floor(tileIdx / COLS);
        sheet.blit(tile, col * FW, row * FH);
        tileIdx++;
    }
    // Props
    for (const propType of propTypes) {
        const tile = drawPropTile(theme, propType);
        const col = tileIdx % COLS;
        const row = Math.floor(tileIdx / COLS);
        sheet.blit(tile, col * FW, row * FH);
        tileIdx++;
    }

    return sheet;
}

function getPropsForTheme(themeName) {
    switch (themeName) {
        case 'hospital': return ['bed', 'cabinet', 'sink', 'gurney'];
        case 'sewer': return ['pipe', 'valve', 'grate', 'barrel'];
        case 'biolab': return ['terminal', 'cryo', 'warning', 'warning'];
        default: return [];
    }
}

module.exports = { drawWallTile, drawFloorTile, drawPropTile, buildTileset };
