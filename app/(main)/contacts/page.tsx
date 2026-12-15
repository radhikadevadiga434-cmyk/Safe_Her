'use client'

import { useState } from 'react'
import { Plus, Users } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { ConfirmDialog } from '@/components/safeher/confirm-dialog'
import { ContactCard } from '@/components/safeher/contact-card'
import { ContactForm } from '@/components/safeher/contact-form'
import { Notice } from '@/components/safeher/notice'
import { ScreenHeader } from '@/components/safeher/screen-header'
import { useApp, type EmergencyContact } from '@/lib/app-store'
import { MAX_CONTACTS } from '@/lib/types'

type Mode = { type: 'list' } | { type: 'add' } | { type: 'edit'; contact: EmergencyContact }

export default function ContactsScreen() {
  const { mode: backendMode, contacts, contactsStatus, dataError, addContact, updateContact, deleteContact } = useApp()
  const [mode, setMode] = useState<Mode>({ type: 'list' })
  const [toDelete, setToDelete] = useState<EmergencyContact | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const atLimit = contacts.length >= MAX_CONTACTS

  if (mode.type !== 'list') {
    const editing = mode.type === 'edit' ? mode.contact : null
    return (
      <div>
        <ScreenHeader title={editing ? 'Edit contact' : 'Add contact'} subtitle="Someone you trust in an emergency" />
        <ContactForm
          initial={editing ? { name: editing.name, phone: editing.phone, relation: editing.relation } : undefined}
          existingPhones={contacts.filter((c) => c.id !== editing?.id).map((c) => c.phone)}
          submitLabel={editing ? 'Save changes' : 'Add contact'}
          onCancel={() => setMode({ type: 'list' })}
          onSubmit={async (values) => {
            if (editing) {
              await updateContact({ ...editing, ...values })
              setAnnouncement(`${values.name} updated.`)
            } else {
              await addContact(values)
              setAnnouncement(`${values.name} added.`)
            }
            setMode({ type: 'list' })
          }}
        />
      </div>
    )
  }

  return (
    <div>
      <ScreenHeader
        title="Emergency contacts"
        subtitle={`${contacts.length} of ${MAX_CONTACTS} added`}
        backHref="/home"
        action={
          <button
            type="button"
            onClick={() => setMode({ type: 'add' })}
            disabled={atLimit}
            className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <Plus className="size-5" aria-hidden="true" />
            <span className="sr-only">Add contact</span>
          </button>
        }
      />

      <p className="sr-only" role="status">
        {announcement}
      </p>

      {dataError || deleteError ? (
        <Notice variant="warning" title="Contact sync needs attention" className="mb-4" live>
          {deleteError ?? dataError}
        </Notice>
      ) : null}
      {contactsStatus === 'loading' ? (
        <p className="py-10 text-center text-sm text-muted-foreground" role="status">Loading your saved contacts…</p>
      ) : contactsStatus === 'error' ? (
        <p className="py-10 text-center text-sm text-muted-foreground" role="status">Refresh this page to try loading your saved contacts again.</p>
      ) : contacts.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-border px-6 py-10 text-center">
          <span className="flex size-16 items-center justify-center rounded-2xl bg-primary/20 text-ring" aria-hidden="true">
            <Users className="size-8" />
          </span>
          <div>
            <h2 className="text-lg font-bold">No contacts yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">Add up to {MAX_CONTACTS} people who should hear from you in an emergency.</p>
          </div>
          <button type="button" onClick={() => setMode({ type: 'add' })} className={actionButton('primary')}>
            <Plus aria-hidden="true" /> Add your first contact
          </button>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {contacts.map((c) => (
            <ContactCard key={c.id} contact={c} onEdit={() => setMode({ type: 'edit', contact: c })} onDelete={() => setToDelete(c)} />
          ))}
        </ul>
      )}

      {atLimit ? (
        <Notice variant="info" title="Contact limit reached" className="mt-4">
          Remove a contact to add someone new.
        </Notice>
      ) : null}

      {backendMode === 'preview' ? (
        <Notice variant="backend" title="Preview-only contacts" className="mt-4">
          Firebase is not configured, so contacts in this preview are temporary and will reset when you reload.
        </Notice>
      ) : (
        <Notice variant="info" title="Contacts sync to your account" className="mt-4">
          Your emergency contacts are stored in your private Firestore account and load automatically when you sign in.
        </Notice>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title={`Remove ${toDelete?.name ?? 'contact'}?`}
        description="They will no longer be included in SOS messages."
        confirmLabel="Remove contact"
        destructive
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (toDelete) {
            try {
              await deleteContact(toDelete.id)
              setAnnouncement(`${toDelete.name} removed.`)
              setDeleteError(null)
              setToDelete(null)
            } catch (error) {
              setDeleteError(error instanceof Error ? error.message : 'Could not remove this contact. Please try again.')
            }
          }
        }}
      />
    </div>
  )
}
