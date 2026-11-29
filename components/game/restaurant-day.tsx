'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { drawRestaurant } from '@/lib/game/render-restaurant'
import { RestaurantEngine, VIEW_H, VIEW_W, type GameAction } from '@/lib/game/restaurant-engine'
import type { DayResult, Stock } from '@/lib/game/types'
import { cn } from '@/lib/utils'
import { DayHud } from './day-hud'
import { KitchenControls } from './kitchen-controls'
import { OrderTickets } from './order-tickets'

const HOTKEYS: Record<string, GameAction> = {
  d: { type: 'dough' },
  s: { type: 'sauce' },
  c: { type: 'cheese' },
  '1': { type: 'topping', topping: 'pepperoni' },
  '2': { type: 'topping', topping: 'mushroom' },
  '3': { type: 'topping', topping: 'olive' },
  '4': { type: 'topping', topping: 'pepper' },
  b: { type: 'bake' },
  t: { type: 'takeOut' },
  q: { type: 'serve', slot: 0 },
  w: { type: 'serve', slot: 1 },
  e: { type: 'serve', slot: 2 },
  x: { type: 'trash' },
}

interface RestaurantDayProps {
  day: number
  rating: number
  stock: Stock
  onEnd: (result: DayResult) => void
}

export function RestaurantDay({ day, rating, stock, onEnd }: RestaurantDayProps) {
  const [engine] = useState(() => new RestaurantEngine(day, rating, stock))
  const [snap, setSnap] = useState(() => engine.snapshot())
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const endedRef = useRef(false)

  const finish = useEffectEvent(() => onEnd(engine.result()))

  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const font = getComputedStyle(document.documentElement).getPropertyValue('--font-press-start').trim() || 'monospace'
    let raf = 0
    let last = performance.now()
    let lastSnap = 0
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      engine.update(dt)
      drawRestaurant(ctx, engine, now / 1000, font)
      if (now - lastSnap > 100) {
        lastSnap = now
        setSnap(engine.snapshot())
      }
      if (engine.finished && !endedRef.current) {
        endedRef.current = true
        finish()
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [engine])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || event.metaKey || event.ctrlKey || event.altKey) return
      const action = HOTKEYS[event.key.toLowerCase()]
      if (!action) return
      event.preventDefault()
      engine.enqueue(action)
      setSnap(engine.snapshot())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [engine])

  const act = (action: GameAction) => {
    engine.enqueue(action)
    setSnap(engine.snapshot())
  }

  const locked = snap.closing

  return (
    <div className="flex flex-col gap-4">
      <DayHud day={day} timeLeft={snap.timeLeft} rating={snap.rating} coins={snap.coins} />

      <div className="pixel-panel relative bg-card-foreground p-1">
        <canvas
          ref={canvasRef}
          width={VIEW_W}
          height={VIEW_H}
          className="block h-auto w-full [image-rendering:pixelated]"
          role="img"
          aria-label="The cat chef's pizza restaurant: kitchen with prep board, toppings shelf and oven, with customers waiting at the counter"
        />
        {snap.intro > 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <p className="pixel-panel px-6 py-4 text-center font-pixel text-sm text-primary">
              Day {day}
              <span className="mt-2 block text-[10px] text-card-foreground">Open for business!</span>
            </p>
          </div>
        )}
      </div>

      <div aria-live="polite" className="min-h-11">
        {snap.toast && (
          <p
            key={snap.toast.id}
            className={cn(
              'pixel-panel px-4 py-2 text-center text-2xl leading-tight',
              snap.toast.tone === 'good' && 'text-success',
              snap.toast.tone === 'bad' && 'text-primary',
            )}
          >
            {snap.toast.text}
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.35fr]">
        <OrderTickets tickets={snap.tickets} holdingPizza={snap.hands !== null} disabled={locked} onAction={act} />
        <KitchenControls snap={snap} disabled={locked} onAction={act} />
      </div>
    </div>
  )
}
