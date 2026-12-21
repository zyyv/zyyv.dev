import { queryCollection } from '@nuxt/content/server'
import { createError } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import type { MomentDiscussionPreview, MomentReplyPreview } from '#shared/types/moment'
import type { PostComment, PostCommentReplies, PostDiscussion } from '#shared/types/post-comments'
import { getCloudflareEnv } from './cloudflare'
import { requireMoment } from './moments'
import { SITE_ORIGIN } from './post-comment-auth'
import { formatCommentBody, readReplyReference, writeReplyReference } from './post-comment-body'

export const COMMENT_REPOSITORY_ID = '304531251'
const REPOSITORY_NODE_ID = 'MDEwOlJlcG9zaXRvcnkzMDQ1MzEyNTE='
const CATEGORY_ID = 'DIC_kwDOEibHM84DFjcK'
const COMMENT_FIELDS = `
  id author { login avatarUrl(size: 96) } body bodyText bodyHTML createdAt url
  replyTo { url author { login } isMinimized }
`
const REPLY_FIELDS = `nodes { ${COMMENT_FIELDS} isMinimized } pageInfo { hasNextPage endCursor }`
const REPLY_PAGE_SIZE = 10
const localCreation = new Set<string>()

type GitHubResponse<T> = { data?: T; errors?: { type?: string }[] }
type GitHubComment = Omit<PostComment, 'body' | 'replyTo'> & {
  body: string
  bodyText: string
  bodyHTML: string
  replyTo: {
    url: string
    author: { login: string } | null
    isMinimized: boolean
  } | null
}
interface GitHubReplyPage {
  nodes: (GitHubComment & { isMinimized: boolean })[]
  pageInfo: { hasNextPage: boolean; endCursor: string | null }
}

export async function requireCommentPost(event: RequestEvent, path: unknown) {
  const notFound = () => createError({ status: 404, message: 'Post not found' })
  if (typeof path !== 'string' || path.length > 512) throw notFound()
  const momentPath = path.match(/^\/moments?\/(.+)$/)
  if (momentPath) {
    const moment = await requireMoment(event, momentPath[1])
    const preview = Array.from(moment.body.replace(/\s+/g, ' ')).slice(0, 72).join('')
    return {
      path: `/moments/${moment.id}`,
      title: preview ? `Moments — ${preview}` : 'Moments — Media post',
    }
  }
  if (!path.startsWith('/posts/')) throw notFound()
  const post = await queryCollection(event, 'posts').path(path).select('path', 'title').first()
  if (!post) throw notFound()
  return post
}

type CommentPost = Awaited<ReturnType<typeof requireCommentPost>>

export async function githubGraphql<T>(
  token: string,
  query: string,
  variables: Record<string, unknown> = {},
  signal: AbortSignal = AbortSignal.timeout(8000),
): Promise<T> {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'zyyv.dev',
    },
    body: JSON.stringify({ query, variables }),
    signal,
    redirect: 'manual',
  }).catch(() => null)

  if (response?.status === 401)
    throw createError({ status: 401, message: 'GitHub authorization has expired' })
  const result: GitHubResponse<T> | null = response?.ok
    ? await response.json().catch(() => null)
    : null
  if (result?.errors?.some((error) => error.type === 'FORBIDDEN')) {
    throw createError({ status: 403, message: 'GitHub denied the operation' })
  }
  if (!result?.data || result.errors?.length) {
    throw createError({ status: 502, message: 'GitHub Discussions is unavailable' })
  }
  return result.data
}

