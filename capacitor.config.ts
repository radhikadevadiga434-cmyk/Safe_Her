import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Capacitor wraps the existing SafeHer website. The Android WebView loads the deployed Vercel site,
 * so the website, API routes and Firebase setup stay exactly as they are on Vercel.
 * The native layer (foreground location service) is added in a later step.
 */
const config: CapacitorConfig = {
  appId: 'com.safeher.app',
  appName: 'SafeHer',
  // Capacitor requires this directory to exist. It is only a placeholder because the app
  // loads from server.url below. Next.js is not statically exported.
  webDir: 'www',
  server: {
    url: process.env.SAFEHER_WEB_URL ?? 'https://fix-safeher-authentication.vercel.app',
    cleartext: false,
  },
}

export default config
