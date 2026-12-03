<script setup lang="ts">
import { play } from 'cuelume'

defineOptions({ inheritAttrs: false })

const { code } = defineProps<{
  code?: string
  language?: string | null
  filename?: string | null
  highlights?: number[]
  meta?: string | null
}>()

const source = useTemplateRef<HTMLPreElement>('source')
const status = shallowRef<'idle' | 'copying' | 'success' | 'error'>('idle')
const feedback = computed(() => {
  if (status.value === 'success') return 'Code copied'
  if (status.value === 'error') return 'Could not copy code'
  return ''
})
const reset = useTimeoutFn(
  () => {
    status.value = 'idle'
  },
  1800,
  { immediate: false },
)

async function copyCode() {
  if (status.value === 'copying') return
  const text = code ?? source.value?.textContent
  if (!text) return

  reset.stop()
  status.value = 'copying'
  try {
    await navigator.clipboard.writeText(text)
    status.value = 'success'
  } catch {
    status.value = 'error'
  }

  play(status.value)
  reset.start()
}
</script>

<template>
  <div class="prose-code">
    <pre ref="source" class="prose-code__source" v-bind="$attrs"><slot /></pre>
    <button
      type="button"
      class="prose-code__copy"
      :data-feedback="feedback ? status : undefined"
      :title="feedback || 'Copy code'"
      aria-label="Copy code"
      @click="copyCode"
    >
      <i v-if="status === 'success'" class="i-hugeicons:tick-02" aria-hidden="true" />
      <i v-else-if="status === 'error'" class="i-hugeicons:alert-circle" aria-hidden="true" />
      <i v-else class="i-hugeicons:copy-01" aria-hidden="true" />
    </button>
    <span class="sr-only" role="status">{{ feedback }}</span>
  </div>
</template>

<style scoped>
.prose-code {
  position: relative;
  min-width: 0;
  margin-block: 1.4em;
}

.prose-code__source {
  margin: 0;
  padding-inline-end: 3.625rem;
}

.prose-code__source > :deep(code) {
  display: block;
  overflow-x: auto;
}

.prose-code__source :deep(code .line) {
  display: block;
}

.prose-code__copy {
  position: absolute;
  z-index: 1;
  inset-block-start: 0.45rem;
  inset-inline-end: 0.45rem;
  display: grid;
  width: 2.75rem;
  height: 2.75rem;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 0.3rem;
  background-color: color-mix(in srgb, currentColor 8%, transparent);
  color: var(--post-heading, inherit);
  font-size: 0.95rem;
  cursor: pointer;
}

.prose-code__copy:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: 2px;
}

.prose-code__copy[data-feedback='success'] {
  color: var(--post-link, inherit);
}

@media (hover: hover) and (pointer: fine) {
  .prose-code__source {
    padding-inline-end: 2.875rem;
  }

  .prose-code__copy {
    width: 2rem;
    height: 2rem;
    opacity: 0;
    pointer-events: none;
    transition:
      opacity 140ms ease,
      background-color 140ms ease;
  }

  .prose-code:hover .prose-code__copy,
  .prose-code:focus-within .prose-code__copy,
  .prose-code__copy[data-feedback] {
    opacity: 1;
    pointer-events: auto;
  }

  .prose-code__copy:hover {
    background-color: color-mix(in srgb, currentColor 16%, transparent);
  }
}

@media (prefers-reduced-motion: reduce) {
  .prose-code__copy {
    transition: none;
  }
}
</style>
