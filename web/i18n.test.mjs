// Copyright 2026 TM-59
// node --test web/i18n.test.mjs : the numbers and button names on the how-to-play page are the ones of the game.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { HELP, ICONS, WORDS } from './i18n.mjs'
import { createGame, solution, STARTER } from './rules.mjs'

const all = (lang) => JSON.stringify(HELP[lang])
const says = (what, en, ja) => {
  assert.ok(all('en').includes(en), `en: ${what}: ${en}`)
  assert.ok(all('ja').includes(ja), `ja: ${what}: ${ja}`)
}
const at = (row, col) => STARTER.tiles.findIndex((t) => t.row === row && t.col === col)

test('both languages have the same words and the same rows, and one picture per step', () => {
  assert.deepEqual(Object.keys(WORDS.ja), Object.keys(WORDS.en))
  for (const id of Object.keys(HELP.en)) assert.equal(HELP.ja[id].length, HELP.en[id].length, id)
  assert.equal(ICONS.length, HELP.en.loop.length)
  assert.doesNotMatch(all('en'), /[぀-ヿ一-鿿]/)
})

test('moves, lamps and the place of the source', () => {
  says('moves', `You have ${STARTER.budget} moves`, `使えるのは ${STARTER.budget} 手`)
  says('restart', `all ${STARTER.budget} moves`, `また ${STARTER.budget} 手使える`)
  assert.equal(STARTER.tiles.filter((t) => t.role === 'lamp').length, 2)
  assert.equal(STARTER.tiles[at(0, 0)].role, 'source')
})

test('the first steps go as the page says', () => {
  const game = createGame()
  game.rotate(at(0, 1))
  assert.ok(game.powered().has('0,1'))
  game.rotate(at(0, 2))
  assert.ok(!game.powered().has('1,2'))
  game.rotate(at(0, 2))
  assert.ok(game.powered().has('1,2'))
  assert.equal(STARTER.tiles[at(1, 2)].role, 'lamp')
  assert.equal(game.state(), 'active')
  says('left', `With the ${game.movesLeft()} moves left`, `残りの ${game.movesLeft()} 手`)
  assert.ok(solution(STARTER, game.turns()).length <= game.movesLeft())
})

test('one quarter back costs three moves, and some wires can stay untouched', () => {
  const game = createGame()
  game.rotate(at(0, 1))
  const once = [...game.powered()].sort()
  for (let i = 0; i < 3; i++) game.rotate(at(0, 1))
  assert.deepEqual(game.turns(), STARTER.tiles.map(() => 0))
  assert.notDeepEqual([...game.powered()].sort(), once)
  assert.equal(STARTER.budget - game.movesLeft(), 1 + 3)
  assert.ok(new Set(solution(STARTER, STARTER.tiles.map(() => 0))).size < STARTER.tiles.filter((t) => t.role === 'wire').length)
})

test('the buttons have the names on the screen', () => {
  says('restart', `\\"${WORDS.en.again}\\"`, `「${WORDS.ja.again}」`)
  says('language', `\\"${WORDS.en.help}\\"`, `「${WORDS.ja.other}」`)
})
