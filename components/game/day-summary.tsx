'use client'

import { useEffect } from 'react'
import { playSfx } from '@/lib/game/sfx'
import { CAT_SPRITE, COIN_SPRITE } from '@/lib/game/sprites'
import { INGREDIENTS, INGREDIENT_LABEL, type DayResult } from '@/lib/game/types'
import { cn } from '@/lib/utils'
import { PixelButton } from './pixel-button'
import { IngredientIcon, PixelSprite, StarRating } from './pixel-sprite'

export function DaySummary({
  result,
  onContinue,
  isFinalDay = false,
}: {
  result: DayResult
  onContinue: () => void
  isFinalDay?: boolean
}) {
  useEffect(() => {
    playSfx('unlock')
  }, [])

  const delta = result.ratingEnd - result.ratingStart
  const low = INGREDIENTS.filter((k) => result.stock[k] <= 3)
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6 py-6">
      <section className="pixel-panel flex flex-col gap-5 p-6">
        <h1 className="font-pixel text-sm text-primary">Day {result.day} complete!</h1>
        <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-2xl leading-tight sm:grid-cols-4">
          <div>
            <dt className="text-lg text-muted-foreground">Served</dt>
            <dd>{result.served}</dd>
          </div>
          <div>
            <dt className="text-lg text-muted-foreground">Wrong orders</dt>
            <dd>{result.wrong}</dd>
          </div>
          <div>
            <dt className="text-lg text-muted-foreground">Walkouts</dt>
            <dd>{result.walkouts}</dd>
          </div>
          <div>
            <dt className="text-lg text-muted-foreground">Coins earned</dt>
            <dd className="flex items-center gap-2">
              <PixelSprite sprite={COIN_SPRITE} scale={3} />
              {result.coinsEarned}
            </dd>
          </div>
        </dl>
        <div className="flex flex-wrap items-center gap-4">
          <StarRating value={result.ratingEnd} scale={4} />
          <span className={cn('text-2xl', delta >= 0 ? 'text-success' : 'text-primary')}>
            {delta >= 0 ? '+' : ''}
            {delta.toFixed(2)} stars today
          </span>
        </div>
      </section>

      <section aria-labelledby="pantry-heading" className="pixel-panel flex flex-col gap-3 p-6">
        <h2 id="pantry-heading" className="font-pixel text-xs">
          Pantry
        </h2>
        <ul className="grid grid-cols-2 gap-2 text-xl sm:grid-cols-4">
          {INGREDIENTS.map((k) => (
            <li key={k} className={cn('flex items-center gap-2', result.stock[k] <= 3 && 'text-primary')}>
              <IngredientIcon ingredient={k} />
              {INGREDIENT_LABEL[k]} x{result.stock[k]}
            </li>
          ))}
        </ul>
        {!isFinalDay && low.length > 0 && (
          <p className="text-xl leading-tight text-primary">Running low! Make tonight&apos;s restock run count.</p>
        )}
      </section>

      <PixelButton variant="primary" onClick={onContinue} className="self-center px-6 py-4 text-xs" autoFocus>
        {isFinalDay ? 'See how you did' : 'Start restock run'}
      </PixelButton>
    </div>
  )
}

interface GameCompleteProps {
  days: number
  rating: number
  served: number
  coins: number
  onRestart: () => void
}

export function GameComplete({ days, rating, served, coins, onRestart }: GameCompleteProps) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 py-10 text-center">
      <PixelSprite sprite={CAT_SPRITE} scale={7} label="A happy cat chef" />
      <h1 className="font-pixel text-2xl leading-tight text-accent">You did it!</h1>
      <section className="pixel-panel flex w-full flex-col gap-4 p-6">
        <p className="text-2xl leading-tight">
          You kept the Pawzzeria open for {days} days. The customers are purring!
        </p>
        <div className="flex justify-center">
          <StarRating value={rating} scale={4} />
        </div>
        <dl className="grid grid-cols-3 gap-4 text-2xl">
          <div>
            <dt className="text-lg text-muted-foreground">Days</dt>
            <dd>{days}</dd>
          </div>
          <div>
            <dt className="text-lg text-muted-foreground">Pizzas served</dt>
            <dd>{served}</dd>
          </div>
          <div>
            <dt className="text-lg text-muted-foreground">Coins</dt>
            <dd>{coins}</dd>
          </div>
        </dl>
      </section>
      <PixelButton variant="primary" onClick={onRestart} className="px-6 py-4 text-xs" autoFocus>
        Play again
      </PixelButton>
    </div>
  )
}

interface GameOverProps {
  dayReached: number
  served: number
  coins: number
  onRestart: () => void
}

export function GameOver({ dayReached, served, coins, onRestart }: GameOverProps) {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-6 py-10 text-center">
      <PixelSprite sprite={CAT_SPRITE} scale={7} className="opacity-60 grayscale" label="A sad cat chef" />
      <h1 className="font-pixel text-2xl leading-tight text-primary">Closed</h1>
      <section className="pixel-panel flex w-full flex-col gap-3 p-6">
        <p className="text-2xl leading-tight">
          Your star rating dropped to zero and the Pawzzeria had to shut its doors.
        </p>
        <dl className="grid grid-cols-3 gap-4 text-2xl">
          <div>
            <dt className="text-lg text-muted-foreground">Reached</dt>
            <dd>Day {dayReached}</dd>
          </div>
          <div>
            <dt className="text-lg text-muted-foreground">Pizzas served</dt>
            <dd>{served}</dd>
          </div>
          <div>
            <dt className="text-lg text-muted-foreground">Coins</dt>
            <dd>{coins}</dd>
          </div>
        </dl>
      </section>
      <PixelButton variant="primary" onClick={onRestart} className="px-6 py-4 text-xs" autoFocus>
        Try again
      </PixelButton>
    </div>
  )
}
