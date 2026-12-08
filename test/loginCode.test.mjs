import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestLoginCode, verifyLoginCode } from '../src/lib/loginCode.ts';

// Stands in for supabase.auth: records each call; `errors` sets one method's error.
function fakeAuth(errors = {}) {
  const calls = [];
  const answer = (name) => async (params) => {
    calls.push([name, params]);
    return { error: errors[name] ?? null };
  };
  return {
    calls,
    signInWithPassword: answer('signInWithPassword'),
    signOut: answer('signOut'),
    signInWithOtp: answer('signInWithOtp'),
    verifyOtp: answer('verifyOtp'),
  };
}

test('requestLoginCode checks the password, drops that session, then emails a code', async () => {
  const auth = fakeAuth();

  const error = await requestLoginCode(auth, 'ana@example.com', 'segredo123');

  assert.equal(error, null);
  assert.deepEqual(auth.calls, [
    ['signInWithPassword', { email: 'ana@example.com', password: 'segredo123' }],
    ['signOut', { scope: 'local' }],
    ['signInWithOtp', { email: 'ana@example.com', options: { shouldCreateUser: false } }],
  ]);
});

test('requestLoginCode stops at a wrong password', async () => {
  const auth = fakeAuth({ signInWithPassword: { code: 'invalid_credentials', message: 'Invalid login credentials' } });

  const error = await requestLoginCode(auth, 'ana@example.com', 'errada');

  assert.equal(error, 'Email ou password incorretos.');
  assert.deepEqual(auth.calls.map(([name]) => name), ['signInWithPassword']);
});

test('requestLoginCode sends no code when the password session cannot be dropped', async () => {
  const auth = fakeAuth({ signOut: { message: 'network error' } });

  const error = await requestLoginCode(auth, 'ana@example.com', 'segredo123');

  assert.notEqual(error, null);
  assert.deepEqual(auth.calls.map(([name]) => name), ['signInWithPassword', 'signOut']);
});

test('requestLoginCode explains the email rate limit', async () => {
  const auth = fakeAuth({ signInWithOtp: { code: 'over_email_send_rate_limit', message: 'rate limit' } });

  const error = await requestLoginCode(auth, 'ana@example.com', 'segredo123');

  assert.equal(error, 'Demasiados emails. Espera um minuto e tenta de novo.');
});

test('verifyLoginCode verifies the code as an email login', async () => {
  const auth = fakeAuth();

  const error = await verifyLoginCode(auth, 'ana@example.com', '123456');

  assert.equal(error, null);
  assert.deepEqual(auth.calls, [['verifyOtp', { email: 'ana@example.com', token: '123456', type: 'email' }]]);
});

test('verifyLoginCode rejects a short code without calling the server', async () => {
  const auth = fakeAuth();

  const error = await verifyLoginCode(auth, 'ana@example.com', '12345');

  assert.equal(error, 'Introduz o código de 6 dígitos.');
  assert.deepEqual(auth.calls, []);
});

test('verifyLoginCode explains a wrong or expired code', async () => {
  const auth = fakeAuth({ verifyOtp: { code: 'otp_expired', message: 'Token has expired or is invalid' } });

  const error = await verifyLoginCode(auth, 'ana@example.com', '000000');

  assert.equal(error, 'O código está errado ou expirou.');
});
