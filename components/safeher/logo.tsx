import { Heart, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'

export function LogoMark({ size = 'md', className }: { size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const box = { sm: 'size-10 rounded-xl', md: 'size-16 rounded-2xl', lg: 'size-24 rounded-3xl' }[size]
  const shield = { sm: 'size-6', md: 'size-9', lg: 'size-14' }[size]
  const heart = { sm: 'size-2.5', md: 'size-3.5', lg: 'size-5' }[size]
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative flex items-center justify-center bg-gradient-to-br from-primary to-sos shadow-lg shadow-primary/30',
        box,
        className,
      )}
    >
      <Shield className={cn('text-primary-foreground', shield)} strokeWidth={2.2} />
      <Heart className={cn('absolute fill-primary-foreground text-primary-foreground', heart)} />
    </div>
  )
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('font-bold tracking-tight', className)}>
      Safe<span className="text-sos">Her</span>
    </span>
  )
}
