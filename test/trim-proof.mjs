import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';

const { displayName } = await import(pathToFileURL(process.argv[2]));
assert.equal(displayName('  Ada  '), 'Ada', 'extra spaces must be removed');
assert.equal(displayName('Ada Lovelace'), 'Ada Lovelace');
assert.equal(displayName('   '), '');
console.log('Dummy trim regression passed.');
