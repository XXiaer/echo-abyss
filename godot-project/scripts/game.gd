# game.gd — Main game controller: level loading, entity management, HUD updates
extends Node2D
class_name GameController

const FRAGMENTS_PER_FLOOR = 3
const TOTAL_FLOORS = 3
const MazeGenScript = preload("res://scripts/maze_generator.gd")
var player_scene = preload("res://scenes/player.tscn")
var monster_scene = preload("res://scenes/monster.tscn")
var fragment_scene = preload("res://scenes/fragment.tscn")
const TILESET_PATHS = [
	"res://assets/tilesets/hospital/tileset_hospital.png",
	"res://assets/tilesets/sewer/tileset_sewer.png",
	"res://assets/tilesets/biolab/tileset_biolab.png",
]

var current_floor: int = 0
var fragments_collected: int = 0
var maze_grid: Array[Array] = []
var maze_rooms: Array = []
var player: CharacterBody2D = null
var monster: CharacterBody2D = null
var sonar_pulses: Array = []
var maze_ref = null  # MazeGenerator instance for pathfinding

@onready var map_renderer: Node2D = $MapRenderer
@onready var entity_layer: CanvasLayer = $EntityLayer
@onready var fragments_container: Node2D = $EntityLayer/Fragments
@onready var exit_sprite: Sprite2D = $EntityLayer/ExitGate
@onready var darkness_overlay: ColorRect = $DarknessLayer/DarknessOverlay
@onready var crt_overlay: ColorRect = $CRTLayer/CRTOverlay
@onready var camera: Camera2D = $Camera2D
@onready var hud_fragments: Label = $HUD/HUDPanel/FragmentLabel
@onready var hud_charge: ProgressBar = $HUD/HUDPanel/ChargeBar
@onready var hud_monster: Label = $HUD/HUDPanel/MonsterLabel
@onready var hud_floor: Label = $HUD/HUDPanel/FloorLabel
@onready var hud_message: Label = $HUD/HUDPanel/MessageLabel


func _ready():
	add_to_group("game")
	print("[Game] Starting Echo Abyss...")

	if crt_overlay:
		var crt_shader = load("res://assets/shaders/crt.gdshader")
		if crt_shader:
			var mat = ShaderMaterial.new()
			mat.shader = crt_shader
			crt_overlay.material = mat

	# Darkness shader: the DarknessOverlay node already has
	# its own script (darkness_controller.gd) that applies the shader

	_show_title()

	# Wait for SPACE press; auto-start when running headless (e.g. CI / --check-only)
	if DisplayServer.get_name() == "headless":
		await get_tree().create_timer(0.1).timeout
	else:
		await _wait_for_space()

	_load_floor(0)
	print("[Game] Ready.")


func _wait_for_space():
	await get_tree().process_frame
	while true:
		if Input.is_action_just_pressed("sonar"):
			# Consume the press frame so the player doesn't immediately charge sonar
			await get_tree().process_frame
			return
		await get_tree().process_frame


func _load_floor(floor_index: int):
	print("[Game] Loading floor %d..." % floor_index)
	current_floor = floor_index
	fragments_collected = 0
	sonar_pulses.clear()

	# Clear entities
	for child in fragments_container.get_children():
		child.queue_free()
	if player:
		player.queue_free()
	if monster:
		monster.queue_free()

	# Generate maze
	var gen = MazeGenScript.new(GameConstants.MAZE_WIDTH, GameConstants.MAZE_HEIGHT, floor_index)
	var result = gen.generate()
	maze_grid = result["grid"]
	maze_rooms = result["rooms"]
	maze_ref = gen

	# Render map
	if map_renderer.has_method("setup"):
		map_renderer.setup(TILESET_PATHS[floor_index], maze_grid)
	print("[Game]   Maze generated: %d rooms, %dx%d grid" % [maze_rooms.size(), gen.width, gen.height])

	# Spawn player
	var first_room = maze_rooms[0]
	var px = (first_room.center_x + 0.5) * GameConstants.TILE_SIZE
	var py = (first_room.center_y + 0.5) * GameConstants.TILE_SIZE
	player = player_scene.instantiate()
	player.global_position = Vector2(px, py)
	player.set("map_renderer", map_renderer)
	if player.has_signal("sonar_fired"):
		player.sonar_fired.connect(_on_sonar_fired)
	entity_layer.add_child(player)
	print("[Game]   Player spawned at (%.0f, %.0f)" % [px, py])

	# Spawn monster — furthest room
	var spawn_room = first_room
	var max_dist = -1.0
	for room in maze_rooms:
		var d = Vector2(room.center_x - first_room.center_x, room.center_y - first_room.center_y).length()
		if d > max_dist:
			max_dist = d
			spawn_room = room

	var mx = (spawn_room.center_x + 0.5) * GameConstants.TILE_SIZE
	var my = (spawn_room.center_y + 0.5) * GameConstants.TILE_SIZE
	monster = monster_scene.instantiate()
	monster.global_position = Vector2(mx, my)
	# Give monster access to maze for pathfinding
	monster.set("maze", map_renderer)
	entity_layer.add_child(monster)
	print("[Game]   Monster spawned at (%.0f, %.0f)" % [mx, my])

	# Spawn fragments
	for y in range(gen.height):
		for x in range(gen.width):
			if maze_grid[y][x] == GameConstants.TILE_FRAGMENT:
				var frag = fragment_scene.instantiate()
				frag.global_position = Vector2((x + 0.5) * GameConstants.TILE_SIZE,
											   (y + 0.5) * GameConstants.TILE_SIZE)
				if frag.has_signal("body_entered"):
					frag.body_entered.connect(_on_fragment_body_entered.bind(frag))
				fragments_container.add_child(frag)

	# Spawn exit
	for y in range(gen.height):
		for x in range(gen.width):
			if maze_grid[y][x] == GameConstants.TILE_EXIT:
				exit_sprite.global_position = Vector2((x + 0.5) * GameConstants.TILE_SIZE,
													  (y + 0.5) * GameConstants.TILE_SIZE)
				exit_sprite.visible = true
				exit_sprite.texture = load("res://assets/sprites/props/exit_locked.png")

	# Camera
	camera.global_position = player.global_position

	# HUD
	hud_floor.text = GameConstants.FLOOR_NAMES[floor_index]
	hud_fragments.text = "Fragments: 0/%d" % FRAGMENTS_PER_FLOOR
	var parts = GameConstants.FLOOR_NAMES[floor_index].split(":")
	hud_message.text = "Entering " + parts[1].strip_edges() if parts.size() > 1 else ""
	await get_tree().create_timer(2.0).timeout
	hud_message.text = ""


