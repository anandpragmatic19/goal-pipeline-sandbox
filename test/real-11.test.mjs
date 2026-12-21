import assert from 'node:assert/strict';
import { test } from 'node:test';
import { displayName } from '../demo/name.mjs';

test('displayName keeps the first 40 code points after trimming', () => {
  const expected = 'a'.repeat(40);
  assert.equal(displayName(` \u200B${expected}bc\u200B\t`), expected);
});

test('displayName keeps a supplementary character whole at the limit', () => {
  const expected = `${'a'.repeat(39)}😀`;
  assert.equal(displayName(`${expected}b`), expected);
});

test('displayName preserves short names, internal spaces, and empty results', () => {
  assert.equal(displayName(' \u200BAda  Lovelace\u200B\t'), 'Ada  Lovelace');
  assert.equal(displayName(''), '');
  assert.equal(displayName(' \u200B\t'), '');
  assert.equal(displayName(null), '');
  assert.equal(displayName(42), '');
});
