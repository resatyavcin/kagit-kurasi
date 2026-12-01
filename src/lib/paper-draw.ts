export type Paper = { id: string; text: string; x: number; y: number; angle: number }
export type DrawPhase = "writing" | "folding" | "shuffling" | "unfolding" | "result"
type DrawState = { papers: Paper[]; draft: string; phase: DrawPhase; active: Paper | null }
type DrawAction =
  | { type: "edit"; text: string }
  | { type: "fold"; paper: Paper }
  | { type: "draw"; id: string }
  | { type: "advance"; placements?: Pick<Paper, "id" | "x" | "y" | "angle">[] }
  | { type: "continue"; returnPaper: boolean }
  | { type: "reset" }

export const initialDrawState: DrawState = { papers: [], draft: "", phase: "writing", active: null }

export function drawReducer(state: DrawState, action: DrawAction): DrawState {
  switch (action.type) {
    case "edit":
      return state.phase === "writing" ? { ...state, draft: action.text } : state
    case "fold":
      if (state.phase !== "writing" || !state.draft.trim()) return state
      return { ...state, phase: "folding", active: { ...action.paper, text: state.draft.trim() } }
    case "draw": {
      if (state.phase !== "writing" && state.phase !== "result") return state
      const active = state.papers.find((paper) => paper.id === action.id)
      return active ? { ...state, phase: "shuffling", active } : state
    }
    case "advance":
      if (!state.active) return state
      if (state.phase === "folding") {
        return { ...state, papers: [...state.papers, state.active], draft: "", active: null, phase: "writing" }
      }
      if (state.phase === "shuffling") {
        const placements = new Map(action.placements?.map((placement) => [placement.id, placement]))
        const place = (paper: Paper) => ({ ...paper, ...placements.get(paper.id) })
        return {
          ...state,
          papers: state.papers.filter((paper) => paper.id !== state.active?.id).map(place),
          active: place(state.active),
          phase: "unfolding",
        }
      }
      return state.phase === "unfolding" ? { ...state, phase: "result" } : state
    case "continue":
      if (state.phase !== "result" || !state.active) return state
      return { ...state, papers: action.returnPaper ? [...state.papers, state.active] : state.papers, active: null, phase: "writing" }
    case "reset":
      return state.phase === "writing" || state.phase === "result" ? initialDrawState : state
  }
}

export function randomPaperIndex(length: number) {
  if (!Number.isSafeInteger(length) || length < 1 || length > 0x100000000) {
    throw new RangeError("A positive paper count is required.")
  }
  const values = new Uint32Array(1)
  // Discard the incomplete interval so every paper has exactly the same chance.
  const limit = Math.floor(0x100000000 / length) * length
  do { crypto.getRandomValues(values) } while (values[0] >= limit)
  return values[0] % length
}
