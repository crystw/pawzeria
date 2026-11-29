'use client'

import { useEffect, useRef, useState } from 'react'
import { CAT_SPRITE, ITEM_SPRITES, drawSprite } from '@/lib/game/sprites'
import {
  BASE_INGREDIENTS,
  INGREDIENTS,
  INGREDIENT_LABEL,
  TOPPINGS,
  emptyStock,
  type Ingredient,
  type Stock,
} from '@/lib/game/types'
import { PixelButton } from './pixel-button'
import { IngredientIcon } from './pixel-sprite'

const W = 320
const H = 180
const DURATION = 30
const GROUND_Y = 164
const BASKET_TOP = 136
const BASKET_HALF = 15
const UNITS_PER_CATCH = 2

type ItemKind = Ingredient | 'rotten'
type Phase = 'ready' | 'playing' | 'done'

interface FallingItem {
  x: number
  y: number
  vy: number
  kind: ItemKind
}

interface Splat {
  x: number
  kind: ItemKind
  life: number
}

interface Popup {
  x: number
  y: number
  text: string
  color: string
  life: number
}

interface RestockState {
  items: FallingItem[]
  splats: Splat[]
  popups: Popup[]
  basketX: number
  targetX: number | null
  left: boolean
  right: boolean
  time: number
  spawnIn: number
  gained: Stock
  caught: number
  missed: number
  rotten: number
}

function createState(): RestockState {
  return {
    items: [],
    splats: [],
    popups: [],
    basketX: W / 2,
    targetX: null,
    left: false,
    right: false,
    time: DURATION,
    spawnIn: 0.4,
    gained: emptyStock(),
    caught: 0,
    missed: 0,
    rotten: 0,
  }
}

function pickKind(stock: Stock): ItemKind {
  const entries: Array<[ItemKind, number]> = [
    ...BASE_INGREDIENTS.map((k): [ItemKind, number] => [k, stock[k] <= 4 ? 3 : 2.2]),
    ...TOPPINGS.map((k): [ItemKind, number] => [k, stock[k] <= 3 ? 1.4 : 1]),
    ['rotten', 1.1],
  ]
  const total = entries.reduce((s, [, w]) => s + w, 0)
  let roll = Math.random() * total
  for (const [kind, weight] of entries) {
    roll -= weight
    if (roll <= 0) return kind
  }
  return 'dough'
}

const SPLAT_COLOR: Record<ItemKind, string> = {
  dough: '#f1d7a0',
  sauce: '#d8432c',
  cheese: '#f6c945',
  pepperoni: '#c8362b',
  mushroom: '#a8714a',
  olive: '#2f2f35',
  pepper: '#3e9b3a',
  rotten: '#7fbf3f',
}

function update(s: RestockState, dt: number, stock: Stock) {
  s.time = Math.max(0, s.time - dt)
  const progress = 1 - s.time / DURATION

  if (s.left || s.right) {
    s.targetX = null
    s.basketX += (s.right ? 1 : 0) * 190 * dt - (s.left ? 1 : 0) * 190 * dt
  } else if (s.targetX !== null) {
    const dx = s.targetX - s.basketX
    s.basketX += Math.sign(dx) * Math.min(Math.abs(dx), 240 * dt)
  }
  s.basketX = Math.max(BASKET_HALF, Math.min(W - BASKET_HALF, s.basketX))

  s.spawnIn -= dt
  if (s.spawnIn <= 0 && s.time > 0.8) {
    s.items.push({
      x: 8 + Math.random() * (W - 24),
      y: -10,
      vy: 45 + progress * 55 + Math.random() * 20,
      kind: pickKind(stock),
    })
    s.spawnIn = 0.55 - progress * 0.2
  }

  for (const item of s.items) item.y += item.vy * dt
  const remaining: FallingItem[] = []
  for (const item of s.items) {
    const cx = item.x + 4
    const bottom = item.y + 8
    if (bottom >= BASKET_TOP && item.y <= BASKET_TOP + 8 && Math.abs(cx - s.basketX) <= BASKET_HALF + 1) {
      if (item.kind === 'rotten') {
        s.rotten += 1
        const owned = INGREDIENTS.filter((k) => s.gained[k] > 0)
        if (owned.length > 0) {
          const lost = owned[Math.floor(Math.random() * owned.length)]
          s.gained[lost] = Math.max(0, s.gained[lost] - 3)
          s.popups.push({ x: s.basketX, y: BASKET_TOP - 6, text: 'YUCK!', color: '#7fbf3f', life: 0.8 })
        } else {
          s.popups.push({ x: s.basketX, y: BASKET_TOP - 6, text: 'YUCK!', color: '#7fbf3f', life: 0.8 })
        }
      } else {
        s.gained[item.kind] += UNITS_PER_CATCH
        s.caught += 1
        s.popups.push({ x: s.basketX, y: BASKET_TOP - 6, text: `+${UNITS_PER_CATCH}`, color: '#fff4e0', life: 0.6 })
      }
      continue
    }
    if (bottom >= GROUND_Y) {
      if (item.kind !== 'rotten') s.missed += 1
      s.splats.push({ x: cx, kind: item.kind, life: 0.7 })
      continue
    }
    remaining.push(item)
  }
  s.items = remaining

  for (const sp of s.splats) sp.life -= dt
  s.splats = s.splats.filter((sp) => sp.life > 0)
  for (const p of s.popups) {
    p.life -= dt
    p.y -= 18 * dt
  }
  s.popups = s.popups.filter((p) => p.life > 0)
}

