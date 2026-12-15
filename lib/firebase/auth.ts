import { FirebaseError } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth'
import { getFirebase } from './client'
import { createProfile } from './db'

export async function registerWithEmail(input: { name: string; email: string; phone: string; password: string }) {
  const { auth } = getFirebase()
  const email = input.email.trim().toLowerCase()
  const cred = await createUserWithEmailAndPassword(auth, email, input.password)
  await updateProfile(cred.user, { displayName: input.name }).catch(() => {})
  // The auth account already exists at this point. If the profile write fails (e.g. a transient
  // network error), AppProvider re-creates the missing profile once the user is signed in,
  // so we must not surface this as a failed registration.
  const profileSaved = await createProfile(cred.user.uid, { name: input.name, email, phone: input.phone }).then(
    () => true,
    () => false,
  )
  return { profileSaved }
}

export async function loginWithEmail(email: string, password: string) {
  await signInWithEmailAndPassword(getFirebase().auth, email.trim().toLowerCase(), password)
}

export async function logout() {
  await signOut(getFirebase().auth)
}

export async function requestPasswordReset(email: string) {
  await sendPasswordResetEmail(getFirebase().auth, email)
}

export async function currentIdToken(): Promise<string | null> {
  const user = getFirebase().auth.currentUser
  if (!user) return null
  return user.getIdToken()
}

export async function changePassword(currentPassword: string, newPassword: string) {
  const user = getFirebase().auth.currentUser
  if (!user?.email) throw new Error('You need to be logged in to change your password.')
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword))
  await updatePassword(user, newPassword)
}

const MESSAGES: Record<string, string> = {
  'auth/email-already-in-use': 'An account with this email already exists. Try logging in instead.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/weak-password': 'Password is too weak. Use at least 8 characters with a letter and a number.',
  'auth/invalid-credential': 'Email or password is incorrect.',
  'auth/wrong-password': 'Current password is incorrect.',
  'auth/user-not-found': 'Email or password is incorrect.',
  'auth/missing-email': 'Email address is required.',
  'auth/invalid-api-key': 'Firebase API key is invalid. Check the NEXT_PUBLIC_FIREBASE_* environment variables.',
  'auth/configuration-not-found': 'Email/password sign-in is not enabled in the Firebase console.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No internet connection. Check your network and try again.',
  'auth/operation-not-allowed': 'Email/password sign-in is not enabled in the Firebase console.',
  'auth/requires-recent-login': 'For security, log out and log in again before doing this.',
  'auth/unauthorized-domain': 'This domain is not authorized in Firebase Authentication settings.',
  'permission-denied': 'You do not have permission to do that. Check the Firestore security rules.',
  unavailable: 'Cannot reach the server. Check your connection and try again.',
}

export function friendlyError(err: unknown): string {
  if (err instanceof FirebaseError) return MESSAGES[err.code] ?? `Something went wrong (${err.code}). Please try again.`
  if (err instanceof Error) return err.message
  return 'Something went wrong. Please try again.'
}
