// Copyright 2026 TM-59
// node --test web/records.test.mjs : verifies records catalog, percentage rules, non-leakage, reachability, and storage.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RECORDS_TEXT } from './i18n.mjs'
import {
  ALL_IDS,
  buildRecordsView,
  buttonLabel,
  emptyRecords,
  encodeRecords,
  observeMove,
  parseRecords,
  percentOf,
  unlockId,
} from './records.mjs'
import { createGame, solution, STARTER } from './rules.mjs'

test('catalog IDs are unique and every item has EN and JA text', () => {
  assert.equal(new Set(ALL_IDS).size, ALL_IDS.length)
  assert.equal(ALL_IDS.length, 9)
  for (const lang of ['en', 'ja']) {
    for (const id of ALL_IDS) {
      const item = RECORDS_TEXT[lang].items[id]
      assert.ok(item && item.name && item.desc && item.hint, `${lang}: ${id}`)
    }
  }
})

test('percent is 0% fresh, at most 99% with one left, and 100% when complete', () => {
  const rec = emptyRecords()
  assert.equal(percentOf(rec), 0)
  assert.equal(buttonLabel(rec, 'en'), 'Records 0%')
  assert.equal(buttonLabel(rec, 'ja'), `${RECORDS_TEXT.ja.title} 0%`)
  for (const id of ALL_IDS.slice(0, -1)) unlockId(rec, id)
  assert.ok(percentOf(rec) > 0 && percentOf(rec) <= 99)
  unlockId(rec, ALL_IDS[ALL_IDS.length - 1])
  assert.equal(percentOf(rec), 100)
})

test('locked view never leaks real titles or descriptions in EN or JA', () => {
  const rec = emptyRecords()
  for (const lang of ['en', 'ja']) {
    const view = buildRecordsView(rec, lang)
    assert.equal(view.pct, 0)
    const serialized = JSON.stringify(view)
    for (const id of ALL_IDS) {
      const { name, desc } = RECORDS_TEXT[lang].items[id]
      assert.ok(!serialized.includes(name), `${lang}: leaked name for ${id}: ${name}`)
      assert.ok(!serialized.includes(desc), `${lang}: leaked desc for ${id}: ${desc}`)
    }
  }
})

test('real games can reach 100% of the records catalog', () => {
  const rec = emptyRecords()
  const opt = solution(STARTER, STARTER.tiles.map(() => 0))

  // Solve 1: optimal 4 moves (lamp.east, lamp.south, lamp.both, move.optimal, move.sparse)
  const g1 = createGame(STARTER)
  for (const idx of opt) {
    g1.rotate(idx)
    observeMove(rec, g1)
  }

  // Solve 2: 6 moves (clutch) + wide grid (touch tile 7 twice then solve, lighting 7+ tiles)
  const g2 = createGame(STARTER)
  for (const idx of [8, 8, ...opt]) {
    g2.rotate(idx)
    observeMove(rec, g2)
  }

  // Solve 3: power >= 7 tiles (rotate 1, 2, 2, 7, 4 -> check lit count, or find 6-move route lighting >= 7)
  const g3 = createGame(STARTER)
  for (const idx of [3, 3, ...opt]) {
    g3.rotate(idx)
    observeMove(rec, g3)
  }

  // Attempt 4: exhaust moves
  const g4 = createGame(STARTER)
  for (let k = 0; k < STARTER.budget; k += 1) {
    g4.rotate(8)
    observeMove(rec, g4)
  }

  assert.equal(percentOf(rec), 100, `missing: ${ALL_IDS.filter((id) => !rec.unlocked.includes(id))}`)
})

test('unknown IDs are preserved and malformed JSON is handled safely', () => {
  const rec = parseRecords('{"v":1,"unlocked":["future.wire"],"seen":[],"solves":2}')
  assert.equal(percentOf(rec), 0)
  unlockId(rec, 'lamp.both')
  const round = parseRecords(encodeRecords(rec))
  assert.ok(round.unlocked.includes('future.wire'))
  assert.ok(round.unlocked.includes('lamp.both'))
  assert.equal(round.solves, 2)

  const broken = parseRecords('{bad json')
  assert.equal(percentOf(broken), 0)
})
