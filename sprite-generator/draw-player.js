// draw-player.js — Engineer character sprite generator
// 32×32 sprites, 4 directions, walk/idle/charge animations
// Follows pixel-art-sprites skill: top-left lighting, hue-shifted ramps, 1px outline
'use strict';

const PixelBuffer = require('./pixel-buffer');
const P = require('./palette').player;

// Helper: draw pixel at (x,y) only if in bounds
function px(buf, x, y, c) { if (buf.inBounds(x, y)) buf.pset(x, y, c); }

// Colour helpers
const OL = P.outline;        // outline
const SK = P.skin;           // skin tones [0]=darkest..[4]=lightest
const HR = P.hair;           // hair [0]=dark [3]=light
const V = P.vest;            // vest [0]=darkest
const UN = P.uniform;        // uniform [0]=darkest
const HH = P.hard_hat;       // hard hat [0]=darkest
const BT = P.boots;          // boots [0]=darkest
const SD = P.sonar;          // sonar device [0]=darkest
const LED = P.led;           // green LED
const RF = P.reflective;     // reflective stripe

// ============================================================
// PLAYER — IDLE FRAME (down-facing)
// ============================================================
function drawPlayerIdleDown() {
    const buf = new PixelBuffer(32, 32);

    // ---- HARD HAT (rows 0-4) ----
    buf.fillRect(5, 0, 22, 1, OL);       // top outline
    buf.fillRect(3, 1, 26, 1, OL);       // brim outline
    px(buf, 4, 1, HH[3]);  px(buf, 5, 1, HH[3]); px(buf, 26, 1, HH[3]); px(buf, 27, 1, HH[3]);
    buf.fillRect(6, 1, 20, 1, HH[3]);    // brim highlight (top-left light)
    buf.fillRect(3, 2, 26, 1, OL);       // brim body outline left/right
    buf.fillRect(4, 2, 24, 1, HH[1]);    // brim body
    px(buf, 5, 2, HH[2]); px(buf, 6, 2, HH[3]);  // brim detail
    buf.fillRect(5, 3, 22, 1, OL);       // helmet outline left/right
    px(buf, 5, 3, HH[1]); px(buf, 26, 3, HH[1]);
    buf.fillRect(6, 3, 20, 1, HH[2]);    // helmet crown
    px(buf, 6, 3, HH[3]); px(buf, 7, 3, HH[3]);  // highlight top
    buf.fillRect(7, 4, 18, 1, HH[2]);    // helmet top
    px(buf, 7, 4, HH[3]); px(buf, 8, 4, HH[3]);  // highlight
    buf.fillRect(8, 4, 16, 1, HH[1]);
    // Ridge on top
    buf.fillRect(14, 5, 4, 1, HH[3]);
    // Helmet sides
    buf.vline(6, 4, 2, OL);
    buf.vline(25, 4, 2, OL);

    // ---- HEAD / FACE (rows 5-10) ----
    // Outline
    buf.fillRect(5, 5, 22, 1, OL);
    buf.fillRect(4, 6, 24, 6, OL);
    buf.fillRect(5, 12, 22, 1, OL);
    // Skin fill
    buf.fillRect(5, 6, 22, 1, SK[3]);  // forehead highlight
    buf.fillRect(6, 6, 20, 1, SK[4]);
    buf.fillRect(5, 7, 22, 5, SK[2]);  // mid face
    buf.fillRect(5, 8, 22, 1, SK[3]);  // cheek highlight (top-left)
    px(buf, 5, 9, SK[1]); px(buf, 26, 9, SK[1]);  // shadow on right/bottom
    buf.fillRect(6, 10, 20, 2, SK[1]);
    buf.fillRect(6, 11, 20, 1, SK[0]); // jaw shadow
    // Eyes (facing down = visible)
    px(buf, 10, 8, OL); px(buf, 11, 8, OL);  // left eye white
    px(buf, 17, 8, OL); px(buf, 18, 8, OL);  // right eye white
    px(buf, 10, 9, OL); px(buf, 11, 9, OL);  // left pupil
    px(buf, 17, 9, OL); px(buf, 18, 9, OL);  // right pupil
    // Hair (front bangs visible from down angle)
    buf.fillRect(7, 5, 18, 1, HR[3]);
    buf.fillRect(6, 6, 20, 1, HR[2]);

    // ---- NECK (rows 12) ----
    buf.fillRect(10, 12, 12, 1, SK[1]);
    buf.fillRect(9, 13, 14, 1, SK[0]);  // neck shadow
    // Collar
    buf.fillRect(8, 13, 16, 1, OL);
    buf.fillRect(8, 14, 16, 1, UN[1]);

    // ---- TORSO / VEST (rows 14-22) ----
    // Vest body outline
    buf.fillRect(5, 15, 2, 11, OL);     // left edge
    buf.fillRect(25, 15, 2, 11, OL);    // right edge
    buf.fillRect(7, 23, 18, 1, OL);     // bottom edge
    // Vest fill
    buf.fillRect(7, 15, 18, 8, V[1]);    // main vest
    buf.fillRect(8, 15, 16, 1, V[3]);    // highlight top-left
    buf.fillRect(7, 16, 1, 5, V[2]);     // left highlight
    buf.fillRect(24, 16, 1, 5, V[0]);    // right shadow
    // Vest inner V-shape (uniform visible)
    buf.fillRect(12, 16, 8, 4, V[0]);
    buf.fillRect(13, 16, 6, 1, UN[2]);
    buf.fillRect(13, 17, 6, 3, UN[1]);
    buf.fillRect(14, 19, 4, 3, UN[1]);
    buf.fillRect(13, 18, 6, 1, UN[2]);   // uniform highlight

    // Reflective stripe (horizontal, high-vis)
    buf.fillRect(6, 18, 20, 2, RF);
    buf.fillRect(7, 18, 18, 1, P.reflective);

    // Vest lower
    buf.fillRect(7, 21, 18, 2, V[1]);
    buf.fillRect(7, 22, 18, 1, V[0]);   // shadow bottom

    // ---- ARMS (at sides for idle) ----
    // Left arm
    buf.fillRect(4, 15, 3, 7, OL);
    buf.fillRect(5, 15, 2, 6, UN[2]);
    buf.fillRect(4, 22, 3, 1, OL);
    // Right arm
    buf.fillRect(25, 16, 3, 7, OL);
    buf.fillRect(26, 16, 2, 6, UN[1]);
    buf.fillRect(25, 23, 3, 1, OL);

    // ---- BELT / WAIST (row 23) ----
    buf.fillRect(9, 23, 14, 1, V[1]);

    // ---- LEGS (rows 24-30) ----
    buf.fillRect(9, 24, 5, 6, OL);    // left leg outline
    buf.fillRect(18, 24, 5, 6, OL);   // right leg outline
    buf.fillRect(9, 30, 5, 1, OL);    // left leg bottom
    buf.fillRect(18, 30, 5, 1, OL);   // right leg bottom
    // Leg fill (uniform pants)
    buf.fillRect(10, 24, 4, 6, UN[1]);
    buf.fillRect(19, 24, 4, 6, UN[1]);
    buf.fillRect(10, 25, 4, 1, UN[2]); // highlight

    // ---- BOOTS (rows 30-31) ----
    buf.fillRect(9, 30, 5, 2, OL);
    buf.fillRect(18, 30, 5, 2, OL);
    buf.fillRect(10, 30, 4, 1, BT[1]);
    buf.fillRect(19, 30, 4, 1, BT[1]);
    buf.fillRect(10, 31, 4, 1, BT[0]);

    // ---- SONAR DEVICE (backpack antenna, visible behind right shoulder) ----
    buf.fillRect(26, 13, 2, 8, OL);
    buf.fillRect(27, 13, 1, 7, SD[1]);
    // Antenna tip LED
    buf.fillRect(26, 9, 3, 3, OL);
    buf.fillRect(27, 10, 1, 1, LED[0]); // green LED glowing

    return buf;
}

