export type UserProfile = {
  name: string
  email: string
  phone: string
}

export type EmergencyContact = {
  id: string
  name: string
  phone: string
  relation: string
}

export type AppSettings = {
  includeLocationInSos: boolean
  sosCountdownSeconds: 5 | 10
  confirmBeforeCalling: boolean
}

export const DEFAULT_SETTINGS: AppSettings = {
  includeLocationInSos: true,
  sosCountdownSeconds: 5,
  confirmBeforeCalling: true,
}

export const MAX_CONTACTS = 5
