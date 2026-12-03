import { CUSTOMER_SPRITES } from './sprites'
import {
  DAY_LENGTH,
  INGREDIENT_LABEL,
  MAX_RATING,
  TOPPINGS,
  clampRating,
  getBakeState,
  orderName,
  pizzaMatches,
  type BakeState,
  type DayResult,
  type Ingredient,
  type Order,
  type Pizza,
  type Stock,
  type Topping,
} from './types'

export const VIEW_W = 320
export const VIEW_H = 180
export const SLOT_X = [70, 160, 250] as const
export const OVEN_COUNT = 2

export type Room = 'front' | 'kitchen'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type StationKind = 'window' | 'bin' | 'prep' | 'oven' | 'trash'

export interface Station {
  id: string
  room: Room
  kind: StationKind
  rect: Rect
  slot?: number
  ingredient?: Ingredient
  oven?: number
}

export const FRONT_COUNTER: Rect = { x: 0, y: 96, w: VIEW_W, h: 16 }
export const FRONT_DOOR = { y0: 54, y1: 90 }
export const KITCHEN_DOOR = { y0: 72, y1: 108 }
export const CUSTOMER_Y = 138

const BIN_LAYOUT: Array<[Ingredient, number]> = [
  ['dough', 18],
  ['sauce', 44],
  ['cheese', 70],
  ['pepperoni', 106],
  ['mushroom', 132],
  ['olive', 158],
  ['pepper', 184],
]

export const STATIONS: Station[] = [
  ...SLOT_X.map((x, slot) => ({
    id: `window-${slot}`,
    room: 'front' as const,
    kind: 'window' as const,
    slot,
    rect: { x: x - 18, y: FRONT_COUNTER.y, w: 36, h: FRONT_COUNTER.h },
  })),
  ...BIN_LAYOUT.map(([ingredient, x]) => ({
    id: `bin-${ingredient}`,
    room: 'kitchen' as const,
    kind: 'bin' as const,
    ingredient,
    rect: { x, y: 30, w: 24, h: 22 },
  })),
  { id: 'prep', room: 'kitchen', kind: 'prep', rect: { x: 116, y: 100, w: 88, h: 20 } },
  { id: 'oven-0', room: 'kitchen', kind: 'oven', oven: 0, rect: { x: 222, y: 16, w: 40, h: 40 } },
  { id: 'oven-1', room: 'kitchen', kind: 'oven', oven: 1, rect: { x: 268, y: 16, w: 40, h: 40 } },
  { id: 'trash', room: 'kitchen', kind: 'trash', rect: { x: 290, y: 148, w: 20, h: 22 } },
]

const KITCHEN_WALL: Rect = { x: 0, y: 0, w: VIEW_W, h: 52 }

const BOUNDS: Record<Room, { minX: number; maxX: number; minY: number; maxY: number }> = {
  front: { minX: 8, maxX: 312, minY: 50, maxY: 94 },
  kitchen: { minX: 8, maxX: 312, minY: 60, maxY: 174 },
}

const CAT_SPEED = 92
const REACH = 12
const WRONG_PENALTY = 0.5
const WALKOUT_PENALTY = 0.5
const SERVE_BONUS = 0.15

export type Held = { kind: 'ingredient'; ingredient: Ingredient } | { kind: 'pizza'; pizza: Pizza } | null

export interface MoveInput {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
}

export type ToastTone = 'good' | 'bad' | 'info'
export interface Toast {
  id: number
  text: string
  tone: ToastTone
}

export type CustomerState = 'entering' | 'ordering' | 'waiting' | 'leaving'

export interface Customer {
  id: number
  slot: number
  order: Order
  patience: number
  maxPatience: number
  x: number
  exitX: number
  state: CustomerState
  mood: 'neutral' | 'happy' | 'angry'
  moodTimer: number
  look: number
}

export interface PizzaView {
  sauce: boolean
  cheese: boolean
  toppings: Topping[]
  bake: number
  state: BakeState
}

export type HeldView = { kind: 'ingredient'; ingredient: Ingredient } | { kind: 'pizza'; pizza: PizzaView } | null

export interface TicketView {
  id: number
  slot: number
  order: Order
  patience: number
  state: 'ordering' | 'waiting'
}

