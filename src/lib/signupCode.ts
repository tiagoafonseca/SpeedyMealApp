// Email-code confirmation for new accounts. The auth client is passed in so
// this module stays free of React Native imports and can run under `node --test`.

export const CODE_LENGTH = 6;

type CodeError = { code?: string; message: string } | null;

interface CodeAuth {
  verifyOtp(params: { email: string; token: string; type: 'signup' }): Promise<{ error: CodeError }>;
  resend(params: { type: 'signup'; email: string }): Promise<{ error: CodeError }>;
}

export function sanitizeCode(text: string): string {
  return text.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

// Supabase answers in English; known errors get a PT-PT explanation, the rest a generic one (spec 5.8).
function describe(error: CodeError, fallback: string): string | null {
  if (!error) return null;
  if (error.code === 'otp_expired') return 'O código está errado ou expirou.';
  if (error.code === 'over_email_send_rate_limit') return 'Demasiados emails. Espera um minuto e tenta de novo.';
  return fallback;
}

export async function verifySignupCode(auth: CodeAuth, email: string, code: string): Promise<string | null> {
  if (code.length !== CODE_LENGTH) return `Introduz o código de ${CODE_LENGTH} dígitos.`;
  const { error } = await auth.verifyOtp({ email, token: code, type: 'signup' });
  return describe(error, 'Não foi possível confirmar o código. Tenta de novo.');
}

export async function resendSignupCode(auth: CodeAuth, email: string): Promise<string | null> {
  const { error } = await auth.resend({ type: 'signup', email });
  return describe(error, 'Não foi possível enviar o código. Tenta de novo.');
}

export function isEmailNotConfirmed(error: CodeError): boolean {
  return error?.code === 'email_not_confirmed';
}
