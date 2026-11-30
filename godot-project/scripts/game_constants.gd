# game_constants.gd
# Autoload singleton — game-wide constants available everywhere
extends Node

# Tile / Map
const TILE_SIZE: int = 16
const MAZE_WIDTH: int = 50
const MAZE_HEIGHT: int = 50
const VIEW_W: int = 640
const VIEW_H: int = 480

# Tile types
const TILE_FLOOR: int = 0
const TILE_WALL: int = 1
const TILE_FRAGMENT: int = 2
const TILE_EXIT: int = 3

# Player
const PLAYER_SPEED: float = 80.0
const PLAYER_SLOW_SPEED: float = 30.0
const PLAYER_SIZE: int = 12

# Sonar
const SONAR_CHARGE_TAP: float = 0.3
const SONAR_CHARGE_MED: float = 0.8
const SONAR_CHARGE_FULL: float = 1.5
const SONAR_RADIUS_TAP: int = 48
const SONAR_RADIUS_MED: int = 96
const SONAR_RADIUS_FULL: int = 160
const SONAR_AFTERGLOW_TAP: float = 0.3
const SONAR_AFTERGLOW_MED: float = 0.6
const SONAR_AFTERGLOW_FULL: float = 1.0
const SONAR_MAX_PARTICLES: int = 200

# Monster
const MONSTER_SPEED_SLEEP: float = 0.0
const MONSTER_SPEED_ALERT: float = 40.0
const MONSTER_SPEED_HUNT: float = 80.0
const MONSTER_SPEED_FRENZY: float = 120.0
const MONSTER_HEAR_RADIUS_RUN: int = 48
const MONSTER_HEAR_RADIUS_WALK: int = 16
const MONSTER_HEAR_RADIUS_INTERACT: int = 80
const MONSTER_ALERT_SEARCH_TIME: float = 5.0
const MONSTER_HUNT_DURATION: float = 20.0
const MONSTER_FRENZY_DURATION: float = 10.0
const MONSTER_FRENZY_THRESHOLD: int = 4
const MONSTER_FLANK_CHANCE: float = 0.4

# Fragment
const FRAGMENT_PULSE_INTERVAL: float = 5.0
const FRAGMENT_PULSE_RADIUS: int = 32

# CRT
const CRT_SCANLINE_OPACITY: float = 0.08
const CRT_VIGNETTE_STRENGTH: float = 0.7

# Theme colours by floor
const THEMES: Array[Dictionary] = [
    { # B1: Abandoned Hospital
        wall = Color("4a6a5a"), wall_top = Color("5a7a6a"), floor = Color("1a2a1e"),
        accent = Color("aabb88"), light = Color("ccdd88"),
    },
    { # B2: Sewer
        wall = Color("3a4a3a"), wall_top = Color("4a5a4a"), floor = Color("1a2a1a"),
        accent = Color("668844"), light = Color("88aa66"),
    },
    { # B3: Bio Lab
        wall = Color("4a5a6a"), wall_top = Color("5a6a7a"), floor = Color("1a1e2a"),
        accent = Color("6688aa"), light = Color("88aacc"),
    },
]

const FLOOR_NAMES: Array[String] = [
    "B1: ABANDONED HOSPITAL",
    "B2: SEWER SYSTEM",
    "B3: BIO-RESEARCH LAB"
]

func get_sonar_radius(level: int) -> int:
    match level:
        1: return SONAR_RADIUS_TAP
        2: return SONAR_RADIUS_MED
        3: return SONAR_RADIUS_FULL
    return SONAR_RADIUS_TAP

func get_afterglow(level: int) -> float:
    match level:
        1: return SONAR_AFTERGLOW_TAP
        2: return SONAR_AFTERGLOW_MED
        3: return SONAR_AFTERGLOW_FULL
    return SONAR_AFTERGLOW_TAP

func get_monster_speed(state: String) -> float:
    match state:
        "sleeping": return MONSTER_SPEED_SLEEP
        "alert": return MONSTER_SPEED_ALERT
        "hunting": return MONSTER_SPEED_HUNT
        "frenzy": return MONSTER_SPEED_FRENZY
    return 0.0
