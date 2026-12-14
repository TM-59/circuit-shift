// Copyright 2026 TM-59
// The screen of the static browser version: tap (or press Enter on) a wire to turn it.
import { createGame, solution, STARTER, turnedPorts } from './rules.mjs'

const $ = (id) => document.getElementById(id)
const NAMES = { n: 'north', e: 'east', s: 'south', w: 'west' }
let game = createGame(STARTER)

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
  const state = game.state()
  const lit = game.powered()
  const turns = game.turns()
  STARTER.tiles.forEach((t, i) => {
    const b = buttons[i]
    const ports = turnedPorts(t.ports, turns[i])
    const on = lit.has(`${t.row},${t.col}`)
    b.classList.toggle('lit', on)
    b.innerHTML = `${ports.map((p) => `<span class="arm ${p}"></span>`).join('')}<span class="hub"></span>`
    b.setAttribute(
      'aria-label',
      `${t.role} at row ${t.row + 1} column ${t.col + 1}, open ${ports.map((p) => NAMES[p]).join(' and ')}, ${on ? 'powered' : 'not powered'}`,
    )
    b.disabled = t.role !== 'wire' || state !== 'active'
  })
  const left = game.movesLeft()
  $('status').className = state
  $('status').textContent =
    state === 'solved'
      ? 'Every lamp is lit!'
      : state === 'exhausted'
        ? 'Out of moves. Restart and try another route.'
        : `${left} ${left === 1 ? 'move' : 'moves'} left`
}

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
