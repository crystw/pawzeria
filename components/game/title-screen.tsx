import { CAT_SPRITE } from '@/lib/game/sprites'
import { PixelButton } from './pixel-button'
import { PixelSprite, PizzaIcon } from './pixel-sprite'

const STEPS = [
  'Customers line up at the front counter. Walk up to one and take their order.',
  'Head through the door on the right into the kitchen.',
  'Grab dough from its bin and roll it out on the prep table, then bring over sauce, cheese and the right toppings one at a time.',
  'Carry the pizza to an oven. Pull it out once it is golden - wait too long and it burns!',
  'Bring it back to the counter and serve the customer who ordered it.',
  'Wrong orders and customers who give up waiting lower your star rating. Hit zero stars and the shop closes for good.',
  'After closing time, catch falling ingredients to restock the pantry, then clean the dining room.',
  'Keep the shop open for 3 days to win.',
]

const KEYS = [
  ['W A S D', 'Walk (arrow keys work too)'],
  ['E / Space', 'Use the station you are next to'],
  ['Doors', 'Walk through to switch rooms'],
  ['Trash can', 'Toss whatever you are holding'],
]

export function TitleScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="flex flex-col items-center gap-8 py-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex items-end gap-4">
          <PixelSprite sprite={CAT_SPRITE} scale={7} label="The cat chef" />
          <PizzaIcon look={{ sauce: true, cheese: true, toppings: ['pepperoni', 'olive'], state: 'cooked' }} scale={6} />
        </div>
        <h1>
          {/* Native art is 160x48. Whole-number scales (2x, 3x, 4x) keep the pixels crisp. */}
          <img
            src="/title-logo.png"
            alt="Pawzzeria"
            width={160}
            height={48}
            className="block h-auto w-[320px] max-w-full [image-rendering:pixelated] sm:w-[480px] md:w-[640px]"
          />
        </h1>
        <p className="text-2xl text-foreground/80">A cat-run pizza shop. DGI 301 Game Prototype.</p>
      </div>

      <PixelButton variant="primary" onClick={onStart} className="px-6 py-4 text-xs" autoFocus>
        Open the shop
      </PixelButton>

      <div className="grid w-full max-w-4xl gap-6 md:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="how-heading" className="pixel-panel flex flex-col gap-3 p-5">
          <h2 id="how-heading" className="font-pixel text-xs text-primary">
            How to play
          </h2>
          <ol className="flex list-decimal flex-col gap-2 pl-6 text-xl leading-tight">
            {STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </section>
        <section aria-labelledby="keys-heading" className="pixel-panel flex flex-col gap-3 p-5">
          <h2 id="keys-heading" className="font-pixel text-xs text-primary">
            Controls
          </h2>
          <dl className="flex flex-col gap-2 text-xl leading-tight">
            {KEYS.map(([key, desc]) => (
              <div key={key} className="flex items-baseline justify-between gap-4">
                <dt className="font-pixel text-[10px]">{key}</dt>
                <dd className="text-right">{desc}</dd>
              </div>
            ))}
          </dl>
          <p className="text-lg leading-tight text-muted-foreground">On touch screens, use the on-screen pad.</p>
        </section>
      </div>
    </div>
  )
}
