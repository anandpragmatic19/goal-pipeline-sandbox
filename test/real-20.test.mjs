import assert from 'node:assert/strict';
import { test } from 'node:test';
import { displayName } from '../demo/name.mjs';

test('converts one internal thin space to an ordinary space', () => {
  assert.equal(displayName('a\u2009b'), 'a b');
});

test('converts two thin spaces without collapsing them', () => {
  assert.equal(displayName('a\u2009\u2009b'), 'a  b');
});
