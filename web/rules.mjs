// Copyright 2026 TM-59
// The rules of src/circuit_shift/domain/model.py, for the static browser version (no server).
// web/rules.test.mjs checks powered() against web/vectors.json, which the Python domain writes
// (scripts/web_vectors.py) and tests/test_web_vectors.py keeps in step.
export const PORTS = ['n', 'e', 's', 'w'] // clockwise; a quarter-turn moves each port one step on
const STEP = { n: [-1, 0], e: [0, 1], s: [1, 0], w: [0, -1] }
const OPPOSITE = { n: 's', e: 'w', s: 'n', w: 'e' }

/** The first fixed board of the Python domain (starter_board): 3 x 3, one source, two lamps, six moves. */
export const STARTER = {
  rows: 3,
  cols: 3,
  budget: 6,
  tiles: [
    { row: 0, col: 0, ports: 'e', role: 'source' },
    { row: 0, col: 1, ports: 'ens', role: 'wire' },
    { row: 0, col: 2, ports: 'en', role: 'wire' },
    { row: 1, col: 0, ports: 'ns', role: 'wire' },
    { row: 1, col: 1, ports: 'ew', role: 'wire' },
    { row: 1, col: 2, ports: 'n', role: 'lamp' },
    { row: 2, col: 0, ports: 'e', role: 'lamp' },
    { row: 2, col: 1, ports: 'nw', role: 'wire' },
    { row: 2, col: 2, ports: 'en', role: 'wire' },
  ],
}

/** The ports of a tile after `turns` clockwise quarter-turns. */
export function turnedPorts(ports, turns) {
  return [...ports].map((p) => PORTS[(PORTS.indexOf(p) + turns) % 4])
}

const key = (row, col) => `${row},${col}`

/** Cells reached from the source through reciprocal ports (borders never wrap). */
export function powered(board, turns) {
  const at = new Map(board.tiles.map((t, i) => [key(t.row, t.col), { ...t, i }]))
  const ports = (t) => turnedPorts(t.ports, turns[t.i] || 0)
  const source = board.tiles.findIndex((t) => t.role === 'source')
  const seen = new Set([key(board.tiles[source].row, board.tiles[source].col)])
  // breadth-first from the source
  const queue = [{ ...board.tiles[source], i: source }]
  while (queue.length) {
    const cell = queue.pop()
    for (const p of ports(cell)) {
      const [dr, dc] = STEP[p]
      const other = at.get(key(cell.row + dr, cell.col + dc))
      const k = other && key(other.row, other.col)
      if (!other || seen.has(k) || !ports(other).includes(OPPOSITE[p])) continue
      seen.add(k)
      queue.push(other)
    }
  }
  return seen
}

/** A board in play: wire orientations, moves used and the derived state. */
export function createGame(board = STARTER) {
  const turns = board.tiles.map(() => 0)
  let moves = 0
  const lamps = board.tiles.filter((t) => t.role === 'lamp').map((t) => key(t.row, t.col))
  const state = () => {
    const lit = powered(board, turns)
    if (lamps.every((k) => lit.has(k))) return 'solved' // solving on the last move wins
    if (moves >= board.budget) return 'exhausted'
    return 'active'
  }
  return {
    board,
    state,
    turns: () => [...turns],
    movesLeft: () => board.budget - moves,
    powered: () => powered(board, turns),
    rotate(index) {
      if (state() !== 'active') throw new Error(`the board is ${state()}`)
      const t = board.tiles[index]
      if (!t) throw new Error('there is no tile at that cell')
      if (t.role !== 'wire') throw new Error('source and lamp tiles are fixed')
      turns[index] = (turns[index] + 1) % 4
      moves++
      return state()
    },
  }
}

/** The fewest rotations (tile indexes) that solve the board from `turns`, by trying every combination. */
export function solution(board, turns) {
  const wires = board.tiles.map((t, i) => (t.role === 'wire' ? i : -1)).filter((i) => i >= 0)
  const lamps = board.tiles.filter((t) => t.role === 'lamp').map((t) => key(t.row, t.col))
  let best = null
  for (let code = 0; code < 4 ** wires.length; code++) {
    const extra = wires.map((_, j) => Math.floor(code / 4 ** (wires.length - 1 - j)) % 4)
    const cost = extra.reduce((a, b) => a + b, 0)
    if (best && cost >= best.length) continue
    const trial = [...turns]
    wires.forEach((w, j) => {
      trial[w] = (trial[w] + extra[j]) % 4
    })
    const lit = powered(board, trial)
    if (lamps.every((k) => lit.has(k))) best = wires.flatMap((w, j) => Array(extra[j]).fill(w))
  }
  return best
}
