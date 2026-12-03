export type Topping = 'pepperoni' | 'mushroom' | 'olive' | 'pepper'
export type BaseIngredient = 'dough' | 'sauce' | 'cheese'
export type Ingredient = BaseIngredient | Topping

export const TOPPINGS: Topping[] = ['pepperoni', 'mushroom', 'olive', 'pepper']
export const BASE_INGREDIENTS: BaseIngredient[] = ['dough', 'sauce', 'cheese']
export const INGREDIENTS: Ingredient[] = [...BASE_INGREDIENTS, ...TOPPINGS]

export type Stock = Record<Ingredient, number>

export const INGREDIENT_LABEL: Record<Ingredient, string> = {
  dough: 'Dough',
  sauce: 'Sauce',
  cheese: 'Cheese',
  pepperoni: 'Pepperoni',
  mushroom: 'Mushroom',
  olive: 'Olive',
  pepper: 'Pepper',
}

export const STARTING_STOCK: Stock = {
  dough: 8,
  sauce: 8,
  cheese: 8,
  pepperoni: 5,
  mushroom: 5,
  olive: 5,
  pepper: 5,
}

export const MAX_RATING = 5
export const START_RATING = 3
export const DAY_LENGTH = 80
export const MAX_DAYS = 3
export const BAKE_TIME = 7
export const BURN_TIME = 18

export function emptyStock(): Stock {
  return { dough: 0, sauce: 0, cheese: 0, pepperoni: 0, mushroom: 0, olive: 0, pepper: 0 }
}

export function addStock(a: Stock, b: Stock): Stock {
  const out = emptyStock()
  for (const k of INGREDIENTS) out[k] = a[k] + b[k]
  return out
}

export interface Pizza {
  sauce: boolean
  cheese: boolean
  toppings: Topping[]
  bake: number
}

export type BakeState = 'raw' | 'cooked' | 'burnt'

export function getBakeState(bake: number): BakeState {
  if (bake < BAKE_TIME) return 'raw'
  if (bake < BURN_TIME) return 'cooked'
  return 'burnt'
}

export interface Order {
  toppings: Topping[]
}

export function orderName(order: Order): string {
  if (order.toppings.length === 0) return 'Cheese'
  return order.toppings.map((t) => INGREDIENT_LABEL[t]).join(' + ')
}

export function pizzaMatches(pizza: Pizza, order: Order): { ok: boolean; reason: string } {
  const state = getBakeState(pizza.bake)
  if (state === 'burnt') return { ok: false, reason: 'That pizza is burnt!' }
  if (state === 'raw') return { ok: false, reason: 'That pizza is still raw!' }
  if (!pizza.sauce) return { ok: false, reason: 'Missing sauce!' }
  if (!pizza.cheese) return { ok: false, reason: 'Missing cheese!' }
  const want = [...order.toppings].sort().join()
  const have = [...pizza.toppings].sort().join()
  if (want !== have) return { ok: false, reason: 'Wrong toppings!' }
  return { ok: true, reason: '' }
}

export interface DayResult {
  day: number
  served: number
  wrong: number
  walkouts: number
  coinsEarned: number
  ratingStart: number
  ratingEnd: number
  stock: Stock
  gameOver: boolean
}

export function clampRating(value: number) {
  return Math.max(0, Math.min(MAX_RATING, Math.round(value * 100) / 100))
}
