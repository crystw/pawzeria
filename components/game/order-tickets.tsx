import type { GameAction, TicketView } from '@/lib/game/restaurant-engine'
import { orderName } from '@/lib/game/types'
import { cn } from '@/lib/utils'
import { Hotkey, PixelButton } from './pixel-button'
import { PizzaIcon } from './pixel-sprite'

const SERVE_KEYS = ['Q', 'W', 'E']

interface OrderTicketsProps {
  tickets: Array<TicketView | null>
  holdingPizza: boolean
  disabled: boolean
  onAction: (action: GameAction) => void
}

export function OrderTickets({ tickets, holdingPizza, disabled, onAction }: OrderTicketsProps) {
  return (
    <section aria-labelledby="orders-heading" className="pixel-panel flex flex-col gap-3 p-4">
      <h2 id="orders-heading" className="font-pixel text-xs">
        Orders
      </h2>
      <ul className="flex flex-col gap-3">
        {tickets.map((ticket, slot) => (
          <li key={slot} className="flex items-center gap-3 bg-muted p-2">
            <span className="font-pixel text-[10px] text-muted-foreground">#{slot + 1}</span>
            {ticket ? (
              <>
                <PizzaIcon
                  look={{ sauce: true, cheese: true, toppings: ticket.order.toppings, state: 'cooked' }}
                  radius={7}
                  scale={3}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-xl leading-none">{orderName(ticket.order)} pizza</span>
                  {ticket.arriving ? (
                    <span className="text-lg leading-none text-muted-foreground">Walking in...</span>
                  ) : (
                    <div className="h-2 w-full bg-card-foreground/15" aria-label="Patience">
                      <div
                        className={cn(
                          'h-full',
                          ticket.patience > 0.5 ? 'bg-success' : ticket.patience > 0.25 ? 'bg-accent' : 'bg-primary',
                        )}
                        style={{ width: `${Math.max(0, ticket.patience) * 100}%` }}
                      />
                    </div>
                  )}
                </div>
                <PixelButton
                  variant={holdingPizza && !ticket.arriving ? 'primary' : 'cream'}
                  disabled={disabled || ticket.arriving}
                  onClick={() => onAction({ type: 'serve', slot })}
                  aria-label={`Serve customer ${slot + 1}`}
                >
                  Serve <Hotkey>{SERVE_KEYS[slot]}</Hotkey>
                </PixelButton>
              </>
            ) : (
              <span className="text-xl text-muted-foreground">Empty spot</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
