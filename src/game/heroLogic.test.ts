import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CARDS, SEED_SPELL_CARDS } from '../data/seedCards.ts';
import { sanitizeSettings, DEFAULT_SETTINGS } from './cardLogic.ts';
import {
  ARENA_FIELD_AND_PILE_PRESETS,
  DEFAULT_HERO_CONFIG,
  DEFAULT_HERO_NAMES,
  buildCharacterFamilySummaries,
  getCardCharacterBaseName,
  isCardHero,
  resolveHeroEffectiveAttack,
  sanitizeHeroConfig,
  shouldDisplayHeroAttack,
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

test('sanitizeHeroConfig normalizes hero dimensions, scale, and type/power adjustments with safe bounds', () => {
  const custom = sanitizeHeroConfig({
    ...DEFAULT_HERO_CONFIG,
    heroScale: 4.5,
    heroWidthScale: 280,
    heroHeightScale: 320,
    heroOffsetX: 85,
    heroOffsetY: -45,
    typeSize: 180,
    typeOffsetX: -25,
    typeOffsetY: 15,
    powerSize: 220,
    powerOffsetX: 30,
    powerOffsetY: -10,
  });

  assert.equal(custom.heroScale, 4.5);
  assert.equal(custom.heroWidthScale, 280);
  assert.equal(custom.heroHeightScale, 320);
  assert.equal(custom.heroOffsetX, 85);
  assert.equal(custom.heroOffsetY, -45);
  assert.equal(custom.typeSize, 180);
  assert.equal(custom.typeOffsetX, -25);
  assert.equal(custom.typeOffsetY, 15);
  assert.equal(custom.powerSize, 220);
  assert.equal(custom.powerOffsetX, 30);
  assert.equal(custom.powerOffsetY, -10);

  // Clamping test
  const clamped = sanitizeHeroConfig({
    ...DEFAULT_HERO_CONFIG,
    heroScale: 99.0, // should clamp to 5.0
    heroWidthScale: 1000, // should clamp to 400
    heroHeightScale: 10, // should clamp to 40
    heroOffsetX: 500, // should clamp to 300
    heroOffsetY: -500, // should clamp to -300
    typeSize: 500, // should clamp to 300
    powerSize: 5, // should clamp to 30
  });

  assert.equal(clamped.heroScale, 5.0);
  assert.equal(clamped.heroWidthScale, 400);
  assert.equal(clamped.heroHeightScale, 40);
  assert.equal(clamped.heroOffsetX, 300);
  assert.equal(clamped.heroOffsetY, -300);
  assert.equal(clamped.typeSize, 300);
  assert.equal(clamped.powerSize, 30);
  assert.equal(DEFAULT_HERO_CONFIG.typeAutoMagnet, true);
  assert.equal(DEFAULT_HERO_CONFIG.powerAutoMagnet, true);
  assert.equal(clamped.typeAutoMagnet, true);
  assert.equal(clamped.powerAutoMagnet, true);

  const manualMagnet = sanitizeHeroConfig({
    ...DEFAULT_HERO_CONFIG,
    typeAutoMagnet: false,
    powerAutoMagnet: false,
  });
  assert.equal(manualMagnet.typeAutoMagnet, false);
  assert.equal(manualMagnet.powerAutoMagnet, false);
});

test('heroNoAttack zeroes base hero attack until weapons grant bonus attack and hides hero attack display', () => {
  assert.equal(DEFAULT_HERO_CONFIG.heroNoAttack, false);
  const unarmed = sanitizeHeroConfig({
    ...DEFAULT_HERO_CONFIG,
    heroNoAttack: true,
  });
  assert.equal(unarmed.heroNoAttack, true);

  assert.equal(resolveHeroEffectiveAttack(13, unarmed, 0), 0);
  assert.equal(shouldDisplayHeroAttack(0, true), false);
  assert.equal(shouldDisplayHeroAttack(0, false), true);

  // Future weapon equipped adds weaponAttackBonus -> attack reappears!
  const armedWithWeapon = resolveHeroEffectiveAttack(13, unarmed, 7);
  assert.equal(armedWithWeapon, 7);
  assert.equal(shouldDisplayHeroAttack(armedWithWeapon, true), true);

  // Standard armed hero without heroNoAttack preserves base + weapon attack
  assert.equal(resolveHeroEffectiveAttack(13, DEFAULT_HERO_CONFIG, 5), 18);
});

test('ARENA_FIELD_AND_PILE_PRESETS includes campaign banner, map, stage orb, and boss skull targets', () => {
  const topBannerPresets = ARENA_FIELD_AND_PILE_PRESETS.filter((p) =>
    p.targetKeys.includes('campaign-top-banner')
  );
  const mapPresets = ARENA_FIELD_AND_PILE_PRESETS.filter((p) =>
    p.targetKeys.includes('campaign-map-bg')
  );
  const skullPresets = ARENA_FIELD_AND_PILE_PRESETS.filter((p) =>
    p.targetKeys.includes('campaign-boss-skull')
  );
  const orbPresets = ARENA_FIELD_AND_PILE_PRESETS.filter((p) =>
    p.targetKeys.includes('campaign-stage-orb')
  );

  assert.ok(topBannerPresets.length >= 4);
  assert.ok(mapPresets.length >= 4);
  assert.ok(skullPresets.length >= 2);
  assert.ok(orbPresets.length >= 1);
});

test('Spell Scroll cards are never Heroes even if heroNames matches their title', () => {
  const soulReaping = SEED_SPELL_CARDS.find((c) => c.id === 'card-spell-soul-reaping');
  assert.ok(soulReaping);
  const forcedHeroConfig = sanitizeHeroConfig({
    ...DEFAULT_HERO_CONFIG,
    heroNames: [...DEFAULT_HERO_CONFIG.heroNames, 'SOUL REAPING'],
  });
  assert.equal(isCardHero(soulReaping, DEFAULT_HERO_CONFIG), false);
  assert.equal(isCardHero(soulReaping, forcedHeroConfig), false);

  const summaries = buildCharacterFamilySummaries(SEED_CARDS, forcedHeroConfig);
  const spellSummary = summaries.find((s) => s.baseName === 'SOUL REAPING');
  if (spellSummary) {
    assert.equal(spellSummary.isHero, false);
  }
});

