import {
  OVEN_X,
  PIZZA_PREP_X,
  SLOT_X,
  TRASH_X,
  VIEW_H,
  VIEW_W,
  type Customer,
  type RestaurantEngine,
} from './restaurant-engine'
import {
  ANGER_SPRITE,
  CAT_SPRITE,
  CUSTOMER_SPRITES,
  HEART_SPRITE,
  ITEM_SPRITES,
  drawPizza,
  drawSprite,
  type PizzaLook,
} from './sprites'
import { BAKE_TIME, BURN_TIME, DAY_LENGTH, INGREDIENTS, getBakeState, type Pizza } from './types'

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

function drawWall(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number, font: string) {
  ctx.fillStyle = '#8a4434'
  ctx.fillRect(0, 0, VIEW_W, 90)
  ctx.fillStyle = '#783a2c'
  for (let row = 0; row < 12; row++) {
    const y = row * 8
    ctx.fillRect(0, y + 7, VIEW_W, 1)
    const off = row % 2 ? 8 : 0
    for (let x = off; x < VIEW_W; x += 16) ctx.fillRect(x, y, 1, 7)
  }
  ctx.fillStyle = '#5b2a20'
  ctx.fillRect(0, 87, VIEW_W, 3)

  ctx.fillStyle = '#3b2418'
  ctx.fillRect(0, 2, VIEW_W, 1)
  const bulbs = ['#f4c04a', '#e2533b', '#5fa84a', '#4f86c6']
  for (let i = 0, x = 6; x < VIEW_W; x += 12, i++) {
    const on = (Math.floor(t * 2) + i) % 4 !== 0
    ctx.fillStyle = on ? bulbs[i % bulbs.length] : '#5a4a5e'
    ctx.fillRect(x, 3, 2, 2)
  }

  const progress = 1 - e.timeLeft / DAY_LENGTH
  ctx.fillStyle = '#4a2a1c'
  ctx.fillRect(234, 10, 68, 38)
  ctx.fillStyle = skyColor(progress)
  ctx.fillRect(238, 14, 60, 30)
  const sunY = 18 + Math.round(progress * 22)
  ctx.fillStyle = progress > 0.75 ? '#f3ecd2' : '#ffe27a'
  ctx.fillRect(282, sunY, 6, 6)
  ctx.fillStyle = '#4a2a1c'
  ctx.fillRect(267, 14, 2, 30)
  ctx.fillRect(238, 28, 60, 2)
  ctx.fillStyle = '#d4a373'
  ctx.fillRect(232, 46, 72, 4)

  ctx.fillStyle = '#3b2418'
  ctx.fillRect(14, 8, 92, 20)
  outline(ctx, 14, 8, 92, 20, '#d4a373')
  ctx.font = `8px ${font}`
  ctx.textBaseline = 'top'
  ctx.fillStyle = '#f4c04a'
  ctx.fillText('PAWZZERIA', 24, 14)
}

const BIN_X: Record<string, number> = {
  dough: 18,
  sauce: 30,
  cheese: 42,
  pepperoni: 104,
  mushroom: 116,
  olive: 128,
  pepper: 140,
}

function drawShelf(ctx: CanvasRenderingContext2D, e: RestaurantEngine) {
  ctx.fillStyle = '#6e4430'
  ctx.fillRect(14, 44, 142, 3)
  ctx.fillRect(20, 47, 2, 4)
  ctx.fillRect(148, 47, 2, 4)
  for (const ing of INGREDIENTS) {
    ctx.globalAlpha = e.stock[ing] > 0 ? 1 : 0.25
    drawSprite(ctx, ITEM_SPRITES[ing], BIN_X[ing], 36)
  }
  ctx.globalAlpha = 1
}

