# Spec Delta

## Purpose

Protects an already signed-in SpeedyMeal session on a shared or lost device by requiring biometric (or device passcode) verification before app content is shown.

## ADDED Requirements

### Requirement: Opt-in lock setting
The Profile screen SHALL show a Security section with a toggle to enable or disable the biometric lock. The lock SHALL be disabled by default. The toggle label SHALL name the device's biometric type, such as "Face ID", "Touch ID" or "Fingerprint".

#### Scenario: Default state
- **WHEN** a user signs in for the first time on a device
- **THEN** the biometric lock toggle is off

#### Scenario: Label matches the device
- **WHEN** the Profile screen is opened on an iPhone with Face ID
- **THEN** the toggle is labelled with "Face ID"

### Requirement: Enabling requires verification
Turning the lock on SHALL require a successful biometric verification at that moment. If verification fails or is cancelled, the lock SHALL stay off.

#### Scenario: User enables the lock
- **WHEN** the user turns the toggle on and passes the biometric prompt
- **THEN** the lock is enabled and the toggle stays on

#### Scenario: User cancels while enabling
- **WHEN** the user turns the toggle on and cancels the biometric prompt
- **THEN** the toggle returns to off and the lock stays disabled

### Requirement: Unavailable biometrics
If the device has no biometric hardware, or no biometrics enrolled, the toggle SHALL be disabled and SHALL show a short explanation of why.

#### Scenario: No biometrics enrolled
- **WHEN** the Profile screen is opened on a device with no enrolled face or fingerprint
- **THEN** the toggle cannot be switched on and a hint tells the user to set up biometrics in device settings

### Requirement: Disabling the lock
Turning the lock off SHALL take effect immediately and SHALL NOT require verification, because the user is already past the lock.

#### Scenario: User disables the lock
- **WHEN** the user turns the toggle off
- **THEN** the app no longer asks for verification on launch or resume

### Requirement: Lock on launch
When the lock is enabled and the app starts with a restored session, the app SHALL show the lock screen instead of any signed-in content until verification succeeds.

#### Scenario: Cold start with lock enabled
- **GIVEN** the lock is enabled and the user is signed in
- **WHEN** the app is launched from a terminated state
- **THEN** the lock screen is shown and the biometric prompt starts automatically
- **AND** no recipes, favourites or profile data are visible behind it

### Requirement: Lock on resume after grace period
When the lock is enabled, returning the app from the background after more than 30 seconds SHALL show the lock screen. Returning within 30 seconds, or transient interruptions that do not move the app to the background (such as the system biometric prompt itself), SHALL NOT trigger the lock.

#### Scenario: Return after a long absence
- **WHEN** the user backgrounds the app for 2 minutes and returns
- **THEN** the lock screen is shown

#### Scenario: Quick app switch
- **WHEN** the user backgrounds the app for 10 seconds and returns
- **THEN** the app resumes where it was, without a lock screen

### Requirement: Unlock and fallback
The lock screen SHALL unlock on successful biometric verification and SHALL allow the device passcode as a fallback. On failure or cancellation, the app SHALL stay locked and offer a way to try again.

#### Scenario: Successful unlock
- **WHEN** the user passes Face ID on the lock screen
- **THEN** the lock screen is dismissed and the app shows where the user left off

#### Scenario: Cancelled prompt
- **WHEN** the user cancels the biometric prompt
- **THEN** the lock screen remains with an "Unlock" button that re-opens the prompt

### Requirement: Sign-out escape
The lock screen SHALL offer a "Sign out" action that ends the session without verification, so a user who cannot verify can recover by signing in again.

#### Scenario: Sign out from lock screen
- **WHEN** the user taps "Sign out" on the lock screen
- **THEN** the session ends and the onboarding/auth flow is shown

### Requirement: Setting scope and reset
The lock setting SHALL be stored only on the device. It SHALL be reset to disabled when the user signs out, so another person signing in on the same device does not inherit it.

#### Scenario: Sign out resets the lock
- **GIVEN** the lock is enabled
- **WHEN** the user signs out and someone signs in on the same device
- **THEN** the lock toggle is off for the new session

### Requirement: Lock does not apply when signed out
The biometric lock SHALL never be shown while no user is signed in.

#### Scenario: Signed-out launch
- **WHEN** the app launches with no session
- **THEN** the onboarding screen is shown with no biometric prompt
