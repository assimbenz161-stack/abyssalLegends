import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BUILTIN_EXTRACT_Y_PRESETS,
  CARD_ATTACK_SEQUENCE_OPTIONS,
  CARD_SUMMON_SEQUENCE_OPTIONS,
  DEFAULT_CARD_SUMMON_SMOOTHNESS,
  EXTRACT_Y_PRESETS_STORAGE_KEY,
  MALAKOR_ATTACK_EXAMPLES,
  MALAKOR_ATTACK_GIF_URL,
  MALAKOR_ATTACK_RGBA_SHEET_URL,
  MALAKOR_ATTACK_SHEET_URL,
  MALAKOR_ATTACK_STAGES,
  MALAKOR_LVL6_GIF_URL,
  MALAKOR_LVL6_LOCATION_BG_URL,
  MALAKOR_LVL6_SHEET_URL,
  MALAKOR_LVL6_STRIKE_ID,
  MALAKOR_LVL6_STRIP_URL,
  MALAKOR_LVL6_Z3_HERO_URL,
  BLIGHTFANG_LVL6_GIF_URL,
  BLIGHTFANG_LVL6_LOCATION_BG_URL,
  BLIGHTFANG_LVL6_SHEET_URL,
  BLIGHTFANG_LVL6_STRIKE_ID,
  BLIGHTFANG_LVL6_STRIP_URL,
  BLIGHTFANG_LVL6_Z3_HERO_URL,
  KITSARA_LVL1_GIF_URL,
  KITSARA_LVL1_LOCATION_BG_URL,
  KITSARA_LVL1_SHEET_URL,
  KITSARA_LVL1_STRIKE_ID,
  KITSARA_LVL1_STRIP_URL,
  GLACIERMAW_LVL6_GIF_URL,
  GLACIERMAW_LVL6_LOCATION_BG_URL,
  GLACIERMAW_LVL6_SHEET_URL,
  GLACIERMAW_LVL6_STRIKE_ID,
  GLACIERMAW_LVL6_STRIP_URL,
  GLACIERMAW_LVL6_Z3_HERO_URL,
  GLACIERMAW_LVL6_Z3_BLUEFIRE_URL,
  MALAKOR_SUMMON_GIF_URL,
  MALAKOR_SUMMON_RGBA_SHEET_URL,
  MALAKOR_SUMMON_SHEET_URL,
  MALAKOR_SUMMON_STAGES,
  SUMMON_EXTRACT_Y_PRESETS,
  TERRABANE_ATTACK_GIF_URL,
  TERRABANE_ATTACK_RGBA_SHEET_URL,
  TERRABANE_ATTACK_SHEET_URL,
  TERRABANE_ATTACK_STAGES,
  TERRABANE_SUMMON_GIF_URL,
  TERRABANE_SUMMON_RGBA_SHEET_URL,
  TERRABANE_SUMMON_SHEET_URL,
  TERRABANE_LVL2_BASALT_CLEAVE_ID,
  TERRABANE_LVL2_MONOLITH_QUAKE_ID,
  TERRABANE_EXTRACT_Z1_GIF_URL,
  TERRABANE_EXTRACT_Z1_ID,
  TERRABANE_EXTRACT_Z1_RGBA_SHEET_URL,
  TERRABANE_EXTRACT_Z1_SHEET_URL,
  TERRABANE_EXTRACT_Z1_STAGES,
  TERRABANE_EXTRACT_Z2_GIF_URL,
  TERRABANE_EXTRACT_Z2_ID,
  TERRABANE_EXTRACT_Z2_RGBA_SHEET_URL,
  TERRABANE_EXTRACT_Z2_SHEET_URL,
  TERRABANE_EXTRACT_Z2_STAGES,
  TERRABANE_LVL3_LOCATION_BG_URL,
  TERRABANE_LVL4_LOCATION_BG_URL,
  TERRABANE_XXV_BREAKOUT_GIF_URL,
  TERRABANE_XXV_BREAKOUT_ID,
  TERRABANE_XXV_BREAKOUT_RGBA_SHEET_URL,
  TERRABANE_XXV_BREAKOUT_SHEET_URL,
  TERRABANE_SUMMON_STAGES,
  abilitySequenceIdsForCard,
  attackSequenceIdsForCard,
  attackSequenceOptionsForCard,
  buildMalakorDefaultExtractYCard,
  buildTerrabaneDefaultExtractYCard,
  summonSequenceIdsForCard,
  cardAttackSequenceSpec,
  cardSummonSequenceSpec,
  clampAttackSmoothness,
  clampAttackSpeed,
  isTerrabaneLvl2AttackId,
  defaultAttackSequenceForCard,
  defaultSummonSequenceForCard,
  deleteExtractYPreset,
  loadExtractYPresets,
  resolveBreakoutLocationBgUrl,
  resolveCardAttackPlayback,
  resolveCardAttackSequenceId,
  resolveExtractAutoLvl3StrikeForCard,
  resolveExtractAutoLvl3Z3HeroForCard,
  ABILITY_EXTRACT_Y_PRESETS,
  CARD_ABILITY_SEQUENCE_OPTIONS,
  DEFAULT_CARD_ABILITY_SMOOTHNESS,
  TERRABANE_ABILITY_DRAW_GIF_URL,
  TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
  TERRABANE_ABILITY_DRAW_SHEET_URL,
  TERRABANE_ABILITY_DRAW_STAGES,
  SOUL_REAPING_HANDS_ID,
  SOUL_REAPING_HANDS_GIF_URL,
  SOUL_REAPING_HANDS_SHEET_URL,
  SOUL_REAPING_HANDS_STRIP_URL,
  cardAbilitySequenceSpec,
  defaultAbilitySequenceForCard,
  resolveCardAbilityPlayback,
  resolveCardAbilitySequenceId,
  resolveCardSummonPlayback,
  resolveCardSummonSequenceId,
  saveExtractYPreset,
} from './attackSequences';
import { EXTRACT_AUTO_LVL3_STRIKES } from './extractAutoLvl3Registry';
import { EXTRACT_Z3_HERO_URL, SUPER_POWER_SHEET_URL } from './extractZ3SuperSheet';
import { EXTRACT_AUTO_MANDATORY_RULES } from './extractAutoPipeline';
import { getCardWheelSlots } from './effectVisuals';
import { SEED_CARDS } from '../data/seedCards';
import { auditSpriteStripEdges } from '../../scripts/fix_and_qa_lvl1_edges.mjs';

test('Terrabane attack WebP loop, RGBA strip, and 6-frame sheet assets exist in public assets', () => {
  assert.equal(TERRABANE_ATTACK_GIF_URL, '/assets/aistudio/terrabane_field_attack_clean.webp');
  assert.equal(TERRABANE_ATTACK_RGBA_SHEET_URL, '/assets/aistudio/terrabane_field_attack_rgba_sheet.webp');
  assert.equal(TERRABANE_ATTACK_SHEET_URL, '/assets/aistudio/terrabane_field_attack_sheet.jpg');

  const gifPath = path.join(process.cwd(), 'public', TERRABANE_ATTACK_GIF_URL);
  const rgbaSheetPath = path.join(process.cwd(), 'public', TERRABANE_ATTACK_RGBA_SHEET_URL);
  const sheetPath = path.join(process.cwd(), 'public', TERRABANE_ATTACK_SHEET_URL);
  assert.ok(fs.existsSync(gifPath), `Missing clean WebP file at ${gifPath}`);
  assert.ok(fs.existsSync(rgbaSheetPath), `Missing RGBA WebP sheet file at ${rgbaSheetPath}`);
  assert.ok(fs.existsSync(sheetPath), `Missing sheet PNG at ${sheetPath}`);
});

test('Malakor v1 attack WebP loop, RGBA strip, sheet assets, and all 3 Movie examples exist in public assets', () => {
  assert.equal(MALAKOR_ATTACK_GIF_URL, '/assets/aistudio/malakor_field_attack_clean.webp');
  assert.equal(MALAKOR_ATTACK_RGBA_SHEET_URL, '/assets/aistudio/malakor_field_attack_rgba_sheet.webp');
  assert.equal(MALAKOR_ATTACK_SHEET_URL, '/assets/aistudio/malakor_field_attack_sheet.jpg');
  assert.equal(MALAKOR_ATTACK_EXAMPLES.length, 3);

  for (const example of MALAKOR_ATTACK_EXAMPLES) {
    assert.equal(example.stageTitles.length, 6);
    const gifPath = path.join(process.cwd(), 'public', example.gifUrl);
    const rgbaPath = path.join(process.cwd(), 'public', example.rgbaStripUrl);
    const sheetPath = path.join(process.cwd(), 'public', example.sheetUrl);
    assert.ok(fs.existsSync(gifPath), `Missing Malakor example GIF at ${gifPath}`);
    assert.ok(fs.existsSync(rgbaPath), `Missing Malakor example RGBA strip at ${rgbaPath}`);
    assert.ok(fs.existsSync(sheetPath), `Missing Malakor example sheet at ${sheetPath}`);
  }
});

