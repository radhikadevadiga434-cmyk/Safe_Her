import { Car, Moon, Phone, Smartphone, Footprints, Users } from 'lucide-react'
import { ScreenHeader } from '@/components/safeher/screen-header'
import { telLink } from '@/lib/geo'

const HELPLINES = [
  { label: 'Emergency (all services)', number: '112' },
  { label: 'Women Helpline', number: '1091' },
  { label: 'Women Helpline (Domestic abuse)', number: '181' },
  { label: 'Police', number: '100' },
]

const TIPS = [
  { icon: Footprints, title: 'Walking alone', items: ['Stay on well-lit, busy streets.', 'Keep one earbud out so you hear surroundings.', 'Walk confidently and know your route beforehand.'] },
  { icon: Car, title: 'Taking a ride', items: ['Match the plate, driver and car before getting in.', 'Share trip details with a trusted contact.', 'Sit in the back seat and keep doors unlocked only as needed.'] },
  { icon: Moon, title: 'At night', items: ['Tell someone where you are going and when you will be back.', 'Keep your phone charged and carry a power bank.', 'Avoid shortcuts through isolated areas.'] },
  { icon: Smartphone, title: 'Phone safety', items: ['Add at least two trusted contacts in SafeHer.', 'Allow location so SOS can include where you are.', 'Learn your phone’s built-in emergency SOS shortcut.'] },
  { icon: Users, title: 'Trust your instincts', items: ['If something feels wrong, leave and go somewhere public.', 'Ask staff at shops or cafés for help.', 'Draw attention by speaking loudly if threatened.'] },
]

export default function TipsScreen() {
  return (
    <div>
      <ScreenHeader title="Safety tips" subtitle="Stay prepared, stay aware" backHref="/home" />

      <section aria-labelledby="helplines" className="rounded-2xl border border-sos/30 bg-sos/10 p-4">
        <h2 id="helplines" className="font-bold">
          Helplines (India)
        </h2>
        <ul className="mt-3 grid grid-cols-2 gap-2">
          {HELPLINES.map((h) => (
            <li key={h.number}>
              <a
                href={telLink(h.number)}
                className="flex min-h-16 flex-col justify-center rounded-xl bg-card px-3 py-2 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                <span className="flex items-center gap-1.5 text-lg font-bold text-sos">
                  <Phone className="size-4" aria-hidden="true" /> {h.number}
                </span>
                <span className="text-xs leading-tight text-muted-foreground">{h.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-4 flex flex-col gap-3">
        {TIPS.map(({ icon: Icon, title, items }) => (
          <details key={title} className="group rounded-2xl border border-border bg-card">
            <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary/20 text-ring" aria-hidden="true">
                <Icon className="size-5" />
              </span>
              <span className="flex-1 font-semibold">{title}</span>
              <span className="text-xl text-muted-foreground transition-transform group-open:rotate-45" aria-hidden="true">
                +
              </span>
            </summary>
            <ul className="flex list-disc flex-col gap-1.5 px-4 pb-4 pl-[4.5rem] text-sm text-muted-foreground">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </details>
        ))}
      </div>
    </div>
  )
}
