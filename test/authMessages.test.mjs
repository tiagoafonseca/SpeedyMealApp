import assert from 'node:assert/strict';
import { test } from 'node:test';
import { authMessage } from '../src/lib/authMessages.ts';

const generic = 'Não foi possível entrar. Tenta de novo.';

test('authMessage explains the Supabase errors people hit when signing in or up', () => {
  assert.equal(authMessage({ code: 'invalid_credentials', message: 'Invalid login credentials' }, generic), 'Email ou password incorretos.');
  assert.equal(authMessage({ code: 'user_already_exists', message: 'User already registered' }, generic), 'Já existe uma conta com este email. Entra em vez de criar uma nova.');
  assert.equal(authMessage({ code: 'weak_password', message: 'Password should be at least 6 characters.' }, generic), 'A password tem de ter pelo menos 6 caracteres.');
  assert.equal(authMessage({ code: 'email_address_invalid', message: 'Email address is invalid' }, generic), 'Este email não é válido.');
  assert.equal(authMessage({ code: 'over_email_send_rate_limit', message: 'x' }, generic), 'Demasiados emails. Espera um minuto e tenta de novo.');
  assert.equal(authMessage({ code: 'over_request_rate_limit', message: 'x' }, generic), 'Demasiadas tentativas. Espera um pouco e tenta de novo.');
});

test('authMessage shows the screen\'s own fallback for anything else, never the English text', () => {
  assert.equal(authMessage({ message: 'Database error saving new user' }, generic), generic);
  assert.equal(authMessage({ code: 'unexpected_failure', message: 'boom' }, 'Não foi possível enviar o email.'), 'Não foi possível enviar o email.');
});

test('authMessage returns null when there is no error', () => {
  assert.equal(authMessage(null, generic), null);
});
