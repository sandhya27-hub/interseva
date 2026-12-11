import test from 'node:test';
import assert from 'node:assert/strict';
import {formatAuthError, formatUserFacingError} from './authErrors';
import {isStylePreviewRoute, resolveRoute} from './routes';
import {colorCatalog, layout, spacing, typeScale} from '../styles/tokens';

test('resolveRoute handles root, trailing slashes, style-preview, login, and signup', () => {
  assert.equal(resolveRoute('/'), '/');
  assert.equal(resolveRoute(''), '/');
  assert.equal(resolveRoute('/style-preview'), '/style-preview');
  assert.equal(resolveRoute('/style-preview/'), '/style-preview');
  assert.equal(resolveRoute('/login'), '/login');
  assert.equal(resolveRoute('/login/'), '/login');
  assert.equal(resolveRoute('/signup'), '/signup');
  assert.equal(resolveRoute('/dashboard'), '/dashboard');
  assert.equal(resolveRoute('/dashboard/'), '/dashboard');
  assert.equal(resolveRoute('/unknown-path'), '/');
});

test('isStylePreviewRoute detects style-preview cleanly', () => {
  assert.equal(isStylePreviewRoute('/style-preview'), true);
  assert.equal(isStylePreviewRoute('/login'), false);
  assert.equal(isStylePreviewRoute('/'), false);
});

test('formatAuthError translates Firebase Auth codes into clear messages', () => {
  assert.match(formatAuthError({code: 'auth/invalid-credential'}), /did not match/i);
  assert.match(formatAuthError({code: 'auth/operation-not-allowed'}), /Firebase console/i);
  assert.match(formatAuthError({code: 'auth/weak-password'}), /6 characters/i);
});

test('formatUserFacingError unwraps JSON FirestoreErrorInfo instead of leaking raw JSON', () => {
  const rawPermissionError = new Error(
    JSON.stringify({
      error: 'Missing or insufficient permissions.',
      operationType: 'get',
      path: 'userDomainProfiles/uid_system-design',
    }),
  );
  const formatted = formatUserFacingError(rawPermissionError, 'Fallback');
  assert.equal(formatted.startsWith('{'), false);
  assert.match(formatted, /sign/i);
});

test('color palette stays strictly within 6 named design tokens', () => {
  assert.equal(colorCatalog.length, 6);
  for (const token of colorCatalog) {
    assert.match(token.hex, /^#[0-9A-F]{6}$/);
  }
});

test('spacing scale follows 8px grid (with 4px half-step and 1px hairline)', () => {
  for (const [key, value] of Object.entries(spacing)) {
    const px = Number.parseInt(value, 10);
    if (key === 'px') {
      assert.equal(px, 1);
    } else if (key === '0.5') {
      assert.equal(px, 4);
    } else {
      assert.equal(px % 8, 0, `Spacing token ${key} (${value}) must be a multiple of 8px`);
    }
  }
});

test('type scale defines deliberate line heights and weights for every size', () => {
  for (const [name, spec] of Object.entries(typeScale)) {
    assert.ok(spec.size.endsWith('rem'), `${name} size must be in rem`);
    assert.ok(Number.parseFloat(spec.lineHeight) >= 1.0, `${name} lineHeight must be valid`);
    assert.ok(spec.letterSpacing.endsWith('em'), `${name} letterSpacing must be in em`);
  }
  assert.equal(layout.maxContentWidth, '1120px');
});