function drawPrepTable(ctx: CanvasRenderingContext2D, e: RestaurantEngine) {
  ctx.fillStyle = '#d4a373'
  ctx.fillRect(12, 56, 148, 8)
  ctx.fillStyle = '#b5835a'
  ctx.fillRect(12, 63, 148, 1)
  ctx.fillStyle = '#8b5a3c'
  ctx.fillRect(12, 64, 148, 24)
  for (const x of [18, 54, 90, 126]) {
    outline(ctx, x, 68, 30, 17, '#6e4430')
    ctx.fillStyle = '#f4c04a'
    ctx.fillRect(x + 14, 75, 2, 2)
  }
  ctx.fillStyle = '#e6c08f'
  ctx.fillRect(PIZZA_PREP_X - 12, 57, 24, 6)
  if (e.prep) drawPizza(ctx, PIZZA_PREP_X, 58, 7, look(e.prep))
}

function drawOven(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number) {
  ctx.fillStyle = '#5b2a20'
  ctx.fillRect(OVEN_X - 7, 0, 14, 24)
  for (let y = 22; y < 88; y++) {
    let hw = 28
    if (y < 46) {
      const dy = 46 - y
      hw = Math.round(Math.sqrt(Math.max(0, 28 * 28 - dy * dy * 1.33)))
    }
    ctx.fillStyle = (y >> 2) % 2 ? '#a14d36' : '#93432f'
    ctx.fillRect(OVEN_X - hw, y, hw * 2, 1)
  }
  ctx.fillStyle = '#1a0f0f'
  ctx.fillRect(OVEN_X - 14, 56, 28, 20)
  ctx.fillRect(OVEN_X - 10, 53, 20, 3)
  ctx.fillRect(OVEN_X - 6, 51, 12, 2)

  if (e.oven) {
    for (let x = OVEN_X - 13; x < OVEN_X + 13; x += 2) {
      const h = 2 + ((Math.floor(t * 12) + x) % 3)
      ctx.fillStyle = (x + Math.floor(t * 8)) % 4 === 0 ? '#ffd23f' : '#ff7a1a'
      ctx.fillRect(x, 75 - h, 2, h)
    }
    drawPizza(ctx, OVEN_X, 66, 6, look(e.oven))

    const bake = e.oven.bake
    ctx.fillStyle = INK
    ctx.fillRect(OVEN_X - 15, 44, 30, 4)
    const frac = Math.min(1, bake / BURN_TIME)
    const state = getBakeState(bake)
    const flash = state === 'cooked' && bake > BURN_TIME - 2 && Math.floor(t * 6) % 2 === 0
    ctx.fillStyle = state === 'raw' ? '#f4c04a' : state === 'cooked' ? (flash ? '#e2533b' : '#5fa84a') : '#3d2a22'
    ctx.fillRect(OVEN_X - 14, 45, Math.round(28 * frac), 2)
    ctx.fillStyle = '#fff4e0'
    ctx.fillRect(OVEN_X - 14 + Math.round((28 * BAKE_TIME) / BURN_TIME), 44, 1, 4)
  }
  ctx.fillStyle = '#5b2a20'
  ctx.fillRect(OVEN_X - 30, 86, 60, 4)
}

function drawTrash(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#5c6b73'
  ctx.fillRect(TRASH_X - 9, 70, 18, 20)
  ctx.fillStyle = '#7d8f99'
  ctx.fillRect(TRASH_X - 10, 67, 20, 4)
  ctx.fillRect(TRASH_X - 2, 65, 4, 2)
  ctx.fillStyle = '#4a575e'
  for (const dx of [-5, 0, 5]) ctx.fillRect(TRASH_X + dx, 73, 1, 14)
}

function drawKitchenFloor(ctx: CanvasRenderingContext2D) {
  for (let y = 90; y < 114; y += 8) {
    for (let x = 0; x < VIEW_W; x += 8) {
      ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#e9dcc3' : '#cbb89a'
      ctx.fillRect(x, y, 8, 8)
    }
  }
}

function drawCat(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number) {
  const bob = e.catMoving ? Math.floor(t * 10) % 2 : 0
  const hop = e.catPause > 0 ? 1 : 0
  const x = Math.round(e.catX) - 8
  ctx.fillStyle = 'rgba(0,0,0,0.18)'
  ctx.fillRect(x + 3, 111, 10, 2)
  drawSprite(ctx, CAT_SPRITE, x, 93 - bob - hop)
  if (e.hands) {
    ctx.fillStyle = '#f4f4f4'
    ctx.fillRect(x + 1, 104 - bob, 14, 2)
    drawPizza(ctx, x + 8, 101 - bob, 5, look(e.hands))
  }
}

