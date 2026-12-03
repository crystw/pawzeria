export type SfxName = 'hit' | 'coin' | 'unlock'

const SFX: Record<SfxName, { src: string; volume: number }> = {
  hit: { src: '/audio/small-hit.wav', volume: 0.6 },
  coin: { src: '/audio/coin.wav', volume: 0.6 },
  unlock: { src: '/audio/unlock.wav', volume: 0.5 },
}

const cache: Partial<Record<SfxName, HTMLAudioElement>> = {}
let muted = false

function load(name: SfxName) {
  let audio = cache[name]
  if (!audio) {
    audio = new Audio(SFX[name].src)
    audio.preload = 'auto'
    cache[name] = audio
  }
  return audio
}

/** Start downloading the sound files so the first play has no delay. */
export function preloadSfx() {
  if (typeof window === 'undefined') return
  for (const name of Object.keys(SFX) as SfxName[]) load(name)
}

export function setSfxMuted(value: boolean) {
  muted = value
}

export function playSfx(name: SfxName) {
  if (typeof window === 'undefined' || muted) return
  // Play a copy so quick repeats overlap instead of cutting each other off.
  const copy = load(name).cloneNode() as HTMLAudioElement
  copy.volume = SFX[name].volume
  copy.play().catch(() => {})
}
