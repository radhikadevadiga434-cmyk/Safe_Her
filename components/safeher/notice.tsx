import { CircleCheck, Info, Server, TriangleAlert } from 'lucide-react'
import { cn } from '@/lib/utils'

type NoticeVariant = 'backend' | 'unavailable' | 'info' | 'warning' | 'success'

const STYLES: Record<NoticeVariant, { icon: React.ElementType; className: string; label: string }> = {
  backend: { icon: Server, className: 'border-warning/40 bg-warning/10 [&_svg]:text-warning', label: 'Needs backend' },
  unavailable: { icon: Info, className: 'border-primary/50 bg-primary/15 [&_svg]:text-ring', label: 'Not available on web' },
  info: { icon: Info, className: 'border-border bg-secondary/60 [&_svg]:text-muted-foreground', label: 'Info' },
  warning: { icon: TriangleAlert, className: 'border-destructive/50 bg-destructive/10 [&_svg]:text-destructive', label: 'Warning' },
  success: { icon: CircleCheck, className: 'border-success/40 bg-success/10 [&_svg]:text-success', label: 'Done' },
}

type NoticeProps = {
  variant?: NoticeVariant
  title?: string
  children: React.ReactNode
  className?: string
  live?: boolean
}

export function Notice({ variant = 'info', title, children, className, live }: NoticeProps) {
  const { icon: Icon, className: tone, label } = STYLES[variant]
  return (
    <div
      role={live ? 'status' : undefined}
      className={cn('flex gap-3 rounded-2xl border p-3.5 text-sm', tone, className)}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <div className="min-w-0 leading-relaxed">
        <p className="font-semibold text-foreground">
          {variant === 'backend' || variant === 'unavailable' ? (
            <span className="mr-1.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}:</span>
          ) : null}
          {title}
        </p>
        <div className="text-muted-foreground">{children}</div>
      </div>
    </div>
  )
}
