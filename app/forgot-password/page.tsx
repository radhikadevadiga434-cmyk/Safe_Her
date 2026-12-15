'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Mail } from 'lucide-react'
import { FirebaseError } from 'firebase/app'
import { actionButton } from '@/components/safeher/action-button'
import { AuthShell } from '@/components/safeher/auth-shell'
import { TextField } from '@/components/safeher/form-field'
import { Notice } from '@/components/safeher/notice'
import { useApp } from '@/lib/app-store'
import { friendlyError } from '@/lib/firebase/auth'
import { validateEmail } from '@/lib/validation'

export default function ForgotPasswordScreen() {
  const { resetPassword } = useApp()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()
  const [formError, setFormError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const result = validateEmail(email)
    setError(result)
    setFormError(null)
    setSent(false)
    if (result) return
    setSubmitting(true)
    try {
      await resetPassword(email)
      setSent(true)
    } catch (err) {
      // Don't reveal whether an account exists for this address.
      if (err instanceof FirebaseError && err.code === 'auth/user-not-found') setSent(true)
      else setFormError(friendlyError(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Reset password"
      subtitle="We will email you a reset link."
      backHref="/login"
      footer={
        <Link href="/login" className="font-semibold text-ring underline-offset-4 hover:underline">
          Back to login
        </Link>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          label="Email address"
          required
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            setSent(false)
            if (error) setError(validateEmail(e.target.value))
          }}
          error={error}
          icon={<Mail />}
        />
        <button type="submit" disabled={submitting} aria-busy={submitting} className={actionButton('primary', { className: 'disabled:opacity-60' })}>
          {submitting ? 'Sending…' : 'Send reset link'}
        </button>
        {sent ? (
          <Notice variant="success" title="Check your inbox" live>
            If an account exists for {email.trim()}, a password reset link has been sent. Check your spam folder too.
          </Notice>
        ) : null}
        {formError ? (
          <Notice variant="warning" title="Reset email not sent" live>
            {formError}
          </Notice>
        ) : null}
      </form>
    </AuthShell>
  )
}
