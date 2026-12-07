export type PostCommentNode =
  | string
  | {
      tag: string
      children: PostCommentNode[]
      href?: string
      src?: string
      alt?: string
      start?: number
      checked?: boolean
    }

export interface PostComment {
  id: string
  author: { login: string; avatarUrl: string } | null
  body: PostCommentNode[]
  excerpt: string
  createdAt: string
  url: string
  replyTo: { url: string; login: string | null } | null
}

export interface PostCommentReplies {
  comments: PostComment[]
  nextCursor: string | null
}

export interface PostCommentThread extends PostComment {
  replies: PostCommentReplies
}

export interface PostDiscussion {
  url: string
  locked: boolean
  comments: PostCommentThread[]
}

export interface PostCommentsResponse {
  discussion: PostDiscussion | null
  login: string | null
  canSignIn: boolean
}

export const POST_COMMENT_MAX_LENGTH = 4000
