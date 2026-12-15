export type FieldErrors<T extends string> = Partial<Record<T, string>>

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateName(value: string, label = 'Name'): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) return `${label} is required.`
  if (trimmed.length < 2) return `${label} must be at least 2 characters.`
  if (trimmed.length > 60) return `${label} must be 60 characters or fewer.`
  if (!/^[\p{L}][\p{L} .'-]*$/u.test(trimmed))
    return `${label} can only contain letters, spaces, apostrophes, dots and hyphens.`
  return undefined
}

export function validateEmail(value: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) return 'Email address is required.'
  if (!EMAIL_PATTERN.test(trimmed)) return 'Enter a valid email address, like name@example.com.'
  return undefined
}

export function normalizePhone(value: string): string {
  const trimmed = value.trim()
  const hasPlus = trimmed.startsWith('+')
  const digits = trimmed.replace(/\D/g, '')
  return hasPlus ? `+${digits}` : digits
}

export function validatePhone(value: string): string | undefined {
  const trimmed = value.trim()
  if (!trimmed) return 'Phone number is required.'
  if (!/^\+?[\d\s()-]+$/.test(trimmed))
    return 'Use digits only. You may start with + and a country code.'
  const digits = trimmed.replace(/\D/g, '')
  if (digits.length < 10 || digits.length > 15)
    return 'Phone number must have 10 to 15 digits.'
  return undefined
}

export function validatePassword(value: string): string | undefined {
  if (!value) return 'Password is required.'
  if (value.length < 8) return 'Password must be at least 8 characters.'
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value))
    return 'Password must include at least one letter and one number.'
  return undefined
}

export function validateConfirm(password: string, confirm: string): string | undefined {
  if (!confirm) return 'Please confirm your password.'
  if (password !== confirm) return 'Passwords do not match.'
  return undefined
}

export function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean)
}
