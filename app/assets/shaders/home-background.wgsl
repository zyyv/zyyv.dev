struct Params {
  resolution: vec2f,
  pointer: vec2f,
  time: f32,
  darkMode: f32,
}

@group(0) @binding(0) var<uniform> params: Params;

fn hash22(value: vec2f) -> vec2f {
  let seed = vec2f(
    dot(value, vec2f(127.1, 311.7)),
    dot(value, vec2f(269.5, 183.3)),
  );
  return fract(sin(seed) * 43758.5453);
}

fn particleLayer(
  screen: vec2f,
  pointer: vec2f,
  scale: f32,
  speed: f32,
  size: f32,
  seedOffset: f32,
) -> vec3f {
  let drift = vec2f(params.time * speed, params.time * speed * -0.37);
  let parallax = pointer * (0.055 + seedOffset * 0.0008);
  let gridPosition = (screen + parallax) * scale + drift;
  let baseCell = floor(gridPosition);
  let isDark = clamp(params.darkMode, 0.0, 1.0);
  let neutral = mix(vec3f(0.28, 0.30, 0.29), vec3f(0.72, 0.74, 0.72), isDark);
  var layerColor = vec3f(0.0);

  for (var offsetY = -1; offsetY <= 1; offsetY = offsetY + 1) {
    for (var offsetX = -1; offsetX <= 1; offsetX = offsetX + 1) {
      let cell = baseCell + vec2f(f32(offsetX), f32(offsetY));
      let random = hash22(cell + vec2f(seedOffset));
      let particle = (cell + random - drift) / scale - parallax;
      let distanceToParticle = length(screen - particle);
      let radius = size * mix(0.72, 1.18, random.y);
      let dot = 1.0 - smoothstep(radius, radius * 1.8, distanceToParticle);
      let twinkle = 0.88 + sin(params.time * 0.42 + random.x * 6.283) * 0.12;

      let green = mix(vec3f(0.28, 0.44, 0.35), vec3f(0.36, 0.70, 0.48), isDark);
      let violet = mix(vec3f(0.41, 0.36, 0.52), vec3f(0.58, 0.48, 0.76), isDark);
      let rose = mix(vec3f(0.52, 0.38, 0.41), vec3f(0.76, 0.50, 0.56), isDark);
      let accent = select(select(green, violet, random.x > 0.66), rose, random.y > 0.86);
      let particleColor = mix(neutral, accent, 0.34);
      layerColor = layerColor + particleColor * dot * twinkle;
    }
  }

  return layerColor;
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let safeHeight = max(params.resolution.y, 1.0);
  let aspect = params.resolution.x / safeHeight;
  let screen = vec2f((uv.x * 2.0 - 1.0) * aspect, 1.0 - uv.y * 2.0);
  let pointer = params.pointer * vec2f(aspect, -1.0);
  let isDark = clamp(params.darkMode, 0.0, 1.0);
  let lightBase = vec3f(0.914, 0.914, 0.898);
  let darkBase = vec3f(0.067, 0.067, 0.059);
  var color = mix(lightBase, darkBase, isDark);

  let farParticles = particleLayer(screen, pointer, 3.5, 0.015, 0.0046, 11.0);
  let nearParticles = particleLayer(screen, pointer, 5.8, -0.009, 0.0031, 37.0);
  let particles = farParticles * 0.22 + nearParticles * 0.13;
  let lightParticles = color - particles * 0.34;
  let darkParticles = color + particles * 0.48;
  color = mix(lightParticles, darkParticles, isDark);

  return vec4f(color, 1.0);
}
