import { getCookie, setCookie } from 'nuxt/server'
import type { RequestEvent } from 'nuxt/server'
import type { Moment, MomentLike } from '#shared/types/moment'

const cookieName = 'zyyv_moment_visitor'
const visitorPattern = /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/

export function momentVisitor(event: RequestEvent) {
  const value = getCookie(event, cookieName)
  return value && visitorPattern.test(value) ? value : null
}

// Nuxt dev reads published moments without a D1 binding. Keep local likes off production.
const localLikes = new Map<string, Set<string>>()

export function withLocalLikes(event: RequestEvent, moment: Moment): Moment {
  const visitors = localLikes.get(moment.id)
  return {
    ...moment,
    likeCount: (moment.likeCount ?? 0) + (visitors?.size ?? 0),
    liked: visitors?.has(momentVisitor(event) ?? '') ?? false,
  }
}

export function setLocalLike(moment: Moment, visitor: string, liked: boolean): MomentLike {
  const visitors = localLikes.get(moment.id) ?? new Set<string>()
  if (liked) visitors.add(visitor)
  else visitors.delete(visitor)
  localLikes.set(moment.id, visitors)
  return { liked, likeCount: moment.likeCount + Number(liked) - Number(moment.liked) }
}

export function rememberMomentVisitor(event: RequestEvent, visitor: string) {
  setCookie(event, cookieName, visitor, {
    path: '/',
    httpOnly: true,
    secure: !import.meta.dev,
    sameSite: 'lax',
    maxAge: 365 * 24 * 60 * 60,
  })
}
