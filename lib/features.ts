export type FeatureStatus = 'works' | 'limited' | 'backend' | 'unavailable'

export type Feature = {
  name: string
  status: FeatureStatus
  now: string
  needs: string
}

export const FEATURE_STATUS_LABEL: Record<FeatureStatus, string> = {
  works: 'Available on the web',
  limited: 'Manual or device-dependent',
  backend: 'Needs a service connection',
  unavailable: 'Not available on the web',
}

export const FEATURES: Feature[] = [
  {
    name: 'Registration & login',
    status: 'works',
    now: 'Firebase Authentication creates email/password accounts, restores signed-in sessions, and opens the dashboard.',
    needs: 'Email/password sign-in must be enabled and the deployed website domain authorized in Firebase Authentication.',
  },
  {
    name: 'Forgot / change password',
    status: 'works',
    now: 'Password reset emails and authenticated password changes use Firebase Authentication.',
    needs: 'Firebase email delivery and the deployed website domain must be configured.',
  },
  {
    name: 'Profile, settings & emergency contacts storage',
    status: 'works',
    now: 'Profile details, SOS settings, and emergency contacts sync to the signed-in user’s Firestore account.',
    needs: 'Firebase Authentication, Firestore, and deployed owner-only rules that permit these website operations.',
  },
  {
    name: 'Current GPS location',
    status: 'works',
    now: 'Uses your real browser/device location after you grant permission.',
    needs: 'A supported browser, an allowed location permission, and a secure website connection.',
  },
  {
    name: 'Nearby police stations',
    status: 'works',
    now: 'Searches OpenStreetMap for nearby stations and sorts results by distance. Listings may be incomplete.',
    needs: 'Location permission and an internet connection; station details depend on OpenStreetMap coverage.',
  },
  {
    name: 'Calling contacts & emergency numbers',
    status: 'limited',
    now: 'Opens a compatible phone dialer with the selected number. You review and place the call yourself.',
    needs: 'A device/browser with a phone handler; this website does not place calls automatically.',
  },
  {
    name: 'SOS messages to contacts',
    status: 'limited',
    now: 'Prepares an SOS message and map link in a compatible messaging or sharing app. You must press Send.',
    needs: 'A device/browser with a messaging or share handler; automatic SMS is not provided.',
  },
  {
    name: 'One-time location sharing',
    status: 'works',
    now: 'Shares or copies a map link for the location you choose to share.',
    needs: 'Location permission; you choose the recipient and send the link yourself.',
  },
  {
    name: 'Continuous live location sharing',
    status: 'limited',
    now: 'The location screen can refresh your position while it remains open. It does not stream location to contacts or other SafeHer accounts.',
    needs: 'Secure server storage and explicit, owner-authorized recipient access are not implemented.',
  },
  {
    name: 'Push notifications',
    status: 'backend',
    now: 'The browser notification permission can be requested, but SafeHer does not send notifications.',
    needs: 'A configured notification delivery service and user opt-in are not implemented.',
  },
  {
    name: 'SOS trigger while the website is closed',
    status: 'unavailable',
    now: 'The website can start SOS only after you open it and hold the on-screen SOS control.',
    needs: 'Web browsers do not provide a website with a background power-button or shake trigger.',
  },
]
