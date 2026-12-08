// Login with password followed by an email code (spec 5.8). The auth client is
// passed in so this module stays free of React Native imports and runs under `node --test`.

import { CODE_LENGTH } from './signupCode.ts';

type AuthError = { code?: string; message: string } | null;

export interface LoginAuth {
  signInWithPassword(params: { email: string; password: string }): Promise<{ error: AuthError }>;
  signOut(params: { scope: 'local' }): Promise<{ error: AuthError }>;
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

/**
 * Checks the password, then drops that session at once so nothing stays stored
 * on the phone, and only then emails the login code.
 */
export async function requestLoginCode(auth: LoginAuth, email: string, password: string): Promise<string | null> {
  const login = await auth.signInWithPassword({ email, password });
  if (login.error) return describe(login.error);
  const logout = await auth.signOut({ scope: 'local' });
  if (logout.error) return describe(logout.error);
  const otp = await auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  return describe(otp.error);
}

/** Verifies the emailed code; on success Supabase creates the session. */
export async function verifyLoginCode(auth: LoginAuth, email: string, code: string): Promise<string | null> {
  if (code.length !== CODE_LENGTH) return `Introduz o código de ${CODE_LENGTH} dígitos.`;
  const { error } = await auth.verifyOtp({ email, token: code, type: 'email' });
  return describe(error);
}