test('TERRABANE_ATTACK_STAGES and MALAKOR_ATTACK_STAGES expose 6 labeled frames with valid coords', () => {
  assert.equal(TERRABANE_ATTACK_STAGES.length, 6);
  const expectedTitles = [
    'INITIAL STANCE',
    'HAMMER RAISE',
    'POWERFUL SWING',
    'HEAVY STRIKE',
    'STONE SHOCKWAVE',
    'RECOVERY STANCE',
  ];
  TERRABANE_ATTACK_STAGES.forEach((stage, index) => {
    assert.equal(stage.stageNumber, index + 1);
    assert.equal(stage.frameLabel, `FRAME ${index + 1}`);
    assert.equal(stage.stageTitle, expectedTitles[index]);
    assert.ok(stage.bgSize.length > 0);
    assert.ok(stage.bgPosition.length > 0);
    assert.ok(stage.rgbaStripPosition.length > 0);
  });

  assert.equal(MALAKOR_ATTACK_STAGES.length, 6);
  MALAKOR_ATTACK_STAGES.forEach((stage, index) => {
    assert.equal(stage.stageNumber, index + 1);
    assert.equal(stage.frameLabel, `FRAME ${index + 1}`);
    assert.ok(stage.stageTitle.length > 0);
    assert.ok(stage.bgSize.length > 0);
    assert.ok(stage.bgPosition.length > 0);
    assert.ok(stage.rgbaStripPosition.length > 0);
  });
});

test('resolveCardAttackSequenceId enables Terrabane Lv1-Lv6 and Malakor v1 by default and respects overrides', () => {
  for (let lvl = 1; lvl <= 6; lvl++) {
    const terrabane = SEED_CARDS.find((c) => c.id === `card-terrabane-lvl${lvl}`)!;
    assert.ok(terrabane, `SEED_CARDS should include card-terrabane-lvl${lvl}`);
    const expectedSeq =
      lvl === 1
        ? 'terrabane_lvl1_strike'
        : lvl === 3
          ? TERRABANE_EXTRACT_Z1_ID
          : lvl === 4 || lvl === 6
            ? TERRABANE_EXTRACT_Z2_ID
            : 'terrabane-hammer-strike';
    assert.equal(terrabane.attackSequence, expectedSeq);
    assert.equal(defaultAttackSequenceForCard(terrabane), expectedSeq);
    assert.equal(resolveCardAttackSequenceId(terrabane), expectedSeq);
  }

  // Malakor LVL 1 (v1) defaults to malakor-caldera-strike while LVL 2+ stays 'none'
  const malakor1 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;
  assert.ok(malakor1, 'SEED_CARDS should include card-malakor-lvl1');
  assert.equal(malakor1.attackSequence, 'malakor-caldera-strike');
  assert.equal(defaultAttackSequenceForCard(malakor1), 'malakor-caldera-strike');
  assert.equal(resolveCardAttackSequenceId(malakor1), 'malakor-caldera-strike');
  assert.equal(resolveCardAttackSequenceId({ id: 'card-malakor-lvl1' }), 'malakor-caldera-strike');
  assert.equal(resolveCardAttackSequenceId({ id: 'custom-m', artKey: 'malakor-lvl1' }), 'malakor-caldera-strike');
  assert.equal(resolveCardAttackSequenceId({ id: 'card-malakor-lvl2' }), 'none');

  // Legacy saved Terrabane without attackSequence defaults to Extract Auto (LVL 1), Extract Z1 (LVL 3), Extract Z2 (LVL 4 & LVL 6), or Extract Z (LVL 2/5)
  assert.equal(resolveCardAttackSequenceId({ id: 'card-terrabane-lvl1' }), 'terrabane_lvl1_strike');
  assert.equal(resolveCardAttackSequenceId({ id: 'card-terrabane-lvl3' }), TERRABANE_EXTRACT_Z1_ID);
  assert.equal(resolveCardAttackSequenceId({ id: 'card-terrabane-lvl4' }), TERRABANE_EXTRACT_Z2_ID);
  assert.equal(resolveCardAttackSequenceId({ id: 'card-terrabane-lvl6' }), TERRABANE_EXTRACT_Z2_ID);
  assert.equal(resolveCardAttackSequenceId({ id: 'custom-1', artKey: 'terrabane-lvl2' }), 'terrabane-hammer-strike');

  // Explicit 'none' disables it
  assert.equal(
    resolveCardAttackSequenceId({ id: 'card-terrabane-lvl1', attackSequence: 'none' }),
    'none'
  );
  assert.equal(
    resolveCardAttackSequenceId({ id: 'card-malakor-lvl1', attackSequence: 'none' }),
    'none'
  );

  // Other cards default to 'none' unless assigned
  assert.equal(resolveCardAttackSequenceId({ id: 'card-vanta-lvl1' }), 'none');
  assert.equal(
    resolveCardAttackSequenceId({
      id: 'card-vanta-lvl1',
      attackSequence: TERRABANE_XXV_BREAKOUT_ID,
    }),
    TERRABANE_XXV_BREAKOUT_ID
  );
  assert.equal(
    resolveCardAttackSequenceId({
      id: 'custom-anim',
      attackSequence: 'custom-movie-gif',
    }),
    'custom-movie-gif'
  );
});

test('per-character sequence option helpers scope strike arts to the chosen character', () => {
  const terrabane1 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const terrabane2 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl2')!;
  const malakor1 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;

  // Terrabane LVL 1 uses pure Extract Auto only; LVL 2 keeps legacy Extract Z options.
  assert.deepEqual(attackSequenceIdsForCard(terrabane1), ['none', 'terrabane_lvl1_strike']);
  assert.deepEqual(attackSequenceIdsForCard(terrabane2), [
    'none',
    'terrabane-hammer-strike',
    TERRABANE_EXTRACT_Z1_ID,
    TERRABANE_EXTRACT_Z2_ID,
    TERRABANE_XXV_BREAKOUT_ID,
  ]);
  assert.deepEqual(attackSequenceIdsForCard(malakor1), ['none', 'malakor-caldera-strike']);
  assert.ok(!attackSequenceOptionsForCard(terrabane1).some((o) => o.id === 'malakor-caldera-strike'));
  assert.ok(!attackSequenceOptionsForCard(malakor1).some((o) => o.id === 'terrabane-hammer-strike'));

  // Generic cards get none/custom only; an already-equipped cross sequence stays visible.
  assert.deepEqual(attackSequenceIdsForCard({ id: 'card-vanta-lvl1' }), ['none']);
  assert.deepEqual(
    attackSequenceIdsForCard({ id: 'card-vanta-lvl1', attackSequence: 'terrabane-hammer-strike' }),
    ['none', 'terrabane-hammer-strike']
  );

  // Summon/ability channels are likewise character-scoped (Terrabane LVL 1 old kit removed).
  assert.deepEqual(summonSequenceIdsForCard(terrabane1), ['none']);
  assert.deepEqual(summonSequenceIdsForCard(terrabane2), ['none', 'terrabane-summon-rise']);
  assert.deepEqual(summonSequenceIdsForCard(malakor1), ['none', 'malakor-summon-erupt']);
  assert.deepEqual(summonSequenceIdsForCard({ id: 'card-vanta-lvl1' }), ['none']);
  assert.deepEqual(abilitySequenceIdsForCard(terrabane1), ['none']);
  assert.deepEqual(abilitySequenceIdsForCard(terrabane2), ['none', 'terrabane-ability-draw']);
  assert.deepEqual(abilitySequenceIdsForCard(malakor1), ['none']);
});

