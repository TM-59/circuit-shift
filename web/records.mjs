// Copyright 2026 TM-59
// Records catalog, independent storage, and DOM overlay for the static browser version.
// Locked entries expose only "???" and a hint; real titles and descriptions are never placed in locked view models.
import { RECORDS_TEXT, WORDS } from './i18n.mjs'

export const RECORDS_KEY = 'circuit-shift.collection.v1'
export const RECORDS_VERSION = 1

export const SHELVES = [
  { id: 'lamps', items: ['lamp.east', 'lamp.south', 'lamp.both'] },
  { id: 'moves', items: ['move.optimal', 'move.clutch', 'move.sparse'] },
  { id: 'mastery', items: ['feat.wide_grid', 'feat.short_out', 'feat.three_solves'] },
]

export const ALL_IDS = SHELVES.flatMap((s) => s.items)

export function calcPercent(got, total) {
  if (total <= 0 || got <= 0) return 0
  if (got >= total) return 100
  return Math.min(99, Math.floor((got * 100) / total))
}

export function emptyRecords() {
  return { v: RECORDS_VERSION, unlocked: [], seen: [], solves: 0 }
}

export function parseRecords(raw) {
  if (typeof raw !== 'string' || !raw) return emptyRecords()
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return emptyRecords()
    const clean = (arr) => {
      if (!Array.isArray(arr)) return []
      const out = []
      for (const x of arr) {
        if (typeof x === 'string' && x && !out.includes(x)) out.push(x)
      }
      return out
    }
    const solves = Number.isInteger(parsed.solves) && parsed.solves >= 0 ? parsed.solves : 0
    return { v: RECORDS_VERSION, unlocked: clean(parsed.unlocked), seen: clean(parsed.seen), solves }
  } catch {
    return emptyRecords()
  }
}

export function encodeRecords(rec) {
  return JSON.stringify({ v: RECORDS_VERSION, unlocked: rec.unlocked, seen: rec.seen, solves: rec.solves })
}

export function unlockId(rec, id) {
  if (!id || rec.unlocked.includes(id)) return false
  rec.unlocked.push(id)
  return true
}

export function countsOf(rec) {
  let got = 0
  for (const id of ALL_IDS) {
    if (rec.unlocked.includes(id)) got += 1
  }
  return { got, total: ALL_IDS.length }
}

export function percentOf(rec) {
  const { got, total } = countsOf(rec)
  return calcPercent(got, total)
}

export function hasNew(rec) {
  return ALL_IDS.some((id) => rec.unlocked.includes(id) && !rec.seen.includes(id))
}

export function markViewed(rec) {
  let changed = false
  for (const id of rec.unlocked) {
    if (!rec.seen.includes(id)) {
      rec.seen.push(id)
      changed = true
    }
  }
  return changed
}

/** Observes the board after a rotation. */
export function observeMove(rec, game) {
  if (!game) return false
  let changed = false
  const lit = game.powered()
  const state = game.state()
  if (lit.has('1,2')) changed = unlockId(rec, 'lamp.east') || changed
  if (lit.has('2,0')) changed = unlockId(rec, 'lamp.south') || changed
  if (lit.size >= 7) changed = unlockId(rec, 'feat.wide_grid') || changed
  if (state === 'exhausted') changed = unlockId(rec, 'feat.short_out') || changed

  if (state === 'solved') {
    rec.solves += 1
    changed = true
    unlockId(rec, 'lamp.both')
    if (game.movesLeft() >= 2) unlockId(rec, 'move.optimal')
    if (game.movesLeft() === 0) unlockId(rec, 'move.clutch')
    const turns = game.turns()
    const untouchedWires = game.board.tiles.filter((t, i) => t.role === 'wire' && turns[i] === 0).length
    if (untouchedWires >= 2) unlockId(rec, 'move.sparse')
    if (rec.solves >= 3) unlockId(rec, 'feat.three_solves')
  }
  return changed
}

export function buttonLabel(rec, lang) {
  const w = WORDS[lang] ?? WORDS.en
  return `${w.records} ${percentOf(rec)}%`
}

