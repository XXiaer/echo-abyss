// generate.js — Main entry point for Echo Abyss sprite generator
// Generates all pixel art assets as PNG files for Godot 4 project
'use strict';

const fs = require('fs');
const path = require('path');

const player = require('./draw-player');
const monster = require('./draw-monster');
const tiles = require('./draw-tiles');
const objects = require('./draw-objects');

const OUT_DIR = path.join(__dirname, '..', 'godot-project', 'assets');

function ensureDir(dir) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

function main() {
    console.log('=== Echo Abyss Pixel Art Generator ===\n');

    // ---- PLAYER ----
    console.log('[Player Sprites]');
    ensureDir(path.join(OUT_DIR, 'sprites', 'player'));

    // Build full sprite sheet
    const playerSheet = player.buildPlayerSpriteSheet();
    playerSheet.save(path.join(OUT_DIR, 'sprites', 'player', 'player.png'));

    // Build individual frames for Godot SpriteFrames
    const frames = player.buildPlayerSpriteFrames();
    for (const [key, buf] of Object.entries(frames)) {
        buf.save(path.join(OUT_DIR, 'sprites', 'player', `${key}.png`));
    }

    // ---- MONSTER ----
    console.log('\n[Monster Sprites]');
    ensureDir(path.join(OUT_DIR, 'sprites', 'monster'));

    const monsterSheet = monster.buildMonsterSpriteSheet();
    monsterSheet.save(path.join(OUT_DIR, 'sprites', 'monster', 'tracker.png'));

    // Individual state frames
    monster.drawMonsterSleeping().save(path.join(OUT_DIR, 'sprites', 'monster', 'sleeping.png'));
    monster.drawMonsterAlert().save(path.join(OUT_DIR, 'sprites', 'monster', 'alert.png'));
    monster.drawMonsterHunting().save(path.join(OUT_DIR, 'sprites', 'monster', 'hunting.png'));
    monster.drawMonsterFrenzy().save(path.join(OUT_DIR, 'sprites', 'monster', 'frenzy.png'));

    // ---- FRAGMENTS ----
    console.log('\n[Fragment Sprites]');
    ensureDir(path.join(OUT_DIR, 'sprites', 'fragments'));

    const fragSheet = objects.buildFragmentSheet();
    fragSheet.save(path.join(OUT_DIR, 'sprites', 'fragments', 'fragment.png'));

    for (let f = 0; f < 4; f++) {
        objects.drawFragment(f).save(path.join(OUT_DIR, 'sprites', 'fragments', `fragment_${f}.png`));
    }

    // ---- PROPS ----
    console.log('\n[Props & Objects]');
    ensureDir(path.join(OUT_DIR, 'sprites', 'props'));

    const objSheet = objects.buildObjectsSheet();
    objSheet.save(path.join(OUT_DIR, 'sprites', 'props', 'objects.png'));

    objects.drawExitGate(false).save(path.join(OUT_DIR, 'sprites', 'props', 'exit_locked.png'));
    objects.drawExitGate(true).save(path.join(OUT_DIR, 'sprites', 'props', 'exit_unlocked.png'));
    objects.drawSonarParticle().save(path.join(OUT_DIR, 'sprites', 'props', 'sonar_particle.png'));
    objects.drawWallSpark(0).save(path.join(OUT_DIR, 'sprites', 'props', 'wall_spark_0.png'));
    objects.drawWallSpark(1).save(path.join(OUT_DIR, 'sprites', 'props', 'wall_spark_1.png'));

    // CRT
    objects.drawCRTSscanline().save(path.join(OUT_DIR, 'sprites', 'props', 'crt_scanline.png'));

    // ---- TILESETS ----
    console.log('\n[Tilesets]');
    const themes = ['hospital', 'sewer', 'biolab'];
    const themeDirs = { hospital: 'hospital', sewer: 'sewer', biolab: 'biolab' };

    for (const theme of themes) {
        ensureDir(path.join(OUT_DIR, 'tilesets', themeDirs[theme]));
        const tileset = tiles.buildTileset(theme);
        tileset.save(path.join(OUT_DIR, 'tilesets', themeDirs[theme], `tileset_${theme}.png`));
    }

    // ---- SUMMARY ----
    console.log('\n=== Generation Complete ===');
    console.log(`Output directory: ${OUT_DIR}`);
    console.log('\nFiles generated:');
    listFiles(OUT_DIR);
}

function listFiles(dir, prefix = '') {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
        if (entry.isDirectory()) {
            console.log(`${prefix}📁 ${entry.name}/`);
            listFiles(path.join(dir, entry.name), prefix + '  ');
        } else if (entry.name.endsWith('.png')) {
            const stat = fs.statSync(path.join(dir, entry.name));
            const kb = (stat.size / 1024).toFixed(1);
            console.log(`${prefix}🖼  ${entry.name} (${kb} KB)`);
        }
    }
}

main();
