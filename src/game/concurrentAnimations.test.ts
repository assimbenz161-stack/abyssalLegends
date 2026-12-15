import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearSlotAnimIfMatch,
  hasSideActiveSlotAnim,
  setSlotAnimValue,
  slotAnimKey,
} from './concurrentAnimations';

test('supports 1000+ concurrent animation entries without overwriting sibling slots', () => {
  let active: Record<string, number> = {};
  for (let i = 0; i < 1000; i++) {
    const side = i % 2 === 0 ? 'player' : 'enemy';
    active = setSlotAnimValue(active, side, i, i + 1);
  }
  assert.equal(Object.keys(active).length, 1000);
  assert.equal(hasSideActiveSlotAnim(active, 'player'), true);
  assert.equal(hasSideActiveSlotAnim(active, 'enemy'), true);
  assert.equal(active[slotAnimKey('player', 0)], 1);
  assert.equal(active[slotAnimKey('enemy', 999)], 1000);
});

test('clearSlotAnimIfMatch preserves newer tokens on the same slot while clearing matching tokens', () => {
  let active: Record<string, number> = {};
  active = setSlotAnimValue(active, 'player', 2, 10);
  // Newer animation supersedes slot 2
  active = setSlotAnimValue(active, 'player', 2, 11);

  // Stale timer from token 10 must NOT clear token 11
  const afterStaleClear = clearSlotAnimIfMatch(active, 'player', 2, 10);
  assert.equal(afterStaleClear[slotAnimKey('player', 2)], 11);

  // Matching timer for token 11 clears the slot cleanly
  const afterValidClear = clearSlotAnimIfMatch(afterStaleClear, 'player', 2, 11);
  assert.equal(afterValidClear[slotAnimKey('player', 2)], undefined);
  assert.equal(hasSideActiveSlotAnim(afterValidClear, 'player'), false);
});

test('clearSlotAnimIfMatch supports object entries via custom token selector', () => {
  type AbilityEntry = { title: string; key: number };
  let active: Record<string, AbilityEntry> = {};
  active = setSlotAnimValue(active, 'enemy', 4, { title: 'FIRST', key: 101 });
  active = setSlotAnimValue(active, 'enemy', 4, { title: 'SECOND', key: 102 });

  const keepSecond = clearSlotAnimIfMatch(
    active,
    'enemy',
    4,
    { title: 'FIRST', key: 101 },
    (v) => v.key
  );
  assert.equal(keepSecond[slotAnimKey('enemy', 4)]?.title, 'SECOND');

  const cleared = clearSlotAnimIfMatch(
    keepSecond,
    'enemy',
    4,
    { title: 'SECOND', key: 102 },
    (v) => v.key
  );
  assert.equal(hasSideActiveSlotAnim(cleared, 'enemy'), false);
});
