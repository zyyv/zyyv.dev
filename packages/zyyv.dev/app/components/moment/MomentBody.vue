<script setup lang="ts">
import { animateMini, useReducedMotion } from 'motion-v'
import { RichLineClamp } from 'vue-clamp'
import type { Moment } from '#shared/types/moment'

const { moment, detail } = defineProps<{ moment: Moment; detail: boolean }>()
const expanded = shallowRef(false)
const blockOverflow = shallowRef(false)
const inlineHtml = computed(() => moment.preview?.inlineHtml)
const blocksClamped = computed(() => !detail && !expanded.value)
const viewport = useTemplateRef<HTMLElement>('viewport')
const layout = useTemplateRef<HTMLElement>('layout')
const blockContent = useTemplateRef<HTMLElement>('blockContent')
const reducedMotion = useReducedMotion()
const bodyId = useId()
const maxLines = 5
let animation: ReturnType<typeof animateMini> | undefined
let destination: number | undefined
let collapsedBounds: DOMRect | undefined
let closing = false
const markdownOptions = {
  highlight: {
    async highlighter(...args: Parameters<typeof import('#mdc-highlighter').default>) {
      const { default: highlight } = await import('#mdc-highlighter')
      return highlight(...args)
    },
  },
  remark: { plugins: { 'remark-mdc': false } },
  rehype: {
    options: { allowDangerousHtml: false },
    plugins: { 'rehype-raw': false },
  },
} as const

useResizeObserver(blockContent, ([entry]) => {
  if (!entry || detail) return
  const lineHeight = Number.parseFloat(getComputedStyle(entry.target).lineHeight)
  blockOverflow.value = entry.contentRect.height > lineHeight * maxLines + 1
})

function releaseHeight() {
  animation?.cancel()
  animation = undefined
  destination = undefined
  closing = false
  viewport.value?.style.removeProperty('height')
  viewport.value?.style.removeProperty('overflow')
}

function animateToHeight(box: HTMLElement, target: number, done = releaseHeight) {
  if (target === destination) return
  const start = box.getBoundingClientRect().height
  if (Math.abs(start - target) < 1) {
    done()
    return
  }

  animation?.cancel()
  box.style.height = `${start}px`
  destination = target
  const current = animateMini(
    box,
    { height: [`${start}px`, `${target}px`] },
    {
      duration: closing || !expanded.value ? 0.28 : 0.35,
      ease: [0.22, 1, 0.36, 1],
    },
  )
  animation = current
  function finish() {
    if (animation === current) done()
  }
  void current.finished.then(finish, finish)
}

function animateHeight() {
  const box = viewport.value
  const content = layout.value
  if (!closing && box?.style.height && content) {
    animateToHeight(box, content.getBoundingClientRect().height)
  }
}

async function setExpanded(value: boolean) {
  if (closing || value === expanded.value) return
  const box = viewport.value
  if (!box || reducedMotion.value) {
    expanded.value = value
    return
  }
  const bounds = box.getBoundingClientRect()
  animation?.cancel()
  animation = undefined
  destination = undefined
  box.style.height = `${bounds.height}px`
  box.style.overflow = 'clip'
  if (value) collapsedBounds = bounds
  if (!value && collapsedBounds?.width === bounds.width) {
    closing = true
    animateToHeight(box, collapsedBounds.height, () => {
      expanded.value = false
      void nextTick(releaseHeight)
    })
    return
  }
  expanded.value = value
  await nextTick()
  if (expanded.value === value) animateHeight()
}

function revealFocusedContent(event: FocusEvent) {
  const focused = event.target
  if (!blocksClamped.value || !(focused instanceof HTMLElement)) return
  if (
    focused.getBoundingClientRect().bottom >
    (blockContent.value?.parentElement?.getBoundingClientRect().bottom ?? Infinity)
  ) {
    void setExpanded(true)
  }
}

useResizeObserver(layout, animateHeight)
watch(reducedMotion, (reduce) => {
  if (!reduce) return
  if (closing) expanded.value = false
  releaseHeight()
})
onBeforeUnmount(releaseHeight)
</script>

<template>
  <div ref="viewport" class="moment-body post-body prose dark:prose-invert">
    <div :id="bodyId" ref="layout" class="moment-body__layout">
      <RichLineClamp
        v-if="inlineHtml !== undefined"
        class="moment-body__inline"
        :expanded="detail || expanded"
        :html="inlineHtml"
        :max-height="detail ? undefined : `${maxLines}lh`"
        :max-lines="detail ? undefined : maxLines"
        @update:expanded="setExpanded"
      >
        <template #after="{ clamped, toggle }">
          <button
            v-if="!detail && (clamped || expanded)"
            type="button"
            class="moment-body__toggle"
            :aria-controls="bodyId"
            :aria-expanded="expanded"
            data-cuelume-toggle="toggle"
            @click="toggle"
          >
            {{ expanded ? 'Show Less' : 'Show More' }}
          </button>
        </template>
      </RichLineClamp>
      <template v-else>
        <div :class="{ 'moment-body__blocks--clamped': blocksClamped }">
          <div ref="blockContent" class="moment-body__formatted" @focusin="revealFocusedContent">
            <Suspense>
              <LazyMDC
                v-slot="{ body }"
                :value="moment.body"
                :cache-key="`moment-markdown:${moment.id}`"
                :parser-options="markdownOptions"
              >
                <ContentRenderer v-if="body" :value="body" class="moment-body__markdown" />
                <p v-else class="whitespace-pre-wrap">{{ moment.body }}</p>
              </LazyMDC>
              <template #fallback>
                <p class="whitespace-pre-wrap">{{ moment.body }}</p>
              </template>
            </Suspense>
          </div>
        </div>
        <button
          v-if="!detail && (blockOverflow || expanded)"
          type="button"
          class="moment-body__toggle moment-body__block-toggle"
          :aria-controls="bodyId"
          :aria-expanded="expanded"
          data-cuelume-toggle="toggle"
          @click="setExpanded(!expanded)"
        >
          {{ expanded ? 'Show Less' : 'Show More' }}
        </button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.moment-body {
  margin-block-start: 0.3rem;
  overflow-wrap: anywhere;
}

.moment-body__layout,
.moment-body__formatted {
  display: flow-root;
}

.moment-body__inline :deep([data-part='body']),
.moment-body__formatted :deep(.moment-body__markdown :is(p, li)) {
  white-space: pre-wrap;
}

.moment-body__formatted :deep(.moment-body__markdown > :first-child) {
  margin-block-start: 0;
}

.moment-body__formatted :deep(.moment-body__markdown > :last-child) {
  margin-block-end: 0;
}

.moment-body__blocks--clamped {
  max-block-size: 5lh;
  overflow: clip;
}

.moment-body__blocks--clamped:has(+ .moment-body__block-toggle) {
  mask-image: linear-gradient(to bottom, black calc(100% - 0.65lh), transparent);
}

.moment-body__toggle {
  margin-inline-start: 0.4em;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--post-link);
  font: inherit;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}

.moment-body__block-toggle {
  margin-block-start: 0.3em;
  margin-inline-start: 0;
}

@media (hover: hover) and (pointer: fine) {
  .moment-body__toggle:hover {
    color: var(--post-link-hover);
    text-decoration: underline;
  }
}
</style>