// ============================================================
// PLAYER — WALK FRAME (down-facing, frame 0-5)
// Frame 0: contact right   Frame 3: contact left
// Frame 1: passing         Frame 4: passing (mirrored)
// Frame 2: push-off        Frame 5: push-off (mirrored)
// ============================================================
function drawPlayerWalkDown(frame) {
    const buf = drawPlayerIdleDown();
    // Modify legs for walking animation
    // Simplified 4-frame walk: leg offset + body bob

    const legOffsets = [
        { leftY: 0, rightY: -1, bobY: 0 },   // frame 0: contact right foot forward
        { leftY: 1, rightY: 0, bobY: -1 },   // frame 1: passing (body up)
        { leftY: 0, rightY: 1, bobY: 0 },    // frame 2: contact left foot forward
        { leftY: -1, rightY: 0, bobY: -1 },  // frame 3: passing (body up)
        { leftY: 1, rightY: -1, bobY: 0 },   // frame 4: stride right
        { leftY: -1, rightY: 1, bobY: -1 },  // frame 5: stride left
    ];
    const off = legOffsets[frame % 6];

    // Apply body bob (shift whole sprite up by bobY)
    // We'll redraw legs with offsets instead (simpler)
    const f = frame % 6;

    // Clear old legs and redraw
    for (let y = 23; y < 32; y++) {
        for (let x = 8; x < 25; x++) {
            const c = buf.pget(x, y);
            if (c && (c.r > 1 || c.g > 1 || c.b > 1)) {
                // Check if this is a leg/boot color
                const isLeg = (c.r >= 20 && c.r <= 60 && c.g >= 20 && c.g <= 60 && c.b >= 55 && c.b <= 80);
                const isBoot = (c.r <= 40 && c.g <= 40 && c.b <= 40 && c.a > 200);
                if (isLeg || isBoot) {
                    buf.pset(x, y, { r: 0, g: 0, b: 0, a: 0 });
                }
            }
        }
    }

    // Redraw walking legs
    if (f === 0 || f === 4) {
        // Right foot forward
        buf.fillRect(9, 24, 5, 5, UN[1]);
        buf.fillRect(10, 25, 4, 1, UN[2]);
        buf.fillRect(9, 29, 5, 2, BT[1]);  // left boot
        buf.fillRect(17, 23, 5, 5, UN[0]);  // right leg (receding)
        buf.fillRect(17, 28, 5, 2, BT[0]);  // right boot
        // Outlines
        buf.vline(9, 24, 5, OL); buf.vline(13, 24, 5, OL);
        buf.hline(9, 29, 5, OL);
        buf.vline(17, 23, 5, OL); buf.vline(21, 23, 5, OL);
        buf.hline(17, 28, 5, OL);
    } else if (f === 1 || f === 5) {
        // Passing (legs together)
        buf.fillRect(10, 24, 5, 6, UN[1]);
        buf.fillRect(17, 24, 5, 6, UN[1]);
        buf.fillRect(11, 25, 3, 1, UN[2]);
        buf.fillRect(18, 25, 3, 1, UN[2]);
        buf.fillRect(10, 30, 5, 2, BT[1]);
        buf.fillRect(17, 30, 5, 2, BT[1]);
        // Outlines
        buf.vline(10, 24, 6, OL); buf.vline(14, 24, 6, OL);
        buf.vline(17, 24, 6, OL); buf.vline(21, 24, 6, OL);
        buf.hline(10, 30, 5, OL); buf.hline(17, 30, 5, OL);
    } else {
        // Left foot forward (mirror of frame 0)
        buf.fillRect(9, 24, 5, 5, UN[0]);
        buf.fillRect(9, 29, 5, 2, BT[0]);
        buf.fillRect(18, 24, 5, 5, UN[1]);
        buf.fillRect(19, 25, 4, 1, UN[2]);
        buf.fillRect(18, 29, 5, 2, BT[1]);
        // Outlines
        buf.vline(9, 24, 5, OL); buf.vline(13, 24, 5, OL);
        buf.hline(9, 29, 5, OL);
        buf.vline(18, 24, 5, OL); buf.vline(22, 24, 5, OL);
        buf.hline(18, 29, 5, OL);
    }

    return buf;
}

