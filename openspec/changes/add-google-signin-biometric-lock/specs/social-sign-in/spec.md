# Spec Delta

## Purpose

Lets people sign up for and sign in to SpeedyMeal with a third-party identity provider instead of an email and password, starting with Google.

## ADDED Requirements

### Requirement: Continue with Google
The Auth screen SHALL offer a "Continue with Google" action in both Log In and Sign Up modes. Completing it SHALL sign the user in with a Supabase session tied to their Google identity, and the app SHALL show the signed-in experience.

#### Scenario: New user signs up with Google
- **WHEN** a person with no SpeedyMeal account taps "Continue with Google" and selects a Google account
- **THEN** a SpeedyMeal account is created for that Google identity
- **AND** the app shows the main tabs as a signed-in user

#### Scenario: Returning Google user signs in
- **WHEN** a person who previously signed up with Google taps "Continue with Google" and selects the same Google account
- **THEN** they are signed into their existing account, with their existing favourites

### Requirement: Account matching by verified email
When the Google account's email is verified and matches an existing confirmed SpeedyMeal account, signing in with Google SHALL resolve to that existing account and SHALL NOT create a duplicate.

#### Scenario: Email/password user signs in with Google
- **GIVEN** a confirmed account exists for `ana@example.com` created with email and password
- **WHEN** the user taps "Continue with Google" with the Google account `ana@example.com`
- **THEN** they are signed into the existing account
- **AND** they can still sign in later with their email and password

### Requirement: Google sign-in cancellation
If the user dismisses the Google account picker or cancels the flow, the app SHALL return to the Auth screen without showing an error and without changing the current state.

#### Scenario: User cancels the account picker
- **WHEN** the user taps "Continue with Google" and then dismisses the account picker
- **THEN** the Auth screen is shown with no error banner and the user is not signed in

### Requirement: Google sign-in failure feedback
If Google sign-in fails for any reason other than cancellation, the Auth screen SHALL show a readable error message in its existing error banner and the user SHALL remain signed out.

#### Scenario: Network failure during Google sign-in
- **WHEN** the user completes the Google account picker but the session cannot be established (for example, there is no connection)
- **THEN** an error banner explains that Google sign-in failed
- **AND** the user remains on the Auth screen, signed out

#### Scenario: Google Play Services unavailable on Android
- **WHEN** an Android device without usable Google Play Services taps "Continue with Google"
- **THEN** an error banner explains that Google sign-in is not available on this device

### Requirement: Google sign-in in progress state
While a Google sign-in is in progress, the Auth screen SHALL show a loading state and SHALL prevent starting another sign-in (Google or email) until it finishes.

#### Scenario: Double tap is ignored
- **WHEN** the user taps "Continue with Google" twice in quick succession
- **THEN** only one Google sign-in flow is started

### Requirement: Google unavailable in unsupported runtimes
When the app runs in a runtime that cannot perform native Google sign-in (Expo Go), the "Continue with Google" action SHALL be hidden, and email/password sign-in SHALL keep working unchanged.

#### Scenario: App opened in Expo Go
- **WHEN** the app runs inside Expo Go
- **THEN** the Auth screen shows only the email/password form, with no Google button

### Requirement: Provider sign-out
Signing out of SpeedyMeal SHALL also clear the Google sign-in state on the device, so that the next Google sign-in shows the account picker again rather than silently reusing the previous account.

#### Scenario: Sign out then sign in with Google again
- **GIVEN** the user is signed in with Google
- **WHEN** they sign out from the Profile screen and then tap "Continue with Google"
- **THEN** the Google account picker is shown
