import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ActionVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'sos' | 'danger'

const VARIANT_CLASSES: Record<ActionVariant, string> = {
  primary: cn(buttonVariants({ variant: 'default' }), 'hover:bg-primary/90'),
  secondary: cn(buttonVariants({ variant: 'secondary' })),
  outline: cn(buttonVariants({ variant: 'outline' }), 'bg-transparent dark:bg-transparent'),
  ghost: cn(buttonVariants({ variant: 'ghost' })),
  sos: 'bg-sos text-sos-foreground hover:bg-sos/90 focus-visible:ring-sos/50',
  danger: cn(buttonVariants({ variant: 'destructive' })),
}

/** Large, touch-friendly (48px) button styling shared by <button> and <Link>. */
export function actionButton(
  variant: ActionVariant = 'primary',
  options: { size?: 'md' | 'sm'; full?: boolean; className?: string } = {},
) {
  const { size = 'md', full = true, className } = options
  return cn(
    buttonVariants({ variant: 'default' }),
    VARIANT_CLASSES[variant],
    'rounded-xl font-semibold gap-2',
    size === 'md' ? 'h-12 px-5 text-base [&_svg:not([class*=size-])]:size-5' : 'h-10 px-3.5 text-sm',
    full && 'w-full',
    className,
  )
}
