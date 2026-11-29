import type { TicketView } from '@/lib/game/restaurant-engine'
import { orderName } from '@/lib/game/types'
import { cn } from '@/lib/utils'
import { PizzaIcon } from './pixel-sprite'

function PatienceBar({ value }: { value: number }) {
  return (
    <div
      className="h-2 w-full bg-card-foreground/15"
      role="meter"
      aria-label="Patience"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
    >
      <div
        className={cn('h-full', value > 0.5 ? 'bg-success' : value > 0.25 ? 'bg-accent' : 'bg-primary')}
        style={{ width: `${Math.max(0, value) * 100}%` }}
      />
    </div>
  )
}

export function OrderTickets({ tickets }: { tickets: Array<TicketView | null> }) {
  return (
    <section aria-labelledby="orders-heading" className="pixel-panel flex flex-col gap-3 p-4">
      <h2 id="orders-heading" className="font-pixel text-xs">
        Order tickets
      </h2>
      <ul className="flex flex-col gap-3">
        {tickets.map((ticket, slot) => (
          <li key={slot} className="flex min-h-16 items-center gap-3 bg-muted p-2">
            <span className="font-pixel text-[10px] text-muted-foreground">#{slot + 1}</span>
            {!ticket ? (
              <span className="text-xl text-muted-foreground">Empty spot</span>
            ) : ticket.state === 'ordering' ? (
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-xl leading-none text-primary">Ready to order! Go to the counter.</span>
                <PatienceBar value={ticket.patience} />
              </div>
            ) : (
              <>
                <PizzaIcon
                  look={{ sauce: true, cheese: true, toppings: ticket.order.toppings, state: 'cooked' }}
                  radius={7}
                  scale={3}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="truncate text-xl leading-none">{orderName(ticket.order)} pizza</span>
                  <PatienceBar value={ticket.patience} />
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
