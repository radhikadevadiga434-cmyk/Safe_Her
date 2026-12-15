'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { startSiren, type SirenController } from '@/lib/siren'
import { isFirebaseConfigured } from '@/lib/firebase/config'
import { getFirebase } from '@/lib/firebase/client'
import * as fbAuth from '@/lib/firebase/auth'
import * as db from '@/lib/firebase/db'
import { DEFAULT_SETTINGS, MAX_CONTACTS, type AppSettings, type EmergencyContact, type UserProfile } from '@/lib/types'

export type { AppSettings, EmergencyContact, UserProfile } from '@/lib/types'

/** 'firebase' = real accounts and storage. 'preview' = Firebase env vars missing; state lives in this tab only. */
export type BackendMode = 'firebase' | 'preview'
export const backendMode: BackendMode = isFirebaseConfigured ? 'firebase' : 'preview'

export type AuthStatus = 'loading' | 'signed-in' | 'signed-out'
export type SyncStatus = 'loading' | 'ready' | 'error'
export type SosStage = 'idle' | 'confirming' | 'active'

type RegisterInput = UserProfile & { password: string }

type AppState = {
  mode: BackendMode
  authStatus: AuthStatus
  uid: string | null
  user: UserProfile | null
  contacts: EmergencyContact[]
  contactsStatus: SyncStatus
  dataError: string | null
  settings: AppSettings
  sosStage: SosStage
  sosStartedAt: number | null
  alarmPlaying: boolean
  register: (input: RegisterInput) => Promise<{ profileSaved: boolean }>
  login: (email: string, password: string) => Promise<void>
  resetPassword: (email: string) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  signOut: () => Promise<void>
  updateProfile: (patch: Pick<UserProfile, 'name' | 'phone'>) => Promise<void>
  addContact: (contact: Omit<EmergencyContact, 'id'>) => Promise<void>
  updateContact: (contact: EmergencyContact) => Promise<void>
  deleteContact: (id: string) => Promise<void>
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>
  requestSos: () => void
  cancelSos: () => void
  activateSos: () => void
  endSos: () => void
  toggleAlarm: () => Promise<void>
}

const AppContext = createContext<AppState | null>(null)

