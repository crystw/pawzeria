import { COIN_SPRITE } from '@/lib/game/sprites'
import { DAY_LENGTH } from '@/lib/game/types'
import { PixelSprite, StarRating } from './pixel-sprite'

interface DayHudProps {
  day: number
  timeLeft: number
  rating: number
  coins: number
}

export function DayHud({ day, timeLeft, rating, coins }: DayHudProps) {
  const frac = Math.max(0, timeLeft / DAY_LENGTH)
  const low = rating <= 1.5
  return (
    <header className="pixel-panel flex flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3">
      <h1 className="font-pixel text-xs text-primary">Day {day}</h1>
      <div className="flex min-w-40 flex-1 items-center gap-3">
        <span className="font-pixel text-[10px]">Time</span>
        <div
          className="h-3 flex-1 bg-card-foreground/15"
          role="progressbar"
          aria-label="Time left in the day"
          aria-valuemin={0}
          aria-valuemax={DAY_LENGTH}
          aria-valuenow={Math.ceil(timeLeft)}
        >
          <div className="h-full bg-accent" style={{ width: `${frac * 100}%` }} />
        </div>
        <span className="w-8 text-right font-pixel text-[10px] tabular-nums">{Math.ceil(timeLeft)}s</span>
      </div>
      <div className={low ? 'animate-pulse' : undefined}>
        <StarRating value={rating} />
      </div>
      <div className="flex items-center gap-2">
        <PixelSprite sprite={COIN_SPRITE} scale={3} label="Coins" />
        <span className="font-pixel text-xs tabular-nums">{coins}</span>
      </div>
    </header>
  )
}
