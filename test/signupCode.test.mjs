import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  isEmailNotConfirmed,
  resendSignupCode,
  sanitizeCode,
  verifySignupCode,
} from '../src/lib/signupCode.ts';

// Stands in for supabase.auth: records each call and answers with `error`.
function fakeAuth(error = null) {
  const calls = [];
  return {
    calls,
    verifyOtp: async (params) => { calls.push(['verifyOtp', params]); return { error }; },
    resend: async (params) => { calls.push(['resend', params]); return { error }; },
  };
}

test('sanitizeCode keeps only the first six digits', () => {
  assert.equal(sanitizeCode(' 12a3-456 789'), '123456');
});

test('verifySignupCode sends the email and code as a signup verification', async () => {
  const auth = fakeAuth();

  const error = await verifySignupCode(auth, 'ana@example.com', '123456');

  assert.equal(error, null);
  assert.deepEqual(auth.calls, [
    ['verifyOtp', { email: 'ana@example.com', token: '123456', type: 'signup' }],
  ]);
});

test('verifySignupCode rejects a short code without calling the server', async () => {
  const auth = fakeAuth();

  const error = await verifySignupCode(auth, 'ana@example.com', '123');

  assert.equal(error, 'Introduz o código de 6 dígitos.');
  assert.deepEqual(auth.calls, []);
});

test('verifySignupCode explains a wrong or expired code', async () => {
  const auth = fakeAuth({ code: 'otp_expired', message: 'Token has expired or is invalid' });

  const error = await verifySignupCode(auth, 'ana@example.com', '000000');

  assert.equal(error, 'O código está errado ou expirou.');
});

test('resendSignupCode asks for a new signup email', async () => {
  const auth = fakeAuth();

  const error = await resendSignupCode(auth, 'ana@example.com');

  assert.equal(error, null);
  assert.deepEqual(auth.calls, [['resend', { type: 'signup', email: 'ana@example.com' }]]);
});

test('resendSignupCode explains the send rate limit', async () => {
  const auth = fakeAuth({ code: 'over_email_send_rate_limit', message: 'rate limit' });

  const error = await resendSignupCode(auth, 'ana@example.com');

  assert.equal(error, 'Demasiados emails. Espera um minuto e tenta de novo.');
});

test('resendSignupCode shows a PT-PT message for other server errors', async () => {
  const auth = fakeAuth({ message: 'Error sending confirmation email' });

  const error = await resendSignupCode(auth, 'ana@example.com');

  assert.equal(error, 'Não foi possível enviar o código. Tenta de novo.');
});

test('isEmailNotConfirmed recognises only the unconfirmed-email error', () => {
  assert.equal(isEmailNotConfirmed({ code: 'email_not_confirmed', message: 'x' }), true);
  assert.equal(isEmailNotConfirmed({ code: 'invalid_credentials', message: 'x' }), false);
  assert.equal(isEmailNotConfirmed(null), false);
});

test('verifySignupCode shows a PT-PT message for other server errors', async () => {
  const auth = fakeAuth({ message: 'Database error saving new user' });

  const error = await verifySignupCode(auth, 'ana@example.com', '123456');

  assert.equal(error, 'Não foi possível confirmar o código. Tenta de novo.');
});
