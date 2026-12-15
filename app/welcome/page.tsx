import Link from 'next/link'
import { MapPin, Phone, ShieldAlert, Users } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { LogoMark, Wordmark } from '@/components/safeher/logo'

const HIGHLIGHTS = [
  { icon: ShieldAlert, title: 'One-hold SOS', text: 'Start an emergency in two seconds, with time to cancel.' },
  { icon: Users, title: 'Trusted contacts', text: 'Keep the people who matter one tap away.' },
  { icon: MapPin, title: 'Share your location', text: 'Send a precise map link when you need help.' },
  { icon: Phone, title: 'Nearby police', text: 'Find stations around you with directions.' },
]

export default function WelcomeScreen() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 md:max-w-xl md:px-8 pb-8 pt-[max(env(safe-area-inset-top),2.5rem)]">
      <div className="flex items-center gap-3">
        <LogoMark size="sm" />
        <span className="text-xl">
          <Wordmark />
        </span>
      </div>

      <div className="mt-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-ring">Welcome</p>
        <h1 className="mt-2 text-3xl font-bold leading-tight text-balance">Feel safer, wherever you go.</h1>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          SafeHer puts emergency help, trusted contacts, your location and nearby police stations in one simple place.
        </p>
      </div>

      <ul className="mt-8 grid grid-cols-2 gap-3">
        {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="rounded-2xl border border-border bg-card p-4">
            <Icon className="size-6 text-sos" aria-hidden="true" />
            <p className="mt-3 font-semibold">{title}</p>
            <p className="mt-1 text-sm leading-snug text-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>

      <div className="mt-auto flex flex-col gap-3 pt-10">
        <Link href="/register" className={actionButton('sos')}>
          Get Started
        </Link>
        <div className="grid grid-cols-2 gap-3">
          <Link href="/login" className={actionButton('secondary')}>
            Login
          </Link>
          <Link href="/register" className={actionButton('outline')}>
            Register
          </Link>
        </div>
      </div>
    </main>
  )
}
