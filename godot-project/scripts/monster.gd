# monster.gd — Tracker monster: 4-state FSM, A* pathfinding
extends CharacterBody2D
class_name TrackerMonster

# States
enum State { SLEEPING, ALERT, HUNTING, FRENZY }

var state: State = State.SLEEPING
var state_timer: float = 0.0
var consecutive_hears: int = 0
var last_heard_position: Vector2 = Vector2.ZERO
var has_heard: bool = false

# Pathfinding
var path: Array[Vector2] = []
var path_index: int = 0
var path_recalc_timer: float = 0.0  # throttle A* recalculation

# Search behavior
var search_timer: float = 0.0

# Player tracking
var last_player_pos: Vector2 = Vector2.ZERO
var last_player_velocity: Vector2 = Vector2.ZERO

# Animation
var dir: String = "down"
var anim_frame: int = 0
var anim_timer: float = 0.0

# Reference to maze (set by game controller)
var maze: Node = null

@onready var sprite: AnimatedSprite2D = $AnimatedSprite2D
@onready var eye_glow: PointLight2D = $EyeGlow


func _ready():
	_update_animation()
	_update_eye_glow()


func hear(source_pos: Vector2, _source_type: String = "sonar"):
	consecutive_hears += 1
	last_heard_position = source_pos
	has_heard = true

	match state:
		State.SLEEPING:
			state = State.ALERT
			state_timer = GameConstants.MONSTER_ALERT_SEARCH_TIME
		State.ALERT:
			state_timer = GameConstants.MONSTER_ALERT_SEARCH_TIME
			if consecutive_hears >= 2:
				state = State.HUNTING
				state_timer = GameConstants.MONSTER_HUNT_DURATION
		State.HUNTING:
			state_timer = GameConstants.MONSTER_HUNT_DURATION
			if consecutive_hears >= GameConstants.MONSTER_FRENZY_THRESHOLD:
				state = State.FRENZY
				state_timer = GameConstants.MONSTER_FRENZY_DURATION
		State.FRENZY:
			state_timer = GameConstants.MONSTER_FRENZY_DURATION


func _physics_process(delta: float):
	if not maze: return

	state_timer -= delta

	# State timer expiry
	match state:
		State.ALERT:
			if state_timer <= 0:
				state = State.SLEEPING
				consecutive_hears = 0
				path.clear()
		State.HUNTING:
			if state_timer <= 0:
				state = State.ALERT
				state_timer = GameConstants.MONSTER_ALERT_SEARCH_TIME
		State.FRENZY:
			if state_timer <= 0:
				state = State.HUNTING
				state_timer = GameConstants.MONSTER_HUNT_DURATION
				consecutive_hears = 0

	# Get player reference from game
	var game = get_tree().get_first_node_in_group("game")
	var player: PlayerController = null
	if game and game.has_method("get_player"):
		player = game.get_player()

	# Track player for prediction
	if player:
		if last_player_pos.length() > 0:
			last_player_velocity = (player.global_position - last_player_pos) / maxf(delta, 0.001)
		last_player_pos = player.global_position

	# Recalculate path in hunting/frenzy — throttled to avoid 60 fps A*
	path_recalc_timer -= delta
	var recalc_interval = 0.15 if state == State.FRENZY else 0.3
	if path_recalc_timer <= 0:
		if (state == State.HUNTING or state == State.FRENZY) and has_heard and player:
			var predict_time = 0.3 if state == State.FRENZY else 1.5
			var pred_pos = player.global_position + last_player_velocity * predict_time
			_set_path_to(pred_pos)
			path_recalc_timer = recalc_interval
		elif has_heard and state != State.SLEEPING and state != State.ALERT:
			_set_path_to(last_heard_position)
			path_recalc_timer = recalc_interval

	# Alert search behavior
	if state == State.ALERT and path.is_empty() and has_heard:
		search_timer -= delta
		if search_timer <= 0:
			search_timer = 1.5 + randf() * 2.0
			var offset_x = (randf() - 0.5) * 4 * GameConstants.TILE_SIZE
			var offset_y = (randf() - 0.5) * 4 * GameConstants.TILE_SIZE
			_set_path_to(last_heard_position + Vector2(offset_x, offset_y))

	# Follow path
	_follow_path(delta)

	# Decay consecutive hears in sleeping
	if state == State.SLEEPING:
		consecutive_hears = maxi(0, consecutive_hears - ceili(delta * 0.5))

	# Movement-based hearing: player movement noise alerts the monster when nearby.
	# is_running == true means "slow walk / sneak" (Ctrl held) — player is quiet.
	# Normal walking (no Ctrl) makes noise that the monster can hear.
	if player and state == State.SLEEPING:
		var dist_to_player = (global_position - player.global_position).length()
		if player.is_walking and not player.is_running:
			if dist_to_player < GameConstants.MONSTER_HEAR_RADIUS_WALK:
				hear(player.global_position, "walk")

	_update_animation()
	_update_eye_glow()


