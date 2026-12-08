<script setup lang="ts">
import { play } from 'cuelume'
import MotionRevealGroup from '~/components/motion/MotionRevealGroup.vue'
import type { UseCategory } from '~/types/use'
import { buildDeviceTimeline } from '~/utils/useInventory'
import UseDeviceDetails from './UseDeviceDetails.vue'
import UseDeviceThumbnail from './UseDeviceThumbnail.vue'
import UseStatusBadge from './UseStatusBadge.vue'

const { groups } = defineProps<{ groups: NonNullable<UseCategory['groups']> }>()

function shanghaiToday() {
  const date = new Intl.DateTimeFormat('en', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(new Date())
  const value = (type: 'year' | 'month' | 'day') =>
    Number(date.find((part) => part.type === type)?.value)
  return Date.UTC(value('year'), value('month') - 1, value('day'))
}

const today = useState('use-device-today', shanghaiToday)
onMounted(() => {
  today.value = shanghaiToday()
})
const timeline = computed(() => buildDeviceTimeline(groups, today.value))

const active = shallowRef<{
  id: string
  anchor: HTMLElement
  hover: boolean
}>()
const pointer = shallowRef<{ x: number; y: number }>()

function moveDevice(event: PointerEvent) {
  pointer.value = { x: event.clientX, y: event.clientY }
}

function hoverDevice(id: string, event: PointerEvent) {
  if (event.pointerType !== 'mouse' || !(event.currentTarget instanceof HTMLElement)) return
  const anchor = event.currentTarget.closest<HTMLElement>('.device-timeline__entry')
  if (!anchor) return

  moveDevice(event)
  active.value = { id, anchor, hover: true }
}

function leaveDevice(id: string, event: PointerEvent) {
  if (event.pointerType === 'mouse' && active.value?.id === id && active.value.hover) {
    active.value = undefined
  }
}

function activateDevice(id: string, event: MouseEvent) {
  const mouse =
    event instanceof PointerEvent
      ? event.pointerType === 'mouse'
      : matchMedia('(hover: hover) and (pointer: fine)').matches
  if (event.detail > 0 && mouse) return
  const anchor = (event.currentTarget as HTMLElement).parentElement
  if (!anchor) return

  active.value =
    active.value?.id === id && !active.value.hover ? undefined : { id, anchor, hover: false }
  play('toggle')
}

function closeWithEscape(id: string) {
  if (active.value?.id !== id) return
  const trigger = active.value.anchor.querySelector('button')
  active.value = undefined
  trigger?.focus({ preventScroll: true })
  play('droplet')
}

function leaveFocus(id: string, event: FocusEvent) {
  if (
    active.value?.id === id &&
    !active.value.hover &&
    event.relatedTarget instanceof Node &&
    !active.value.anchor.contains(event.relatedTarget)
  ) {
    active.value = undefined
  }
}

useEventListener(
  'pointerdown',
  (event) => {
    if (
      active.value &&
      event.target instanceof Node &&
      !active.value.anchor.contains(event.target)
    ) {
      active.value = undefined
    }
  },
  { passive: true },
)
</script>

<template>
  <MotionRevealGroup class="device-timeline">
    <div class="device-timeline__calendar" aria-hidden="true" data-motion-reveal>
      <span class="device-timeline__caption">设备</span>
      <div class="device-timeline__ruler">
        <span
          v-for="{ year, position } in timeline.years"
          :key="year"
          class="device-timeline__year"
          :class="{ 'device-timeline__year--near-end': position > 91 }"
          :style="{ left: `${position}%` }"
          >{{ year }}</span
        >
        <span v-if="timeline.todayIsEnd" class="device-timeline__today">至今</span>
      </div>
    </div>

    <div class="device-timeline__body">
      <div class="device-timeline__guides" aria-hidden="true">
        <span
          v-for="{ year, position } in timeline.years"
          :key="year"
          :style="{ left: `${position}%` }"
        />
      </div>

      <MotionRevealGroup
        v-for="group in timeline.groups"
        :key="group.id"
        as="section"
        class="device-timeline__group"
        :aria-labelledby="`use-device-group-${group.id}`"
      >
        <h3 :id="`use-device-group-${group.id}`" data-motion-reveal>{{ group.label }}</h3>
        <ul class="m-0 list-none p-0" role="list">
          <MotionRevealGroup
            v-for="({ item, tracks }, index) in group.items"
            :key="item.id"
            as="li"
            :delay="0.08 + Math.min(index, 4) * 0.07"
            class="device-timeline__entry"
            :class="{ 'device-timeline__entry--active': active?.id === item.id }"
            @keydown.esc.stop="closeWithEscape(item.id)"
            @focusout="leaveFocus(item.id, $event)"
          >
            <button
              type="button"
              class="device-timeline__row @hover:bg-[color-mix(in_srgb,currentColor_9%,transparent)]"
              :class="{
                'bg-[color-mix(in_srgb,currentColor_9%,transparent)]': active?.id === item.id,
              }"
              :aria-expanded="active?.id === item.id"
              :aria-controls="active?.id === item.id ? `use-device-details-${item.id}` : undefined"
              data-motion-reveal
              @click="activateDevice(item.id, $event)"
            >
              <span class="device-timeline__label">
                <UseDeviceThumbnail
                  v-if="item.image"
                  :image="item.image"
                  class="device-timeline__image"
                />
                <span v-else class="device-timeline__image">
                  <i class="i-hugeicons:package" aria-hidden="true" />
                </span>
                <span class="device-timeline__name">{{ item.name }}</span>
                <UseStatusBadge v-if="item.status" :status="item.status" />
              </span>

              <span
                class="device-timeline__time-cell"
                @pointerenter="hoverDevice(item.id, $event)"
                @pointermove="active?.hover && active.id === item.id && moveDevice($event)"
                @pointerleave="leaveDevice(item.id, $event)"
              >
                <span
                  class="device-timeline__track"
                  :class="{ 'device-timeline__track--empty': !tracks.length }"
                >
                  <span v-if="!tracks.length" class="device-timeline__unknown">日期未记录</span>
                  <span
                    v-for="(track, index) in tracks"
                    :key="index"
                    class="device-timeline__fill"
                    :data-status="track.ongoing ? item.status : undefined"
                    :style="{ left: `${track.left}%`, width: `${track.width}%` }"
                    aria-hidden="true"
                  />
                </span>
              </span>
            </button>
            <UseDeviceDetails
              v-if="active?.id === item.id"
              :item="item"
              :anchor="active.anchor"
              :pointer="active.hover ? pointer : undefined"
              :today="today"
            />
          </MotionRevealGroup>
        </ul>
      </MotionRevealGroup>
    </div>
  </MotionRevealGroup>
