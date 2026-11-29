'use client'

import { useState } from 'react'
import {
  START_RATING,
  STARTING_STOCK,
  addStock,
  clampRating,
  type DayResult,
  type Stock,
} from '@/lib/game/types'
import { CleaningMinigame } from './cleaning-minigame'
import { DaySummary, GameOver } from './day-summary'
import { RestaurantDay } from './restaurant-day'
import { RestockMinigame } from './restock-minigame'
import { TitleScreen } from './title-screen'

type Phase = 'title' | 'day' | 'summary' | 'restock' | 'clean' | 'gameover'

interface GameState {
  day: number
  rating: number
  coins: number
  stock: Stock
  served: number
  lastDay: DayResult | null
}

function newGame(): GameState {
  return { day: 1, rating: START_RATING, coins: 0, stock: { ...STARTING_STOCK }, served: 0, lastDay: null }
}

export function GameRoot() {
  const [phase, setPhase] = useState<Phase>('title')
  const [game, setGame] = useState<GameState>(newGame)

  const handleDayEnd = (result: DayResult) => {
    setGame((g) => ({
      ...g,
      rating: result.ratingEnd,
      coins: g.coins + result.coinsEarned,
      stock: result.stock,
      served: g.served + result.served,
      lastDay: result,
    }))
    setPhase(result.gameOver ? 'gameover' : 'summary')
  }

  const handleRestock = (gained: Stock) => {
    setGame((g) => ({ ...g, stock: addStock(g.stock, gained) }))
    setPhase('clean')
  }

  const handleClean = (delta: number) => {
    const rating = clampRating(game.rating + delta)
    if (rating <= 0) {
      setGame((g) => ({ ...g, rating }))
      setPhase('gameover')
      return
    }
    setGame((g) => ({ ...g, rating, day: g.day + 1 }))
    setPhase('day')
  }

  const restart = () => {
    setGame(newGame())
    setPhase('day')
  }

  return (
    <main className="min-h-dvh px-4 py-6">
      <div className="mx-auto max-w-5xl">
        {phase === 'title' && <TitleScreen onStart={() => setPhase('day')} />}
        {phase === 'day' && (
          <RestaurantDay key={game.day} day={game.day} rating={game.rating} stock={game.stock} onEnd={handleDayEnd} />
        )}
        {phase === 'summary' && game.lastDay && (
          <DaySummary result={game.lastDay} onContinue={() => setPhase('restock')} />
        )}
        {phase === 'restock' && <RestockMinigame day={game.day} stock={game.stock} onDone={handleRestock} />}
        {phase === 'clean' && <CleaningMinigame day={game.day} onDone={handleClean} />}
        {phase === 'gameover' && (
          <GameOver dayReached={game.day} served={game.served} coins={game.coins} onRestart={restart} />
        )}
      </div>
    </main>
  )
}
