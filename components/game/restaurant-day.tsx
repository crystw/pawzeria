'use client'

import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { drawRestaurant } from '@/lib/game/render-restaurant'
import { RestaurantEngine, VIEW_H, VIEW_W, type MoveInput } from '@/lib/game/restaurant-engine'
import { playSfx } from '@/lib/game/sfx'
import type { DayResult, Stock } from '@/lib/game/types'
import { cn } from '@/lib/utils'
import { DayHud } from './day-hud'
import { KitchenStatus } from './kitchen-status'
import { OrderTickets } from './order-tickets'
import { TouchControls } from './touch-controls'

const MOVE_KEYS: Record<string, keyof MoveInput> = {
  w: 'up',
  arrowup: 'up',
  s: 'down',
  arrowdown: 'down',
  a: 'left',
  arrowleft: 'left',
  d: 'right',
  arrowright: 'right',
}

const INTERACT_KEYS = new Set(['e', ' ', 'enter'])

interface RestaurantDayProps {
  day: number
  rating: number
  stock: Stock
  onEnd: (result: DayResult) => void
}

export function RestaurantDay({ day, rating, stock, onEnd }: RestaurantDayProps) {
  const [engine] = useState(() => {
    const e = new RestaurantEngine(day, rating, stock)
    e.onSfx = playSfx
    return e
  })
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
    const isTyping = (target: EventTarget | null) =>
      target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))

    const onDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return
      const key = event.key.toLowerCase()
      const dir = MOVE_KEYS[key]
      if (dir) {
        event.preventDefault()
        engine.input[dir] = true
        return
      }
      if (INTERACT_KEYS.has(key)) {
        event.preventDefault()
        if (event.repeat) return
        engine.interact()
        setSnap(engine.snapshot())
      }
    }
    const onUp = (event: KeyboardEvent) => {
      const dir = MOVE_KEYS[event.key.toLowerCase()]
      if (dir) engine.input[dir] = false
    }
    const clear = () => {
      engine.input = { up: false, down: false, left: false, right: false }
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', clear)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', clear)
    }
  }, [engine])

  const setDir = (dir: keyof MoveInput, pressed: boolean) => {
    engine.input[dir] = pressed
  }

  const interact = () => {
    engine.interact()
    setSnap(engine.snapshot())
  }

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
          aria-label={
            snap.room === 'front'
              ? 'The front of the shop: the cat chef behind the counter with customers waiting on the other side'
              : 'The kitchen: ingredient bins, two ovens, a prep table and a trash can'
          }
        />
        <div className="pointer-events-none absolute left-3 top-3 bg-card-foreground/80 px-2 py-1 font-pixel text-[8px] text-accent sm:text-[10px]">
          {snap.room === 'front' ? 'Front counter' : 'Kitchen'}
        </div>
        {snap.prompt && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
            <p className="bg-card-foreground/85 px-3 py-1 text-xl leading-none text-card sm:text-2xl">
              <kbd className="mr-2 bg-card px-1.5 py-0.5 font-pixel text-[10px] text-card-foreground">E</kbd>
              {snap.prompt}
            </p>
          </div>
        )}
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

      <TouchControls onDir={setDir} onInteract={interact} />

      <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
        <OrderTickets tickets={snap.tickets} />
        <KitchenStatus snap={snap} />
      </div>
    </div>
  )
}
