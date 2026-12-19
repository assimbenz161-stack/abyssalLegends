import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseExtractAutoQuery,
  buildExtractAutoProfile,
  resolveCardForExtractAuto,
  POPULAR_EXTRACT_AUTO_COMMANDS,
  EXTRACT_AUTO_CAMPAIGN_RESULTS,
} from './extractAutoPipeline';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { SEED_CARDS } from '../data/seedCards';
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
  assert.equal(playerFrameProfile.extractionMode, 'hero-circle-frame');
  assert.ok(playerFrameProfile.extractZ3.heroImageUrl.includes('player_hero_circle_frame_clean.png'));
  assert.ok(playerFrameProfile.prompts.z3HeroPrompt.includes('HOLLOW empty center'));

  const enemyFrameProfile = buildExtractAutoProfile('extract auto "enemy hero circle frame"', []);
  assert.equal(enemyFrameProfile.extractionMode, 'hero-circle-frame');
  assert.ok(enemyFrameProfile.extractZ3.heroImageUrl.includes('enemy_hero_circle_frame_clean.png'));
});

test('buildExtractAutoProfile handles Campaign Mission 1 cutouts, scenes, and unarmed hero rule', () => {
  const bossSkull = buildExtractAutoProfile('extract auto "campaign boss skull medallion"', []);
  assert.equal(bossSkull.extractionMode, 'solid-backdrop-cutout');
  assert.ok(bossSkull.extractZ3.heroImageUrl.includes('campaign_boss_skull_clean.png'));
  assert.ok(bossSkull.prompts.zActionSheetPrompt.includes('extractAutoSolidBackdropFromImageUrl'));

  const stageOrb = buildExtractAutoProfile('extract auto "campaign stage emerald orb"', []);
  assert.equal(stageOrb.extractionMode, 'solid-backdrop-cutout');
  assert.ok(stageOrb.extractZ3.heroImageUrl.includes('campaign_stage_orb_clean.png'));

  const banner = buildExtractAutoProfile('extract auto "campaign top banner"', []);
  assert.equal(banner.extractionMode, 'campaign-scene');
  assert.equal(banner.extractZ3.heroImageUrl, BUNDLED_ART_URLS.campaignTopBanner);
  assert.equal(banner.extractZ2.locationBgUrl, BUNDLED_ART_URLS.campaignTopBanner);

  const verdantMap = buildExtractAutoProfile('extract auto "campaign world map"', []);
  assert.equal(verdantMap.extractionMode, 'campaign-scene');
  assert.equal(verdantMap.extractZ2.locationBgUrl, BUNDLED_ART_URLS.campaignMapVerdant);

  const scorchedMap = buildExtractAutoProfile('extract auto "campaign world map act 2 scorched"', []);
  assert.equal(scorchedMap.extractionMode, 'campaign-scene');
  assert.equal(scorchedMap.extractZ2.locationBgUrl, BUNDLED_ART_URLS.campaignMapScorched);

  const stage1 = buildExtractAutoProfile('extract auto "campaign stage 1 forest crossing"', []);
  assert.equal(stage1.extractionMode, 'campaign-scene');
  assert.equal(stage1.extractZ3.heroImageUrl, BUNDLED_ART_URLS.campaignStage1Portrait);

  const unarmed = buildExtractAutoProfile('extract auto "unarmed hero no attack"', []);
  assert.ok(unarmed.themeDescription.includes('heroNoAttack'));

  assert.equal(EXTRACT_AUTO_CAMPAIGN_RESULTS.length, 6);
  for (const item of EXTRACT_AUTO_CAMPAIGN_RESULTS) {
    assert.ok(
      (POPULAR_EXTRACT_AUTO_COMMANDS as readonly string[]).includes(item.command),
      `Expected ${item.command} in POPULAR_EXTRACT_AUTO_COMMANDS`
    );
  }
});

