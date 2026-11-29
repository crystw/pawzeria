import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'accent' | 'cream' | 'dark'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground',
  accent: 'bg-accent text-accent-foreground',
  cream: 'bg-muted text-card-foreground',
  dark: 'bg-secondary text-secondary-foreground',
}

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
}

export function PixelButton({ variant = 'cream', className, type = 'button', ...props }: PixelButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'pixel-btn inline-flex items-center justify-center gap-2 px-3 py-2 font-pixel text-[10px] uppercase leading-tight',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  )
}

export function Hotkey({ children }: { children: string }) {
  return (
    <kbd className="rounded-none bg-card-foreground/15 px-1 py-0.5 font-pixel text-[8px] leading-none">{children}</kbd>
  )
}
