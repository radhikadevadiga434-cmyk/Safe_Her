import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import type { AppSettings, EmergencyContact, UserProfile } from '@/lib/types'
import { getFirebase } from './client'

const userDoc = (uid: string) => doc(getFirebase().db, 'users', uid)
const contactsCol = (uid: string) => collection(getFirebase().db, 'users', uid, 'contacts')
const sosCol = (uid: string) => collection(getFirebase().db, 'users', uid, 'sosEvents')

export type StoredProfile = Partial<UserProfile> & { settings?: Partial<AppSettings> }

export function createProfile(uid: string, profile: UserProfile) {
  return setDoc(userDoc(uid), { ...profile, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true })
}

export function saveProfile(uid: string, patch: Pick<UserProfile, 'name' | 'phone'>) {
  return setDoc(userDoc(uid), { ...patch, updatedAt: serverTimestamp() }, { merge: true })
}

export function saveSettings(uid: string, settings: AppSettings) {
  return setDoc(userDoc(uid), { settings, updatedAt: serverTimestamp() }, { merge: true })
}

export function subscribeProfile(uid: string, onData: (p: StoredProfile | null) => void, onError: (e: Error) => void) {
  return onSnapshot(userDoc(uid), (snap) => onData(snap.exists() ? (snap.data() as StoredProfile) : null), onError)
}

export function subscribeContacts(uid: string, onData: (c: EmergencyContact[]) => void, onError: (e: Error) => void) {
  return onSnapshot(
    query(contactsCol(uid), orderBy('createdAt', 'asc')),
    (snap) =>
      onData(
        snap.docs.map((d) => {
          const data = d.data()
          return { id: d.id, name: data.name ?? '', phone: data.phone ?? '', relation: data.relation ?? '' }
        }),
      ),
    onError,
  )
}

export function addContactDoc(uid: string, contact: Omit<EmergencyContact, 'id'>) {
  return addDoc(contactsCol(uid), { ...contact, createdAt: serverTimestamp(), updatedAt: serverTimestamp() })
}

export function updateContactDoc(uid: string, { id, ...contact }: EmergencyContact) {
  return updateDoc(doc(contactsCol(uid), id), { ...contact, updatedAt: serverTimestamp() })
}

export function deleteContactDoc(uid: string, id: string) {
  return deleteDoc(doc(contactsCol(uid), id))
}

/** Records that the user started an SOS. This is an audit log only; it does not notify anyone. */
export async function logSosStart(uid: string, contactCount: number) {
  const ref = await addDoc(sosCol(uid), { status: 'active', contactCount, startedAt: serverTimestamp() })
  return ref.id
}

export function logSosEnd(uid: string, id: string, outcome: 'resolved') {
  return updateDoc(doc(sosCol(uid), id), { status: outcome, endedAt: serverTimestamp() })
}
