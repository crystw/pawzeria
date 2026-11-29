import { ITEM_SPRITES, STAR_EMPTY_SPRITE, STAR_SPRITE, pizzaPixels, type PizzaLook, type Sprite } from '@/lib/game/sprites'
import { MAX_RATING, type Ingredient } from '@/lib/game/types'
import { cn } from '@/lib/utils'

interface Rect {
  x: number
  y: number
  w: number
  fill: string
}

function toRects(sprite: Sprite): Rect[] {
  const rects: Rect[] = []
  sprite.map.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      const fill = sprite.palette[ch]
      if (!fill) {
        x++
        continue
      }
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      rects.push({ x, y, w: end - x, fill })
      x = end
    }
  })
  return rects
}

interface PixelSpriteProps {
  sprite: Sprite
  scale?: number
  label?: string
  className?: string
}

export function PixelSprite({ sprite, scale = 4, label, className }: PixelSpriteProps) {
  const width = Math.max(...sprite.map.map((r) => r.length))
  const height = sprite.map.length
  return (
    <svg
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn('shrink-0', className)}
    >
      {toRects(sprite).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.fill} />
      ))}
    </svg>
  )
}

export function IngredientIcon({ ingredient, scale = 3 }: { ingredient: Ingredient | 'rotten'; scale?: number }) {
  return <PixelSprite sprite={ITEM_SPRITES[ingredient]} scale={scale} />
}

interface PizzaIconProps {
  look: PizzaLook
  radius?: number
  scale?: number
  label?: string
}

export function PizzaIcon({ look, radius = 7, scale = 4, label }: PizzaIconProps) {
  const size = radius * 2 + 1
  return (
    <svg
      width={size * scale}
      height={size * scale}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="shrink-0"
    >
      {pizzaPixels(radius, look).map(([x, y, fill]) => (
        <rect key={`${x},${y}`} x={x + radius} y={y + radius} width={1} height={1} fill={fill} />
      ))}
    </svg>
  )
}

export function StarRating({ value, scale = 3 }: { value: number; scale?: number }) {
  return (
    <div className="flex items-center gap-1" role="img" aria-label={`${value.toFixed(1)} out of ${MAX_RATING} stars`}>
      {Array.from({ length: MAX_RATING }, (_, i) => {
        const fill = Math.max(0, Math.min(1, value - i))
        return (
          <span key={i} className="relative inline-block">
            <PixelSprite sprite={STAR_EMPTY_SPRITE} scale={scale} />
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <PixelSprite sprite={STAR_SPRITE} scale={scale} />
            </span>
          </span>
        )
      })}
    </div>
  )
}
