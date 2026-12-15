'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Lock, Mail, Phone, User } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { AuthShell } from '@/components/safeher/auth-shell'
import { PasswordField, TextField } from '@/components/safeher/form-field'
import { Notice } from '@/components/safeher/notice'
import { useApp } from '@/lib/app-store'
import { friendlyError } from '@/lib/firebase/auth'
import {
  hasErrors,
  normalizePhone,
  validateConfirm,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  type FieldErrors,
} from '@/lib/validation'

type Field = 'name' | 'email' | 'phone' | 'password' | 'confirm'
type Values = Record<Field, string>

function validate(v: Values): FieldErrors<Field> {
  return {
    name: validateName(v.name, 'Full name'),
    email: validateEmail(v.email),
    phone: validatePhone(v.phone),
    password: validatePassword(v.password),
    confirm: validateConfirm(v.password, v.confirm),
  }
}

export default function RegisterScreen() {
  const router = useRouter()
  const { register, authStatus } = useApp()
  const [values, setValues] = useState<Values>({ name: '', email: '', phone: '', password: '', confirm: '' })
  const [errors, setErrors] = useState<FieldErrors<Field>>({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [profileWarning, setProfileWarning] = useState(false)

  useEffect(() => {
    if (authStatus === 'signed-in' && !submitting) router.replace('/home')
  }, [authStatus, submitting, router])

  function update(field: Field, value: string) {
    const next = { ...values, [field]: value }
    setValues(next)
    if (submitted) setErrors(validate(next))
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    setFormError(null)
    const result = validate(values)
    setErrors(result)
    if (hasErrors(result)) {
      e.currentTarget.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setSubmitting(true)
    try {
      const { profileSaved } = await register({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase(),
        phone: normalizePhone(values.phone),
        password: values.password,
      })
      if (!profileSaved) {
        setProfileWarning(true)
        return
      }
      setSuccess(true)
      router.replace('/home')
    } catch (err) {
      setFormError(friendlyError(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Create account"
      subtitle="Set up SafeHer in under a minute."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/login" className="font-semibold text-ring underline-offset-4 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <TextField label="Full name" required autoComplete="name" placeholder="Ananya Rao" value={values.name} onChange={(e) => update('name', e.target.value)} error={errors.name} icon={<User />} />
        <TextField label="Email address" required type="email" autoComplete="email" inputMode="email" placeholder="name@example.com" value={values.email} onChange={(e) => update('email', e.target.value)} error={errors.email} icon={<Mail />} />
        <TextField label="Phone number" required type="tel" autoComplete="tel" inputMode="tel" placeholder="+91 98765 43210" value={values.phone} onChange={(e) => update('phone', e.target.value)} error={errors.phone} icon={<Phone />} />
        <PasswordField label="Password" required autoComplete="new-password" value={values.password} onChange={(e) => update('password', e.target.value)} error={errors.password} hint="At least 8 characters with a letter and a number." icon={<Lock />} />
        <PasswordField label="Confirm password" required autoComplete="new-password" value={values.confirm} onChange={(e) => update('confirm', e.target.value)} error={errors.confirm} icon={<Lock />} />
        {formError ? (
          <Notice variant="warning" title="Registration failed" live>
            {formError}
            {formError.includes('already exists') ? (
              <>
                {' '}
                <Link href="/login" className="font-semibold text-ring underline-offset-4 hover:underline">
                  Go to login
                </Link>
              </>
            ) : null}
          </Notice>
        ) : null}
        {profileWarning ? (
          <Notice variant="warning" title="Account created, profile not saved" live>
            Your login works, but your profile details could not be saved yet. SafeHer will try again when you open your
            dashboard.{' '}
            <Link href="/home" className="font-semibold text-ring underline-offset-4 hover:underline">
              Continue to dashboard
            </Link>
          </Notice>
        ) : null}
        {success ? (
          <Notice variant="success" title="Account created" live>
            Opening your dashboard…
          </Notice>
        ) : null}
        {profileWarning ? null : (
          <button type="submit" disabled={submitting} aria-busy={submitting} className={actionButton('primary', { className: 'mt-2 disabled:opacity-60' })}>
            {submitting ? 'Creating account…' : 'Register'}
          </button>
        )}
      </form>
    </AuthShell>
  )
}
