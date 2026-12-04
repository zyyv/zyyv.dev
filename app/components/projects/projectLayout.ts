interface CardSize {
  id: number
  width: number
  height: number
  angle: number
  rank: number
}

interface CardPosition {
  left: number
  top: number
}

interface Bounds extends CardPosition {
  right: number
  bottom: number
}

interface PlacedCard extends Bounds {
  id: number
  width: number
  height: number
}

export interface ProjectLayout {
  width: number
  height: number
  positions: Map<number, CardPosition>
}

const goldenAngle = Math.PI * (3 - Math.sqrt(5))
const gap = 14
const spiralSpacing = 14

export function projectVariation(id: number) {
  const hash = Math.imul(id ^ (id >>> 16), 0x45d9f3b)
  return ((hash ^ (hash >>> 16)) >>> 0) / 0x100000000
}

function enclose(first: Bounds, second: Bounds): Bounds {
  return {
    left: Math.min(first.left, second.left),
    right: Math.max(first.right, second.right),
    top: Math.min(first.top, second.top),
    bottom: Math.max(first.bottom, second.bottom),
  }
}

function circleScore(card: Bounds, occupied: Bounds) {
  const radiusSquared =
    Math.max(-card.left, card.right) ** 2 + Math.max(-card.top, card.bottom) ** 2
  const { left, right, top, bottom } = enclose(occupied, card)
  const spanDifference = right - left - (bottom - top)
  return radiusSquared + 0.35 * spanDifference ** 2
}

export function arrangeProjectCards(cards: CardSize[]): ProjectLayout {
  const positioned: PlacedCard[] = []
  let occupied: Bounds = { left: 0, right: 0, top: 0, bottom: 0 }
  const ordered = cards.toSorted(
    (a, b) =>
      a.rank - b.rank ||
      b.width * b.height - a.width * a.height ||
      projectVariation(a.id) - projectVariation(b.id),
  )

  for (const card of ordered) {
    const radians = (Math.abs(card.angle) * Math.PI) / 180
    const halfWidth = (Math.cos(radians) * card.width + Math.sin(radians) * card.height) / 2
    const halfHeight = (Math.cos(radians) * card.height + Math.sin(radians) * card.width) / 2
    const phase = projectVariation(card.id) * Math.PI * 2

    // Start with a clear spot below the existing cards to bound the spiral search.
    const fallbackTop = occupied.bottom + gap
    let best: Bounds = {
      left: -halfWidth,
      right: halfWidth,
      top: fallbackTop,
      bottom: fallbackTop + 2 * halfHeight,
    }
    let bestScore = circleScore(best, occupied)

    for (let step = 0; step * spiralSpacing ** 2 < bestScore; step++) {
      const radius = spiralSpacing * Math.sqrt(step)
      const theta = phase + step * goldenAngle
      const x = Math.cos(theta) * radius
      const y = Math.sin(theta) * radius

      const candidate = {
        left: x - halfWidth,
        right: x + halfWidth,
        top: y - halfHeight,
        bottom: y + halfHeight,
      }
      const score = circleScore(candidate, occupied)
      if (score >= bestScore) continue

      if (
        positioned.some(
          (other) =>
            candidate.left < other.right + gap &&
            candidate.right > other.left - gap &&
            candidate.top < other.bottom + gap &&
            candidate.bottom > other.top - gap,
        )
      ) {
        continue
      }

      best = candidate
      bestScore = score
    }

    positioned.push({ ...best, id: card.id, width: card.width, height: card.height })
    occupied = enclose(occupied, best)
  }

  const { left, right, top, bottom } = occupied
  const width = right - left
  const height = bottom - top
  const positions = new Map<number, CardPosition>()
  for (const card of positioned) {
    positions.set(card.id, {
      left: (card.left + card.right - card.width) / 2 - left,
      top: (card.top + card.bottom - card.height) / 2 - top,
    })
  }
  return { width, height, positions }
}

export function arrangeMasonryCards(cards: CardSize[], viewportWidth: number): ProjectLayout {
  const gap = 16
  const columnWidth = Math.max(...cards.map(({ width }) => width))
  const columnCount = Math.min(
    5,
    Math.max(1, Math.floor((viewportWidth - gap) / (columnWidth + gap))),
  )
  const columns = Array.from({ length: columnCount }, () => 0)
  const positions = new Map<number, CardPosition>()

  for (const card of cards) {
    const column = columns.indexOf(Math.min(...columns))
    positions.set(card.id, {
      left: column * (columnWidth + gap) + (columnWidth - card.width) / 2,
      top: columns[column]!,
    })
    columns[column]! += card.height + gap
  }

  return {
    width: columnCount * (columnWidth + gap) - gap,
    height: Math.max(...columns) - gap,
    positions,
  }
}