export interface EngineSnapshot {
  timeLeft: number
  intro: number
  closing: boolean
  rating: number
  coins: number
  stock: Stock
  room: Room
  held: HeldView
  prep: PizzaView | null
  ovens: Array<PizzaView | null>
  tickets: Array<TicketView | null>
  prompt: string | null
  toast: Toast | null
}

function makeOrder(day: number): Order {
  const pool: Topping[] = day === 1 ? ['pepperoni', 'mushroom'] : [...TOPPINGS]
  const maxToppings = day === 1 ? 1 : day < 4 ? 2 : 3
  const count = Math.floor(Math.random() * (maxToppings + 1))
  const shuffled = [...pool].sort(() => Math.random() - 0.5)
  const picked = shuffled.slice(0, count)
  return { toppings: TOPPINGS.filter((t) => picked.includes(t)) }
}

function toView(pizza: Pizza | null): PizzaView | null {
  if (!pizza) return null
  return { ...pizza, toppings: [...pizza.toppings], state: getBakeState(pizza.bake) }
}

function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

function distToRect(px: number, py: number, r: Rect) {
  const dx = Math.max(r.x - px, 0, px - (r.x + r.w))
  const dy = Math.max(r.y - py, 0, py - (r.y + r.h))
  return Math.hypot(dx, dy)
}

function lower(ingredient: Ingredient) {
  return INGREDIENT_LABEL[ingredient].toLowerCase()
}

export class RestaurantEngine {
  readonly day: number
  readonly ratingStart: number
  rating: number
  stock: Stock
  coins = 0
  served = 0
  wrong = 0
  walkouts = 0

  timeLeft = DAY_LENGTH
  intro = 1.8
  endTimer: number | null = null
  finished = false
  gameOver = false

  customers: Customer[] = []
  private nextId = 1
  private spawnTimer = 1

  prep: Pizza | null = null
  ovens: Array<Pizza | null> = Array.from({ length: OVEN_COUNT }, () => null)
  held: Held = null

  room: Room = 'front'
  catX = 160
  catY = 80
  catMoving = false
  catFacing: 1 | -1 = 1
  interactPulse = 0
  roomFade = 0
  focus: Station | null = null
  input: MoveInput = { up: false, down: false, left: false, right: false }

  /** Called when something happens that should make a sound. Set by the UI. */
  onSfx: ((name: 'hit' | 'coin') => void) | null = null

  toast: Toast | null = null
  private toastTimer = 0
  private toastId = 0

  constructor(day: number, rating: number, stock: Stock) {
    this.day = day
    this.rating = rating
    this.ratingStart = rating
    this.stock = { ...stock }
  }

  get locked() {
    return this.endTimer !== null
  }

  update(dt: number) {
    if (this.finished) return
    if (this.toast) {
      this.toastTimer -= dt
      if (this.toastTimer <= 0) this.toast = null
    }
    this.interactPulse = Math.max(0, this.interactPulse - dt)
    this.roomFade = Math.max(0, this.roomFade - dt)
    this.updateCustomers(dt)
    this.updateCat(dt)
    for (const pizza of this.ovens) if (pizza) pizza.bake += dt

    if (this.endTimer !== null) {
      this.endTimer -= dt
      if (this.endTimer <= 0) this.finished = true
      return
    }
    if (this.intro > 0) {
      this.intro -= dt
      return
    }

    this.timeLeft -= dt
    if (this.timeLeft <= 0) {
      this.timeLeft = 0
      this.closeShop()
      return
    }

    this.spawnTimer -= dt
    if (this.spawnTimer <= 0) {
      this.trySpawn()
      this.spawnTimer = Math.max(6, 14 - this.day * 1.2) + Math.random() * 4
    }
  }

  interact() {
    if (this.locked) return
    const station = this.focus
    if (!station) {
      this.say('Walk up to a station first.')
      return
    }
    this.interactPulse = 0.15
    switch (station.kind) {
      case 'window':
        return this.useWindow(station.slot ?? 0)
      case 'bin':
        return this.useBin(station.ingredient ?? 'dough')
      case 'prep':
        return this.usePrep()
      case 'oven':
        return this.useOven(station.oven ?? 0)
      case 'trash':
        return this.useTrash()
    }
  }

