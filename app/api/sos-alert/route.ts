import { NextResponse, type NextRequest } from 'next/server'
import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { sendSms, providerName } from './provider'

export const maxDuration = 60
export const dynamic = 'force-dynamic'

const MAX_MESSAGE_LENGTH = 600

type AlertPayload = { message?: unknown; mapUrl?: unknown }

function bad(code: string, status = 400) {
  return NextResponse.json({ error: code }, { status, headers: { 'Cache-Control': 'no-store' } })
}

function admin() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!raw) return null
  try {
    const credential = cert(JSON.parse(raw))
    const existing = getApps()[0]
    if (existing) return existing
    return initializeApp({ credential })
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

  let body: AlertPayload
  try {
    body = (await request.json()) as AlertPayload
  } catch {
    return bad('server/bad-request')
  }

  const message = typeof body.message === 'string' ? body.message.trim().slice(0, MAX_MESSAGE_LENGTH) : ''
  const mapUrl = typeof body.mapUrl === 'string' && /^https:\/\//.test(body.mapUrl) ? body.mapUrl : null
  if (!message) return bad('server/bad-request')

  // Contacts are re-read server-side from the caller's own account so a client
  // cannot choose arbitrary phone numbers to message.
  const snap = await getFirestore(app).collection('users').doc(uid).collection('contacts').get()
  const contacts = snap.docs
    .map((d) => {
      const data = d.data() as { name?: unknown; phone?: unknown }
      return { id: d.id, name: String(data.name ?? ''), phone: String(data.phone ?? '') }
    })
    .filter((c) => /^\+?[0-9 ()-]{6,16}$/.test(c.phone))

  if (contacts.length === 0) return bad('server/no-contacts')

  let outcomes: { contactId: string; status: 'sent' | 'failed'; detail?: string }[]
  try {
    outcomes = await sendSms(
      contacts.map((c) => ({ contactId: c.id, phone: c.phone })),
      message + (mapUrl ? ` Map: ${mapUrl}` : ''),
    )
  } catch (err) {
    return bad(`server/provider-error:${(err instanceof Error ? err.message : 'unknown').slice(0, 120)}`, 502)
  }

  try {
    await getFirestore(app)
      .collection('users')
      .doc(uid)
      .collection('sosAlerts')
      .add({
        message,
        mapUrl,
        provider: providerName(),
        results: outcomes.map((o) => ({ contactId: o.contactId, status: o.status, detail: o.detail ?? null })),
        createdAt: FieldValue.serverTimestamp(),
      })
  } catch {
    // Logging is best-effort; the contact alert outcome matters more.
  }

  const anySent = outcomes.some((o) => o.status === 'sent')
  return NextResponse.json(
    { results: outcomes, status: anySent ? 'sent' : 'failed' },
    { status: anySent ? 200 : 502, headers: { 'Cache-Control': 'no-store' } },
  )
}
