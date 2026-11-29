import { CUSTOMER_SPRITES } from './sprites'
import {
  DAY_LENGTH,
  INGREDIENT_LABEL,
  MAX_RATING,
  TOPPINGS,
  clampRating,
  getBakeState,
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
export const BASE_STATION_X = 38
export const TOPPING_STATION_X = 124
export const PIZZA_PREP_X = 82
export const OVEN_X = 200
export const TRASH_X = 296
export const SLOT_X = [70, 160, 250] as const
export const MAX_QUEUE = 4

const CAT_SPEED = 120
const WRONG_PENALTY = 0.5
const WALKOUT_PENALTY = 0.5
const SERVE_BONUS = 0.15

export type GameAction =
  | { type: 'dough' }
  | { type: 'sauce' }
  | { type: 'cheese' }
  | { type: 'topping'; topping: Topping }
  | { type: 'bake' }
  | { type: 'takeOut' }
  | { type: 'serve'; slot: number }
  | { type: 'trash' }

export type ToastTone = 'good' | 'bad' | 'info'
export interface Toast {
  id: number
  text: string
  tone: ToastTone
}

export interface Customer {
  id: number
  slot: number
  order: Order
  patience: number
  maxPatience: number
  x: number
  exitX: number
  state: 'entering' | 'waiting' | 'leaving'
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

export interface TicketView {
  id: number
  slot: number
  order: Order
  patience: number
  arriving: boolean
}

export interface EngineSnapshot {
  timeLeft: number
  intro: number
  closing: boolean
  rating: number
  coins: number
  stock: Stock
  prep: PizzaView | null
  oven: PizzaView | null
  hands: PizzaView | null
  tickets: Array<TicketView | null>
  queue: number
  toast: Toast | null
}

export function actionX(action: GameAction): number {
  switch (action.type) {
    case 'dough':
    case 'sauce':
    case 'cheese':
      return BASE_STATION_X
    case 'topping':
      return TOPPING_STATION_X
    case 'bake':
    case 'takeOut':
      return OVEN_X
    case 'trash':
      return TRASH_X
    case 'serve':
      return SLOT_X[action.slot]
  }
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
  oven: Pizza | null = null
  hands: Pizza | null = null

  catX = PIZZA_PREP_X
  catMoving = false
  catPause = 0
  queue: GameAction[] = []

  toast: Toast | null = null
  private toastTimer = 0
  private toastId = 0

  constructor(day: number, rating: number, stock: Stock) {
    this.day = day
    this.rating = rating
    this.ratingStart = rating
    this.stock = { ...stock }
  }

  enqueue(action: GameAction) {
    if (this.endTimer !== null) return
    if (this.queue.length >= MAX_QUEUE) {
      this.say('Paws are busy! Wait a moment.', 'info')
      return
    }
    this.queue.push(action)
  }

  update(dt: number) {
    if (this.finished) return
    if (this.toast) {
      this.toastTimer -= dt
      if (this.toastTimer <= 0) this.toast = null
    }
    this.updateCustomers(dt)
    this.updateCat(dt)
    if (this.oven) this.oven.bake += dt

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
      this.spawnTimer = Math.max(3, 9.5 - this.day * 0.9) + Math.random() * 3
    }
  }

  snapshot(): EngineSnapshot {
    return {
      timeLeft: this.timeLeft,
      intro: this.intro,
      closing: this.endTimer !== null,
      rating: this.rating,
      coins: this.coins,
      stock: { ...this.stock },
      prep: toView(this.prep),
      oven: toView(this.oven),
      hands: toView(this.hands),
      tickets: SLOT_X.map((_, slot) => {
        const c = this.customers.find((cu) => cu.slot === slot && cu.state !== 'leaving')
        if (!c) return null
        return {
          id: c.id,
          slot,
          order: c.order,
          patience: c.patience / c.maxPatience,
          arriving: c.state === 'entering',
        }
      }),
      queue: this.queue.length,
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

  private say(text: string, tone: ToastTone = 'info') {
    this.toastId += 1
    this.toast = { id: this.toastId, text, tone }
    this.toastTimer = 2.4
  }

  private closeShop() {
    for (const c of this.customers) {
      if (c.state !== 'leaving') this.leave(c, 'neutral')
    }
    this.queue = []
    this.endTimer = 2.5
    this.say('Closing time! The shop is closed for the night.', 'info')
  }

  private penalize(amount: number) {
    this.rating = clampRating(this.rating - amount)
    if (this.rating <= 0 && this.endTimer === null) {
      this.gameOver = true
      this.queue = []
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
    const maxPatience = Math.max(16, 36 - this.day * 3)
    this.customers.push({
      id: this.nextId++,
      slot,
      order: makeOrder(this.day),
      patience: maxPatience,
      maxPatience,
      x: fromLeft ? -12 : VIEW_W + 12,
      exitX: 0,
      state: 'entering',
      mood: 'neutral',
      moodTimer: 0,
      look: Math.floor(Math.random() * CUSTOMER_SPRITES.length),
    })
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
          c.state = 'waiting'
        }
      } else if (c.state === 'waiting') {
        if (this.endTimer !== null) continue
        c.patience -= dt
        if (c.patience <= 0) {
          this.leave(c, 'angry')
          this.walkouts += 1
          this.say('A customer got tired of waiting! -1/2 star', 'bad')
          this.penalize(WALKOUT_PENALTY)
        }
      } else {
        c.moodTimer += dt
        c.x += Math.sign(c.exitX - c.x) * 60 * dt
      }
    }
    this.customers = this.customers.filter((c) => !(c.state === 'leaving' && (c.x < -24 || c.x > VIEW_W + 24)))
  }

  private updateCat(dt: number) {
    this.catMoving = false
    if (this.catPause > 0) {
      this.catPause -= dt
      return
    }
    const next = this.queue[0]
    if (!next) return
    const dx = actionX(next) - this.catX
    if (Math.abs(dx) > 1) {
      this.catX += Math.sign(dx) * Math.min(Math.abs(dx), CAT_SPEED * dt)
      this.catMoving = true
      return
    }
    this.catX = actionX(next)
    this.queue.shift()
    this.perform(next)
    this.catPause = 0.18
  }

  private use(ingredient: Ingredient) {
    if (this.stock[ingredient] <= 0) {
      this.say(`Out of ${INGREDIENT_LABEL[ingredient].toLowerCase()}!`, 'bad')
      return false
    }
    this.stock[ingredient] -= 1
    return true
  }

  private perform(action: GameAction) {
    switch (action.type) {
      case 'dough':
        if (this.prep) return this.say('The prep board already has a pizza.')
        if (!this.use('dough')) return
        this.prep = { sauce: false, cheese: false, toppings: [], bake: 0 }
        return
      case 'sauce':
        if (!this.prep) return this.say('Roll out some dough first!')
        if (this.prep.sauce) return this.say('It already has sauce.')
        if (!this.use('sauce')) return
        this.prep.sauce = true
        return
      case 'cheese':
        if (!this.prep) return this.say('Roll out some dough first!')
        if (this.prep.cheese) return this.say('It already has cheese.')
        if (!this.use('cheese')) return
        this.prep.cheese = true
        return
      case 'topping':
        if (!this.prep) return this.say('Roll out some dough first!')
        if (this.prep.toppings.includes(action.topping))
          return this.say(`It already has ${INGREDIENT_LABEL[action.topping].toLowerCase()}.`)
        if (!this.use(action.topping)) return
        this.prep.toppings.push(action.topping)
        return
      case 'bake':
        if (!this.prep) return this.say('Nothing on the prep board to bake.')
        if (this.oven) return this.say('The oven is full! Take that pizza out first.')
        this.oven = this.prep
        this.prep = null
        return
      case 'takeOut':
        if (!this.oven) return this.say('The oven is empty.')
        if (this.hands) return this.say('Your paws are full! Serve or toss that pizza.')
        this.hands = this.oven
        this.oven = null
        return
      case 'trash':
        if (this.hands) {
          this.hands = null
          return this.say('Tossed the pizza in your paws.')
        }
        if (this.prep) {
          this.prep = null
          return this.say('Tossed the pizza on the prep board.')
        }
        return this.say('Nothing to toss.')
      case 'serve':
        return this.serve(action.slot)
    }
  }

  private serve(slot: number) {
    if (!this.hands) return this.say('Take a pizza out of the oven first.')
    const customer = this.customers.find((c) => c.slot === slot && c.state === 'waiting')
    if (!customer) return this.say('Nobody is waiting at that spot.')
    const pizza = this.hands
    this.hands = null
    const check = pizzaMatches(pizza, customer.order)
    if (check.ok) {
      const pay = 10 + customer.order.toppings.length * 4
      const tip = Math.round((customer.patience / customer.maxPatience) * 6)
      this.coins += pay + tip
      this.served += 1
      this.rating = Math.min(MAX_RATING, clampRating(this.rating + SERVE_BONUS))
      this.leave(customer, 'happy')
      this.say(`Purrfect! +${pay + tip} coins`, 'good')
    } else {
      this.wrong += 1
      this.leave(customer, 'angry')
      this.say(`${check.reason} -1/2 star`, 'bad')
      this.penalize(WRONG_PENALTY)
    }
  }
}
