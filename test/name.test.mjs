import assert from 'node:assert/strict';
import test from 'node:test';
import { displayName } from '../demo/name.mjs';

test('undefined name returns an empty string', () => {
  assert.equal(displayName(undefined), '');
});

test('null name returns an empty string', () => {
  assert.equal(displayName(null), '');
});

test('trims surrounding whitespace and preserves internal spaces', () => {
  assert.equal(displayName('  Ada  Lovelace  '), 'Ada  Lovelace');
});