test('Terrabane LVL 1 Sheet XXV breakout strike is default with frame-preserved playback and best-WebP assets', () => {
  const spec = cardAttackSequenceSpec(TERRABANE_XXV_BREAKOUT_ID);
  assert.equal(spec.id, TERRABANE_XXV_BREAKOUT_ID);
  assert.equal(spec.gifUrl, TERRABANE_XXV_BREAKOUT_GIF_URL);
  assert.equal(spec.rgbaStripUrl, TERRABANE_XXV_BREAKOUT_RGBA_SHEET_URL);
  assert.equal(spec.sheetUrl, TERRABANE_XXV_BREAKOUT_SHEET_URL);
  assert.equal(spec.stages.length, 6);
  assert.ok(spec.durationMs >= 1400);

  for (const url of [spec.gifUrl!, spec.rgbaStripUrl!, spec.sheetUrl!]) {
    const disk = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(disk), `Missing XXV breakout asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 10000, `XXV breakout asset ${url} should be non-empty`);
  }

  const lvl1 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  // Terrabane LVL 1 now defaults to pure Extract Auto strike (old XXV kit removed from LVL 1).
  assert.equal(lvl1.attackSequence, 'terrabane_lvl1_strike');
  assert.equal(resolveCardAttackSequenceId(lvl1), 'terrabane_lvl1_strike');
  const playback = resolveCardAttackPlayback(lvl1);
  assert.equal(playback.sequenceId, 'terrabane_lvl1_strike');
  assert.equal(playback.replacesStaticCard, false);
  assert.equal(playback.frameCount, 6);
  assert.equal(playback.showBreakoutLocation, true);
  assert.equal(playback.locationBgUrl, '/assets/aistudio/terrabane_lvl1_extract_z2_location.webp');
});

test('clampAttackSpeed and clampAttackSmoothness clamp values within safe bounds', () => {
  assert.equal(clampAttackSpeed(undefined), 1.0);
  assert.equal(clampAttackSpeed(0.1), 0.25);
  assert.equal(clampAttackSpeed(5.0), 3.0);
  assert.equal(clampAttackSpeed(1.75), 1.75);

  assert.equal(clampAttackSmoothness(undefined), 70);
  assert.equal(clampAttackSmoothness(-20), 0);
  assert.equal(clampAttackSmoothness(150), 100);
  assert.equal(clampAttackSmoothness(50), 50);
});

test('resolveCardAttackPlayback computes durations, Extract Y replacement, and custom framing for sequences and lunge', () => {
  const terrabane = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const standardPlayback = resolveCardAttackPlayback(terrabane);
  assert.equal(standardPlayback.sequenceId, 'terrabane_lvl1_strike');
  assert.equal(standardPlayback.durationMs, 920);
  assert.equal(standardPlayback.replacesStaticCard, false);

  const malakor1 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;
  const malakorPlayback = resolveCardAttackPlayback(malakor1);
  assert.equal(malakorPlayback.sequenceId, 'malakor-caldera-strike');
  assert.equal(malakorPlayback.durationMs, 1480);
  assert.equal(malakorPlayback.replacesStaticCard, true);
  assert.equal(malakorPlayback.boxWidthPct, 161);
  assert.equal(malakorPlayback.boxHeightPct, 118);
  assert.equal(malakorPlayback.gifUrl, MALAKOR_ATTACK_GIF_URL);
  assert.equal(malakorPlayback.stripUrl, MALAKOR_ATTACK_RGBA_SHEET_URL);

  // Scaled speed at 2.0x -> half duration (460ms)
  const fastPlayback = resolveCardAttackPlayback({
    ...terrabane,
    attackSpeed: 2.0,
    attackSmoothness: 80,
  });
  assert.equal(fastPlayback.durationMs, 460);
  assert.equal(fastPlayback.smoothness, 80);

  // Standard lunge card without sequence
  const lungePlayback = resolveCardAttackPlayback({
    id: 'generic-orc',
    attackSpeed: 1.5,
    attackSmoothness: 60,
  });
  assert.equal(lungePlayback.sequenceId, 'none');
  assert.equal(lungePlayback.lungeDurationMs, Math.round(360 / 1.5));
  assert.ok(lungePlayback.lungeEasing.length > 0);

  // Custom Movie GIF sequence with Extract Y card-replacement & box alignment
  const moviePlayback = resolveCardAttackPlayback({
    id: 'custom-hero',
    attackSequence: 'custom-movie-gif',
    customAttackGifUrl: 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
    customAttackReplacesCard: true,
    customAttackBoxWidthPct: 205,
    customAttackBoxHeightPct: 129,
    customAttackCenterLeftPct: 52.7,
    customAttackCenterTopPct: 35.8,
    attackSpeed: 1.0,
  });
  assert.equal(moviePlayback.sequenceId, 'custom-movie-gif');
  assert.equal(moviePlayback.gifUrl, 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7');
  assert.equal(moviePlayback.replacesStaticCard, true);
  assert.equal(moviePlayback.boxWidthPct, 205);
  assert.equal(moviePlayback.boxHeightPct, 129);
  assert.equal(moviePlayback.centerLeftPct, '52.7%');
  assert.equal(moviePlayback.centerTopPct, '35.8%');
});

test('cardAttackSequenceSpec returns complete spec with clean GIF and RGBA strip', () => {
  assert.ok(CARD_ATTACK_SEQUENCE_OPTIONS.length >= 4);
  const spec = cardAttackSequenceSpec('terrabane-hammer-strike');
  assert.equal(spec.id, 'terrabane-hammer-strike');
  assert.equal(spec.durationMs, 1520);
  assert.equal(spec.gifUrl, TERRABANE_ATTACK_GIF_URL);
  assert.equal(spec.sheetUrl, TERRABANE_ATTACK_SHEET_URL);
  assert.equal(spec.rgbaStripUrl, TERRABANE_ATTACK_RGBA_SHEET_URL);
  assert.equal(spec.stages.length, 6);

  const malakorSpec = cardAttackSequenceSpec('malakor-caldera-strike');
  assert.equal(malakorSpec.id, 'malakor-caldera-strike');
  assert.equal(malakorSpec.durationMs, 1480);
  assert.equal(malakorSpec.gifUrl, MALAKOR_ATTACK_GIF_URL);
  assert.equal(malakorSpec.sheetUrl, MALAKOR_ATTACK_SHEET_URL);
  assert.equal(malakorSpec.rgbaStripUrl, MALAKOR_ATTACK_RGBA_SHEET_URL);
  assert.equal(malakorSpec.stages.length, 6);

  const fallback = cardAttackSequenceSpec(undefined);
  assert.equal(fallback.id, 'none');
  assert.equal(fallback.gifUrl, null);
});

test('Terrabane LVL 2 removes legacy non-Extract-Z composites and runs Extract Z Strike & Draw Card with speed scaling', () => {
  assert.ok(isTerrabaneLvl2AttackId(TERRABANE_LVL2_MONOLITH_QUAKE_ID));
  assert.ok(isTerrabaneLvl2AttackId(TERRABANE_LVL2_BASALT_CLEAVE_ID));
  assert.ok(!isTerrabaneLvl2AttackId('terrabane-hammer-strike'));
  assert.ok(!isTerrabaneLvl2AttackId(undefined));

  // Legacy composite options are excluded from CARD_ATTACK_SEQUENCE_OPTIONS and alias to Extract Z Hammer Strike.
  for (const legacyId of [
    TERRABANE_LVL2_MONOLITH_QUAKE_ID,
    TERRABANE_LVL2_BASALT_CLEAVE_ID,
    'terrabane-lvl2-fury-strike',
  ] as const) {
    assert.ok(!CARD_ATTACK_SEQUENCE_OPTIONS.some((o) => o.id === legacyId));
    assert.equal(cardAttackSequenceSpec(legacyId).id, 'terrabane-hammer-strike');
    assert.equal(
      resolveCardAttackSequenceId({ id: 'card-terrabane-lvl2', attackSequence: legacyId }),
      'terrabane-hammer-strike'
    );
  }

  // Seed LVL 2 defaults to Extract Z Hammer Strike + Extract Z Draw Card, and supports XXV Breakout too.
  const lvl2 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl2')!;
  assert.equal(lvl2.attackSequence, 'terrabane-hammer-strike');
  assert.equal(lvl2.abilitySequence, 'terrabane-ability-draw');

  const strikePlayback = resolveCardAttackPlayback({ ...lvl2, attackSpeed: 2.0 });
  assert.equal(strikePlayback.sequenceId, 'terrabane-hammer-strike');
  assert.equal(strikePlayback.durationMs, 760);
  assert.equal(strikePlayback.replacesStaticCard, true);
  assert.equal(strikePlayback.frameCount, 6);
  assert.equal(strikePlayback.stripUrl, TERRABANE_ATTACK_RGBA_SHEET_URL);

  const xxvPlayback = resolveCardAttackPlayback({
    ...lvl2,
    attackSequence: TERRABANE_XXV_BREAKOUT_ID,
    attackSpeed: 1.0,
  });
  assert.equal(xxvPlayback.sequenceId, TERRABANE_XXV_BREAKOUT_ID);
  assert.equal(xxvPlayback.replacesStaticCard, false);
  assert.equal(xxvPlayback.frameCount, 6);

  const drawPlayback = resolveCardAbilityPlayback({ ...lvl2, abilitySpeed: 2.0 });
  assert.equal(drawPlayback.sequenceId, 'terrabane-ability-draw');
  assert.equal(drawPlayback.replacesStaticCard, true);
  assert.equal(drawPlayback.frameCount, 6);
  assert.equal(drawPlayback.stripUrl, TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL);
  assert.ok(drawPlayback.durationMs < resolveCardAbilityPlayback(lvl2).durationMs);

  // Reset-to-default assigns Extract Z Hammer Strike + Extract Z Draw Card for LVL 2.
  const resetLvl2 = buildTerrabaneDefaultExtractYCard(lvl2);
  assert.equal(resetLvl2.attackSequence, 'terrabane-hammer-strike');
  assert.equal(resetLvl2.abilitySequence, 'terrabane-ability-draw');
});

test('Extract Z1 on Terrabane LVL 3 keeps card static, extends character further out, and ships RGBA strip assets', () => {
  assert.equal(TERRABANE_EXTRACT_Z1_STAGES.length, 6);
  const spec = cardAttackSequenceSpec(TERRABANE_EXTRACT_Z1_ID);
  const xxvSpec = cardAttackSequenceSpec(TERRABANE_XXV_BREAKOUT_ID);
  assert.equal(spec.id, TERRABANE_EXTRACT_Z1_ID);
  assert.equal(spec.gifUrl, TERRABANE_EXTRACT_Z1_GIF_URL);
  assert.equal(spec.rgbaStripUrl, TERRABANE_EXTRACT_Z1_RGBA_SHEET_URL);
  assert.equal(spec.sheetUrl, TERRABANE_EXTRACT_Z1_SHEET_URL);
  assert.ok(spec.boxWidthPct > xxvSpec.boxWidthPct);
  assert.ok(spec.boxHeightPct > xxvSpec.boxHeightPct);

  for (const url of [spec.gifUrl!, spec.rgbaStripUrl!, spec.sheetUrl!]) {
    const disk = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(disk), `Missing Extract Z1 asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 10000, `Extract Z1 asset ${url} should not be empty`);
  }

  const lvl3 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl3')!;
  assert.equal(lvl3.attackSequence, TERRABANE_EXTRACT_Z1_ID);
  assert.equal(resolveCardAttackSequenceId(lvl3), TERRABANE_EXTRACT_Z1_ID);

  const playback = resolveCardAttackPlayback(lvl3);
  assert.equal(playback.sequenceId, TERRABANE_EXTRACT_Z1_ID);
  assert.equal(playback.replacesStaticCard, false);
  assert.equal(playback.keepCardStatic, true);
  assert.equal(playback.hideArtworkOnBreakout, true);
  assert.equal(playback.frameCount, 6);
  assert.equal(playback.stripUrl, TERRABANE_EXTRACT_Z1_RGBA_SHEET_URL);

  const fastZ1 = resolveCardAttackPlayback({ ...lvl3, attackSpeed: 2.0 });
  assert.equal(fastZ1.durationMs, 780);
  assert.equal(playback.showBreakoutLocation, true);
  assert.equal(playback.locationBgUrl, TERRABANE_LVL3_LOCATION_BG_URL);

  const lvl3WithLocationOff = resolveCardAttackPlayback({ ...lvl3, attackBreakoutShowLocation: false });
  assert.equal(lvl3WithLocationOff.showBreakoutLocation, false);
  assert.equal(lvl3WithLocationOff.locationBgUrl, TERRABANE_LVL3_LOCATION_BG_URL);

  const resetLvl3 = buildTerrabaneDefaultExtractYCard(lvl3);
  assert.equal(resetLvl3.attackSequence, TERRABANE_EXTRACT_Z1_ID);
  assert.equal(resetLvl3.attackBreakoutShowLocation, true);
});