/** Builds a redacted view model for the overlay. Locked entries never include real names or descriptions. */
export function buildRecordsView(rec, lang) {
  const code = lang in RECORDS_TEXT ? lang : 'en'
  const text = RECORDS_TEXT[code]
  const { got, total } = countsOf(rec)
  const pct = calcPercent(got, total)
  const shelves = SHELVES.map((sh) => {
    let shGot = 0
    const items = sh.items.map((id) => {
      const unlocked = rec.unlocked.includes(id)
      const isNew = unlocked && !rec.seen.includes(id)
      const meta = text.items[id]
      if (unlocked) {
        shGot += 1
        return {
          id,
          shelf: sh.id,
          unlocked: true,
          isNew,
          title: meta.name,
          text: meta.desc,
          aria: `${meta.name}: ${meta.desc}`,
        }
      }
      return {
        id,
        shelf: sh.id,
        unlocked: false,
        isNew: false,
        title: '???',
        text: meta.hint,
        aria: text.lockedAria(meta.hint),
      }
    })
    return {
      id: sh.id,
      title: text.shelves[sh.id],
      got: shGot,
      total: sh.items.length,
      pct: calcPercent(shGot, sh.items.length),
      items,
    }
  })
  return {
    lang: code,
    title: text.title,
    close: text.close,
    newLabel: text.newLabel,
    got,
    total,
    pct,
    shelves,
  }
}

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function iconSvg(shelf, unlocked) {
  const fg = unlocked ? '#eef2f7' : '#0f1419'
  const acc = unlocked ? '#f5c542' : '#0f1419'
  const ok = unlocked ? '#5cc98a' : '#0f1419'
  let body = ''
  if (shelf === 'lamps') {
    body =
      `<circle cx="20" cy="18" r="8" fill="${acc}" stroke="${fg}" stroke-width="2"/>` +
      `<rect x="16" y="27" width="8" height="4" rx="1.5" fill="${fg}"/>`
  } else if (shelf === 'moves') {
    body =
      `<path d="M10 20h20M20 10v20" stroke="${acc}" stroke-width="3" stroke-linecap="round"/>` +
      `<rect x="15" y="15" width="10" height="10" rx="2" fill="${ok}"/>`
  } else {
    body =
      `<rect x="9" y="9" width="9" height="9" rx="2" fill="${acc}"/>` +
      `<rect x="22" y="9" width="9" height="9" rx="2" fill="${ok}"/>` +
      `<rect x="9" y="22" width="9" height="9" rx="2" fill="${fg}"/>` +
      `<rect x="22" y="22" width="9" height="9" rx="2" fill="${acc}"/>`
  }
  const lock = unlocked
    ? ''
    : '<rect x="26" y="25" width="10" height="9" rx="2" fill="#0f1419" stroke="#dce4f4" stroke-width="1.5"/>' +
      '<path d="M28.5 25v-2.5a2.5 2.5 0 0 1 5 0V25" fill="none" stroke="#dce4f4" stroke-width="1.5"/>'
  return `<svg class="csrec-svg" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">${body}${lock}</svg>`
}

export function loadStoredRecords() {
  try {
    return parseRecords(localStorage.getItem(RECORDS_KEY))
  } catch {
    return emptyRecords()
  }
}

export function saveStoredRecords(rec) {
  try {
    localStorage.setItem(RECORDS_KEY, encodeRecords(rec))
  } catch {
    // Storage may be unavailable; keep playing.
  }
}