// Keep existing D1 keys and recognize GitHub markers created before the route was renamed.
function discussionKey(path: string) {
  return path.replace(/^\/moments\//, '/moment/')
}

function articleUrl(path: string) {
  return SITE_ORIGIN + path.split('/').map(encodeURIComponent).join('/')
}

async function findDiscussions(token: string, paths: string[], signal = AbortSignal.timeout(8000)) {
  const pending = new Map(
    paths.map((path) => [
      path,
      [...new Set([path, discussionKey(path)])].map(
        (url) => `<!-- article: ${articleUrl(url)} -->`,
      ),
    ]),
  )
  const matches = new Map<string, string>()
  let after: string | null = null
  do {
    const data: {
      repository: {
        discussions: {
          nodes: { id: string; body: string }[]
          pageInfo: { hasNextPage: boolean; endCursor: string | null }
        }
      }
    } = await githubGraphql(
      token,
      `query ArticleDiscussions($category: ID!, $after: String) {
      repository(owner: "zyyv", name: "zyyv.dev") {
        discussions(categoryId: $category, first: 50, after: $after) {
          nodes { id body }
          pageInfo { hasNextPage endCursor }
        }
      }
    }`,
      { category: CATEGORY_ID, after },
      signal,
    )
    const { nodes, pageInfo } = data.repository.discussions
    for (const { id, body } of nodes) {
      for (const [path, markers] of pending) {
        if (!markers.some((marker) => body.includes(marker))) continue
        matches.set(path, id)
        pending.delete(path)
      }
    }
    after = pageInfo.hasNextPage ? pageInfo.endCursor : null
  } while (after && pending.size)
  return matches
}

async function findDiscussion(token: string, path: string) {
  return (await findDiscussions(token, [path])).get(path) ?? null
}

function discussionDb(event: RequestEvent) {
  const db = getCloudflareEnv(event)?.DB
  if (!db && !import.meta.dev)
    throw createError({ status: 503, message: 'Comments database unavailable' })
  return db
}

async function savedDiscussion(
  db: NonNullable<ReturnType<typeof discussionDb>>,
  path: string,
): Promise<string | null> {
  return db
    .prepare('SELECT discussion_id FROM post_discussions WHERE post_path = ?')
    .bind(discussionKey(path))
    .first('discussion_id')
}

async function lookupDiscussion(
  event: RequestEvent,
  token: string,
  path: string,
): Promise<string | null> {
  const db = discussionDb(event)
  const saved = db ? await savedDiscussion(db, path) : null
  return saved ?? findDiscussion(token, path)
}

function toPostComment({
  id,
  author,
  body,
  bodyText,
  bodyHTML,
  createdAt,
  url,
  replyTo,
}: GitHubComment): PostComment {
  const reference = replyTo && !replyTo.isMinimized ? readReplyReference(body, url) : null
  const text =
    reference && bodyText.startsWith(reference.label)
      ? bodyText.slice(reference.label.length).trimStart()
      : bodyText
  return {
    id,
    author,
    body: formatCommentBody(bodyHTML, url, reference?.url),
    excerpt: text.slice(0, 240),
    createdAt,
    url,
    replyTo:
      replyTo && !replyTo.isMinimized
        ? {
            url: reference?.url ?? replyTo.url,
            login: reference ? reference.login : (replyTo.author?.login ?? null),
          }
        : null,
  }
}

export async function resolvePostReply(
  event: RequestEvent,
  token: string,
  path: string,
  targetId: string,
) {
  const discussionId = await lookupDiscussion(event, token, path)
  if (!discussionId) throw createError({ status: 404, message: 'Discussion not found' })

  const { node } = await githubGraphql<{
    node: {
      id: string
      url?: string
      author?: { login: string } | null
      discussion?: { id: string } | null
      isMinimized?: boolean
      deletedAt?: string | null
      replyTo?: { id: string; isMinimized: boolean; replyTo: { id: string } | null } | null
    } | null
  }>(
    token,
    `query ArticleReplyTarget($id: ID!) {
    node(id: $id) {
      ... on DiscussionComment {
        id url author { login } discussion { id } isMinimized deletedAt
        replyTo { id isMinimized replyTo { id } }
      }
    }
  }`,
    { id: targetId },
  )

  if (
    !node ||
    !node.url ||
    node.discussion?.id !== discussionId ||
    node.isMinimized ||
    node.deletedAt ||
    node.replyTo?.isMinimized ||
    node.replyTo?.replyTo
  ) {
    throw createError({ status: 404, message: 'Comment to reply to not found' })
  }

  return {
    discussionId,
    threadId: node.replyTo?.id ?? node.id,
    reference: node.replyTo ? writeReplyReference(node.url, node.author?.login ?? null) : null,
  }
}

function visibleReplies(page: GitHubReplyPage): PostCommentReplies {
  return {
    comments: page.nodes.filter((reply) => !reply.isMinimized).map(toPostComment),
    nextCursor: page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null,
  }
}

export async function loadMomentReplyPreviews(event: RequestEvent, token: string, ids: string[]) {
  const db = discussionDb(event)
  const matches = new Map<string, string>()
  let paths = ids.map((id) => `/moments/${id}`)
  if (db) {
    const { results }: { results: { post_path: string; discussion_id: string | null }[] } = await db
      .prepare(`SELECT '/moments/' || moments.id AS post_path, discussion_id FROM moments
        LEFT JOIN post_discussions ON post_discussions.post_path = '/moment/' || moments.id
        WHERE moments.id IN (SELECT value FROM json_each(?))`)
      .bind(JSON.stringify(ids))
      .all()
    paths = results.map((row) => row.post_path)
    for (const row of results) {
      if (row.discussion_id) matches.set(row.post_path, row.discussion_id)
    }
  }
  const missing = paths.filter((path) => !matches.has(path))
  if (missing.length) {
    for (const [path, discussion] of await findDiscussions(token, missing)) {
      matches.set(path, discussion)
    }
  }
  if (!matches.size) return {}

  type Reply = Omit<MomentReplyPreview, 'excerpt'> & { bodyText: string; isMinimized: boolean }
  const { nodes } = await githubGraphql<{
    nodes: ({ id: string; comments: { totalCount: number; nodes: (Reply | null)[] } } | null)[]
  }>(
    token,
    `query MomentReplyPreviews($ids: [ID!]!) {
      nodes(ids: $ids) {
        ... on Discussion {
          id
          comments(first: 30) {
            totalCount
            nodes { author { login avatarUrl(size: 96) } createdAt bodyText isMinimized }
          }
        }
      }
    }`,
    { ids: [...matches.values()] },
  )
  const discussions = new Map(nodes.flatMap((node) => (node ? [[node.id, node]] : [])))
  const previews: Record<string, MomentDiscussionPreview> = {}
  for (const [path, discussion] of matches) {
    const comments = discussions.get(discussion)?.comments
    if (!comments?.totalCount) continue
    const reply = comments.nodes.find((item) => item && !item.isMinimized)
    previews[path.slice('/moments/'.length)] = {
      commentCount: comments.totalCount,
      firstReply: reply
        ? {
            author: reply.author,
            createdAt: reply.createdAt,
            excerpt: Array.from(reply.bodyText.trim()).slice(0, 360).join(''),
          }
        : undefined,
    }
  }
  return previews
}

export async function loadPostDiscussion(
  event: RequestEvent,
  token: string,
  path: string,
): Promise<PostDiscussion | null> {
  const id = await lookupDiscussion(event, token, path)
  if (!id) return null

  const { node } = await githubGraphql<{
    node: {
      url: string
      locked: boolean
      comments: { nodes: (GitHubComment & { isMinimized: boolean; replies: GitHubReplyPage })[] }
    } | null
  }>(
    token,
    `query ArticleComments($id: ID!, $replyLimit: Int!) {
    node(id: $id) {
      ... on Discussion {
        url locked
        comments(last: 30) {
          nodes {
            ${COMMENT_FIELDS} isMinimized
            replies(first: $replyLimit) { ${REPLY_FIELDS} }
          }
        }
      }
    }
  }`,
    { id, replyLimit: REPLY_PAGE_SIZE },
  )
  if (!node) throw createError({ status: 502, message: 'The GitHub discussion is unavailable' })
  return {
    url: node.url,
    locked: node.locked,
    comments: node.comments.nodes
      .filter((comment) => !comment.isMinimized)
      .map((comment) => ({ ...toPostComment(comment), replies: visibleReplies(comment.replies) })),
  }
}

export async function loadPostReplies(
  event: RequestEvent,
  token: string,
  path: string,
  parent: string,
  after: string,
) {
  const id = await lookupDiscussion(event, token, path)
  if (!id) throw createError({ status: 404, message: 'Discussion not found' })

  const { node } = await githubGraphql<{
    node: {
      discussion?: { id: string } | null
      isMinimized?: boolean
      replyTo?: { id: string } | null
      replies?: GitHubReplyPage
    } | null
  }>(
    token,
    `query ArticleReplies($id: ID!, $after: String!, $limit: Int!) {
    node(id: $id) {
      ... on DiscussionComment {
        discussion { id }
        isMinimized
        replyTo { id }
        replies(first: $limit, after: $after) { ${REPLY_FIELDS} }
      }
    }
  }`,
    { id: parent, after, limit: REPLY_PAGE_SIZE },
  )

  if (!node || node.discussion?.id !== id || node.isMinimized || node.replyTo || !node.replies) {
    throw createError({ status: 404, message: 'Comment thread not found' })
  }
  return visibleReplies(node.replies)
}

async function createDiscussion(token: string, post: CommentPost) {
  const url = articleUrl(post.path)
  const { createDiscussion } = await githubGraphql<{
    createDiscussion: { discussion: { id: string } }
  }>(
    token,
    `mutation StartArticleDiscussion($input: CreateDiscussionInput!) {
      createDiscussion(input: $input) { discussion { id } }
    }`,
    {
      input: {
        repositoryId: REPOSITORY_NODE_ID,
        categoryId: CATEGORY_ID,
        title: post.title,
        body: `${url}\n\n<!-- article: ${url} -->`,
      },
    },
  )
  return createDiscussion.discussion.id
}

export async function ensurePostDiscussion(event: RequestEvent, token: string, post: CommentPost) {
  const db = discussionDb(event)
  const busy = () =>
    createError({ status: 409, message: 'Another reader is starting this discussion' })

  if (!db) {
    if (localCreation.has(post.path)) throw busy()
    localCreation.add(post.path)
    try {
      return (await findDiscussion(token, post.path)) ?? (await createDiscussion(token, post))
    } finally {
      localCreation.delete(post.path)
    }
  }

  const existing = await savedDiscussion(db, post.path)
  if (existing) return existing

  // Keep the reservation through ambiguous GitHub failures. The next owner checks
  // for the canonical article marker before attempting another creation.
  const now = Date.now()
  const lease = now + 60_000
  const reservation = await db
    .prepare(`
    INSERT INTO post_discussions (post_path, lease_until) VALUES (?1, ?2)
    ON CONFLICT(post_path) DO UPDATE SET lease_until = excluded.lease_until
    WHERE discussion_id IS NULL AND lease_until <= ?3
    RETURNING lease_until
  `)
    .bind(discussionKey(post.path), lease, now)
    .first('lease_until')
  if (!reservation) {
    const created = await savedDiscussion(db, post.path)
    if (created) return created
    throw busy()
  }

  const id = (await findDiscussion(token, post.path)) ?? (await createDiscussion(token, post))
  const saved: string | null = await db
    .prepare(`
    UPDATE post_discussions SET discussion_id = ?1, lease_until = 0
    WHERE post_path = ?2 AND lease_until = ?3
    RETURNING discussion_id
  `)
    .bind(id, discussionKey(post.path), lease)
    .first('discussion_id')
  if (!saved) throw busy()
  return saved
}

export async function addPostComment(
  token: string,
  discussionId: string,
  body: string,
  threadId?: string,
) {
  const result = await githubGraphql<{
    addDiscussionComment: {
      comment: GitHubComment & { discussion: { comments: { totalCount: number } } }
    }
  }>(
    token,
    `mutation CommentOnArticle($input: AddDiscussionCommentInput!) {
      addDiscussionComment(input: $input) {
        comment {
          ${COMMENT_FIELDS}
          discussion { comments(first: 1) { totalCount } }
        }
      }
    }`,
    { input: { discussionId, body, replyToId: threadId } },
  )
  const created = result.addDiscussionComment.comment
  const comment = toPostComment(created)
  return {
    comment,
    discussionUrl: comment.url.split('#')[0]!,
    threadId: threadId ?? null,
    commentCount: created.discussion.comments.totalCount,
  }
}
