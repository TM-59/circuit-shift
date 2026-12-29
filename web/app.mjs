// Copyright 2026 TM-59
// The screen of the static browser version: tap (or press Enter on) a wire to turn it.
import { HELP, ICONS, WORDS } from './i18n.mjs'
import {
  buttonLabel,
  hasNew,
  loadStoredRecords,
  mountRecords,
  observeMove,
  percentOf,
  saveStoredRecords,
} from './records.mjs'
import { createGame, solution, STARTER, turnedPorts } from './rules.mjs'

const $ = (id) => document.getElementById(id)
let game = createGame(STARTER)
const records = loadStoredRecords()

// The language: the last choice, else the browser's. Storage can be blocked, then the choice lasts for this visit.
const KEY = 'circuit-shift-lang'
let lang = navigator.language.startsWith('ja') ? 'ja' : 'en'
try {
  lang = localStorage.getItem(KEY) ?? lang
} catch {
  // Blocked storage: keep the browser's language
}
if (!(lang in WORDS)) lang = 'en'
const setLang = (code) => {
  lang = code
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // Blocked storage: the choice still holds until the page closes
  }
  render()
}
$('lang').addEventListener('click', () => setLang(lang === 'ja' ? 'en' : 'ja'))

$('board').style.gridTemplateColumns = `repeat(${STARTER.cols}, 1fr)`
const buttons = STARTER.tiles.map((t, i) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.className = `tile ${t.role}${t.role === 'wire' ? '' : ' fixed'}`
  b.style.gridRow = String(t.row + 1)
  b.style.gridColumn = String(t.col + 1)
  b.dataset.index = String(i)
  b.addEventListener('click', () => {
    if (t.role !== 'wire' || game.state() !== 'active') return
    game.rotate(i)
    if (observeMove(records, game)) saveStoredRecords(records)
    render()
  })
  $('board').append(b)
  return b
})
$('again').addEventListener('click', () => {
  game = createGame(STARTER)
  render()
})

function render() {
  const w = WORDS[lang]
  document.documentElement.lang = lang
  document.documentElement.dataset.recordsPct = String(percentOf(records))
  $('records').textContent = buttonLabel(records, lang)
  $('records').classList.toggle('has-new', hasNew(records))
  $('lang').textContent = w.other
  for (const id of ['help', 'lead', 'again']) $(id).textContent = w[id]
  const state = game.state()
  const lit = game.powered()
  const turns = game.turns()
  STARTER.tiles.forEach((t, i) => {
    const b = buttons[i]
    const ports = turnedPorts(t.ports, turns[i])
    const on = lit.has(`${t.row},${t.col}`)
    b.classList.toggle('lit', on)
    b.innerHTML = `${ports.map((p) => `<span class="arm ${p}"></span>`).join('')}<span class="hub"></span>`
    b.setAttribute('aria-label', w.tile(t.role, t.row + 1, t.col + 1, ports, on))
    b.disabled = t.role !== 'wire' || state !== 'active'
  })
  $('status').className = state
  $('status').textContent = state === 'active' ? w.left(game.movesLeft()) : w[state]
}

const recordsModal = mountRecords({
  getRecords: () => records,
  getLang: () => lang,
  onViewed: () => {
    saveStoredRecords(records)
    render()
  },
})
$('records').addEventListener('click', () => recordsModal.open())

// The how-to-play page (help.js, a shared file copied unchanged). Nothing moves by itself in this game, so
// there is no clock to stop: help.js keeps the keys away from the page while it is open.
const help = window.TmHelp.mount({
  text: HELP,
  icons: ICONS,
  lang: () => lang,
  setLang,
  button: () => $('help'),
  pause: () => {},
  place: () => game.turns(),
  clock: () => STARTER.budget - game.movesLeft(),
  play: () => {},
})
$('help').addEventListener('click', help.open)

// Hook for the automated touch check (a headless browser taps the screen): the first goal is a
// solved board; hint() is the centre of the next tile to turn on a shortest route (CSS px).
const centre = (el) => {
  const r = el.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
}
window.__tmGate = {
  goal: () => game.state() === 'solved',
  hint: () => {
    if (game.state() !== 'active') return centre($('again'))
    const next = solution(STARTER, game.turns())
    return next && next.length <= game.movesLeft() ? centre(buttons[next[0]]) : centre($('again'))
  },
}
render()
