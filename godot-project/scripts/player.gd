# player.gd — Player controller: movement, sonar, interaction
extends CharacterBody2D
class_name PlayerController

# Signals
signal sonar_fired(level: int, position: Vector2)
signal interact_used()

# Current state
var dir: String = "down"
var is_walking: bool = false
var is_running: bool = false
var fragments: int = 0

# Sonar state
var is_charging: bool = false
var charge_start_time: float = 0.0
var charge_level: int = 0  # 0=none, 1=tap, 2=med, 3=full
var sonar_just_fired: bool = false

# Interaction
var interact_just_pressed: bool = false

# Reference to maze grid (set by game controller)
var map_renderer: Node2D = null

@onready var sprite: AnimatedSprite2D = $AnimatedSprite2D


func _ready():
	pass


func _process(_delta: float):
	_update_animation()


func _physics_process(delta: float):
	_handle_sonar_charge()
	_handle_movement(delta)
	_handle_interaction()


func _handle_sonar_charge():
	# Start charging
	if Input.is_action_just_pressed("sonar") and not is_charging:
		is_charging = true
		charge_start_time = Time.get_ticks_msec() / 1000.0
		charge_level = 0
		sonar_just_fired = false

	# Auto-fire at max charge
	if is_charging:
		var elapsed = Time.get_ticks_msec() / 1000.0 - charge_start_time
		if elapsed >= GameConstants.SONAR_CHARGE_FULL:
			charge_level = 3
			sonar_just_fired = true
			is_charging = false
			_fire_sonar()

	# Release sonar
	if Input.is_action_just_released("sonar") and is_charging:
		var elapsed = Time.get_ticks_msec() / 1000.0 - charge_start_time
		if elapsed < GameConstants.SONAR_CHARGE_TAP:
			charge_level = 1
		elif elapsed < GameConstants.SONAR_CHARGE_MED:
			charge_level = 2
		else:
			charge_level = 3
		sonar_just_fired = true
		is_charging = false
		_fire_sonar()


func _fire_sonar():
	if charge_level > 0:
		sonar_fired.emit(charge_level, global_position)


func _handle_movement(delta: float):
	var move_vec = Input.get_vector("move_left", "move_right", "move_up", "move_down")
	is_running = Input.is_action_pressed("slow_walk")
	is_walking = move_vec.length() > 0.01

	var speed = GameConstants.PLAYER_SLOW_SPEED if is_running else GameConstants.PLAYER_SPEED

	velocity = move_vec * speed

	# Grid-based wall collision — check each axis independently
	if map_renderer and map_renderer.has_method("is_walkable"):
		var half_size = GameConstants.PLAYER_SIZE / 2.0
		var next_x = global_position.x + velocity.x * delta
		var next_y = global_position.y + velocity.y * delta

		# Check X movement (check 3 vertical points at the collision body edge)
		var check_left = not is_walkable_at(next_x - half_size, global_position.y - half_size) \
					  or not is_walkable_at(next_x - half_size, global_position.y) \
					  or not is_walkable_at(next_x - half_size, global_position.y + half_size)
		var check_right = not is_walkable_at(next_x + half_size, global_position.y - half_size) \
					   or not is_walkable_at(next_x + half_size, global_position.y) \
					   or not is_walkable_at(next_x + half_size, global_position.y + half_size)
		if (velocity.x < 0 and check_left) or (velocity.x > 0 and check_right):
			velocity.x = 0

		# Check Y movement (check 3 horizontal points at the collision body edge)
		var check_top = not is_walkable_at(global_position.x - half_size, next_y - half_size) \
					 or not is_walkable_at(global_position.x, next_y - half_size) \
					 or not is_walkable_at(global_position.x + half_size, next_y - half_size)
		var check_bottom = not is_walkable_at(global_position.x - half_size, next_y + half_size) \
						or not is_walkable_at(global_position.x, next_y + half_size) \
						or not is_walkable_at(global_position.x + half_size, next_y + half_size)
		if (velocity.y < 0 and check_top) or (velocity.y > 0 and check_bottom):
			velocity.y = 0

	move_and_slide()

	# Update direction
	if abs(move_vec.x) > abs(move_vec.y):
		dir = "right" if move_vec.x > 0 else "left"
	elif abs(move_vec.y) > 0.01:
		dir = "down" if move_vec.y > 0 else "up"

	# Clamp to map bounds
	var half_size = GameConstants.PLAYER_SIZE / 2.0
	var max_x = GameConstants.MAZE_WIDTH * GameConstants.TILE_SIZE - half_size
	var max_y = GameConstants.MAZE_HEIGHT * GameConstants.TILE_SIZE - half_size
	global_position.x = clampf(global_position.x, half_size, max_x)
	global_position.y = clampf(global_position.y, half_size, max_y)


func is_walkable_at(px: float, py: float) -> bool:
	if not map_renderer: return true
	return map_renderer.is_walkable(px, py)


func _handle_interaction():
	if Input.is_action_just_pressed("interact"):
		interact_just_pressed = true
		interact_used.emit()

	if Input.is_action_just_released("interact"):
		interact_just_pressed = false


func _update_animation():
	var base_anim = "idle" if not is_walking else "walk"

	# Charging override
	if is_charging and dir == "down":
		base_anim = "charge"

	var anim_name = base_anim + "_" + dir
	if sprite.sprite_frames.has_animation(anim_name):
		sprite.play(anim_name)
	elif sprite.sprite_frames.has_animation("idle_down"):
		sprite.play("idle_down")


func consume_sonar_fire() -> int:
	if sonar_just_fired and charge_level > 0:
		var level = charge_level
		sonar_just_fired = false
		charge_level = 0
		return level
	return 0


func consume_interact() -> bool:
	if interact_just_pressed:
		interact_just_pressed = false
		return true
	return false