test('Extract Z2 on Terrabane LVL 4 keeps card static, toggles scene Location ON/OFF, and ships RGBA + location assets', () => {
  assert.equal(TERRABANE_EXTRACT_Z2_STAGES.length, 6);
  const spec = cardAttackSequenceSpec(TERRABANE_EXTRACT_Z2_ID);
  const xxvSpec = cardAttackSequenceSpec(TERRABANE_XXV_BREAKOUT_ID);
  assert.equal(spec.id, TERRABANE_EXTRACT_Z2_ID);
  assert.equal(spec.gifUrl, TERRABANE_EXTRACT_Z2_GIF_URL);
  assert.equal(spec.rgbaStripUrl, TERRABANE_EXTRACT_Z2_RGBA_SHEET_URL);
  assert.equal(spec.sheetUrl, TERRABANE_EXTRACT_Z2_SHEET_URL);
  assert.ok(spec.boxWidthPct > xxvSpec.boxWidthPct);
  assert.ok(spec.boxHeightPct > xxvSpec.boxHeightPct);

  for (const url of [
    spec.gifUrl!,
    spec.rgbaStripUrl!,
    spec.sheetUrl!,
    TERRABANE_LVL3_LOCATION_BG_URL,
    TERRABANE_LVL4_LOCATION_BG_URL,
  ]) {
    const disk = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(disk), `Missing Extract Z2 or location asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 10000, `Extract Z2 asset ${url} should not be empty`);
  }

  const lvl4 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl4')!;
  assert.equal(lvl4.attackSequence, TERRABANE_EXTRACT_Z2_ID);
  assert.equal(lvl4.attackBreakoutShowLocation, true);
  assert.equal(resolveCardAttackSequenceId(lvl4), TERRABANE_EXTRACT_Z2_ID);

  const playback = resolveCardAttackPlayback(lvl4);
  assert.equal(playback.sequenceId, TERRABANE_EXTRACT_Z2_ID);
  assert.equal(playback.replacesStaticCard, false);
  assert.equal(playback.keepCardStatic, true);
  assert.equal(playback.hideArtworkOnBreakout, true);
  assert.equal(playback.showBreakoutLocation, true);
  assert.equal(playback.locationBgUrl, TERRABANE_LVL4_LOCATION_BG_URL);
  assert.equal(playback.frameCount, 6);
  assert.equal(playback.stripUrl, TERRABANE_EXTRACT_Z2_RGBA_SHEET_URL);

  const charOnlyZ2 = resolveCardAttackPlayback({ ...lvl4, attackBreakoutShowLocation: false });
  assert.equal(charOnlyZ2.showBreakoutLocation, false);
  assert.equal(charOnlyZ2.keepCardStatic, true);
  assert.equal(charOnlyZ2.locationBgUrl, TERRABANE_LVL4_LOCATION_BG_URL);

  const fastZ2 = resolveCardAttackPlayback({ ...lvl4, attackSpeed: 2.0 });
  assert.equal(fastZ2.durationMs, 780);

  const resetLvl4 = buildTerrabaneDefaultExtractYCard(lvl4);
  assert.equal(resetLvl4.attackSequence, TERRABANE_EXTRACT_Z2_ID);
  assert.equal(resetLvl4.attackBreakoutShowLocation, true);

  // Terrabane LVL 6 also adopts Extract Z2 + Extract Z3 Super Sheet asset
  const lvl6 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl6')!;
  assert.equal(lvl6.attackSequence, TERRABANE_EXTRACT_Z2_ID);
  assert.equal(lvl6.attackBreakoutShowLocation, true);
  assert.equal(resolveCardAttackPlayback(lvl6).sequenceId, TERRABANE_EXTRACT_Z2_ID);
  assert.equal(resolveCardAttackPlayback(lvl6).showBreakoutLocation, true);
  assert.equal(SUPER_POWER_SHEET_URL, '/assets/aistudio/image_953d8d59.png');
  const superSheetDisk = path.join(process.cwd(), 'public', SUPER_POWER_SHEET_URL);
  assert.ok(fs.existsSync(superSheetDisk), `Missing Extract Z3 Super Sheet at ${superSheetDisk}`);
  assert.ok(fs.statSync(superSheetDisk).size > 10000);
  const heroDisk = path.join(process.cwd(), EXTRACT_Z3_HERO_URL);
  assert.ok(fs.existsSync(heroDisk), `Missing Extract Z3 Full Hero sprite at ${heroDisk}`);
  assert.ok(fs.statSync(heroDisk).size > 10000);
});

test('Terrabane and Malakor HD Extract Y summon assets exist on disk and expose 6 stages', () => {
  assert.equal(SUMMON_EXTRACT_Y_PRESETS.length, 2);
  assert.equal(TERRABANE_SUMMON_STAGES.length, 6);
  assert.equal(MALAKOR_SUMMON_STAGES.length, 6);
  assert.ok(CARD_SUMMON_SEQUENCE_OPTIONS.length >= 4);

  const assetUrls = [
    TERRABANE_SUMMON_GIF_URL,
    TERRABANE_SUMMON_RGBA_SHEET_URL,
    TERRABANE_SUMMON_SHEET_URL,
    MALAKOR_SUMMON_GIF_URL,
    MALAKOR_SUMMON_RGBA_SHEET_URL,
    MALAKOR_SUMMON_SHEET_URL,
  ];
  for (const url of assetUrls) {
    const absPath = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(absPath), `Missing HD summon asset at ${absPath}`);
    assert.ok(fs.statSync(absPath).size > 1000, `Summon asset ${url} should not be empty`);
  }
});

test('resolveCardSummonSequenceId and resolveCardSummonPlayback support Terrabane, Malakor v1, and custom Movie summons', () => {
  for (let lvl = 2; lvl <= 6; lvl++) {
    const terrabane = SEED_CARDS.find((c) => c.id === `card-terrabane-lvl${lvl}`)!;
    assert.equal(terrabane.summonSequence, 'terrabane-summon-rise');
    assert.equal(defaultSummonSequenceForCard(terrabane), 'terrabane-summon-rise');
    assert.equal(resolveCardSummonSequenceId(terrabane), 'terrabane-summon-rise');
  }
  const terrabane1Summon = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  assert.equal(defaultSummonSequenceForCard(terrabane1Summon), 'none');
  assert.equal(resolveCardSummonSequenceId(terrabane1Summon), 'none');

  const malakor1 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;
  assert.equal(malakor1.summonSequence, 'malakor-summon-erupt');
  assert.equal(malakor1.summonSmoothness, DEFAULT_CARD_SUMMON_SMOOTHNESS);
  assert.equal(defaultSummonSequenceForCard(malakor1), 'malakor-summon-erupt');
  assert.equal(resolveCardSummonSequenceId(malakor1), 'malakor-summon-erupt');
  assert.equal(resolveCardSummonSequenceId({ id: 'card-malakor-lvl2' }), 'none');

  const malakorSummonPlayback = resolveCardSummonPlayback(malakor1);
  assert.equal(malakorSummonPlayback.sequenceId, 'malakor-summon-erupt');
  assert.equal(malakorSummonPlayback.durationMs, 1620);
  assert.equal(malakorSummonPlayback.smoothness, DEFAULT_CARD_SUMMON_SMOOTHNESS);
  assert.equal(malakorSummonPlayback.replacesStaticCard, true);
  assert.equal(malakorSummonPlayback.boxWidthPct, 161);
  assert.equal(malakorSummonPlayback.boxHeightPct, 118);
  assert.equal(malakorSummonPlayback.stripUrl, MALAKOR_SUMMON_RGBA_SHEET_URL);

  const fastTerrabane = resolveCardSummonPlayback({
    id: 'card-terrabane-lvl2',
    summonSpeed: 2.0,
    summonSmoothness: 95,
  });
  assert.equal(fastTerrabane.sequenceId, 'terrabane-summon-rise');
  assert.equal(fastTerrabane.durationMs, 810);
  assert.equal(fastTerrabane.smoothness, 95);

  const customSummon = resolveCardSummonPlayback({
    id: 'custom-summon-card',
    summonSequence: 'custom-movie-summon',
    customSummonStripUrl: 'data:image/png;base64,iVBORw0KGgo=',
    customSummonFrameCount: 6,
    customSummonBoxWidthPct: 215,
    customSummonBoxHeightPct: 144,
    customSummonCenterLeftPct: 56,
    customSummonCenterTopPct: 44,
    summonSpeed: 1.5,
  });
  assert.equal(customSummon.sequenceId, 'custom-movie-summon');
  assert.equal(customSummon.durationMs, 960);
  assert.equal(customSummon.boxWidthPct, 215);
  assert.equal(customSummon.centerLeftPct, '56%');
  assert.equal(cardSummonSequenceSpec('malakor-summon-erupt').stages.length, 6);
});

test('buildMalakorDefaultExtractYCard and buildTerrabaneDefaultExtractYCard restore default Extract Y settings', () => {
  const malakor1 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;
  const modifiedMalakor = {
    ...malakor1,
    attackSequence: 'custom-movie-gif' as const,
    attackSpeed: 2.2,
    attackSmoothness: 25,
    customAttackGifUrl: 'data:image/gif;base64,ABC',
    summonSequence: 'none' as const,
    summonSpeed: 0.5,
    summonSmoothness: 10,
    customSummonStripUrl: 'data:image/png;base64,XYZ',
  };
  const resetMalakor = buildMalakorDefaultExtractYCard(modifiedMalakor);
  assert.equal(resetMalakor.attackSequence, 'malakor-caldera-strike');
  assert.equal(resetMalakor.attackSpeed, 1.0);
  assert.equal(resetMalakor.attackSmoothness, 75);
  assert.equal(resetMalakor.customAttackGifUrl, undefined);
  assert.equal(resetMalakor.summonSequence, 'malakor-summon-erupt');
  assert.equal(resetMalakor.summonSpeed, 1.0);
  assert.equal(resetMalakor.summonSmoothness, DEFAULT_CARD_SUMMON_SMOOTHNESS);
  assert.equal(resetMalakor.customSummonStripUrl, undefined);

  const terrabane1 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const resetTerrabane = buildTerrabaneDefaultExtractYCard({
    ...terrabane1,
    attackSequence: 'none',
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 2.5,
  });
  assert.equal(resetTerrabane.attackSequence, 'terrabane_lvl1_strike');
  assert.equal(resetTerrabane.summonSequence, 'none');
  assert.equal(resetTerrabane.abilitySequence, 'none');
  assert.equal(resetTerrabane.summonSpeed, 1.0);
  assert.equal(resetTerrabane.summonSmoothness, DEFAULT_CARD_SUMMON_SMOOTHNESS);
});

test('Extract Y preset storage supports built-in Malakor/Terrabane defaults plus save and delete', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    },
  };

  try {
    const initial = loadExtractYPresets();
    assert.equal(initial.length, BUILTIN_EXTRACT_Y_PRESETS.length);
    assert.ok(initial.some((p) => p.id === 'builtin-malakor-default'));
    assert.ok(initial.some((p) => p.id === 'builtin-terrabane-default'));

    const afterSave = saveExtractYPreset({
      name: 'Malakor Ultra Caldera',
      characterKey: 'malakor',
      mode: 'summon',
      vfxCategory: 'summoning-effect',
      vfxIntensity: 1.35,
      vfxSpeed: 1.15,
      vfxColorPreset: 'magma',
      attackSequence: 'malakor-caldera-strike',
      attackSpeed: 1.25,
      attackSmoothness: 85,
      summonSequence: 'malakor-summon-erupt',
      summonSpeed: 1.1,
      summonSmoothness: 95,
    });
    const customPreset = afterSave.find((p) => p.name === 'Malakor Ultra Caldera');
    assert.ok(customPreset && !customPreset.isBuiltIn);
    assert.ok(store.has(EXTRACT_Y_PRESETS_STORAGE_KEY));

    // Built-in presets cannot be deleted, custom ones can
    const afterAttemptBuiltinDelete = deleteExtractYPreset('builtin-malakor-default');
    assert.equal(afterAttemptBuiltinDelete.length, afterSave.length);

    const afterDelete = deleteExtractYPreset(customPreset!.id);
    assert.equal(afterDelete.length, BUILTIN_EXTRACT_Y_PRESETS.length);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('Terrabane Extract Y Draw 1 Card ability WebP assets, stages, and playback resolve correctly', () => {
  assert.equal(TERRABANE_ABILITY_DRAW_STAGES.length, 6);
  assert.equal(TERRABANE_ABILITY_DRAW_GIF_URL, '/assets/aistudio/terrabane_ability_draw_clean.webp');
  assert.equal(TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL, '/assets/aistudio/terrabane_ability_draw_rgba_sheet.webp');

  const gifPath = path.join(process.cwd(), 'public', TERRABANE_ABILITY_DRAW_GIF_URL);
  const rgbaPath = path.join(process.cwd(), 'public', TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL);
  assert.ok(fs.existsSync(gifPath), `Missing Terrabane ability WebP at ${gifPath}`);
  assert.ok(fs.existsSync(rgbaPath), `Missing Terrabane ability RGBA WebP strip at ${rgbaPath}`);

  // Terrabane Lv2-Lv6 default to terrabane-ability-draw (LVL 1 cleared for pure Extract Auto)
  for (let lvl = 2; lvl <= 6; lvl++) {
    const terrabane = SEED_CARDS.find((c) => c.id === `card-terrabane-lvl${lvl}`)!;
    assert.ok(terrabane);
    assert.equal(defaultAbilitySequenceForCard(terrabane), 'terrabane-ability-draw');
    assert.equal(resolveCardAbilitySequenceId(terrabane), 'terrabane-ability-draw');
  }
  const terrabane1Ability = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  assert.equal(defaultAbilitySequenceForCard(terrabane1Ability), 'none');

  // Non-Terrabane cards default to none
  assert.equal(resolveCardAbilitySequenceId({ id: 'card-malakor-lvl1' }), 'none');

  // Playback spec calculation
  const playback = resolveCardAbilityPlayback({
    id: 'card-terrabane-lvl1',
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: DEFAULT_CARD_ABILITY_SMOOTHNESS,
  });
  assert.equal(playback.sequenceId, 'terrabane-ability-draw');
  assert.equal(playback.replacesStaticCard, true);
  assert.equal(playback.frameCount, 6);
  assert.ok(playback.durationMs >= 1000);
  assert.equal(playback.stripUrl, TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL);

  // Ability spec lookup
  const spec = cardAbilitySequenceSpec('terrabane-ability-draw');
  assert.equal(spec.id, 'terrabane-ability-draw');
  assert.equal(spec.stages.length, 6);
});

test('universal Card Location defaults ON across all cards and honors explicit false opt-out', () => {
  const frostveil = SEED_CARDS.find((c) => c.id === 'card-frostveil-lvl1')!;
  const defaultFrost = resolveCardAttackPlayback(frostveil);
  assert.equal(defaultFrost.showBreakoutLocation, true);
  assert.ok(defaultFrost.locationBgUrl && defaultFrost.locationBgUrl.length > 0);
  assert.equal(
    resolveBreakoutLocationBgUrl(frostveil, 'none'),
    defaultFrost.locationBgUrl
  );

  const frostLocationOff = resolveCardAttackPlayback({
    ...frostveil,
    attackBreakoutShowLocation: false,
  });
  assert.equal(frostLocationOff.showBreakoutLocation, false);

  const malakor = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;
  const malakorDefault = resolveCardAttackPlayback(malakor);
  assert.equal(malakorDefault.showBreakoutLocation, true);
  assert.ok(malakorDefault.locationBgUrl && malakorDefault.locationBgUrl.length > 0);
  const malakorLocationOff = resolveCardAttackPlayback({
    ...malakor,
    attackBreakoutShowLocation: false,
  });
  assert.equal(malakorLocationOff.showBreakoutLocation, false);
});

test('Extract Auto LVL3 strike registry auto-wires generated strikes for non-Terrabane LVL 3 cards', () => {
  const entries = Object.values(EXTRACT_AUTO_LVL3_STRIKES);
  assert.ok(entries.length >= 1, 'expected at least one generated LVL 3 strike');

  for (const entry of entries) {
    const card = SEED_CARDS.find((c) => c.id === entry.cardId);
    assert.ok(card, `missing seed card ${entry.cardId}`);
    assert.equal(resolveExtractAutoLvl3StrikeForCard(card)?.stripUrl, entry.stripUrl);
    assert.equal(defaultAttackSequenceForCard(card), TERRABANE_EXTRACT_Z1_ID);
    assert.equal(resolveCardAttackSequenceId(card), TERRABANE_EXTRACT_Z1_ID);
    assert.deepEqual(attackSequenceIdsForCard(card), ['none', TERRABANE_EXTRACT_Z1_ID]);
    const z1Option = attackSequenceOptionsForCard(card).find(
      (opt) => opt.id === TERRABANE_EXTRACT_Z1_ID
    );
    assert.ok(z1Option, 'Z1 strike option should be offered for generated LVL 3 cards');
    assert.ok(z1Option!.label.includes(entry.name.toUpperCase()));

    const playback = resolveCardAttackPlayback(card);
    assert.equal(playback.sequenceId, TERRABANE_EXTRACT_Z1_ID);
    assert.equal(playback.stripUrl, entry.stripUrl);
    assert.equal(playback.gifUrl, entry.gifUrl);
    assert.equal(playback.frameCount, 6);
    assert.equal(playback.keepCardStatic, true);
    assert.equal(playback.replacesStaticCard, false);
    assert.equal(playback.hideArtworkOnBreakout, true);
    assert.equal(playback.durationMs, 1560);

    for (const url of [entry.stripUrl, entry.gifUrl, entry.sheetUrl]) {
      const disk = path.join(process.cwd(), 'public', url);
      assert.ok(fs.existsSync(disk), `Missing LVL3 asset at ${disk}`);
      assert.ok(fs.statSync(disk).size > 1000);
    }
  }

  // Level 1 pilot families (22 exact-portrait cards) resolve their own strikes.
  const lvl1Expected: Array<[string, string, string]> = [
    ['card-ironclad-lvl1', 'ironclad_lvl1_strike', 'ironclad'],
    ['card-drakos-lvl1', 'drakos_lvl1_strike', 'drakos'],
    ['card-duskweaver-lvl1', 'duskweaver_lvl1_strike', 'duskweaver'],
    ['card-blightfang-lvl1', 'blightfang_lvl1_strike', 'blightfang'],
    ['card-dawnblade-lvl1', 'dawnblade_lvl1_strike', 'dawnblade'],
    ['card-frostveil-lvl1', 'frostveil_lvl1_strike', 'frostveil'],
    ['card-voltreaver-lvl1', 'voltreaver_lvl1_strike', 'voltreaver'],
    ['card-crimsonhorn-lvl1', 'crimsonhorn_lvl1_strike', 'crimsonhorn'],
    ['card-pyresoul-lvl1', 'pyresoul_lvl1_strike', 'pyresoul'],
    ['card-tidemir-lvl1', 'tidemir_lvl1_strike', 'tidemir'],
    ['card-emberfang-lvl1', 'emberfang_lvl1_strike', 'emberfang'],
    ['card-zephyra-lvl1', 'zephyra_lvl1_strike', 'zephyra'],
    ['card-gravehowl-lvl1', 'gravehowl_lvl1_strike', 'gravehowl'],
    ['card-ironvow-lvl1', 'ironvow_lvl1_strike', 'ironvow'],
    ['card-valoris-lvl1', 'valoris_lvl1_strike', 'valoris'],
    ['card-umbris-lvl1', 'umbris_lvl1_strike', 'umbris'],
    ['card-sylphora-lvl1', 'sylphora_lvl1_strike', 'sylphora'],
    ['card-vorgrim-lvl1', 'vorgrim_lvl1_strike', 'vorgrim'],
    ['card-astralon-lvl1', 'astralon_lvl1_strike', 'astralon'],
    ['card-nyxaris-lvl1', 'nyxaris_lvl1_strike', 'nyxaris'],
    ['card-thornguard-lvl1', 'thornguard_lvl1_strike', 'thornguard'],
    ['card-kryovex-lvl1', 'kryovex_lvl1_strike', 'kryovex'],
    ['card-terrabane-lvl1', 'terrabane_lvl1_strike', 'terrabane'],
    ['card-aurelius-lvl1', 'aurelius_lvl1_strike', 'aurelius'],
    ['card-voltcaliber-lvl1', 'voltcaliber_lvl1_strike', 'voltcaliber'],
    ['card-veilwing-lvl1', 'veilwing_lvl1_strike', 'veilwing'],
    ['card-cindermaw-lvl1', 'cindermaw_lvl1_strike', 'cindermaw'],
    ['card-basaltion-lvl1', 'basaltion_lvl1_strike', 'basaltion'],
    ['card-solarion-lvl1', 'solarion_lvl1_strike', 'solarion'],
    ['card-plagueborn-lvl1', 'plagueborn_lvl1_strike', 'plagueborn'],
    ['card-riftwarden-lvl1', 'riftwarden_lvl1_strike', 'riftwarden'],
    ['card-glaciermaw-lvl1', 'glaciermaw_lvl1_strike', 'glaciermaw'],
    ['card-morgatha-lvl1', 'morgatha_lvl1_strike', 'morgatha'],
    ['card-kenjira-lvl1', 'kenjira_lvl1_strike', 'kenjira'],
    ['card-thalassor-lvl1', 'thalassor_lvl1_strike', 'thalassor'],
    ['card-vesperion-lvl1', 'vesperion_lvl1_strike', 'vesperion'],
    ['card-kairozen-lvl1', 'kairozen_lvl1_strike', 'kairozen'],
    ['card-ursarion-lvl1', 'ursarion_lvl1_strike', 'ursarion'],
    ['card-ravenna-lvl1', 'ravenna_lvl1_strike', 'ravenna'],
    ['card-luminara-lvl1', 'luminara_lvl1_strike', 'luminara'],
  ];
  const lvl1LocationFamilies = new Set([
    'emberfang',
    'zephyra',
    'gravehowl',
    'ironvow',
    'valoris',
    'umbris',
    'sylphora',
    'vorgrim',
    'astralon',
    'nyxaris',
    'thornguard',
    'kryovex',
    'terrabane',
    'aurelius',
    'voltcaliber',
    'veilwing',
    'cindermaw',
    'basaltion',
    'solarion',
    'plagueborn',
    'riftwarden',
    'glaciermaw',
    'morgatha',
    'kenjira',
    'thalassor',
    'vesperion',
    'kairozen',
    'ursarion',
    'ravenna',
    'luminara',
  ]);
  for (const [cardId, seqId, family] of lvl1Expected) {
    const c = SEED_CARDS.find((card) => card.id === cardId)!;
    assert.equal(defaultAttackSequenceForCard(c), seqId);
    assert.equal(resolveCardAttackSequenceId(c), seqId);
    const playback = resolveCardAttackPlayback(c);
    assert.equal(playback.showBreakoutLocation, true, `${cardId} should start with Location ON`);
    assert.equal(
      resolveCardAttackPlayback({ ...c, attackBreakoutShowLocation: false }).showBreakoutLocation,
      false
    );
    if (lvl1LocationFamilies.has(family)) {
      const expectedLocationUrl = `/assets/aistudio/${family}_lvl1_extract_z2_location.webp`;
      assert.equal(playback.locationBgUrl, expectedLocationUrl);
      assert.equal(resolveBreakoutLocationBgUrl(c, resolveCardAttackSequenceId(c)), expectedLocationUrl);
      const locDisk = path.join(process.cwd(), 'public', expectedLocationUrl);
      assert.ok(fs.existsSync(locDisk), `Missing LVL1 location asset at ${locDisk}`);
      assert.ok(fs.statSync(locDisk).size > 5000);
    }
    for (const suffix of ['rgba_sheet.webp', 'clean.webp', 'sheet.webp']) {
      const disk = path.join(process.cwd(), 'public/assets/aistudio', `${family}_lvl1_extract_z1_${suffix}`);
      assert.ok(fs.existsSync(disk), `Missing LVL1 asset at ${disk}`);
      assert.ok(fs.statSync(disk).size > 1000);
    }
  }
  // Un-piloted LVL 1 family cards stay without a strike, and Terrabane LVL 3 keeps its built-in Z1 asset.
  const vantaLvl1 = SEED_CARDS.find((c) => c.id === 'card-vanta-lvl1')!;
  assert.equal(defaultAttackSequenceForCard(vantaLvl1), 'none');
  assert.equal(resolveCardAttackSequenceId(vantaLvl1), 'none');
  const terrabaneLvl3 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl3')!;
  assert.equal(resolveExtractAutoLvl3StrikeForCard(terrabaneLvl3), null);
  assert.equal(
    resolveCardAttackPlayback(terrabaneLvl3).stripUrl,
    TERRABANE_EXTRACT_Z1_RGBA_SHEET_URL
  );
});

test('Extract Auto LVL3 registry wires per-family Z2 location backdrop and Z3 hero Super Power', () => {
  const entriesWithZ2 = Object.values(EXTRACT_AUTO_LVL3_STRIKES).filter((e) => e.locationBgUrl);
  assert.ok(entriesWithZ2.length >= 1, 'expected at least one generated Z2 location scene');

  for (const entry of entriesWithZ2) {
    const card = SEED_CARDS.find((c) => c.id === entry.cardId);
    assert.ok(card, `missing seed card ${entry.cardId}`);
    assert.equal(resolveBreakoutLocationBgUrl(card, TERRABANE_EXTRACT_Z1_ID), entry.locationBgUrl);
    const playback = resolveCardAttackPlayback(card);
    assert.equal(playback.showBreakoutLocation, true);
    assert.equal(playback.locationBgUrl, entry.locationBgUrl);
    assert.ok(entry.locationName && entry.locationName.includes(entry.name));
    const disk = path.join(process.cwd(), 'public', entry.locationBgUrl!);
    assert.ok(fs.existsSync(disk), `Missing Z2 location asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 3000);
    // Explicit location toggle off still hides the backdrop during Z1 playback.
    const hidden = resolveCardAttackPlayback({ ...card, attackBreakoutShowLocation: false });
    assert.equal(hidden.showBreakoutLocation, false);
  }

  const entriesWithZ3 = Object.values(EXTRACT_AUTO_LVL3_STRIKES).filter((e) => e.z3HeroUrl);
  assert.ok(entriesWithZ3.length >= 1, 'expected at least one generated Z3 hero sprite');

  for (const entry of entriesWithZ3) {
    const card = SEED_CARDS.find((c) => c.id === entry.cardId);
    assert.ok(card, `missing seed card ${entry.cardId}`);
    const hero = resolveExtractAutoLvl3Z3HeroForCard(card);
    assert.ok(hero, `expected Z3 hero override for ${entry.family}`);
    assert.equal(hero!.url, entry.z3HeroUrl);
    assert.ok(hero!.centerXPct > 0.2 && hero!.centerXPct < 0.8);
    assert.ok(hero!.handXPct > 0.5 && hero!.handXPct <= 1);
    assert.ok(hero!.handYPct > 0.1 && hero!.handYPct < 0.8);
    const disk = path.join(process.cwd(), 'public', entry.z3HeroUrl!);
    assert.ok(fs.existsSync(disk), `Missing Z3 hero asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 2000);

    // LVL 3 cards with a generated Z3 hero get Super Power + Upgrade Super Power wheel slots.
    const slots = getCardWheelSlots(card);
    assert.equal(slots[0].effectId, 'strike');
    assert.equal(slots[1].effectId, 'super-power');
    assert.equal(slots[1].enabled, true);
    assert.equal(slots[2].effectId, 'upgrade-super-power');
    assert.equal(slots[2].enabled, true);

    const lvl1 = SEED_CARDS.find((c) => c.id === card!.id.replace('lvl3', 'lvl1'));
    if (lvl1) assert.equal(getCardWheelSlots(lvl1)[1].effectId, null);
  }

  // Terrabane LVL 3 keeps its official assets and global hero; other LVL 1 cards stay default.
  const terrabaneLvl3 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl3')!;
  assert.equal(resolveExtractAutoLvl3Z3HeroForCard(terrabaneLvl3), null);
  assert.equal(getCardWheelSlots(SEED_CARDS.find((c) => c.id === 'card-ironclad-lvl1')!)[1].effectId, null);
});

test('Spell Scroll cards default to spell playback (Soul Reaping 3 green hands, others spell-scroll-unroll) and support custom strip overrides', () => {
  const soulReaping = SEED_CARDS.find((c) => c.id === 'card-spell-soul-reaping')!;
  assert.ok(soulReaping, 'SEED_CARDS should include card-spell-soul-reaping');
  assert.equal(defaultAbilitySequenceForCard(soulReaping), SOUL_REAPING_HANDS_ID);
  assert.equal(resolveCardAbilitySequenceId(soulReaping), SOUL_REAPING_HANDS_ID);
  assert.deepEqual(abilitySequenceIdsForCard(soulReaping), [
    SOUL_REAPING_HANDS_ID,
    'spell-scroll-unroll',
    'none',
  ]);

  const soulPlayback = resolveCardAbilityPlayback(soulReaping);
  assert.equal(soulPlayback.sequenceId, SOUL_REAPING_HANDS_ID);
  assert.equal(soulPlayback.frameCount, 6);
  assert.equal(soulPlayback.stripUrl, SOUL_REAPING_HANDS_STRIP_URL);
  for (const rel of [SOUL_REAPING_HANDS_GIF_URL, SOUL_REAPING_HANDS_SHEET_URL, SOUL_REAPING_HANDS_STRIP_URL]) {
    const abs = path.join(process.cwd(), 'public', rel);
    assert.ok(fs.existsSync(abs), `Missing Soul Reaping asset at ${abs}`);
    assert.ok(fs.statSync(abs).size > 5000);
  }
  assert.deepEqual(
    auditSpriteStripEdges(path.join(process.cwd(), 'public', SOUL_REAPING_HANDS_STRIP_URL)),
    []
  );

  const spellCard = SEED_CARDS.find((c) => c.id === 'card-spell-cinder-tempest')!;
  assert.ok(spellCard, 'SEED_CARDS should include card-spell-cinder-tempest');
  assert.equal(defaultAbilitySequenceForCard(spellCard), 'spell-scroll-unroll');
  assert.equal(resolveCardAbilitySequenceId(spellCard), 'spell-scroll-unroll');
  assert.deepEqual(abilitySequenceIdsForCard(spellCard), [
    'soul-reaping-hands',
    'spell-scroll-unroll',
    'none',
  ]);

  const playback = resolveCardAbilityPlayback(spellCard);
  assert.equal(playback.sequenceId, 'spell-scroll-unroll');
  assert.equal(playback.frameCount, 6);
  assert.equal(playback.stripUrl, '/assets/aistudio/spell_scroll_unroll_strip.png');
  assert.ok(playback.durationMs >= 1000);

  const stripDisk = path.join(process.cwd(), 'public', playback.stripUrl!);
  assert.ok(fs.existsSync(stripDisk), `Missing spell scroll strip at ${stripDisk}`);
  assert.ok(fs.statSync(stripDisk).size > 5000);

  const customSpellPlayback = resolveCardAbilityPlayback({
    id: 'custom-spell-1',
    cardType: 'spell',
    abilitySequence: 'custom-movie-ability',
    customAbilityStripUrl: 'data:image/png;base64,iVBORw0KGgo=',
    customAbilityFrameCount: 6,
    customAbilityBoxWidthPct: 162,
    customAbilityBoxHeightPct: 134,
    customAbilityCenterLeftPct: 48,
    customAbilityCenterTopPct: 52,
    abilitySpeed: 1.5,
  });
  assert.equal(customSpellPlayback.sequenceId, 'custom-movie-ability');
  assert.equal(customSpellPlayback.boxWidthPct, 162);
  assert.equal(customSpellPlayback.boxHeightPct, 134);
  assert.equal(customSpellPlayback.centerLeftPct, '48%');
  assert.equal(customSpellPlayback.centerTopPct, '52%');
});

test('Rule #10 automated pixel QA: all 40 Level 1 RGBA strips have clean perimeter margins and zero flat edge cuts', () => {
  const assetsDir = path.join(process.cwd(), 'public', 'assets', 'aistudio');
  const lvl1Strips = fs
    .readdirSync(assetsDir)
    .filter((f) => f.endsWith('_lvl1_extract_z1_rgba_sheet.webp'))
    .sort();
  assert.ok(lvl1Strips.length >= 40, `Expected at least 40 LVL1 RGBA strips, found ${lvl1Strips.length}`);

  for (const file of lvl1Strips) {
    const issues = auditSpriteStripEdges(path.join(assetsDir, file));
    assert.deepEqual(
      issues,
      [],
      `Square-cut or border-clipping pixel QA failure in ${file}: ${JSON.stringify(issues)}`
    );
  }
});

test('EXTRACT_AUTO_MANDATORY_RULES permanently encodes Rule #9 (Location) and Rule #10 (Zero Square Edge Cuts)', () => {
  const ruleIds = new Set(EXTRACT_AUTO_MANDATORY_RULES.map((r) => r.id));
  assert.ok(ruleIds.has('rule-0-exact-portrait-lock'));
  assert.ok(ruleIds.has('rule-7-no-clipped-projectiles'));
  assert.ok(ruleIds.has('rule-8-unique-projectile-shapes'));
  assert.ok(ruleIds.has('rule-9-always-extract-location-default-on'));
  assert.ok(ruleIds.has('rule-10-zero-square-edge-cuts'));
  const rule10 = EXTRACT_AUTO_MANDATORY_RULES.find((r) => r.id === 'rule-10-zero-square-edge-cuts')!;
  assert.equal(rule10.severity, 'critical');
  assert.ok(rule10.rule.includes('12px'));
});

test('Malakor LVL 6 ships Extract Auto Z1/Z2 + upgraded held-last-frame Z3 Super Power with clean edges', () => {
  const malakorLvl6 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl6');
  assert.ok(malakorLvl6, 'SEED_CARDS should include card-malakor-lvl6');
  assert.equal(malakorLvl6!.name, 'MALAKOR LVL 6');
  assert.equal(malakorLvl6!.attackSequence, MALAKOR_LVL6_STRIKE_ID);
  assert.equal(malakorLvl6!.attackBreakoutShowLocation, true);
  assert.equal(defaultAttackSequenceForCard(malakorLvl6!), MALAKOR_LVL6_STRIKE_ID);
  assert.equal(resolveCardAttackSequenceId(malakorLvl6!), MALAKOR_LVL6_STRIKE_ID);

  // Wheel slots: Strike + Drag 2 + Super Power (95 dmg, 6000ms) + Upgrade Super Power (+2s)
  const slots = getCardWheelSlots(malakorLvl6!);
  assert.equal(slots[0].effectId, 'strike');
  assert.equal(slots[1].effectId, 'drag');
  assert.equal(slots[1].value, 2);
  assert.equal(slots[2].effectId, 'super-power');
  assert.equal(slots[2].value, 95);
  assert.equal(slots[2].durationMs, 6000);
  assert.equal(slots[3].effectId, 'upgrade-super-power');
  assert.equal(slots[3].value, 2);

  // Extract Auto Z1 + Z2 Location playback
  const playback = resolveCardAttackPlayback(malakorLvl6!);
  assert.equal(playback.sequenceId, MALAKOR_LVL6_STRIKE_ID);
  assert.equal(playback.keepCardStatic, true);
  assert.equal(playback.hideArtworkOnBreakout, true);
  assert.equal(playback.showBreakoutLocation, true);
  assert.equal(playback.locationBgUrl, MALAKOR_LVL6_LOCATION_BG_URL);
  assert.equal(playback.frameCount, 6);
  assert.equal(playback.stripUrl, MALAKOR_LVL6_STRIP_URL);

  // Upgraded Extract Z3 held-last-frame Super Power override (palm-vortex-circle, no rock spheres!)
  const z3Hero = resolveExtractAutoLvl3Z3HeroForCard(malakorLvl6!);
  assert.ok(z3Hero, 'Malakor LVL 6 must resolve an Extract Z3 hero override');
  assert.equal(z3Hero!.url, MALAKOR_LVL6_Z3_HERO_URL);
  assert.equal(z3Hero!.introStripUrl, MALAKOR_LVL6_STRIP_URL);
  assert.equal(z3Hero!.introFrameCount, 6);
  assert.equal(z3Hero!.introHoldFrameIndex, 3);
  assert.equal(z3Hero!.rocksStripUrl ?? null, null);
  assert.equal(z3Hero!.themeVariant, 'hellfire');
  assert.equal(z3Hero!.chargeStyle, 'palm-vortex-circle');
  assert.ok(z3Hero!.handXPct > 0.5 && z3Hero!.handXPct < 0.9);
  assert.ok(z3Hero!.handYPct > 0.2 && z3Hero!.handYPct < 0.6);

  // All Malakor LVL 6 Extract WebP assets exist on disk & Z1 strip passes zero-square-cut QA
  for (const assetUrl of [
    MALAKOR_LVL6_SHEET_URL,
    MALAKOR_LVL6_STRIP_URL,
    MALAKOR_LVL6_GIF_URL,
    MALAKOR_LVL6_LOCATION_BG_URL,
    MALAKOR_LVL6_Z3_HERO_URL,
  ]) {
    const disk = path.join(process.cwd(), 'public', assetUrl);
    assert.ok(fs.existsSync(disk), `Missing Malakor LVL 6 asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 5000, `Asset ${assetUrl} unexpectedly small`);
  }

  const stripIssues = auditSpriteStripEdges(
    path.join(process.cwd(), 'public', MALAKOR_LVL6_STRIP_URL)
  );
  assert.deepEqual(
    stripIssues,
    [],
    `Malakor LVL 6 Z1 RGBA strip failed edge QA: ${JSON.stringify(stripIssues)}`
  );
});

