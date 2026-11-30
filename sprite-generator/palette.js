// palette.js — Game-wide colour palette with hue-shifted ramps
'use strict';

class Palette {
    // Helper: convert hex to {r,g,b}
    static hex(hex) {
        const v = parseInt(hex.replace('#', ''), 16);
        return { r: (v >> 16) & 0xff, g: (v >> 8) & 0xff, b: v & 0xff };
    }

    // Helper: blend two colours
    static blend(c1, c2, t) {
        return {
            r: Math.round(c1.r + (c2.r - c1.r) * t),
            g: Math.round(c1.g + (c2.g - c1.g) * t),
            b: Math.round(c1.b + (c2.b - c1.b) * t),
        };
    }

    // Generate a colour ramp with hue shifting
    // baseHue: 0-360, baseSat: 0-100, steps: 3-5
    // Shadows shift toward blue (cooler), highlights toward yellow (warmer)
    static ramp(baseHue, baseSat, steps = 4) {
        const colors = [];
        for (let i = 0; i < steps; i++) {
            const t = i / (steps - 1); // 0=darkest, 1=lightest
            // Hue shift: shadows go blue (+20°), highlights go yellow (-15°)
            const hueShift = (0.5 - t) * 35;
            const hue = ((baseHue + hueShift) % 360 + 360) % 360;
            // Saturation: peak in midtones
            const sat = baseSat * (1 - Math.abs(t - 0.5) * 0.4);
            // Lightness: dark to light
            const light = 12 + t * 72;

            colors.push(Palette.hslToRgb(hue, sat, light));
        }
        return colors;
    }

    // HSL to RGB
    static hslToRgb(h, s, l) {
        s /= 100; l /= 100;
        const a = s * Math.min(l, 1 - l);
        const f = n => {
            const k = (n + h / 30) % 12;
            return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1)));
        };
        return {
            r: Math.round(f(0) * 255),
            g: Math.round(f(8) * 255),
            b: Math.round(f(4) * 255),
        };
    }

    // Preset colour to {r,g,b}
    static c(hex) { return Palette.hex(hex); }
}

// ============================================================
// PLAYER PALETTE — Engineer (female)
// ============================================================
Palette.player = {
    skin:       Palette.ramp(25, 50, 5),    // warm skin tones
    hair:       Palette.ramp(25, 45, 4),    // brown hair
    vest:       Palette.ramp(20, 85, 5),    // orange safety vest
    uniform:    Palette.ramp(220, 65, 4),   // blue uniform
    hard_hat:   Palette.ramp(50, 90, 4),    // yellow hard hat
    boots:      Palette.ramp(240, 8, 3),    // dark grey boots
    sonar:      Palette.ramp(0, 5, 3),      // metal grey
    led:        [Palette.c('#00ff00'), Palette.c('#00cc00'), Palette.c('#008800')],
    reflective: Palette.c('#ffffaa'),        // vest stripe
    outline:    Palette.c('#1a0f0f'),        // near-black outline
};

// ============================================================
// MONSTER PALETTE — Tracker
// ============================================================
Palette.monster = {
    coat:       Palette.ramp(5, 15, 5),     // dark reddish-brown
    hood:       Palette.ramp(5, 10, 3),     // even darker hood
    eye:        [Palette.c('#ff2000'), Palette.c('#ff0000'), Palette.c('#cc0000'), Palette.c('#880000')],
    eye_glow:   Palette.c('#ff4400'),
    leg:        Palette.ramp(0, 5, 3),
    particle:   [Palette.c('#ff0000'), Palette.c('#ff4400'), Palette.c('#ff6600')],
    outline:    Palette.c('#0a0505'),
    fade:       { r: 0, g: 0, b: 0, a: 0 },
};

// ============================================================
// TILESET PALETTES
// ============================================================
Palette.hospital = {
    wall:   Palette.ramp(160, 35, 5),    // teal-green
    floor:  Palette.ramp(140, 25, 4),    // dark green floor
    accent: Palette.ramp(80, 60, 3),     // amber/yellow highlights
    white:  Palette.ramp(60, 15, 4),     // off-white (beds, fixtures)
    rust:   Palette.ramp(15, 40, 3),     // rust spots
    shadow: Palette.c('#000000'),
};

Palette.sewer = {
    wall:   Palette.ramp(130, 30, 5),    // moss green
    floor:  Palette.ramp(125, 25, 4),    // dark green floor
    water:  Palette.ramp(200, 50, 4),    // blue-green water
    pipe:   Palette.ramp(25, 35, 4),     // rusty metal pipe
    valve:  Palette.c('#cc2222'),         // red valve
    grate:  Palette.ramp(30, 10, 4),     // dark metal grate
    shadow: Palette.c('#000000'),
};

Palette.biolab = {
    wall:   Palette.ramp(215, 25, 5),     // cool blue-grey
    floor:  Palette.ramp(215, 20, 4),     // cool floor
    warning: Palette.ramp(50, 90, 3),     // yellow warning stripes
    metal:  Palette.ramp(210, 10, 4),     // silver metal
    screen: Palette.c('#00ff88'),          // terminal screen
    liquid: Palette.ramp(160, 70, 3),     // green liquid
    accent: Palette.c('#ff3333'),          // red alarm light
    shadow: Palette.c('#000000'),
};

// ============================================================
// OBJECTS
// ============================================================
Palette.fragment = {
    crystal: Palette.ramp(140, 90, 4),    // green crystal
    glow:    [Palette.c('#88ff88'), Palette.c('#44ff44'), Palette.c('#00ff00'), Palette.c('#00cc00')],
    core:    Palette.c('#ffffff'),
};

Palette.exit = {
    frame:   Palette.ramp(30, 15, 4),     // dark metal frame
    locked:  Palette.c('#881111'),         // red glow (locked)
    unlocked: Palette.c('#11aa11'),        // green glow (unlocked)
};

module.exports = Palette;
