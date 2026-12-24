import { RINGS, seatsFor, type Point } from './layout'
import { sounds } from './sound'
import type { Box, Glyph, Origin, Side } from './table'

const NS = 'http://www.w3.org/2000/svg'
const CENTER_SIZE = 168
const TILE_SIZE = 56
/** Within this distance of the centre nothing is pointed at. */
const DEAD_ZONE = 100
/** Pointing at another tile needs it to be nearer by this much, so the choice never flickers on a boundary. */
const HYSTERESIS = 9
/** Tiles swell as the hand comes within about this distance. */
const WAKE_RANGE = 62
/** A press shorter and stiller than this is a tap, which leaves the dial open. */
const TAP_MS = 260
const TAP_PX = 7
const KEY_STEP = 44

type Tile = Glyph & {
  side: Side
  ring: number
  angle: number
  group: SVGGElement
  pinyinText: SVGTextElement
  meaningText: SVGTextElement
  opacity: number
  scale: number
}

/** `held`: the pointer is down and steering. `open`: left open by a tap, steering by hover. `chosen`: closed with one tile kept. */
type Phase = 'idle' | 'held' | 'open' | 'chosen'

export type Reading = { phase: Phase; glyph: Glyph; side?: Side }

const el = <K extends keyof SVGElementTagNameMap>(name: K, attributes: Record<string, string | number> = {}, parent?: Element) => {
  const node = document.createElementNS(NS, name)
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value))
  parent?.append(node)
  return node
}
const clamp01 = (n: number) => Math.max(0, Math.min(1, n))
/** Moves toward a target at a rate independent of the frame rate. */
const ease = (from: number, to: number, dt: number, seconds: number) => to + (from - to) * Math.exp(-dt / seconds)
/** Places the 1024 glyph square centred on the origin at `size`. */
const glyphTransform = (size: number) => `scale(${size / 1024}) translate(-512 -512)`