// ============================================================
// PLAYER — IDLE (side-facing: left/right)
// ============================================================
function drawPlayerIdleSide(facingRight) {
    const buf = new PixelBuffer(32, 32);
    const flip = facingRight ? 1 : -1;
    const L = facingRight ? 0 : 1;   // offset for facing
    const R = facingRight ? 1 : 0;

    // Helper for X-coordinate mirroring (face right by default, mirror for left)
    function mx(x) { return facingRight ? x : (31 - x); }

    // ---- HARD HAT (side view) ----
    buf.fillRect(mx(3), 0, 24, 1, OL);
    buf.fillRect(mx(2), 1, 26, 1, OL);
    buf.fillRect(mx(3), 1, 24, 1, HH[3]);
    buf.fillRect(mx(3), 2, 24, 2, HH[2]);
    buf.fillRect(mx(4), 2, 22, 1, HH[3]);  // highlight
    buf.fillRect(mx(4), 3, 20, 1, HH[1]);
    if (facingRight) {
        buf.vline(3, 0, 4, OL);
        buf.vline(26, 0, 4, OL);
    } else {
        buf.vline(mx(3), 0, 4, OL);
        buf.vline(mx(26), 0, 4, OL);
    }
    // Ridge
    buf.fillRect(mx(12), 4, 6, 1, HH[3]);

    // ---- HEAD PROFILE (side view) ----
    buf.fillRect(mx(3), 5, 24, 1, OL);
    buf.fillRect(mx(2), 6, 26, 6, OL);
    buf.fillRect(mx(3), 12, 24, 1, OL);
    // Skin fill
    buf.fillRect(mx(3), 6, 24, 6, SK[2]);
    buf.fillRect(mx(3), 7, 24, 1, SK[3]);
    // Nose (profile bump)
    const noseX = facingRight ? 27 : 4;
    px(buf, noseX, 9, SK[2]);
    // Eye (one visible from side — toward camera)
    const eyeX = facingRight ? 22 : 9;
    px(buf, eyeX, 8, OL); px(buf, eyeX + 1, 8, OL);
    px(buf, eyeX, 9, OL); px(buf, eyeX + 1, 9, OL);
    // Hair
    buf.fillRect(mx(5), 5, 20, 1, HR[2]);
    // Ponytail (only visible from side)
    buf.fillRect(mx(25), 7, 4, 5, HR[1]);
    buf.fillRect(mx(25), 8, 3, 3, HR[2]);
    px(buf, facingRight ? 28 : 3, 6, HR[1]);

    // ---- NECK ----
    buf.fillRect(mx(10), 13, 12, 1, SK[1]);
    buf.fillRect(mx(9), 14, 14, 1, OL);
    buf.fillRect(mx(10), 14, 12, 1, UN[0]);

    // ---- TORSO (side view — thinner) ----
    buf.fillRect(mx(5), 15, 2, 10, OL);
    buf.fillRect(mx(25), 15, 2, 10, OL);
    buf.fillRect(mx(7), 25, 18, 1, OL);
    // Vest fill
    buf.fillRect(mx(7), 15, 18, 9, V[1]);
    buf.fillRect(mx(8), 15, 16, 1, V[3]);
    buf.fillRect(mx(7), 16, 1, 5, V[2]);
    buf.fillRect(mx(24), 16, 1, 5, V[0]); // shadow on back
    // Uniform visible
    buf.fillRect(mx(13), 17, 6, 6, UN[1]);
    buf.fillRect(mx(14), 18, 4, 4, UN[2]);
    // Reflective stripe
    buf.fillRect(mx(7), 19, 18, 1, RF);
    // Pocket
    buf.fillRect(mx(15), 21, 5, 3, V[0]);
    buf.fillRect(mx(16), 22, 3, 1, V[2]);

    // ---- ARM (side view — one visible arm, other behind body) ----
    // Far arm
    buf.fillRect(mx(3), 16, 2, 6, UN[1]);
    buf.fillRect(mx(4), 15, 2, 7, OL);
    // Near arm
    buf.fillRect(mx(24), 16, 3, 7, OL);
    buf.fillRect(mx(25), 16, 2, 6, UN[2]);

    // ---- BELT ----
    buf.fillRect(mx(9), 25, 14, 1, V[1]);

    // ---- LEGS (side view) ----
    buf.fillRect(mx(10), 26, 5, 5, OL);
    buf.fillRect(mx(19), 26, 5, 5, OL);
    buf.fillRect(mx(11), 26, 4, 5, UN[1]);
    buf.fillRect(mx(20), 26, 4, 5, UN[0]); // far leg darker
    buf.fillRect(mx(11), 27, 4, 1, UN[2]);

    // ---- BOOTS ----
    buf.fillRect(mx(10), 30, 5, 2, BT[1]);
    buf.fillRect(mx(19), 30, 5, 2, BT[0]);
    buf.fillRect(mx(11), 31, 4, 1, BT[0]);
    // Boot soles
    buf.hline(mx(10), 31, 5, OL);
    buf.hline(mx(19), 31, 5, OL);

    // ---- SONAR DEVICE (backpack, visible on back) ----
    buf.fillRect(mx(2), 12, 2, 10, OL);
    buf.fillRect(mx(3), 13, 1, 8, SD[1]);
    // Antenna with LED
    buf.vline(mx(2), 9, 4, OL);
    buf.vline(mx(3), 10, 3, SD[1]);
    buf.fillRect(mx(2), 8, 2, 2, LED[0]);

    return buf;
}

