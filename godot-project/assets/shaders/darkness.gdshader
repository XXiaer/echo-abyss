shader_type canvas_item;
render_mode blend_mix;

// Sonar pulse data (up to 8 simultaneous pulses)
// xy = world position, z = radius, w = falloff sharpness
uniform vec4 sonar_pulses[8];
uniform int sonar_count = 0;
uniform float global_time = 0.0;

// Player's constant personal glow
uniform vec2 player_position = vec2(0.0);
uniform float player_glow_radius = 24.0;

// Darkness color (blue-ish black for atmosphere)
uniform vec4 darkness_color : source_color = vec4(0.02, 0.01, 0.06, 0.96);

// Fragment pulse positions
uniform vec4 fragment_pulses[16];
uniform int fragment_count = 0;

// Screen size in pixels (for coordinate mapping)
uniform vec2 screen_size = vec2(640.0, 480.0);

void fragment() {
	// Map UV to world position (assumes darkness ColorRect is full-screen)
	vec2 world_pos = UV * screen_size;

	// Start fully dark
	float visibility = 0.0;

	// Player personal glow
	float player_dist = distance(world_pos, player_position);
	float player_falloff = smoothstep(0.0, player_glow_radius, player_dist);
	visibility = max(visibility, 1.0 - player_falloff);

	// Sonar pulses
	for (int i = 0; i < 8; i++) {
		if (i >= sonar_count) break;
		vec4 pulse = sonar_pulses[i];
		float dist = distance(world_pos, pulse.xy);
		float radius = pulse.z;
		float edge = 8.0; // soft edge in pixels

		if (dist < radius + edge) {
			float t = smoothstep(radius, radius - edge, dist);
			visibility = max(visibility, t);
		}
	}

	// Fragment pulses (smaller, dimmer)
	for (int i = 0; i < 16; i++) {
		if (i >= fragment_count) break;
		vec4 fpulse = fragment_pulses[i];
		float dist = distance(world_pos, fpulse.xy);
		float radius = fpulse.z;
		float edge = 6.0;

		if (dist < radius + edge) {
			float t = smoothstep(radius, radius - edge, dist)
				* fpulse.w; // alpha from pulse strength
			visibility = max(visibility, t * 0.7);
		}
	}

	// Apply darkness: visible areas are transparent
	float alpha = darkness_color.a * (1.0 - visibility);
	COLOR = vec4(darkness_color.rgb, alpha);
}
