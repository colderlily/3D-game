import assert from 'node:assert/strict';
import test from 'node:test';
import { containsProfanity } from './chat-filter.js';

test('blocks profanity regardless of case and common punctuation obfuscation', () => {
  assert.equal(containsProfanity('That is SHIT.'), true);
  assert.equal(containsProfanity('f.u.c.k'), true);
  assert.equal(containsProfanity('sh1t'), true);
});

test('does not block safe words that contain profanity as a substring', () => {
  assert.equal(containsProfanity('classic adventure'), false);
  assert.equal(containsProfanity('pass the map'), false);
});

test('allows friendly chat', () => {
  assert.equal(containsProfanity('Hello, adventurers! Meet me by the village.'), false);
});
