shader_type canvas_item;
render_mode blend_mix;

// CRT scanline effect — post-processes the screen behind this ColorRect.
// Uses a hint_screen_texture uniform to sample the composed scene.

uniform float scanline_opacity : hint_range(0.0, 1.0) = 0.12;
uniform float vignette_strength : hint_range(0.0, 1.0) = 0.35;
uniform float green_tint : hint_range(0.0, 0.1) = 0.03;
uniform float screen_curve : hint_range(0.0, 0.05) = 0.02;
uniform float chromatic_aberration : hint_range(0.0, 2.0) = 0.5;
uniform float time = 0.0;
uniform sampler2D SCREEN_TEXTURE : hint_screen_texture, filter_nearest;

// Simulates a subtle phosphor glow
vec3 phosphor_bloom(vec3 color) {
	float bloom = color.r * 0.05;
	return color + bloom * 0.3;
}

void fragment() {
	// Sample the screen behind this ColorRect (the composed game view)
	vec3 color = texture(SCREEN_TEXTURE, SCREEN_UV).rgb;

	// Chromatic aberration (shift red/blue channels slightly)
	float ca_offset = chromatic_aberration / 640.0;
	float r = texture(SCREEN_TEXTURE, SCREEN_UV + vec2(ca_offset, 0.0)).r;
	float g = color.g;
	float b = texture(SCREEN_TEXTURE, SCREEN_UV - vec2(ca_offset, 0.0)).b;
	color = vec3(r, g, b);

	// Scanlines: every 3rd pixel darkened
	float scanline = 1.0;
	float line = floor(SCREEN_UV.y * 480.0);
	if (mod(line, 3.0) < 1.0) {
		scanline = 1.0 - scanline_opacity;
	}

	// Also add a second scanline pattern (slightly offset)
	float scanline2 = 1.0;
	if (mod(line + 1.0, 3.0) < 1.0) {
		scanline2 = 1.0 - scanline_opacity * 0.5;
	}
	float final_scanline = min(scanline, scanline2);

	// Green phosphor tint
	color.g += green_tint;

	// Vignette (darken edges)
	vec2 center = SCREEN_UV - 0.5;
	float dist = length(center);
	float vignette = 1.0 - dist * vignette_strength * 2.0;
	vignette = smoothstep(0.0, 1.0, vignette);

	// Screen curve effect (subtle darkening at extreme edges)
	float curve = 1.0 - pow(dist * 2.0, 3.0) * screen_curve * 20.0;

	// Subtle phosphor bloom
	vec3 bloomed = phosphor_bloom(color);

	// Compose final color
	vec3 final_color = bloomed * final_scanline * vignette * curve;

	// Subtle flicker (CRT power fluctuation)
	float flicker = 1.0 + sin(time * 30.0 + SCREEN_UV.y * 10.0) * 0.005
		+ sin(time * 47.0) * 0.003;
	final_color *= flicker;

	COLOR = vec4(final_color, 1.0);
}