const SKY_BANDS = ['#2d2347', '#3b2d5a', '#4f3a6c', '#7a4a7a', '#b8607a', '#e88a6f', '#f5b971']

function draw(ctx: CanvasRenderingContext2D, s: RestockState, t: number, font: string) {
  ctx.imageSmoothingEnabled = false
  const band = Math.ceil(GROUND_Y / SKY_BANDS.length)
  SKY_BANDS.forEach((color, i) => {
    ctx.fillStyle = color
    ctx.fillRect(0, i * band, W, band)
  })
  ctx.fillStyle = '#fff4e0'
  for (let i = 0; i < 18; i++) {
    const x = (i * 53) % W
    const y = (i * 29) % 60
    if ((Math.floor(t * 2) + i) % 5 !== 0) ctx.fillRect(x, y, 1, 1)
  }
  ctx.fillStyle = '#f6d27a'
  ctx.fillRect(250, 112, 20, 20)

  ctx.fillStyle = '#3a2b46'
  for (let x = 0; x < W; x++) {
    const h = 18 + Math.round(Math.sin(x / 23) * 6 + Math.sin(x / 9) * 2)
    ctx.fillRect(x, GROUND_Y - h, 1, h)
  }

  ctx.fillStyle = '#4f8a3c'
  ctx.fillRect(0, GROUND_Y, W, 4)
  ctx.fillStyle = '#6b4a2a'
  ctx.fillRect(0, GROUND_Y + 4, W, H - GROUND_Y - 4)
  ctx.fillStyle = '#5a3d22'
  for (let x = 4; x < W; x += 11) ctx.fillRect(x, GROUND_Y + 8 + (x % 3) * 2, 2, 1)

  for (const sp of s.splats) {
    ctx.globalAlpha = Math.min(1, sp.life * 2)
    ctx.fillStyle = SPLAT_COLOR[sp.kind]
    ctx.fillRect(sp.x - 5, GROUND_Y - 1, 10, 2)
    ctx.fillRect(sp.x - 3, GROUND_Y - 2, 6, 1)
    ctx.fillRect(sp.x - 7, GROUND_Y - 3, 1, 1)
    ctx.fillRect(sp.x + 6, GROUND_Y - 4, 1, 1)
  }
  ctx.globalAlpha = 1

  for (const item of s.items) drawSprite(ctx, ITEM_SPRITES[item.kind], Math.round(item.x), Math.round(item.y))

  const bx = Math.round(s.basketX)
  ctx.fillStyle = 'rgba(0,0,0,0.25)'
  ctx.fillRect(bx - 6, GROUND_Y - 1, 12, 2)
  drawSprite(ctx, CAT_SPRITE, bx - 8, GROUND_Y - 19)
  ctx.fillStyle = '#c9935a'
  ctx.fillRect(bx - BASKET_HALF, BASKET_TOP, BASKET_HALF * 2, 2)
  ctx.fillStyle = '#a0703c'
  ctx.fillRect(bx - BASKET_HALF + 1, BASKET_TOP + 2, BASKET_HALF * 2 - 2, 7)
  ctx.fillStyle = '#7a5028'
  for (let x = bx - BASKET_HALF + 3; x < bx + BASKET_HALF - 1; x += 4) ctx.fillRect(x, BASKET_TOP + 2, 1, 7)
  ctx.fillRect(bx - BASKET_HALF + 1, BASKET_TOP + 5, BASKET_HALF * 2 - 2, 1)
  ctx.fillRect(bx - 5, BASKET_TOP + 9, 2, 4)
  ctx.fillRect(bx + 3, BASKET_TOP + 9, 2, 4)

  ctx.font = `8px ${font}`
  ctx.textBaseline = 'top'
  ctx.textAlign = 'center'
  for (const p of s.popups) {
    ctx.fillStyle = '#2a1a1f'
    ctx.fillText(p.text, p.x + 1, p.y + 1)
    ctx.fillStyle = p.color
    ctx.fillText(p.text, p.x, p.y)
  }
  ctx.textAlign = 'left'
}

interface Hud {
  time: number
  gained: Stock
  caught: number
  missed: number
  rotten: number
}

