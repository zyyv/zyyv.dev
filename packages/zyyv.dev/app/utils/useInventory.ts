import type { UseCategory, UseItem, UseMoney, UseRecord } from '~/types/use'

export const useStatusLabels = {
  active: '在用',
  backup: '备用',
  idle: '吃灰',
  retired: '停用',
  sold: '已转出',
} satisfies Record<NonNullable<UseItem['status']>, string>

export const useRecordLabels = {
  bought: '购入',
  started: '开始使用',
  updated: '调整',
  renewed: '续费',
  stopped: '停用',
  sold: '转出',
  note: '笔记',
} satisfies Record<UseRecord['type'], string>

const cycles = {
  month: '月',
  year: '年',
  'one-time': '一次性',
}

export function formatUseMoney({ amount, currency }: UseMoney) {
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency }).format(amount)
}

export function getUseItemFields(item: UseItem) {
  const { hardware, software, subscription } = item
  const fields = [
    { label: '品牌', value: hardware?.brand },
    { label: '型号', value: hardware?.model },
    { label: '配置', value: hardware?.variant },
    { label: '颜色', value: hardware?.color },
    { label: '内存', value: hardware?.memoryGB && `${hardware.memoryGB} GB` },
    { label: '存储', value: hardware?.storageGB && `${hardware.storageGB} GB` },
    { label: '版本', value: software?.version },
    { label: '平台', value: software?.platforms?.join('、') },
    { label: '方案', value: subscription?.plan },
    {
      label: '费用',
      value: subscription?.price && formatUseMoney(subscription.price),
    },
    { label: '计费周期', value: subscription?.cycle && cycles[subscription.cycle] },
    { label: '续费日期', value: subscription?.renewsOn },
    {
      label: '自动续费',
      value:
        subscription?.autoRenew === undefined ? undefined : subscription.autoRenew ? '是' : '否',
    },
  ]
  return [...fields.filter((field) => field.value), ...(item.specs ?? [])]
}

const day = 86_400_000

function isDeviceStillHeld(status: UseItem['status']) {
  return status === 'active' || status === 'backup' || status === 'idle'
}

export function getDeviceOwnership(item: UseItem, today: number) {
  const history = [...(item.history ?? [])]
    .filter((record) => Number.isFinite(Date.parse(record.date)))
    .sort((a, b) => a.date.localeCompare(b.date))
  const purchase = history.find((record) => record.type === 'bought')
  const start = purchase ?? history.find((record) => record.type === 'started')
  const latestStartIndex = history.findLastIndex(
    (record) => record.type === 'bought' || record.type === 'started',
  )
  const end = history.findLast(
    (record, index) =>
      index > latestStartIndex && (record.type === 'stopped' || record.type === 'sold'),
  )
  const ongoing = !end && isDeviceStillHeld(item.status)
  const endsAt = ongoing ? today : end && Date.parse(end.date)
  const startsAt = start && Date.parse(start.date)
  const days =
    startsAt !== undefined && endsAt !== undefined && endsAt >= startsAt
      ? Math.floor((endsAt - startsAt) / day)
      : undefined
  const actualPrice = purchase?.cost
  const price = actualPrice ?? item.referencePrice
  const dailyPrice =
    price && days ? { amount: price.amount / days, currency: price.currency } : undefined

  return {
    start,
    end,
    ongoing,
    days,
    price,
    actualPrice: actualPrice !== undefined,
    dailyPrice,
    missingDate: !start ? '缺开始日期' : endsAt === undefined ? '缺结束日期' : undefined,
  }
}

function getDevicePeriods(item: UseItem, today: number) {
  const periods: { start: number; end: number; ongoing?: boolean }[] = []
  const history = [...(item.history ?? [])].sort((a, b) => a.date.localeCompare(b.date))
  let start: number | undefined

  for (const record of history) {
    const date = Date.parse(record.date)
    if (!Number.isFinite(date)) continue

    if (record.type === 'bought' || record.type === 'started') {
      start ??= date
    } else if (record.type === 'stopped' || record.type === 'sold') {
      periods.push({ start: start ?? date, end: date })
      start = undefined
    }
  }

  if (start !== undefined) {
    const ongoing = start <= today && isDeviceStillHeld(item.status)
    periods.push({ start, end: ongoing ? today : start, ongoing })
  }
  return periods
}

export function buildDeviceTimeline(groups: NonNullable<UseCategory['groups']>, today: number) {
  const datedGroups = groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({ item, periods: getDevicePeriods(item, today) })),
  }))
  const dates = datedGroups.flatMap((group) =>
    group.items.flatMap(({ periods }) => periods.flatMap(({ start, end }) => [start, end])),
  )
  const firstYear = new Date(Math.min(today, ...dates)).getUTCFullYear()
  const end = Math.max(today, ...dates)
  const lastYear = new Date(end).getUTCFullYear()
  const start = Date.UTC(firstYear, 0)
  const length = end - start + day
  const position = (date: number) => ((date - start) / length) * 100

  return {
    years: Array.from({ length: lastYear - firstYear + 1 }, (_, index) => {
      const year = firstYear + index
      return { year, position: position(Date.UTC(year, 0)) }
    }),
    todayIsEnd: today === end,
    groups: datedGroups.map((group) => ({
      ...group,
      items: group.items.map(({ item, periods }) => ({
        item,
        tracks: periods.map(({ start, end, ongoing }) => ({
          start,
          left: position(start),
          width: position(end + day) - position(start),
          ongoing,
        })),
      })),
    })),
  }
}
