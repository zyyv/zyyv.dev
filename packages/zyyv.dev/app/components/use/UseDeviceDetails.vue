<script setup lang="ts">
import type { UseItem } from '~/types/use'
import {
  formatUseMoney,
  getDeviceOwnership,
  getUseItemFields,
  useRecordLabels,
  useStatusLabels,
} from '~/utils/useInventory'
import UseDeviceThumbnail from './UseDeviceThumbnail.vue'

const { item, anchor, pointer, today } = defineProps<{
  item: UseItem
  anchor: HTMLElement
  today: number
  pointer?: { x: number; y: number }
}>()

const statusIcons = {
  active: 'i-hugeicons:checkmark-circle-02',
  backup: 'i-hugeicons:pause-circle',
  idle: 'i-hugeicons:archive-02',
  retired: 'i-hugeicons:minus-sign-circle',
  sold: 'i-hugeicons:exchange-01',
} satisfies Record<NonNullable<UseItem['status']>, string>

const panel = useTemplateRef<HTMLElement>('panel')
const { width, height } = useElementSize(panel, undefined, { box: 'border-box' })
const viewport = useWindowSize()
const anchorBox = useElementBounding(() => anchor)
const fields = computed(() => getUseItemFields(item))
const ownership = computed(() => getDeviceOwnership(item, today))
const history = computed(() => {
  const { start, end } = ownership.value
  return (item.history ?? [])
    .filter(
      (record) =>
        (record !== start && record !== end) || record.title || record.note || record.cost,
    )
    .sort((a, b) => b.date.localeCompare(a.date))
})
const placement = computed(() => {
  const edge = 12
  const gap = 14
  const maxX = Math.max(edge, viewport.width.value - width.value - edge)
  const maxY = Math.max(edge, viewport.height.value - height.value - edge)
  const desiredX = pointer
    ? pointer.x + gap <= maxX
      ? pointer.x + gap
      : pointer.x - width.value - gap
    : anchorBox.right.value - width.value
  const below = (pointer?.y ?? anchorBox.bottom.value) + gap
  const above = (pointer?.y ?? anchorBox.top.value) - height.value - gap
  const x = Math.min(maxX, Math.max(edge, desiredX))
  const y = Math.min(maxY, Math.max(edge, below <= maxY ? below : above))
  return {
    visibility: width.value > 0 ? undefined : ('hidden' as const),
    transform: `translate3d(${x}px, ${y}px, 0)`,
  }
})
</script>

