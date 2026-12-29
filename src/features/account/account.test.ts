import assert from 'node:assert/strict';
import { test } from 'node:test';
import { check, explain, looksLikeEmail, readCredentials } from './account.ts';

test('emails', () => {
  for (const good of ['ana@example.com', ' ana+focus@mail.example.co ']) {
    assert.ok(looksLikeEmail(good), good);
  }
  for (const bad of ['', 'ana', 'ana@', 'ana@example', '@example.com', 'a b@example.com']) {
    assert.ok(!looksLikeEmail(bad), bad);
  }
});

test('form data turns into credentials, whatever arrives', () => {
  assert.deepEqual(readCredentials({ email: ' ana@example.com ', password: ' keep me ' }), {
    email: 'ana@example.com',
    password: ' keep me ',
  });
  assert.deepEqual(readCredentials({ email: ['x'], password: undefined }), {
    email: '',
    password: '',
  });
});

// FR-ACC-01.AC1
test('signing up asks for 8 characters, signing in does not', () => {
  const short = { email: 'ana@example.com', password: '1234567' };
  assert.match(check(short, 'sign-up')?.password ?? '', /at least 8/);
  assert.equal(check(short, 'sign-in'), null);
  assert.equal(check({ ...short, password: '12345678' }, 'sign-up'), null);
});

test('a password bcrypt would cut is refused, counted in bytes', () => {
  const email = 'ana@example.com';
  assert.equal(check({ email, password: 'a'.repeat(72) }, 'sign-up'), null);
  assert.match(check({ email, password: 'a'.repeat(73) }, 'sign-up')?.password ?? '', /too long/);
  assert.match(check({ email, password: 'ñ'.repeat(37) }, 'sign-up')?.password ?? '', /too long/);
});

test('empty fields are both named', () => {
  assert.deepEqual(check({ email: '', password: '' }, 'sign-in'), {
    email: 'Enter your email.',
    password: 'Enter your password.',
  });
});

test('answers from the server land where they can be fixed', () => {
  assert.ok(explain({ code: 'invalid_credentials' }, 'sign-in').errors.password);
  assert.equal(explain({ code: 'user_already_exists' }, 'sign-up').taken, true);
  assert.match(explain({ status: 429 }, 'sign-in').errors.form ?? '', /Too many tries/);
  assert.match(explain({ status: 0 }, 'sign-up').errors.form ?? '', /create the account/);
});