test('buildExtractAutoProfile detects spell-scroll extraction mode and matches Soul Reaping', () => {
  const spellProfile = buildExtractAutoProfile('extract auto "soul reaping spell scroll"', SEED_CARDS);
  assert.equal(spellProfile.extractionMode, 'spell-scroll');
  assert.equal(spellProfile.card?.id, 'card-spell-soul-reaping');
  assert.ok(spellProfile.prompts.zActionSheetPrompt.includes('3 glowing emerald-green spectral clawed hands'));
  assert.ok(spellProfile.prompts.zActionSheetPrompt.toUpperCase().includes('SOUL REAPING'));
  assert.equal(spellProfile.recommendedCardPatch.cardType, 'spell');
  assert.equal(spellProfile.recommendedCardPatch.abilitySequence, 'soul-reaping-hands');
  assert.equal(spellProfile.recommendedCardPatch.spellEffect?.kind, 'slay-below-power');
  assert.equal(spellProfile.recommendedCardPatch.spellEffect?.thresholdPower, 10);

  const cinderProfile = buildExtractAutoProfile('extract auto "cinder tempest spell scroll"', SEED_CARDS);
  assert.equal(cinderProfile.extractionMode, 'spell-scroll');
  assert.equal(cinderProfile.card?.id, 'card-spell-cinder-tempest');
  assert.ok(cinderProfile.prompts.zActionSheetPrompt.includes('6-frame Chained Parchment Spell Scroll'));
});

test('buildExtractAutoProfile resolves Acidic Corrosion as a reusable card-border-layer', () => {
  const corrosionProfile = buildExtractAutoProfile('extract auto "acidic corrosion"', SEED_CARDS);
  assert.equal(corrosionProfile.extractionMode, 'card-border-layer');
  assert.ok(corrosionProfile.extractZ3.heroImageUrl.includes('acidic_corrosion_frame'));
  assert.ok(corrosionProfile.prompts.z3HeroPrompt.includes('Acidic Corrosion'));
});

test('parseExtractAutoQuery and buildExtractAutoProfile handle super power vs strike intent and unique emission origins', () => {
  const superParsed = parseExtractAutoQuery('extract auto "glaciermaw lvl 6" super power');
  assert.equal(superParsed.actionIntent, 'super-power');
  assert.equal(superParsed.parsedTier, 6);
  assert.equal(superParsed.cleanName.toLowerCase(), 'glaciermaw lvl 6');

  const strikeParsed = parseExtractAutoQuery('extract auto "kitsara lvl 1" strike');
  assert.equal(strikeParsed.actionIntent, 'strike');
  assert.equal(strikeParsed.parsedTier, 1);
  assert.equal(strikeParsed.cleanName.toLowerCase(), 'kitsara lvl 1');

  const glacierProfile = buildExtractAutoProfile('extract auto "glaciermaw lvl 6" super power', SEED_CARDS);
  assert.equal(glacierProfile.actionIntent, 'super-power');
  assert.equal(glacierProfile.card?.id, 'card-glaciermaw-lvl6');
  assert.equal(glacierProfile.emissionOrigin, 'mouth');
  assert.equal(glacierProfile.extractZ2.sequenceId, 'glaciermaw_lvl6_strike');
  assert.ok(glacierProfile.prompts.z3HeroPrompt.includes('MOUTH'));
  assert.ok(glacierProfile.prompts.z3HeroPrompt.includes('NO outstretched hand'));

  const kitsaraProfile = buildExtractAutoProfile('extract auto "kitsara lvl 1" strike', SEED_CARDS);
  assert.equal(kitsaraProfile.actionIntent, 'strike');
  assert.equal(kitsaraProfile.card?.id, 'card-kitsara-lvl1');
  assert.equal(kitsaraProfile.emissionOrigin, 'tail');
  assert.equal(kitsaraProfile.extractZ1.sequenceId, 'kitsara_lvl1_strike');
});