  snapshot(): EngineSnapshot {
    const held: HeldView =
      this.held === null
        ? null
        : this.held.kind === 'pizza'
          ? { kind: 'pizza', pizza: toView(this.held.pizza) as PizzaView }
          : { ...this.held }
    return {
      timeLeft: this.timeLeft,
      intro: this.intro,
      closing: this.locked,
      rating: this.rating,
      coins: this.coins,
      stock: { ...this.stock },
      room: this.room,
      held,
      prep: toView(this.prep),
      ovens: this.ovens.map(toView),
      tickets: SLOT_X.map((_, slot) => {
        const c = this.customers.find((cu) => cu.slot === slot && (cu.state === 'ordering' || cu.state === 'waiting'))
        if (!c) return null
        return {
          id: c.id,
          slot,
          order: c.order,
          patience: c.patience / c.maxPatience,
          state: c.state as 'ordering' | 'waiting',
        }
      }),
      prompt: this.focus && !this.locked ? this.hint(this.focus) : null,
      toast: this.toast,
    }
  }

  result(): DayResult {
    return {
      day: this.day,
      served: this.served,
      wrong: this.wrong,
      walkouts: this.walkouts,
      coinsEarned: this.coins,
      ratingStart: this.ratingStart,
      ratingEnd: this.rating,
      stock: { ...this.stock },
      gameOver: this.gameOver,
    }
  }

  customerAt(slot: number) {
    return this.customers.find((c) => c.slot === slot && (c.state === 'ordering' || c.state === 'waiting'))
  }

  hint(station: Station): string {
    const held = this.held
    switch (station.kind) {
      case 'window': {
        const c = this.customerAt(station.slot ?? 0)
        if (!c) return 'Empty spot'
        if (c.state === 'ordering') return 'Take order'
        if (held?.kind === 'pizza') return `Serve ${orderName(c.order)} pizza`
        return `Wants: ${orderName(c.order)}`
      }
      case 'bin': {
        const ing = station.ingredient ?? 'dough'
        if (!held) return `Grab ${lower(ing)} (${this.stock[ing]} left)`
        if (held.kind === 'ingredient' && held.ingredient === ing) return `Put ${lower(ing)} back`
        return 'Paws are full'
      }
      case 'prep':
        if (held?.kind === 'ingredient') {
          if (held.ingredient === 'dough') return this.prep ? 'Board is busy' : 'Roll out dough'
          return this.prep ? `Add ${lower(held.ingredient)}` : 'Needs dough first'
        }
        if (held?.kind === 'pizza') return this.prep ? 'Board is busy' : 'Set pizza down'
        return this.prep ? 'Pick up pizza' : 'Prep table'
      case 'oven': {
        const inside = this.ovens[station.oven ?? 0]
        if (held?.kind === 'pizza') return inside ? 'Oven is full' : 'Bake pizza'
        if (held) return 'Only pizzas go in!'
        if (!inside) return 'Empty oven'
        const state = getBakeState(inside.bake)
        return state === 'raw' ? 'Still baking... take out early?' : state === 'cooked' ? 'Take out pizza' : 'Take out (burnt!)'
      }
      case 'trash':
        return held ? 'Toss what you hold' : 'Trash'
    }
  }

  private say(text: string, tone: ToastTone = 'info') {
    this.toastId += 1
    this.toast = { id: this.toastId, text, tone }
    this.toastTimer = 2.4
  }

  private closeShop() {
    for (const c of this.customers) {
      if (c.state !== 'leaving') this.leave(c, 'neutral')
    }
    this.endTimer = 2.5
    this.say('Closing time! The shop is closed for the night.', 'info')
  }

  private penalize(amount: number) {
    this.rating = clampRating(this.rating - amount)
    if (this.rating <= 0 && this.endTimer === null) {
      this.gameOver = true
      this.endTimer = 1.8
      this.say('Your rating hit zero stars...', 'bad')
    }
  }

  private trySpawn() {
    const occupied = new Set(this.customers.filter((c) => c.state !== 'leaving').map((c) => c.slot))
    const free = SLOT_X.map((_, i) => i).filter((i) => !occupied.has(i))
    if (free.length === 0) return
    const slot = free[Math.floor(Math.random() * free.length)]
    const fromLeft = slot === 0 ? true : slot === 2 ? false : Math.random() < 0.5
    this.customers.push({
      id: this.nextId++,
      slot,
      order: makeOrder(this.day),
      patience: 1,
      maxPatience: 1,
      x: fromLeft ? -12 : VIEW_W + 12,
      exitX: 0,
      state: 'entering',
      mood: 'neutral',
      moodTimer: 0,
      look: Math.floor(Math.random() * CUSTOMER_SPRITES.length),
    })
  }

