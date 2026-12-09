<script setup lang="ts">
const { datetime } = defineProps<{ datetime: string }>()
const now = useState('moment-clock', Date.now)
const date = computed(() => new Date(datetime))
const absolute = computed(() =>
  new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' }).format(date.value),
)
const relative = computed(() => {
  const seconds = Math.round((date.value.getTime() - now.value) / 1000)
  const units = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3600],
    ['minute', 60],
  ] as const
  const unit = units.find(([, size]) => Math.abs(seconds) >= size)
  return unit
    ? new Intl.RelativeTimeFormat('en', { style: 'short' }).format(
        Math.trunc(seconds / unit[1]),
        unit[0],
      )
    : 'Just now'
})
</script>

<template>
  <time class="moment-time" :datetime="datetime" :aria-label="`${relative}, ${absolute}`">
    <span class="moment-time__relative" aria-hidden="true">{{ relative }}</span>
    <span class="moment-time__absolute" aria-hidden="true">{{ absolute }}</span>
  </time>
</template>

<style scoped>
.moment-time {
  display: inline-grid;
  white-space: nowrap;
}

.moment-time > span {
  grid-area: 1 / 1;
}

.moment-time__absolute {
  opacity: 0;
  translate: 0 0.25em;
}

@media (prefers-reduced-motion: no-preference) {
  .moment-time > span {
    transition:
      opacity 160ms ease,
      translate 160ms ease;
  }
}

a:focus .moment-time__relative {
  opacity: 0;
  translate: 0 -0.25em;
}

a:focus .moment-time__absolute {
  opacity: 1;
  translate: none;
}

@media (hover: hover) and (pointer: fine) {
  .moment-time:hover .moment-time__relative {
    opacity: 0;
    translate: 0 -0.25em;
  }

  .moment-time:hover .moment-time__absolute {
    opacity: 1;
    translate: none;
  }
}
</style>
