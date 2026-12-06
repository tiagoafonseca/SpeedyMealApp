# Tasks

## 1. Dev build setup

- [ ] 1.1 Install `expo-dev-client`, `expo-local-authentication` and `@react-native-google-signin/google-signin` with `npx expo install`, and verify that `npx expo install --check` reports no version mismatches
- [ ] 1.2 Convert `app.json` to `app.config.ts`: keep all existing fields, add `android.package: "com.speedymeal.app"`, add the `expo-local-authentication` plugin (`faceIDPermission`) and the `@react-native-google-signin/google-signin` plugin (`iosUrlScheme` from env). Verify that `npx expo config --type public` prints the plugins and the Android package
- [ ] 1.3 Add `eas.json` with `development` (`developmentClient`, internal distribution), `preview` and `production` profiles, and add `.env.example` with `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` / `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID`. Verify that `eas build:configure` doesn't ask to overwrite anything
- [ ] 1.4 Run `eas build --profile development --platform android`, install it on an Android device, and verify that the existing email/password login works in the dev client via `npx expo start --dev-client`

## 2. External provider configuration (manual, in consoles)

- [ ] 2.1 In Google Cloud Console, configure the OAuth consent screen and create the Web, iOS (`com.speedymeal.app`) and Android (`com.speedymeal.app` + EAS keystore SHA-1 from `eas credentials`) client IDs. Verify that all three IDs are recorded in `.env` (not committed)
- [ ] 2.2 In Supabase Auth → Providers → Google, enable the provider, set the Web client ID/secret, add the iOS and Android client IDs as authorized client IDs, and enable "Skip nonce check". Verify that the provider shows as enabled

## 3. Google sign-in

- [ ] 3.1 Create `src/lib/googleAuth.ts` with an Expo Go guard (`Constants.executionEnvironment`), lazy module loading, one-time `configure`, and a `signInWithGoogleIdToken()` that maps cancel / in-progress / Play Services errors. Verify that `npx tsc --noEmit` passes and the app still starts in Expo Go without crashing
- [ ] 3.2 Add `signInWithGoogle()` to `AuthContext`, calling `supabase.auth.signInWithIdToken({ provider: 'google' })`. Make `signOut` also clear the Google session (best effort). Verify that `npx tsc --noEmit` passes
- [ ] 3.3 Add a reusable `SocialButton` component and an "or" divider to `AuthScreen` in both modes, hidden when Google is unavailable, with a loading state that disables all submit actions while it runs. Verify in the Android dev build that the button appears, and in Expo Go that it is hidden
- [ ] 3.4 Manually verify the `social-sign-in` scenarios on the Android dev build: new Google signup, returning sign-in, a confirmed email/password account with the same email resolving to the same account (favourites kept), a cancelled picker showing no error, airplane mode showing an error banner, double tap starting one flow, and the picker showing again after sign-out

## 4. Biometric app lock

- [ ] 4.1 Create `src/context/BiometricLockContext.tsx` (availability and label detection, persisted `speedymeal.biometricLock.enabled` flag, `enable`/`disable`/`unlock`, `AppState` background timestamp with a 30 s grace period, and a reset on sign-out), then wrap it inside `AuthProvider` in `App.tsx`. Verify that `npx tsc --noEmit` passes
- [ ] 4.2 Create `src/screens/LockScreen.tsx` (auto-prompt on mount, plus "Unlock" and "Sign out" buttons in the app's theme). Render it as a full-screen overlay in `RootNavigator` when `session && isLocked`, hide the Surprise FAB, and keep the spinner up while the flag loads. Verify that no tab content is visible behind the overlay on cold start
- [ ] 4.3 Add a "Security" section to `ProfileScreen` with a `Switch` labelled with the biometric type. Enabling requires a successful prompt, cancelling reverts the switch, and the switch is disabled with a hint when biometrics are unavailable. Verify each state on the Android dev build (including a device or emulator with no fingerprint enrolled)
- [ ] 4.4 Manually verify the `biometric-app-lock` scenarios on the Android dev build: off by default, a cold start locks, backgrounding for more than 30 s locks, backgrounding for less than 30 s doesn't, the system prompt itself doesn't loop, a cancelled prompt leaves "Unlock", passcode fallback works, sign-out from the lock screen works, sign-out resets the toggle, and there is no prompt when signed out

## 5. Documentation and integration

- [ ] 5.1 Update `README.md` (tech stack: Google sign-in + biometric lock; Getting Started: dev build workflow, env vars, Google/Supabase setup, a note that Expo Go only supports email/password). Verify that the documented commands run as written
- [ ] 5.2 Run a final integration pass on the Android dev build: Google sign-in → enable the lock → kill the app → relaunch → unlock → sign out → email login. Then confirm that `npx tsc --noEmit` is clean

## Workflow follow-up

- When the Apple Developer account is active: build `--platform ios`, verify the Google + Face ID scenarios on an iPhone, then propose the `social-sign-in` delta for Sign in with Apple.
- Archive this change after review.
