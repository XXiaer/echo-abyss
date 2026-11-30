# crt_controller.gd — Applies CRT shader to the CRT overlay
extends ColorRect

func _ready():
	var shader = load("res://assets/shaders/crt.gdshader")
	if shader:
		material = ShaderMaterial.new()
		material.shader = shader
