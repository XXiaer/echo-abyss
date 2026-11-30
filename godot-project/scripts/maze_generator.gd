# maze_generator.gd — BSP room placement + corridor carving
class_name MazeGenerator
extends RefCounted

class Room:
	var x: int
	var y: int
	var w: int
	var h: int
	var center_x: int
	var center_y: int

	func _init(_x, _y, _w, _h):
		x = _x; y = _y; w = _w; h = _h
		center_x = floori(x + w / 2.0)
		center_y = floori(y + h / 2.0)


var width: int
var height: int
var grid: Array[Array] = []
var rooms: Array[Room] = []
var theme_index: int = 0

func _init(w: int, h: int, theme: int = 0):
	width = w
	height = h
	theme_index = theme

func generate() -> Dictionary:
	# Step 1: Fill with walls
	grid.clear()
	for y in range(height):
		var row: Array[int] = []
		row.resize(width)
		row.fill(GameConstants.TILE_WALL)
		grid.append(row)

	# Step 2: Place rooms
	_place_rooms()

	# Step 3: Connect with corridors
	_connect_rooms()

	# Step 4: Place fragments
	_place_fragments()

	# Step 5: Place exit
	_place_exit()

	# Step 6: Smooth walls
	_smooth()

	return { "grid": grid, "rooms": rooms, "theme": theme_index }


func _place_rooms():
	var min_rooms = 3
	var max_rooms = 6
	var target_rooms = min_rooms + randi_range(0, max_rooms - min_rooms)
	var min_size = 5
	var max_size = 10
	var margin = 2
	var attempts = 0
	var max_attempts = 200

	while rooms.size() < target_rooms and attempts < max_attempts:
		attempts += 1
		var rw = min_size + randi_range(0, max_size - min_size)
		var rh = min_size + randi_range(0, max_size - min_size)
		var rx = margin + randi_range(0, width - rw - margin * 2 - 1)
		var ry = margin + randi_range(0, height - rh - margin * 2 - 1)

		# Check overlap with 2-tile padding
		var overlaps = false
		for room in rooms:
			if rx - 2 < room.x + room.w and rx + rw + 2 > room.x \
			   and ry - 2 < room.y + room.h and ry + rh + 2 > room.y:
				overlaps = true
				break
		if overlaps: continue

		# Carve room
		var room = Room.new(rx, ry, rw, rh)
		rooms.append(room)
		for ry2 in range(ry, ry + rh):
			for rx2 in range(rx, rx + rw):
				grid[ry2][rx2] = GameConstants.TILE_FLOOR


func _connect_rooms():
	if rooms.size() < 2: return
	var connected: Array[int] = [0]

	while connected.size() < rooms.size():
		var best_dist: float = INF
		var best_a = -1
		var best_b = -1

		for a in connected:
			for b in range(rooms.size()):
				if connected.has(b): continue
				var ra = rooms[a]
				var rb = rooms[b]
				var dist = abs(ra.center_x - rb.center_x) + abs(ra.center_y - rb.center_y)
				if dist < best_dist:
					best_dist = dist
					best_a = a
					best_b = b

		if best_b == -1: break
		connected.append(best_b)
		_carve_corridor(rooms[best_a].center_x, rooms[best_a].center_y,
						rooms[best_b].center_x, rooms[best_b].center_y)


func _carve_corridor(x1, y1, x2, y2):
	var cx = x1
	var cy = y1

	if randf() < 0.5:
		# Horizontal then vertical
		while cx != x2:
			_set_floor(cx, cy)
			cx += 1 if cx < x2 else -1
		while cy != y2:
			_set_floor(cx, cy)
			cy += 1 if cy < y2 else -1
	else:
		# Vertical then horizontal
		while cy != y2:
			_set_floor(cx, cy)
			cy += 1 if cy < y2 else -1
		while cx != x2:
			_set_floor(cx, cy)
			cx += 1 if cx < x2 else -1
	_set_floor(x2, y2)


func _set_floor(x, y):
	if x > 0 and x < width - 1 and y > 0 and y < height - 1:
		grid[y][x] = GameConstants.TILE_FLOOR


func _place_fragments():
	var placed = 0
	var attempts = 0
	while placed < 3 and attempts < 100:
		attempts += 1
		var room_idx = placed if placed < rooms.size() else randi_range(0, rooms.size() - 1)
		var room = rooms[room_idx]
		var fx = room.x + 1 + randi_range(0, room.w - 3)
		var fy = room.y + 1 + randi_range(0, room.h - 3)
		if grid[fy][fx] == GameConstants.TILE_FLOOR:
			grid[fy][fx] = GameConstants.TILE_FRAGMENT
			placed += 1


func _place_exit():
	var last_room = rooms[rooms.size() - 1]
	var ex = last_room.center_x
	var ey = last_room.center_y
	if grid[ey][ex] == GameConstants.TILE_FLOOR:
		grid[ey][ex] = GameConstants.TILE_EXIT
	else:
		for dy in range(last_room.h):
			for dx in range(last_room.w):
				if grid[last_room.y + dy][last_room.x + dx] == GameConstants.TILE_FLOOR:
					grid[last_room.y + dy][last_room.x + dx] = GameConstants.TILE_EXIT
					return


func _smooth():
	for y in range(1, height - 1):
		for x in range(1, width - 1):
			if grid[y][x] != GameConstants.TILE_WALL: continue
			var floor_neighbors = 0
			if grid[y-1][x] == GameConstants.TILE_FLOOR: floor_neighbors += 1
			if grid[y+1][x] == GameConstants.TILE_FLOOR: floor_neighbors += 1
			if grid[y][x-1] == GameConstants.TILE_FLOOR: floor_neighbors += 1
			if grid[y][x+1] == GameConstants.TILE_FLOOR: floor_neighbors += 1
			if floor_neighbors >= 3:
				grid[y][x] = GameConstants.TILE_FLOOR


func is_walkable(px: float, py: float) -> bool:
	var tx = floori(px / GameConstants.TILE_SIZE)
	var ty = floori(py / GameConstants.TILE_SIZE)
	if tx < 0 or tx >= width or ty < 0 or ty >= height: return false
	return grid[ty][tx] != GameConstants.TILE_WALL


func get_tile(px: float, py: float) -> int:
	var tx = floori(px / GameConstants.TILE_SIZE)
	var ty = floori(py / GameConstants.TILE_SIZE)
	if tx < 0 or tx >= width or ty < 0 or ty >= height: return GameConstants.TILE_WALL
	return grid[ty][tx]


func get_tile_cell(tx: int, ty: int) -> int:
	if tx < 0 or tx >= width or ty < 0 or ty >= height: return GameConstants.TILE_WALL
	return grid[ty][tx]
