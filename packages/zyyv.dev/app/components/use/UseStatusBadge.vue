<script setup lang="ts">
import type { UseItem } from '~/types/use'
import { useStatusLabels } from '~/utils/useInventory'

defineProps<{ status: NonNullable<UseItem['status']> }>()
</script>

<template>
  <span class="device-status" :data-status="status">{{ useStatusLabels[status] }}</span>
</template>

<style scoped>
.device-status {
  --badge-ink: var(--use-muted);

  display: inline-flex;
  align-items: center;
  min-height: 1.3rem;
  padding-inline: 0.4rem;
  border-radius: 0.22rem;
  background: color-mix(in srgb, var(--badge-ink) 14%, transparent);
  color: var(--badge-ink);
  font-size: 0.72rem;
  font-weight: 630;
  line-height: 1;
  white-space: nowrap;
}

.device-status[data-status='active'] {
  --badge-ink: var(--use-active);
}

.device-status[data-status='backup'] {
  --badge-ink: var(--use-backup);
}

.device-status[data-status='idle'] {
  --badge-ink: var(--use-idle);
}
</style>
