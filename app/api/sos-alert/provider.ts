/**
 * SMS providers for SOS alerts. Which one runs is decided by environment
 * variables on the server; nothing is hardcoded to a single vendor.
 *
 * - TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM_NUMBER: Twilio.
 * -Vonage: API_KEY/API_SECRET + VONAGE_FROM_NUMBER.
 * - None configured: every contact fails with server/provider-missing so the
 *   UI shows an honest failure instead of pretending to send.
 */

export type ContactTarget = { contactId: string; phone: string }
export type SendOutcome = { contactId: string; status: 'sent' | 'failed'; detail?: string }

type Provider = {
  name: string
  send: (recipients: { contactId: string; phone: string }[], text: string) => Promise<SendOutcome[]>
}

function twilio(): Provider | null {
  const sid = process.env.TWILIO_ACCOUNT_SID
  const token = process.env.TWILIO_AUTH_TOKEN
  const from = process.env.TWILIO_FROM_NUMBER
  if (!sid || !token || !from) return null
  return {
    name: 'twilio',
    send: async (recipients, text) =>
      Promise.all(
        recipients.map(async ({ contactId, phone }) => {
          try {
            const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
              method: 'POST',
              headers: {
                Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body: new URLSearchParams({ To: phone, From: from, Body: text }).toString(),
              signal: AbortSignal.timeout(15000),
            })
            if (!res.ok) {
              const detail = await res.text()
              return { contactId, status: 'failed' as const, detail: `twilio-${res.status}: ${detail.slice(0, 100)}` }
            }
            return { contactId, status: 'sent' as const }
          } catch (err) {
            return { contactId, status: 'failed' as const, detail: err instanceof Error ? err.message : 'network error' }
          }
        }),
      ),
  }
}

function vonage(): Provider | null {
  const key = process.env.VONAGE_API_KEY
  const secret = process.env.VONAGE_API_SECRET
  const from = process.env.VONAGE_FROM_NUMBER
  if (!key || !secret || !from) return null
  return {
    name: 'vonage',
    send: async (recipients, text) =>
      Promise.all(
        recipients.map(async ({ contactId, phone }) => {
          try {
            const res = await fetch('https://rest.nexmo.com/sms/json', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ api_key: key, api_secret: secret, to: phone, from, text }),
              signal: AbortSignal.timeout(15000),
            })
            if (!res.ok) {
              return { contactId, status: 'failed' as const, detail: `vonage-${res.status}` }
            }
            const data = (await res.json()) as {
              messages?: { status: string; 'error-text'?: string }[]
            }
            const first = data.messages?.[0]
            if (first && first.status !== '0') {
              return { contactId, status: 'failed' as const, detail: `vonage: ${first['error-text'] ?? first.status}` }
            }
            return { contactId, status: 'sent' as const }
          } catch (err) {
            return { contactId, status: 'failed' as const, detail: err instanceof Error ? err.message : 'network error' }
          }
        }),
      ),
  }
}

export function providerName(): string {
  return twilio()?.name ?? vonage()?.name ?? 'none'
}

export async function sendSms(recipients: ContactTarget[], text: string): Promise<SendOutcome[]> {
  const active = twilio() ?? vonage()
  if (!active) {
    return recipients.map(({ contactId }) => ({
      contactId,
      status: 'failed' as const,
      detail: 'No SMS provider is configured on the server. Add Twilio or Vonage credentials to send automatic alerts.',
    }))
  }
  return active.send(recipients, text)
}
