'use client'

import { useState } from 'react'
import { Phone, User, Heart } from 'lucide-react'
import type { EmergencyContact } from '@/lib/app-store'
import { hasErrors, normalizePhone, validateName, validatePhone, type FieldErrors } from '@/lib/validation'
import { actionButton } from './action-button'
import { Notice } from './notice'
import { TextField } from './form-field'

type ContactInput = Omit<EmergencyContact, 'id'>
type Field = 'name' | 'phone' | 'relation'

type ContactFormProps = {
  initial?: ContactInput
  existingPhones: string[]
  submitLabel: string
  onSubmit: (contact: ContactInput) => void | Promise<void>
  onCancel: () => void
}

export function ContactForm({ initial, existingPhones, submitLabel, onSubmit, onCancel }: ContactFormProps) {
  const [values, setValues] = useState<ContactInput>(initial ?? { name: '', phone: '', relation: '' })
  const [errors, setErrors] = useState<FieldErrors<Field>>({})
  const [touched, setTouched] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  function validate(v: ContactInput): FieldErrors<Field> {
    const phoneError = validatePhone(v.phone)
    const duplicate =
      !phoneError && existingPhones.includes(normalizePhone(v.phone)) ? 'This number is already in your contacts.' : undefined
    return {
      name: validateName(v.name, 'Contact name'),
      phone: phoneError ?? duplicate,
      relation: v.relation.trim().length > 30 ? 'Relationship must be 30 characters or fewer.' : undefined,
    }
  }

  function update(field: Field, value: string) {
    const next = { ...values, [field]: value }
    setValues(next)
    if (touched) setErrors(validate(next))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setTouched(true)
    setSubmitError(null)
    const result = validate(values)
    setErrors(result)
    if (hasErrors(result)) return
    setSubmitting(true)
    try {
      await onSubmit({ name: values.name.trim(), phone: normalizePhone(values.phone), relation: values.relation.trim() })
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Could not save this contact. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <TextField
        label="Contact name"
        required
        autoComplete="name"
        placeholder="e.g. Priya Sharma"
        value={values.name}
        onChange={(e) => update('name', e.target.value)}
        error={errors.name}
        icon={<User />}
      />
      <TextField
        label="Phone number"
        required
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="+91 98765 43210"
        value={values.phone}
        onChange={(e) => update('phone', e.target.value)}
        error={errors.phone}
        hint="Include the country code so SMS and calls work when travelling."
        icon={<Phone />}
      />
      <TextField
        label="Relationship"
        placeholder="e.g. Sister, Friend"
        value={values.relation}
        onChange={(e) => update('relation', e.target.value)}
        error={errors.relation}
        icon={<Heart />}
      />
      {submitError ? (
        <Notice variant="warning" title="Contact not saved" live>
          {submitError}
        </Notice>
      ) : null}
      <div className="flex gap-3">
        <button type="button" onClick={onCancel} disabled={submitting} className={actionButton('secondary')}>
          Cancel
        </button>
        <button type="submit" disabled={submitting} aria-busy={submitting} className={actionButton('primary', { className: 'disabled:opacity-60' })}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  )
}
