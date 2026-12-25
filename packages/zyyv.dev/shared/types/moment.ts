import type { ArthashConfig } from '@zyyv/ui/arthash'

export interface MomentImageAttachment {
  id: string
  type: 'image'
  alt: string
  photoId?: string
  thumbnailUrl?: string
  width: number
  height: number
  arthash: string
  arthashConfig?: ArthashConfig
}

export type MomentAttachment =
  | MomentImageAttachment
  | { id: string; type: 'video'; alt: string; thumbnailUrl?: string; photoId?: never }

export interface MomentLike {
  likeCount: number
  liked: boolean
}

export interface Moment extends MomentLike {
  id: string
  body: string
  media: MomentAttachment[]
  createdAt: string
  preview?: { inlineHtml?: string }
}

export type MomentReplyPreview = Pick<PostComment, 'author' | 'createdAt' | 'excerpt'>

export interface MomentDiscussionPreview {
  commentCount: number
  firstReply?: MomentReplyPreview
}

export interface MomentFeed {
  moments: Moment[]
  nextCursor: string | null
}
import type { PostComment } from './post-comments'
