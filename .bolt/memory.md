# Project memory

## Product intent & audience

- Personal safety app ("SafeHer SOS") with Next.js web app and Kotlin Android companion.
- Core features: SOS emergency flow (hold-to-activate, countdown with cancel/"start now", continuous siren alarm with Stop/Sound toggle, emergency call button), SMS alerts to personal contacts with Google Maps link, live location sharing, contact management, status and settings screens.
- Audience: individual users managing their own emergency contacts and location; privacy-sensitive (owner-only data).

## Brand personality & voice

- Honest, transparent status messaging: UI must report real failures ("failed", "GPS unavailable"), never fake/simulated success or fabricated test results.
- No fake coordinates or placeholder data; every indicator reflects actual state.

## Visual design & UX direction

- SOS screen: 2-second hold-to-activate with vibration cue; emergency-call button retained above Stop-alarm/Sound-the-alarm toggle for the siren; countdown of 5 or 10 seconds (from settings) with Cancel and "Start now"; per-contact send status ("Alert sent"/"Alert failed") with retry button.
- Location screen: Start/Pause/Stop live-sharing controls with real status display; web fallback uploads GPS fixes every ~30s while page is open.
- Settings/status pages carry notices about configuration state (e.g., missing SMS provider).

## Decisions, constraints & rationale

- Framework: Next.js; native side is Kotlin Android (foreground service for live location, native siren).
- Auth: protected server routes verify the session; a route mints short-lived native sign-in tokens for the Kotlin service; store exposes auth `uid` directly (UserProfile lacks `uid`).
- Server routes: (1) emergency alerts — verifies login, re-reads contacts from user's private Firestore, sends SMS per contact with map link, logs attempts to a `sosAlerts` record; duplicate SOS activations guarded; (2) live-location session endpoint matching the Kotlin service's expectations.
- Web live share writes to a `liveLocations` Firestore document; native service writes via its own auth.
- Firestore rules are owner-only with strict validation, extended for `liveLocations` and `sosAlerts`; rules must be published in Firebase console by the user.
- Fixed siren race condition (2025 session): cancelling during countdown could race the async siren start — "stop" landed before start finished, leaving the alarm playing while UI showed off. Fixed with a generation guard in the siren controller; stale starts now throw so both callers record true state.
- SMS providers: Twilio or Vonage; without credentials, alerts report "failed" honestly; manual SMS button remains as backup. No real SMS or calls are ever sent from the sandbox (user constraint).
- Secrets (service-account JSON, SMS credentials) live only in deployment env config, never in code or memory.
- Sandbox has no Android device/SDK: alarm loudness/behaviour, GPS accuracy, background service, and notifications need on-device testing by the user.
- Workspace is not git-connected; user must commit/push. Workspace can reset between sessions (happened once; files survived the following session) — verify files exist before assuming prior work survived; Bolt Version History is the recovery path.

## Open questions & assumptions

- Which SMS provider the user will configure (Twilio vs Vonage) is undecided.
- Whether the Kotlin service's token flow matches the implemented route needs on-device verification.
- Assumed web live-share limitation (uploads only while location screen is open) is acceptable vs. a background web option.