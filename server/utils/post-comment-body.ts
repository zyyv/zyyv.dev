import { parseFragment } from 'parse5'
import type { DefaultTreeAdapterTypes } from 'parse5'
import type { PostCommentNode } from '#shared/types/post-comments'

const replyLink = /^(https:\/\/github\.com\/[^/]+\/[^/]+\/discussions\/\d+)#discussioncomment-\d+$/
const replyHeader = /^\[(Reply to (@[A-Za-z0-9-]+|comment))\]\(([^\s)]+)\)\r?\n\r?\n/

export function writeReplyReference(url: string, login: string | null) {
  const label = login && /^[A-Za-z0-9-]+$/.test(login) ? `@${login}` : 'comment'
  return `[Reply to ${label}](${url})`
}

export function readReplyReference(body: string, commentUrl: string) {
  const match = replyHeader.exec(body)
  if (!match) return null
  const [, label = '', target = '', url = ''] = match
  const discussion = replyLink.exec(url)?.[1]
  if (!discussion || discussion !== replyLink.exec(commentUrl)?.[1] || url === commentUrl)
    return null
  return { label, url, login: target === 'comment' ? null : target.slice(1) }
}

const markdownTags = new Set([
  'p',
  'br',
  'hr',
  'strong',
  'b',
  'em',
  'i',
  'del',
  's',
  'sub',
  'sup',
  'kbd',
  'blockquote',
  'code',
  'pre',
  'ul',
  'ol',
  'li',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'a',
  'img',
  'input',
])
const discardedTags = new Set(['script', 'style', 'iframe', 'object', 'template', 'svg', 'math'])

function attribute(node: DefaultTreeAdapterTypes.Element, name: string) {
  return node.attrs.find((attr) => attr.name === name)?.value
}

function webUrl(value: string | undefined, baseUrl: string) {
  if (!value) return undefined
  const url = URL.parse(value, baseUrl)
  if (url && ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) {
    return url.href
  }
}

function markdownNode(node: DefaultTreeAdapterTypes.ChildNode, baseUrl: string): PostCommentNode[] {
  if ('value' in node) return [node.value]
  if (!('tagName' in node) || discardedTags.has(node.tagName)) return []

  const { tagName: tag } = node
  const children = node.childNodes.flatMap((child) => markdownNode(child, baseUrl))
  if (!markdownTags.has(tag)) return children

  switch (tag) {
    case 'a': {
      const href = webUrl(attribute(node, 'href'), baseUrl)
      return href ? [{ tag, children, href }] : children
    }
    case 'img': {
      const src = webUrl(attribute(node, 'src'), baseUrl)
      const alt = attribute(node, 'alt') ?? ''
      return src ? [{ tag, children, src, alt }] : [alt]
    }
    case 'input':
      return attribute(node, 'type') === 'checkbox'
        ? [{ tag, children, checked: attribute(node, 'checked') !== undefined }]
        : []
    case 'ol': {
      const start = Number(attribute(node, 'start'))
      return [{ tag, children, start: Number.isSafeInteger(start) ? start : undefined }]
    }
    default:
      return [{ tag, children }]
  }
}

export function formatCommentBody(
  html: string,
  baseUrl: string,
  replyUrl?: string,
): PostCommentNode[] {
  const body = parseFragment(html).childNodes.flatMap((node) => markdownNode(node, baseUrl))
  if (replyUrl) {
    const first = body.findIndex((node) => typeof node !== 'string' || Boolean(node.trim()))
    const paragraph = body[first]
    const link = typeof paragraph === 'object' && paragraph.tag === 'p' && paragraph.children[0]
    if (link && typeof link === 'object' && link.href === replyUrl) body.splice(first, 1)
  }
  return body
}
