import { Capacitor } from '@capacitor/core'
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { getAuth, indexedDBLocalPersistence, initializeAuth, type Auth } from 'firebase/auth'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { firebaseConfig, isFirebaseConfigured } from './config'

type FirebaseServices = { app: FirebaseApp; auth: Auth; db: Firestore }

let services: FirebaseServices | null = null

export function getFirebase(): FirebaseServices {
  if (!isFirebaseConfigured) throw new Error('Firebase is not configured.')
  if (services) return services

  const existing = getApps().length > 0
  const app = existing ? getApp() : initializeApp(firebaseConfig)
  // In the Capacitor WebView, getAuth() tries to load popup/redirect helpers that are unavailable;
  // initializeAuth with IndexedDB persistence keeps users signed in across app restarts.
  const auth = !existing && Capacitor.isNativePlatform() ? initializeAuth(app, { persistence: indexedDBLocalPersistence }) : getAuth(app)
  services = { app, auth, db: getFirestore(app) }
  return services
}
