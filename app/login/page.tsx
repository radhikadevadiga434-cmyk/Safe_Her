'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Lock, Mail } from 'lucide-react'
import { actionButton } from '@/components/safeher/action-button'
import { AuthShell } from '@/components/safeher/auth-shell'
import { PasswordField, TextField } from '@/components/safeher/form-field'
import { Notice } from '@/components/safeher/notice'
import { useApp } from '@/lib/app-store'
import { friendlyError } from '@/lib/firebase/auth'
import { hasErrors, validateEmail, type FieldErrors } from '@/lib/validation'

type Field = 'email' | 'password'

function validate(email: string, password: string): FieldErrors<Field> {
  return { email: validateEmail(email), password: password ? undefined : 'Password is required.' }
}

export default function LoginScreen() {
  const router = useRouter()
  const { login, authStatus } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors<Field>>({})
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (authStatus === 'signed-in') router.replace('/home')
  }, [authStatus, router])

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitted(true)
    setFormError(null)
    const result = validate(email, password)
    setErrors(result)
    if (hasErrors(result)) {
      e.currentTarget.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()
      return
    }
    setSubmitting(true)
    try {
      await login(email, password)
      router.replace('/home')
    } catch (err) {
      setFormError(friendlyError(err))
      setSubmitting(false)
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to your SafeHer account."
      footer={
        <>
          New to SafeHer?{' '}
          <Link href="/register" className="font-semibold text-ring underline-offset-4 hover:underline">
            Create an account
          </Link>
        </>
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
            if (submitted) setErrors(validate(e.target.value, password))
          }}
          error={errors.email}
          icon={<Mail />}
        />
        <PasswordField
          label="Password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            if (submitted) setErrors(validate(email, e.target.value))
          }}
          error={errors.password}
          icon={<Lock />}
        />
        <Link href="/forgot-password" className="self-end py-1 text-sm font-semibold text-ring underline-offset-4 hover:underline">
          Forgot password?
        </Link>
        {formError ? (
          <Notice variant="warning" title="Login failed" live>
            {formError}
          </Notice>
        ) : null}
        <button type="submit" disabled={submitting} aria-busy={submitting} className={actionButton('primary', { className: 'disabled:opacity-60' })}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  )
}
