import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CARDS } from '../data/seedCards.ts';
import { sanitizeSettings, DEFAULT_SETTINGS } from './cardLogic.ts';
import {
  DEFAULT_HERO_CONFIG,
  DEFAULT_HERO_NAMES,
  buildCharacterFamilySummaries,
  getCardCharacterBaseName,
  isCardHero,
  sanitizeHeroConfig,
} from './heroLogic.ts';

test('default hero roster designates only a curated few characters as Heroes', () => {
  const summaries = buildCharacterFamilySummaries(SEED_CARDS, DEFAULT_HERO_CONFIG);
  const heroFamilies = summaries.filter((s) => s.isHero);
  const nonHeroFamilies = summaries.filter((s) => !s.isHero);

  assert.equal(heroFamilies.length, DEFAULT_HERO_NAMES.length);
  assert.ok(heroFamilies.length <= 8, 'Only a few characters should start as Heroes');
  assert.ok(nonHeroFamilies.length > heroFamilies.length * 5, 'Most characters should remain Non-Hero units');

  const terrabane = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1');
  const terrabaneLvl6 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl6');
  const malakor = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1');
  const ironclad = SEED_CARDS.find((c) => c.id === 'card-ironclad-lvl1');

  assert.ok(terrabane);
  assert.ok(terrabaneLvl6);
  assert.ok(malakor);
  assert.ok(ironclad);

  assert.equal(getCardCharacterBaseName(terrabaneLvl6), 'TERRABANE');
  assert.equal(isCardHero(terrabane, DEFAULT_HERO_CONFIG), true);
  assert.equal(isCardHero(terrabaneLvl6, DEFAULT_HERO_CONFIG), true);
  assert.equal(isCardHero(malakor, DEFAULT_HERO_CONFIG), true);
  assert.equal(isCardHero(ironclad, DEFAULT_HERO_CONFIG), false);
});

test('custom heroConfig promotes and demotes characters cleanly', () => {
  const ironclad = SEED_CARDS.find((c) => c.id === 'card-ironclad-lvl1')!;
  const customConfig = sanitizeHeroConfig({
    ...DEFAULT_HERO_CONFIG,
    heroNames: ['IRONCLAD'],
    circleShapeEnabled: false,
    playerFrameStyle: 'solar-crown',
    ringThickness: 20,
    glowIntensity: -5,
    circleScale: 3.0,
    fieldDividerStyle: 'carved-rune',
  });

  assert.equal(isCardHero(ironclad, customConfig), true);
  assert.equal(
    isCardHero(SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!, customConfig),
    false
  );
  assert.equal(customConfig.circleShapeEnabled, false);
  assert.equal(customConfig.playerFrameStyle, 'solar-crown');
  assert.equal(customConfig.ringThickness, 8);
  assert.equal(customConfig.glowIntensity, 0);
  assert.equal(customConfig.circleScale, 1.35);
  assert.equal(customConfig.fieldDividerStyle, 'carved-rune');
});

test('sanitizeSettings preserves and normalizes heroConfig', () => {
  const sanitized = sanitizeSettings({
    ...DEFAULT_SETTINGS,
    heroConfig: {
      ...DEFAULT_HERO_CONFIG,
      playerFrameStyle: 'emerald-grove',
      enemyFrameStyle: 'spiked-iron',
      playerRingColor: '#22c55e',
      enemyRingColor: '#94a3b8',
      stonePedestalSlots: false,
      customPlayerFrameUrl: '/assets/aistudio/player_hero_circle_frame_clean.png',
      customEnemyFrameUrl: 'data:image/png;base64,iVBORw0KGgo=',
    },
  });

  assert.equal(sanitized.heroConfig?.playerFrameStyle, 'emerald-grove');
  assert.equal(sanitized.heroConfig?.enemyFrameStyle, 'spiked-iron');
  assert.equal(sanitized.heroConfig?.playerRingColor, '#22c55e');
  assert.equal(sanitized.heroConfig?.enemyRingColor, '#94a3b8');
  assert.equal(sanitized.heroConfig?.stonePedestalSlots, false);
  assert.equal(
    sanitized.heroConfig?.customPlayerFrameUrl,
    '/assets/aistudio/player_hero_circle_frame_clean.png'
  );
  assert.equal(sanitized.heroConfig?.customEnemyFrameUrl, 'data:image/png;base64,iVBORw0KGgo=');
  assert.ok((sanitized.heroConfig?.heroNames.length ?? 0) >= 1);
});
