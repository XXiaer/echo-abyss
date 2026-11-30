# darkness_controller.gd — Applies the darkness shader to the overlay ColorRect
extends ColorRect

func _ready():
	var shader = load("res://assets/shaders/darkness.gdshader")
	if shader:
		material = ShaderMaterial.new()
		material.shader = shader
		material.set_shader_parameter("sonar_count", 0)
		material.set_shader_parameter("player_position", Vector2(320, 240))
		material.set_shader_parameter("player_glow_radius", 24.0)
		material.set_shader_parameter("screen_size", Vector2(640, 480))
