'use client'

import { useEffect, useRef, useState } from 'react'
import {
  MAX_DAYS,
  START_RATING,
  STARTING_STOCK,
  addStock,
  clampRating,
  type DayResult,
  type Stock,
} from '@/lib/game/types'
import { preloadSfx, setSfxMuted } from '@/lib/game/sfx'
import { CleaningMinigame } from './cleaning-minigame'
import { DaySummary, GameComplete, GameOver } from './day-summary'
import { PixelButton } from './pixel-button'
import { RestaurantDay } from './restaurant-day'
import { RestockMinigame } from './restock-minigame'
import { TitleScreen } from './title-screen'

type Phase = 'title' | 'day' | 'summary' | 'restock' | 'clean' | 'gameover' | 'complete'

const MUSIC_SRC = '/audio/restaurant-jazz.mp3'
const MUSIC_VOLUME = 0.35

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
  const [muted, setMuted] = useState(false)
  const audioRef = useRef<HTMLAudioElement>(null)

  useEffect(() => {
    preloadSfx()
  }, [])

  // The sound toggle mutes the sound effects as well as the music.
  useEffect(() => {
    setSfxMuted(muted)
  }, [muted])

  // Browsers block audio until the player interacts, so try to start the music on the
  // first click or key press and stop listening once it is actually playing.
  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.volume = MUSIC_VOLUME
    const tryPlay = () => {
      audio
        .play()
        .then(() => {
          window.removeEventListener('click', tryPlay)
          window.removeEventListener('keydown', tryPlay)
          window.removeEventListener('touchend', tryPlay)
        })
        .catch(() => {})
    }
    window.addEventListener('click', tryPlay)
    window.addEventListener('keydown', tryPlay)
    window.addEventListener('touchend', tryPlay)
    return () => {
      window.removeEventListener('click', tryPlay)
      window.removeEventListener('keydown', tryPlay)
      window.removeEventListener('touchend', tryPlay)
    }
  }, [])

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

  const handleSummaryContinue = () => {
    setPhase(game.day >= MAX_DAYS ? 'complete' : 'restock')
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
          <DaySummary
            result={game.lastDay}
            onContinue={handleSummaryContinue}
            isFinalDay={game.day >= MAX_DAYS}
          />
        )}
        {phase === 'restock' && <RestockMinigame day={game.day} stock={game.stock} onDone={handleRestock} />}
        {phase === 'clean' && <CleaningMinigame day={game.day} onDone={handleClean} />}
        {phase === 'gameover' && (
          <GameOver dayReached={game.day} served={game.served} coins={game.coins} onRestart={restart} />
        )}
        {phase === 'complete' && (
          <GameComplete
            days={MAX_DAYS}
            rating={game.rating}
            served={game.served}
            coins={game.coins}
            onRestart={restart}
          />
        )}
      </div>

      <audio ref={audioRef} src={MUSIC_SRC} loop preload="auto" muted={muted} />
      <PixelButton
        variant="dark"
        onClick={(e) => {
          setMuted((m) => !m)
          // Drop focus so Space/Enter during play do not toggle the music by accident.
          e.currentTarget.blur()
        }}
        aria-pressed={muted}
        aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
        className="fixed right-3 bottom-3 z-50"
      >
        Sound: {muted ? 'Off' : 'On'}
      </PixelButton>
    </main>
  )
}
