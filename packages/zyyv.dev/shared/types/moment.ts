export interface MomentAttachment {
  id: string
  type: 'image' | 'video'
  alt: string
  photoId?: string
  thumbnailUrl?: string
}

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