/** Runs the dial inside `svg` until the returned function is called. All motion is written straight to the SVG, outside React. */
export function mountDial(svg: SVGSVGElement, origin: Origin, onRead: (reading: Reading) => void) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const lifetime = new AbortController()
  const { signal } = lifetime

  const world = el('g', {}, svg)
  const ringLayer = el('g', { class: 'rings' }, world)
  const line = el('line', { class: 'reach' }, world)
  const tileLayer = el('g', {}, world)
  const center = el('g', { class: 'center' }, world)
  const centerGlyph = el('g', {}, center)
  const pinyinText = el('text', { class: 'pinyin', y: 0 }, center)
  const meaningText = el('text', { class: 'meaning', y: 0 }, center)
  const cursor = el('circle', { class: 'cursor', r: 5 }, world)

  const rings = origin.sides.flatMap((side) =>
    RINGS.map(({ radius }, ring) => {
      const seats = seatsFor(side.direction, side.tiles.length).filter((seat) => seat.ring === ring)
      return { side, ring, radius, isUsed: seats.length > 0, path: el('path', {}, ringLayer), opacity: 0 }
    }),
  ).filter((ring) => ring.isUsed)

  const tiles: Tile[] = origin.sides.flatMap((side) => {
    const seats = seatsFor(side.direction, side.tiles.length)
    return side.tiles.map((glyph, i) => {
      const group = el('g', { class: 'tile' }, tileLayer)
      const shape = el('g', { transform: glyphTransform(TILE_SIZE) }, group)
      glyph.parts.forEach((part, p) => el('path', { d: part.d, class: p === side.keptPart ? 'kept' : 'changed' }, shape))
      const pinyin = el('text', { class: 'tile-pinyin', y: TILE_SIZE / 2 + 14 }, group)
      pinyin.textContent = glyph.pinyin
      const meaning = el('text', { class: 'tile-meaning', y: TILE_SIZE / 2 + 27 }, group)
      meaning.textContent = glyph.meaning
      return { ...glyph, side, ...seats[i], group, pinyinText: pinyin, meaningText: meaning, opacity: 0, scale: 1 }
    })
  })

  let phase: Phase = 'idle'
  let candidate: Tile | undefined
  /** The hand on screen, relative to the middle of the dial. */
  let hand: Point = { x: 0, y: 0 }
  let pan: Point = { x: 0, y: 0 }
  /** 0 closed to 1 open, sprung per ring so the rings follow one another out. */
  const open = RINGS.map(() => ({ value: 0, velocity: 0 }))
  let press: { at: number; x: number; y: number; moved: boolean; wasOpen: boolean } | undefined
  let size = { width: 1, height: 1, middle: { x: 0, y: 0 }, scale: 1, gain: 0 }
  let frame = 0
  let last = 0

  const isOpen = () => phase === 'held' || phase === 'open'

  function measure() {
    const { width, height } = svg.getBoundingClientRect()
    const reach = Math.min(width, height) / 2
    const scale = Math.max(0.74, Math.min(1.08, reach / 400))
    const outer = (RINGS.at(-1)!.radius + 20) * scale
    size = {
      width,
      height,
      middle: { x: width / 2, y: height / 2 },
      scale,
      // The table slides against the hand just enough for the outermost ring to come within reach.
      gain: Math.max(0.12, outer / Math.max(60, reach - 28) - 1),
    }
    pinyinText.setAttribute('y', String((CENTER_SIZE / 2) * scale + 20))
    meaningText.setAttribute('y', String((CENTER_SIZE / 2) * scale + 38))
    wake()
  }

  // — Centre character —

  let shown: { glyph: Glyph; side?: Side; layers: SVGPathElement[] } | undefined

  /** Shows a character in the centre. A part it shares with the last one glides into place while the other part is exchanged. */
  function showCenter(glyph: Glyph, side?: Side) {
    const previous = shown
    if (previous?.glyph === glyph && previous.side === side) return
    const layers = glyph.parts.map((part, p) =>
      el('path', { d: part.d, class: side && p === side.keptPart ? 'kept' : 'changed' }, centerGlyph),
    )
    const shared = side ?? previous?.side
    const continues = previous && shared && (!previous.side || !side || previous.side === side)
    const duration = calm.matches ? 0 : 170
    layers.forEach((layer, p) => {
      const old = previous?.layers[p]
      if (continues && p === shared.keptPart) {
        old!.remove()
        layer.animate([{ transform: boxTransform(glyph.parts[p].box, previous.glyph.parts[p].box) }, { transform: 'none' }], {
          duration,
          easing: 'cubic-bezier(.2,.8,.2,1)',
        })
        return
      }
      const away = side ?? previous?.side
      const [dx, dy] = away ? AWAY[away.direction] : [0, 0]
      layer.animate([{ opacity: 0, transform: `translate(${dx * 170}px, ${dy * 170}px)` }, { opacity: 1, transform: 'none' }], {
        duration,
        easing: 'cubic-bezier(.2,.8,.2,1)',
      })
      if (old) {
        old.animate([{ opacity: Number(getComputedStyle(old).opacity) }, { opacity: 0 }], { duration: duration * 0.6, fill: 'forwards' }).onfinish = () =>
          old.remove()
      }
    })
    shown = { glyph, side, layers }
    pinyinText.textContent = glyph.pinyin
    meaningText.textContent = glyph.meaning
  }

  // — State —

  function read() {
    const glyph = candidate ?? origin
    // Once a tile is chosen the centre is itself again; the tile keeps its place on the table.
    if (phase === 'chosen') showCenter(origin)
    else showCenter(glyph, candidate?.side)
    onRead({ phase, glyph, side: candidate?.side })
  }

  function setPhase(next: Phase) {
    phase = next
    svg.dataset.phase = next
    read()
    wake()
  }

  function openDial(next: 'held' | 'open') {
    candidate = undefined
    sounds.open()
    setPhase(next)
  }

  function release() {
    if (candidate) {
      sounds.choose(Math.cos(candidate.angle) * 0.6)
      setPhase('chosen')
    } else {
      sounds.close()
      setPhase('idle')
    }
  }

  const handOnTable = (): Point => ({ x: hand.x - pan.x, y: hand.y - pan.y })
  const seatOf = (tile: Tile, spread = 1): Point => {
    const radius = RINGS[tile.ring].radius * size.scale * spread
    return { x: Math.cos(tile.angle) * radius, y: Math.sin(tile.angle) * radius }
  }

  function aim() {
    const at = handOnTable()
    const pull = Math.hypot(at.x, at.y)
    let next: Tile | undefined
    // Leaving the dead zone and returning to it happen at slightly different distances.
    if (pull > (DEAD_ZONE + (candidate ? -HYSTERESIS : HYSTERESIS)) * size.scale) {
      let best = Infinity
      for (const tile of tiles) {
        const seat = seatOf(tile)
        const gap = Math.hypot(seat.x - at.x, seat.y - at.y) - (tile === candidate ? HYSTERESIS : 0)
        if (gap < best) [best, next] = [gap, tile]
      }
    }
    if (next === candidate) return
    candidate = next
    if (next) sounds.tick(next.ring, Math.cos(next.angle) * 0.6)
    else sounds.home()
    read()
  }

  // — Drawing —

  function wake() {
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(draw)
    }
  }

  function draw(now: number) {
    const dt = Math.min(0.034, Math.max(0.001, (now - last) / 1000))
    last = now
    let isMoving = false
    const settle = (from: number, to: number, seconds: number) => {
      if (Math.abs(to - from) < 0.002) return to
      isMoving = true
      return ease(from, to, dt, calm.matches ? 0.001 : seconds)
    }

    const target = phase === 'idle' ? { x: 0, y: 0 } : { x: -hand.x * size.gain, y: -hand.y * size.gain }
    pan = { x: settle(pan.x, target.x, 0.07), y: settle(pan.y, target.y, 0.07) }
    if (isOpen()) aim()

    open.forEach((spring, ring) => {
      // Later rings wait for the one before; closing happens all at once.
      const to = isOpen() && (ring === 0 || open[ring - 1].value > 0.45) ? 1 : phase === 'chosen' ? spring.value : isOpen() ? spring.value : 0
      if (calm.matches) {
        spring.value = to
        return
      }
      spring.velocity += ((to - spring.value) * 420 - spring.velocity * 30) * dt
      spring.value += spring.velocity * dt
      if (Math.abs(to - spring.value) + Math.abs(spring.velocity) * 0.01 < 0.001) {
        spring.value = to
        spring.velocity = 0
      } else isMoving = true
    })

    const at = handOnTable()
    const pull = Math.hypot(at.x, at.y) / size.scale
    /** How strongly a ring shows: the near ring at once, further ones as the pull reaches for them, nearer ones fading once passed. */
    const presence = (ring: number) => {
      const reach = pull - RINGS[ring].radius
      const coming = ring === 0 ? 1 : clamp01(1 + (reach + 60) / 88) * 0.85 + 0.15 * clamp01(2 - ring)
      const passed = clamp01((reach - 50) / 70)
      return coming * (1 - 0.72 * passed)
    }

    for (const tile of tiles) {
      const seat = seatOf(tile, 0.5 + 0.5 * open[tile.ring].value)
      const isCandidate = tile === candidate
      let opacity = 0
      let scale = 1
      if (isOpen()) {
        const near = Math.exp(-((Math.hypot(seat.x - at.x, seat.y - at.y) / (WAKE_RANGE * size.scale)) ** 2))
        const isOtherHalf = candidate !== undefined && candidate.side !== tile.side
        opacity = clamp01(open[tile.ring].value) * Math.max(presence(tile.ring) * (isOtherHalf ? 0.16 : 0.82), isCandidate ? 1 : near * 0.9)
        scale = 1 + 0.42 * near + (isCandidate ? 0.16 : 0)
      } else if (phase === 'chosen' && isCandidate) {
        opacity = 1
        scale = 1.7
      }
      tile.opacity = settle(tile.opacity, opacity, opacity > tile.opacity ? 0.045 : 0.07)
      tile.scale = settle(tile.scale, scale, 0.05)
      tile.group.style.display = tile.opacity < 0.01 ? 'none' : ''
      tile.group.setAttribute('transform', `translate(${seat.x} ${seat.y}) scale(${tile.scale * size.scale})`)
      tile.group.style.opacity = String(tile.opacity)
      tile.group.classList.toggle('is-candidate', isCandidate)
      tile.group.classList.toggle('is-lit', candidate?.side === tile.side)
    }

    for (const ring of rings) {
      const isOther = candidate !== undefined && candidate.side !== ring.side
      ring.opacity = settle(ring.opacity, isOpen() ? presence(ring.ring) * (isOther ? 0.25 : 1) : 0, 0.07)
      ring.path.style.opacity = String(ring.opacity)
      ring.path.setAttribute('d', arc(ring.radius * size.scale * (0.5 + 0.5 * open[ring.ring].value), ring.side))
    }

    const tip = phase === 'chosen' && candidate ? seatOf(candidate) : at
    const distance = Math.hypot(tip.x, tip.y)
    // Pulling down, the line starts below the centre's reading instead of striking through it.
    const isUnderLabels = phase !== 'chosen' && tip.y / distance > 0.75
    const from = (CENTER_SIZE / 2 + 6) * size.scale + (isUnderLabels ? 40 : 0)
    const to = distance - (candidate ? 30 * (phase === 'chosen' ? 1.6 : 1) * size.scale : 8)
    const hasLine = phase !== 'idle' && to > from
    line.style.display = hasLine ? '' : 'none'
    if (hasLine) {
      const [ux, uy] = [tip.x / distance, tip.y / distance]
      line.setAttribute('x1', String(ux * from))
      line.setAttribute('y1', String(uy * from))
      line.setAttribute('x2', String(ux * to))
      line.setAttribute('y2', String(uy * to))
    }
    cursor.style.display = isOpen() && pull > DEAD_ZONE * 0.5 ? '' : 'none'
    cursor.setAttribute('cx', String(at.x))
    cursor.setAttribute('cy', String(at.y))

    centerGlyph.setAttribute('transform', glyphTransform(CENTER_SIZE * size.scale))
    world.setAttribute('transform', `translate(${size.middle.x + pan.x} ${size.middle.y + pan.y})`)

    frame = isMoving ? requestAnimationFrame(draw) : 0
  }

  // — Gestures —

  const locate = (event: PointerEvent): Point => {
    const { left, top } = svg.getBoundingClientRect()
    return { x: event.clientX - left - size.middle.x, y: event.clientY - top - size.middle.y }
  }

  svg.addEventListener('pointerdown', (event) => {
    if (press || (event.pointerType === 'mouse' && event.button !== 0)) return
    const at = locate(event)
    const wasOpen = phase === 'open'
    const onCenter = Math.hypot(at.x - pan.x, at.y - pan.y) < (CENTER_SIZE / 2 + 16) * size.scale
    if (!wasOpen && !onCenter) {
      if (phase === 'chosen') {
        candidate = undefined
        setPhase('idle')
      }
      return
    }
    svg.setPointerCapture(event.pointerId)
    press = { at: event.timeStamp, x: event.clientX, y: event.clientY, moved: false, wasOpen }
    hand = at
    if (wasOpen) setPhase('held')
    else openDial('held')
  }, { signal })

  svg.addEventListener('pointermove', (event) => {
    if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > TAP_PX) press.moved = true
    if (!isOpen()) return
    hand = locate(event)
    wake()
  }, { signal })

  svg.addEventListener('pointerup', (event) => {
    if (!press) return
    const isTap = !press.moved && event.timeStamp - press.at < TAP_MS
    const { wasOpen } = press
    press = undefined
    if (phase !== 'held') return
    hand = locate(event)
    aim()
    if (isTap && !wasOpen) setPhase('open')
    else release()
  }, { signal })

  svg.addEventListener('pointercancel', () => {
    if (!press) return
    press = undefined
    candidate = undefined
    setPhase('idle')
  }, { signal })

  svg.addEventListener('keydown', (event) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    if (event.key === 'Escape' && phase !== 'idle') {
      candidate = undefined
      setPhase('idle')
    } else if (event.key === 'Enter' || event.key === ' ') {
      if (isOpen()) release()
      else {
        hand = { x: 0, y: 0 }
        openDial('open')
      }
    } else if (step) {
      if (!isOpen()) {
        hand = { x: 0, y: 0 }
        openDial('open')
      }
      const stride = (KEY_STEP * size.scale) / (1 + size.gain)
      hand = { x: hand.x + step[0] * stride, y: hand.y + step[1] * stride }
      wake()
    } else return
    event.preventDefault()
  }, { signal })

  const observer = new ResizeObserver(measure)
  observer.observe(svg)
  measure()
  setPhase('idle')

  return () => {
    lifetime.abort()
    observer.disconnect()
    cancelAnimationFrame(frame)
    world.remove()
  }
}

/** Which way a changed part leaves and arrives. */
const AWAY = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] } as const

/** CSS transform that makes a part with box `own` cover box `other`. */
function boxTransform(own: Box, other: Box) {
  const sx = (other[2] - other[0]) / (own[2] - own[0])
  const sy = (other[3] - other[1]) / (own[3] - own[1])
  return `translate(${other[0] - own[0] * sx}px, ${other[1] - own[1] * sy}px) scale(${sx}, ${sy})`
}

/** The half circle on one side, open where the halves meet. */
function arc(radius: number, { direction }: Side) {
  const axis = { right: 0, down: 90, left: 180, up: -90 }[direction]
  const at = (degrees: number) => {
    const angle = (degrees * Math.PI) / 180
    return `${Math.cos(angle) * radius} ${Math.sin(angle) * radius}`
  }
  return `M ${at(axis - 86)} A ${radius} ${radius} 0 0 1 ${at(axis + 86)}`
}
