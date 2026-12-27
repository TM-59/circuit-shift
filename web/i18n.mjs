// Copyright 2026 TM-59
// The words of the browser version in English and Japanese. web/i18n.test.mjs compares the numbers with web/rules.mjs.

const SIDES = {
  en: { n: 'north', e: 'east', s: 'south', w: 'west' },
  ja: { n: '上', e: '右', s: '下', w: '左' },
}
const ROLES = { source: '電源', lamp: 'ランプ', wire: '線' }

export const WORDS = {
  en: {
    help: 'Help',
    other: '日本語',
    lead: 'Tap a wire tile to turn it a quarter clockwise. Connect the power source (square) to every lamp (circle) before your moves run out. Ends must face each other to connect.',
    again: 'Restart',
    left: (n) => `${n} ${n === 1 ? 'move' : 'moves'} left`,
    solved: 'Every lamp is lit!',
    exhausted: 'Out of moves. Restart and try another route.',
    tile: (role, row, col, ports, on) =>
      `${role} at row ${row} column ${col}, open ${ports.map((p) => SIDES.en[p]).join(' and ')}, ${on ? 'powered' : 'not powered'}`,
  },
  ja: {
    help: '遊び方',
    other: 'English',
    lead: '線のタイルを押すと、時計回りに 90 度回る。手数が尽きる前に、電源(四角)をすべてのランプ(丸)につなぐ。隣り合う端どうしが向き合うとつながる。',
    again: '最初からやり直す',
    left: (n) => `あと ${n} 手`,
    solved: 'ランプが全部ついた!',
    exhausted: '手数が尽きた。やり直して別の道を試す。',
    tile: (role, row, col, ports, on) =>
      `${row} 行 ${col} 列の${ROLES[role]}、開いた側は${ports.map((p) => SIDES.ja[p]).join('と')}、${on ? '電気が来ている' : '電気が来ていない'}`,
  },
}

/** The text of the how-to-play page (web/help.js draws it). */
export const HELP = {
  en: {
    goal: ['Light both lamps by joining them to the power source.', 'You have 6 moves. Each turn of a tile uses one.'],
    first: [
      'Tap the tile to the right of the square once. It lights up: the power has reached it.',
      'Tap the next tile, in the top right corner, twice. The lamp below it lights up.',
      'With the 3 moves left, bring the power down to the other lamp.',
    ],
    loop: [
      'Find the square, and the lamps that are dark',
      'Tap a wire. It turns a quarter clockwise',
      'Where two ends meet, the power flows on',
      'All lamps lit: the board is solved',
    ],
    controls: [
      ['Turn a wire', 'Click it', 'Tap it'],
      ['Turn it with the keyboard', 'Tab to the tile, then Enter', 'None'],
      ['Start over', 'Click "Restart"', '"Restart"'],
      ['Change the language', 'Button to the right of "Help"', 'Button to the right of "Help"'],
    ],
    lose: [
      'At 0 moves the board stops. "Restart" puts every wire back and gives you all 6 moves.',
      'Wires turn one way only. Going back by one quarter costs 3 moves, so plan before you tap.',
      'Start at the square and follow the yellow. The next tile to turn is where the yellow ends.',
      'You do not need every wire. Leave a tile alone if the power can go another way.',
    ],
    unique: [
      ['Power source', 'The square in the top left corner. It cannot be turned.'],
      ['Lamp', 'A round tile. It cannot be turned, so a wire has to reach its open side.'],
      ['Yellow and gray', 'Yellow wires carry power. Gray ones are not joined yet.'],
      ['Ends', 'Two tiles are joined only when both have an end on the side they share.'],
    ],
  },
  ja: {
    goal: ['電源から線をつなぎ、2 つのランプを両方つける。', '使えるのは 6 手。タイルを 1 回回すごとに 1 手減る。'],
    first: [
      '四角の右隣のタイルを 1 回押す。黄色になれば、電気が届いている。',
      'その隣、右上の角のタイルを 2 回押す。すぐ下のランプがつく。',
      '残りの 3 手で、もう 1 つのランプまで電気を下ろす。',
    ],
    loop: ['四角の電源と、消えているランプを探す', '線を押すと、時計回りに 90 度回る', '端どうしが向き合うと、電気が先へ流れる', 'ランプが全部つけば解けた'],
    controls: [
      ['線を回す', 'クリック', '押す'],
      ['キーで線を回す', 'Tab でタイルを選んで Enter', 'なし'],
      ['最初から', '「最初からやり直す」をクリック', '「最初からやり直す」'],
      ['言語を替える', '上の「English」', '上の「English」'],
    ],
    lose: [
      '残りが 0 手になると止まる。「最初からやり直す」で線が元に戻り、また 6 手使える。',
      '回る向きは時計回りだけ。1 つ戻すには 3 手かかるので、押す前に道を決める。',
      '四角から黄色の線をたどる。黄色が途切れた所の先が、次に回すタイル。',
      '全部の線を使わなくてよい。別の道で届くなら、そのタイルは触らない。',
    ],
    unique: [
      ['電源', '左上の角の四角。回せない。'],
      ['ランプ', '丸いタイル。回せないので、開いた側まで線を届かせる。'],
      ['黄色と灰色', '黄色の線には電気が来ている。灰色はまだつながっていない。'],
      ['端', '隣り合う 2 枚の両方が、同じ境目に端を向けた時だけつながる。'],
    ],
  },
}

const CARD = '#18202a'
const LINE = '#56637a'
const LIVE = '#f5c542'
const ARMS = { n: 'M0 0v-9', e: 'M0 0h9', s: 'M0 0v9', w: 'M0 0h-9' }
const tile = (x, y, ports, colour, hub = '') =>
  `<g transform="translate(${x} ${y})"><rect x="-9" y="-9" width="18" height="18" rx="3" fill="${CARD}" stroke="#2f3a4a"/>` +
  `<path d="${[...ports].map((p) => ARMS[p]).join('')}" stroke="${colour}" stroke-width="3"/>${hub}</g>`
const source = `<rect x="-5" y="-5" width="10" height="10" rx="2" fill="${LIVE}"/>`
const lamp = (on) => `<circle r="5.5" fill="${on ? LIVE : '#2a2f38'}" stroke="${on ? '#fff3c4' : LINE}" stroke-width="1.5"/>`
const clockwise = `<path d="M22 14a13 13 0 1 1-3 16m-1-6 1 6 6-1" fill="none" stroke="#eef2f7" stroke-width="2"/>`

/** One picture per step of the round. */
export const ICONS = [
  `${tile(13, 20, 'e', LIVE, source)}${tile(32, 20, 'ns', LINE)}${tile(51, 20, 'w', LINE, lamp(false))}`,
  `${clockwise}${tile(32, 21, 'ns', LINE)}`,
  `${tile(13, 20, 'e', LIVE, source)}${tile(32, 20, 'ew', LIVE)}${tile(51, 20, 'ns', LINE)}`,
  `${tile(13, 20, 'e', LIVE, source)}${tile(32, 20, 'ew', LIVE)}${tile(51, 20, 'w', LIVE, lamp(true))}`,
]