function drawFrontCounter(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#f2c48d'
  ctx.fillRect(0, 114, VIEW_W, 1)
  ctx.fillStyle = '#e0a96d'
  ctx.fillRect(0, 115, VIEW_W, 3)
  ctx.fillStyle = '#9a5b36'
  ctx.fillRect(0, 118, VIEW_W, 14)
  ctx.fillStyle = '#7f4a2c'
  for (let x = 20; x < VIEW_W; x += 40) ctx.fillRect(x, 120, 1, 10)
}

function drawDiningFloor(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#6b4733'
  ctx.fillRect(0, 132, VIEW_W, VIEW_H - 132)
  ctx.fillStyle = '#5a3b2a'
  for (let row = 0, y = 132; y < VIEW_H; y += 6, row++) {
    ctx.fillRect(0, y, VIEW_W, 1)
    for (let x = row % 2 ? 20 : 0; x < VIEW_W; x += 40) ctx.fillRect(x, y, 1, 6)
  }
}

function drawBubble(ctx: CanvasRenderingContext2D, c: Customer) {
  const cx = Math.round(c.x)
  const x0 = cx - 13
  const y0 = 126
  ctx.fillStyle = '#fff8ec'
  ctx.fillRect(x0, y0, 26, 24)
  outline(ctx, x0, y0, 26, 24)
  ctx.fillStyle = '#fff8ec'
  ctx.fillRect(cx - 2, y0 + 23, 4, 2)
  ctx.fillStyle = INK
  ctx.fillRect(cx - 2, y0 + 25, 4, 1)

  drawPizza(ctx, cx, y0 + 10, 6, { sauce: true, cheese: true, toppings: c.order.toppings, state: 'cooked' })

  const frac = Math.max(0, c.patience / c.maxPatience)
  ctx.fillStyle = '#d9c7a8'
  ctx.fillRect(x0 + 3, y0 + 19, 20, 2)
  ctx.fillStyle = frac > 0.5 ? '#5fa84a' : frac > 0.25 ? '#f4c04a' : '#e2533b'
  ctx.fillRect(x0 + 3, y0 + 19, Math.round(20 * frac), 2)
}

function drawCustomers(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number) {
  for (const c of e.customers) {
    const walking = c.state !== 'waiting'
    const bob = walking ? Math.floor(t * 8 + c.id) % 2 : 0
    const x = Math.round(c.x) - 8
    ctx.fillStyle = 'rgba(0,0,0,0.2)'
    ctx.fillRect(x + 3, 172, 10, 2)
    drawSprite(ctx, CUSTOMER_SPRITES[c.look], x, 154 - bob)
    if (c.state === 'waiting') drawBubble(ctx, c)
    if (c.state === 'leaving' && c.mood !== 'neutral') {
      const rise = Math.round(c.moodTimer * 10)
      if (c.mood === 'happy') drawSprite(ctx, HEART_SPRITE, x + 4, 144 - rise)
      else drawSprite(ctx, ANGER_SPRITE, x + 11, 148 - rise)
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.12)'
  for (const sx of SLOT_X) ctx.fillRect(sx - 8, 175, 16, 1)
}

export function drawRestaurant(ctx: CanvasRenderingContext2D, e: RestaurantEngine, t: number, font: string) {
  ctx.imageSmoothingEnabled = false
  drawWall(ctx, e, t, font)
  drawShelf(ctx, e)
  drawPrepTable(ctx, e)
  drawOven(ctx, e, t)
  drawTrash(ctx)
  drawKitchenFloor(ctx)
  drawCat(ctx, e, t)
  drawFrontCounter(ctx)
  drawDiningFloor(ctx)
  drawCustomers(ctx, e, t)
}
