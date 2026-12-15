# Project memory

## Product intent & audience

- Personal safety app ("SOS") with Next.js web app and Kotlin Android companion.
- Core features: SOS emergency flow (hold-to-activate, siren alarm, emergency call button), SMS alerts to personal contacts with Google Maps link, live location sharing, contact management, status and settings screens.
- Audience: individual users managing their own emergency contacts and location; privacy-sensitive (owner-only data).

## Brand personality & voice

- Honest, transparent status messaging: UI must report real failures ("failed", "GPS unavailable") rather than showing fake/simulated success.
- No fake coordinates or placeholder data; every indicator reflects actual state.

## Visual design & UX direction

- SOS screen: hold-to-activate, emergency-call button retained above a Stop/Sound-the-alarm toggle for the siren; per-contact send status (sent/failed) with a retry button.
- Location screen: Start/Pause/Stop live-sharing controls with real status display; web fallback uploads GPS fixes every ~30s while page is open.
- Settings/status pages carry notices about configuration state (e.g., missing SMS provider).

## Decisions, constraints & rationale

- Framework: Next.js; native side is Kotlin Android (foreground service for live location, native siren).
- Auth: protected server routes verify the user's session; a route mints short-lived native sign-in tokens for the Kotlin service; store exposes auth `uid` directly (UserProfile lacks `uid`).
- Server routes: (1) emergency alerts — re-reads contacts from user's private Firestore, sends SMS per contact, logs attempts to a `sosAlerts` record; (2) live-location session endpoint matching the Kotlin service's expectations.
- Web live share writes to a `liveLocations` Firestore document; native service writes via its own auth.
- Firestore rules are owner-only with strict validation, extended for `liveLocations` and `sosAlerts`.
- SMS providers: Twilio or Vonage; without keys, alerts report "failed" honestly while manual SMS fallback still works.
- Secrets (service account JSON, SMS credentials) must live in deployment env config, never in code or memory.
- Sandbox has no Android device/SDK: alarm, GPS, background service, and notifications must be tested by the user on a real phone.
- Workspace is not git-connected; user must commit/push themselves. Workspace can be reset between sessions (happened once) — verify files exist before assuming prior work survived; Bolt Version History is the in-app recovery path.

## Open questions & assumptions

- Which SMS provider the user will configure (Twilio vs Vonage) is undecided.
- Whether Kotlin service's token flow matches the implemented route needs on-device verification.
- Assumed web live-share limitation (uploads only while location screen is open) is acceptable vs. a background web option.