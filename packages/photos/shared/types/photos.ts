import type { ArthashConfig } from '../constants/arthash'
import type { PhotoReactionType } from '../constants/photo-reactions'

export type { ArthashConfig } from '../constants/arthash'
export type { PhotoReactionType } from '../constants/photo-reactions'

export interface PhotoLocation {
  provider: 'nominatim'
  displayName: string
  road?: string
  city?: string
  state?: string
  country?: string
  osmType?: string
  osmId?: number
  osmUrl?: string
}

export interface PhotoExif {
  make?: string
  model?: string
  exposureTime?: number
  fNumber?: number
  iso?: number
  focalLength?: number
  lens?: string
  dateTime?: string
  gps?: {
    latitude?: number
    longitude?: number
  }
  location?: PhotoLocation
}

export interface PhotoDetailRow {
  icon: string
  label: string
  value: string | number
}

export interface PhotoLocationDisplay {
  title: string
  context: string
  href?: string
}

export type PhotoPreviewVariant = 'thumbnail' | 'compressed' | 'origin' | 'arthash'

export type PhotoPreviewLoadingState = Record<PhotoPreviewVariant, boolean>

export type PhotoMediaType = 'image' | 'video'

export interface Photo {
  id: string
  filename: string
  mediaType: PhotoMediaType

  origin: string
  originSize: number
  originSizeFormatted: string

  compressed: string
  compressedSize: number
  compressedSizeFormatted: string

  thumbnail: string
  thumbnailSize: number
  thumbnailSizeFormatted: string

  width: number
  height: number
  arthash: string
  arthashConfig?: ArthashConfig
  createdAt: Date | string
  modifiedAt: Date | string

  private: boolean
  exif?: PhotoExif
  reactions: PhotoReactionCounts
}

export type PhotoReactionCounts = Record<PhotoReactionType, number>

export interface PhotoReactionResponse {
  counts: PhotoReactionCounts
}

export interface PhotoPagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNext?: boolean
  hasPrev?: boolean
  count?: number
}

export interface PhotoListResponse {
  photos: Photo[]
  pagination: PhotoPagination
}
