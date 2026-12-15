# SafeHer live location (Android)

## Flow

1. The user taps Start on a visible screen. The web app calls `SafeHerLocation.startSharing` with `uid`, `projectId`, `apiKey`, `appId`, `apiBaseUrl` (the app's own origin), and a fresh ID token from `auth.currentUser.getIdToken()`. The ID token is passed once.
2. The plugin checks permissions, then starts a foreground service of type `location`.
3. The service POSTs to `/api/live-location/session` with the ID token as a bearer credential.
4. The server verifies the ID token, including revocation, and returns a Firebase custom token for the same UID. It uses `FIREBASE_SERVICE_ACCOUNT_JSON`.
5. Native code signs in with `signInWithCustomToken` in a named Firebase app. The UID must match the requested UID.
6. Every upload uses `FirebaseAuth.currentUser.getIdToken()`. The Firebase SDK renews ID tokens itself. A 401 triggers one forced refresh, then the upload fails with `AUTH_EXPIRED`.
7. Stop sends a final `stopped` status, then signs out the native session. Pause keeps the session and removes location updates.

## Configuration

- Vercel environment variable `FIREBASE_SERVICE_ACCOUNT_JSON`: the service-account key JSON, set for Production and Preview and marked Sensitive. It must never be committed, logged, or prefixed with `NEXT_PUBLIC_`. The server returns `server/misconfigured` if it is missing or belongs to a different project than `NEXT_PUBLIC_FIREBASE_PROJECT_ID`.
- Android dependencies: Firebase BoM 35.2.0 and `firebase-auth`, in `variables.gradle` and `app/build.gradle`.
- Firebase Auth must allow the Vercel domain in its authorized domains list.

## Security

- The refresh token never leaves the Firebase SDK. The bridge has no field for one.
- The ID token is held only in the call that starts sharing and in the one exchange request. It is not stored in intents, preferences, or logs.
- The session endpoint accepts only a bearer token. It does not read cookies, sends `Cache-Control: no-store`, and returns only fixed error codes.
- The native Firebase session is kept in app-private storage by the Firebase SDK. It is removed on stop, sign-out, or a `startSharing` failure. If Android kills the process before stop, the session remains until the next stop or app data clear.
- No rate limiting exists on the session endpoint yet. Add it before production use.

## Battery

- Updates use high-accuracy GPS. The default interval is 30 seconds, and the allowed range is 15 to 300 seconds, set by `updateIntervalSeconds`.
- Shorter intervals keep the GPS radio active more often and drain the battery faster. Longer intervals save power but leave the viewer with older positions.
- If battery use is too high, switch the request to `PRIORITY_BALANCED_POWER_ACCURACY` in `LocationShareService.requestUpdates`.

## Not yet verified

- The Kotlin code has not been compiled. This sandbox has no JDK or Android SDK.
- Native sign-in with a web app ID in `appId` has not been tested. If sign-in fails with a configuration error, add `google-services.json` for `com.safeher.app` and use the Android app ID instead.
- Nothing has run on a device: start, pause, resume, stop, screen off for 10+ minutes, GPS off, airplane mode, revoked permission, and sign-out.
