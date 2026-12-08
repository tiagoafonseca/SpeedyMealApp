// Supabase Auth answers in English: known errors get a PT-PT explanation,
// anything else the screen's own generic message (spec 5.8).

export type AuthError = { code?: string; message: string } | null;

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Email ou password incorretos.',
  user_already_exists: 'Já existe uma conta com este email. Entra em vez de criar uma nova.',
  weak_password: 'A password tem de ter pelo menos 6 caracteres.',
  email_address_invalid: 'Este email não é válido.',
  over_email_send_rate_limit: 'Demasiados emails. Espera um minuto e tenta de novo.',
  over_request_rate_limit: 'Demasiadas tentativas. Espera um pouco e tenta de novo.',
};

export function authMessage(error: AuthError, fallback: string): string | null {
  if (!error) return null;
  return (error.code && MESSAGES[error.code]) || fallback;
}