<template>
  <section
    :id="`use-device-details-${item.id}`"
    ref="panel"
    class="device-details"
    :class="{ 'device-details--following': pointer }"
    :style="placement"
    :aria-label="`${item.name}详情`"
  >
    <header
      class="device-details__header"
      :class="{ 'device-details__header--with-image': item.image }"
    >
      <div>
        <div class="device-details__title">
          <h4>{{ item.name }}</h4>
          <span
            v-if="item.status"
            class="device-details__status"
            :class="statusIcons[item.status]"
            :data-status="item.status"
            role="img"
            :aria-label="useStatusLabels[item.status]"
          />
        </div>
        <p v-if="item.summary">{{ item.summary }}</p>
      </div>
      <UseDeviceThumbnail v-if="item.image" :image="item.image" class="device-details__image" />
    </header>

    <dl class="device-details__metrics">
      <div>
        <dt>
          <i class="i-hugeicons:tag-01" aria-hidden="true" />
          {{ ownership.actualPrice ? '购入价' : '参考价' }}
        </dt>
        <dd v-if="ownership.price">{{ formatUseMoney(ownership.price) }}</dd>
        <dd v-else class="device-details__unavailable">—</dd>
        <dd v-if="!ownership.actualPrice && item.referencePrice" class="device-details__basis">
          {{ item.referencePrice.basis }}
        </dd>
      </div>
      <div>
        <dt><i class="i-hugeicons:clock-01" aria-hidden="true" /> 持有天数</dt>
        <dd v-if="ownership.days !== undefined">
          {{ ownership.days.toLocaleString('zh-CN') }} <small>天</small>
        </dd>
        <dd v-else class="device-details__unavailable">
          {{ ownership.missingDate || '日期待核对' }}
        </dd>
      </div>
      <div class="device-details__daily">
        <dt>
          <i class="i-hugeicons:coins-01" aria-hidden="true" />
          {{ ownership.actualPrice ? '日均' : '日均估算' }}
        </dt>
        <dd v-if="ownership.dailyPrice">
          {{ formatUseMoney(ownership.dailyPrice) }} <small>/ 天</small>
        </dd>
        <dd v-else class="device-details__unavailable">—</dd>
      </div>
    </dl>

    <dl v-if="fields.length" class="device-details__fields">
      <div v-for="(field, index) in fields" :key="index">
        <dt>{{ field.label }}</dt>
        <dd>{{ field.value }}</dd>
      </div>
    </dl>

    <p v-if="ownership.start || ownership.end" class="device-details__dates">
      <i class="i-hugeicons:calendar-03" aria-hidden="true" />
      <span class="sr-only">持有时间</span>
      <time v-if="ownership.start" :datetime="ownership.start.date">{{
        ownership.start.date
      }}</time>
      <span v-else>开始未记录</span>
      <i class="i-hugeicons:arrow-right-02" aria-hidden="true" />
      <span class="sr-only">到</span>
      <time v-if="ownership.end" :datetime="ownership.end.date">{{ ownership.end.date }}</time>
      <span v-else>{{ ownership.ongoing ? '至今' : '结束未记录' }}</span>
    </p>

    <ul v-if="history.length" class="device-details__history" aria-label="使用记录">
      <li v-for="record in history" :key="record.id">
        <i class="i-hugeicons:calendar-03" aria-hidden="true" />
        <time :datetime="record.date">{{ record.date }}</time>
        <div>
          {{
            record.title || (record.type === 'stopped' ? '结束使用' : useRecordLabels[record.type])
          }}
          <span v-if="record.cost">{{ formatUseMoney(record.cost) }}</span>
          <p v-if="record.note" class="m-0">{{ record.note }}</p>
        </div>
      </li>
    </ul>

    <p v-if="item.note" class="m-0">{{ item.note }}</p>
    <blockquote v-if="item.comment?.trim()" class="device-details__comment">
      <i class="i-hugeicons:quote-up" aria-hidden="true" />
      <p class="m-0">{{ item.comment }}</p>
    </blockquote>
    <div v-if="!pointer && (item.href || item.links?.length)" class="device-details__links">
      <NuxtLink
        v-if="item.href"
        :to="item.href"
        data-cuelume-hover="tick"
        :data-cuelume-toggle="item.href.startsWith('/') ? 'page' : 'scan'"
      >
        打开链接 <i class="i-hugeicons:arrow-up-right-02" aria-hidden="true" />
      </NuxtLink>
      <NuxtLink
        v-for="link in item.links"
        :key="link.href"
        :to="link.href"
        data-cuelume-hover="tick"
        :data-cuelume-toggle="link.href.startsWith('/') ? 'page' : 'scan'"
      >
        {{ link.label }} <i class="i-hugeicons:arrow-up-right-02" aria-hidden="true" />
      </NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.device-details {
  position: fixed;
  z-index: 4;
  inset: 0 auto auto 0;
  display: grid;
  align-content: start;
  gap: 0.8rem;
  width: min(23.5rem, calc(100vw - 1.5rem));
  max-height: min(29rem, calc(100vh - 1.5rem));
  max-height: min(29rem, calc(100dvh - 1.5rem));
  overflow: auto;
  overscroll-behavior: contain;
  padding: 0.85rem clamp(0.8rem, 4vw, 1.15rem);
  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
  border-block-start-color: color-mix(in srgb, currentColor 30%, transparent);
  border-radius: 0.85rem;
  box-shadow: 0 0.6rem 1.85rem rgb(18 22 30 / 12%);
  -webkit-backdrop-filter: blur(1.75rem) saturate(115%) brightness(1.07);
  backdrop-filter: blur(1.75rem) saturate(115%) brightness(1.07);
  font-size: 0.78rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}

