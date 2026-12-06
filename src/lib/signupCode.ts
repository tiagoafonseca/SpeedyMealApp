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

function describe(error: CodeError): string | null {
  if (!error) return null;
  if (error.code === 'otp_expired') return 'That code is wrong or has expired.';
  if (error.code === 'over_email_send_rate_limit') return 'Too many emails. Wait a minute and try again.';
  return error.message;
}

export async function verifySignupCode(auth: CodeAuth, email: string, code: string): Promise<string | null> {
  if (code.length !== CODE_LENGTH) return `Enter the ${CODE_LENGTH}-digit code.`;
  const { error } = await auth.verifyOtp({ email, token: code, type: 'signup' });
  return describe(error);
}

export async function resendSignupCode(auth: CodeAuth, email: string): Promise<string | null> {
  const { error } = await auth.resend({ type: 'signup', email });
  return describe(error);
}

export function isEmailNotConfirmed(error: CodeError): boolean {
  return error?.code === 'email_not_confirmed';
}
