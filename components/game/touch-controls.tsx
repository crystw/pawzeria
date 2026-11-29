'use client'

import type { PointerEvent } from 'react'
import type { MoveInput } from '@/lib/game/restaurant-engine'
import { PixelButton } from './pixel-button'

interface TouchControlsProps {
  onDir: (dir: keyof MoveInput, pressed: boolean) => void
  onInteract: () => void
}

const PAD: Array<{ dir: keyof MoveInput; label: string; glyph: string; area: string }> = [
  { dir: 'up', label: 'Move up', glyph: '^', area: 'col-start-2 row-start-1' },
  { dir: 'left', label: 'Move left', glyph: '<', area: 'col-start-1 row-start-2' },
  { dir: 'right', label: 'Move right', glyph: '>', area: 'col-start-3 row-start-2' },
  { dir: 'down', label: 'Move down', glyph: 'v', area: 'col-start-2 row-start-3' },
]

export function TouchControls({ onDir, onInteract }: TouchControlsProps) {
  const hold = (dir: keyof MoveInput, pressed: boolean) => (event: PointerEvent<HTMLButtonElement>) => {
    event.preventDefault()
    if (pressed) event.currentTarget.setPointerCapture(event.pointerId)
    onDir(dir, pressed)
  }

  return (
    <div className="flex items-center justify-between gap-4 lg:hidden" aria-label="Touch controls">
      <div className="grid touch-none select-none grid-cols-3 grid-rows-3 gap-1">
        {PAD.map(({ dir, label, glyph, area }) => (
          <PixelButton
            key={dir}
            aria-label={label}
            className={`size-12 text-sm ${area}`}
            onPointerDown={hold(dir, true)}
            onPointerUp={hold(dir, false)}
            onPointerCancel={hold(dir, false)}
          >
            {glyph}
          </PixelButton>
        ))}
      </div>
      <PixelButton variant="primary" className="size-20 touch-none text-sm" onClick={onInteract}>
        E
      </PixelButton>
    </div>
  )
}