.device-details:where(.dark *) {
  -webkit-backdrop-filter: blur(1.75rem) saturate(115%) brightness(0.72);
  backdrop-filter: blur(1.75rem) saturate(115%) brightness(0.72);
}

.device-details--following {
  pointer-events: none;
}

.device-details__header {
  display: grid;
  align-items: center;
  gap: 0.8rem;
  min-height: 3.25rem;
}

.device-details__header--with-image {
  grid-template-columns: minmax(0, 1fr) 4.5rem;
}

.device-details__title {
  display: flex;
  align-items: center;
  gap: 0.42rem;
}

.device-details__header h4 {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 650;
  letter-spacing: -0.025em;
  line-height: 1.15;
}

.device-details__header p {
  margin: 0.3rem 0 0;
  color: var(--use-muted);
}

.device-details__image {
  height: 3.25rem;
}

.device-details__status {
  flex: none;
  width: 0.8rem;
  height: 0.8rem;
  color: var(--use-muted);
}

.device-details__status[data-status='active'] {
  color: var(--use-active);
}

.device-details__status[data-status='backup'] {
  color: var(--use-backup, var(--use-muted));
}

.device-details__status[data-status='idle'] {
  color: var(--use-idle);
}

.device-details__metrics {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.9fr) minmax(0, 1fr);
  align-items: start;
  gap: 0.4rem;
  margin: 0;
  padding-block: 0.65rem;
  border-block: 1px solid var(--use-line);
  font-variant-numeric: tabular-nums;
}

.device-details__metrics dt {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  color: var(--use-muted);
  font-size: 0.7rem;
}

.device-details__metrics i,
.device-details__history i,
.device-details__dates i,
.device-details__comment i {
  flex: none;
  width: 0.72rem;
  height: 0.72rem;
}

.device-details__metrics dd {
  margin: 0.22rem 0 0;
  font-size: clamp(0.88rem, 3.7vw, 1.1rem);
  font-weight: 640;
  letter-spacing: -0.025em;
}

.device-details__daily > dd:first-of-type:not(.device-details__unavailable) {
  color: var(--use-accent);
}

.device-details__metrics :is(small, .device-details__basis, .device-details__unavailable) {
  color: var(--use-muted);
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: normal;
}

.device-details__metrics .device-details__basis {
  margin-top: 0.15rem;
}

.device-details__fields,
.device-details__fields dd,
.device-details__history,
.device-details__dates,
.device-details__comment {
  margin: 0;
}

.device-details__fields {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 0.9rem;
}

.device-details__fields div {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 0.35rem;
}

.device-details__history li {
  display: grid;
  grid-template-columns: max-content max-content minmax(0, 1fr);
  align-items: baseline;
  gap: 0.4rem;
}

.device-details__fields dt,
.device-details__history :is(i, time),
.device-details__dates :is(i, span) {
  color: var(--use-muted);
}

.device-details__dates {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.device-details__comment {
  display: flex;
  align-items: baseline;
  gap: 0.4rem;
  padding-block-start: 0.6rem;
  border-block-start: 1px solid var(--use-line);
  white-space: pre-line;
}

.device-details__comment i {
  color: var(--use-accent);
}

.device-details__history {
  display: grid;
  gap: 0.25rem;
  padding: 0.05rem 0 0;
  list-style: none;
  font-variant-numeric: tabular-nums;
}

.device-details__links {
  display: flex;
  flex-wrap: wrap;
  column-gap: 1rem;
}

.device-details__links a {
  display: inline-flex;
  align-items: center;
  min-height: 2.75rem;
  gap: 0.3rem;
  color: var(--use-accent);
  text-decoration: none;
}

@media (hover: hover) and (pointer: fine) {
  .device-details__links a:hover {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
}
</style>
