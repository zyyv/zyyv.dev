<script setup lang="ts">
const textures = [
  { id: 'none', label: '纯渐变', detail: '只显示底层渐变，方便对照。' },
  { id: 'tottori-dunes', label: '细颗粒', detail: 'Tottori Dunes · 128 × 128 px 透明颗粒图' },
  { id: 'red-horizon', label: '点阵', detail: 'Red Horizon · 两层错开的 8 × 8 px 点阵' },
  { id: 'indigo-hour', label: '细斜线', detail: 'Indigo Hour · 每 7 px 重复的斜线' },
  { id: 'low-tide', label: '波纹', detail: 'Low Tide · 384 × 112 px 透明波纹图' },
  { id: 'kyoto-dusk', label: '数字网格', detail: 'Kyoto Dusk · 160 × 144 px 透明数字图' },
  { id: 'moss-light', label: '多重斜线', detail: 'Moss Light · 粗细和间隔不同的斜线' },
] as const

const textureIndex = shallowRef(1)
const selectedTexture = computed(() => textures[textureIndex.value] ?? textures[0])
</script>

<template>
  <figure class="texture-preview" aria-label="背景纹理预览">
    <div
      class="texture-preview__surface site-texture"
      :data-site-texture="selectedTexture.id"
      aria-hidden="true"
    />
    <div class="texture-preview__controls">
      <div class="texture-preview__stops" aria-hidden="true">
        <span v-for="texture in textures" :key="texture.id" class="texture-preview__stop" />
      </div>
      <input
        v-model.number="textureIndex"
        class="texture-preview__slider"
        type="range"
        min="0"
        :max="textures.length - 1"
        step="1"
        aria-label="切换纹理"
        :aria-valuetext="selectedTexture.label"
        data-cuelume-select="toggle"
      />
    </div>
    <figcaption class="texture-preview__caption">
      <strong class="texture-preview__label">{{ selectedTexture.label }}</strong>
      <span>{{ selectedTexture.detail }}</span>
    </figcaption>
  </figure>
</template>

<style scoped>
.texture-preview {
  margin: 1.75rem 0;
}

.texture-preview__surface {
  --site-background-gradient: linear-gradient(
    var(--site-background-sky),
    var(--site-background-horizon) 24%,
    var(--site-background-dune) 44%,
    var(--site-background-sand) 69%,
    var(--site-background-base)
  );

  block-size: clamp(14rem, 42vw, 21rem);
  border: 1px solid color-mix(in srgb, currentColor 14%, transparent);
  border-radius: 0.5rem;
}

.texture-preview__surface[data-site-texture='none'] {
  --site-texture: none;
}

.texture-preview__controls {
  --thumb-size: 1.375rem;
  --stop-size: 0.3125rem;
  --track-size: 2px;
  --track-color: color-mix(in srgb, currentColor 32%, transparent);

  position: relative;
  inline-size: min(100%, 24rem);
  margin: 0.5rem auto 0;
  color: var(--post-heading);
}

.texture-preview__stops {
  position: absolute;
  inset-block-start: 50%;
  inset-inline: calc((var(--thumb-size) - var(--stop-size)) / 2);
  display: flex;
  justify-content: space-between;
  background: linear-gradient(var(--track-color), var(--track-color)) center / 100%
    var(--track-size) no-repeat;
  transform: translateY(-50%);
  pointer-events: none;
}

.texture-preview__stop {
  inline-size: var(--stop-size);
  block-size: var(--stop-size);
  border-radius: 50%;
  background-color: color-mix(in srgb, currentColor 75%, var(--site-background-base));
}

.texture-preview__slider {
  position: relative;
  display: block;
  inline-size: 100%;
  block-size: 2.75rem;
  margin: 0;
  appearance: none;
  background: transparent;
  color: inherit;
  cursor: ew-resize;
}

.texture-preview__slider::-webkit-slider-runnable-track {
  block-size: var(--track-size);
  background: transparent;
}

.texture-preview__slider::-moz-range-track {
  block-size: var(--track-size);
  background: transparent;
}

.texture-preview__slider::-webkit-slider-thumb {
  box-sizing: border-box;
  inline-size: var(--thumb-size);
  block-size: var(--thumb-size);
  margin-block-start: calc((var(--track-size) - var(--thumb-size)) / 2);
  border: 2px solid var(--site-background-base);
  border-radius: 50%;
  appearance: none;
  background-color: currentColor;
  box-shadow: 0 0 0 1px currentColor;
}

.texture-preview__slider::-moz-range-thumb {
  box-sizing: border-box;
  inline-size: var(--thumb-size);
  block-size: var(--thumb-size);
  border: 2px solid var(--site-background-base);
  border-radius: 50%;
  background-color: currentColor;
  box-shadow: 0 0 0 1px currentColor;
}

.texture-preview__caption {
  display: grid;
  gap: 0.125rem;
  margin-block-start: 0.25rem;
  text-align: center;
}

.texture-preview__label {
  color: var(--post-heading);
}
</style>