func _follow_path(delta: float):
	var speed = GameConstants.get_monster_speed(_state_to_string())
	if speed <= 0 or path.is_empty(): return

	if path_index >= path.size():
		if state == State.HUNTING or state == State.FRENZY:
			return  # Will recalculate next frame
		else:
			path.clear()
			path_index = 0
		return

	var target = path[path_index]
	var diff = target - global_position
	var dist = diff.length()

	if dist < 2.0:
		path_index += 1
		if path_index >= path.size():
			return
		target = path[path_index]
		diff = target - global_position
		dist = diff.length()

	if dist > 0:
		var move_amount = minf(speed * delta, dist)
		global_position += diff.normalized() * move_amount

		# Update direction
		if abs(diff.x) > abs(diff.y):
			dir = "right" if diff.x > 0 else "left"
		else:
			dir = "down" if diff.y > 0 else "up"


func _set_path_to(target: Vector2):
	var pathfinder = AStarPathfinder.new()
	var found_path = pathfinder.find_path(maze, global_position, target)
	if found_path.size() > 0:
		path = found_path
		path_index = 0

		# Flanking in hunting state
		if state == State.HUNTING and randf() < GameConstants.MONSTER_FLANK_CHANCE and path.size() > 5:
			var first = path[0]
			var d = first - global_position
			# Rotate 90 degrees
			var alt = global_position + Vector2(-d.y, d.x)
			if maze.is_walkable(alt.x, alt.y):
				var alt_path = pathfinder.find_path(maze, alt, target)
				if alt_path.size() > 0:
					alt_path.insert(0, alt)
					path = alt_path
					path_index = 0


func _update_animation():
	match state:
		State.SLEEPING: sprite.play("sleeping")
		State.ALERT: sprite.play("alert")
		State.HUNTING: sprite.play("hunting")
		State.FRENZY: sprite.play("frenzy")


func _update_eye_glow():
	match state:
		State.SLEEPING:
			eye_glow.energy = 0.01
			eye_glow.color = Color(0.8, 0.05, 0.02, 1)
		State.ALERT:
			eye_glow.energy = 0.3
			eye_glow.color = Color(1.0, 0.1, 0.05, 1)
		State.HUNTING:
			eye_glow.energy = 0.7
			eye_glow.color = Color(1.0, 0.08, 0.03, 1)
		State.FRENZY:
			eye_glow.energy = 1.2
			eye_glow.color = Color(1.0, 0.05, 0.02, 1)


func _state_to_string() -> String:
	match state:
		State.SLEEPING: return "sleeping"
		State.ALERT: return "alert"
		State.HUNTING: return "hunting"
		State.FRENZY: return "frenzy"
	return "sleeping"


func caught_player(player: PlayerController) -> bool:
	var diff = global_position - player.global_position
	return diff.length() < GameConstants.TILE_SIZE * 0.8


