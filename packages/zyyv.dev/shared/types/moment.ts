export interface MomentAttachment {
  id: string
  type: 'image' | 'video'
  alt: string
  photoId?: string
  thumbnailUrl?: string
}

export interface Moment {
  id: string
  body: string
  media: MomentAttachment[]
  createdAt: string
}

export interface MomentFeed {
  moments: Moment[]
  nextCursor: string | null
}
