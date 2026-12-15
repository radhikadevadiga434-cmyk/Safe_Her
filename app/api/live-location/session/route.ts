import { NextResponse, type NextRequest } from 'next/server'
import { initializeApp, getApps, cert, type App } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'

export const dynamic = 'force-dynamic'

/**
 * Exchanges a verified Firebase ID token for a custom token that the Android
 * foreground service signs in with. Called only by the native Kotlin
 * LocationShareService, which sends its bearer ID token once at start.
 */

function bad(code: string, status = 400) {
  return NextResponse.json({ error: code }, { status, headers: { 'Cache-Control': 'no-store' } })
}

function admin(): App | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!raw) return null
  try {
    const credential = cert(JSON.parse(raw))
    return getApps()[0] ?? initializeApp({ credential })
  } catch {
    return null
  }
}

export async function POST(request: NextRequest) {
  const app = admin()
  if (!app) return bad('server/misconfigured', 500)

  const authHeader = request.headers.get('authorization')
  const idToken = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null
  if (!idToken) return bad('auth/missing-token', 401)

  let uid: string
  try {
    uid = (await getAuth(app).verifyIdToken(idToken, true)).uid
  } catch {
    return bad('auth/invalid-token', 401)
  }

  try {
    const customToken = await getAuth(app).createCustomToken(uid)
    return NextResponse.json({ customToken }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return bad('server/token-mint-failed', 502)
  }
}
