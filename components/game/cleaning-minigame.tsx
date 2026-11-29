'use client'

import { useEffect, useRef, useState } from 'react'
import { MESS_SPRITES, TABLE_SPRITE } from '@/lib/game/sprites'
import { cn } from '@/lib/utils'
import { PixelButton } from './pixel-button'
import { PixelSprite } from './pixel-sprite'

const DURATION = 20
const TABLES = 12
type Phase = 'ready' | 'playing' | 'done'

interface Mess {
  kind: number
  ttl: number
  max: number
}

interface CleanState {
  time: number
  elapsed: number
  spawnIn: number
  cells: Array<Mess | null>
  cleaned: number
  missed: number
}

function createState(): CleanState {
  return { time: DURATION, elapsed: 0, spawnIn: 0.3, cells: Array(TABLES).fill(null), cleaned: 0, missed: 0 }
}

export function cleanOutcome(score: number) {
  if (score >= 0.8) return { delta: 0.3, label: 'Sparkling! Guests love it. +0.3 stars' }
  if (score >= 0.5) return { delta: 0, label: 'Clean enough. No change to your rating.' }
  return { delta: -0.3, label: 'Still grimy... guests noticed. -0.3 stars' }
}

interface CleaningMinigameProps {
  day: number
  onDone: (ratingDelta: number) => void
}

export function CleaningMinigame({ day, onDone }: CleaningMinigameProps) {
  const stateRef = useRef<CleanState>(createState())
  const [phase, setPhase] = useState<Phase>('ready')
  const [, setFrame] = useState(0)

  useEffect(() => {
    if (phase !== 'playing') return
    const id = window.setInterval(() => {
      const s = stateRef.current
      const dt = 0.1
      s.time = Math.max(0, s.time - dt)
      s.elapsed += dt
      s.cells = s.cells.map((m) => {
        if (!m) return null
        const ttl = m.ttl - dt
        if (ttl <= 0) {
          s.missed += 1
          return null
        }
        return { ...m, ttl }
      })
      s.spawnIn -= dt
      if (s.spawnIn <= 0 && s.time > 0.5) {
        const empty = s.cells.flatMap((m, i) => (m ? [] : [i]))
        if (empty.length > 0) {
          const idx = empty[Math.floor(Math.random() * empty.length)]
          const max = Math.max(1.6, 2.8 - s.elapsed * 0.06)
          s.cells[idx] = { kind: Math.floor(Math.random() * MESS_SPRITES.length), ttl: max, max }
        }
        s.spawnIn = Math.max(0.4, 0.9 - s.elapsed * 0.025)
      }
      if (s.time <= 0) {
        s.missed += s.cells.filter(Boolean).length
        s.cells = Array(TABLES).fill(null)
        setPhase('done')
      }
      setFrame((f) => f + 1)
    }, 100)
    return () => window.clearInterval(id)
  }, [phase])

  const s = stateRef.current
  const total = s.cleaned + s.missed
  const score = total === 0 ? 1 : s.cleaned / total
  const outcome = cleanOutcome(score)

  const clean = (i: number) => {
    if (phase !== 'playing' || !s.cells[i]) return
    s.cells[i] = null
    s.cleaned += 1
    setFrame((f) => f + 1)
  }

  const start = () => {
    stateRef.current = createState()
    setPhase('playing')
  }

  return (
    <div className="flex flex-col gap-4">
      <header className="pixel-panel flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
        <h1 className="font-pixel text-xs text-primary">Night {day} - Clean Up</h1>
        <span className="font-pixel text-[10px] tabular-nums">Time {Math.ceil(s.time)}s</span>
        <span className="text-xl">
          Cleaned {s.cleaned} / Missed {s.missed}
        </span>
      </header>

      <div className="pixel-panel relative p-4">
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4" aria-label="Dining tables">
          {s.cells.map((mess, i) => (
            <li key={i}>
              <button
                type="button"
                onClick={() => clean(i)}
                disabled={phase !== 'playing'}
                aria-label={mess ? `Table ${i + 1} is messy. Clean it.` : `Table ${i + 1} is clean`}
                className={cn(
                  'relative flex aspect-[16/9] w-full items-center justify-center bg-success/25 p-2 transition-transform',
                  mess && 'cursor-pointer hover:-translate-y-0.5',
                )}
              >
                <PixelSprite sprite={TABLE_SPRITE} scale={6} className="h-auto w-full max-w-28" />
                {mess && (
                  <span
                    className={cn('absolute inset-0 flex items-center justify-center', mess.ttl < 0.8 && 'animate-pulse')}
                  >
                    <PixelSprite sprite={MESS_SPRITES[mess.kind]} scale={5} />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        {phase === 'ready' && (
          <div className="absolute inset-0 flex items-center justify-center bg-card-foreground/50 p-4">
            <div className="pixel-panel flex max-w-md flex-col items-center gap-3 p-5 text-center">
              <h2 className="font-pixel text-sm text-primary">Clean Up</h2>
              <p className="text-xl leading-tight">
                Messes keep popping up on the tables! Click them before they set in. Spotless tables earn you a rating
                boost tomorrow, but a grimy dining room costs you stars.
              </p>
              <PixelButton variant="primary" onClick={start} autoFocus>
                Start
              </PixelButton>
            </div>
          </div>
        )}
        {phase === 'done' && (
          <div className="absolute inset-0 flex items-center justify-center bg-card-foreground/50 p-4">
            <div className="pixel-panel flex max-w-md flex-col items-center gap-3 p-5 text-center">
              <h2 className="font-pixel text-sm text-primary">{Math.round(score * 100)}% clean</h2>
              <p className="text-xl leading-tight">{outcome.label}</p>
              <PixelButton variant="primary" onClick={() => onDone(outcome.delta)} autoFocus>
                Next day
              </PixelButton>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
