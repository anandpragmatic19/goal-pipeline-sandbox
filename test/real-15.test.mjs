import assert from 'node:assert/strict';
import { test } from 'node:test';
import { displayName } from '../demo/name.mjs';

test('converts an internal non-breaking space to an ordinary space', () => {
  assert.equal(displayName('a\u00A0b'), 'a b');
});

test('preserves adjacent spaces when converting non-breaking spaces', () => {
  assert.equal(displayName('a\u00A0\u00A0b'), 'a  b');
});
