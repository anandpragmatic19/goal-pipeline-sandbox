import assert from 'node:assert/strict';
import { test } from 'node:test';
import { displayName } from '../demo/name.mjs';

test('canonically equivalent names return the same NFC string after trimming', () => {
  const expected = 'Caf\u00E9  Noir';
  assert.equal(displayName(' \u200BCaf\u00E9  Noir\u200B '), expected);
  assert.equal(displayName(' \u200BCafe\u0301  Noir\u200B '), expected);
});

test('normalization happens before the 40-code-point limit', () => {
  const prefix = '😀'.repeat(38);
  assert.equal(displayName(`${prefix}e\u0301xy`), `${prefix}\u00E9x`);
});

test('empty and non-string inputs return an empty string', () => {
  for (const input of ['', ' \u200B\t', null, undefined, 42]) {
    assert.equal(displayName(input), '');
  }
});
