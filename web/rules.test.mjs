// Copyright 2026 TM-59
// node --test web/rules.test.mjs : the browser rules agree with the Python domain (web/vectors.json).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { createGame, powered, STARTER, solution, turnedPorts } from './rules.mjs'

const vectors = JSON.parse(readFileSync(new URL('./vectors.json', import.meta.url), 'utf8'))
const wires = STARTER.tiles.map((t, i) => (t.role === 'wire' ? i : -1)).filter((i) => i >= 0)
const sortPorts = (p) => [...p].sort().join('')

test('the starter board is the one the Python domain describes', () => {
  assert.equal(vectors.board.rows, STARTER.rows)
  assert.equal(vectors.board.cols, STARTER.cols)
  assert.equal(vectors.board.budget, STARTER.budget)
  assert.deepEqual(
    vectors.board.tiles,
    STARTER.tiles.map((t) => ({ col: t.col, ports: sortPorts(t.ports), role: t.role, row: t.row })),
  )
})

test('powered cells agree with the Python domain for all 4096 wire orientations', () => {
  assert.equal(vectors.powered.length, 4 ** wires.length)
  vectors.powered.forEach((mask, code) => {
    const turns = STARTER.tiles.map(() => 0)
    wires.forEach((w, j) => {
      turns[w] = Math.floor(code / 4 ** (wires.length - 1 - j)) % 4
    })
    const lit = powered(STARTER, turns)
    const got = [...lit].reduce((m, k) => {
      const [r, c] = k.split(',').map(Number)
      return m | (1 << (r * STARTER.cols + c))
    }, 0)
    assert.equal(got, mask, `combination ${code}`)
  })
})

test('quarter-turns move each port clockwise', () => {
  assert.deepEqual(turnedPorts('ne', 1), ['e', 's'])
  assert.deepEqual(turnedPorts('n', 4 % 4), ['n'])
})

test('the fewest rotations is four, and playing them solves the board', () => {
  const game = createGame()
  const moves = solution(STARTER, game.turns())
  assert.equal(moves.length, 4)
  for (const [n, index] of moves.entries()) assert.equal(game.rotate(index), n === 3 ? 'solved' : 'active')
  assert.throws(() => game.rotate(moves[0]), /board is solved/)
})

test('fixed tiles and missing cells are refused; six wrong moves exhaust the board', () => {
  const game = createGame()
  assert.throws(() => game.rotate(0), /fixed/)
  assert.throws(() => game.rotate(99), /no tile/)
  assert.equal(game.movesLeft(), 6)
  // the decoy at the bottom right (index 8) never lights a lamp
  for (let i = 1; i < 6; i++) assert.equal(game.rotate(8), 'active')
  assert.equal(game.rotate(8), 'exhausted')
  assert.throws(() => game.rotate(1), /board is exhausted/)
})