func _process(delta: float):
	if not player or not monster: return

	# Camera follow
	camera.global_position = camera.global_position.lerp(player.global_position, delta * 8.0)

	# Darkness shader
	_update_darkness_shader()

	# CRT time
	if crt_overlay and crt_overlay.material and crt_overlay.material is ShaderMaterial:
		crt_overlay.material.set_shader_parameter("time", Time.get_ticks_msec() / 1000.0)

	# HUD
	hud_charge.value = _get_charge_percent()
	hud_monster.text = "Monster: " + _monster_state_text()

	# Monster catches player
	if monster.has_method("caught_player") and monster.caught_player(player):
		_game_over()

	# Interact
	if player.has_method("consume_interact") and player.consume_interact():
		if not _try_collect_fragment_nearby() and fragments_collected >= FRAGMENTS_PER_FLOOR:
			_check_exit_nearby()


func _world_to_screen(wp: Vector2, cam_pos: Vector2, cam_zoom: Vector2, screen_center: Vector2) -> Vector2:
	return (wp - cam_pos) * cam_zoom + screen_center


func _update_darkness_shader():
	if not darkness_overlay or not darkness_overlay.material: return
	var mat: ShaderMaterial = darkness_overlay.material

	# Convert world coordinates to screen coordinates for the CanvasLayer shader.
	# world → screen: offset by camera position, scale by camera zoom.
	var cam_pos: Vector2 = camera.global_position
	var cam_zoom: Vector2 = camera.zoom
	var viewport_size: Vector2 = get_viewport().get_visible_rect().size
	var screen_center: Vector2 = viewport_size / 2.0

	mat.set_shader_parameter("player_position", _world_to_screen(player.global_position, cam_pos, cam_zoom, screen_center))
	mat.set_shader_parameter("player_glow_radius", 160.0 * cam_zoom.x)
	mat.set_shader_parameter("screen_size", viewport_size)

	# Sonar pulses — compute alpha from elapsed time, purge expired
	var now_ms = Time.get_ticks_msec()
	var alive_pulses: Array = []
	for p in sonar_pulses:
		var elapsed = (now_ms - p["start_ms"]) / p["duration_ms"]
		if elapsed >= 1.0:
			continue  # expired — skip
		p["alpha"] = 1.0 - elapsed
		alive_pulses.append(p)
	sonar_pulses = alive_pulses
	var pulse_arr: Array[Vector4] = []
	pulse_arr.resize(8)
	for i in range(mini(sonar_pulses.size(), 8)):
		var p = sonar_pulses[i]
		var sp = _world_to_screen(p["pos"], cam_pos, cam_zoom, screen_center)
		pulse_arr[i] = Vector4(sp.x, sp.y, p["radius"] * cam_zoom.x, p["alpha"])
	mat.set_shader_parameter("sonar_pulses", pulse_arr)
	mat.set_shader_parameter("sonar_count", mini(sonar_pulses.size(), 8))

	# Fragment pulses
	var frag_arr: Array[Vector4] = []
	frag_arr.resize(16)
	var idx = 0
	for frag in fragments_container.get_children():
		if idx >= 16: break
		if frag is Area2D:
			var t = Time.get_ticks_msec() / 1000.0
			var alpha = 0.3 + 0.25 * sin(t * 2.0 + frag.global_position.x * 0.1)
			var fp = _world_to_screen(frag.global_position, cam_pos, cam_zoom, screen_center)
			frag_arr[idx] = Vector4(fp.x, fp.y,
									GameConstants.FRAGMENT_PULSE_RADIUS * cam_zoom.x, alpha)
			idx += 1
	mat.set_shader_parameter("fragment_pulses", frag_arr)
	mat.set_shader_parameter("fragment_count", idx)


