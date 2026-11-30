// js/constants.js
'use strict';

const TILE_SIZE = 16;
const MAZE_WIDTH = 50;
const MAZE_HEIGHT = 50;
const CANVAS_WIDTH = 640;
const CANVAS_HEIGHT = 480;

// Tile types
const TILE_FLOOR = 0;
const TILE_WALL = 1;
const TILE_DOOR = 2;
const TILE_EXIT = 3;

// Player
const PLAYER_SPEED = 80;         // pixels per second
const PLAYER_SLOW_SPEED = 30;    // shift-walk
const PLAYER_SIZE = 12;          // collision box

// Sonar charge levels
const SONAR_CHARGE_TAP = 0.3;    // seconds
const SONAR_CHARGE_MED = 0.8;
const SONAR_CHARGE_FULL = 1.5;
const SONAR_RADIUS_TAP = 3 * TILE_SIZE;    // 48px
const SONAR_RADIUS_MED = 6 * TILE_SIZE;    // 96px
const SONAR_RADIUS_FULL = 10 * TILE_SIZE;  // 160px
const SONAR_AFTERGLOW_TAP = 0.3;
const SONAR_AFTERGLOW_MED = 0.6;
const SONAR_AFTERGLOW_FULL = 1.0;
const SONAR_MAX_PARTICLES = 200;

// Monster
const MONSTER_SPEED_SLEEP = 0;
const MONSTER_SPEED_ALERT = 40;
const MONSTER_SPEED_HUNT = 80;
const MONSTER_SPEED_FRENZY = 120;
const MONSTER_HEAR_RADIUS_RUN = 3 * TILE_SIZE;
const MONSTER_HEAR_RADIUS_WALK = 1 * TILE_SIZE;
const MONSTER_HEAR_RADIUS_INTERACT = 5 * TILE_SIZE;
const MONSTER_ALERT_SEARCH_TIME = 5;   // average seconds
const MONSTER_HUNT_DURATION = 20;       // seconds
const MONSTER_FRENZY_DURATION = 10;
const MONSTER_FRENZY_THRESHOLD = 4;     // consecutive sonars to trigger frenzy
const MONSTER_FLANK_CHANCE = 0.4;

// Fragment
const FRAGMENT_PULSE_INTERVAL = 5;    // seconds
const FRAGMENT_PULSE_RADIUS = 2 * TILE_SIZE;

// AI pathfinding grid resolution (coarser than tile grid for performance)
const PATH_GRID_SIZE = TILE_SIZE;     // use same 16px grid

// Colors by floor theme
const THEMES = [
    { // B1: Abandoned Hospital
        wall: '#4a6a5a', wallTop: '#5a7a6a', floor: '#1a2a1e',
        accent: '#aabb88', light: '#ccdd88',
    },
    { // B2: Sewer
        wall: '#3a4a3a', wallTop: '#4a5a4a', floor: '#1a2a1a',
        accent: '#668844', light: '#88aa66',
    },
    { // B3: Bio Lab
        wall: '#4a5a6a', wallTop: '#5a6a7a', floor: '#1a1e2a',
        accent: '#6688aa', light: '#88aacc',
    },
];

// CRT effect
const CRT_SCANLINE_OPACITY = 0.08;
const CRT_VIGNETTE_STRENGTH = 0.7;
const CRT_CHROMATIC_SHIFT = 1;  // pixels
