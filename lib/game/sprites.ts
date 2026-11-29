import type { BakeState, Ingredient, Topping } from './types'

export type PixelMap = readonly string[]
export type Palette = Record<string, string>
export interface Sprite {
  map: PixelMap
  palette: Palette
}

function mirror(half: string[]): string[] {
  return half.map((row) => row + row.split('').reverse().join(''))
}

const INK = '#2a1a1f'

const CAT_HALF = [
  '......hh',
  '.....hhh',
  '.....hhh',
  '..k..kkk',
  '.kpkoooo',
  '.koodood',
  '.kooeeoo',
  '.kooeeoo',
  '.kowwwwp',
  '..kowwww',
  '...kkooo',
  '....kwww',
  '...kowww',
  '..koowww',
  '..kdowww',
  '..koowww',
  '...koooo',
  '...kwwk.',
  '...kkkk.',
]

const CUSTOMER_HALF = CAT_HALF.map((row, i) => {
  if (i < 3) return '........'
  if (i === 3) return '..k.kkkk'
  if (i >= 11 && i <= 16) return row.replace(/w/g, 's')
  return row
})

const CAT_PALETTE: Palette = {
  k: INK,
  o: '#f08a3c',
  d: '#b8561f',
  w: '#fff4e0',
  p: '#f2a0a8',
  e: INK,
  h: '#ffffff',
}

export const CAT_SPRITE: Sprite = { map: mirror(CAT_HALF), palette: CAT_PALETTE }

const CUSTOMER_LOOKS = [
  { o: '#9aa3ad', d: '#6f7782', s: '#4f86c6' },
  { o: '#4a4452', d: '#2f2a36', s: '#e2533b' },
  { o: '#f1ece2', d: '#cfc6b6', s: '#5fa84a' },
  { o: '#8a5a3b', d: '#634029', s: '#f4c04a' },
  { o: '#e8c48a', d: '#c79f62', s: '#9b5fc0' },
]

const CUSTOMER_MAP = mirror(CUSTOMER_HALF)
export const CUSTOMER_SPRITES: Sprite[] = CUSTOMER_LOOKS.map((look) => ({
  map: CUSTOMER_MAP,
  palette: { ...CAT_PALETTE, ...look },
}))

export const ITEM_SPRITES: Record<Ingredient | 'rotten', Sprite> = {
  dough: {
    map: mirror(['..bb', '.bcc', 'bccc', 'bccc', 'bccc', '.bcc', '..bb', '....']),
    palette: { b: '#b9864c', c: '#f1d7a0' },
  },
  sauce: {
    map: mirror(['..ll', '.kll', '.krr', 'krrr', 'krww', 'krrr', 'krrr', '.kkk']),
    palette: { k: '#3a1d1d', l: '#c9c9c9', r: '#d8432c', w: '#fff2d8' },
  },
  cheese: {
    map: [
      '........',
      '......yk',
      '....yyyk',
      '..yyyyyk',
      'kyyoyyyk',
      'kyyyyoyk',
      'kyoyyyyk',
      'kkkkkkkk',
    ],
    palette: { y: '#f6c945', o: '#d9a52e', k: '#a8761d' },
  },
  pepperoni: {
    map: mirror(['..rr', '.rrr', 'rrdr', 'rrrr', 'rdrr', 'rrrr', '.rrr', '..rr']),
    palette: { r: '#c8362b', d: '#7e1a14' },
  },
  mushroom: {
    map: mirror(['..mm', '.mmm', 'mmwm', 'mmmm', '...s', '...s', '..ss', '....']),
    palette: { m: '#a8714a', w: '#f3e3cf', s: '#efe2c8' },
  },
  olive: {
    map: mirror(['..oo', '.ooo', 'oo..', 'o...', 'o...', 'oo..', '.ooo', '..oo']),
    palette: { o: '#2f2f35' },
  },
  pepper: {
    map: mirror(['...s', '..gs', '.ggg', 'gggg', 'glgg', 'gggg', '.ggg', '..gg']),
    palette: { s: '#6b4a2a', g: '#3e9b3a', l: '#85d16b' },
  },
  rotten: {
    map: [
      '..g..g..',
      '.g..g...',
      '........',
      'x.x.x.xx',
      'xxxxxxxe',
      'x.x.x.xx',
      '........',
      '........',
    ],
    palette: { x: '#c7ccd4', g: '#7fbf3f', e: INK },
  },
}

export const STAR_SPRITE: Sprite = {
  map: ['....y....', '...yyy...', 'yyyyyyyyy', '.yyyyyyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.'],
  palette: { y: '#f4c04a' },
}

export const STAR_EMPTY_SPRITE: Sprite = { map: STAR_SPRITE.map, palette: { y: '#5a4a5e' } }

