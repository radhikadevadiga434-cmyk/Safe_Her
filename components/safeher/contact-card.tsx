import { Pencil, Phone, Trash2 } from 'lucide-react'
import type { EmergencyContact } from '@/lib/app-store'
import { telLink } from '@/lib/geo'

type ContactCardProps = {
  contact: EmergencyContact
  onEdit: () => void
  onDelete: () => void
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}

const iconBtn =
  'flex size-11 items-center justify-center rounded-xl transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50'

export function ContactCard({ contact, onEdit, onDelete }: ContactCardProps) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3">
      <span
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent font-bold text-primary-foreground"
        aria-hidden="true"
      >
        {initials(contact.name)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{contact.name}</p>
        <p className="truncate text-sm text-muted-foreground">
          {contact.relation ? `${contact.relation} · ` : ''}
          {contact.phone}
        </p>
      </div>
      <a href={telLink(contact.phone)} className={`${iconBtn} bg-success/15 text-success hover:bg-success/25`}>
        <Phone className="size-5" aria-hidden="true" />
        <span className="sr-only">Call {contact.name}</span>
      </a>
      <button type="button" onClick={onEdit} className={`${iconBtn} bg-secondary text-foreground hover:bg-accent`}>
        <Pencil className="size-5" aria-hidden="true" />
        <span className="sr-only">Edit {contact.name}</span>
      </button>
      <button type="button" onClick={onDelete} className={`${iconBtn} bg-destructive/15 text-destructive hover:bg-destructive/25`}>
        <Trash2 className="size-5" aria-hidden="true" />
        <span className="sr-only">Delete {contact.name}</span>
      </button>
    </li>
  )
}
