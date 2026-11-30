# map_renderer.gd — Draws the tile-based maze using Godot's _draw()
extends Node2D

# Public grid access
var grid: Array[Array] = []
var width: int = 0
var height: int = 0

# Tile textures
var tileset: Texture2D = null
var tile_size: int = 16
var cols: int = 8  # tiles per row in spritesheet

func setup(tileset_path: String, _grid: Array[Array]):
	grid = _grid
	height = grid.size()
	width = grid[0].size() if height > 0 else 0
	if ResourceLoader.exists(tileset_path):
		tileset = load(tileset_path)
	queue_redraw()

func _draw():
	if not tileset or grid.is_empty(): return

	var ts = tile_size
	for y in range(height):
		var row = grid[y]
		for x in range(width):
			var tile = row[x]
			var src_rect = _get_tile_rect(tile, x, y)
			draw_texture_rect_region(tileset,
				Rect2(x * ts, y * ts, ts, ts),
				src_rect)

func _get_tile_rect(tile: int, x: int, y: int) -> Rect2:
	var ts = tile_size
	if tile == GameConstants.TILE_WALL:
		# Row 0, columns 0-3 (wall variants)
		var v = (x * 7 + y * 13) % 4
		return Rect2(v * ts, 0, ts, ts)
	else:
		# Floor: columns 4-7, row 0
		var v = (x * 3 + y * 7) % 4
		return Rect2((4 + v) * ts, 0, ts, ts)

# Walkability check — used by pathfinding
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