  private setPatience(c: Customer, seconds: number) {
    c.patience = seconds
    c.maxPatience = seconds
  }

  private leave(c: Customer, mood: Customer['mood']) {
    c.state = 'leaving'
    c.mood = mood
    c.moodTimer = 0
    c.exitX = c.x < VIEW_W / 2 ? -30 : VIEW_W + 30
  }

  private updateCustomers(dt: number) {
    for (const c of this.customers) {
      if (c.state === 'entering') {
        const target = SLOT_X[c.slot]
        c.x += Math.sign(target - c.x) * 55 * dt
        if (Math.abs(target - c.x) < 1.5) {
          c.x = target
          c.state = 'ordering'
          this.setPatience(c, Math.max(20, 28 - this.day))
          if (this.room === 'kitchen') this.say(`Ding! A customer is waiting at spot ${c.slot + 1}.`)
        }
      } else if (c.state === 'ordering' || c.state === 'waiting') {
        if (this.locked) continue
        c.patience -= dt
        if (c.patience <= 0) {
          this.leave(c, 'angry')
          this.walkouts += 1
          this.say(
            c.state === 'ordering' ? 'Nobody took their order! -1/2 star' : 'A customer got tired of waiting! -1/2 star',
            'bad',
          )
          this.penalize(WALKOUT_PENALTY)
        }
      } else {
        c.moodTimer += dt
        c.x += Math.sign(c.exitX - c.x) * 60 * dt
      }
    }
    this.customers = this.customers.filter((c) => !(c.state === 'leaving' && (c.x < -24 || c.x > VIEW_W + 24)))
  }

  private blocked(x: number, y: number) {
    const b = BOUNDS[this.room]
    const door = this.room === 'front' ? FRONT_DOOR : KITCHEN_DOOR
    const inDoor = y - 4 >= door.y0 && y <= door.y1
    if (y < b.minY || y > b.maxY) return true
    if (this.room === 'front' && x > b.maxX && !inDoor) return true
    if (this.room === 'kitchen' && x < b.minX && !inDoor) return true
    if (this.room === 'front' && x < b.minX) return true
    if (this.room === 'kitchen' && x > b.maxX) return true
    const box: Rect = { x: x - 5, y: y - 4, w: 10, h: 4 }
    if (this.room === 'kitchen' && overlaps(box, KITCHEN_WALL)) return true
    if (this.room === 'front' && overlaps(box, FRONT_COUNTER)) return true
    for (const s of STATIONS) {
      if (s.room === this.room && overlaps(box, s.rect)) return true
    }
    return false
  }

  private updateCat(dt: number) {
    const { up, down, left, right } = this.input
    let dx = (right ? 1 : 0) - (left ? 1 : 0)
    let dy = (down ? 1 : 0) - (up ? 1 : 0)
    if (dx && dy) {
      dx *= Math.SQRT1_2
      dy *= Math.SQRT1_2
    }
    this.catMoving = false
    if (dx || dy) {
      if (dx) this.catFacing = dx > 0 ? 1 : -1
      const step = CAT_SPEED * dt
      const nx = this.catX + dx * step
      if (!this.blocked(nx, this.catY)) {
        this.catX = nx
        this.catMoving = true
      }
      const ny = this.catY + dy * step
      if (!this.blocked(this.catX, ny)) {
        this.catY = ny
        this.catMoving = true
      }
    }

    if (this.room === 'front' && this.catX > VIEW_W - 2) {
      this.room = 'kitchen'
      this.catX = 10
      this.catY = Math.min(KITCHEN_DOOR.y1, Math.max(KITCHEN_DOOR.y0 + 6, this.catY + 18))
      this.roomFade = 0.3
    } else if (this.room === 'kitchen' && this.catX < 2) {
      this.room = 'front'
      this.catX = VIEW_W - 10
      this.catY = Math.min(FRONT_DOOR.y1, Math.max(FRONT_DOOR.y0 + 6, this.catY - 18))
      this.roomFade = 0.3
    }

    let best: Station | null = null
    let bestDist = REACH
    for (const s of STATIONS) {
      if (s.room !== this.room) continue
      const d = distToRect(this.catX, this.catY - 3, s.rect)
      if (d <= bestDist) {
        best = s
        bestDist = d
      }
    }
    this.focus = best
  }