// ============================================================
// PLAYER — WALK SIDE
// ============================================================
function drawPlayerWalkSide(facingRight, frame) {
    const buf = drawPlayerIdleSide(facingRight);
    const f = frame % 6;

    // Clear leg area and redraw with walk offset
    for (let y = 25; y < 32; y++) {
        for (let x = 8; x < 26; x++) {
            const c = buf.pget(x, y);
            if (c && c.a > 200) {
                const isLeg = (c.r > 15 && c.r < 55 && c.g > 15 && c.g < 55 && c.b > 50 && c.b < 80) ||
                              (c.r <= 35 && c.g <= 35 && c.b <= 35);
                const isOutline = (c.r < 20 && c.g < 10 && c.b < 10);
                if (isLeg || isOutline) buf.pset(x, y, { r: 0, g: 0, b: 0, a: 0 });
            }
        }
    }

    // Redraw legs with walk animation
    const stride = (f % 3 === 0) ? 2 : (f % 3 === 1) ? 0 : -1;
    buf.fillRect(10, 26 - Math.max(0, stride), 4, 5, UN[1]);
    buf.fillRect(19, 26 + Math.max(0, stride), 4, 5, UN[0]);
    buf.vline(10, 26, 5, OL); buf.vline(14, 26, 5, OL);
    buf.vline(19, 26, 5, OL); buf.vline(23, 26, 5, OL);
    buf.fillRect(10, 30, 4, 2, BT[1]);
    buf.fillRect(19, 30, 4, 2, BT[0]);

    return buf;
}