test('Blightfang LVL 6 ships Extract Auto Z1/Z2 + unique Tri-Hydra Venom Z3 Super Power with clean edges', () => {
  const blightfangLvl6 = SEED_CARDS.find((c) => c.id === 'card-blightfang-lvl6');
  assert.ok(blightfangLvl6, 'SEED_CARDS should include card-blightfang-lvl6');
  assert.equal(blightfangLvl6!.name, 'BLIGHTFANG LVL 6');
  assert.equal(blightfangLvl6!.attackSequence, BLIGHTFANG_LVL6_STRIKE_ID);
  assert.equal(blightfangLvl6!.attackBreakoutShowLocation, true);
  assert.equal(defaultAttackSequenceForCard(blightfangLvl6!), BLIGHTFANG_LVL6_STRIKE_ID);
  assert.equal(resolveCardAttackSequenceId(blightfangLvl6!), BLIGHTFANG_LVL6_STRIKE_ID);

  // Wheel slots: Strike + Poison 55 + Super Power (90 dmg, 6000ms) + Upgrade Super Power (+2s)
  const slots = getCardWheelSlots(blightfangLvl6!);
  assert.equal(slots[0].effectId, 'strike');
  assert.equal(slots[1].effectId, 'poison');
  assert.equal(slots[1].value, 55);
  assert.equal(slots[2].effectId, 'super-power');
  assert.equal(slots[2].value, 90);
  assert.equal(slots[2].durationMs, 6000);
  assert.equal(slots[3].effectId, 'upgrade-super-power');
  assert.equal(slots[3].value, 2);

  // Extract Auto Z1 + Z2 Location playback
  const playback = resolveCardAttackPlayback(blightfangLvl6!);
  assert.equal(playback.sequenceId, BLIGHTFANG_LVL6_STRIKE_ID);
  assert.equal(playback.keepCardStatic, true);
  assert.equal(playback.hideArtworkOnBreakout, true);
  assert.equal(playback.showBreakoutLocation, true);
  assert.equal(playback.locationBgUrl, BLIGHTFANG_LVL6_LOCATION_BG_URL);
  assert.equal(playback.frameCount, 6);
  assert.equal(playback.stripUrl, BLIGHTFANG_LVL6_STRIP_URL);

  // Unique Extract Z3 Hydra Venom Super Power override
  const z3Hero = resolveExtractAutoLvl3Z3HeroForCard(blightfangLvl6!);
  assert.ok(z3Hero, 'Blightfang LVL 6 must resolve an Extract Z3 hero override');
  assert.equal(z3Hero!.url, BLIGHTFANG_LVL6_Z3_HERO_URL);
  assert.equal(z3Hero!.introStripUrl, BLIGHTFANG_LVL6_STRIP_URL);
  assert.equal(z3Hero!.introFrameCount, 6);
  assert.equal(z3Hero!.introHoldFrameIndex, 3);
  assert.equal(z3Hero!.themeVariant, 'venom');
  assert.equal(z3Hero!.chargeStyle, 'hydra-venom');
  assert.ok(z3Hero!.handXPct > 0.7 && z3Hero!.handXPct < 0.9);
  assert.ok(z3Hero!.handYPct > 0.25 && z3Hero!.handYPct < 0.55);

  for (const assetUrl of [
    BLIGHTFANG_LVL6_SHEET_URL,
    BLIGHTFANG_LVL6_STRIP_URL,
    BLIGHTFANG_LVL6_GIF_URL,
    BLIGHTFANG_LVL6_LOCATION_BG_URL,
    BLIGHTFANG_LVL6_Z3_HERO_URL,
  ]) {
    const disk = path.join(process.cwd(), 'public', assetUrl);
    assert.ok(fs.existsSync(disk), `Missing Blightfang LVL 6 asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 5000, `Asset ${assetUrl} unexpectedly small`);
  }

  const stripIssues = auditSpriteStripEdges(
    path.join(process.cwd(), 'public', BLIGHTFANG_LVL6_STRIP_URL)
  );
  assert.deepEqual(
    stripIssues,
    [],
    `Blightfang LVL 6 Z1 RGBA strip failed edge QA: ${JSON.stringify(stripIssues)}`
  );
});

test('Kitsara LVL 1 Strike and Glaciermaw LVL 6 mouth cryo-beam Super Power ship with clean edges', () => {
  const kitsara = SEED_CARDS.find((c) => c.id === 'card-kitsara-lvl1');
  assert.ok(kitsara, 'SEED_CARDS should include card-kitsara-lvl1');
  assert.equal(kitsara!.attackSequence, KITSARA_LVL1_STRIKE_ID);
  assert.equal(defaultAttackSequenceForCard(kitsara!), KITSARA_LVL1_STRIKE_ID);
  assert.equal(resolveCardAttackSequenceId(kitsara!), KITSARA_LVL1_STRIKE_ID);

  const kitsaraPb = resolveCardAttackPlayback(kitsara!);
  assert.equal(kitsaraPb.sequenceId, KITSARA_LVL1_STRIKE_ID);
  assert.equal(kitsaraPb.showBreakoutLocation, true);
  assert.equal(kitsaraPb.locationBgUrl, KITSARA_LVL1_LOCATION_BG_URL);
  assert.equal(kitsaraPb.frameCount, 6);
  assert.equal(kitsaraPb.stripUrl, KITSARA_LVL1_STRIP_URL);

  for (const assetUrl of [
    KITSARA_LVL1_SHEET_URL,
    KITSARA_LVL1_STRIP_URL,
    KITSARA_LVL1_GIF_URL,
    KITSARA_LVL1_LOCATION_BG_URL,
  ]) {
    const disk = path.join(process.cwd(), 'public', assetUrl);
    assert.ok(fs.existsSync(disk), `Missing Kitsara LVL 1 asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 5000, `Asset ${assetUrl} unexpectedly small`);
  }
  assert.deepEqual(
    auditSpriteStripEdges(path.join(process.cwd(), 'public', KITSARA_LVL1_STRIP_URL)),
    []
  );

  const glaciermaw = SEED_CARDS.find((c) => c.id === 'card-glaciermaw-lvl6');
  assert.ok(glaciermaw, 'SEED_CARDS should include card-glaciermaw-lvl6');
  assert.equal(glaciermaw!.attackSequence, GLACIERMAW_LVL6_STRIKE_ID);
  assert.equal(defaultAttackSequenceForCard(glaciermaw!), GLACIERMAW_LVL6_STRIKE_ID);
  assert.equal(resolveCardAttackSequenceId(glaciermaw!), GLACIERMAW_LVL6_STRIKE_ID);

  const gmSlots = getCardWheelSlots(glaciermaw!);
  assert.equal(gmSlots[0].effectId, 'strike');
  assert.equal(gmSlots[1].effectId, 'shield');
  assert.equal(gmSlots[1].value, 60);
  assert.equal(gmSlots[2].effectId, 'super-power');
  assert.equal(gmSlots[2].value, 96);
  assert.equal(gmSlots[2].durationMs, 6000);
  assert.equal(gmSlots[3].effectId, 'upgrade-super-power');
  assert.equal(gmSlots[3].value, 2);

  const gmPb = resolveCardAttackPlayback(glaciermaw!);
  assert.equal(gmPb.sequenceId, GLACIERMAW_LVL6_STRIKE_ID);
  assert.equal(gmPb.showBreakoutLocation, true);
  assert.equal(gmPb.locationBgUrl, GLACIERMAW_LVL6_LOCATION_BG_URL);
  assert.equal(gmPb.frameCount, 6);
  assert.equal(gmPb.stripUrl, GLACIERMAW_LVL6_STRIP_URL);

  const gmHero = resolveExtractAutoLvl3Z3HeroForCard(glaciermaw!);
  assert.ok(gmHero, 'Glaciermaw LVL 6 must resolve an Extract Z3 hero override');
  assert.equal(gmHero!.url, GLACIERMAW_LVL6_Z3_HERO_URL);
  assert.equal(gmHero!.themeVariant, 'frost');
  assert.equal(gmHero!.chargeStyle, 'mouth-cryo-beam');
  assert.equal(gmHero!.introStripUrl, GLACIERMAW_LVL6_STRIP_URL);
  assert.equal(gmHero!.rocksStripUrl, GLACIERMAW_LVL6_Z3_BLUEFIRE_URL);
  assert.equal(gmHero!.rocksFrameCount, 6);
  assert.ok(gmHero!.handXPct > 0.58 && gmHero!.handXPct < 0.63);
  assert.ok(gmHero!.handYPct > 0.34 && gmHero!.handYPct < 0.40);

  const ruleIds = new Set(EXTRACT_AUTO_MANDATORY_RULES.map((r) => r.id));
  assert.ok(ruleIds.has('rule-11-real-painted-vfx-only'), 'Missing Rule #11 for real painted elemental VFX');
  assert.ok(ruleIds.has('rule-12-complete-unclipped-z3-cutout'), 'Missing Rule #12 for unclipped Z3 hero cutout');

  for (const assetUrl of [
    GLACIERMAW_LVL6_SHEET_URL,
    GLACIERMAW_LVL6_STRIP_URL,
    GLACIERMAW_LVL6_GIF_URL,
    GLACIERMAW_LVL6_LOCATION_BG_URL,
    GLACIERMAW_LVL6_Z3_HERO_URL,
    GLACIERMAW_LVL6_Z3_BLUEFIRE_URL,
  ]) {
    const disk = path.join(process.cwd(), 'public', assetUrl);
    assert.ok(fs.existsSync(disk), `Missing Glaciermaw LVL 6 asset at ${disk}`);
    assert.ok(fs.statSync(disk).size > 5000, `Asset ${assetUrl} unexpectedly small`);
  }
  assert.deepEqual(
    auditSpriteStripEdges(path.join(process.cwd(), 'public', GLACIERMAW_LVL6_STRIP_URL)),
    []
  );
});

