import assert from 'node:assert/strict';
import { test } from 'node:test';
import { requestLoginCode, resendLoginCode, verifyLoginCode } from '../src/lib/loginCode.ts';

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

// The password is checked by `password`, a client that stores nothing; `app` is the app's client.
const request = (password, app, secret = 'segredo123') => requestLoginCode(password, app, 'ana@example.com', secret);
const names = (auth) => auth.calls.map(([name]) => name);

test('requestLoginCode checks the password apart from the app, then emails a code', async () => {
  const password = fakeAuth();
  const app = fakeAuth();

  assert.deepEqual(await request(password, app), { error: null, needsConfirmation: false });

  assert.deepEqual(password.calls, [
    ['signInWithPassword', { email: 'ana@example.com', password: 'segredo123' }],
    ['signOut', { scope: 'local' }],
  ]);
  assert.deepEqual(app.calls, [['signInWithOtp', { email: 'ana@example.com', options: { shouldCreateUser: false } }]]);
});

test('requestLoginCode stops at a wrong password', async () => {
  const password = fakeAuth({ signInWithPassword: { code: 'invalid_credentials', message: 'Invalid login credentials' } });
  const app = fakeAuth();

  assert.deepEqual(await request(password, app, 'errada'), {
    error: 'Email ou password incorretos.',
    needsConfirmation: false,
  });
  assert.deepEqual(names(password), ['signInWithPassword']);
  assert.deepEqual(app.calls, []);
});

test('requestLoginCode reports an account that still has to be confirmed', async () => {
  const password = fakeAuth({ signInWithPassword: { code: 'email_not_confirmed', message: 'Email not confirmed' } });
  const app = fakeAuth();

  assert.equal((await request(password, app)).needsConfirmation, true);
  assert.deepEqual(app.calls, []);
});

test('requestLoginCode sends no code when the password session cannot be dropped', async () => {
  const password = fakeAuth({ signOut: { message: 'network error' } });
  const app = fakeAuth();

  assert.notEqual((await request(password, app)).error, null);
  assert.deepEqual(app.calls, []);
});

test('requestLoginCode explains the email rate limit', async () => {
  const app = fakeAuth({ signInWithOtp: { code: 'over_email_send_rate_limit', message: 'rate limit' } });

  assert.equal((await request(fakeAuth(), app)).error, 'Demasiados emails. Espera um minuto e tenta de novo.');
});

test('resendLoginCode emails a new code without creating accounts', async () => {
  const app = fakeAuth();

  assert.equal(await resendLoginCode(app, 'ana@example.com'), null);
  assert.deepEqual(app.calls, [['signInWithOtp', { email: 'ana@example.com', options: { shouldCreateUser: false } }]]);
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
