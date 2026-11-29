import type { ReactNode } from 'react'
import type { EngineSnapshot, HeldView, PizzaView } from '@/lib/game/restaurant-engine'
import { BAKE_TIME, BURN_TIME, INGREDIENTS, INGREDIENT_LABEL } from '@/lib/game/types'
import { cn } from '@/lib/utils'
import { IngredientIcon, PizzaIcon } from './pixel-sprite'

function describe(p: PizzaView) {
  const parts = ['Dough']
  if (p.sauce) parts.push('sauce')
  if (p.cheese) parts.push('cheese')
  parts.push(...p.toppings.map((t) => INGREDIENT_LABEL[t].toLowerCase()))
  const bake = p.state === 'raw' ? (p.bake > 0 ? 'underbaked' : 'raw') : p.state === 'cooked' ? 'baked' : 'burnt'
  return `${parts.join(', ')} (${bake})`
}

function Row({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-10 items-center justify-between gap-3 bg-muted px-2 py-1">
      <h3 className="shrink-0 font-pixel text-[10px]">{title}</h3>
      <div className="flex min-w-0 items-center gap-2 text-right text-lg leading-none text-muted-foreground">
        {children}
      </div>
    </div>
  )
}

function HeldStatus({ held }: { held: HeldView }) {
  if (!held) return <span>Empty paws</span>
  if (held.kind === 'ingredient')
    return (
      <>
        <IngredientIcon ingredient={held.ingredient} />
        <span>{INGREDIENT_LABEL[held.ingredient]}</span>
      </>
    )
  return (
    <>
      <PizzaIcon look={held.pizza} radius={7} scale={2} />
      <span className="truncate">{describe(held.pizza)}</span>
    </>
  )
}

function OvenStatus({ oven }: { oven: PizzaView | null }) {
  if (!oven) return <span>Empty</span>
  const label =
    oven.state === 'raw'
      ? `Baking ${Math.max(0, BAKE_TIME - oven.bake).toFixed(1)}s`
      : oven.state === 'cooked'
        ? 'Ready!'
        : 'BURNT!'
  return (
    <>
      <div className="relative h-2 w-16 bg-card-foreground/15" aria-hidden>
        <div
          className={cn(
            'h-full',
            oven.state === 'raw' ? 'bg-accent' : oven.state === 'cooked' ? 'bg-success' : 'bg-card-foreground',
          )}
          style={{ width: `${Math.min(1, oven.bake / BURN_TIME) * 100}%` }}
        />
        <div className="absolute inset-y-0 w-px bg-card-foreground" style={{ left: `${(BAKE_TIME / BURN_TIME) * 100}%` }} />
      </div>
      <span className={cn(oven.state === 'cooked' && 'text-success', oven.state === 'burnt' && 'text-primary')}>
        {label}
      </span>
    </>
  )
}

export function KitchenStatus({ snap }: { snap: EngineSnapshot }) {
  return (
    <section aria-labelledby="status-heading" className="pixel-panel flex flex-col gap-3 p-4">
      <h2 id="status-heading" className="font-pixel text-xs">
        Kitchen status
      </h2>
      <Row title="Paws">
        <HeldStatus held={snap.held} />
      </Row>
      <Row title="Prep table">
        {snap.prep ? (
          <>
            <PizzaIcon look={snap.prep} radius={7} scale={2} />
            <span className="truncate">{describe(snap.prep)}</span>
          </>
        ) : (
          <span>Empty</span>
        )}
      </Row>
      {snap.ovens.map((oven, i) => (
        <Row key={i} title={`Oven ${i + 1}`}>
          <OvenStatus oven={oven} />
        </Row>
      ))}
      <div>
        <h3 className="mb-2 font-pixel text-[10px]">Pantry</h3>
        <ul className="flex flex-wrap gap-x-4 gap-y-1">
          {INGREDIENTS.map((ing) => (
            <li key={ing} className="flex items-center gap-1 text-lg leading-none">
              <IngredientIcon ingredient={ing} scale={2} />
              <span className="sr-only">{INGREDIENT_LABEL[ing]}</span>
              <span className={cn('tabular-nums', snap.stock[ing] <= 2 && 'text-primary')}>{snap.stock[ing]}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
