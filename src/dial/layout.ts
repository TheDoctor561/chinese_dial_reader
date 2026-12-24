import type { Direction } from './table'

export type Point = { x: number; y: number }

/** Ring radii and how many tiles each holds, for one half of the circle. Odd, so that one always sits straight ahead. */
export const RINGS = [
  { radius: 178, capacity: 7 },
  { radius: 266, capacity: 9 },
  { radius: 354, capacity: 11 },
]
/** Each half fans this far either side of its direction, leaving a gap where the halves meet. */
const SPREAD = (76 * Math.PI) / 180
const MAX_STEP = (31 * Math.PI) / 180

export const AXIS: Record<Direction, number> = {
  right: 0,
  down: Math.PI / 2,
  left: Math.PI,
  up: -Math.PI / 2,
}

export type Seat = { ring: number; angle: number }

/** Seats for `count` tiles in order: nearest ring first, and within a ring straight ahead first, then alternating outward. */
export function seatsFor(direction: Direction, count: number): Seat[] {
  const seats: Seat[] = []
  RINGS.forEach(({ capacity }, ring) => {
    const n = Math.min(capacity, count - seats.length)
    if (n <= 0) return
    const step = n > 1 ? Math.min((2 * SPREAD) / (n - 1), MAX_STEP) : 0
    const offsets = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * step)
    offsets.sort((a, b) => Math.abs(a) - Math.abs(b))
    for (const offset of offsets) seats.push({ ring, angle: AXIS[direction] + offset })
  })
  return seats
}
