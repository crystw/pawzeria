import {
  CUSTOMER_Y,
  FRONT_COUNTER,
  FRONT_DOOR,
  KITCHEN_DOOR,
  SLOT_X,
  STATIONS,
  VIEW_H,
  VIEW_W,
  type Customer,
  type Rect,
  type RestaurantEngine,
  type Station,
} from './restaurant-engine'
import {
  ANGER_SPRITE,
  CAT_SPRITE,
  CUSTOMER_SPRITES,
  HEART_SPRITE,
  ITEM_SPRITES,
  TABLE_SPRITE,
  drawPizza,
  drawSprite,
  type PizzaLook,
} from './sprites'
import { BAKE_TIME, BURN_TIME, DAY_LENGTH, getBakeState, type Pizza } from './types'

const INK = '#2a1a1f'

function hexToRgb(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function lerpColor(a: string, b: string, t: number) {
  const ca = hexToRgb(a)
  const cb = hexToRgb(b)
  const mix = ca.map((v, i) => Math.round(v + (cb[i] - v) * t))
  return `rgb(${mix[0]}, ${mix[1]}, ${mix[2]})`
}

const SKY_STOPS = ['#8fd3f4', '#f6b26b', '#e06c5a', '#3b2f5c']

function skyColor(progress: number) {
  const seg = Math.min(0.999, Math.max(0, progress)) * (SKY_STOPS.length - 1)
  const i = Math.floor(seg)
  return lerpColor(SKY_STOPS[i], SKY_STOPS[i + 1], seg - i)
}

function look(pizza: Pizza): PizzaLook {
  return { sauce: pizza.sauce, cheese: pizza.cheese, toppings: pizza.toppings, state: getBakeState(pizza.bake) }
}

function outline(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color = INK) {
  ctx.fillStyle = color
  ctx.fillRect(x, y, w, 1)
  ctx.fillRect(x, y + h - 1, w, 1)
  ctx.fillRect(x, y, 1, h)
  ctx.fillRect(x + w - 1, y, 1, h)
}

function text(ctx: CanvasRenderingContext2D, font: string, value: string, x: number, y: number, color: string, size = 8) {
  ctx.font = `${size}px ${font}`
  ctx.textBaseline = 'top'
  ctx.fillStyle = color
  ctx.fillText(value, x, y)
}

function drawBrickWall(ctx: CanvasRenderingContext2D, h: number, base: string, mortar: string) {
  ctx.fillStyle = base
  ctx.fillRect(0, 0, VIEW_W, h)
  ctx.fillStyle = mortar
  for (let row = 0; row * 8 < h; row++) {
    const y = row * 8
    ctx.fillRect(0, y + 7, VIEW_W, 1)
    const off = row % 2 ? 8 : 0
    for (let x = off; x < VIEW_W; x += 16) ctx.fillRect(x, y, 1, 7)
  }
}

function drawCheckerFloor(ctx: CanvasRenderingContext2D, y0: number, y1: number, a: string, b: string) {
  for (let y = y0; y < y1; y += 8) {
    for (let x = 0; x < VIEW_W; x += 8) {
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? a : b
      ctx.fillRect(x, y, 8, 8)
    }
  }
}

function drawPlankFloor(ctx: CanvasRenderingContext2D, y0: number, y1: number) {
  ctx.fillStyle = '#6b4733'
  ctx.fillRect(0, y0, VIEW_W, y1 - y0)
  ctx.fillStyle = '#5a3b2a'
  for (let row = 0, y = y0; y < y1; y += 6, row++) {
    ctx.fillRect(0, y, VIEW_W, 1)
    for (let x = row % 2 ? 20 : 0; x < VIEW_W; x += 40) ctx.fillRect(x, y, 1, 6)
  }
}

function drawSideDoor(ctx: CanvasRenderingContext2D, side: 'left' | 'right', y0: number, y1: number, t: number) {
  const x = side === 'right' ? VIEW_W - 8 : 0
  ctx.fillStyle = '#3b2418'
  ctx.fillRect(x, y0 - 4, 8, y1 - y0 + 4)
  ctx.fillStyle = '#d4a373'
  ctx.fillRect(side === 'right' ? x : x + 7, y0 - 4, 1, y1 - y0 + 4)
  ctx.fillRect(x, y0 - 4, 8, 2)
  ctx.fillRect(x, y1 - 1, 8, 2)
  const nudge = Math.floor(t * 3) % 2
  ctx.fillStyle = '#f4c04a'
  const ax = side === 'right' ? x + 2 + nudge : x + 4 - nudge
  const ay = Math.round((y0 + y1) / 2) - 2
  if (side === 'right') {
    ctx.fillRect(ax, ay, 1, 5)
    ctx.fillRect(ax + 1, ay + 1, 1, 3)
    ctx.fillRect(ax + 2, ay + 2, 1, 1)
  } else {
    ctx.fillRect(ax + 2, ay, 1, 5)
    ctx.fillRect(ax + 1, ay + 1, 1, 3)
    ctx.fillRect(ax, ay + 2, 1, 1)
  }
}

function drawFocus(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number, font: string) {
  const s = e.focus
  if (!s || s.room !== e.room || e.locked) return
  const r = s.rect
  const on = Math.floor(t * 4) % 2 === 0
  outline(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, on ? '#fff4e0' : '#f4c04a')
  const kx = Math.round(r.x + r.w / 2 - 5)
  const ky = s.room === 'front' ? r.y - 14 : Math.max(1, r.y - 12)
  const lift = e.interactPulse > 0 ? 1 : 0
  ctx.fillStyle = INK
  ctx.fillRect(kx - 1, ky - 1 + lift, 12, 12)
  ctx.fillStyle = '#fff4e0'
  ctx.fillRect(kx, ky + lift, 10, 10)
  text(ctx, font, 'E', kx + 1, ky + 1 + lift, INK)
}

function drawCat(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number) {
  const bob = e.catMoving ? Math.floor(t * 10) % 2 : 0
  const x = Math.round(e.catX) - 8
  const y = Math.round(e.catY) - 19
  ctx.fillStyle = 'rgba(0,0,0,0.2)'
  ctx.fillRect(x + 3, Math.round(e.catY) - 1, 10, 2)
  drawSprite(ctx, CAT_SPRITE, x, y - bob)
  const held = e.held
  if (!held) return
  const hx = x + 8 + e.catFacing * 2
  if (held.kind === 'pizza') {
    ctx.fillStyle = '#f4f4f4'
    ctx.fillRect(hx - 7, y + 12 - bob, 14, 2)
    drawPizza(ctx, hx, y + 9 - bob, 5, look(held.pizza))
  } else {
    drawSprite(ctx, ITEM_SPRITES[held.ingredient], hx - 4, y + 7 - bob)
  }
}

function drawFrontWall(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number, font: string) {
  drawBrickWall(ctx, 44, '#8a4434', '#783a2c')
  ctx.fillStyle = '#5b2a20'
  ctx.fillRect(0, 42, VIEW_W, 3)

  const bulbs = ['#f4c04a', '#e2533b', '#5fa84a', '#4f86c6']
  ctx.fillStyle = '#3b2418'
  ctx.fillRect(0, 2, VIEW_W, 1)
  for (let i = 0, x = 6; x < VIEW_W; x += 12, i++) {
    const on = (Math.floor(t * 2) + i) % 4 !== 0
    ctx.fillStyle = on ? bulbs[i % bulbs.length] : '#5a4a5e'
    ctx.fillRect(x, 3, 2, 2)
  }

  ctx.fillStyle = '#3b2418'
  ctx.fillRect(12, 9, 92, 20)
  outline(ctx, 12, 9, 92, 20, '#d4a373')
  text(ctx, font, 'PAWZZERIA', 22, 15, '#f4c04a')

  const progress = 1 - e.timeLeft / DAY_LENGTH
  ctx.fillStyle = '#4a2a1c'
  ctx.fillRect(132, 8, 56, 30)
  ctx.fillStyle = skyColor(progress)
  ctx.fillRect(135, 11, 50, 24)
  ctx.fillStyle = progress > 0.75 ? '#f3ecd2' : '#ffe27a'
  ctx.fillRect(172, 13 + Math.round(progress * 16), 5, 5)
  ctx.fillStyle = '#4a2a1c'
  ctx.fillRect(159, 11, 2, 24)
  ctx.fillRect(135, 22, 50, 2)

  ctx.fillStyle = '#2f3b2f'
  ctx.fillRect(212, 8, 70, 32)
  outline(ctx, 212, 8, 70, 32, '#8b5a3c')
  text(ctx, font, 'MENU', 231, 12, '#fff4e0')
  drawPizza(ctx, 226, 30, 4, { sauce: true, cheese: true, toppings: ['pepperoni'], state: 'cooked' })
  drawPizza(ctx, 247, 30, 4, { sauce: true, cheese: true, toppings: ['mushroom', 'olive'], state: 'cooked' })
  drawPizza(ctx, 268, 30, 4, { sauce: true, cheese: true, toppings: [], state: 'cooked' })

  text(ctx, font, 'KITCHEN', 262, 46, 'rgba(42,26,31,0.55)', 6)
}

function drawFrontCounter(ctx: CanvasRenderingContext2D) {
  const c = FRONT_COUNTER
  ctx.fillStyle = '#f2c48d'
  ctx.fillRect(c.x, c.y, c.w, 2)
  ctx.fillStyle = '#e0a96d'
  ctx.fillRect(c.x, c.y + 2, c.w, 4)
  ctx.fillStyle = '#9a5b36'
  ctx.fillRect(c.x, c.y + 6, c.w, c.h - 6)
  ctx.fillStyle = '#7f4a2c'
  for (let x = 20; x < VIEW_W; x += 40) ctx.fillRect(x, c.y + 8, 1, c.h - 10)
  ctx.fillStyle = INK
  ctx.fillRect(c.x, c.y + c.h, c.w, 1)
  for (const [i, sx] of SLOT_X.entries()) {
    ctx.fillStyle = '#c98f57'
    ctx.fillRect(sx - 10, c.y + 1, 20, 4)
    ctx.fillStyle = '#fff4e0'
    ctx.fillRect(sx - 3, c.y + 8, 7, 7)
    ctx.fillStyle = INK
    ctx.fillRect(sx - 1, c.y + 9, 2, 5)
    if (i > 0) ctx.fillRect(sx - 2, c.y + 9, 1, 1)
    if (i > 1) ctx.fillRect(sx + 1, c.y + 13, 2, 1)
  }
}

function drawOrderingBubble(ctx: CanvasRenderingContext2D, c: Customer, t: number) {
  const x0 = Math.round(c.x) + 9
  const y0 = CUSTOMER_Y - 30
  ctx.fillStyle = '#fff8ec'
  ctx.fillRect(x0, y0, 14, 16)
  outline(ctx, x0, y0, 14, 16)
  const blink = Math.floor(t * 3) % 2 === 0 ? '#e2533b' : '#f4c04a'
  ctx.fillStyle = blink
  ctx.fillRect(x0 + 6, y0 + 3, 2, 7)
  ctx.fillRect(x0 + 6, y0 + 11, 2, 2)
  drawPatience(ctx, x0, y0 + 17, 14, c)
}

function drawOrderBubble(ctx: CanvasRenderingContext2D, c: Customer) {
  const x0 = Math.round(c.x) + 9
  const y0 = CUSTOMER_Y - 30
  ctx.fillStyle = '#fff8ec'
  ctx.fillRect(x0, y0, 20, 18)
  outline(ctx, x0, y0, 20, 18)
  drawPizza(ctx, x0 + 10, y0 + 9, 6, { sauce: true, cheese: true, toppings: c.order.toppings, state: 'cooked' })
  drawPatience(ctx, x0, y0 + 19, 20, c)
}

function drawPatience(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, c: Customer) {
  const frac = Math.max(0, c.patience / c.maxPatience)
  ctx.fillStyle = INK
  ctx.fillRect(x, y, w, 3)
  ctx.fillStyle = frac > 0.5 ? '#5fa84a' : frac > 0.25 ? '#f4c04a' : '#e2533b'
  ctx.fillRect(x + 1, y + 1, Math.round((w - 2) * frac), 1)
}

function drawCustomers(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number) {
  for (const c of e.customers) {
    const walking = c.state === 'entering' || c.state === 'leaving'
    const bob = walking ? Math.floor(t * 8 + c.id) % 2 : 0
    const x = Math.round(c.x) - 8
    ctx.fillStyle = 'rgba(0,0,0,0.2)'
    ctx.fillRect(x + 3, CUSTOMER_Y - 1, 10, 2)
    drawSprite(ctx, CUSTOMER_SPRITES[c.look], x, CUSTOMER_Y - 19 - bob)
    if (c.state === 'ordering') drawOrderingBubble(ctx, c, t)
    if (c.state === 'waiting') drawOrderBubble(ctx, c)
    if (c.state === 'leaving' && c.mood !== 'neutral') {
      const rise = Math.round(c.moodTimer * 10)
      if (c.mood === 'happy') drawSprite(ctx, HEART_SPRITE, x + 4, CUSTOMER_Y - 28 - rise)
      else drawSprite(ctx, ANGER_SPRITE, x + 11, CUSTOMER_Y - 24 - rise)
    }
  }
}

function drawDiningTables(ctx: CanvasRenderingContext2D) {
  for (const x of [36, 116, 196, 276]) {
    ctx.fillStyle = '#4a3020'
    ctx.fillRect(x - 10, 158, 4, 10)
    ctx.fillRect(x + 6, 158, 4, 10)
    drawSprite(ctx, TABLE_SPRITE, x - 8, 152)
    ctx.fillStyle = '#4a3020'
    ctx.fillRect(x - 1, 159, 2, 10)
  }
}

function drawFront(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number, font: string) {
  drawFrontWall(ctx, e, t, font)
  drawCheckerFloor(ctx, 45, FRONT_COUNTER.y, '#e9dcc3', '#cbb89a')
  drawSideDoor(ctx, 'right', FRONT_DOOR.y0, FRONT_DOOR.y1, t)
  drawCat(ctx, e, t)
  drawFrontCounter(ctx)
  drawPlankFloor(ctx, FRONT_COUNTER.y + FRONT_COUNTER.h + 1, VIEW_H)
  drawDiningTables(ctx)
  drawCustomers(ctx, e, t)
  drawFocus(ctx, e, t, font)
}

function drawBin(ctx: CanvasRenderingContext2D, e: RestaurantEngine, s: Station, font: string) {
  const r = s.rect
  const ing = s.ingredient ?? 'dough'
  const count = e.stock[ing]
  ctx.fillStyle = '#7d8f99'
  ctx.fillRect(r.x + 1, r.y + 2, r.w - 2, r.h - 4)
  ctx.fillStyle = '#5c6b73'
  ctx.fillRect(r.x + 1, r.y + r.h - 6, r.w - 2, 4)
  ctx.fillStyle = '#c7ccd4'
  ctx.fillRect(r.x + 1, r.y + 2, r.w - 2, 1)
  ctx.globalAlpha = count > 0 ? 1 : 0.25
  drawSprite(ctx, ITEM_SPRITES[ing], r.x + 8, r.y + 4)
  ctx.globalAlpha = 1
  const label = String(count)
  text(ctx, font, label, r.x + r.w / 2 - label.length * 3, r.y + 14, count <= 1 ? '#e2533b' : '#fff4e0', 6)
}

function drawOvenStation(ctx: CanvasRenderingContext2D, e: RestaurantEngine, s: Station, t: number) {
  const r = s.rect
  const cx = r.x + r.w / 2
  ctx.fillStyle = '#5b2a20'
  ctx.fillRect(cx - 4, 0, 8, r.y + 2)
  for (let y = r.y; y < r.y + r.h; y++) {
    let hw = r.w / 2
    if (y < r.y + 14) {
      const dy = r.y + 14 - y
      hw = Math.round(Math.sqrt(Math.max(0, (r.w / 2) ** 2 - dy * dy * 2)))
    }
    ctx.fillStyle = (y >> 2) % 2 ? '#a14d36' : '#93432f'
    ctx.fillRect(cx - hw, y, hw * 2, 1)
  }
  ctx.fillStyle = '#1a0f0f'
  ctx.fillRect(cx - 12, r.y + 18, 24, 16)
  ctx.fillRect(cx - 9, r.y + 16, 18, 2)

  const pizza = e.ovens[s.oven ?? 0]
  if (pizza) {
    for (let x = cx - 11; x < cx + 11; x += 2) {
      const h = 2 + ((Math.floor(t * 12) + x) % 3)
      ctx.fillStyle = (x + Math.floor(t * 8)) % 4 === 0 ? '#ffd23f' : '#ff7a1a'
      ctx.fillRect(x, r.y + 33 - h, 2, h)
    }
    drawPizza(ctx, cx, r.y + 26, 5, look(pizza))

    const state = getBakeState(pizza.bake)
    const frac = Math.min(1, pizza.bake / BURN_TIME)
    const flash = state === 'cooked' && pizza.bake > BURN_TIME - 2 && Math.floor(t * 6) % 2 === 0
    ctx.fillStyle = INK
    ctx.fillRect(cx - 14, r.y + 9, 28, 4)
    ctx.fillStyle = state === 'raw' ? '#f4c04a' : state === 'cooked' ? (flash ? '#e2533b' : '#5fa84a') : '#3d2a22'
    ctx.fillRect(cx - 13, r.y + 10, Math.round(26 * frac), 2)
    ctx.fillStyle = '#fff4e0'
    ctx.fillRect(cx - 13 + Math.round((26 * BAKE_TIME) / BURN_TIME), r.y + 9, 1, 4)
    if (state === 'cooked') {
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      const puff = Math.floor(t * 4) % 3
      ctx.fillRect(cx - 2 + puff, r.y + 4 - puff, 2, 2)
    }
  }
  ctx.fillStyle = '#5b2a20'
  ctx.fillRect(r.x, r.y + r.h - 2, r.w, 2)
}

function drawPrepTable(ctx: CanvasRenderingContext2D, e: RestaurantEngine, s: Station) {
  const r = s.rect
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  ctx.fillRect(r.x + 2, r.y + r.h, r.w - 4, 3)
  ctx.fillStyle = '#d4a373'
  ctx.fillRect(r.x, r.y, r.w, r.h - 6)
  ctx.fillStyle = '#b5835a'
  ctx.fillRect(r.x, r.y + r.h - 7, r.w, 1)
  ctx.fillStyle = '#8b5a3c'
  ctx.fillRect(r.x, r.y + r.h - 6, r.w, 6)
  outline(ctx, r.x, r.y, r.w, r.h)
  const cx = r.x + r.w / 2
  ctx.fillStyle = '#e6c08f'
  ctx.fillRect(cx - 12, r.y + 2, 24, 10)
  if (e.prep) drawPizza(ctx, cx, r.y + 7, 6, look(e.prep))
  ctx.fillStyle = '#9a6a42'
  ctx.fillRect(r.x + 8, r.y + 5, 12, 2)
  ctx.fillRect(r.x + 6, r.y + 5, 2, 2)
  ctx.fillRect(r.x + 20, r.y + 5, 2, 2)
}

function drawTrash(ctx: CanvasRenderingContext2D, s: Station) {
  const r: Rect = s.rect
  ctx.fillStyle = '#5c6b73'
  ctx.fillRect(r.x + 1, r.y + 4, r.w - 2, r.h - 4)
  ctx.fillStyle = '#7d8f99'
  ctx.fillRect(r.x, r.y + 1, r.w, 4)
  ctx.fillRect(r.x + r.w / 2 - 2, r.y - 1, 4, 2)
  ctx.fillStyle = '#4a575e'
  for (const dx of [5, 10, 15]) ctx.fillRect(r.x + dx, r.y + 7, 1, r.h - 10)
}

function drawKitchen(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number, font: string) {
  ctx.fillStyle = '#e8e2d2'
  ctx.fillRect(0, 0, VIEW_W, 52)
  ctx.fillStyle = '#d3cbb7'
  for (let y = 0; y < 52; y += 8) ctx.fillRect(0, y + 7, VIEW_W, 1)
  for (let y = 0; y < 52; y += 8) for (let x = (y / 8) % 2 ? 4 : 0; x < VIEW_W; x += 8) ctx.fillRect(x, y, 1, 7)

  ctx.fillStyle = '#b8bfc6'
  ctx.fillRect(12, 26, 200, 4)
  ctx.fillStyle = '#8a939b'
  ctx.fillRect(12, 50, 200, 2)
  text(ctx, font, 'BASE', 38, 16, '#8b5a3c', 6)
  text(ctx, font, 'TOPPINGS', 130, 16, '#8b5a3c', 6)

  drawCheckerFloor(ctx, 52, VIEW_H, '#f0e9da', '#d9cdb3')
  ctx.fillStyle = 'rgba(42,26,31,0.25)'
  ctx.fillRect(0, 52, VIEW_W, 2)
  drawSideDoor(ctx, 'left', KITCHEN_DOOR.y0, KITCHEN_DOOR.y1, t)
  text(ctx, font, 'FRONT', 2, KITCHEN_DOOR.y0 - 12, 'rgba(42,26,31,0.55)', 6)

  const back: Station[] = []
  const sorted: Station[] = []
  for (const s of STATIONS) {
    if (s.room !== 'kitchen') continue
    if (s.kind === 'bin' || s.kind === 'oven') back.push(s)
    else sorted.push(s)
  }
  for (const s of back) {
    if (s.kind === 'bin') drawBin(ctx, e, s, font)
    else drawOvenStation(ctx, e, s, t)
  }

  let catDrawn = false
  sorted.sort((a, b) => a.rect.y + a.rect.h - (b.rect.y + b.rect.h))
  for (const s of sorted) {
    if (!catDrawn && e.catY < s.rect.y + s.rect.h) {
      drawCat(ctx, e, t)
      catDrawn = true
    }
    if (s.kind === 'prep') drawPrepTable(ctx, e, s)
    else drawTrash(ctx, s)
  }
  if (!catDrawn) drawCat(ctx, e, t)
  drawFocus(ctx, e, t, font)
}

export function drawRestaurant(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number, font: string) {
  ctx.imageSmoothingEnabled = false
  if (e.room === 'front') drawFront(ctx, e, t, font)
  else drawKitchen(ctx, e, t, font)
  if (e.roomFade > 0) {
    ctx.fillStyle = `rgba(26, 15, 15, ${Math.min(1, e.roomFade / 0.3)})`
    ctx.fillRect(0, 0, VIEW_W, VIEW_H)
  }
}