const isFirebase = backendMode === 'firebase'
const NOT_CONFIGURED =
  'Sign-in is unavailable: Firebase is not configured. Add the NEXT_PUBLIC_FIREBASE_* environment variables.'

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authStatus, setAuthStatus] = useState<AuthStatus>(isFirebase ? 'loading' : 'signed-out')
  const [authUser, setAuthUser] = useState<{ uid: string; email: string; displayName: string } | null>(null)
  const [profile, setProfile] = useState<db.StoredProfile | null>(null)
  const [previewUser, setPreviewUser] = useState<UserProfile | null>(null)
  const [contacts, setContacts] = useState<EmergencyContact[]>([])
  const [contactsStatus, setContactsStatus] = useState<SyncStatus>(isFirebase ? 'loading' : 'ready')
  const [dataError, setDataError] = useState<string | null>(null)
  const [localSettings, setLocalSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [sosStage, setSosStage] = useState<SosStage>('idle')
  const sirenRef = useRef<SirenController | null>(null)
  const alarmWasOn = useRef(false)
  const [alarmPlaying, setAlarmPlaying] = useState(false)

  useEffect(() => {
    const siren = startSiren()
    sirenRef.current = siren
    return () => {
      siren.stop()
      sirenRef.current = null
    }
  }, [])
  const [sosStartedAt, setSosStartedAt] = useState<number | null>(null)
  const sosEventId = useRef<string | null>(null)
  const sosRunId = useRef(0)

  const uid = authUser?.uid ?? null

  useEffect(() => {
    if (!isFirebase) return
    return onAuthStateChanged(getFirebase().auth, (u) => {
      setAuthUser(u ? { uid: u.uid, email: u.email ?? '', displayName: u.displayName ?? '' } : null)
      setAuthStatus(u ? 'signed-in' : 'signed-out')
    })
  }, [])

  useEffect(() => {
    if (!uid) {
      setProfile(null)
      setContacts([])
      setContactsStatus(isFirebase ? 'loading' : 'ready')
      return
    }
    setContactsStatus('loading')
    setDataError(null)
    const onError = (e: Error) => setDataError(fbAuth.friendlyError(e))
    let repairAttempted = false
    const stopProfile = db.subscribeProfile(
      uid,
      (p) => {
        setProfile(p)
        // A signed-in user without a profile document (e.g. the write failed during registration,
        // or the account predates profiles) is still valid: create a minimal profile instead of blocking.
        if (!p && authUser && !repairAttempted) {
          repairAttempted = true
          db.createProfile(uid, {
            name: authUser.displayName || authUser.email.split('@')[0],
            email: authUser.email,
            phone: '',
          }).catch(onError)
        }
      },
      onError,
    )
    const stopContacts = db.subscribeContacts(
      uid,
      (list) => {
        setContacts(list)
        setContactsStatus('ready')
      },
      (e) => {
        setContactsStatus('error')
        onError(e)
      },
    )
    return () => {
      stopProfile()
      stopContacts()
    }
  }, [uid])

  const user: UserProfile | null = isFirebase
    ? authUser
      ? {
          name: profile?.name || authUser.displayName || authUser.email.split('@')[0],
          email: authUser.email,
          phone: profile?.phone ?? '',
        }
      : null
    : previewUser

  const settings: AppSettings = isFirebase ? { ...DEFAULT_SETTINGS, ...profile?.settings } : localSettings

  const resetSos = useCallback(() => {
    setSosStage('idle')
    setSosStartedAt(null)
    sosRunId.current += 1
    sosEventId.current = null
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    if (!isFirebase) throw new Error(NOT_CONFIGURED)
    return fbAuth.registerWithEmail(input)
  }, [])

  const login = useCallback(async (email: string, password: string) => {
    if (!isFirebase) throw new Error(NOT_CONFIGURED)
    return fbAuth.loginWithEmail(email, password)
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    if (!isFirebase) throw new Error(NOT_CONFIGURED)
    return fbAuth.requestPasswordReset(email.trim().toLowerCase())
  }, [])

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    if (!isFirebase) throw new Error(NOT_CONFIGURED)
    return fbAuth.changePassword(currentPassword, newPassword)
  }, [])

  const signOut = useCallback(async () => {
    resetSos()
    if (isFirebase) return fbAuth.logout()
    setPreviewUser(null)
    setContacts([])
    setLocalSettings(DEFAULT_SETTINGS)
    setAuthStatus('signed-out')
  }, [resetSos])

  const updateProfile = useCallback(
    async (patch: Pick<UserProfile, 'name' | 'phone'>) => {
      if (isFirebase) {
        if (!uid) throw new Error('Not signed in.')
        return db.saveProfile(uid, patch)
      }
      setPreviewUser((u) => (u ? { ...u, ...patch } : u))
    },
    [uid],
  )

  const addContact = useCallback(
    async (contact: Omit<EmergencyContact, 'id'>) => {
      if (contacts.length >= MAX_CONTACTS) throw new Error(`You can add up to ${MAX_CONTACTS} contacts.`)
      if (isFirebase) {
        if (!uid) throw new Error('Not signed in.')
        await db.addContactDoc(uid, contact)
        return
      }
      setContacts((prev) => [...prev, { ...contact, id: crypto.randomUUID() }])
    },
    [uid, contacts.length],
  )

  const updateContact = useCallback(
    async (contact: EmergencyContact) => {
      if (isFirebase) {
        if (!uid) throw new Error('Not signed in.')
        return db.updateContactDoc(uid, contact)
      }
      setContacts((prev) => prev.map((c) => (c.id === contact.id ? contact : c)))
    },
    [uid],
  )

  const deleteContact = useCallback(
    async (id: string) => {
      if (isFirebase) {
        if (!uid) throw new Error('Not signed in.')
        return db.deleteContactDoc(uid, id)
      }
      setContacts((prev) => prev.filter((c) => c.id !== id))
    },
    [uid],
  )

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      if (isFirebase) {
        if (!uid) throw new Error('Not signed in.')
        return db.saveSettings(uid, { ...settings, ...patch })
      }
      setLocalSettings((prev) => ({ ...prev, ...patch }))
    },
    [uid, settings],
  )

  const requestSos = useCallback(() => {
    setSosStage((s) => (s === 'active' ? s : 'confirming'))
    const siren = sirenRef.current
    if (siren && !alarmWasOn.current) {
      alarmWasOn.current = true
      siren
        .start()
        .then(() => setAlarmPlaying(true))
        .catch(() => setAlarmPlaying(false))
    }
  }, [])
  const cancelSos = useCallback(() => {
    setSosStage((s) => (s === 'confirming' ? 'idle' : s))
    if (!alarmWasOn.current) return
    alarmWasOn.current = false
    sirenRef.current?.stop()
    setAlarmPlaying(false)
  }, [])

  const toggleAlarm = useCallback(async () => {
    const siren = sirenRef.current
    if (!siren) return
    if (alarmPlaying) {
      siren.stop()
      setAlarmPlaying(false)
      return
    }
    try {
      await siren.start()
      alarmWasOn.current = true
      setAlarmPlaying(true)
    } catch {
      setAlarmPlaying(false)
    }
  }, [alarmPlaying])

  const activateSos = useCallback(() => {
    if (sosEventId.current === 'pending') return
    setSosStage('active')
    alarmWasOn.current = false
    setSosStartedAt(Date.now())
    sosEventId.current = 'pending'
    const runId = ++sosRunId.current
    if (isFirebase && uid) {
      db.logSosStart(uid, contacts.length)
        .then((id) => {
          if (sosRunId.current !== runId) {
            db.logSosEnd(uid, id, 'resolved').catch(() => {})
            return
          }
          sosEventId.current = id
        })
        .catch(() => {
          if (sosRunId.current === runId) sosEventId.current = null
          // Logging is best-effort; it must never block the emergency actions.
        })
    }
  }, [uid, contacts.length])

  const endSos = useCallback(() => {
    const id = sosEventId.current
    if (isFirebase && uid && id && id !== 'pending') db.logSosEnd(uid, id, 'resolved').catch(() => {})
    alarmWasOn.current = false
    sirenRef.current?.stop()
    setAlarmPlaying(false)
    resetSos()
  }, [uid, resetSos])

  const value = useMemo<AppState>(
    () => ({
      mode: backendMode,
      authStatus,
      uid: authUser?.uid ?? null,
      user,
      contacts,
      contactsStatus,
      dataError,
      settings,
      sosStage,
      sosStartedAt,
      alarmPlaying,
      register,
      login,
      resetPassword,
      changePassword,
      signOut,
      updateProfile,
      addContact,
      updateContact,
      deleteContact,
      updateSettings,
      requestSos,
      cancelSos,
      activateSos,
      endSos,
      toggleAlarm,
    }),
    // user and settings are derived each render from the state below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [authStatus, authUser, profile, previewUser, localSettings, contacts, contactsStatus, dataError, sosStage, sosStartedAt, alarmPlaying, register, login, resetPassword, changePassword, signOut, updateProfile, addContact, updateContact, deleteContact, updateSettings, requestSos, cancelSos, activateSos, endSos],
  )

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useApp(): AppState {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside AppProvider')
  return ctx
}