export const HEART_SPRITE: Sprite = {
  map: mirror(['.hh.', 'hhhh', 'hhhh', '.hhh', '..hh', '...h']),
  palette: { h: '#ff5a6e' },
}

export const ANGER_SPRITE: Sprite = {
  map: ['.r.r.', 'rr.rr', '.....', 'rr.rr', '.r.r.'],
  palette: { r: '#e23b3b' },
}

export const COIN_SPRITE: Sprite = {
  map: mirror(['.kk', 'kyy', 'kyl', 'kyy', 'kyy', '.kk']),
  palette: { k: '#a8761d', y: '#f4c04a', l: '#fff1b8' },
}

export const MESS_SPRITES: Sprite[] = [
  {
    map: [
      '..r..r..',
      '.rrrrr..',
      'rrrrrrr.',
      '.rrrrrrr',
      'rrrrrrr.',
      '.rrrrr.r',
      '..r.rr..',
      'r.......',
    ],
    palette: { r: '#c8362b' },
  },
  {
    map: ['.c....c.', '...c....', 'c.....c.', '....c...', '.c.c...c', '......c.', '..c.....', 'c....c..'],
    palette: { c: '#b9864c' },
  },
  ITEM_SPRITES.rotten,
]

export const TABLE_SPRITE: Sprite = {
  map: mirror(['.kkkkkkk', 'krwrwrwr', 'kwrwrwrw', 'krwrwrwr', 'kwrwrwrw', 'krwrwrwr', '.kkkkkkk']),
  palette: { k: INK, r: '#d8432c', w: '#fff4e0' },
}

export function drawSprite(ctx: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, scale = 1) {
  const { map, palette } = sprite
  for (let r = 0; r < map.length; r++) {
    const row = map[r]
    for (let c = 0; c < row.length; c++) {
      const color = palette[row[c]]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x + c * scale, y + r * scale, scale, scale)
    }
  }
}

export interface PizzaLook {
  sauce: boolean
  cheese: boolean
  toppings: readonly Topping[]
  state: BakeState
}

const PIZZA_COLORS: Record<BakeState, { crust: string; inner: string; sauce: string; cheese: string }> = {
  raw: { crust: '#ecd29c', inner: '#f5e3b8', sauce: '#e0573f', cheese: '#fbe38a' },
  cooked: { crust: '#cf8a43', inner: '#e8b56e', sauce: '#c23a28', cheese: '#f6c443' },
  burnt: { crust: '#3d2a22', inner: '#4f382b', sauce: '#5a2a1f', cheese: '#6e5530' },
}

const TOPPING_COLORS: Record<Topping, string> = {
  pepperoni: '#a3221a',
  mushroom: '#d9bfa3',
  olive: '#1f1d24',
  pepper: '#3f9a3a',
}

const TOPPING_LAYOUT: Record<Topping, { angles: number[]; dist: number }> = {
  pepperoni: { angles: [0, 120, 240], dist: 0.75 },
  mushroom: { angles: [60, 180, 300], dist: 0.8 },
  olive: { angles: [30, 150, 270], dist: 0.3 },
  pepper: { angles: [90, 210, 330], dist: 0.95 },
}

export type PixelList = Array<[number, number, string]>

export function pizzaPixels(r: number, look: PizzaLook): PixelList {
  const colors = PIZZA_COLORS[look.state]
  const grid = new Map<string, [number, number, string]>()
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y)
      if (d > r + 0.35) continue
      let color = colors.crust
      if (d <= r - 1.4) color = look.sauce ? colors.sauce : colors.inner
      if (look.cheese && d <= r - 2 && (((x * 3 + y * 5) % 4) + 4) % 4 !== 0) color = colors.cheese
      grid.set(`${x},${y}`, [x, y, color])
    }
  }
  const size = r >= 6 ? 2 : 1
  for (const topping of look.toppings) {
    const { angles, dist } = TOPPING_LAYOUT[topping]
    const color = look.state === 'burnt' ? '#1a1210' : TOPPING_COLORS[topping]
    for (const angle of angles) {
      const rad = (angle * Math.PI) / 180
      const cx = Math.round(Math.cos(rad) * (r - 2) * dist)
      const cy = Math.round(Math.sin(rad) * (r - 2) * dist)
      for (let oy = 0; oy < size; oy++) {
        for (let ox = 0; ox < size; ox++) {
          const key = `${cx + ox},${cy + oy}`
          if (grid.has(key)) grid.set(key, [cx + ox, cy + oy, color])
        }
      }
    }
  }
  return [...grid.values()]
}

export function drawPizza(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, look: PizzaLook) {
  for (const [x, y, color] of pizzaPixels(r, look)) {
    ctx.fillStyle = color
    ctx.fillRect(cx + x, cy + y, 1, 1)
  }
}
