import { ScreenHeader } from '@/components/safeher/screen-header'
import { StatusPill } from '@/components/safeher/status-pill'
import { FEATURES, FEATURE_STATUS_LABEL, type FeatureStatus } from '@/lib/features'

const TONE: Record<FeatureStatus, 'success' | 'warning' | 'primary'> = {
  works: 'success',
  limited: 'warning',
  backend: 'warning',
  unavailable: 'primary',
}

const ORDER: FeatureStatus[] = ['works', 'limited', 'backend', 'unavailable']

export default function StatusScreen() {
  return (
    <div>
      <ScreenHeader title="Feature status" subtitle="What is real and what is next" backHref="/home" />
      <p className="text-sm leading-relaxed text-muted-foreground">
        This page describes what the SafeHer website can do today. Calls and messages are always user-controlled; location is never shared with other accounts unless a feature explicitly says so.
      </p>

      {ORDER.map((status) => {
        const items = FEATURES.filter((f) => f.status === status)
        return (
          <section key={status} aria-labelledby={`h-${status}`} className="mt-6">
            <h2 id={`h-${status}`} className="flex items-center gap-2 font-bold">
              <StatusPill tone={TONE[status]}>{FEATURE_STATUS_LABEL[status]}</StatusPill>
              <span className="text-sm font-normal text-muted-foreground">({items.length})</span>
            </h2>
            <ul className="mt-3 flex flex-col gap-3">
              {items.map((f) => (
                <li key={f.name} className="rounded-2xl border border-border bg-card p-4">
                  <h3 className="font-semibold">{f.name}</h3>
                  <dl className="mt-2 flex flex-col gap-2 text-sm">
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Now</dt>
                      <dd className="leading-relaxed">{f.now}</dd>
                    </div>
                    <div>
                      <dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">Needs</dt>
                      <dd className="leading-relaxed text-muted-foreground">{f.needs}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