// ============================================================
// PLAYER — IDLE UP (back view)
// ============================================================
function drawPlayerIdleUp() {
    const buf = new PixelBuffer(32, 32);

    // ---- HARD HAT (back view — more rounded, back of headgear) ----
    buf.fillRect(5, 0, 22, 1, OL);
    buf.fillRect(3, 1, 26, 2, OL);
    buf.fillRect(4, 1, 24, 2, HH[2]);
    buf.fillRect(5, 2, 22, 1, HH[3]);
    buf.fillRect(4, 3, 24, 2, HH[1]);
    // Ridge across back
    buf.fillRect(13, 3, 6, 1, HH[2]);
    buf.vline(5, 0, 4, OL); buf.vline(26, 0, 4, OL);

    // ---- HAIR / BACK OF HEAD (rows 4-11) ----
    // Ponytail (visible from behind!)
    buf.fillRect(14, 3, 4, 1, HR[2]);
    buf.fillRect(14, 4, 4, 2, HR[1]);
    buf.fillRect(14, 6, 4, 4, HR[0]);  // ponytail hangs down
    buf.fillRect(15, 10, 2, 3, HR[0]);
    px(buf, 14, 5, HR[2]);
    // Back of head (skin visible at sides)
    buf.fillRect(5, 5, 22, 1, OL);
    buf.fillRect(4, 6, 24, 6, OL);
    buf.fillRect(5, 6, 22, 6, SK[1]);   // back of head (darker skin)
    buf.fillRect(6, 7, 20, 1, SK[2]);
    buf.fillRect(5, 7, 1, 3, SK[2]);     // side highlight
    buf.fillRect(26, 7, 1, 3, SK[2]);
    // Back of hair covering top
    buf.fillRect(5, 5, 22, 1, HR[2]);
    buf.fillRect(6, 6, 20, 2, HR[1]);
    buf.fillRect(8, 5, 16, 1, HR[3]);    // highlight

    // ---- NECK ----
    buf.fillRect(10, 12, 12, 1, SK[0]);
    buf.fillRect(9, 13, 14, 1, OL);

    // ---- TORSO BACK (rows 14-24) ----
    // Vest back
    buf.fillRect(5, 14, 2, 11, OL);
    buf.fillRect(25, 14, 2, 11, OL);
    buf.fillRect(7, 25, 18, 1, OL);
    buf.fillRect(7, 14, 18, 10, V[1]);
    buf.fillRect(8, 14, 16, 1, V[3]);
    // Back of vest is mostly uniform colour with reflective cross
    buf.fillRect(12, 15, 8, 8, UN[1]);
    buf.fillRect(13, 16, 6, 6, UN[2]);
    // Reflective X on back (high-vis)
    buf.hline(6, 19, 20, RF);
    buf.hline(6, 20, 20, RF);
    // Horizontal reflective stripe
    buf.hline(7, 23, 18, RF);

    // ---- ARMS (from behind) ----
    buf.fillRect(4, 15, 3, 7, OL);
    buf.fillRect(5, 15, 2, 6, UN[0]);   // darker (back of arm)
    buf.fillRect(25, 15, 3, 7, OL);
    buf.fillRect(26, 15, 2, 6, UN[0]);

    // ---- LEGS (from behind) ----
    buf.fillRect(9, 25, 5, 6, OL);
    buf.fillRect(18, 25, 5, 6, OL);
    buf.fillRect(10, 25, 4, 6, UN[0]);
    buf.fillRect(19, 25, 4, 6, UN[0]);

    // ---- BOOTS ----
    buf.fillRect(9, 30, 5, 2, BT[0]);
    buf.fillRect(18, 30, 5, 2, BT[0]);
    buf.hline(9, 31, 5, OL);
    buf.hline(18, 31, 5, OL);

    // ---- SONAR DEVICE (clearly visible from behind) ----
    buf.fillRect(26, 12, 3, 12, OL);
    buf.fillRect(27, 13, 2, 10, SD[1]);
    buf.fillRect(28, 14, 1, 8, SD[2]);  // highlight
    // LED on tip
    buf.fillRect(27, 9, 3, 3, OL);
    buf.fillRect(28, 10, 2, 2, LED[0]);

    return buf;
}

