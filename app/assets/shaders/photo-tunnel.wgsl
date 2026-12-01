struct Params {
  resolution: vec2f,
  progress: f32,
  darkMode: f32,
}

struct PhotoItem {
  placement: vec4f,
  motion: vec4f,
}

@group(0) @binding(0) var<uniform> params: Params;
@group(0) @binding(1) var<storage, read> items: array<PhotoItem>;
@group(0) @binding(2) var photos: texture_2d_array<f32>;
@group(0) @binding(3) var photoSampler: sampler;

struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) photoUv: vec2f,
  @location(1) opacity: f32,
  @location(2) blur: f32,
  @location(3) @interpolate(flat) layer: u32,
}

@vertex fn vs_main(
  @builtin(vertex_index) vertexIndex: u32,
  @builtin(instance_index) instanceIndex: u32,
) -> VertexOutput {
  let corners = array<vec2f, 6>(
    vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0),
    vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0),
  );
  let textureUvs = array<vec2f, 6>(
    vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, 1.0),
    vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0),
  );
  let item = items[instanceIndex];
  let arrival = item.motion.y + 0.085;
  let holdUntil = arrival + 0.045;
  let departure = min(holdUntil + 0.13, 1.0);
  let enterRaw = clamp((params.progress - item.motion.y) / max(arrival - item.motion.y, 0.001), 0.0, 1.0);
  let enter = smoothstep(0.0, 1.0, enterRaw);
  let exit = smoothstep(holdUntil, departure, params.progress);
  let targetCenter = item.placement.xy;
  let outwardCenter = targetCenter + (targetCenter - vec2f(0.5)) * 0.42;
  var center = mix(vec2f(0.5), targetCenter, enter);
  center = mix(center, outwardCenter, exit);
  let settle = smoothstep(arrival, holdUntil, params.progress);
  var scale = mix(0.035, 1.0 + settle * 0.04, enter);
  scale = mix(scale, 1.62, exit);
  let angle = item.motion.x * enter;
  let c = cos(angle);
  let s = sin(angle);
  let corner = corners[vertexIndex] * item.placement.zw * scale;
  let rotated = vec2f(c * corner.x - s * corner.y, s * corner.x + c * corner.y);
  let screen = center + rotated;

  var output: VertexOutput;
  output.position = vec4f(screen.x * 2.0 - 1.0, 1.0 - screen.y * 2.0, 0.0, 1.0);
  output.photoUv = textureUvs[vertexIndex];
  output.opacity = smoothstep(0.18, 1.0, enterRaw) * (1.0 - exit);
  output.blur = (1.0 - enter) * 0.014 + exit * 0.009;
  output.layer = u32(item.motion.z);
  return output;
}

@fragment fn fs_main(input: VertexOutput) -> @location(0) vec4f {
  if (input.opacity <= 0.002) { discard; }
  let layer = i32(input.layer);
  let offsetX = vec2f(input.blur, 0.0);
  let offsetY = vec2f(0.0, input.blur);
  var color = textureSampleLevel(photos, photoSampler, input.photoUv, layer, 0.0).rgb * 0.44;
  color += textureSampleLevel(photos, photoSampler, input.photoUv + offsetX, layer, 0.0).rgb * 0.14;
  color += textureSampleLevel(photos, photoSampler, input.photoUv - offsetX, layer, 0.0).rgb * 0.14;
  color += textureSampleLevel(photos, photoSampler, input.photoUv + offsetY, layer, 0.0).rgb * 0.14;
  color += textureSampleLevel(photos, photoSampler, input.photoUv - offsetY, layer, 0.0).rgb * 0.14;
  let luminance = dot(color, vec3f(0.2126, 0.7152, 0.0722));
  let grayscale = mix(vec3f(luminance), color, 0.08);
  let edge = max(abs(input.photoUv.x - 0.5), abs(input.photoUv.y - 0.5)) * 2.0;
  let edgeFade = 1.0 - smoothstep(0.985, 1.0, edge);
  let alpha = input.opacity * edgeFade;
  return vec4f(grayscale * alpha, alpha);
}
