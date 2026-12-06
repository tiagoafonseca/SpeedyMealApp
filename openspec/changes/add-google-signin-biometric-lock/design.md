# Design

## Context

- Auth today is Supabase email/password. `AuthContext` exposes `signIn`, `signUp` and `signOut`, and keeps the `session` in sync via `onAuthStateChange`. The session is persisted in AsyncStorage (`src/lib/supabase.ts`).
- `RootNavigator` switches between `AuthNavigator` and `TabNavigator` purely on `session`, so any path that produces a Supabase session is picked up automatically.
- The project runs in **Expo Go** (SDK 54, New Architecture on). There are no `ios/` or `android/` folders (they are git-ignored, so the app uses CNG/prebuild). `app.json` has an iOS `bundleIdentifier` (`com.speedymeal.app`) but **no `android.package`**.
- The developer works on Windows, with no Mac and no paid Apple Developer account yet. iOS simulator builds can't be run locally, and installing on a physical iPhone needs the paid account.
- There is no test runner in the project. Today, verification means `npx tsc --noEmit` plus manual checks on a device.

## Goals / Non-Goals

**Goals:**
- Native Google sign-in that produces a normal Supabase session, so every downstream flow is unchanged.
- A biometric gate that sits entirely in the client, in front of the existing session.
- Keep Expo Go usable for the email/password flow while the native features need a dev build.
- Structure the provider code so Sign in with Apple can be added later without reshaping `AuthContext` or `AuthScreen`.

**Non-Goals:**
- Sign in with Apple (a follow-up change, once the Apple Developer account exists).
- Server-verified MFA (Supabase TOTP/phone). The biometric lock is not a server-side second factor.
- Hiding content in the OS app-switcher snapshot (privacy screen).
- Letting users link or unlink providers manually from the Profile screen.
- Web support for Google sign-in.

## Decisions

### D1. Native Google Sign-In + `signInWithIdToken` (over browser OAuth)
Use `@react-native-google-signin/google-signin` (the free "Original" `GoogleSignin` API) with its Expo config plugin. It returns a Google `idToken`, which goes to `supabase.auth.signInWithIdToken({ provider: 'google', token: idToken })`.
- *Why:* it uses the native account picker with no browser hop or redirect URL handling, it is Supabase's recommended mobile path, and `onAuthStateChange` picks the session up automatically.
- *Alternative:* `supabase.auth.signInWithOAuth` + `expo-web-browser` + deep link on `speedymeal://`. It works in Expo Go, but the UX is worse (a browser sheet, then redirect and PKCE code exchange) and it needs `detectSessionInUrl` handling. It was rejected because we are moving to dev builds anyway.
- `GoogleSignin.configure({ webClientId, iosClientId })` runs once at module load. `webClientId` must be the **Web** OAuth client, because that is the token audience Supabase validates.
- In Supabase's Google provider, enable "Skip nonce check": the iOS native SDK embeds a nonce that is not exposed to JS.

### D2. Runtime guard for Expo Go
Detect Expo Go with `Constants.executionEnvironment === ExecutionEnvironment.StoreClient`. In that case, don't import the Google module: require it lazily inside a small `src/lib/googleAuth.ts` wrapper, and set `isGoogleSignInAvailable = false` so the button is hidden.
- *Why:* importing a missing native module crashes on startup, and the developer still needs Expo Go on the iPhone until the Apple account exists.

### D3. Provider-agnostic auth action
Add `signInWithGoogle(): Promise<{ error: string | null; cancelled: boolean }>` to `AuthContext`. The Google-specific work (configure, `hasPlayServices`, `signIn`, mapping `statusCodes.SIGN_IN_CANCELLED` / `IN_PROGRESS` / `PLAY_SERVICES_NOT_AVAILABLE`) lives in `src/lib/googleAuth.ts`. `AuthScreen` renders a reusable `SocialButton` under an "or" divider.
- *Why:* Apple can later add `src/lib/appleAuth.ts` + `signInWithApple` + one more `SocialButton` without touching existing logic.
- `signOut` calls `GoogleSignin.signOut()` (best effort, errors ignored) before `supabase.auth.signOut()`.

### D4. Account matching relies on Supabase automatic identity linking
Supabase links a new OAuth identity to an existing user that has the same **verified** email. Google emails are verified, so a confirmed email/password user who taps Google lands in the same account and keeps their favourites. No custom code is needed. This is captured as a spec requirement, so it gets verified manually.