function hudFrom(s: RestockState): Hud {
  return { time: s.time, gained: { ...s.gained }, caught: s.caught, missed: s.missed, rotten: s.rotten }
}

interface RestockMinigameProps {
  day: number
  stock: Stock
  onDone: (gained: Stock) => void
}

export function RestockMinigame({ day, stock, onDone }: RestockMinigameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef<RestockState>(createState())
  const phaseRef = useRef<Phase>('ready')
  const [phase, setPhase] = useState<Phase>('ready')
  const [hud, setHud] = useState<Hud>(() => hudFrom(stateRef.current))

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-press-start').trim() || 'monospace'
    let raf = 0
    let last = performance.now()
    let lastHud = 0
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = stateRef.current
      if (phaseRef.current === 'playing') {
        update(s, dt, stock)
        if (s.time <= 0 && s.items.length === 0) {
          phaseRef.current = 'done'
          setPhase('done')
          setHud(hudFrom(s))
        } else if (s.time <= 0) {
          s.items = []
        }
      }
      draw(ctx, s, now / 1000, font)
      if (phaseRef.current === 'playing' && now - lastHud > 100) {
        lastHud = now
        setHud(hudFrom(s))
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [stock])

  useEffect(() => {
    const set = (event: KeyboardEvent, down: boolean) => {
      const key = event.key.toLowerCase()
      const s = stateRef.current
      if (key === 'arrowleft' || key === 'a') {
        s.left = down
        event.preventDefault()
      } else if (key === 'arrowright' || key === 'd') {
        s.right = down
        event.preventDefault()
      }
    }
    const down = (e: KeyboardEvent) => set(e, true)
    const up = (e: KeyboardEvent) => set(e, false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  const pointTo = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    stateRef.current.targetX = ((event.clientX - rect.left) / rect.width) * W
  }

  const start = () => {
    stateRef.current = createState()
    phaseRef.current = 'playing'
    setHud(hudFrom(stateRef.current))
    setPhase('playing')
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="pixel-panel flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <h1 className="font-pixel text-xs text-primary">Night {day} - Restock Run</h1>
        <span className="font-pixel text-[10px] tabular-nums">Time {Math.ceil(hud.time)}s</span>
        <ul className="flex flex-wrap items-center gap-3" aria-label="Ingredients caught">
          {INGREDIENTS.map((k) => (
            <li key={k} className="flex items-center gap-1 text-xl leading-none">
              <IngredientIcon ingredient={k} scale={2} />
              <span className="sr-only">{INGREDIENT_LABEL[k]}</span>+{hud.gained[k]}
            </li>
          ))}
        </ul>
      </header>

      <div className="pixel-panel relative bg-card-foreground p-1">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          onPointerMove={pointTo}
          onPointerDown={pointTo}
          className="block h-auto w-full touch-none [image-rendering:pixelated]"
          role="img"
          aria-label="Ingredients falling from the night sky while the cat chef catches them in a basket"
        />
        {phase === 'ready' && (
          <div className="absolute inset-0 flex items-center justify-center bg-card-foreground/50 p-4">
            <div className="pixel-panel flex max-w-md flex-col items-center gap-3 p-5 text-center">
              <h2 className="font-pixel text-sm text-primary">Restock Run</h2>
              <p className="text-xl leading-tight">
                Ingredients are falling from the sky! Catch them in your basket before they hit the ground. Each catch
                restocks {UNITS_PER_CATCH} units. Avoid the stinky fish bones - they spoil part of your haul.
              </p>
              <p className="text-lg leading-tight text-muted-foreground">
                Move with the arrow keys or A / D, or point and drag on the game.
              </p>
              <PixelButton variant="primary" onClick={start} autoFocus>
                Start
              </PixelButton>
            </div>
          </div>
        )}
        {phase === 'done' && (
          <div className="absolute inset-0 flex items-center justify-center overflow-y-auto bg-card-foreground/50 p-4">
            <div className="pixel-panel flex max-w-md flex-col items-center gap-3 p-5 text-center">
              <h2 className="font-pixel text-sm text-primary">Haul complete!</h2>
              <p className="text-xl leading-tight">
                Caught {hud.caught}, dropped {hud.missed}
                {hud.rotten > 0 ? `, ${hud.rotten} stinky` : ''}.
              </p>
              <ul className="grid grid-cols-2 gap-x-6 gap-y-1 text-xl sm:grid-cols-3">
                {INGREDIENTS.map((k) => (
                  <li key={k} className="flex items-center gap-2">
                    <IngredientIcon ingredient={k} scale={2} />
                    {INGREDIENT_LABEL[k]} +{hud.gained[k]}
                  </li>
                ))}
              </ul>
              <PixelButton variant="primary" onClick={() => onDone(hud.gained)} autoFocus>
                Stock the pantry
              </PixelButton>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