// ============================================================
// PLAYER — SONAR CHARGING POSE (down-facing)
// ============================================================
function drawPlayerChargeDown() {
    const buf = drawPlayerIdleDown();

    // Modify: arms extend forward (down on screen) holding sonar device
    // Overwrite arms area with charging pose
    for (let y = 14; y < 18; y++) {
        for (let x = 3; x < 29; x++) {
            const c = buf.pget(x, y);
            if (c && c.a > 200 && c.r > 100 && c.g < 80 && c.b < 80) {
                buf.pset(x, y, { r: 0, g: 0, b: 0, a: 0 });  // clear orange vest
            }
        }
    }

    // Arms extended forward holding sonar
    buf.fillRect(8, 14, 4, 4, OL);      // left arm outline
    buf.fillRect(20, 14, 4, 4, OL);     // right arm outline
    buf.fillRect(9, 15, 3, 3, UN[2]);   // left arm
    buf.fillRect(21, 15, 3, 3, UN[2]);  // right arm
    // Hands
    buf.fillRect(10, 18, 3, 2, SK[2]);
    buf.fillRect(19, 18, 3, 2, SK[2]);
    // Sonar device held in hands
    buf.fillRect(12, 16, 8, 4, OL);
    buf.fillRect(13, 17, 6, 2, SD[2]);
    buf.fillRect(14, 17, 4, 1, SD[2]);  // highlight
    // Device antenna pointing forward
    buf.fillRect(15, 12, 2, 5, OL);
    buf.fillRect(16, 13, 1, 3, SD[1]);
    // LED tip glowing
    buf.fillRect(15, 10, 3, 3, OL);
    buf.fillRect(16, 11, 1, 1, LED[0]);

    // Charging glow ring around player (subtle)
    // Draw a partial circle at bottom of player as "ground glow"
    for (let i = 0; i < 20; i++) {
        const angle = (i / 20) * Math.PI * 2;
        const r = 12;
        const gx = Math.round(16 + Math.cos(angle) * r);
        const gy = Math.round(26 + Math.sin(angle) * r * 0.5);
        if (buf.inBounds(gx, gy)) {
            const existing = buf.pget(gx, gy);
            if (!existing || existing.a < 200) {
                buf.pset(gx, gy, { r: 0, g: 200 + Math.floor(Math.random() * 55), b: 0, a: 100 + Math.floor(Math.random() * 155) });
            }
        }
    }

    return buf;
}

