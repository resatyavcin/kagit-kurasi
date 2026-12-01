import assert from "node:assert/strict"
import { test } from "node:test"
import { foldPose, shufflePapers } from "./paper-motion.ts"
import { drawReducer, initialDrawState } from "./paper-draw.ts"

const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} differs from ${expected}`)

test("both folds keep the projected paper centered throughout closing and opening", () => {
  for (const opening of [false, true]) {
    for (let frame = 0; frame <= 240; frame++) {
      const pose = foldPose(frame / 240, opening)
      for (const [angle, shift] of [[pose.first, pose.x], [pose.second, pose.y]]) {
        const nearEdge = 50 - 50 * Math.max(0, Math.cos(angle * Math.PI / 180))
        close((nearEdge + 100) / 2 + shift, 50)
      }
    }
  }
})

test("a completed square sheet is a centered square quarter with two inward folds", () => {
  const folded = foldPose(1)
  assert.equal(folded.first, 180)
  assert.equal(folded.second, 180)
  assert.equal(folded.x, -25)
  assert.equal(folded.y, -25)
  assert.equal(folded.travel, 1)
  const open = foldPose(1, true)
  close(open.first, 0)
  close(open.second, 0)
  close(open.x, 0)
  close(open.y, 0)
  close(open.travel, 0)
})

test("paper only leaves after both folds close, and arrives before either unfolds", () => {
  for (let frame = 0; frame <= 200; frame++) {
    const closing = foldPose(frame / 200)
    if (closing.travel > 0) {
      close(closing.first, 180)
      close(closing.second, 180)
    }
    const opening = foldPose(frame / 200, true)
    if (opening.second < 180) close(opening.travel, 0)
  }
})

test("mixing creates bounded crossing paths and new positions without changing identities", () => {
  const papers = Array.from({ length: 20 }, (_, index) => ({ id: String(index), text: "Gizli", x: index * 10 - 95, y: index % 4 * 10 - 15, angle: 0 }))
  const copy = structuredClone(papers)
  let seed = 23
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const plan = shufflePapers(papers, random)
  assert.deepEqual(papers, copy)
  assert.deepEqual(Object.keys(plan).sort(), papers.map((paper) => paper.id).sort())
  for (const paper of papers) {
    const { stops, end } = plan[paper.id]
    assert.equal(stops.length, 4)
    assert.equal(end.id, paper.id)
    assert.ok(Math.abs(end.x) <= 100 && Math.abs(end.y) <= 28)
    for (const stop of stops) assert.ok(Math.abs(stop.x) <= 118 && Math.abs(stop.y) <= 41)
    assert.ok(stops.some((stop, index) => index > 0 && stop.x * stops[index - 1].x < 0))
    assert.notDeepEqual(end, { id: paper.id, x: paper.x, y: paper.y, angle: paper.angle })
    assert.equal("text" in end, false)
  }
})

test("the winner and remaining papers retain their final shuffled positions", () => {
  const papers = [
    { id: "a", text: "A", x: 0, y: 0, angle: 0 },
    { id: "b", text: "B", x: 10, y: 0, angle: 0 },
  ]
  let state = drawReducer({ ...initialDrawState, papers }, { type: "draw", id: "a" })
  state = drawReducer(state, { type: "advance", placements: [
    { id: "a", x: 80, y: 10, angle: 45 },
    { id: "b", x: -80, y: -10, angle: -45 },
  ] })
  assert.equal(state.active.x, 80)
  assert.equal(state.active.text, "A")
  assert.equal(state.papers[0].x, -80)
  state = drawReducer(state, { type: "advance" })
  state = drawReducer(state, { type: "continue", returnPaper: true })
  assert.equal(state.papers.find((paper) => paper.id === "a").x, 80)
})
