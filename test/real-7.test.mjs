import assert from 'node:assert/strict';
import test from 'node:test';
import { displayName } from '../demo/name.mjs';

test('returns an empty name for non-string values', () => {
  assert.equal(displayName(42), '');
  assert.equal(displayName(false), '');
  assert.equal(displayName({}), '');
});

test('returns an empty name for null and undefined', () => {
  assert.equal(displayName(null), '');
  assert.equal(displayName(undefined), '');
});

test('trims surrounding whitespace and preserves internal spaces', () => {
  assert.equal(displayName('  Ada Lovelace  '), 'Ada Lovelace');
  assert.equal(displayName('\tAda  Lovelace\n'), 'Ada  Lovelace');
});
