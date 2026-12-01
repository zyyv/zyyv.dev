struct Params {
  resolution: vec2f,
  progress: f32,
  darkMode: f32,
}

@group(0) @binding(0) var<uniform> params: Params;

fn hash21(value: vec2f) -> f32 {
  return fract(sin(dot(value, vec2f(127.1, 311.7))) * 43758.5453);
}

@fragment fn fs_main(@location(0) uv: vec2f) -> @location(0) vec4f {
  let centered = uv - vec2f(0.5);
  let aspect = params.resolution.x / max(params.resolution.y, 1.0);
  let point = vec2f(centered.x * aspect, centered.y);
  let radius = length(point);
  let expansion = mix(0.55, 2.8, params.progress);

  let dustCell = floor((point / max(0.32 + params.progress * 0.7, 0.01) + vec2f(2.0)) * 34.0);
  let dustRandom = hash21(dustCell);
  let dustPoint = (fract((point / max(0.32 + params.progress * 0.7, 0.01) + vec2f(2.0)) * 34.0) - 0.5);
  let dust = (1.0 - smoothstep(0.018, 0.085, length(dustPoint))) * step(0.89, dustRandom);

  let core = (1.0 - smoothstep(0.055 * expansion, 0.17 * expansion, radius))
    * smoothstep(0.018 * expansion, 0.07 * expansion, radius);
  let alpha = dust * 0.16 + core * 0.09;
  let tone = mix(vec3f(0.08, 0.085, 0.08), vec3f(0.82, 0.83, 0.80), params.darkMode);
  return vec4f(tone * alpha, alpha);
}