/** Mounts the modal overlay and returns open / close / isOpen controls. */
export function mountRecords({ getRecords, getLang, onViewed }) {
  let overlay = null
  let openFlag = false

  function ensureOverlay() {
    if (overlay) return overlay
    const st = document.createElement('style')
    st.id = 'csrec-style'
    st.textContent =
      '#cs-records{position:fixed;inset:0;z-index:9000;background:rgba(15,20,25,.97);color:#eef2f7;overflow:auto;' +
      'font:16px/1.5 system-ui,-apple-system,sans-serif;padding:16px;box-sizing:border-box;touch-action:pan-y}' +
      '#cs-records[hidden]{display:none}' +
      '.csrec-inner{max-width:860px;margin:0 auto;padding-bottom:28px}' +
      '.csrec-bar{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}' +
      '.csrec-h{margin:0;font-size:22px;color:#f5c542}' +
      '.csrec-close{font:inherit;font-size:16px;font-weight:700;min-height:48px;min-width:96px;padding:8px 18px;' +
      'border-radius:10px;border:2px solid #f5c542;background:#f5c542;color:#151204;cursor:pointer}' +
      '.csrec-summary{border:1px solid #2f3a4a;border-radius:12px;padding:12px 14px;background:#18202a;margin-bottom:16px}' +
      '.csrec-summary-row{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:8px}' +
      '.csrec-pct{font-size:26px;font-weight:700;color:#f5c542}' +
      '.csrec-count{font-size:16px;color:#a9b4c4}' +
      '.csrec-meter{height:10px;border-radius:999px;background:#2a3444;overflow:hidden}' +
      '.csrec-fill{display:block;height:100%;background:#f5c542}' +
      '.csrec-shelf{margin-top:20px}' +
      '.csrec-shelf-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}' +
      '.csrec-shelf-head h3{margin:0;font-size:18px;color:#eef2f7}' +
      '.csrec-shelf-stat{font-size:15px;color:#a9b4c4}' +
      '.csrec-grid{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:10px}' +
      '.csrec-card{display:flex;align-items:flex-start;gap:12px;border:1px solid #2f3a4a;border-radius:12px;padding:12px;background:#18202a}' +
      '.csrec-card.locked{border-style:dashed;border-color:#445268;background:#131922}' +
      '.csrec-icon{flex:0 0 48px;width:48px;height:48px;border-radius:12px;display:grid;place-items:center;' +
      'background:#243040;border:1px solid #f5c542}' +
      '.csrec-icon.locked{background:#7e8a9c;border:2px solid #b6c2d4}' +
      '.csrec-svg{display:block;width:40px;height:40px}' +
      '.csrec-body{min-width:0;flex:1}' +
      '.csrec-title-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}' +
      '.csrec-title{font-size:16px;font-weight:700;color:#eef2f7}' +
      '.csrec-new{font-size:14px;font-weight:700;background:#5cc98a;color:#0f1419;border-radius:6px;padding:0 6px}' +
      '.csrec-text{margin:4px 0 0;font-size:14px;color:#c3cde0}'
    document.head.appendChild(st)

    overlay = document.createElement('div')
    overlay.id = 'cs-records'
    overlay.setAttribute('role', 'dialog')
    overlay.setAttribute('aria-modal', 'true')
    overlay.hidden = true
    overlay.addEventListener('click', (e) => {
      if (e.target && e.target.closest && e.target.closest('.csrec-close')) close()
    })
    document.body.appendChild(overlay)
    window.addEventListener('keydown', (e) => {
      if (openFlag && e.key === 'Escape') {
        e.preventDefault()
        close()
      }
    })
    return overlay
  }

  function renderView(view) {
    let html =
      `<div class="csrec-inner">` +
      `<div class="csrec-bar"><h2 class="csrec-h">${esc(view.title)}</h2>` +
      `<button type="button" class="csrec-close">${esc(view.close)}</button></div>` +
      `<div class="csrec-summary"><div class="csrec-summary-row">` +
      `<span class="csrec-pct">${view.pct}%</span>` +
      `<span class="csrec-count">${view.got} / ${view.total}</span></div>` +
      `<div class="csrec-meter" role="progressbar" aria-valuenow="${view.pct}" aria-valuemin="0" aria-valuemax="100">` +
      `<span class="csrec-fill" style="width:${view.pct}%"></span></div></div>`
    for (const sh of view.shelves) {
      html +=
        `<section class="csrec-shelf" data-shelf="${esc(sh.id)}">` +
        `<div class="csrec-shelf-head"><h3>${esc(sh.title)}</h3>` +
        `<span class="csrec-shelf-stat">${sh.got} / ${sh.total} · ${sh.pct}%</span></div>` +
        `<div class="csrec-meter" aria-hidden="true"><span class="csrec-fill" style="width:${sh.pct}%"></span></div>` +
        `<ul class="csrec-grid">`
      for (const card of sh.items) {
        const lk = card.unlocked ? '' : ' locked'
        html +=
          `<li class="csrec-card${lk}" data-record-id="${esc(card.id)}" aria-label="${esc(card.aria)}">` +
          `<div class="csrec-icon${lk}">${iconSvg(card.shelf, card.unlocked)}</div>` +
          `<div class="csrec-body"><div class="csrec-title-row"><span class="csrec-title">${esc(card.title)}</span>` +
          (card.isNew ? `<span class="csrec-new">${esc(view.newLabel)}</span>` : '') +
          `</div><p class="csrec-text">${esc(card.text)}</p></div></li>`
      }
      html += `</ul></section>`
    }
    html += `</div>`
    return html
  }

  function open() {
    const rec = getRecords()
    const view = buildRecordsView(rec, getLang())
    const el = ensureOverlay()
    el.lang = view.lang
    el.setAttribute('aria-label', view.title)
    el.innerHTML = renderView(view)
    el.hidden = false
    openFlag = true
    if (markViewed(rec) && onViewed) onViewed()
  }

  function close() {
    if (!openFlag) return
    if (overlay) overlay.hidden = true
    openFlag = false
  }

  return { open, close, isOpen: () => openFlag }
}