# ================================================================
# A* Pathfinding helper
# ================================================================
class AStarPathfinder:
	var _maze = null
	var _tile_size: int = 16

	func _key(x: int, y: int) -> int:
		return y * _maze.width + x

	func _heuristic(ax: int, ay: int, bx: int, by: int) -> float:
		var dx2 = abs(ax - bx)
		var dy2 = abs(ay - by)
		return maxf(dx2, dy2) + 0.414 * minf(dx2, dy2)

	func find_path(maze, start: Vector2, goal: Vector2) -> Array[Vector2]:
		_maze = maze
		_tile_size = GameConstants.TILE_SIZE

		var sx = floori(start.x / _tile_size)
		var sy = floori(start.y / _tile_size)
		var gx = floori(goal.x / _tile_size)
		var gy = floori(goal.y / _tile_size)

		# If goal is a wall, find nearest walkable neighbor
		var tgx = gx
		var tgy = gy
		if not _maze.is_walkable(gx * _tile_size + _tile_size / 2.0, gy * _tile_size + _tile_size / 2.0):
			var best_d = INF
			for dy in range(-2, 3):
				for dx in range(-2, 3):
					var nx = gx + dx
					var ny = gy + dy
					if nx >= 0 and nx < _maze.width and ny >= 0 and ny < _maze.height:
						if _maze.is_walkable(nx * _tile_size + _tile_size / 2.0, ny * _tile_size + _tile_size / 2.0):
							var d = abs(dx) + abs(dy)
							if d < best_d:
								best_d = d
								tgx = nx
								tgy = ny

		var open_set = {}
		var came_from = {}
		var g_score = {}
		var f_score = {}

		var start_key = _key(sx, sy)
		g_score[start_key] = 0.0
		f_score[start_key] = _heuristic(sx, sy, tgx, tgy)
		open_set[start_key] = f_score[start_key]

		while open_set.size() > 0:
			# Find lowest f_score in open set
			var current_key: int = -1
			var lowest = INF
			for k in open_set:
				if f_score.get(k, INF) < lowest:
					lowest = f_score[k]
					current_key = k

			if current_key == -1: break

			var cx = current_key % _maze.width
			var cy = floori(current_key / _maze.width)

			if cx == tgx and cy == tgy:
				# Reconstruct path
				var result: Array[Vector2] = []
				var ck = _key(tgx, tgy)
				while came_from.has(ck):
					var prev = came_from[ck]
					result.insert(0, Vector2(prev.x * _tile_size + _tile_size / 2.0,
											 prev.y * _tile_size + _tile_size / 2.0))
					ck = _key(prev.x, prev.y)
				return result

			open_set.erase(current_key)

			# 8-direction neighbors
			var neighbors = [
				{"x": cx, "y": cy - 1, "cost": 1.0},
				{"x": cx, "y": cy + 1, "cost": 1.0},
				{"x": cx - 1, "y": cy, "cost": 1.0},
				{"x": cx + 1, "y": cy, "cost": 1.0},
				{"x": cx - 1, "y": cy - 1, "cost": 1.414},
				{"x": cx + 1, "y": cy - 1, "cost": 1.414},
				{"x": cx - 1, "y": cy + 1, "cost": 1.414},
				{"x": cx + 1, "y": cy + 1, "cost": 1.414},
			]

			for n in neighbors:
				var nx = n["x"]
				var ny = n["y"]
				if nx < 0 or nx >= _maze.width or ny < 0 or ny >= _maze.height: continue
				if not _maze.is_walkable(nx * _tile_size + _tile_size / 2.0, ny * _tile_size + _tile_size / 2.0): continue

				# Corner-cutting check for diagonals
				if n["cost"] > 1.0:
					if not _maze.is_walkable(cx * _tile_size + _tile_size / 2.0, ny * _tile_size + _tile_size / 2.0): continue
					if not _maze.is_walkable(nx * _tile_size + _tile_size / 2.0, cy * _tile_size + _tile_size / 2.0): continue

				var nk = _key(nx, ny)
				var tentative_g = g_score.get(current_key, INF) + n["cost"]
				if tentative_g < g_score.get(nk, INF):
					came_from[nk] = {"x": cx, "y": cy}
					g_score[nk] = tentative_g
					f_score[nk] = tentative_g + _heuristic(nx, ny, tgx, tgy)
					open_set[nk] = f_score[nk]

		return []
