# Proposal

## Why

SpeedyMeal only supports email/password sign-in (Supabase Auth). Typing an email and password on a phone is the main point where onboarding stalls. Once someone is signed in, the session stays active on the device indefinitely, and nothing protects it if someone else picks up the phone. Adding "Continue with Google" makes signing up quicker. An optional biometric lock (Face ID / Touch ID / fingerprint) protects the session that is already active, without asking for the password again.

Sign in with Apple is deliberately deferred to a follow-up change. It requires a paid Apple Developer Program membership, which the project does not have yet.

## What Changes

- Add a "Continue with Google" option on the Auth screen, in both Log In and Sign Up modes. It creates or signs into a Supabase account with the user's Google identity.
- A Google identity whose verified email matches an existing account resolves to that same SpeedyMeal account, so favourites and history are not split.
- Signing out also clears the Google session on the device, so the next Google sign-in shows the account picker again.
- Add an opt-in **biometric app lock**, turned on and off from a new "Security" section on the Profile screen. When it is on, the app asks for biometric (or device passcode) verification on a cold start with a restored session, and when it returns from the background after a short grace period. App content stays hidden until verification succeeds.
- The lock screen always lets the user sign out, so a user who cannot pass verification can still recover by signing in again.
- Move the app from Expo Go to an **Expo development build** (EAS), because native Google Sign-In and Face ID do not work in Expo Go. In Expo Go the app keeps working with email/password only: the Google button is hidden there.
- Add the Android application ID and the iOS/Android native configuration (Face ID usage description, Google URL scheme) required by these features.

## Capabilities

### New Capabilities
- `social-sign-in`: Signing in or signing up with a third-party identity provider (Google now; Apple later), including account matching by verified email, cancellation and error handling, and provider sign-out.
- `biometric-app-lock`: An optional, device-local biometric gate in front of an existing session. Covers enabling and disabling it, when the lock triggers, unlock and fallback behaviour, and the sign-out escape.

### Modified Capabilities
<!-- None: there are no existing specs under openspec/specs/. -->

## Impact

- **Code**: `src/context/AuthContext.tsx` (new Google sign-in action, sign-out clears the provider session and the lock preference), `src/screens/AuthScreen.tsx` (Google button and "or" divider), `src/screens/ProfileScreen.tsx` (Security section with the lock toggle), `src/navigation/AppNavigator.tsx` (shows a lock screen over the session), a new `LockScreen` and a lock context/hook.
- **Dependencies**: `@react-native-google-signin/google-signin`, `expo-local-authentication`, `expo-dev-client`, `expo-constants` (already transitively available).
- **Config**: `app.json` (plugins, `android.package`, Face ID permission string), new `eas.json`, and new public env vars for the Google OAuth client IDs.
- **External systems**: Google Cloud Console (OAuth consent screen, plus Web, iOS and Android client IDs, where the Android one needs the SHA-1 of the EAS signing key). Supabase dashboard (enable the Google provider and register the authorized client IDs).
- **Dev workflow**: development moves from Expo Go to EAS development builds. An Android build is free. Installing an iOS build on a physical iPhone requires the paid Apple Developer account, so iOS testing of the Google button and Face ID waits for that. The email flow stays testable in Expo Go.
- **Docs**: the README tech stack and Getting Started sections.
