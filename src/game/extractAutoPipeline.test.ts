import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseExtractAutoQuery,
  buildExtractAutoProfile,
  resolveCardForExtractAuto,
  POPULAR_EXTRACT_AUTO_COMMANDS,
} from './extractAutoPipeline';
import type { CardData } from '../types/game';

const MOCK_TERRABANE_LV6: CardData = {
  id: 'card-terrabane-lvl6',
  name: 'TERRABANE LVL 6',
  artKey: 'terrabane-lvl6',
  attack: 62,
  health: 95,
  power: 10,
  rarity: 'LEGENDARY',
  element: 'EARTH',
  effectText: 'Caldera Apex Strike & Super Power',
  cardFrame: 'default',
  cardStyle: 'classic',
  powerStyle: 'default',
  sockets: [],
};

const MOCK_MALAKOR: CardData = {
  id: 'card-malakor-lvl1',
  name: 'MALAKOR LVL 1',
  artKey: 'malakor-lvl1',
  attack: 45,
  health: 80,
  power: 8,
  rarity: 'LEGENDARY',
  element: 'FIRE',
  effectText: 'Volcanic Forge Cleave',
  cardFrame: 'default',
  cardStyle: 'classic',
  powerStyle: 'default',
  sockets: [],
};

test('parseExtractAutoQuery parses quotes, commands, tier levels, and inferred elements accurately', () => {
  const q1 = parseExtractAutoQuery('extract auto "terrabane lvl 6"');
  assert.equal(q1.cleanName, 'terrabane lvl 6');
  assert.equal(q1.parsedTier, 6);
  assert.equal(q1.inferredElement, 'EARTH');

  const q2 = parseExtractAutoQuery('extract auto "malakor forge"');
  assert.equal(q2.cleanName, 'malakor forge');
  assert.equal(q2.inferredElement, 'FIRE');

  const q3 = parseExtractAutoQuery('extract auto "glacial frost colossus tier 4"');
  assert.equal(q3.cleanName, 'glacial frost colossus tier 4');
  assert.equal(q3.parsedTier, 4);
  assert.equal(q3.inferredElement, 'FROST');

  const q4 = parseExtractAutoQuery('extract auto "shadow fiend"');
  assert.equal(q4.inferredElement, 'DARK');

  const q5 = parseExtractAutoQuery('');
  assert.equal(q5.cleanName, 'Terrabane LVL 6');
  assert.equal(q5.parsedTier, 6);
});

test('resolveCardForExtractAuto finds matching cards by name, tier, and artKey', () => {
  const cards = [MOCK_TERRABANE_LV6, MOCK_MALAKOR];
  const matched = resolveCardForExtractAuto('terrabane', 6, cards);
  assert.equal(matched?.id, 'card-terrabane-lvl6');

  const malakor = resolveCardForExtractAuto('malakor', 1, cards);
  assert.equal(malakor?.id, 'card-malakor-lvl1');

  const missing = resolveCardForExtractAuto('nonexistent monster', 1, cards);
  assert.equal(missing, null);
});

test('buildExtractAutoProfile synthesizes complete Extract Z, Z1, Z2, Z3, and Y specification for Terrabane LVL 6', () => {
  const profile = buildExtractAutoProfile('extract auto "terrabane lvl 6"', [MOCK_TERRABANE_LV6]);

  assert.equal(profile.tier, 6);
  assert.equal(profile.element, 'EARTH');
  assert.ok(profile.card !== null);

  // Extract Z
  assert.equal(profile.extractZ.fps, 60);
  assert.equal(profile.extractZ.backgroundCarving, 'pure-black-edge-flood');

  // Extract Z1
  assert.equal(profile.extractZ1.keepCardStatic, true);
  assert.equal(profile.extractZ1.hideArtworkOnBreakout, true);
  assert.equal(profile.extractZ1.boxWidthPct, 244);

  // Extract Z2
  assert.ok(profile.extractZ2.locationBgUrl.includes('terrabane_lvl4_location_bg'));
  assert.equal(profile.extractZ2.defaultShowLocation, true);

  // Extract Z3
  assert.ok(profile.extractZ3.heroImageUrl.includes('terrabane_lvl6_z3_hero_final'));
  assert.equal(profile.extractZ3.palmCoords.x, 827);
  assert.equal(profile.extractZ3.palmCoords.y, 396);
  assert.equal(profile.extractZ3.rulesVerified.rule1SolidBlack, true);
  assert.equal(profile.extractZ3.rulesVerified.rule2SafeMargins, true);
  assert.equal(profile.extractZ3.rulesVerified.rule3ExplicitTwoHands, true);

  // 3 Golden Rules in prompt
  assert.ok(profile.prompts.z3HeroPrompt.includes('GOLDEN RULE 1'));
  assert.ok(profile.prompts.z3HeroPrompt.includes('GOLDEN RULE 2'));
  assert.ok(profile.prompts.z3HeroPrompt.includes('GOLDEN RULE 3'));
  assert.ok(profile.prompts.z3HeroPrompt.includes('#000000'));
  assert.ok(profile.prompts.z3HeroPrompt.includes('clenched armored gauntlet'));
  assert.ok(profile.prompts.z3HeroPrompt.includes('casting palm'));

  // Card patch recommendation
  assert.equal(profile.recommendedCardPatch.superPowerCapMs, 6000);
  assert.equal(profile.recommendedCardPatch.attackBreakoutShowLocation, true);
});

test('POPULAR_EXTRACT_AUTO_COMMANDS contains valid prompt presets', () => {
  assert.ok(POPULAR_EXTRACT_AUTO_COMMANDS.length >= 6);
  for (const cmd of POPULAR_EXTRACT_AUTO_COMMANDS) {
    assert.ok(cmd.startsWith('extract auto '));
  }
});

test('buildExtractAutoProfile handles hero circle frame commands cleanly', () => {
  const playerFrameProfile = buildExtractAutoProfile('extract auto "player hero circle frame"', []);
  assert.ok(playerFrameProfile.extractZ3.heroImageUrl.includes('player_hero_circle_frame_clean.png'));
  assert.ok(playerFrameProfile.prompts.z3HeroPrompt.includes('HOLLOW empty center'));

  const enemyFrameProfile = buildExtractAutoProfile('extract auto "enemy hero circle frame"', []);
  assert.ok(enemyFrameProfile.extractZ3.heroImageUrl.includes('enemy_hero_circle_frame_clean.png'));
});
