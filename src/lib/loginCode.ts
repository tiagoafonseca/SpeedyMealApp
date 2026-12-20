// Login with password followed by an email code (spec 5.8). The auth client is
// passed in so this module stays free of React Native imports and runs under `node --test`.

import { CODE_LENGTH, isEmailNotConfirmed } from './signupCode.ts';

type AuthError = { code?: string; message: string } | null;

/** Client that only checks passwords and stores no session. */
export interface PasswordAuth {
  signInWithPassword(params: { email: string; password: string }): Promise<{ error: AuthError }>;
  signOut(params: { scope: 'local' }): Promise<{ error: AuthError }>;
}

/** The app's client, whose session stays on the phone. */
export interface CodeAuth {
  signInWithOtp(params: { email: string; options: { shouldCreateUser: false } }): Promise<{ error: AuthError }>;
  verifyOtp(params: { email: string; token: string; type: 'email' }): Promise<{ error: AuthError }>;
}

// Supabase errors arrive in English; known codes get a PT-PT message (spec 5.8).
const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Email ou password incorretos.',
  otp_expired: 'O código está errado ou expirou.',
  over_email_send_rate_limit: 'Demasiados emails. Espera um minuto e tenta de novo.',
  over_request_rate_limit: 'Demasiadas tentativas. Espera um pouco e tenta de novo.',
};
const GENERIC = 'Não foi possível entrar. Tenta de novo.';

function describe(error: AuthError): string | null {
  if (!error) return null;
  return (error.code && MESSAGES[error.code]) || GENERIC;
}

/** Emails a login code to an existing account. */
export async function resendLoginCode(auth: CodeAuth, email: string): Promise<string | null> {
  const { error } = await auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  return describe(error);
}

/**
 * Checks the password on a client that stores nothing, drops that session, and
 * only then emails the login code. So the app is never signed in by the password
 * alone, even if it closes halfway.
 */
export async function requestLoginCode(
  passwordAuth: PasswordAuth,
  codeAuth: CodeAuth,
  email: string,
  password: string,
): Promise<{ error: string | null; needsConfirmation: boolean }> {
  const login = await passwordAuth.signInWithPassword({ email, password });
  if (login.error) return { error: describe(login.error), needsConfirmation: isEmailNotConfirmed(login.error) };
  const logout = await passwordAuth.signOut({ scope: 'local' });
  if (logout.error) return { error: describe(logout.error), needsConfirmation: false };
  return { error: await resendLoginCode(codeAuth, email), needsConfirmation: false };
}

/** Verifies the emailed code; on success Supabase creates the session. */
export async function verifyLoginCode(auth: CodeAuth, email: string, code: string): Promise<string | null> {
  if (code.length !== CODE_LENGTH) return `Introduz o código de ${CODE_LENGTH} dígitos.`;
  const { error } = await auth.verifyOtp({ email, token: code, type: 'email' });
  return describe(error);
}
