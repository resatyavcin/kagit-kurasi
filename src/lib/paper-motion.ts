import type { Paper } from "./paper-draw"

export const MOTION = { folding: 2300, shuffling: 2600, unfolding: 1500 } as const
export const FOLDED_SIZE = 56
export type Placement = Pick<Paper, "id" | "x" | "y" | "angle">
export type ShufflePath = { stops: Placement[]; end: Placement; layer: number }
export type ShufflePlan = Record<string, ShufflePath>
export type Flight = { x: number; y: number; scale: number; angle: number }

const clamp = (value: number) => Math.max(0, Math.min(1, value))
const ease = (value: number) => (1 - Math.cos(Math.PI * clamp(value))) / 2
const interval = (time: number, start: number, end: number) => ease((time - start) / (end - start))

export function foldPose(progress: number, opening = false) {
  const first = opening ? 1 - interval(progress, .62, .97) : interval(progress, .03, .36)
  const second = opening ? 1 - interval(progress, .32, .62) : interval(progress, .39, .72)
  // A flap's projected width changes only until it passes 90 degrees.
  // Compensating for that projection keeps the visible silhouette centered.
  const center = (fold: number) => -25 * (1 - Math.max(0, Math.cos(fold * Math.PI)))
  return {
    first: first * 180,
    second: second * 180,
    x: center(first),
    y: center(second),
    firstShade: Math.sin(first * Math.PI) * .24,
    secondShade: Math.sin(second * Math.PI) * .24,
    travel: opening ? 1 - interval(progress, 0, .3) : interval(progress, .77, 1),
  }
}

export function shufflePapers(papers: Paper[], random = Math.random): ShufflePlan {
  const slots = papers.map(({ id, x, y, angle }) => ({ id, x, y, angle }))
  for (let index = slots.length - 1; index > 0; index--) {
    const swap = Math.floor(random() * (index + 1))
    ;[slots[index], slots[swap]] = [slots[swap], slots[index]]
  }
  return Object.fromEntries(papers.map((paper, index) => {
    const direction = index % 2 ? 1 : -1
    const startAngle = random() * Math.PI * 2
    const end = {
      id: paper.id,
      x: Math.max(-100, Math.min(100, slots[index].x + (random() - .5) * 22)),
      y: Math.max(-28, Math.min(28, slots[index].y + (random() - .5) * 18)),
      angle: random() * 100 - 50,
    }
    const stops = Array.from({ length: 4 }, (_, step) => {
      const angle = startAngle + direction * (step + 1) * Math.PI * .85
      return {
        id: paper.id,
        x: Math.cos(angle) * (70 + random() * 48),
        y: Math.sin(angle) * (24 + random() * 17),
        angle: paper.angle + direction * (step + 1) * (75 + random() * 35),
      }
    })
    // Settle at the nearest equivalent angle instead of unwinding full turns.
    end.angle += 360 * Math.round((stops[stops.length - 1].angle - end.angle) / 360)
    return [paper.id, { stops, end, layer: index % 7 + 1 }]
  }))
}