// ============================================================
// SPRITE SHEET BUILDER
// ============================================================
function buildPlayerSpriteSheet() {
    // Layout: 4 directions × (idle + walk + special)
    // Row 0: down (idle, walk0-5, charge)
    // Row 1: left (idle, walk0-5)
    // Row 2: right (idle, walk0-5)
    // Row 3: up (idle, walk0-5)
    const COLS = 8;
    const ROWS = 4;
    const FW = 32;
    const FH = 32;
    const sheet = new PixelBuffer(FW * COLS, FH * ROWS);

    const cols = 8;
    for (let row = 0; row < 4; row++) {
        let sprites = [];
        if (row === 0) {
            // Down-facing
            sprites.push(() => drawPlayerIdleDown());
            for (let f = 0; f < 6; f++) sprites.push((ff) => drawPlayerWalkDown(ff));
            sprites.push(() => drawPlayerChargeDown());
        } else if (row === 1) {
            // Left-facing
            sprites.push(() => drawPlayerIdleSide(false));
            for (let f = 0; f < 6; f++) sprites.push((ff) => drawPlayerWalkSide(false, ff));
            // Extra slot: idle mirror
            sprites.push(() => drawPlayerIdleSide(false));
        } else if (row === 2) {
            // Right-facing
            sprites.push(() => drawPlayerIdleSide(true));
            for (let f = 0; f < 6; f++) sprites.push((ff) => drawPlayerWalkSide(true, ff));
            sprites.push(() => drawPlayerIdleSide(true));
        } else {
            // Up-facing
            sprites.push(() => drawPlayerIdleUp());
            const idleUp = drawPlayerIdleUp();
            for (let f = 0; f < 6; f++) sprites.push(() => drawPlayerWalkUp(f));
            sprites.push(() => drawPlayerIdleUp());
        }

        for (let col = 0; col < cols; col++) {
            const sprite = sprites[col]();
            sheet.blit(sprite, col * FW, row * FH);
        }
    }

    return sheet;
}

// Walk up animation (simple bob)
function drawPlayerWalkUp(frame) {
    const buf = drawPlayerIdleUp();
    // Simple vertical bob
    const bob = (frame % 2 === 0) ? 0 : -1;
    // Shift legs alternately
    const f = frame % 6;
    // Redraw legs area
    for (let y = 24; y < 32; y++) {
        for (let x = 8; x < 25; x++) buf.pset(x, y, { r: 0, g: 0, b: 0, a: 0 });
    }
    if (f % 3 < 2) {
        buf.fillRect(9 + (f % 2), 24, 5, 6, UN[0]);
        buf.fillRect(18 - (f % 2), 24, 5, 6, UN[0]);
    } else {
        buf.fillRect(9, 24 + bob, 5, 6, UN[0]);
        buf.fillRect(18, 24 + bob, 5, 6, UN[0]);
    }
    buf.vline(9, 24, 6, OL); buf.vline(14, 24, 6, OL);
    buf.vline(18, 24, 6, OL); buf.vline(23, 24, 6, OL);
    buf.fillRect(9, 30, 5, 2, BT[0]);
    buf.fillRect(18, 30, 5, 2, BT[0]);
    buf.hline(9, 31, 5, OL); buf.hline(18, 31, 5, OL);
    return buf;
}

function buildPlayerSpriteFrames() {
    // Build individual PNGs per animation direction for Godot SpriteFrames
    const dirs = ['down', 'left', 'right', 'up'];
    const frameTypes = [
        { name: 'idle', count: 1, draw: [drawPlayerIdleDown, () => drawPlayerIdleSide(false), () => drawPlayerIdleSide(true), drawPlayerIdleUp] },
        { name: 'walk', count: 6, draw: [
            (f) => drawPlayerWalkDown(f), (f) => drawPlayerWalkSide(false, f),
            (f) => drawPlayerWalkSide(true, f), (f) => drawPlayerWalkUp(f)
        ]},
    ];

    const frames = {};
    for (let d = 0; d < 4; d++) {
        const dir = dirs[d];
        for (const ft of frameTypes) {
            for (let f = 0; f < ft.count; f++) {
                const key = `${ft.name}_${dir}_${f}`;
                frames[key] = ft.draw[d](f);
            }
        }
    }
    // Charge special
    frames['charge_down_0'] = drawPlayerChargeDown();

    return frames;
}

module.exports = { drawPlayerIdleDown, drawPlayerWalkDown, drawPlayerIdleSide, drawPlayerWalkSide,
    drawPlayerIdleUp, drawPlayerWalkUp, drawPlayerChargeDown,
    buildPlayerSpriteSheet, buildPlayerSpriteFrames };
