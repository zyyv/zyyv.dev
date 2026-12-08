export interface UseMoney {
  amount: number
  currency: string
}

export interface UseRecord {
  id: string
  type: 'bought' | 'started' | 'updated' | 'renewed' | 'stopped' | 'sold' | 'note'
  date: string
  title?: string
  note?: string
  cost?: UseMoney
}

export interface UseItem {
  id: string
  name: string
  kind: 'hardware' | 'software' | 'subscription' | 'other'
  status?: 'active' | 'backup' | 'idle' | 'retired' | 'sold'
  referencePrice?: UseMoney & { basis: string; source: string }
  summary?: string
  icon?: string
  iconPreview?: string[]
  href?: string
  note?: string
  comment?: string
  specs?: { label: string; value: string }[]
  hardware?: {
    brand?: string
    model?: string
    variant?: string
    color?: string
    memoryGB?: number
    storageGB?: number
  }
  software?: { version?: string; platforms?: string[] }
  subscription?: {
    plan?: string
    price?: UseMoney
    cycle?: 'month' | 'year' | 'one-time'
    renewsOn?: string
    autoRenew?: boolean
  }
  image?: {
    src: string
    alt: string
    width: number
    height: number
    maskSrc?: string
    source?: { label: string; href: string }
  }
  links?: { label: string; href: string }[]
  history?: UseRecord[]
}

export interface UseSwatch {
  name: string
  hex: string
}

export interface UseCategory {
  id: string
  label: string
  layout?: 'devices' | 'palette' | 'icons'
  description?: string
  groups?: { id: string; label: string; items: UseItem[] }[]
  swatches?: UseSwatch[]
}
