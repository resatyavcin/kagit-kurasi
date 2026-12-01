import assert from "node:assert/strict"
import { test } from "node:test"
import { drawReducer, initialDrawState, randomPaperIndex } from "./paper-draw.ts"

const paper = (id, text = "Bir seçenek") => ({ id, text, x: 0, y: 0, angle: 0 })
function add(state, id, text = "Bir seçenek") {
  state = drawReducer(state, { type: "edit", text })
  state = drawReducer(state, { type: "fold", paper: paper(id) })
  return drawReducer(state, { type: "advance" })
}
function reveal(state, id) {
  state = drawReducer(state, { type: "draw", id })
  state = drawReducer(state, { type: "advance" })
  return drawReducer(state, { type: "advance" })
}

test("empty entries and draws from an empty pool do nothing", () => {
  const state = drawReducer(initialDrawState, { type: "edit", text: " \n " })
  assert.equal(drawReducer(state, { type: "fold", paper: paper("1") }), state)
  assert.equal(drawReducer(state, { type: "draw", id: "missing" }), state)
})

test("repeated Enter and draw actions cannot interrupt a fold or duplicate a paper", () => {
  let state = drawReducer(initialDrawState, { type: "edit", text: "  İlk\nseçenek  " })
  state = drawReducer(state, { type: "fold", paper: paper("1") })
  assert.equal(state.papers.length, 0)
  assert.equal(drawReducer(state, { type: "fold", paper: paper("2") }), state)
  assert.equal(drawReducer(state, { type: "draw", id: "1" }), state)
  assert.equal(drawReducer(state, { type: "reset" }), state)
  state = drawReducer(state, { type: "advance" })
  assert.equal(state.phase, "writing")
  assert.equal(state.draft, "")
  assert.equal(state.papers.length, 1)
  assert.equal(state.papers[0].text, "İlk\nseçenek")
  assert.equal(drawReducer(state, { type: "advance" }), state)
})

test("a winner is removed after mixing; another draw cannot replace it during animation", () => {
  let state = add(add(initialDrawState, "1"), "2")
  state = drawReducer(state, { type: "draw", id: "2" })
  assert.equal(state.papers.length, 2)
  assert.equal(drawReducer(state, { type: "draw", id: "1" }), state)
  state = drawReducer(state, { type: "advance" })
  assert.equal(state.phase, "unfolding")
  assert.deepEqual(state.papers.map((entry) => entry.id), ["1"])
  state = drawReducer(state, { type: "advance" })
  assert.equal(state.phase, "result")
  assert.equal(state.active.id, "2")
  state = reveal(state, "1")
  assert.equal(state.active.id, "1")
  assert.equal(state.papers.length, 0)
  assert.equal(drawReducer(state, { type: "draw", id: "1" }), state)
})

test("returning a winner restores it exactly once and keeps an unfinished draft", () => {
  let state = add(initialDrawState, "1")
  state = drawReducer(state, { type: "edit", text: "Bitmemiş taslak" })
  state = reveal(state, "1")
  state = drawReducer(state, { type: "continue", returnPaper: true })
  assert.equal(state.papers.length, 1)
  assert.equal(state.draft, "Bitmemiş taslak")
  assert.equal(state.phase, "writing")
  assert.equal(drawReducer(state, { type: "continue", returnPaper: true }), state)
})

test("continuing without the winner and resetting clear the expected state", () => {
  let state = reveal(add(initialDrawState, "1"), "1")
  state = drawReducer(state, { type: "continue", returnPaper: false })
  assert.equal(state.active, null)
  assert.equal(state.papers.length, 0)
  state = add(state, "2")
  assert.deepEqual(drawReducer(state, { type: "reset" }), initialDrawState)
})

test("equal texts are separate papers and only the chosen identity is removed", () => {
  const state = reveal(add(add(initialDrawState, "1"), "2"), "1")
  assert.equal(state.papers.length, 1)
  assert.equal(state.papers[0].id, "2")
})

test("random selection rejects the biased tail and accepts the next sample", (context) => {
  const samples = [0xffffffff, 4]
  const entropy = context.mock.method(crypto, "getRandomValues", (array) => {
    array[0] = samples.shift()
    return array
  })
  assert.equal(randomPaperIndex(3), 1)
  assert.equal(entropy.mock.callCount(), 2)
})

test("random selection handles a single paper and rejects invalid counts", () => {
  assert.equal(randomPaperIndex(1), 0)
  for (const length of [0, -1, 1.5, NaN, Infinity]) {
    assert.throws(() => randomPaperIndex(length), RangeError)
  }
})