</template>

<style scoped>
.device-timeline {
  --use-lane: clamp(16rem, 27vw, 22rem);
  --use-active: #226447;
  --use-backup: #375d84;
  --use-idle: #775d2c;

  min-width: 0;
}

.device-timeline:where(.dark *) {
  --use-active: #a3d8b0;
  --use-backup: #b7cde5;
  --use-idle: #d8c28c;
}

.device-timeline__calendar,
.device-timeline__row {
  display: grid;
  grid-template-columns: var(--use-lane) minmax(0, 1fr);
  align-items: center;
}

.device-timeline__calendar {
  border-block-end: 1px solid var(--use-line);
}

.device-timeline__caption,
.device-timeline__ruler {
  color: var(--use-muted);
  font-size: 0.79rem;
  font-variant-numeric: tabular-nums;
}

.device-timeline__ruler {
  position: relative;
  height: 2rem;
}

.device-timeline__year,
.device-timeline__today {
  position: absolute;
  inset-block-start: 0.28rem;
  white-space: nowrap;
}

.device-timeline__year {
  margin-inline-start: 0.35rem;
}

.device-timeline__year--near-end {
  margin-inline-start: -0.22rem;
  translate: -100% 0;
}

.device-timeline__today {
  inset-inline-end: 0;
  color: var(--use-accent);
}

.device-timeline__year--near-end + .device-timeline__today {
  display: none;
}

.device-timeline__body {
  position: relative;
}

.device-timeline__guides {
  position: absolute;
  inset: 0 0 0 var(--use-lane);
  pointer-events: none;
}

.device-timeline__guides span {
  position: absolute;
  inset-block: 0;
  width: 1px;
  background: color-mix(in srgb, currentColor 11%, transparent);
}

.device-timeline__group {
  padding-block: 0.7rem 0.6rem;
  border-block-end: 1px solid var(--use-line);
}

.device-timeline__group h3 {
  margin: 0.12rem 0 0.32rem;
  font-size: 1rem;
  font-weight: 650;
  letter-spacing: -0.025em;
}

.device-timeline__entry {
  position: relative;
}

.device-timeline__entry--active {
  z-index: 1;
}

.device-timeline__row {
  width: 100%;
  min-height: 2.6rem;
  cursor: pointer;
  text-align: start;
  border-radius: 0.24rem;
  transition: background-color 150ms ease;
}

.device-timeline__label {
  display: grid;
  grid-template-columns: 2.65rem minmax(0, 1fr) max-content;
  align-items: center;
  gap: 0.6rem;
  min-width: 0;
  padding-inline-end: 0.9rem;
}

.device-timeline__image {
  display: grid;
  width: 2.65rem;
  height: 1.95rem;
  place-items: center;
  color: var(--use-muted);
}

.device-timeline__name {
  font-size: 0.91rem;
  font-weight: 550;
  overflow-wrap: anywhere;
}

.device-timeline__time-cell {
  display: grid;
  min-height: 2.6rem;
  align-items: center;
}

.device-timeline__track {
  position: relative;
  display: block;
  height: 0.75rem;
  overflow: hidden;
  border-radius: 0.15rem;
  background: color-mix(in srgb, currentColor 6%, transparent);
}

.device-timeline__track--empty {
  display: flex;
  height: auto;
  align-items: center;
  background: transparent;
}

.device-timeline__unknown {
  padding-inline-start: 0.35rem;
  color: var(--use-muted);
  font-size: 0.73rem;
}

.device-timeline__fill {
  position: absolute;
  inset-block: 0;
  min-width: 0.28rem;
  border-radius: inherit;
  background: color-mix(in srgb, currentColor 35%, transparent);
}

.device-timeline__fill[data-status='active'] {
  background: color-mix(in srgb, var(--use-accent) 52%, transparent);
}

.device-timeline__fill[data-status='backup'] {
  background: color-mix(in srgb, var(--use-backup) 52%, transparent);
}

.device-timeline__fill[data-status='idle'] {
  background: color-mix(in srgb, var(--use-idle) 52%, transparent);
}

@media (max-width: 43rem) {
  .device-timeline__calendar,
  .device-timeline__row {
    grid-template-columns: minmax(0, 1fr);
  }

  .device-timeline__caption,
  .device-timeline__guides {
    display: none;
  }

  .device-timeline__row {
    gap: 0.34rem;
    padding-block: 0.36rem;
  }

  .device-timeline__label {
    padding-inline-end: 0;
  }

  .device-timeline__track {
    min-height: 0.55rem;
  }

  .device-timeline__time-cell {
    min-height: 1.15rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .device-timeline__row {
    transition: none;
  }
}
</style>
