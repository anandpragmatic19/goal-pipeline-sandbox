import assert from 'node:assert/strict';
import { test } from 'node:test';
import { displayName } from '../demo/name.mjs';

test('removes zero-width spaces at both edges', () => {
  assert.equal(displayName('\u200BAda Lovelace\u200B'), 'Ada Lovelace');
});

test('removes mixed edge whitespace and preserves internal spaces', () => {
  assert.equal(displayName(' \u200B\tAda  \u200BLovelace\n\u200B '), 'Ada  \u200BLovelace');
  assert.equal(displayName('\t Ada Lovelace \n'), 'Ada Lovelace');
  assert.equal(displayName(' \u200B\t\u200B '), '');
});

test('returns an empty string for empty input and non-strings', () => {
  assert.equal(displayName(''), '');
  assert.equal(displayName(), '');
  assert.equal(displayName(null), '');
  assert.equal(displayName(42), '');
});
