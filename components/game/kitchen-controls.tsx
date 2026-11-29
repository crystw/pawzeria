import type { ReactNode } from 'react'
import { MAX_QUEUE, type EngineSnapshot, type GameAction, type PizzaView } from '@/lib/game/restaurant-engine'
import { BAKE_TIME, BURN_TIME, INGREDIENT_LABEL, TOPPINGS, type Ingredient } from '@/lib/game/types'
import { cn } from '@/lib/utils'
import { Hotkey, PixelButton } from './pixel-button'
import { IngredientIcon, PizzaIcon } from './pixel-sprite'

function describe(p: PizzaView) {
  const parts = ['Dough']
  if (p.sauce) parts.push('sauce')
  if (p.cheese) parts.push('cheese')
  parts.push(...p.toppings.map((t) => INGREDIENT_LABEL[t].toLowerCase()))
  return parts.join(', ')
}

function Station({ title, status, children }: { title: string; status: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex min-h-10 items-center justify-between gap-2">
        <h3 className="font-pixel text-[10px]">{title}</h3>
        <div className="flex items-center gap-2 text-lg leading-none text-muted-foreground">{status}</div>
      </div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

interface IngredientButtonProps {
  ingredient: Ingredient
  hotkey: string
  stock: number
  disabled: boolean
  onClick: () => void
}

function IngredientButton({ ingredient, hotkey, stock, disabled, onClick }: IngredientButtonProps) {
  return (
    <PixelButton
      onClick={onClick}
      disabled={disabled || stock <= 0}
      aria-label={`Add ${INGREDIENT_LABEL[ingredient]} (${stock} left)`}
    >
      <IngredientIcon ingredient={ingredient} />
      {INGREDIENT_LABEL[ingredient]}
      <span className={cn('tabular-nums', stock <= 2 && 'text-primary')}>x{stock}</span>
      <Hotkey>{hotkey}</Hotkey>
    </PixelButton>
  )
}

function PizzaStatus({ pizza, empty }: { pizza: PizzaView | null; empty: string }) {
  if (!pizza) return <span>{empty}</span>
  return (
    <>
      <PizzaIcon look={pizza} radius={7} scale={2} />
      <span>{describe(pizza)}</span>
    </>
  )
}

function OvenStatus({ oven }: { oven: PizzaView | null }) {
  if (!oven) return <span>Empty</span>
  const label =
    oven.state === 'raw'
      ? `Baking... ${Math.max(0, BAKE_TIME - oven.bake).toFixed(1)}s`
      : oven.state === 'cooked'
        ? 'Ready! Take it out'
        : 'BURNT!'
  return (
    <>
      <div className="relative h-2 w-20 bg-card-foreground/15" aria-hidden>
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

interface KitchenControlsProps {
  snap: EngineSnapshot
  disabled: boolean
  onAction: (action: GameAction) => void
}

export function KitchenControls({ snap, disabled, onAction }: KitchenControlsProps) {
  const { stock } = snap
  return (
    <section aria-labelledby="kitchen-heading" className="pixel-panel flex flex-col gap-4 p-4">
      <div className="flex items-center justify-between">
        <h2 id="kitchen-heading" className="font-pixel text-xs">
          Kitchen
        </h2>
        <span className="text-lg leading-none text-muted-foreground">
          Cat to-do list: {snap.queue}/{MAX_QUEUE}
        </span>
      </div>

      <Station title="Prep board" status={<PizzaStatus pizza={snap.prep} empty="Empty" />}>
        <IngredientButton ingredient="dough" hotkey="D" stock={stock.dough} disabled={disabled} onClick={() => onAction({ type: 'dough' })} />
        <IngredientButton ingredient="sauce" hotkey="S" stock={stock.sauce} disabled={disabled} onClick={() => onAction({ type: 'sauce' })} />
        <IngredientButton ingredient="cheese" hotkey="C" stock={stock.cheese} disabled={disabled} onClick={() => onAction({ type: 'cheese' })} />
      </Station>

      <Station title="Toppings" status={null}>
        {TOPPINGS.map((t, i) => (
          <IngredientButton
            key={t}
            ingredient={t}
            hotkey={String(i + 1)}
            stock={stock[t]}
            disabled={disabled}
            onClick={() => onAction({ type: 'topping', topping: t })}
          />
        ))}
      </Station>

      <Station title="Oven" status={<OvenStatus oven={snap.oven} />}>
        <PixelButton variant="accent" disabled={disabled} onClick={() => onAction({ type: 'bake' })}>
          Bake <Hotkey>B</Hotkey>
        </PixelButton>
        <PixelButton
          variant={snap.oven?.state === 'cooked' ? 'primary' : 'accent'}
          disabled={disabled}
          onClick={() => onAction({ type: 'takeOut' })}
        >
          Take out <Hotkey>T</Hotkey>
        </PixelButton>
      </Station>

      <Station title="Paws" status={<PizzaStatus pizza={snap.hands} empty="Empty paws" />}>
        <PixelButton variant="dark" disabled={disabled} onClick={() => onAction({ type: 'trash' })}>
          Trash <Hotkey>X</Hotkey>
        </PixelButton>
      </Station>
    </section>
  )
}