func _on_sonar_fired(level: int, pos: Vector2):
	if not monster: return
	var radius = float(GameConstants.get_sonar_radius(level))
	var afterglow = GameConstants.get_afterglow(level)

	sonar_pulses.append({
		"pos": pos,
		"radius": radius,
		"alpha": 1.0,
		"start_ms": Time.get_ticks_msec(),
		"duration_ms": afterglow * 1000.0
	})

	if monster.has_method("hear"):
		monster.hear(pos, "sonar")

	hud_message.text = "SONAR! Level %d" % level
	await get_tree().create_timer(1.0).timeout
	if hud_message.text.begins_with("SONAR"):
		hud_message.text = ""


func _on_fragment_body_entered(body: Node2D, frag: Area2D):
	if body != player: return
	fragments_collected += 1
	hud_fragments.text = "Fragments: %d/%d" % [fragments_collected, FRAGMENTS_PER_FLOOR]

	var tx = floori(frag.global_position.x / GameConstants.TILE_SIZE)
	var ty = floori(frag.global_position.y / GameConstants.TILE_SIZE)
	if tx >= 0 and tx < GameConstants.MAZE_WIDTH and ty >= 0 and ty < GameConstants.MAZE_HEIGHT:
		maze_grid[ty][tx] = GameConstants.TILE_FLOOR

	frag.queue_free()
	if monster and monster.has_method("hear"):
		monster.hear(frag.global_position, "fragment")

	if fragments_collected >= FRAGMENTS_PER_FLOOR:
		exit_sprite.texture = load("res://assets/sprites/props/exit_unlocked.png")
		hud_message.text = "EXIT UNLOCKED!"
		await get_tree().create_timer(2.0).timeout
		if hud_message.text == "EXIT UNLOCKED!":
			hud_message.text = ""


func _try_collect_fragment_nearby() -> bool:
	var px = player.global_position.x
	var py = player.global_position.y
	var tx = floori(px / GameConstants.TILE_SIZE)
	var ty = floori(py / GameConstants.TILE_SIZE)

	for dy in range(-1, 2):
		for dx in range(-1, 2):
			var cx = tx + dx; var cy = ty + dy
			if cx < 0 or cx >= GameConstants.MAZE_WIDTH or cy < 0 or cy >= GameConstants.MAZE_HEIGHT:
				continue
			if maze_grid[cy][cx] == GameConstants.TILE_FRAGMENT:
				fragments_collected += 1
				maze_grid[cy][cx] = GameConstants.TILE_FLOOR
				hud_fragments.text = "Fragments: %d/%d" % [fragments_collected, FRAGMENTS_PER_FLOOR]

				var frag_pos = Vector2((cx + 0.5) * GameConstants.TILE_SIZE, (cy + 0.5) * GameConstants.TILE_SIZE)
				for frag in fragments_container.get_children():
					if (frag.global_position - frag_pos).length() < 4:
						if monster and monster.has_method("hear"):
							monster.hear(frag.global_position, "fragment")
						frag.queue_free()
						break

				if fragments_collected >= FRAGMENTS_PER_FLOOR:
					exit_sprite.texture = load("res://assets/sprites/props/exit_unlocked.png")
					hud_message.text = "EXIT UNLOCKED!"
				return true
	return false


func _check_exit_nearby():
	var pt = Vector2i(
		floori(player.global_position.x / GameConstants.TILE_SIZE),
		floori(player.global_position.y / GameConstants.TILE_SIZE)
	)
	for y in range(maze_grid.size()):
		for x in range(maze_grid[0].size()):
			if maze_grid[y][x] == GameConstants.TILE_EXIT:
				if abs(x - pt.x) <= 1 and abs(y - pt.y) <= 1:
					_advance_floor()
					return


func _advance_floor():
	if current_floor + 1 >= TOTAL_FLOORS:
		_win_game()
		return
	hud_message.text = "Descending..."
	await get_tree().create_timer(1.5).timeout
	_load_floor(current_floor + 1)


func _game_over():
	hud_message.text = "CAUGHT! Press R to restart"
	set_process(false)


func _win_game():
	hud_message.text = "ESCAPED! You Win!"
	set_process(false)


func _show_title():
	hud_floor.text = "ECHO ABYSS"
	hud_fragments.text = ""
	hud_monster.text = ""
	hud_charge.value = 0
	hud_message.text = "Press SPACE..."


func _get_charge_percent() -> float:
	if not player or not player.has_method("is_charging"): return 0.0
	if not player.is_charging: return 0.0
	var elapsed = Time.get_ticks_msec() / 1000.0 - player.charge_start_time
	return clampf(elapsed / GameConstants.SONAR_CHARGE_FULL * 100.0, 0.0, 100.0)


func _monster_state_text() -> String:
	if not monster or not monster.has_method("_state_to_string"): return "???"
	return monster._state_to_string()


func _unhandled_input(event: InputEvent):
	if event.is_action_pressed("restart"):
		get_tree().reload_current_scene()


func get_player():
	return player