  private use(ingredient: Ingredient) {
    if (this.stock[ingredient] <= 0) {
      this.say(`Out of ${lower(ingredient)}! Restock tonight.`, 'bad')
      return false
    }
    this.stock[ingredient] -= 1
    return true
  }

  private useWindow(slot: number) {
    const c = this.customerAt(slot)
    if (!c) return this.say('Nobody is waiting at that spot.')
    if (c.state === 'ordering') {
      c.state = 'waiting'
      this.setPatience(c, Math.max(50, 80 - this.day * 6))
      this.onSfx?.('hit')
      return this.say(`Order taken: ${orderName(c.order)} pizza!`, 'good')
    }
    if (this.held?.kind !== 'pizza') return this.say(`They want a ${orderName(c.order)} pizza. Head to the kitchen!`)

    const pizza = this.held.pizza
    this.held = null
    const check = pizzaMatches(pizza, c.order)
    if (check.ok) {
      const pay = 10 + c.order.toppings.length * 4
      const tip = Math.round((c.patience / c.maxPatience) * 6)
      this.coins += pay + tip
      this.served += 1
      this.rating = Math.min(MAX_RATING, clampRating(this.rating + SERVE_BONUS))
      this.leave(c, 'happy')
      this.onSfx?.('coin')
      this.say(`Purrfect! +${pay + tip} coins`, 'good')
    } else {
      this.wrong += 1
      this.leave(c, 'angry')
      this.say(`${check.reason} -1/2 star`, 'bad')
      this.penalize(WRONG_PENALTY)
    }
  }

  private useBin(ingredient: Ingredient) {
    if (!this.held) {
      if (!this.use(ingredient)) return
      this.held = { kind: 'ingredient', ingredient }
      this.onSfx?.('hit')
      return
    }
    if (this.held.kind === 'ingredient' && this.held.ingredient === ingredient) {
      this.stock[ingredient] += 1
      this.held = null
      return
    }
    this.say('Your paws are full! Use or toss what you are holding.')
  }

  private usePrep() {
    const held = this.held
    if (!held) {
      if (!this.prep) return this.say('Grab some dough from the bins first.')
      this.held = { kind: 'pizza', pizza: this.prep }
      this.prep = null
      this.onSfx?.('hit')
      return
    }
    if (held.kind === 'pizza') {
      if (this.prep) return this.say('The prep table already has a pizza.')
      this.prep = held.pizza
      this.held = null
      return
    }
    const ing = held.ingredient
    if (ing === 'dough') {
      if (this.prep) return this.say('The prep table already has a pizza.')
      this.prep = { sauce: false, cheese: false, toppings: [], bake: 0 }
      this.held = null
      return
    }
    if (!this.prep) return this.say('Roll out some dough first!')
    if (this.prep.bake > 0) return this.say('Too late to add things to a baked pizza.')
    if (ing === 'sauce') {
      if (this.prep.sauce) return this.say('It already has sauce.')
      this.prep.sauce = true
    } else if (ing === 'cheese') {
      if (this.prep.cheese) return this.say('It already has cheese.')
      this.prep.cheese = true
    } else {
      if (this.prep.toppings.includes(ing)) return this.say(`It already has ${lower(ing)}.`)
      this.prep.toppings.push(ing)
    }
    this.held = null
  }

  private useOven(index: number) {
    const inside = this.ovens[index]
    if (this.held?.kind === 'pizza') {
      if (inside) return this.say('This oven is full! Try the other one.')
      this.ovens[index] = this.held.pizza
      this.held = null
      return
    }
    if (this.held) return this.say('Put that on the pizza first - only pizzas go in the oven.')
    if (!inside) return this.say('The oven is empty.')
    this.held = { kind: 'pizza', pizza: inside }
    this.ovens[index] = null
    this.onSfx?.('hit')
    const state = getBakeState(inside.bake)
    if (state === 'burnt') this.say('Yikes, that one is burnt. Toss it!', 'bad')
    else if (state === 'raw') this.say('Careful, that pizza is still raw!')
  }

  private useTrash() {
    if (!this.held) return this.say('Nothing in your paws to toss.')
    this.held = null
    this.say('Tossed it in the trash.')
  }
}