### D5. Biometric lock via `expo-local-authentication`, in a `BiometricLockContext`
- Capability check: `hasHardwareAsync()` + `isEnrolledAsync()`. The label comes from `supportedAuthenticationTypesAsync()` (FACIAL_RECOGNITION on iOS → "Face ID", FINGERPRINT on iOS → "Touch ID", otherwise "Fingerprint" / "Biometrics").
- Prompt: `authenticateAsync({ promptMessage: 'Unlock SpeedyMeal', disableDeviceFallback: false })`, so the device passcode is allowed as a fallback.
- Preference: a boolean in AsyncStorage under `speedymeal.biometricLock.enabled`. *Why AsyncStorage over SecureStore:* the flag isn't a secret, and tampering with it requires an unlocked device anyway. It also avoids another native dependency.
- State: `{ isAvailable, biometryLabel, isEnabled, isLocked, enable(), disable(), unlock() }`. `isLocked` starts as `true` when the stored flag is enabled and a session was restored. It is set to `true` again on resume.
- The provider sits inside `AuthProvider` in `App.tsx`, so it can see the `session` and reset itself on sign-out (when the `session` becomes null, clear the flag and set `isLocked = false`).

### D6. Resume detection uses `background`, not `inactive`
Track `AppState`. Record a timestamp when the state becomes `background`. On `active`, lock if the lock is enabled and more than 30 s have passed.
- *Why:* on iOS the Face ID prompt, Control Center and notification shade only move the app to `inactive`. Locking on `inactive` would cause an endless prompt loop. The 30 s grace period also covers the Google account picker on Android, which briefly backgrounds the app.

### D7. Lock rendered as an overlay in `RootNavigator`
When `session && isLocked`, render `<LockScreen />` as an absolutely positioned full-screen view above the `NavigationContainer`, and hide the Surprise FAB. The navigator stays mounted.
- *Why:* unmounting the navigator would lose the user's place (spec: "shows where the user left off"). A full opaque overlay hides content. While the stored flag is being read on cold start, the existing loading spinner stays up, so content never flashes.
- `LockScreen` auto-triggers `unlock()` on mount, and shows "Unlock" and "Sign out" buttons in the app's existing visual style.

### D8. Move to EAS development builds
Add `expo-dev-client` and an `eas.json` with a `development` profile (`developmentClient: true`, `distribution: internal`), plus `preview` and `production` profiles. Add `android.package: "com.speedymeal.app"`. Register these config plugins: `@react-native-google-signin/google-signin` (with `iosUrlScheme` = reversed iOS client ID) and `expo-local-authentication` (with `faceIDPermission`).
- Client IDs come from `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. These are public identifiers, not secrets. The iOS URL scheme has to be static in the plugin config, so `app.json` becomes `app.config.ts` to read it from env.
- The Android OAuth client needs the SHA-1 of the EAS-managed keystore (`eas credentials`). A second Android client is needed for any local debug keystore.

## Risks / Trade-offs

- [iOS can't be tested without the paid Apple account] → Develop and verify both features on an Android dev build first (it's free). The iOS config is written now and verified when the account exists, which is also when the Apple sign-in change starts.
- [SHA-1 / client ID misconfiguration causes `DEVELOPER_ERROR` on Android] → The setup tasks state each Console/Supabase step explicitly, and the README documents where each ID comes from.
- [The Supabase nonce check rejects iOS tokens] → Enable "Skip nonce check" for the Google provider (D1).
- [Automatic linking won't merge into an *unconfirmed* email/password account] → Accepted. Supabase handles this, and in practice the Google identity becomes the confirmed owner of the email. The behaviour is noted in the README.
- [The biometric lock is client-side only] → Accepted and stated in the Non-Goals. It protects a session on an unlocked phone. It is not a server second factor.
- [Biometrics removed after enabling the lock] → The device passcode fallback still unlocks, and "Sign out" is always available.
- [Expo Go divergence: the Google button is hidden, and Face ID in Expo Go falls back to passcode on iOS] → This is expected and documented. The dev build is the reference runtime.

## Migration Plan

1. Land the config and dependencies, then produce an Android development build with `eas build --profile development --platform android`. From then on, run `npx expo start --dev-client`.
2. Existing email/password users are unaffected. The lock is off by default, so nothing changes for anyone until they opt in.
3. Rollback: revert the change. Expo Go still runs the email flow. Leaving the Google provider enabled in Supabase is harmless.

## Open Questions

- Should the grace period (30 s) be user-configurable later? It doesn't affect this change: it is a constant now.
