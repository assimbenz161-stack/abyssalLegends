import test from 'node:test';
import assert from 'node:assert/strict';
import type { CardData } from '../types/game';
import {
  BUILTIN_CHARACTER_ABILITY_PRESETS,
  DEFAULT_OPTIONS_SECTIONS_OPEN,
  DEFAULT_SETTINGS,
  STORAGE_KEYS,
  applyCharacterAbilityPresetToCard,
  applyCrimsonhornLv5ExtractYExample,
  applyTurnStartStatusTicks,
  cardHasAnyEffects,
  chooseEnemyAction,
  clampNumber,
  clampStatValue,
  computeEvolutionStatProgression,
  createCombatant,
  deduplicateAndSanitizeCards,
  deduplicateForgePresets,
  deleteCharacterAbilityPreset,
  formatCombatAttackBanner,
  formatStatDisplay,
  formatWheelAbilityBanner,
  getDeckCardStacks,
  getDefaultNextEvolutionCard,
  getEffectiveDefaultSettings,
  getEvolutionPackCards,
  getExplainBannerText,
  isEvolutionLockedTier,
  isLegacySoulReaperCard,
  loadCharacterAbilityPresets,
  loadPersistedBattleDecks,
  loadPersistedCards,
  loadPersistedDeletedItems,
  loadPersistedSettings,
  prepareBattleDeckWithCard,
  reorderDeckCardGroup,
  reorderDeckCardIds,
  resetAllCharactersAndApplyCrimsonhornExample,
  resolveBasicStrike,
  resolveSocketAbility,
  roundStat,
  sanitizeBattleDecksState,
  sanitizeCharacterAbilityPresets,
  sanitizeDeletedItems,
  sanitizeSettings,
  saveLocalGlobalDefaultSettings,
  saveNamedCharacterAbilityPreset,
  savePersistedBattleDecks,
  savePersistedCards,
  savePersistedDeletedItems,
  savePersistedDeletedSeedIds,
  savePersistedSettings,
  stepScrollWheelIndex,
  stripEffectsFromCard,
  stripLegacyCoreCards,
  tickSocketCooldowns,
  toggleHeroInDeck,
  upsertAutoSavedCharacterPreset,
  validateAndBuildCustomCard,
  mergeForgedCardWithOriginal,
} from './cardLogic';
import { sanitizeTargetImpacts } from './targetImpactVisuals';
import {
  EFFECT_GALLERY_ITEMS,
  buildEffectTextFromSlots,
  cardWheelAura,
  cardWheelDurationMs,
  effectAuraForMode,
  effectDurationForMode,
  getCardDragsPerTurn,
  getCardWheelSlots,
  getSlotRequiredTurns,
  isWheelSlotUnlocked,
  stepNonEmptyWheelSlot,
} from './effectVisuals';
import { buildMalakorDefaultExtractYCard } from './attackSequences';
import { SUMMON_ART_OPTIONS, summonArtColors } from './summonVisuals';
import {
  ATTACK_ICON_OPTIONS,
  CARD_FRAME_OPTIONS,
  CARD_STYLE_OPTIONS,
  CREST_BUTTON_OPTIONS,
  HEALTH_ICON_OPTIONS,
  POWER_STYLE_OPTIONS,
  RARITY_BUTTON_COLORS,
  TYPE_SHAPE_OPTIONS,
  getCardStyleSpec,
  getRarityButtonColors,
} from './cardForgeStyles';
import type { ForgePreset } from '../types/game';
import { SEED_CARDS, SEED_SPELL_CARDS } from '../data/seedCards';
import { BUNDLED_CARD_ART } from '../data/artRegistry';
import {
  extractWebpFrameSubchunks,
  muxSingleWebpFramesToAnimatedWebp,
} from './spriteSheetToGif';

test('clampNumber clamps out-of-range stats cleanly', () => {
  assert.equal(clampNumber(150, 0, 100), 100);
  assert.equal(clampNumber(-20, 0, 100), 0);
  assert.equal(clampNumber(842.6, 0, 1000), 843);
});

test('validateAndBuildCustomCard rejects invalid inputs and accepts valid custom cards', () => {
  const invalid = validateAndBuildCustomCard({
    name: 'A',
    element: 'DARK',
    power: 50,
    attack: 500,
    health: 500,
    rarity: 'RARE',
    effectText: 'Short',
    artKey: 'ironclad-warrior',
    sockets: [],
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.length >= 2);

  const valid = validateAndBuildCustomCard({
    name: 'Obsidian Wyrm',
    subtitle: 'Harbinger of the Ashes',
    classification: 'DEMON / FIEND',
    attackRange: 'ranged',
    cardFrame: 'flame-x',
    cardStyle: 'unclassic-basic',
    artScale: 120,
    artPanX: -10,
    artPanY: 14,
    element: 'FIRE',
    secondaryElement: 'DARK',
    power: 120,
    attack: 950,
    health: 880,
    rarity: 'LEGENDARY',
    effectText: 'Unleashes magma surges that burn every armored foe.',
    artKey: 'emberfang-warrior',
    sockets: ['burn', 'fury', 'crit', 'armor', 'haste'],
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.sanitized?.name, 'OBSIDIAN WYRM');
  assert.equal(valid.sanitized?.power, 100);
  assert.equal(valid.sanitized?.sockets.length, 5);
  assert.equal(valid.sanitized?.cardFrame, 'flame-x');
  assert.equal(valid.sanitized?.cardStyle, 'unclassic-basic');
  assert.equal(valid.sanitized?.classification, 'DEMON / FIEND');
  assert.equal(valid.sanitized?.subtitle, 'Harbinger of the Ashes');
  assert.equal(valid.sanitized?.attackRange, 'ranged');
  assert.equal(valid.sanitized?.secondaryElement, 'DARK');
  assert.equal(valid.sanitized?.artScale, 120);
  assert.equal(valid.sanitized?.artPanX, -10);
  assert.equal(valid.sanitized?.artPanY, 14);

  const duplicateType = validateAndBuildCustomCard({
    name: 'Single Fire',
    element: 'FIRE',
    secondaryElement: 'FIRE',
    power: 50,
    attack: 400,
    health: 500,
    rarity: 'COMMON',
    effectText: 'Burns enemies on entry.',
    artKey: 'emberfang-warrior',
    sockets: ['burn'],
  });
  assert.equal(duplicateType.valid, true);
  assert.equal(duplicateType.sanitized?.secondaryElement, undefined);
});

const DUEL_HERO_FIXTURE = {
  ...SEED_CARDS[0],
  power: 85,
  attack: 720,
  health: 840,
  sockets: ['burn', 'armor', 'haste', 'drain', 'crit'] as ('burn' | 'armor' | 'haste' | 'drain' | 'crit')[],
};

const DUEL_ENEMY_FIXTURE = {
  ...SEED_CARDS[1],
  power: 90,
  attack: 810,
  health: 920,
  sockets: ['burn', 'armor', 'haste', 'curse', 'crit'] as ('burn' | 'armor' | 'haste' | 'curse' | 'crit')[],
};

const DUEL_WEAK_FIXTURE = {
  ...SEED_CARDS[9],
  power: 58,
  attack: 640,
  health: 660,
  sockets: ['burn', 'armor', 'haste', 'drain', 'crit'] as ('burn' | 'armor' | 'haste' | 'drain' | 'crit')[],
};

test('Flame Slash deals 150 + 25% ATK damage and applies 45 Burn for 2 turns', () => {
  const hero = createCombatant(DUEL_HERO_FIXTURE); // ATK 720, sockets[0] = burn
  const enemy = createCombatant(DUEL_ENEMY_FIXTURE); // Abyssal Titan

  const res = resolveSocketAbility(hero, enemy, 0);
  assert.equal(res.abilityName, 'FLAME SLASH!');
  assert.equal(res.finalDamage, 330); // 150 + 0.25 * 720 = 330
  assert.equal(res.updatedDefender.statuses.burn, 45);
  assert.equal(res.updatedDefender.statuses.burnTurns, 2);
  assert.equal(res.updatedAttacker.socketCooldowns[0], 2);

  // Two turns of burn ticks (45 each) then expires
  const tick1 = applyTurnStartStatusTicks(res.updatedDefender);
  assert.equal(tick1.tickDamage, 45);
  assert.equal(tick1.updated.statuses.burnTurns, 1);
  const tick2 = applyTurnStartStatusTicks(tick1.updated);
  assert.equal(tick2.tickDamage, 45);
  assert.equal(tick2.updated.statuses.burnTurns, 0);
  assert.equal(tick2.updated.statuses.burn, 0);
});

test('Aegis Bastion grants 180 shield and reflects 30% of incoming damage', () => {
  const hero = createCombatant(DUEL_HERO_FIXTURE); // sockets[1] = armor
  const enemy = createCombatant(DUEL_ENEMY_FIXTURE);

  const bastion = resolveSocketAbility(hero, enemy, 1);
  assert.equal(bastion.updatedAttacker.statuses.armor, 180);
  assert.equal(bastion.updatedAttacker.statuses.reflectRatio, 0.3);

  const counter = resolveBasicStrike(bastion.updatedDefender, bastion.updatedAttacker);
  assert.ok(counter.reflectedDamage > 0);
  assert.ok(counter.updatedDefender.statuses.armor < 180);
  assert.ok(counter.updatedAttacker.currentHealth < bastion.updatedDefender.currentHealth);
});

test('Skull Curse reduces enemy ATK by 25% and steals 60 HP when cursed foe casts', () => {
  const hero = createCombatant(DUEL_HERO_FIXTURE);
  hero.currentHealth = 500;
  const enemy = createCombatant(DUEL_ENEMY_FIXTURE); // Abyssal Titan: sockets[3] = curse

  // Enemy casts Skull Curse on hero -> hero is cursed
  const hex = resolveSocketAbility(enemy, hero, 3);
  assert.equal(hex.updatedDefender.statuses.curse, 2);

  // Now cursed hero casts Flame Slash: deals 75% damage AND enemy steals 60 HP
  const enemyBefore = hex.updatedAttacker.currentHealth;
  const cursedCast = resolveSocketAbility(hex.updatedDefender, hex.updatedAttacker, 0);
  assert.equal(cursedCast.soulHexLeech, 60);
  assert.equal(cursedCast.finalDamage, Math.round(330 * 0.75));
  assert.equal(
    cursedCast.updatedDefender.currentHealth,
    Math.min(enemy.maxHealth, enemyBefore - cursedCast.finalDamage + 60)
  );
});

test('Storm Surge Overcharges when enemy Power is lower, refreshing cooldowns + bonus strike', () => {
  const hero = createCombatant(DUEL_HERO_FIXTURE); // Power 85, sockets[2] = haste
  hero.socketCooldowns = { 0: 2 };
  const weakerEnemy = createCombatant(DUEL_WEAK_FIXTURE); // Blood Knight: Power 58

  const res = resolveSocketAbility(hero, weakerEnemy, 2);
  assert.equal(res.overcharged, true);
  assert.ok(res.bonusStrikeDamage > 0);
  assert.equal(res.updatedAttacker.socketCooldowns[0], undefined); // Refreshed!
  assert.equal(res.updatedAttacker.socketCooldowns[2], 2); // Storm Surge itself goes on CD
});

test('Graveyard Echo scales with fallen/waiting roster allies and Executioner Rend 2x crits afflicted foes', () => {
  const hero = createCombatant(DUEL_HERO_FIXTURE); // sockets[3] = drain, sockets[4] = crit
  const enemy = createCombatant(DUEL_ENEMY_FIXTURE);

  const echo = resolveSocketAbility(hero, enemy, 3, { allyEchoCount: 2 });
  assert.equal(echo.abilityName, 'GRAVEYARD ECHO!');
  assert.equal(echo.finalDamage, 180); // 90 * 2
  assert.equal(echo.healAmount, 50);

  // Apply Burn so Executioner's Rend triggers 2x Critical Execution
  const burned = resolveSocketAbility(hero, enemy, 0);
  const exec = resolveSocketAbility(burned.updatedAttacker, burned.updatedDefender, 4);
  assert.equal(exec.isCrit, true);
  assert.equal(exec.abilityName, "EXECUTIONER'S REND!");
  assert.ok(exec.finalDamage >= 400);
});

test('tickSocketCooldowns decrements cooldowns and chooseEnemyAction respects ready sockets', () => {
  const enemy = createCombatant(SEED_CARDS[1]);
  const hero = createCombatant(SEED_CARDS[0]);

  enemy.socketCooldowns = { 0: 2, 1: 1, 2: 2, 3: 2, 4: 2 };
  const fallback = chooseEnemyAction(enemy, hero);
  assert.equal(fallback.type, 'strike');

  const ticked = tickSocketCooldowns(enemy);
  assert.equal(ticked.socketCooldowns[1], undefined);
  assert.equal(ticked.socketCooldowns[0], 1);

  const readyAction = chooseEnemyAction(ticked, hero);
  assert.deepEqual(readyAction, { type: 'socket', socketIndex: 1 });
});

test('toggleHeroInDeck enforces up to 3 chosen heroes', () => {
  let deck = ['card-1', 'card-2'];
  deck = toggleHeroInDeck(deck, 'card-3');
  assert.deepEqual(deck, ['card-1', 'card-2', 'card-3']);

  deck = toggleHeroInDeck(deck, 'card-4');
  assert.deepEqual(deck, ['card-1', 'card-2', 'card-4']);

  deck = toggleHeroInDeck(deck, 'card-2');
  assert.deepEqual(deck, ['card-1', 'card-4']);
});

test('scrollWheelDurationMs and explain text settings default and sanitize cleanly', () => {
  assert.equal(DEFAULT_SETTINGS.scrollWheelDurationMs, 2000);
  assert.equal(DEFAULT_SETTINGS.explainTextStyle, 'hover-nameplate');
  assert.equal(DEFAULT_SETTINGS.explainTextFont, 'display');
  assert.equal(DEFAULT_SETTINGS.explainTextHoverEnabled, true);
  assert.equal(DEFAULT_SETTINGS.allCardsCostOnePower, false);

  const sanitized = sanitizeSettings({});
  assert.equal(sanitized.scrollWheelDurationMs, 2000);
  assert.equal(sanitized.explainTextStyle, 'hover-nameplate');
  assert.equal(sanitized.explainTextFont, 'display');
  assert.equal(sanitized.explainTextHoverEnabled, true);
  assert.equal(sanitized.showCardHoverNameplates, false);
  assert.equal(sanitized.allCardsCostOnePower, false);

  const clamped = sanitizeSettings({
    scrollWheelDurationMs: 40,
    explainTextStyle: 'invalid-style',
    explainTextFont: 'unknown-font',
    explainTextHoverEnabled: false,
    showCardHoverNameplates: true,
    allCardsCostOnePower: true,
  });
  assert.equal(clamped.scrollWheelDurationMs, 500);
  assert.equal(clamped.explainTextStyle, 'hover-nameplate');
  assert.equal(clamped.explainTextFont, 'display');
  assert.equal(clamped.explainTextHoverEnabled, false);
  assert.equal(clamped.showCardHoverNameplates, true);
  assert.equal(clamped.allCardsCostOnePower, true);

  const custom = sanitizeSettings({
    scrollWheelDurationMs: 3500,
    explainTextStyle: 'classic-bronze',
    explainTextFont: 'serif',
    showCardHoverNameplates: false,
  });
  assert.equal(custom.scrollWheelDurationMs, 3500);
  assert.equal(custom.explainTextStyle, 'classic-bronze');
  assert.equal(custom.explainTextFont, 'serif');
  assert.equal(custom.showCardHoverNameplates, false);
});

test('stepScrollWheelIndex cycles forward and backward with wrap-around', () => {
  assert.equal(stepScrollWheelIndex(0, 1, 5), 1);
  assert.equal(stepScrollWheelIndex(4, 1, 5), 0);
  assert.equal(stepScrollWheelIndex(0, -1, 5), 4);
  assert.equal(stepScrollWheelIndex(3, -1, 5), 2);
});

test('getExplainBannerText prioritizes wheel mode, then card hover, then turn number', () => {
  // 1. Wheel active mode takes top priority
  assert.equal(
    getExplainBannerText({
      turnNumber: 1,
      activeModeTitle: 'CURSE MODE',
      hoverCardText: 'SHADOW FIEND',
      hoverEnabled: true,
    }),
    'CURSE MODE'
  );

  // 2. Card hover takes second priority (showing clean card name without tutorial)
  assert.equal(
    getExplainBannerText({
      turnNumber: 1,
      activeModeTitle: null,
      hoverCardText: 'SHADOW FIEND',
      hoverEnabled: true,
    }),
    'SHADOW FIEND'
  );

  // 3. Card hover ignored if hoverEnabled is false
  assert.equal(
    getExplainBannerText({
      turnNumber: 2,
      activeModeTitle: null,
      hoverCardText: 'SHADOW FIEND',
      hoverEnabled: false,
    }),
    'TURN 2 - BATTLE MODE'
  );

  // 4. Default turn text
  assert.equal(
    getExplainBannerText({
      turnNumber: 3,
      activeModeTitle: null,
      hoverCardText: null,
      hoverEnabled: true,
    }),
    'TURN 3 - BATTLE MODE'
  );

  // 5. Triggered ability/damage text sits between active wheel mode and card hover
  assert.equal(
    getExplainBannerText({
      turnNumber: 2,
      activeModeTitle: null,
      triggeredActionText: 'DRAW: 3 CARDS',
      hoverCardText: 'SHADOW FIEND',
      hoverEnabled: true,
    }),
    'DRAW: 3 CARDS'
  );

  assert.equal(
    getExplainBannerText({
      turnNumber: 2,
      activeModeTitle: 'BURN TARGET MODE',
      triggeredActionText: 'DRAW: 3 CARDS',
      hoverCardText: 'SHADOW FIEND',
      hoverEnabled: true,
    }),
    'BURN TARGET MODE'
  );
});

test('formatWheelAbilityBanner and formatCombatAttackBanner produce concise top-banner copy', () => {
  assert.deepEqual(
    formatWheelAbilityBanner({ effectId: 'draw', amount: 3, intendedDraw: 3 }),
    { text: 'DRAW: 3 CARDS', tone: 'draw' }
  );
  assert.deepEqual(
    formatWheelAbilityBanner({ effectId: 'draw', amount: 3, intendedDraw: 0 }),
    { text: 'DRAW: HAND FULL', tone: 'draw' }
  );
  assert.deepEqual(
    formatWheelAbilityBanner({ effectId: 'burn', amount: 45, damage: 185, ko: true }),
    { text: 'BURN · DAMAGE: 185 (KO!)', tone: 'damage' }
  );
  assert.deepEqual(
    formatWheelAbilityBanner({ effectId: 'heal', amount: 200, heal: 200 }),
    { text: 'HEAL: +200 HP', tone: 'heal' }
  );
  assert.deepEqual(
    formatCombatAttackBanner({ damage: 309, mode: 'strike', ko: false }),
    { text: 'DAMAGE: 309', tone: 'damage' }
  );
  assert.deepEqual(
    formatCombatAttackBanner({ damage: 210, mode: 'heal', selfHeal: 95, ko: true }),
    { text: 'LIFE DRAIN · DAMAGE: 210 (+95 HP) (KO!)', tone: 'damage' }
  );
});

test('legacy field effect aura is disabled and returns null', () => {
  const aura = effectAuraForMode(
    {
      effectArtByMode: { heal: 'none' },
      effectTrigger: { mode: 'heal', visualArt: 'life-fountain', durationMs: null },
    },
    'heal'
  );

  assert.equal(aura, null);
});

test('field effect duration honors per-mode infinity and explicit durations', () => {
  assert.equal(
    effectDurationForMode(
      {
        effectDurationByMode: { heal: null },
      },
      'heal'
    ),
    null
  );
  assert.equal(
    effectDurationForMode(
      { effectDurationByMode: { heal: 3000 } },
      'heal'
    ),
    3000
  );
});

test('battle summon art uses the Summoning Arts selection and collects all game summon arts', () => {
  const colors = summonArtColors('crimson-forge', 'FROST');
  assert.equal(colors.color, '#f97316');
  assert.equal(colors.secondary, '#fde047');

  const ids = new Set(SUMMON_ART_OPTIONS.map((o) => o.id));
  assert.equal(SUMMON_ART_OPTIONS.length, 11);
  assert.ok(ids.has('soul-rift'));
  assert.ok(ids.has('earth-monolith'));
  assert.ok(ids.has('hero-smoke'));
  assert.ok(ids.has('blood-ritual'));

  for (const option of SUMMON_ART_OPTIONS) {
    const resolved = summonArtColors(option.id, 'DARK');
    assert.ok(resolved.color.startsWith('#'));
    assert.ok(resolved.secondary.startsWith('#'));
  }
});

test('getCardWheelSlots creates 5 slots and stepNonEmptyWheelSlot skips empty/disabled slots', () => {
  const defaultSlots = getCardWheelSlots({});
  assert.equal(defaultSlots.length, 5);
  assert.equal(defaultSlots[0].effectId, 'strike');
  assert.equal(defaultSlots[0].enabled, true);
  assert.equal(defaultSlots[1].effectId, null);

  // Configure Slot 1 enabled (strike), Slot 2 empty, Slot 3 draw, Slot 4 empty, Slot 5 curse
  const customSlots = getCardWheelSlots({
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 3, effectId: 'draw', enabled: true, durationMs: 1800 },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: 'curse', enabled: true, durationMs: 2200 },
    ],
  });

  // Forward skips empty slot 2 (idx 1) and slot 4 (idx 3)
  assert.equal(stepNonEmptyWheelSlot(customSlots, 0, 1), 2);
  assert.equal(stepNonEmptyWheelSlot(customSlots, 2, 1), 4);
  assert.equal(stepNonEmptyWheelSlot(customSlots, 4, 1), 0);

  // Backward skips empty slots as well
  assert.equal(stepNonEmptyWheelSlot(customSlots, 0, -1), 4);
  assert.equal(stepNonEmptyWheelSlot(customSlots, 4, -1), 2);
  assert.equal(stepNonEmptyWheelSlot(customSlots, 2, -1), 0);

  // Pacifist card (Slot 1 disabled) skips Slot 1 too
  const pacifistSlots = customSlots.map((slot, idx) =>
    idx === 0 ? { ...slot, enabled: false } : slot
  );
  assert.equal(stepNonEmptyWheelSlot(pacifistSlots, 2, 1), 4);
  assert.equal(stepNonEmptyWheelSlot(pacifistSlots, 4, 1), 2);
});

test('cardWheelAura returns null after legacy CSS gradient effect removal and cardWheelDurationMs preserves infinity', () => {
  const bareCard = {
    ...SEED_CARDS[0],
    effectSlots: [
      { slotNumber: 1 as const, effectId: 'strike' as const, enabled: true, durationMs: 1500 },
      { slotNumber: 2 as const, effectId: 'draw' as const, enabled: true, durationMs: 1500 },
      { slotNumber: 3 as const, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 4 as const, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5 as const, effectId: null, enabled: false, durationMs: 1500 },
    ],
  };

  assert.equal(cardWheelAura(bareCard, 'draw'), null);
  assert.equal(cardWheelAura(bareCard, 'strike'), null);
  assert.equal(cardWheelDurationMs(bareCard, 'draw', 1500), 1500);

  const customizedCard = {
    ...bareCard,
    effectArtByWheel: { draw: 'life-fountain' as const },
    effectDurationByWheel: { draw: null },
  };
  assert.equal(cardWheelAura(customizedCard, 'draw'), null);
  assert.equal(cardWheelDurationMs(customizedCard, 'draw', 1500), null);
});

test('all default SEED_CARDS start with zero effects (except Terrabane & Malakor LVL 1-3) and buildEffectTextFromSlots formats tweaked library assignments', () => {
  for (const card of SEED_CARDS) {
    if (card.id === 'card-terrabane-lvl1') {
      assert.equal(card.effectText, 'Draw : 1 Card\nTransform : LVL 2 (Survive 2 Turns)');
    } else if (card.id === 'card-terrabane-lvl2') {
      assert.equal(card.effectText, 'Draw : 1 Card\nFury : +20% Attack Surge');
    } else if (card.id === 'card-terrabane-lvl6') {
      assert.equal(
        card.effectText,
        'Draw : 1 Card\nSuper Power : 85 Base DMG (Hold up to 6s)\nUpgrade Super Power : +2s Hold Cap (Max 6s)'
      );
    } else if (card.id.startsWith('card-terrabane-lvl')) {
      assert.equal(card.effectText, 'Draw : 1 Card');
    } else if (card.id === 'card-malakor-lvl1') {
      assert.equal(card.effectText, 'Field Drag : 1 Drag / Turn');
    } else if (card.id === 'card-malakor-lvl2') {
      assert.equal(card.effectText, 'Field Drag : 2 Drags / Turn');
    } else if (card.id === 'card-malakor-lvl3') {
      assert.equal(card.effectText, 'Field Drag : 3 Drags / Turn');
    } else if (card.cardType === 'spell') {
      assert.ok(card.effectText.trim().length > 0);
      assert.equal(card.attack, 0);
      assert.equal(card.health, 0);
    } else {
      assert.equal(card.effectText, '');
    }
    assert.equal(card.drawOnSummon, undefined);
  }
  assert.equal(EFFECT_GALLERY_ITEMS.length, 19);
  assert.equal(EFFECT_GALLERY_ITEMS[0]?.id, 'acidic-corrosion');
  const acidItem = EFFECT_GALLERY_ITEMS.find((i) => i.id === 'acidic-corrosion');
  assert.ok(acidItem);
  assert.equal(acidItem?.artScope, 'general');
  assert.equal(acidItem?.tweak?.min, 1);
  assert.equal(acidItem?.tweak?.step, 1);
  const superItem = EFFECT_GALLERY_ITEMS.find((i) => i.id === 'super-power');
  assert.equal(superItem?.artScope, 'creature');
  const medusaraLv1 = SEED_CARDS.find((c) => c.id === 'card-medusara-lvl1');
  assert.equal(medusaraLv1?.effectSlots?.[1]?.effectId, 'acidic-corrosion');

  const bareSlots = getCardWheelSlots({});
  assert.equal(buildEffectTextFromSlots(bareSlots), '');

  const oracleDrawFive = getCardWheelSlots({
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: 'draw', enabled: true, durationMs: 1500, value: 5 },
      { slotNumber: 3, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
  });
  assert.equal(buildEffectTextFromSlots(oracleDrawFive), 'Draw : 5 Cards');
});

test('small hover preview settings and 6-second longer hover preview bounds sanitize cleanly', () => {
  assert.equal(DEFAULT_SETTINGS.smallHoverScale, 1.15);
  assert.equal(DEFAULT_SETTINGS.smallHoverDelayMs, 0);
  assert.equal(DEFAULT_SETTINGS.smallHoverDurationMs, 150);

  const custom = sanitizeSettings({
    smallHoverScale: 1.35,
    smallHoverDelayMs: 450,
    smallHoverDurationMs: 300,
    handPreviewAppearMs: 5500,
    fieldPreviewAppearMs: 6000,
  });
  assert.equal(custom.smallHoverScale, 1.35);
  assert.equal(custom.smallHoverDelayMs, 450);
  assert.equal(custom.smallHoverDurationMs, 300);
  assert.equal(custom.handPreviewAppearMs, 5500);
  assert.equal(custom.fieldPreviewAppearMs, 6000);

  const clamped = sanitizeSettings({
    smallHoverScale: 2.5,
    smallHoverDelayMs: 5000,
    smallHoverDurationMs: 10,
    handPreviewAppearMs: 9000,
    fieldPreviewAppearMs: 8500,
  });
  assert.equal(clamped.smallHoverScale, 1.5);
  assert.equal(clamped.smallHoverDelayMs, 2000);
  assert.equal(clamped.smallHoverDurationMs, 50);
  assert.equal(clamped.handPreviewAppearMs, 6000);
  assert.equal(clamped.fieldPreviewAppearMs, 6000);
});

test('all CARD_FRAME_OPTIONS use neutral metallic gunmetal grey finishes and distinct shapes', () => {
  const shapes = new Set(CARD_FRAME_OPTIONS.map((f) => f.shapeVariant));
  assert.equal(shapes.size, CARD_FRAME_OPTIONS.length);
  for (const frame of CARD_FRAME_OPTIONS) {
    assert.match(frame.outerBg, /#52565e/);
    assert.match(frame.outerBg, /#23252a/);
  }
});

test('validateAndBuildCustomCard persists powerStyle, typeShape, and optional empty effectText', () => {
  const res = validateAndBuildCustomCard({
    name: 'Shadow Sentinel',
    element: 'DARK',
    power: 60,
    attack: 500,
    health: 650,
    rarity: 'RARE',
    effectText: '',
    allowEmptyEffect: true,
    powerStyle: 'crimson-core',
    typeShape: 'hexagon',
    artKey: 'ironclad-warrior',
    sockets: ['burn'],
  });
  assert.equal(res.valid, true);
  assert.equal(res.sanitized?.effectText, '');
  assert.equal(res.sanitized?.powerStyle, 'crimson-core');
  assert.equal(res.sanitized?.typeShape, 'hexagon');

  const defaultRes = validateAndBuildCustomCard({
    name: 'Default Sentinel',
    element: 'FIRE',
    power: 45,
    attack: 420,
    health: 480,
    rarity: 'COMMON',
    effectText: '',
    allowEmptyEffect: true,
    powerStyle: 'default',
    typeShape: 'default',
    artKey: 'emberfang-warrior',
    sockets: ['burn'],
  });
  assert.equal(defaultRes.valid, true);
  assert.equal(defaultRes.sanitized?.powerStyle, undefined);
  assert.equal(defaultRes.sanitized?.typeShape, undefined);

  assert.ok(POWER_STYLE_OPTIONS.some((o) => o.id === 'default'));
  assert.ok(TYPE_SHAPE_OPTIONS.some((o) => o.id === 'default'));
  assert.ok(TYPE_SHAPE_OPTIONS.length >= 2);
});

test('validateAndBuildCustomCard clamps and persists independent width/height and legacy scales', () => {
  const freeDimensions = validateAndBuildCustomCard({
    name: 'Titanic Colossus',
    element: 'EARTH',
    power: 75,
    attack: 820,
    health: 940,
    rarity: 'EPIC',
    effectText: '',
    allowEmptyEffect: true,
    typeShape: 'hexagon',
    typeWidth: 185,
    typeHeight: 75,
    cardWidth: 145,
    cardHeight: 85,
    artKey: 'emberfang-blade',
    sockets: ['armor'],
  });
  assert.equal(freeDimensions.valid, true);
  assert.equal(freeDimensions.sanitized?.typeWidth, 185);
  assert.equal(freeDimensions.sanitized?.typeHeight, 75);
  assert.equal(freeDimensions.sanitized?.typeScale, undefined);
  assert.equal(freeDimensions.sanitized?.cardWidth, 145);
  assert.equal(freeDimensions.sanitized?.cardHeight, 85);
  assert.equal(freeDimensions.sanitized?.cardScale, undefined);

  const clamped = validateAndBuildCustomCard({
    name: 'Tiny Spark',
    element: 'LIGHTNING',
    power: 20,
    attack: 180,
    health: 220,
    rarity: 'COMMON',
    effectText: '',
    allowEmptyEffect: true,
    typeScale: 10,
    cardScale: 300,
    artKey: 'frostveil-initiate',
    sockets: ['haste'],
  });
  assert.equal(clamped.valid, true);
  assert.equal(clamped.sanitized?.typeWidth, 25);
  assert.equal(clamped.sanitized?.typeHeight, 25);
  assert.equal(clamped.sanitized?.typeScale, 25);
  assert.equal(clamped.sanitized?.cardWidth, 200);
  assert.equal(clamped.sanitized?.cardHeight, 200);
  assert.equal(clamped.sanitized?.cardScale, 200);

  const defaulted = validateAndBuildCustomCard({
    name: 'Standard Knight',
    element: 'LIGHT',
    power: 50,
    attack: 500,
    health: 500,
    rarity: 'RARE',
    effectText: '',
    allowEmptyEffect: true,
    typeWidth: 100,
    typeHeight: 100,
    cardWidth: 100,
    cardHeight: 100,
    artKey: 'frostveil-initiate',
    sockets: ['armor'],
  });
  assert.equal(defaulted.valid, true);
  assert.equal(defaulted.sanitized?.typeWidth, undefined);
  assert.equal(defaulted.sanitized?.typeHeight, undefined);
  assert.equal(defaulted.sanitized?.typeScale, undefined);
  assert.equal(defaulted.sanitized?.cardWidth, undefined);
  assert.equal(defaulted.sanitized?.cardHeight, undefined);
  assert.equal(defaulted.sanitized?.cardScale, undefined);
});

test('validateAndBuildCustomCard persists element position offsets and expanded card styles', () => {
  assert.equal(CARD_STYLE_OPTIONS.length, 82);
  for (const styleId of [
    'unclassic-basic',
    'classic',
    'obsidian-royal',
    'crimson-gothic',
    'arcane-runic',
    'emerald-sylvan',
    'ironclad-steel',
    'emberfang-charcoal',
    'frostveil-glacial',
    'voltreaver-storm',
    'terrabane-monolith',
    'blightfang-venom',
    'dawnblade-radiant',
    'duskweaver-astral',
    'crimsonhorn-bloodiron',
    'tidemir-depths',
    'zephyra-tempest',
    'gravehowl-nether',
    'ironvow-steelforge',
    'pyresoul-solstice',
    'drakos-inferno',
    'valoris-solstice',
    'umbris-void',
    'sylphora-glade',
    'vorgrim-necropolis',
    'astralon-starforge',
    'malakor-caldera',
    'nyxaris-umbra',
    'thornguard-grove',
    'kryovex-citadel',
    'aurelius-sanctum',
    'voltcaliber-foundry',
    'veilwing-shroud',
    'cindermaw-furnace',
    'basaltion-monolith',
    'solarion-aegis',
    'plagueborn-vial',
    'riftwarden-chronos',
    'glaciermaw-permafrost',
    'morgatha-gravebinder',
    'kenjira-thunderblade',
    'thalassor-abyss',
    'vesperion-crimson',
    'kairozen-sunfist',
    'ursarion-wildwood',
    'ravenna-gale',
    'luminara-lantern',
    'vanta-emberhunt',
    'chelonar-tideback',
    'kitsara-stormtails',
    'arachnea-voidwidow',
    'celestara-dawnstar',
    'halvor-emberfrost',
    'sekhara-sunstone',
    'mycelia-sporelight',
    'nephara-cloudback',
    'gorokan-irononi',
    'nerion-trenchborn',
    'valseira-clockwork',
    'uros-ouroboros',
    'somnia-dreamwarden',
    'antlerjack-dustbowl',
    'karkinos-bastion',
    'lilithra-hexheart',
    'vexhold-hollowplate',
    'zafira-sirocco',
    'elkarion-heartwood',
    'bristleback-ironhide',
    'noctua-moonmoth',
    'lokomar-steamforge',
    'aerissa-tempestalon',
    'petriss-stonegaze',
    'medusara-gorgon',
    'khimara-triad',
    'alarion-stormmane',
    'vektis-voidscythe',
    'prismal-prism',
    'nix-voidpanther',
    'borin-emberforge',
    'aeliana-thornwood',
    'malachar-hexblood',
    'ignissa-magmaheart',
  ] as const) {
    const spec = getCardStyleSpec(styleId);
    assert.equal(spec.id, styleId);
    assert.ok(spec.crestOuterHoverBg.length > 0);
    assert.ok(spec.tileButtonHoverBg.length > 0);
  }

  const moved = validateAndBuildCustomCard({
    name: 'Astral Sovereign',
    element: 'LIGHTNING',
    power: 88,
    attack: 760,
    health: 820,
    rarity: 'LEGENDARY',
    effectText: '',
    allowEmptyEffect: true,
    cardStyle: 'arcane-runic',
    typeShape: 'default',
    typeOffsetX: 65,
    typeOffsetY: -65,
    artKey: 'voltreaver-squire',
    sockets: ['haste'],
  });
  assert.equal(moved.valid, true);
  assert.equal(moved.sanitized?.cardStyle, 'arcane-runic');
  assert.equal(moved.sanitized?.typeOffsetX, 40);
  assert.equal(moved.sanitized?.typeOffsetY, -40);

  const centered = validateAndBuildCustomCard({
    name: 'Centered Paladin',
    element: 'LIGHT',
    power: 60,
    attack: 540,
    health: 600,
    rarity: 'RARE',
    effectText: '',
    allowEmptyEffect: true,
    cardStyle: 'obsidian-royal',
    typeOffsetX: 0,
    typeOffsetY: 0,
    artKey: 'frostveil-initiate',
    sockets: ['armor'],
  });
  assert.equal(centered.valid, true);
  assert.equal(centered.sanitized?.cardStyle, 'obsidian-royal');
  assert.equal(centered.sanitized?.typeOffsetX, undefined);
  assert.equal(centered.sanitized?.typeOffsetY, undefined);
});

test('card styles use distinct shapes, rarity buttons depend solely on rarity, and custom text colors sanitize cleanly', () => {
  // All 82 card styles represent distinct structural shapes rather than frame colors
  const shapeVariants = new Set(CARD_STYLE_OPTIONS.map((s) => s.shapeVariant));
  assert.equal(shapeVariants.size, 82);

  // Non-classic crest styles share neutral metallic header/footer tones
  const crestStyles = CARD_STYLE_OPTIONS.filter((s) => s.layout === 'crest-bar');
  const uniqueHeaderBgs = new Set(crestStyles.map((s) => s.headerBg));
  assert.equal(uniqueHeaderBgs.size, 1);

  // Rarity button colors depend strictly on selected rarity tier
  const borderColors = new Set(
    (['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'] as const).map(
      (tier) => getRarityButtonColors(tier).border
    )
  );
  assert.equal(borderColors.size, 5);
  assert.equal(getRarityButtonColors('LEGENDARY').border, RARITY_BUTTON_COLORS.LEGENDARY.border);

  // Valid hex colors persist; invalid values are ignored
  const colored = validateAndBuildCustomCard({
    name: 'Gilded Warlord',
    classification: 'Construct',
    nameColor: '#fde68a',
    classificationColor: '#7dd3fc',
    element: 'LIGHTNING',
    power: 70,
    attack: 620,
    health: 700,
    rarity: 'EPIC',
    effectText: '',
    allowEmptyEffect: true,
    artKey: 'voltreaver-squire',
    sockets: ['haste'],
  });
  assert.equal(colored.valid, true);
  assert.equal(colored.sanitized?.nameColor, '#fde68a');
  assert.equal(colored.sanitized?.classificationColor, '#7dd3fc');

  const invalidColor = validateAndBuildCustomCard({
    name: 'Plain Warrior',
    nameColor: 'not-a-hex',
    classificationColor: 'red',
    element: 'FIRE',
    power: 40,
    attack: 380,
    health: 420,
    rarity: 'COMMON',
    effectText: '',
    allowEmptyEffect: true,
    artKey: 'emberfang-warrior',
    sockets: ['burn'],
  });
  assert.equal(invalidColor.valid, true);
  assert.equal(invalidColor.sanitized?.nameColor, undefined);
  assert.equal(invalidColor.sanitized?.classificationColor, undefined);

  const presetSample: ForgePreset = {
    id: 'preset-test',
    name: 'Titan Setup',
    power: 90,
    attack: 820,
    health: 950,
    cardFrame: 'flame-x',
    cardStyle: 'crimson-gothic',
    powerStyle: 'solar-gold',
    typeShape: 'hexagon',
    typeWidth: 110,
    typeHeight: 110,
    typeOffsetX: 4,
    typeOffsetY: -2,
    cardWidth: 112,
    cardHeight: 108,
    nameColor: '#fde68a',
    classificationColor: '#bae6fd',
    attackIcon: 'axe',
    attackColor: '#fbbf24',
    attackIconColor: '#f97316',
    attackSize: 120,
    attackOffsetX: 6,
    attackOffsetY: -4,
    healthIcon: 'shield',
    healthColor: '#86efac',
    healthIconColor: '#22c55e',
    healthSize: 115,
    healthOffsetX: -6,
    healthOffsetY: 3,
    createdAt: 1700000000000,
  };
  assert.equal(presetSample.cardStyle, 'crimson-gothic');
  assert.equal(presetSample.attackIcon, 'axe');
  assert.equal(presetSample.healthIcon, 'shield');
});

test('validateAndBuildCustomCard sanitizes, clamps, and defaults ATK & HEALTH style properties', () => {
  assert.equal(ATTACK_ICON_OPTIONS.length, 9);
  assert.equal(HEALTH_ICON_OPTIONS.length, 8);
  assert.ok(ATTACK_ICON_OPTIONS.some((o) => o.id === 'sword'));
  assert.ok(ATTACK_ICON_OPTIONS.some((o) => o.id === 'bolt'));
  assert.ok(ATTACK_ICON_OPTIONS.some((o) => o.id === 'none'));
  assert.ok(HEALTH_ICON_OPTIONS.some((o) => o.id === 'heart'));
  assert.ok(HEALTH_ICON_OPTIONS.some((o) => o.id === 'none'));

  const styled = validateAndBuildCustomCard({
    name: 'Crimson Executioner',
    element: 'FIRE',
    power: 75,
    attack: 800,
    health: 750,
    rarity: 'EPIC',
    effectText: '',
    allowEmptyEffect: true,
    attackIcon: 'axe',
    attackColor: '#FBBF24',
    attackIconColor: '#EF4444',
    attackSize: 220, // clamped to 160
    attackOffsetX: -50, // clamped to -24
    attackOffsetY: 50, // clamped to 24
    healthIcon: 'shield',
    healthColor: '#86EFAC',
    healthIconColor: '#38BDF8',
    healthSize: 30, // clamped to 60
    healthOffsetX: 35, // clamped to 24
    healthOffsetY: -35, // clamped to -24
    artKey: 'terrabane-lvl1',
    sockets: ['burn'],
  });
  assert.equal(styled.valid, true);
  assert.equal(styled.sanitized?.attackIcon, 'axe');
  assert.equal(styled.sanitized?.attackColor, '#fbbf24');
  assert.equal(styled.sanitized?.attackIconColor, '#ef4444');
  assert.equal(styled.sanitized?.attackSize, 160);
  assert.equal(styled.sanitized?.attackOffsetX, -24);
  assert.equal(styled.sanitized?.attackOffsetY, 24);
  assert.equal(styled.sanitized?.healthIcon, 'shield');
  assert.equal(styled.sanitized?.healthColor, '#86efac');
  assert.equal(styled.sanitized?.healthIconColor, '#38bdf8');
  assert.equal(styled.sanitized?.healthSize, 60);
  assert.equal(styled.sanitized?.healthOffsetX, 24);
  assert.equal(styled.sanitized?.healthOffsetY, -24);

  const defaults = validateAndBuildCustomCard({
    name: 'Baseline Knight',
    element: 'LIGHT',
    power: 50,
    attack: 500,
    health: 500,
    rarity: 'COMMON',
    effectText: '',
    allowEmptyEffect: true,
    attackIcon: 'sword',
    attackColor: 'bad-color',
    attackIconColor: '#12',
    attackSize: 100,
    attackOffsetX: 0,
    attackOffsetY: 0,
    healthIcon: 'heart',
    healthColor: 'rgb(0,0,0)',
    healthIconColor: '#zzzzzz',
    healthSize: 100,
    healthOffsetX: 0,
    healthOffsetY: 0,
    artKey: 'frostveil-initiate',
    sockets: ['armor'],
  });
  assert.equal(defaults.valid, true);
  assert.equal(defaults.sanitized?.attackIcon, undefined);
  assert.equal(defaults.sanitized?.attackColor, undefined);
  assert.equal(defaults.sanitized?.attackIconColor, undefined);
  assert.equal(defaults.sanitized?.attackSize, undefined);
  assert.equal(defaults.sanitized?.attackOffsetX, undefined);
  assert.equal(defaults.sanitized?.attackOffsetY, undefined);
  assert.equal(defaults.sanitized?.healthIcon, undefined);
  assert.equal(defaults.sanitized?.healthColor, undefined);
  assert.equal(defaults.sanitized?.healthIconColor, undefined);
  assert.equal(defaults.sanitized?.healthSize, undefined);
  assert.equal(defaults.sanitized?.healthOffsetX, undefined);
  assert.equal(defaults.sanitized?.healthOffsetY, undefined);
});

test('loadPersistedDeletedItems & savePersistedDeletedItems round-trip deleted cards and presets, and validateAndBuildCustomCard keeps explicit id', () => {
  const edited = validateAndBuildCustomCard({
    id: 'custom-edit-123',
    name: 'Reforged Titan',
    element: 'DARK',
    power: 90,
    attack: 820,
    health: 950,
    rarity: 'LEGENDARY',
    effectText: 'Strikes with void fire.',
    artKey: 'emberfang-blade',
    sockets: ['burn'],
  });
  assert.equal(edited.valid, true);
  assert.equal(edited.sanitized?.id, 'custom-edit-123');

  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  };
  try {
    savePersistedDeletedItems([
      {
        id: 'del-card-1',
        deletedAt: 1700000000000,
        kind: 'card',
        card: edited.sanitized!,
      },
      {
        id: 'del-preset-1',
        deletedAt: 1700000001000,
        kind: 'forge-preset',
        preset: {
          id: 'preset-1',
          name: 'Tank Preset',
          power: 80,
          attack: 600,
          health: 950,
          cardFrame: 'flame-x',
          cardStyle: 'unclassic-basic',
          powerStyle: 'default',
          typeShape: 'default',
          typeWidth: 100,
          typeHeight: 100,
          typeOffsetX: 0,
          typeOffsetY: 0,
          cardWidth: 100,
          cardHeight: 100,
          createdAt: 1700000000000,
        },
      },
    ]);
    const loaded = loadPersistedDeletedItems();
    assert.equal(loaded.length, 2);
    assert.equal(loaded[0].kind, 'card');
    assert.equal(loaded[1].kind, 'forge-preset');
  } finally {
    (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
  }
});

test('loadPersistedCards respects DELETED_SEED_IDS and sanitize helpers validate backup payloads', () => {
  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  };

  try {
    const deletedSeed = SEED_CARDS[0];
    const remainingSeeds = SEED_CARDS.slice(1);
    savePersistedCards(remainingSeeds);
    savePersistedDeletedSeedIds([deletedSeed.id]);

    const afterDelete = loadPersistedCards();
    assert.equal(
      afterDelete.some((c) => c.id === deletedSeed.id),
      false
    );
    assert.equal(afterDelete.length, remainingSeeds.length);

    savePersistedDeletedSeedIds([]);
    const afterRestoreClear = loadPersistedCards();
    assert.equal(
      afterRestoreClear.some((c) => c.id === deletedSeed.id),
      true
    );
  } finally {
    (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
  }

  const sanitizedDecks = sanitizeBattleDecksState(
    {
      equippedIndex: 9,
      decks: [
        {
          name: 'void army',
          leadHeroId: SEED_CARDS[1].id,
          cardIds: [SEED_CARDS[0].id, 'missing-card-id'],
        },
      ],
    },
    SEED_CARDS
  );
  assert.ok(sanitizedDecks);
  assert.equal(sanitizedDecks.equippedIndex, 0);
  assert.equal(sanitizedDecks.decks[0].name, 'VOID ARMY');
  assert.deepEqual(sanitizedDecks.decks[0].cardIds, [SEED_CARDS[0].id]);

  const sanitizedImpacts = sanitizeTargetImpacts({
    burn: {
      effectId: 'burn',
      artworkId: 'hellfire-conflagration',
      timing: 'end-of-turn',
      speed: 5,
      transparency: 10,
    },
  });
  assert.equal(sanitizedImpacts.burn.artworkId, 'hellfire-conflagration');
  assert.equal(sanitizedImpacts.burn.timing, 'end-of-turn');
  assert.equal(sanitizedImpacts.burn.speed, 2);
  assert.equal(sanitizedImpacts.burn.transparency, 20);
});

test('legacy standalone core cards are permanently stripped from saved cards even after the cleanup flag is set', () => {
  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
    removeItem: (k: string) => store.delete(k),
  };

  try {
    localStorage.setItem(STORAGE_KEYS.CORE_CARDS_AND_XXV_CLEANUP_V1, '1');
    const legacyCard = {
      ...SEED_CARDS[0],
      id: 'card-shadow-fiend',
      name: 'SHADOW FIEND',
    };
    savePersistedCards([...SEED_CARDS, legacyCard]);

    const loaded = loadPersistedCards();
    assert.equal(
      loaded.some((c) => c.id === 'card-shadow-fiend'),
      false
    );
    assert.equal(loaded.length, SEED_CARDS.length);
    assert.deepEqual(
      stripLegacyCoreCards([legacyCard, SEED_CARDS[0]]).map((c) => c.id),
      [SEED_CARDS[0].id]
    );
  } finally {
    (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
  }
});

test('Evolution Kit parts (6 frames, 6 crest buttons, ironclad-sapphire orb, warrior-helm emblem) and 6 Ironclad seed cards are valid', () => {
  const evoFrameIds = CARD_FRAME_OPTIONS.filter((f) => f.id.startsWith('evo-l'));
  assert.equal(evoFrameIds.length, 6);
  const evoCrestButtons = CREST_BUTTON_OPTIONS.filter(
    (b) => b.id === 'default' || /^l[1-6]-/.test(b.id)
  );
  assert.equal(evoCrestButtons.length, 7);
  assert.ok(POWER_STYLE_OPTIONS.some((o) => o.id === 'ironclad-sapphire'));
  assert.ok(TYPE_SHAPE_OPTIONS.some((o) => o.id === 'warrior-helm'));

  const customKitCard = validateAndBuildCustomCard({
    name: 'IRONCLAD CUSTOM',
    classification: 'WARRIOR',
    element: 'DARK',
    power: 9,
    attack: 14,
    health: 68,
    rarity: 'LEGENDARY',
    effectText: '',
    allowEmptyEffect: true,
    cardFrame: 'evo-l6-mythic-apex',
    cardStyle: 'ironclad-steel',
    crestButton: 'l6-mythic-starburst',
    powerStyle: 'ironclad-sapphire',
    typeShape: 'warrior-helm',
    artKey: 'ironclad-warrior',
    sockets: ['armor', 'crit'],
  });
  assert.equal(customKitCard.valid, true);
  assert.equal(customKitCard.sanitized?.cardFrame, 'evo-l6-mythic-apex');
  assert.equal(customKitCard.sanitized?.cardStyle, 'ironclad-steel');
  assert.equal(customKitCard.sanitized?.crestButton, 'l6-mythic-starburst');
  assert.equal(customKitCard.sanitized?.powerStyle, 'ironclad-sapphire');
  assert.equal(customKitCard.sanitized?.typeShape, 'warrior-helm');
  assert.equal(customKitCard.sanitized?.artKey, 'ironclad-warrior');

  const defaultCrest = validateAndBuildCustomCard({
    name: 'PLAIN KNIGHT',
    element: 'FIRE',
    power: 10,
    attack: 20,
    health: 50,
    rarity: 'COMMON',
    effectText: '',
    allowEmptyEffect: true,
    crestButton: 'default',
    artKey: 'emberfang-warrior',
    sockets: ['burn'],
  });
  assert.equal(defaultCrest.valid, true);
  assert.equal(defaultCrest.sanitized?.crestButton, undefined);

  const expectedIroncladStats = [
    { id: 'card-ironclad-lvl1', power: 9, attack: 14, health: 68 },
    { id: 'card-ironclad-lvl2', power: 12, attack: 19, health: 94 },
    { id: 'card-ironclad-lvl3', power: 16, attack: 26, health: 128 },
    { id: 'card-ironclad-lvl4', power: 21, attack: 35, health: 174 },
    { id: 'card-ironclad-lvl5', power: 29, attack: 47, health: 236 },
    { id: 'card-ironclad-lvl6', power: 38, attack: 64, health: 318 },
  ];

  const ironcladSeeds = SEED_CARDS.filter((c) => c.id.startsWith('card-ironclad-lvl'));
  assert.equal(ironcladSeeds.length, 6);
  for (let i = 0; i < ironcladSeeds.length; i++) {
    const seed = ironcladSeeds[i];
    const expected = expectedIroncladStats[i];
    assert.equal(seed.id, expected.id);
    assert.equal(seed.classification, 'WARRIOR');
    assert.equal(seed.power, expected.power);
    assert.equal(seed.attack, expected.attack);
    assert.equal(seed.health, expected.health);
    assert.equal(seed.artKey, 'ironclad-warrior');
    assert.equal(seed.cardStyle, 'ironclad-steel');
    assert.equal(seed.powerStyle, 'ironclad-sapphire');
    assert.equal(seed.typeShape, 'warrior-helm');
  }
});

test('Emberfang Extract X parts (6 frames, 6 crest buttons, 6 power seals, ember-medallion, emberfang-charcoal) and 6 Emberfang seed cards are valid', () => {
  const emberFrameIds = CARD_FRAME_OPTIONS.filter((f) => f.id.startsWith('ember-l'));
  assert.equal(emberFrameIds.length, 6);

  const emberButtons = CREST_BUTTON_OPTIONS.filter((b) => b.id.startsWith('ef-l'));
  assert.equal(emberButtons.length, 6);

  const emberPowers = POWER_STYLE_OPTIONS.filter((p) => p.id.startsWith('ember-'));
  assert.equal(emberPowers.length, 6);
  assert.equal(new Set(emberPowers.map((p) => p.shapeVariant)).size, 6);

  assert.ok(TYPE_SHAPE_OPTIONS.some((o) => o.id === 'ember-medallion'));

  const customEmber = validateAndBuildCustomCard({
    name: 'EMBERFANG CUSTOM',
    classification: 'FIRE',
    element: 'FIRE',
    power: 8,
    attack: 13,
    health: 65,
    rarity: 'LEGENDARY',
    effectText: '',
    allowEmptyEffect: true,
    cardFrame: 'ember-l6-mythic-apex',
    cardStyle: 'emberfang-charcoal',
    crestButton: 'ef-l6-flame-crown',
    powerStyle: 'ember-mythic-star',
    typeShape: 'ember-medallion',
    artKey: 'emberfang-flameblade',
    sockets: ['burn', 'fury'],
  });
  assert.equal(customEmber.valid, true);
  assert.equal(customEmber.sanitized?.cardFrame, 'ember-l6-mythic-apex');
  assert.equal(customEmber.sanitized?.cardStyle, 'emberfang-charcoal');
  assert.equal(customEmber.sanitized?.crestButton, 'ef-l6-flame-crown');
  assert.equal(customEmber.sanitized?.powerStyle, 'ember-mythic-star');
  assert.equal(customEmber.sanitized?.typeShape, 'ember-medallion');
  assert.equal(customEmber.sanitized?.artKey, 'emberfang-flameblade');

  const expectedEmberStats = [
    { id: 'card-emberfang-lvl1', attack: 13, health: 65, power: 8 },
    { id: 'card-emberfang-lvl2', attack: 18, health: 90, power: 11 },
    { id: 'card-emberfang-lvl3', attack: 25, health: 124, power: 15 },
    { id: 'card-emberfang-lvl4', attack: 34, health: 169, power: 21 },
    { id: 'card-emberfang-lvl5', attack: 46, health: 231, power: 28 },
    { id: 'card-emberfang-lvl6', attack: 63, health: 314, power: 38 },
  ];

  const emberSeeds = SEED_CARDS.filter((c) => c.id.startsWith('card-emberfang-lvl'));
  assert.equal(emberSeeds.length, 6);
  for (let i = 0; i < emberSeeds.length; i++) {
    const seed = emberSeeds[i];
    const expected = expectedEmberStats[i];
    assert.equal(seed.id, expected.id);
    assert.equal(seed.classification, 'FIRE');
    assert.equal(seed.element, 'FIRE');
    assert.equal(seed.power, expected.power);
    assert.equal(seed.attack, expected.attack);
    assert.equal(seed.health, expected.health);
    assert.equal(seed.cardStyle, 'emberfang-charcoal');
    assert.equal(seed.typeShape, 'ember-medallion');
  }
});

test('Frostveil Extract X parts (6 frames, 6 crest buttons, 6 power seals, frost-crystal, frostveil-glacial) and 6 progressive Frostveil seed cards are valid', () => {
  const frostFrameIds = CARD_FRAME_OPTIONS.filter((f) => f.id.startsWith('frost-l'));
  assert.equal(frostFrameIds.length, 6);

  const frostButtons = CREST_BUTTON_OPTIONS.filter((b) => b.id.startsWith('fv-l'));
  assert.equal(frostButtons.length, 6);

  const frostPowers = POWER_STYLE_OPTIONS.filter((p) => p.id.startsWith('frost-l'));
  assert.equal(frostPowers.length, 6);
  assert.equal(new Set(frostPowers.map((p) => p.shapeVariant)).size, 6);

  assert.ok(TYPE_SHAPE_OPTIONS.some((o) => o.id === 'frost-crystal'));

  const customFrost = validateAndBuildCustomCard({
    name: 'FROSTVEIL CUSTOM',
    classification: 'FROST KNIGHT',
    element: 'FROST',
    secondaryElement: 'LIGHTNING',
    power: 38,
    attack: 61,
    health: 320,
    rarity: 'LEGENDARY',
    effectText: '',
    allowEmptyEffect: true,
    cardFrame: 'frost-l6-sovereign',
    cardStyle: 'frostveil-glacial',
    crestButton: 'fv-l6-arctic-crown',
    powerStyle: 'frost-l6-sovereign',
    typeShape: 'frost-crystal',
    artKey: 'frostveil-sovereign',
    sockets: ['armor', 'haste', 'crit'],
  });
  assert.equal(customFrost.valid, true);
  assert.equal(customFrost.sanitized?.cardFrame, 'frost-l6-sovereign');
  assert.equal(customFrost.sanitized?.cardStyle, 'frostveil-glacial');
  assert.equal(customFrost.sanitized?.crestButton, 'fv-l6-arctic-crown');
  assert.equal(customFrost.sanitized?.powerStyle, 'frost-l6-sovereign');
  assert.equal(customFrost.sanitized?.typeShape, 'frost-crystal');
  assert.equal(customFrost.sanitized?.artKey, 'frostveil-sovereign');
  assert.equal(customFrost.sanitized?.secondaryElement, 'LIGHTNING');

  const frostSeeds = SEED_CARDS.filter((c) => c.id.startsWith('card-frostveil-lvl'));
  assert.equal(frostSeeds.length, 6);
  for (let i = 0; i < frostSeeds.length; i++) {
    const seed = frostSeeds[i];
    assert.equal(seed.classification, 'FROST KNIGHT');
    assert.equal(seed.element, 'FROST');
    assert.equal(seed.cardStyle, 'frostveil-glacial');
    assert.equal(seed.typeShape, 'frost-crystal');
    if (i > 0) {
      assert.ok(seed.power > frostSeeds[i - 1].power);
      assert.ok(seed.attack > frostSeeds[i - 1].attack);
      assert.ok(seed.health > frostSeeds[i - 1].health);
    }
  }
});

test('Voltreaver Extract X parts (6 frames, 6 crest buttons, 6 power seals, storm-coil, voltreaver-storm) and 6 benchmark Voltreaver seed cards are valid', () => {
  const voltFrameIds = CARD_FRAME_OPTIONS.filter((f) => f.id.startsWith('volt-l'));
  assert.equal(voltFrameIds.length, 6);

  const voltButtons = CREST_BUTTON_OPTIONS.filter((b) => b.id.startsWith('vr-l'));
  assert.equal(voltButtons.length, 6);

  const voltPowers = POWER_STYLE_OPTIONS.filter((p) => p.id.startsWith('volt-l'));
  assert.equal(voltPowers.length, 6);
  assert.equal(new Set(voltPowers.map((p) => p.shapeVariant)).size, 6);

  assert.ok(TYPE_SHAPE_OPTIONS.some((o) => o.id === 'storm-coil'));
  assert.ok(CARD_STYLE_OPTIONS.some((s) => s.id === 'voltreaver-storm'));

  const customVolt = validateAndBuildCustomCard({
    name: 'VOLTREAVER CUSTOM',
    classification: 'STORM KNIGHT',
    element: 'LIGHTNING',
    secondaryElement: 'DARK',
    power: 38,
    attack: 63,
    health: 314,
    rarity: 'LEGENDARY',
    effectText: '',
    allowEmptyEffect: true,
    cardFrame: 'volt-l6-maelstrom',
    cardStyle: 'voltreaver-storm',
    crestButton: 'vr-l6-maelstrom-crown',
    powerStyle: 'volt-l6-maelstrom-seal',
    typeShape: 'storm-coil',
    artKey: 'voltreaver-sovereign',
    sockets: ['haste', 'crit', 'armor'],
  });
  assert.equal(customVolt.valid, true);
  assert.equal(customVolt.sanitized?.cardFrame, 'volt-l6-maelstrom');
  assert.equal(customVolt.sanitized?.cardStyle, 'voltreaver-storm');
  assert.equal(customVolt.sanitized?.crestButton, 'vr-l6-maelstrom-crown');
  assert.equal(customVolt.sanitized?.powerStyle, 'volt-l6-maelstrom-seal');
  assert.equal(customVolt.sanitized?.typeShape, 'storm-coil');
  assert.equal(customVolt.sanitized?.artKey, 'voltreaver-sovereign');
  assert.equal(customVolt.sanitized?.secondaryElement, 'DARK');

  const expectedBenchmark = [
    { id: 'card-voltreaver-lvl1', attack: 13, health: 65, power: 8, secondary: undefined },
    { id: 'card-voltreaver-lvl2', attack: 18, health: 90, power: 11, secondary: undefined },
    { id: 'card-voltreaver-lvl3', attack: 25, health: 124, power: 15, secondary: undefined },
    { id: 'card-voltreaver-lvl4', attack: 34, health: 169, power: 21, secondary: undefined },
    { id: 'card-voltreaver-lvl5', attack: 46, health: 231, power: 28, secondary: 'DARK' },
    { id: 'card-voltreaver-lvl6', attack: 63, health: 314, power: 38, secondary: 'DARK' },
  ];

  const voltSeeds = SEED_CARDS.filter((c) => c.id.startsWith('card-voltreaver-lvl'));
  assert.equal(voltSeeds.length, 6);
  for (let i = 0; i < voltSeeds.length; i++) {
    const seed = voltSeeds[i];
    const exp = expectedBenchmark[i];
    assert.equal(seed.id, exp.id);
    assert.equal(seed.classification, 'STORM KNIGHT');
    assert.equal(seed.element, 'LIGHTNING');
    assert.equal(seed.secondaryElement, exp.secondary);
    assert.equal(seed.attack, exp.attack);
    assert.equal(seed.health, exp.health);
    assert.equal(seed.power, exp.power);
    assert.equal(seed.cardStyle, 'voltreaver-storm');
    assert.equal(seed.typeShape, 'storm-coil');
  }
});

test('computeEvolutionStatProgression uses whole-integer benchmark by default, hides UI decimals, and keeps dormant 2-decimal math', () => {
  const rows = computeEvolutionStatProgression();
  assert.deepEqual(rows, [
    { level: 1, attack: 13, health: 65, power: 8, attackGain: 0, healthGain: 0, powerGain: 0 },
    { level: 2, attack: 18, health: 90, power: 11, attackGain: 5, healthGain: 25, powerGain: 3 },
    { level: 3, attack: 25, health: 124, power: 15, attackGain: 7, healthGain: 34, powerGain: 4 },
    { level: 4, attack: 34, health: 169, power: 21, attackGain: 9, healthGain: 46, powerGain: 5 },
    { level: 5, attack: 46, health: 231, power: 28, attackGain: 12, healthGain: 62, powerGain: 7 },
    { level: 6, attack: 63, health: 314, power: 38, attackGain: 17, healthGain: 83, powerGain: 10 },
  ]);

  // Dormant decimal math remains preserved when opted in
  const decimalRows = computeEvolutionStatProgression({ includeDecimals: true });
  assert.deepEqual(decimalRows[2], {
    level: 3,
    attack: 24.75,
    health: 123.75,
    power: 15.05,
    attackGain: 6.75,
    healthGain: 33.75,
    powerGain: 4.05,
  });
  assert.equal(roundStat(169.31 - 45, 2), 124.31);
  assert.equal(clampStatValue(24.754, 0, 1000), 24.75);
  assert.equal(formatStatDisplay(169.31 - 45), '124');

  // Custom forged cards store whole integers cleanly
  const integerCard = validateAndBuildCustomCard({
    name: 'SCALED EMBER',
    element: 'FIRE',
    power: 15.05,
    attack: 24.75,
    health: 123.75,
    rarity: 'RARE',
    effectText: '',
    allowEmptyEffect: true,
    artKey: 'emberfang-warrior',
    sockets: ['burn'],
  });
  assert.equal(integerCard.valid, true);
  assert.equal(integerCard.sanitized?.power, 15);
  assert.equal(integerCard.sanitized?.attack, 25);
  assert.equal(integerCard.sanitized?.health, 124);

  const combatant = createCombatant(integerCard.sanitized!);
  assert.equal(combatant.currentHealth, 124);
  assert.equal(combatant.maxHealth, 124);

  // Verify localStorage migration rebalances legacy high/decimal seed cards to the average benchmark
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
    removeItem: (k: string) => {
      store.delete(k);
    },
  };
  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = mockLocalStorage;
  try {
    const legacySeeds = SEED_CARDS.map((c) => {
      if (c.id === 'card-terrabane-lvl6') return { ...c, power: 40, attack: 64, health: 332 };
      if (c.id === 'card-emberfang-lvl6') return { ...c, power: 37.86, attack: 62.77, health: 313.86 };
      if (c.id.startsWith('card-emberfang-lvl')) return { ...c, power: 8, attack: 13, health: 65 };
      return c;
    });
    store.set(STORAGE_KEYS.CARDS, JSON.stringify(legacySeeds));
    store.set(STORAGE_KEYS.EFFECTS_RESET_V2, '1');

    const migrated = loadPersistedCards();
    const terrabaneLv6 = migrated.find((c) => c.id === 'card-terrabane-lvl6');
    assert.ok(terrabaneLv6);

    const lv6 = migrated.find((c) => c.id === 'card-emberfang-lvl6');
    assert.equal(lv6?.attack, 63);
    assert.equal(lv6?.health, 314);
    assert.equal(lv6?.power, 38);
  } finally {
    (globalThis as { localStorage?: unknown }).localStorage = prevStorage;
  }
});

test('5 Extract X characters (Tidemir, Zephyra, Gravehowl, Ironvow, Pyresoul) have unique Lv 1-6 portraits and varied starting powers (7, 5, 6, 14, 10)', () => {
  const kits = [
    {
      prefix: 'card-tidemir-lvl',
      artPrefix: 'tidemir-lvl',
      framePrefix: 'tide-l',
      buttonPrefix: 'tm-l',
      powerPrefix: 'tide-l',
      cardStyle: 'tidemir-depths' as const,
      typeShape: 'tidal-trident' as const,
      classification: 'ABYSSAL SIREN',
      element: 'FROST' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 14, health: 70, power: 7 },
      lvl6: { attack: 68, health: 338, power: 35 },
      maxFrame: 'tide-l6-leviathan-apex' as const,
      maxButton: 'tm-l6-ocean-crown' as const,
      maxPower: 'tide-l6-leviathan-star' as const,
    },
    {
      prefix: 'card-zephyra-lvl',
      artPrefix: 'zephyra-lvl',
      framePrefix: 'zephyr-l',
      buttonPrefix: 'zp-l',
      powerPrefix: 'zephyr-l',
      cardStyle: 'zephyra-tempest' as const,
      typeShape: 'tempest-bow' as const,
      classification: 'TEMPEST STALKER',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 16, health: 56, power: 5 },
      lvl6: { attack: 80, health: 285, power: 31 },
      maxFrame: 'zephyr-l6-sky-apex' as const,
      maxButton: 'zp-l6-tempest-crown' as const,
      maxPower: 'zephyr-l6-tempest-star' as const,
    },
    {
      prefix: 'card-gravehowl-lvl',
      artPrefix: 'gravehowl-lvl',
      framePrefix: 'howl-l',
      buttonPrefix: 'gh-l',
      powerPrefix: 'howl-l',
      cardStyle: 'gravehowl-nether' as const,
      typeShape: 'wolf-fang' as const,
      classification: 'SHADOW BEAST',
      element: 'DARK' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 15, health: 62, power: 6 },
      lvl6: { attack: 75, health: 310, power: 33 },
      maxFrame: 'howl-l6-cerberus-apex' as const,
      maxButton: 'gh-l6-abyssal-howl-crown' as const,
      maxPower: 'howl-l6-cerberus-star' as const,
    },
    {
      prefix: 'card-ironvow-lvl',
      artPrefix: 'ironvow-lvl',
      framePrefix: 'vow-l',
      buttonPrefix: 'iv-l',
      powerPrefix: 'vow-l',
      cardStyle: 'ironvow-steelforge' as const,
      typeShape: 'cog-anvil' as const,
      classification: 'RUNIC GOLEM',
      element: 'EARTH' as const,
      secondaryLv56: 'LIGHTNING' as const,
      lvl1: { attack: 12, health: 95, power: 14 },
      lvl6: { attack: 60, health: 460, power: 58 },
      maxFrame: 'vow-l6-colossus-apex' as const,
      maxButton: 'iv-l6-colossus-crown' as const,
      maxPower: 'vow-l6-colossus-star' as const,
    },
    {
      prefix: 'card-pyresoul-lvl',
      artPrefix: 'pyresoul-lvl',
      framePrefix: 'pyre-l',
      buttonPrefix: 'ps-l',
      powerPrefix: 'pyre-l',
      cardStyle: 'pyresoul-solstice' as const,
      typeShape: 'phoenix-feather' as const,
      classification: 'SOLAR PHOENIX',
      element: 'FIRE' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 17, health: 60, power: 10 },
      lvl6: { attack: 82, health: 290, power: 44 },
      maxFrame: 'pyre-l6-supernova-apex' as const,
      maxButton: 'ps-l6-supernova-crown' as const,
      maxPower: 'pyre-l6-supernova-star' as const,
    },
    {
      prefix: 'card-drakos-lvl',
      artPrefix: 'drakos-lvl',
      framePrefix: 'drak-l',
      buttonPrefix: 'drak-l',
      powerPrefix: 'drak-l',
      cardStyle: 'drakos-inferno' as const,
      typeShape: 'ember-medallion' as const,
      classification: 'MAGMA DRAKE',
      element: 'FIRE' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 18, health: 66, power: 9 },
      lvl6: { attack: 86, health: 320, power: 42 },
      maxFrame: 'drak-l6-apex' as const,
      maxButton: 'drak-l6-crown' as const,
      maxPower: 'drak-l6-star' as const,
    },
    {
      prefix: 'card-valoris-lvl',
      artPrefix: 'valoris-lvl',
      framePrefix: 'val-l',
      buttonPrefix: 'val-l',
      powerPrefix: 'val-l',
      cardStyle: 'valoris-solstice' as const,
      typeShape: 'solar-halo' as const,
      classification: 'SOLAR SERAPH',
      element: 'LIGHT' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 16, health: 68, power: 11 },
      lvl6: { attack: 78, health: 332, power: 48 },
      maxFrame: 'val-l6-apex' as const,
      maxButton: 'val-l6-crown' as const,
      maxPower: 'val-l6-star' as const,
    },
    {
      prefix: 'card-umbris-lvl',
      artPrefix: 'umbris-lvl',
      framePrefix: 'umb-l',
      buttonPrefix: 'umb-l',
      powerPrefix: 'umb-l',
      cardStyle: 'umbris-void' as const,
      typeShape: 'void-astrolabe' as const,
      classification: 'VOID REAVER',
      element: 'DARK' as const,
      secondaryLv56: 'LIGHTNING' as const,
      lvl1: { attack: 19, health: 54, power: 4 },
      lvl6: { attack: 92, health: 268, power: 28 },
      maxFrame: 'umb-l6-apex' as const,
      maxButton: 'umb-l6-crown' as const,
      maxPower: 'umb-l6-star' as const,
    },
    {
      prefix: 'card-sylphora-lvl',
      artPrefix: 'sylphora-lvl',
      framePrefix: 'sylph-l',
      buttonPrefix: 'sylph-l',
      powerPrefix: 'sylph-l',
      cardStyle: 'sylphora-glade' as const,
      typeShape: 'sylph-blossom' as const,
      classification: 'SYLVAN ENCHANTRESS',
      element: 'FROST' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 13, health: 52, power: 3 },
      lvl6: { attack: 66, health: 258, power: 25 },
      maxFrame: 'sylph-l6-apex' as const,
      maxButton: 'sylph-l6-crown' as const,
      maxPower: 'sylph-l6-star' as const,
    },
    {
      prefix: 'card-vorgrim-lvl',
      artPrefix: 'vorgrim-lvl',
      framePrefix: 'vorg-l',
      buttonPrefix: 'vorg-l',
      powerPrefix: 'vorg-l',
      cardStyle: 'vorgrim-necropolis' as const,
      typeShape: 'dread-scythe' as const,
      classification: 'DREAD EXECUTIONER',
      element: 'DARK' as const,
      secondaryLv56: 'POISON / DARK' as const,
      lvl1: { attack: 20, health: 64, power: 8 },
      lvl6: { attack: 98, health: 305, power: 38 },
      maxFrame: 'vorg-l6-apex' as const,
      maxButton: 'vorg-l6-crown' as const,
      maxPower: 'vorg-l6-star' as const,
    },
    {
      prefix: 'card-astralon-lvl',
      artPrefix: 'astralon-lvl',
      framePrefix: 'astr-l',
      buttonPrefix: 'astr-l',
      powerPrefix: 'astr-l',
      cardStyle: 'astralon-starforge' as const,
      typeShape: 'astral-orrery' as const,
      classification: 'STARFORGE WARDEN',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 15, health: 78, power: 12 },
      lvl6: { attack: 74, health: 380, power: 50 },
      maxFrame: 'astr-l6-apex' as const,
      maxButton: 'astr-l6-crown' as const,
      maxPower: 'astr-l6-star' as const,
    },
    {
      prefix: 'card-malakor-lvl',
      artPrefix: 'malakor-lvl',
      framePrefix: 'mala-l',
      buttonPrefix: 'mala-l',
      powerPrefix: 'mala-l',
      cardStyle: 'malakor-caldera' as const,
      typeShape: 'hellfire-maul' as const,
      classification: 'ABYSSAL JUGGERNAUT',
      element: 'FIRE' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 17, health: 92, power: 15 },
      lvl6: { attack: 84, health: 450, power: 62 },
      maxFrame: 'mala-l6-apex' as const,
      maxButton: 'mala-l6-crown' as const,
      maxPower: 'mala-l6-star' as const,
    },
    {
      prefix: 'card-nyxaris-lvl',
      artPrefix: 'nyxaris-lvl',
      framePrefix: 'nyx-l',
      buttonPrefix: 'nyx-l',
      powerPrefix: 'nyx-l',
      cardStyle: 'nyxaris-umbra' as const,
      typeShape: 'venom-dagger' as const,
      classification: 'NIGHTSHADE STALKER',
      element: 'POISON / DARK' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 19, health: 48, power: 2 },
      lvl6: { attack: 95, health: 240, power: 22 },
      maxFrame: 'nyx-l6-apex' as const,
      maxButton: 'nyx-l6-crown' as const,
      maxPower: 'nyx-l6-star' as const,
    },
    {
      prefix: 'card-thornguard-lvl',
      artPrefix: 'thornguard-lvl',
      framePrefix: 'thorn-l',
      buttonPrefix: 'thorn-l',
      powerPrefix: 'thorn-l',
      cardStyle: 'thornguard-grove' as const,
      typeShape: 'thorn-totem' as const,
      classification: 'ANCIENT TREANT',
      element: 'EARTH' as const,
      secondaryLv56: 'POISON / DARK' as const,
      lvl1: { attack: 14, health: 90, power: 13 },
      lvl6: { attack: 68, health: 445, power: 54 },
      maxFrame: 'thorn-l6-apex' as const,
      maxButton: 'thorn-l6-crown' as const,
      maxPower: 'thorn-l6-star' as const,
    },
    {
      prefix: 'card-kryovex-lvl',
      artPrefix: 'kryovex-lvl',
      framePrefix: 'kryo-l',
      buttonPrefix: 'kryo-l',
      powerPrefix: 'kryo-l',
      cardStyle: 'kryovex-citadel' as const,
      typeShape: 'cryo-halberd' as const,
      classification: 'CRYO TEMPLAR',
      element: 'FROST' as const,
      secondaryLv56: 'LIGHTNING' as const,
      lvl1: { attack: 15, health: 86, power: 16 },
      lvl6: { attack: 76, health: 425, power: 64 },
      maxFrame: 'kryo-l6-apex' as const,
      maxButton: 'kryo-l6-crown' as const,
      maxPower: 'kryo-l6-star' as const,
    },
    {
      prefix: 'card-aurelius-lvl',
      artPrefix: 'aurelius-lvl',
      framePrefix: 'aure-l',
      buttonPrefix: 'aure-l',
      powerPrefix: 'aure-l',
      cardStyle: 'aurelius-sanctum' as const,
      typeShape: 'radiant-lion' as const,
      classification: 'AURELIAN LIONHEART',
      element: 'LIGHT' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 18, health: 88, power: 17 },
      lvl6: { attack: 88, health: 435, power: 68 },
      maxFrame: 'aure-l6-apex' as const,
      maxButton: 'aure-l6-crown' as const,
      maxPower: 'aure-l6-star' as const,
    },
    {
      prefix: 'card-voltcaliber-lvl',
      artPrefix: 'voltcaliber-lvl',
      framePrefix: 'vcal-l',
      buttonPrefix: 'vcal-l',
      powerPrefix: 'vcal-l',
      cardStyle: 'voltcaliber-foundry' as const,
      typeShape: 'plasma-coil' as const,
      classification: 'ARC-PLASMA ARTILLERIST',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 21, health: 76, power: 19 },
      lvl6: { attack: 104, health: 372, power: 72 },
      maxFrame: 'vcal-l6-apex' as const,
      maxButton: 'vcal-l6-crown' as const,
      maxPower: 'vcal-l6-star' as const,
    },
    {
      prefix: 'card-veilwing-lvl',
      artPrefix: 'veilwing-lvl',
      framePrefix: 'vwng-l',
      buttonPrefix: 'vwng-l',
      powerPrefix: 'vwng-l',
      cardStyle: 'veilwing-shroud' as const,
      typeShape: 'banshee-wing' as const,
      classification: 'NIGHTWING BANSHEE',
      element: 'DARK' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 16, health: 44, power: 1 },
      lvl6: { attack: 86, health: 220, power: 18 },
      maxFrame: 'vwng-l6-apex' as const,
      maxButton: 'vwng-l6-crown' as const,
      maxPower: 'vwng-l6-star' as const,
    },
    {
      prefix: 'card-cindermaw-lvl',
      artPrefix: 'cindermaw-lvl',
      framePrefix: 'cind-l',
      buttonPrefix: 'cind-l',
      powerPrefix: 'cind-l',
      cardStyle: 'cindermaw-furnace' as const,
      typeShape: 'hellhound-fang' as const,
      classification: 'HELLHOUND ALPHA',
      element: 'FIRE' as const,
      secondaryLv56: 'POISON / DARK' as const,
      lvl1: { attack: 20, health: 84, power: 18 },
      lvl6: { attack: 98, health: 416, power: 70 },
      maxFrame: 'cind-l6-apex' as const,
      maxButton: 'cind-l6-crown' as const,
      maxPower: 'cind-l6-star' as const,
    },
    {
      prefix: 'card-basaltion-lvl',
      artPrefix: 'basaltion-lvl',
      framePrefix: 'bslt-l',
      buttonPrefix: 'bslt-l',
      powerPrefix: 'bslt-l',
      cardStyle: 'basaltion-monolith' as const,
      typeShape: 'obsidian-bastion' as const,
      classification: 'OBSIDIAN COLOSSUS',
      element: 'EARTH' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 16, health: 112, power: 22 },
      lvl6: { attack: 78, health: 540, power: 84 },
      maxFrame: 'bslt-l6-apex' as const,
      maxButton: 'bslt-l6-crown' as const,
      maxPower: 'bslt-l6-star' as const,
    },
    {
      prefix: 'card-solarion-lvl',
      artPrefix: 'solarion-lvl',
      framePrefix: 'slrn-l',
      buttonPrefix: 'slrn-l',
      powerPrefix: 'slrn-l',
      cardStyle: 'solarion-aegis' as const,
      typeShape: 'celestial-lance' as const,
      classification: 'CELESTIAL VALKYRIE',
      element: 'LIGHT' as const,
      secondaryLv56: 'LIGHTNING' as const,
      lvl1: { attack: 19, health: 90, power: 20 },
      lvl6: { attack: 92, health: 440, power: 76 },
      maxFrame: 'slrn-l6-apex' as const,
      maxButton: 'slrn-l6-crown' as const,
      maxPower: 'slrn-l6-star' as const,
    },
    {
      prefix: 'card-plagueborn-lvl',
      artPrefix: 'plagueborn-lvl',
      framePrefix: 'plag-l',
      buttonPrefix: 'plag-l',
      powerPrefix: 'plag-l',
      cardStyle: 'plagueborn-vial' as const,
      typeShape: 'alchemical-flask' as const,
      classification: 'BLIGHT ALCHEMIST',
      element: 'POISON / DARK' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 17, health: 78, power: 21 },
      lvl6: { attack: 86, health: 385, power: 78 },
      maxFrame: 'plag-l6-apex' as const,
      maxButton: 'plag-l6-crown' as const,
      maxPower: 'plag-l6-star' as const,
    },
    {
      prefix: 'card-riftwarden-lvl',
      artPrefix: 'riftwarden-lvl',
      framePrefix: 'rftw-l',
      buttonPrefix: 'rftw-l',
      powerPrefix: 'rftw-l',
      cardStyle: 'riftwarden-chronos' as const,
      typeShape: 'chrono-hourglass' as const,
      classification: 'CHRONO SENTINEL',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 21, health: 96, power: 23 },
      lvl6: { attack: 96, health: 460, power: 92 },
      maxFrame: 'rftw-l6-apex' as const,
      maxButton: 'rftw-l6-crown' as const,
      maxPower: 'rftw-l6-star' as const,
    },
    {
      prefix: 'card-glaciermaw-lvl',
      artPrefix: 'glaciermaw-lvl',
      framePrefix: 'glac-l',
      buttonPrefix: 'glac-l',
      powerPrefix: 'glac-l',
      cardStyle: 'glaciermaw-permafrost' as const,
      typeShape: 'glacier-crest' as const,
      classification: 'FROSTWYRM LEVIATHAN',
      element: 'FROST' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 18, health: 118, power: 24 },
      lvl6: { attack: 88, health: 575, power: 96 },
      maxFrame: 'glac-l6-apex' as const,
      maxButton: 'glac-l6-crown' as const,
      maxPower: 'glac-l6-star' as const,
    },
    {
      prefix: 'card-morgatha-lvl',
      artPrefix: 'morgatha-lvl',
      framePrefix: 'morg-l',
      buttonPrefix: 'morg-l',
      powerPrefix: 'morg-l',
      cardStyle: 'morgatha-gravebinder' as const,
      typeShape: 'grave-sigil' as const,
      classification: 'GRAVE NECROMANCER',
      element: 'DARK' as const,
      secondaryLv56: 'POISON / DARK' as const,
      lvl1: { attack: 19, health: 70, power: 25 },
      lvl6: { attack: 90, health: 330, power: 94 },
      maxFrame: 'morg-l6-apex' as const,
      maxButton: 'morg-l6-crown' as const,
      maxPower: 'morg-l6-star' as const,
    },
    {
      prefix: 'card-kenjira-lvl',
      artPrefix: 'kenjira-lvl',
      framePrefix: 'kenj-l',
      buttonPrefix: 'kenj-l',
      powerPrefix: 'kenj-l',
      cardStyle: 'kenjira-thunderblade' as const,
      typeShape: 'storm-katana' as const,
      classification: 'STORM RONIN',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 22, health: 66, power: 26 },
      lvl6: { attack: 98, health: 300, power: 98 },
      maxFrame: 'kenj-l6-apex' as const,
      maxButton: 'kenj-l6-crown' as const,
      maxPower: 'kenj-l6-star' as const,
    },
    {
      prefix: 'card-thalassor-lvl',
      artPrefix: 'thalassor-lvl',
      framePrefix: 'thal-l',
      buttonPrefix: 'thal-l',
      powerPrefix: 'thal-l',
      cardStyle: 'thalassor-abyss' as const,
      typeShape: 'kraken-coil' as const,
      classification: 'ABYSSAL KRAKEN',
      element: 'FROST' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 18, health: 108, power: 27 },
      lvl6: { attack: 87, health: 520, power: 99 },
      maxFrame: 'thal-l6-apex' as const,
      maxButton: 'thal-l6-crown' as const,
      maxPower: 'thal-l6-star' as const,
    },
    {
      prefix: 'card-vesperion-lvl',
      artPrefix: 'vesperion-lvl',
      framePrefix: 'vesp-l',
      buttonPrefix: 'vesp-l',
      powerPrefix: 'vesp-l',
      cardStyle: 'vesperion-crimson' as const,
      typeShape: 'crimson-goblet' as const,
      classification: 'CRIMSON VAMPIRE',
      element: 'DARK' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 21, health: 62, power: 28 },
      lvl6: { attack: 96, health: 292, power: 97 },
      maxFrame: 'vesp-l6-apex' as const,
      maxButton: 'vesp-l6-crown' as const,
      maxPower: 'vesp-l6-star' as const,
    },
    {
      prefix: 'card-kairozen-lvl',
      artPrefix: 'kairozen-lvl',
      framePrefix: 'kair-l',
      buttonPrefix: 'kair-l',
      powerPrefix: 'kair-l',
      cardStyle: 'kairozen-sunfist' as const,
      typeShape: 'sunfist-seal' as const,
      classification: 'SUNFIST MONK',
      element: 'LIGHT' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 20, health: 76, power: 29 },
      lvl6: { attack: 94, health: 360, power: 96 },
      maxFrame: 'kair-l6-apex' as const,
      maxButton: 'kair-l6-crown' as const,
      maxPower: 'kair-l6-star' as const,
    },
    {
      prefix: 'card-ursarion-lvl',
      artPrefix: 'ursarion-lvl',
      framePrefix: 'ursa-l',
      buttonPrefix: 'ursa-l',
      powerPrefix: 'ursa-l',
      cardStyle: 'ursarion-wildwood' as const,
      typeShape: 'bear-totem' as const,
      classification: 'IRONHIDE DRUID',
      element: 'EARTH' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 17, health: 126, power: 30 },
      lvl6: { attack: 81, health: 580, power: 100 },
      maxFrame: 'ursa-l6-apex' as const,
      maxButton: 'ursa-l6-crown' as const,
      maxPower: 'ursa-l6-star' as const,
    },
    {
      prefix: 'card-ravenna-lvl',
      artPrefix: 'ravenna-lvl',
      framePrefix: 'rave-l',
      buttonPrefix: 'rave-l',
      powerPrefix: 'rave-l',
      cardStyle: 'ravenna-gale' as const,
      typeShape: 'storm-compass' as const,
      classification: 'STORM PIRATE CAPTAIN',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 22, health: 64, power: 31 },
      lvl6: { attack: 100, health: 306, power: 98 },
      maxFrame: 'rave-l6-apex' as const,
      maxButton: 'rave-l6-crown' as const,
      maxPower: 'rave-l6-star' as const,
    },
    {
      prefix: 'card-luminara-lvl',
      artPrefix: 'luminara-lvl',
      framePrefix: 'lumi-l',
      buttonPrefix: 'lumi-l',
      powerPrefix: 'lumi-l',
      cardStyle: 'luminara-lantern' as const,
      typeShape: 'lantern-sigil' as const,
      classification: 'LANTERN WISP',
      element: 'LIGHT' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 16, health: 58, power: 32 },
      lvl6: { attack: 79, health: 286, power: 93 },
      maxFrame: 'lumi-l6-apex' as const,
      maxButton: 'lumi-l6-crown' as const,
      maxPower: 'lumi-l6-star' as const,
    },
    {
      prefix: 'card-vanta-lvl',
      artPrefix: 'vanta-lvl',
      framePrefix: 'vant-l',
      buttonPrefix: 'vant-l',
      powerPrefix: 'vant-l',
      cardStyle: 'vanta-emberhunt' as const,
      typeShape: 'hunter-cross' as const,
      classification: 'WITCH HUNTER',
      element: 'FIRE' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 23, health: 68, power: 33 },
      lvl6: { attack: 104, health: 326, power: 99 },
      maxFrame: 'vant-l6-apex' as const,
      maxButton: 'vant-l6-crown' as const,
      maxPower: 'vant-l6-star' as const,
    },
    {
      prefix: 'card-chelonar-lvl',
      artPrefix: 'chelonar-lvl',
      framePrefix: 'chel-l',
      buttonPrefix: 'chel-l',
      powerPrefix: 'chel-l',
      cardStyle: 'chelonar-tideback' as const,
      typeShape: 'world-shell' as const,
      classification: 'TIDEBACK WORLD TURTLE',
      element: 'FROST' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 15, health: 140, power: 34 },
      lvl6: { attack: 78, health: 600, power: 100 },
      maxFrame: 'chel-l6-apex' as const,
      maxButton: 'chel-l6-crown' as const,
      maxPower: 'chel-l6-star' as const,
    },
    {
      prefix: 'card-kitsara-lvl',
      artPrefix: 'kitsara-lvl',
      framePrefix: 'kits-l',
      buttonPrefix: 'kits-l',
      powerPrefix: 'kits-l',
      cardStyle: 'kitsara-stormtails' as const,
      typeShape: 'nine-tails' as const,
      classification: 'NINE-TAIL KITSUNE',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 20, health: 60, power: 35 },
      lvl6: { attack: 92, health: 288, power: 100 },
      maxFrame: 'kits-l6-apex' as const,
      maxButton: 'kits-l6-crown' as const,
      maxPower: 'kits-l6-star' as const,
    },
    {
      prefix: 'card-arachnea-lvl',
      artPrefix: 'arachnea-lvl',
      framePrefix: 'arac-l',
      buttonPrefix: 'arac-l',
      powerPrefix: 'arac-l',
      cardStyle: 'arachnea-voidwidow' as const,
      typeShape: 'widow-sigil' as const,
      classification: 'VOID WIDOW WEAVER',
      element: 'DARK' as const,
      secondaryLv56: 'POISON / DARK' as const,
      lvl1: { attack: 18, health: 72, power: 36 },
      lvl6: { attack: 86, health: 348, power: 100 },
      maxFrame: 'arac-l6-apex' as const,
      maxButton: 'arac-l6-crown' as const,
      maxPower: 'arac-l6-star' as const,
    },
    {
      prefix: 'card-celestara-lvl',
      artPrefix: 'celestara-lvl',
      framePrefix: 'cele-l',
      buttonPrefix: 'cele-l',
      powerPrefix: 'cele-l',
      cardStyle: 'celestara-dawnstar' as const,
      typeShape: 'dawn-horn' as const,
      classification: 'RADIANT UNICORN',
      element: 'LIGHT' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 17, health: 96, power: 37 },
      lvl6: { attack: 81, health: 462, power: 100 },
      maxFrame: 'cele-l6-apex' as const,
      maxButton: 'cele-l6-crown' as const,
      maxPower: 'cele-l6-star' as const,
    },
    {
      prefix: 'card-halvor-lvl',
      artPrefix: 'halvor-lvl',
      framePrefix: 'halv-l',
      buttonPrefix: 'halv-l',
      powerPrefix: 'halv-l',
      cardStyle: 'halvor-emberfrost' as const,
      typeShape: 'berserk-rune' as const,
      classification: 'EMBERFROST BERSERKER',
      element: 'FIRE' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 23, health: 66, power: 38 },
      lvl6: { attack: 104, health: 322, power: 100 },
      maxFrame: 'halv-l6-apex' as const,
      maxButton: 'halv-l6-crown' as const,
      maxPower: 'halv-l6-star' as const,
    },
    {
      prefix: 'card-sekhara-lvl',
      artPrefix: 'sekhara-lvl',
      framePrefix: 'sekh-l',
      buttonPrefix: 'sekh-l',
      powerPrefix: 'sekh-l',
      cardStyle: 'sekhara-sunstone' as const,
      typeShape: 'sphinx-eye' as const,
      classification: 'GOLDEN SPHINX',
      element: 'EARTH' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 19, health: 104, power: 39 },
      lvl6: { attack: 91, health: 504, power: 100 },
      maxFrame: 'sekh-l6-apex' as const,
      maxButton: 'sekh-l6-crown' as const,
      maxPower: 'sekh-l6-star' as const,
    },
    {
      prefix: 'card-mycelia-lvl',
      artPrefix: 'mycelia-lvl',
      framePrefix: 'myce-l',
      buttonPrefix: 'myce-l',
      powerPrefix: 'myce-l',
      cardStyle: 'mycelia-sporelight' as const,
      typeShape: 'spore-cap' as const,
      classification: 'SPORLING SHAMAN',
      element: 'POISON / DARK' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 16, health: 74, power: 40 },
      lvl6: { attack: 79, health: 358, power: 100 },
      maxFrame: 'myce-l6-apex' as const,
      maxButton: 'myce-l6-crown' as const,
      maxPower: 'myce-l6-star' as const,
    },
    {
      prefix: 'card-nephara-lvl',
      artPrefix: 'nephara-lvl',
      framePrefix: 'neph-l',
      buttonPrefix: 'neph-l',
      powerPrefix: 'neph-l',
      cardStyle: 'nephara-cloudback' as const,
      typeShape: 'cloud-fin' as const,
      classification: 'CLOUDBACK SKYWHALE',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 17, health: 118, power: 41 },
      lvl6: { attack: 82, health: 560, power: 100 },
      maxFrame: 'neph-l6-apex' as const,
      maxButton: 'neph-l6-crown' as const,
      maxPower: 'neph-l6-star' as const,
    },
    {
      prefix: 'card-gorokan-lvl',
      artPrefix: 'gorokan-lvl',
      framePrefix: 'goro-l',
      buttonPrefix: 'goro-l',
      powerPrefix: 'goro-l',
      cardStyle: 'gorokan-irononi' as const,
      typeShape: 'oni-mask' as const,
      classification: 'IRON ONI',
      element: 'FIRE' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 24, health: 84, power: 42 },
      lvl6: { attack: 108, health: 412, power: 100 },
      maxFrame: 'goro-l6-apex' as const,
      maxButton: 'goro-l6-crown' as const,
      maxPower: 'goro-l6-star' as const,
    },
    {
      prefix: 'card-nerion-lvl',
      artPrefix: 'nerion-lvl',
      framePrefix: 'neri-l',
      buttonPrefix: 'neri-l',
      powerPrefix: 'neri-l',
      cardStyle: 'nerion-trenchborn' as const,
      typeShape: 'abyss-trident' as const,
      classification: 'TRENCHBORN TRITON',
      element: 'FROST' as const,
      secondaryLv56: 'LIGHTNING' as const,
      lvl1: { attack: 20, health: 74, power: 43 },
      lvl6: { attack: 92, health: 358, power: 100 },
      maxFrame: 'neri-l6-apex' as const,
      maxButton: 'neri-l6-crown' as const,
      maxPower: 'neri-l6-star' as const,
    },
    {
      prefix: 'card-valseira-lvl',
      artPrefix: 'valseira-lvl',
      framePrefix: 'vals-l',
      buttonPrefix: 'vals-l',
      powerPrefix: 'vals-l',
      cardStyle: 'valseira-clockwork' as const,
      typeShape: 'clockwork-key' as const,
      classification: 'CLOCKWORK BALLERINA',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 18, health: 62, power: 44 },
      lvl6: { attack: 86, health: 304, power: 100 },
      maxFrame: 'vals-l6-apex' as const,
      maxButton: 'vals-l6-crown' as const,
      maxPower: 'vals-l6-star' as const,
    },
    {
      prefix: 'card-uros-lvl',
      artPrefix: 'uros-lvl',
      framePrefix: 'uros-l',
      buttonPrefix: 'uros-l',
      powerPrefix: 'uros-l',
      cardStyle: 'uros-ouroboros' as const,
      typeShape: 'ouroboros-ring' as const,
      classification: 'OUROBOROS SERPENT',
      element: 'EARTH' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 16, health: 112, power: 45 },
      lvl6: { attack: 79, health: 540, power: 100 },
      maxFrame: 'uros-l6-apex' as const,
      maxButton: 'uros-l6-crown' as const,
      maxPower: 'uros-l6-star' as const,
    },
    {
      prefix: 'card-somnia-lvl',
      artPrefix: 'somnia-lvl',
      framePrefix: 'somn-l',
      buttonPrefix: 'somn-l',
      powerPrefix: 'somn-l',
      cardStyle: 'somnia-dreamwarden' as const,
      typeShape: 'dreamcatcher' as const,
      classification: 'DREAMWARDEN OWL',
      element: 'LIGHT' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 17, health: 70, power: 46 },
      lvl6: { attack: 82, health: 342, power: 100 },
      maxFrame: 'somn-l6-apex' as const,
      maxButton: 'somn-l6-crown' as const,
      maxPower: 'somn-l6-star' as const,
    },
    {
      prefix: 'card-antlerjack-lvl',
      artPrefix: 'antlerjack-lvl',
      framePrefix: 'antl-l',
      buttonPrefix: 'antl-l',
      powerPrefix: 'antl-l',
      cardStyle: 'antlerjack-dustbowl' as const,
      typeShape: 'jackalope-horn' as const,
      classification: 'JACKALOPE OUTLAW',
      element: 'EARTH' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 22, health: 60, power: 47 },
      lvl6: { attack: 100, health: 288, power: 100 },
      maxFrame: 'antl-l6-apex' as const,
      maxButton: 'antl-l6-crown' as const,
      maxPower: 'antl-l6-star' as const,
    },
    {
      prefix: 'card-karkinos-lvl',
      artPrefix: 'karkinos-lvl',
      framePrefix: 'kark-l',
      buttonPrefix: 'kark-l',
      powerPrefix: 'kark-l',
      cardStyle: 'karkinos-bastion' as const,
      typeShape: 'crystal-claw' as const,
      classification: 'CRYSTAL BASTION CRAB',
      element: 'FROST' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 19, health: 122, power: 48 },
      lvl6: { attack: 91, health: 580, power: 100 },
      maxFrame: 'kark-l6-apex' as const,
      maxButton: 'kark-l6-crown' as const,
      maxPower: 'kark-l6-star' as const,
    },
    {
      prefix: 'card-lilithra-lvl',
      artPrefix: 'lilithra-lvl',
      framePrefix: 'lili-l',
      buttonPrefix: 'lili-l',
      powerPrefix: 'lili-l',
      cardStyle: 'lilithra-hexheart' as const,
      typeShape: 'hex-heart' as const,
      classification: 'HEXHEART SUCCUBUS',
      element: 'FIRE' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 23, health: 64, power: 49 },
      lvl6: { attack: 104, health: 314, power: 100 },
      maxFrame: 'lili-l6-apex' as const,
      maxButton: 'lili-l6-crown' as const,
      maxPower: 'lili-l6-star' as const,
    },
    {
      prefix: 'card-vexhold-lvl',
      artPrefix: 'vexhold-lvl',
      framePrefix: 'vexh-l',
      buttonPrefix: 'vexh-l',
      powerPrefix: 'vexh-l',
      cardStyle: 'vexhold-hollowplate' as const,
      typeShape: 'hollow-helm' as const,
      classification: 'HOLLOW REVENANT',
      element: 'DARK' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 20, health: 80, power: 50 },
      lvl6: { attack: 94, health: 394, power: 100 },
      maxFrame: 'vexh-l6-apex' as const,
      maxButton: 'vexh-l6-crown' as const,
      maxPower: 'vexh-l6-star' as const,
    },
    {
      prefix: 'card-zafira-lvl',
      artPrefix: 'zafira-lvl',
      framePrefix: 'zafi-l',
      buttonPrefix: 'zafi-l',
      powerPrefix: 'zafi-l',
      cardStyle: 'zafira-sirocco' as const,
      typeShape: 'djinn-lamp' as const,
      classification: 'SIROCCO DJINN',
      element: 'FIRE' as const,
      secondaryLv56: 'LIGHTNING' as const,
      lvl1: { attack: 21, health: 66, power: 51 },
      lvl6: { attack: 97, health: 316, power: 100 },
      maxFrame: 'zafi-l6-apex' as const,
      maxButton: 'zafi-l6-crown' as const,
      maxPower: 'zafi-l6-star' as const,
    },
    {
      prefix: 'card-elkarion-lvl',
      artPrefix: 'elkarion-lvl',
      framePrefix: 'elka-l',
      buttonPrefix: 'elka-l',
      powerPrefix: 'elka-l',
      cardStyle: 'elkarion-heartwood' as const,
      typeShape: 'heartwood-antler' as const,
      classification: 'HEARTWOOD STAG',
      element: 'EARTH' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 18, health: 126, power: 52 },
      lvl6: { attack: 85, health: 600, power: 100 },
      maxFrame: 'elka-l6-apex' as const,
      maxButton: 'elka-l6-crown' as const,
      maxPower: 'elka-l6-star' as const,
    },
    {
      prefix: 'card-bristleback-lvl',
      artPrefix: 'bristleback-lvl',
      framePrefix: 'bris-l',
      buttonPrefix: 'bris-l',
      powerPrefix: 'bris-l',
      cardStyle: 'bristleback-ironhide' as const,
      typeShape: 'boar-tusk' as const,
      classification: 'IRONHIDE WAR BOAR',
      element: 'EARTH' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 19, health: 118, power: 53 },
      lvl6: { attack: 91, health: 560, power: 100 },
      maxFrame: 'bris-l6-apex' as const,
      maxButton: 'bris-l6-crown' as const,
      maxPower: 'bris-l6-star' as const,
    },
    {
      prefix: 'card-noctua-lvl',
      artPrefix: 'noctua-lvl',
      framePrefix: 'noct-l',
      buttonPrefix: 'noct-l',
      powerPrefix: 'noct-l',
      cardStyle: 'noctua-moonmoth' as const,
      typeShape: 'lunar-moth' as const,
      classification: 'MOONMOTH MATRIARCH',
      element: 'DARK' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 18, health: 68, power: 54 },
      lvl6: { attack: 86, health: 332, power: 100 },
      maxFrame: 'noct-l6-apex' as const,
      maxButton: 'noct-l6-crown' as const,
      maxPower: 'noct-l6-star' as const,
    },
    {
      prefix: 'card-lokomar-lvl',
      artPrefix: 'lokomar-lvl',
      framePrefix: 'loko-l',
      buttonPrefix: 'loko-l',
      powerPrefix: 'loko-l',
      cardStyle: 'lokomar-steamforge' as const,
      typeShape: 'iron-boiler' as const,
      classification: 'IRONBOUND STEAM GOLEM',
      element: 'FIRE' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 20, health: 124, power: 55 },
      lvl6: { attack: 96, health: 580, power: 100 },
      maxFrame: 'loko-l6-apex' as const,
      maxButton: 'loko-l6-crown' as const,
      maxPower: 'loko-l6-star' as const,
    },
    {
      prefix: 'card-aerissa-lvl',
      artPrefix: 'aerissa-lvl',
      framePrefix: 'aeri-l',
      buttonPrefix: 'aeri-l',
      powerPrefix: 'aeri-l',
      cardStyle: 'aerissa-tempestalon' as const,
      typeShape: 'storm-talons' as const,
      classification: 'STORM HARPY',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 22, health: 62, power: 56 },
      lvl6: { attack: 103, health: 304, power: 100 },
      maxFrame: 'aeri-l6-apex' as const,
      maxButton: 'aeri-l6-crown' as const,
      maxPower: 'aeri-l6-star' as const,
    },
    {
      prefix: 'card-petriss-lvl',
      artPrefix: 'petriss-lvl',
      framePrefix: 'petr-l',
      buttonPrefix: 'petr-l',
      powerPrefix: 'petr-l',
      cardStyle: 'petriss-stonegaze' as const,
      typeShape: 'stonegaze-eye' as const,
      classification: 'STONE BASILISK',
      element: 'EARTH' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 17, health: 104, power: 57 },
      lvl6: { attack: 85, health: 504, power: 100 },
      maxFrame: 'petr-l6-apex' as const,
      maxButton: 'petr-l6-crown' as const,
      maxPower: 'petr-l6-star' as const,
    },
    {
      prefix: 'card-medusara-lvl',
      artPrefix: 'medusara-lvl',
      framePrefix: 'medu-l',
      buttonPrefix: 'medu-l',
      powerPrefix: 'medu-l',
      cardStyle: 'medusara-gorgon' as const,
      typeShape: 'serpent-lock' as const,
      classification: 'PETRIFYING GORGON',
      element: 'DARK' as const,
      secondaryLv56: 'POISON / DARK' as const,
      lvl1: { attack: 21, health: 72, power: 58 },
      lvl6: { attack: 99, health: 352, power: 100 },
      maxFrame: 'medu-l6-apex' as const,
      maxButton: 'medu-l6-crown' as const,
      maxPower: 'medu-l6-star' as const,
    },
    {
      prefix: 'card-khimara-lvl',
      artPrefix: 'khimara-lvl',
      framePrefix: 'khim-l',
      buttonPrefix: 'khim-l',
      powerPrefix: 'khim-l',
      cardStyle: 'khimara-triad' as const,
      typeShape: 'triad-fang' as const,
      classification: 'TRIAD CHIMERA',
      element: 'FIRE' as const,
      secondaryLv56: 'EARTH' as const,
      lvl1: { attack: 23, health: 88, power: 59 },
      lvl6: { attack: 107, health: 430, power: 100 },
      maxFrame: 'khim-l6-apex' as const,
      maxButton: 'khim-l6-crown' as const,
      maxPower: 'khim-l6-star' as const,
    },
    {
      prefix: 'card-alarion-lvl',
      artPrefix: 'alarion-lvl',
      framePrefix: 'alar-l',
      buttonPrefix: 'alar-l',
      powerPrefix: 'alar-l',
      cardStyle: 'alarion-stormmane' as const,
      typeShape: 'storm-feather' as const,
      classification: 'STORM PEGASUS',
      element: 'LIGHTNING' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 19, health: 96, power: 60 },
      lvl6: { attack: 91, health: 462, power: 100 },
      maxFrame: 'alar-l6-apex' as const,
      maxButton: 'alar-l6-crown' as const,
      maxPower: 'alar-l6-star' as const,
    },
    {
      prefix: 'card-vektis-lvl',
      artPrefix: 'vektis-lvl',
      framePrefix: 'vekt-l',
      buttonPrefix: 'vekt-l',
      powerPrefix: 'vekt-l',
      cardStyle: 'vektis-voidscythe' as const,
      typeShape: 'void-claw' as const,
      classification: 'VOID MANTIS',
      element: 'DARK' as const,
      secondaryLv56: 'LIGHTNING' as const,
      lvl1: { attack: 24, health: 60, power: 61 },
      lvl6: { attack: 109, health: 294, power: 100 },
      maxFrame: 'vekt-l6-apex' as const,
      maxButton: 'vekt-l6-crown' as const,
      maxPower: 'vekt-l6-star' as const,
    },
    {
      prefix: 'card-prismal-lvl',
      artPrefix: 'prismal-lvl',
      framePrefix: 'pris-l',
      buttonPrefix: 'pris-l',
      powerPrefix: 'pris-l',
      cardStyle: 'prismal-prism' as const,
      typeShape: 'prism-heart' as const,
      classification: 'LIVING PRISM',
      element: 'FROST' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 16, health: 108, power: 62 },
      lvl6: { attack: 79, health: 524, power: 100 },
      maxFrame: 'pris-l6-apex' as const,
      maxButton: 'pris-l6-crown' as const,
      maxPower: 'pris-l6-star' as const,
    },
    {
      prefix: 'card-nix-lvl',
      artPrefix: 'nix-lvl',
      framePrefix: 'nix-l',
      buttonPrefix: 'nix-l',
      powerPrefix: 'nix-l',
      cardStyle: 'nix-voidpanther' as const,
      typeShape: 'void-fang' as const,
      classification: 'VOID PANTHER',
      element: 'DARK' as const,
      secondaryLv56: 'FROST' as const,
      lvl1: { attack: 22, health: 64, power: 63 },
      lvl6: { attack: 103, health: 314, power: 100 },
      maxFrame: 'nix-l6-apex' as const,
      maxButton: 'nix-l6-crown' as const,
      maxPower: 'nix-l6-star' as const,
    },
    {
      prefix: 'card-borin-lvl',
      artPrefix: 'borin-lvl',
      framePrefix: 'bori-l',
      buttonPrefix: 'bori-l',
      powerPrefix: 'bori-l',
      cardStyle: 'borin-emberforge' as const,
      typeShape: 'forge-anvil' as const,
      classification: 'EMBERFORGE DWARF',
      element: 'FIRE' as const,
      secondaryLv56: 'LIGHTNING' as const,
      lvl1: { attack: 21, health: 94, power: 64 },
      lvl6: { attack: 99, health: 460, power: 100 },
      maxFrame: 'bori-l6-apex' as const,
      maxButton: 'bori-l6-crown' as const,
      maxPower: 'bori-l6-star' as const,
    },
    {
      prefix: 'card-aeliana-lvl',
      artPrefix: 'aeliana-lvl',
      framePrefix: 'aeli-l',
      buttonPrefix: 'aeli-l',
      powerPrefix: 'aeli-l',
      cardStyle: 'aeliana-thornwood' as const,
      typeShape: 'thorn-bow' as const,
      classification: 'THORNWOOD ELF RANGER',
      element: 'EARTH' as const,
      secondaryLv56: 'LIGHT' as const,
      lvl1: { attack: 20, health: 66, power: 65 },
      lvl6: { attack: 95, health: 324, power: 100 },
      maxFrame: 'aeli-l6-apex' as const,
      maxButton: 'aeli-l6-crown' as const,
      maxPower: 'aeli-l6-star' as const,
    },
    {
      prefix: 'card-malachar-lvl',
      artPrefix: 'malachar-lvl',
      framePrefix: 'malc-l',
      buttonPrefix: 'malc-l',
      powerPrefix: 'malc-l',
      cardStyle: 'malachar-hexblood' as const,
      typeShape: 'hexblood-sigil' as const,
      classification: 'HEXBLOOD WARLOCK',
      element: 'DARK' as const,
      secondaryLv56: 'FIRE' as const,
      lvl1: { attack: 19, health: 70, power: 66 },
      lvl6: { attack: 91, health: 342, power: 100 },
      maxFrame: 'malc-l6-apex' as const,
      maxButton: 'malc-l6-crown' as const,
      maxPower: 'malc-l6-star' as const,
    },
    {
      prefix: 'card-ignissa-lvl',
      artPrefix: 'ignissa-lvl',
      framePrefix: 'igni-l',
      buttonPrefix: 'igni-l',
      powerPrefix: 'igni-l',
      cardStyle: 'ignissa-magmaheart' as const,
      typeShape: 'magma-core' as const,
      classification: 'MAGMA ELEMENTAL',
      element: 'FIRE' as const,
      secondaryLv56: 'DARK' as const,
      lvl1: { attack: 23, health: 86, power: 67 },
      lvl6: { attack: 107, health: 418, power: 100 },
      maxFrame: 'igni-l6-apex' as const,
      maxButton: 'igni-l6-crown' as const,
      maxPower: 'igni-l6-star' as const,
    },
  ];

  assert.equal(SEED_CARDS.length, 456 + SEED_SPELL_CARDS.length);

  // All 67 evolution characters must have distinct Lv 1 starting power values (1..67)
  const lv1Powers = new Set(kits.map((k) => k.lvl1.power));
  assert.equal(lv1Powers.size, 67);

  for (const kit of kits) {
    const frames = CARD_FRAME_OPTIONS.filter((f) => f.id.startsWith(kit.framePrefix));
    assert.equal(frames.length, 6);

    const buttons = CREST_BUTTON_OPTIONS.filter((b) => b.id.startsWith(kit.buttonPrefix));
    assert.equal(buttons.length, 6);

    const powers = POWER_STYLE_OPTIONS.filter((p) => p.id.startsWith(kit.powerPrefix));
    assert.equal(powers.length, 6);
    assert.equal(new Set(powers.map((p) => p.shapeVariant)).size, 6);

    assert.ok(CARD_STYLE_OPTIONS.some((s) => s.id === kit.cardStyle));
    assert.ok(TYPE_SHAPE_OPTIONS.some((t) => t.id === kit.typeShape));

    const maxArtKey = `${kit.artPrefix}6` as keyof typeof BUNDLED_CARD_ART;
    const customBuilt = validateAndBuildCustomCard({
      name: `${kit.classification} CUSTOM`,
      classification: kit.classification,
      element: kit.element,
      secondaryElement: kit.secondaryLv56,
      power: kit.lvl6.power,
      attack: kit.lvl6.attack,
      health: kit.lvl6.health,
      rarity: 'LEGENDARY',
      effectText: '',
      allowEmptyEffect: true,
      cardFrame: kit.maxFrame,
      cardStyle: kit.cardStyle,
      crestButton: kit.maxButton,
      powerStyle: kit.maxPower,
      typeShape: kit.typeShape,
      artKey: maxArtKey,
      sockets: ['armor', 'crit', 'haste'],
    });
    assert.equal(customBuilt.valid, true);
    assert.equal(customBuilt.sanitized?.cardFrame, kit.maxFrame);
    assert.equal(customBuilt.sanitized?.cardStyle, kit.cardStyle);
    assert.equal(customBuilt.sanitized?.crestButton, kit.maxButton);
    assert.equal(customBuilt.sanitized?.powerStyle, kit.maxPower);
    assert.equal(customBuilt.sanitized?.typeShape, kit.typeShape);
    assert.equal(customBuilt.sanitized?.artKey, maxArtKey);
    assert.equal(customBuilt.sanitized?.secondaryElement, kit.secondaryLv56);

    const seeds = SEED_CARDS.filter((c) => c.id.startsWith(kit.prefix));
    assert.equal(seeds.length, 6);
    assert.equal(seeds[0].attack, kit.lvl1.attack);
    assert.equal(seeds[0].health, kit.lvl1.health);
    assert.equal(seeds[0].power, kit.lvl1.power);
    assert.equal(seeds[5].attack, kit.lvl6.attack);
    assert.equal(seeds[5].health, kit.lvl6.health);
    assert.equal(seeds[5].power, kit.lvl6.power);

    // Every level 1..6 must have its own unique portrait key and distinct bundled image path
    const uniqueArts = new Set(seeds.map((s) => s.artKey));
    assert.equal(uniqueArts.size, 6);
    const uniqueBundledUrls = new Set(seeds.map((s) => BUNDLED_CARD_ART[s.artKey]));
    assert.equal(uniqueBundledUrls.size, 6);

    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      const expectedArt = `${kit.artPrefix}${i + 1}` as keyof typeof BUNDLED_CARD_ART;
      assert.equal(seed.artKey, expectedArt);
      assert.ok(BUNDLED_CARD_ART[expectedArt]);
      assert.equal(seed.classification, kit.classification);
      assert.equal(seed.element, kit.element);
      assert.equal(seed.cardStyle, kit.cardStyle);
      assert.equal(seed.typeShape, kit.typeShape);
      if (seed.id === 'card-terrabane-lvl1') {
        assert.equal(seed.effectText, 'Draw : 1 Card\nTransform : LVL 2 (Survive 2 Turns)');
      } else if (seed.id === 'card-terrabane-lvl2') {
        assert.equal(seed.effectText, 'Draw : 1 Card\nFury : +20% Attack Surge');
      } else if (kit.prefix === 'card-terrabane-lvl') {
        assert.equal(seed.effectText, 'Draw : 1 Card');
      } else if (seed.id === 'card-malakor-lvl1') {
        assert.equal(seed.effectText, 'Field Drag : 1 Drag / Turn');
      } else if (seed.id === 'card-malakor-lvl2') {
        assert.equal(seed.effectText, 'Field Drag : 2 Drags / Turn');
      } else if (seed.id === 'card-malakor-lvl3') {
        assert.equal(seed.effectText, 'Field Drag : 3 Drags / Turn');
      } else {
        assert.equal(seed.effectText, '');
      }
      assert.equal(Number.isInteger(seed.attack), true);
      assert.equal(Number.isInteger(seed.health), true);
      assert.equal(Number.isInteger(seed.power), true);
      if (i < 4) {
        assert.equal(seed.secondaryElement, undefined);
      } else {
        assert.equal(seed.secondaryElement, kit.secondaryLv56);
      }
      if (i > 0) {
        assert.ok(seed.attack > seeds[i - 1].attack);
        assert.ok(seed.health > seeds[i - 1].health);
        assert.ok(seed.power > seeds[i - 1].power);
      }
    }
  }
});

test('resetAllCharactersAndApplyCrimsonhornExample clears all other cards and equips Crimsonhorn Lv5 Extract Y Fire/Burn showcase', () => {
  const dirtyCards = SEED_CARDS.map((card) => ({
    ...card,
    effectText: 'Legacy Effect',
    summonArt: 'void-storm' as const,
    wheelShape: 'diamond' as const,
  }));

  const reset = resetAllCharactersAndApplyCrimsonhornExample(dirtyCards);
  assert.equal(reset.length, SEED_CARDS.length);

  const crimson = reset.find((c) => c.id === 'card-crimsonhorn-lvl5');
  assert.ok(crimson, 'Crimsonhorn Lv5 must exist in seed deck');
  assert.equal(crimson.wheelShape, 'octagon');
  assert.equal(crimson.summonArt, 'crimson-forge');
  assert.equal(crimson.attackArt, 'flame-slash');
  assert.ok(crimson.effectSlots?.some((s) => s.enabled && s.effectId === 'burn' && s.value === 85));
  assert.ok(crimson.effectText.includes('Burn'));
  assert.equal(crimson.effectRuleMeta?.statusDurationTurns, 3);

  const ignissa = reset.find((c) => c.id === 'card-ignissa-lvl6');
  assert.ok(ignissa);
  assert.equal(ignissa.effectText, '');
  assert.equal(ignissa.effectSlots, undefined);
  assert.equal(ignissa.summonArt, undefined);

  const directExample = applyCrimsonhornLv5ExtractYExample(stripEffectsFromCard(ignissa));
  assert.equal(directExample.summonArt, 'crimson-forge');
});

test('DEFAULT_SETTINGS and sanitizeSettings preserve valid scrollWheelShape options', () => {
  assert.equal(DEFAULT_SETTINGS.scrollWheelShape, 'octagon');
  assert.equal(sanitizeSettings({ scrollWheelShape: 'diamond' }).scrollWheelShape, 'diamond');
  assert.equal(sanitizeSettings({ scrollWheelShape: 'shield' }).scrollWheelShape, 'shield');
  assert.equal(sanitizeSettings({ scrollWheelShape: 'invalid-shape' }).scrollWheelShape, 'octagon');
});

test('DEFAULT_SETTINGS and sanitizeSettings correctly handle heroesNeverDie and heroesNeverDieScope', () => {
  assert.equal(DEFAULT_SETTINGS.heroesNeverDie, false);
  assert.equal(DEFAULT_SETTINGS.heroesNeverDieScope, 'player');

  const sanitizedTrue = sanitizeSettings({
    heroesNeverDie: true,
    heroesNeverDieScope: 'both',
  });
  assert.equal(sanitizedTrue.heroesNeverDie, true);
  assert.equal(sanitizedTrue.heroesNeverDieScope, 'both');

  const sanitizedFallback = sanitizeSettings({
    heroesNeverDie: false,
    heroesNeverDieScope: 'invalid' as any,
  });
  assert.equal(sanitizedFallback.heroesNeverDie, false);
  assert.equal(sanitizedFallback.heroesNeverDieScope, 'player');
});

test('cardHasAnyEffects detects active effects and stripEffectsFromCard clears them while preserving Terrabane attackSequence', () => {
  const terrabane = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const crimson = applyCrimsonhornLv5ExtractYExample(
    SEED_CARDS.find((c) => c.id === 'card-crimsonhorn-lvl5')!
  );
  assert.equal(cardHasAnyEffects(crimson), true);
  assert.equal(cardHasAnyEffects(terrabane), true);

  const terrabaneWithEffect = {
    ...terrabane,
    summonArt: 'crimson-forge' as const,
    effectText: 'Custom volcanic effect',
  };
  assert.equal(cardHasAnyEffects(terrabaneWithEffect), true);
  const stripped = stripEffectsFromCard(terrabaneWithEffect);
  assert.equal(cardHasAnyEffects(stripped), false);
  assert.equal(stripped.attackSequence, 'terrabane-lvl1-xxv-breakout-strike');
  assert.equal(stripped.abilitySequence, 'terrabane-ability-draw');
});

test('sanitizeDeletedItems validates archived deleted effect entries alongside cards and forge presets', () => {
  const result = sanitizeDeletedItems([
    {
      id: 'del-eff-1',
      deletedAt: 1700000000000,
      kind: 'effect',
      title: 'All Card & Battlefield Effects',
      summary: 'Removed effects from 1 card.',
      scope: 'all-effects',
      cardSnapshots: [SEED_CARDS[0]],
    },
    {
      id: 'bad-eff',
      deletedAt: 1700000000000,
      kind: 'effect',
      title: 'Invalid scope',
      summary: 'Missing valid scope',
      scope: 'unknown-scope',
    },
  ]);

  assert.equal(result.length, 1);
  assert.equal(result[0].kind, 'effect');
  if (result[0].kind === 'effect') {
    assert.equal(result[0].scope, 'all-effects');
    assert.equal(result[0].cardSnapshots?.length, 1);
  }
});

test('Evolution Pack rules: LVL 1 unlocks LVL 1..6 pack, LVL 2-6 are blocked from standalone decks', () => {
  const terrabaneLv1 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const terrabaneLv2 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl2')!;
  const terrabaneLv6 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl6')!;

  assert.equal(isEvolutionLockedTier(terrabaneLv1), false);
  assert.equal(isEvolutionLockedTier(terrabaneLv2), true);
  assert.equal(isEvolutionLockedTier(terrabaneLv6), true);

  const pack = getEvolutionPackCards(terrabaneLv1, SEED_CARDS);
  assert.equal(pack.length, 6);
  assert.deepEqual(
    pack.map((c) => c.id),
    [
      'card-terrabane-lvl1',
      'card-terrabane-lvl2',
      'card-terrabane-lvl3',
      'card-terrabane-lvl4',
      'card-terrabane-lvl5',
      'card-terrabane-lvl6',
    ]
  );
  assert.equal(getDefaultNextEvolutionCard(terrabaneLv1, SEED_CARDS)?.id, 'card-terrabane-lvl2');

  const sanitized = sanitizeBattleDecksState(
    {
      activeDeckId: 'deck-1',
      decks: [
        {
          id: 'deck-1',
          name: 'Test Deck',
          leadHeroId: 'card-terrabane-lvl2',
          cardIds: ['card-terrabane-lvl1', 'card-terrabane-lvl2', 'card-terrabane-lvl4'],
        },
      ],
    },
    SEED_CARDS
  );
  assert.ok(sanitized);
  assert.equal(sanitized.decks[0].cardIds.includes('card-terrabane-lvl1'), true);
  assert.equal(sanitized.decks[0].cardIds.includes('card-terrabane-lvl2'), false);
  assert.equal(sanitized.decks[0].cardIds.includes('card-terrabane-lvl4'), false);
  assert.notEqual(sanitized.decks[0].leadHeroId, 'card-terrabane-lvl2');

  const t1Slots = getCardWheelSlots(terrabaneLv1);
  assert.equal(t1Slots[2].effectId, 'transform');
  assert.equal(getSlotRequiredTurns(t1Slots[2]), 2);
  assert.equal(isWheelSlotUnlocked(t1Slots[2], 0), false);
  assert.equal(isWheelSlotUnlocked(t1Slots[2], 1), false);
  assert.equal(isWheelSlotUnlocked(t1Slots[2], 2), true);
  assert.equal(stepNonEmptyWheelSlot(t1Slots, 1, 1, 1), 0); // skips locked slot 3 on turn 2
  assert.equal(stepNonEmptyWheelSlot(t1Slots, 1, 1, 2), 2); // reaches unlocked slot 3 on turn 3
});

test('Terrabane LVL 1 preserves Slot 1 Strike, Slot 2 Draw 1 Card, and Slot 3 Transform while stripping legacy template fields', () => {
  const terrabaneLv1 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const slots = getCardWheelSlots(terrabaneLv1);
  assert.equal(slots[0].effectId, 'strike');
  assert.equal(slots[1].effectId, 'draw');
  assert.equal(slots[1].value, 1);
  assert.equal(slots[2].effectId, 'transform');
  assert.equal(slots[2].targetCardId, 'card-terrabane-lvl2');
  assert.equal(slots[2].requiredTurns, 2);

  // Mock localStorage to verify loadPersistedCards restores missing Draw/Transform and strips legacy templates
  const store = new Map<string, string>();
  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(k: string) {
      return store.get(k) ?? null;
    },
    key(i: number) {
      return Array.from(store.keys())[i] ?? null;
    },
    removeItem(k: string) {
      store.delete(k);
    },
    setItem(k: string, v: string) {
      store.set(k, v);
    },
  };

  try {
    const staleTerrabane = {
      ...terrabaneLv1,
      effectTrigger: 'legacy-beam',
      effectArtByWheel: { draw: 'life-fountain' },
      effectArtByMode: { ability: 'ember-spark' },
      effectSlots: [
        { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
        { slotNumber: 2, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 3, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
      ],
    };
    savePersistedCards([staleTerrabane as unknown as typeof terrabaneLv1]);
    const loaded = loadPersistedCards();
    const migrated = loaded.find((c) => c.id === 'card-terrabane-lvl1')!;
    assert.ok(migrated);
    assert.equal(migrated.effectTrigger, undefined);
    assert.equal(migrated.effectArtByWheel, undefined);
    assert.equal(migrated.effectArtByMode, undefined);
    const migratedSlots = getCardWheelSlots(migrated);
    assert.equal(migratedSlots[1].effectId, 'draw');
    assert.equal(migratedSlots[1].value, 1);
    assert.equal(migratedSlots[2].effectId, 'transform');
    assert.equal(migratedSlots[2].requiredTurns, 2);

    const lv2Seed = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl2')!;
    const lv2Slots = getCardWheelSlots(lv2Seed);
    assert.equal(lv2Slots[2].effectId, 'fury');
    assert.equal(lv2Slots[2].value, 20);
    assert.equal(lv2Slots[2].enabled, true);
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});

test('muxSingleWebpFramesToAnimatedWebp packs VP8L alpha frames into valid RIFF VP8X/ANIM/ANMF container', () => {
  const makeMinimalSingleWebp = (fourcc: 'VP8L' | 'VP8 ', payloadBytes: number[]): Uint8Array => {
    const paddedLen = payloadBytes.length + (payloadBytes.length & 1);
    const totalRiffPayload = 4 + 8 + paddedLen;
    const buf = new Uint8Array(8 + totalRiffPayload);
    buf.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
    buf[4] = totalRiffPayload & 0xff;
    buf[5] = (totalRiffPayload >> 8) & 0xff;
    buf[6] = (totalRiffPayload >> 16) & 0xff;
    buf[7] = (totalRiffPayload >> 24) & 0xff;
    buf.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
    for (let i = 0; i < 4; i++) buf[12 + i] = fourcc.charCodeAt(i);
    buf[16] = payloadBytes.length & 0xff;
    buf[17] = (payloadBytes.length >> 8) & 0xff;
    buf[18] = (payloadBytes.length >> 16) & 0xff;
    buf[19] = (payloadBytes.length >> 24) & 0xff;
    buf.set(payloadBytes, 20);
    return buf;
  };

  const frame1 = makeMinimalSingleWebp('VP8L', [0x2f, 0x00, 0x00, 0x00, 0x10]);
  const frame2 = makeMinimalSingleWebp('VP8L', [0x2f, 0x00, 0x00, 0x00, 0x20, 0x30]);

  const extracted1 = extractWebpFrameSubchunks(frame1);
  assert.equal(extracted1.chunks.length, 1);
  assert.equal(extracted1.hasAlpha, true);

  const animated = muxSingleWebpFramesToAnimatedWebp({
    width: 64,
    height: 64,
    frameWebpPayloads: [frame1, frame2],
    frameDurationMs: 50,
    loopCount: 0,
  });

  assert.ok(animated);
  assert.equal(String.fromCharCode(...animated.subarray(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...animated.subarray(8, 12)), 'WEBP');
  assert.equal(String.fromCharCode(...animated.subarray(12, 16)), 'VP8X');
  assert.equal(animated[20], 0x12); // Alpha (0x10) | Animation (0x02)
  assert.equal(String.fromCharCode(...animated.subarray(30, 34)), 'ANIM');
  assert.equal(String.fromCharCode(...animated.subarray(44, 48)), 'ANMF');
});

test('DEFAULT_OPTIONS_SECTIONS_OPEN collapses every options panel by default, migrates previously open panels, and honors global default settings', () => {
  for (const key of [
    'store-all-data',
    'cloud-sync',
    'sound',
    'hand-card-hover',
    'battle-field-sizes',
    'hero-adjust',
    'card-preview-timing',
    'fade-options',
    'speed-draw-card',
    'ai-control-speed',
    'battle-start-intro',
    'summon-grow',
    'explain-banner',
    'card-display',
    'scroll-wheel',
    'testing',
    'admin',
  ]) {
    assert.equal(DEFAULT_OPTIONS_SECTIONS_OPEN[key], false, `Expected ${key} default collapsed`);
  }

  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  const mem = new Map<string, string>();
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return mem.size;
    },
    clear() {
      mem.clear();
    },
    getItem(k: string) {
      return mem.has(k) ? mem.get(k)! : null;
    },
    key(i: number) {
      return Array.from(mem.keys())[i] ?? null;
    },
    removeItem(k: string) {
      mem.delete(k);
    },
    setItem(k: string, v: string) {
      mem.set(k, String(v));
    },
  };

  try {
    // Simulate legacy saved settings where options were open and V3 flag is absent
    savePersistedSettings({
      ...DEFAULT_SETTINGS,
      optionsSectionsOpen: {
        sound: true,
        'fade-options': true,
        'speed-draw-card': true,
        'ai-control-speed': true,
      },
    });
    const migrated = loadPersistedSettings();
    assert.equal(migrated.optionsSectionsOpen.sound, false);
    assert.equal(migrated.optionsSectionsOpen['fade-options'], false);
    assert.equal(migrated.optionsSectionsOpen['cloud-sync'], false);
    assert.equal(migrated.optionsSectionsOpen['store-all-data'], false);
    assert.equal(mem.get(STORAGE_KEYS.OPTIONS_SECTIONS_OPEN_V3), '1');

    // Subsequent user expansion stays respected after V3 migration
    savePersistedSettings({
      ...migrated,
      optionsSectionsOpen: {
        ...migrated.optionsSectionsOpen,
        'fade-options': true,
      },
    });
    const afterUserExpand = loadPersistedSettings();
    assert.equal(afterUserExpand.optionsSectionsOpen['fade-options'], true);

    // Global defaults override factory defaults when no per-user settings exist
    mem.delete(STORAGE_KEYS.SETTINGS);
    saveLocalGlobalDefaultSettings({
      ...DEFAULT_SETTINGS,
      soundVolume: 35,
      allCardsCostOnePower: true,
    });
    const effective = getEffectiveDefaultSettings();
    assert.equal(effective.soundVolume, 35);
    assert.equal(effective.allCardsCostOnePower, true);
    assert.equal(effective.optionsSectionsOpen.sound, false);
    const freshLoad = loadPersistedSettings();
    assert.equal(freshLoad.soundVolume, 35);
    assert.equal(freshLoad.allCardsCostOnePower, true);
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});

test('sanitizeBattleDecksState and loadPersistedBattleDecks persist enemyDecks while stripping locked LVL 2-6 tiers', () => {
  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  const mem = new Map<string, string>();
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return mem.size;
    },
    clear() {
      mem.clear();
    },
    getItem(k: string) {
      return mem.has(k) ? mem.get(k)! : null;
    },
    key(i: number) {
      return Array.from(mem.keys())[i] ?? null;
    },
    removeItem(k: string) {
      mem.delete(k);
    },
    setItem(k: string, v: string) {
      mem.set(k, String(v));
    },
  };

  try {
    const initial = loadPersistedBattleDecks(SEED_CARDS, 'card-terrabane-lvl1');
    assert.ok(initial.enemyDecks && initial.enemyDecks.length >= 1);
    assert.equal(initial.enemyEquippedIndex, 0);

    const sanitized = sanitizeBattleDecksState(
      {
        decks: [{ name: 'PLAYER ONE', leadHeroId: 'card-terrabane-lvl1', cardIds: ['card-frostveil-lvl1'] }],
        equippedIndex: 0,
        enemyDecks: [
          {
            name: 'CUSTOM BOSS SQUAD',
            leadHeroId: 'card-malakor-lvl4',
            cardIds: ['card-crimsonhorn-lvl1', 'card-terrabane-lvl3', 'card-emberfang-lvl1'],
          },
        ],
        enemyEquippedIndex: 0,
      },
      SEED_CARDS
    );
    assert.ok(sanitized);
    assert.ok(sanitized.enemyDecks && sanitized.enemyDecks.length === 1);
    assert.equal(sanitized.enemyDecks![0].name, 'CUSTOM BOSS SQUAD');
    // Standalone LVL 4 hero demotes to LVL 1; LVL 3 deck card is stripped
    assert.equal(sanitized.enemyDecks![0].leadHeroId, 'card-malakor-lvl1');
    assert.deepEqual(sanitized.enemyDecks![0].cardIds, ['card-crimsonhorn-lvl1', 'card-emberfang-lvl1']);

    savePersistedBattleDecks(sanitized);
    const reloaded = loadPersistedBattleDecks(SEED_CARDS);
    assert.equal(reloaded.enemyDecks?.[0]?.name, 'CUSTOM BOSS SQUAD');
    assert.equal(reloaded.enemyDecks?.[0]?.leadHeroId, 'card-malakor-lvl1');
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});

test('CharacterAbilityPreset auto-save, named save, apply, sanitize, built-in protection, and TERRABANE_POWERS_SYNC_V2 restoration', () => {
  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  const mem = new Map<string, string>();
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return mem.size;
    },
    clear() {
      mem.clear();
    },
    getItem(k: string) {
      return mem.has(k) ? mem.get(k)! : null;
    },
    key(i: number) {
      return Array.from(mem.keys())[i] ?? null;
    },
    removeItem(k: string) {
      mem.delete(k);
    },
    setItem(k: string, v: string) {
      mem.set(k, String(v));
    },
  };

  try {
    // 1. Built-in presets always include Terrabane LVL 1 (Draw + Transform) & LVL 2 (Draw + Fury 20%)
    const initialPresets = loadCharacterAbilityPresets();
    const tb1Builtin = initialPresets.find((p) => p.id === 'preset-builtin-terrabane-lvl1');
    const tb2Builtin = initialPresets.find((p) => p.id === 'preset-builtin-terrabane-lvl2');
    assert.ok(tb1Builtin?.isBuiltIn);
    assert.equal(tb1Builtin?.effectSlots[1]?.effectId, 'draw');
    assert.equal(tb1Builtin?.effectSlots[2]?.effectId, 'transform');
    assert.equal(tb1Builtin?.effectSlots[2]?.targetCardId, 'card-terrabane-lvl2');
    assert.ok(tb2Builtin?.isBuiltIn);
    assert.equal(tb2Builtin?.effectSlots[1]?.effectId, 'draw');
    assert.equal(tb2Builtin?.effectSlots[2]?.effectId, 'fury');
    assert.equal(tb2Builtin?.effectSlots[2]?.value, 20);

    // Deleting a built-in preset is a safe no-op
    const afterAttemptBuiltInDelete = deleteCharacterAbilityPreset('preset-builtin-terrabane-lvl1');
    assert.ok(afterAttemptBuiltInDelete.some((p) => p.id === 'preset-builtin-terrabane-lvl1'));

    // 2. Auto-save & Named save round-trip + apply to another card
    const terrabaneLv2 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl2')!;
    const customizedLv2 = {
      ...terrabaneLv2,
      effectSlots: getCardWheelSlots(terrabaneLv2).map((s) =>
        s.slotNumber === 3 ? { ...s, value: 45 } : s
      ),
    };
    const afterAuto = upsertAutoSavedCharacterPreset(customizedLv2);
    const autoSaved = afterAuto.find((p) => p.id === `preset-auto-${terrabaneLv2.id}`);
    assert.ok(autoSaved);
    assert.equal(autoSaved?.isAutoSaved, true);
    assert.equal(autoSaved?.effectSlots[2]?.value, 45);

    const afterNamed = saveNamedCharacterAbilityPreset('Terrabane Surge 45', customizedLv2);
    const named = afterNamed.find((p) => p.name === 'Terrabane Surge 45');
    assert.ok(named);
    assert.equal(named?.isAutoSaved, false);

    const targetCard = SEED_CARDS.find((c) => c.id === 'card-frostveil-lvl1')!;
    const applied = applyCharacterAbilityPresetToCard(targetCard, named!);
    assert.equal(getCardWheelSlots(applied)[2]?.effectId, 'fury');
    assert.equal(getCardWheelSlots(applied)[2]?.value, 45);
    assert.match(applied.effectText, /Fury/);

    // Delete user preset works cleanly
    const afterDeleteNamed = deleteCharacterAbilityPreset(named!.id);
    assert.equal(afterDeleteNamed.some((p) => p.id === named!.id), false);

    // 3. sanitizeCharacterAbilityPresets strips forged built-in or malformed items
    const sanitized = sanitizeCharacterAbilityPresets([
      null,
      { id: '', name: 'bad', cardId: 'x', effectSlots: [] },
      { ...tb1Builtin, isBuiltIn: true },
      named,
    ]);
    assert.equal(sanitized.length, 1);
    assert.equal(sanitized[0]?.name, 'Terrabane Surge 45');

    // 4. TERRABANE_POWERS_SYNC_V2 safeguards Terrabane LVL 1 & LVL 2 empty slots in loadPersistedCards
    const strippedLv1 = {
      ...SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!,
      effectSlots: [
        { slotNumber: 1 as const, effectId: 'strike' as const, enabled: true, durationMs: 1500 },
        { slotNumber: 2 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 3 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 4 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 5 as const, effectId: null, enabled: false, durationMs: 1500 },
      ],
      abilitySequence: undefined,
    };
    const strippedLv2 = {
      ...terrabaneLv2,
      effectSlots: [
        { slotNumber: 1 as const, effectId: 'strike' as const, enabled: true, durationMs: 1500 },
        { slotNumber: 2 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 3 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 4 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 5 as const, effectId: null, enabled: false, durationMs: 1500 },
      ],
      abilitySequence: undefined,
    };
    mem.delete(STORAGE_KEYS.TERRABANE_POWERS_SYNC_V2);
    savePersistedCards([strippedLv1, strippedLv2]);
    const syncedCards = loadPersistedCards();
    const syncedLv1 = syncedCards.find((c) => c.id === 'card-terrabane-lvl1')!;
    const syncedLv2 = syncedCards.find((c) => c.id === 'card-terrabane-lvl2')!;
    assert.equal(getCardWheelSlots(syncedLv1)[1]?.effectId, 'draw');
    assert.equal(getCardWheelSlots(syncedLv1)[2]?.effectId, 'transform');
    assert.equal(getCardWheelSlots(syncedLv1)[2]?.targetCardId, 'card-terrabane-lvl2');
    assert.equal(syncedLv1.abilitySequence, 'terrabane-ability-draw');
    assert.equal(getCardWheelSlots(syncedLv2)[1]?.effectId, 'draw');
    assert.equal(getCardWheelSlots(syncedLv2)[2]?.effectId, 'fury');
    assert.equal(getCardWheelSlots(syncedLv2)[2]?.value, 20);
    assert.equal(mem.get(STORAGE_KEYS.TERRABANE_POWERS_SYNC_V2), '1');
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});

test('sanitizeBattleDecksState preserves LVL 2-6 cards when testMode is enabled and loadPersistedCards migrates Terrabane LVL 2 to Extract Z', () => {
  const sanitizedTestDeck = sanitizeBattleDecksState(
    {
      equippedIndex: 0,
      decks: [
        {
          name: 'LVL TESTER',
          leadHeroId: 'card-terrabane-lvl2',
          cardIds: ['card-terrabane-lvl2', 'card-terrabane-lvl5', 'card-malakor-lvl3'],
          testMode: true,
        },
        {
          name: 'STANDARD DECK',
          leadHeroId: 'card-terrabane-lvl2',
          cardIds: ['card-terrabane-lvl1', 'card-terrabane-lvl5'],
          testMode: false,
        },
      ],
      enemyDecks: [
        {
          name: 'FOE TEST',
          leadHeroId: 'card-malakor-lvl6',
          cardIds: ['card-malakor-lvl4', 'card-terrabane-lvl2'],
          testMode: true,
        },
      ],
      enemyEquippedIndex: 0,
    },
    SEED_CARDS
  );

  assert.ok(sanitizedTestDeck);
  assert.equal(sanitizedTestDeck.decks[0].testMode, true);
  assert.equal(sanitizedTestDeck.decks[0].leadHeroId, 'card-terrabane-lvl2');
  assert.deepEqual(sanitizedTestDeck.decks[0].cardIds, [
    'card-terrabane-lvl2',
    'card-terrabane-lvl5',
    'card-malakor-lvl3',
  ]);
  assert.equal(sanitizedTestDeck.decks[1].testMode, undefined);
  assert.equal(sanitizedTestDeck.decks[1].leadHeroId, 'card-terrabane-lvl1');
  assert.deepEqual(sanitizedTestDeck.decks[1].cardIds, ['card-terrabane-lvl1']);
  assert.equal(sanitizedTestDeck.enemyDecks?.[0].testMode, true);
  assert.equal(sanitizedTestDeck.enemyDecks?.[0].leadHeroId, 'card-malakor-lvl6');
  assert.deepEqual(sanitizedTestDeck.enemyDecks?.[0].cardIds, ['card-malakor-lvl4', 'card-terrabane-lvl2']);

  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  const mem = new Map<string, string>();
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return mem.size;
    },
    clear() {
      mem.clear();
    },
    getItem(k: string) {
      return mem.has(k) ? mem.get(k)! : null;
    },
    key(i: number) {
      return Array.from(mem.keys())[i] ?? null;
    },
    removeItem(k: string) {
      mem.delete(k);
    },
    setItem(k: string, v: string) {
      mem.set(k, String(v));
    },
  };

  try {
    const staleLv2 = {
      ...SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl2')!,
      attackSequence: 'terrabane-lvl2-monolith-quake' as const,
      abilitySequence: undefined,
    };
    const staleLv3 = {
      ...SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl3')!,
      attackSequence: 'terrabane-hammer-strike' as const,
    };
    const staleLv4 = {
      ...SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl4')!,
      attackSequence: 'terrabane-hammer-strike' as const,
      attackBreakoutShowLocation: undefined,
    };
    savePersistedCards([staleLv2, staleLv3, staleLv4]);
    const loaded = loadPersistedCards();
    const migratedLv2 = loaded.find((c) => c.id === 'card-terrabane-lvl2')!;
    const migratedLv3 = loaded.find((c) => c.id === 'card-terrabane-lvl3')!;
    const migratedLv4 = loaded.find((c) => c.id === 'card-terrabane-lvl4')!;
    assert.equal(migratedLv2.attackSequence, 'terrabane-hammer-strike');
    assert.equal(migratedLv2.abilitySequence, 'terrabane-ability-draw');
    assert.equal(migratedLv3.attackSequence, 'terrabane-extract-z1-strike');
    assert.equal(migratedLv4.attackSequence, 'terrabane-extract-z2-strike');
    assert.equal(migratedLv4.attackBreakoutShowLocation, true);
    assert.equal(mem.get(STORAGE_KEYS.TERRABANE_LVL2_EXTRACT_Z_V1), '1');
    assert.equal(mem.get(STORAGE_KEYS.TERRABANE_LVL3_EXTRACT_Z1_V1), '1');
    assert.equal(mem.get(STORAGE_KEYS.TERRABANE_LVL4_EXTRACT_Z2_V1), '1');

    const lvl4Preset = BUILTIN_CHARACTER_ABILITY_PRESETS.find((p) => p.cardId === 'card-terrabane-lvl4')!;
    assert.ok(lvl4Preset);
    assert.equal(lvl4Preset.attackSequence, 'terrabane-extract-z2-strike');
    assert.equal(lvl4Preset.attackBreakoutShowLocation, true);
    const applied = applyCharacterAbilityPresetToCard(
      { ...migratedLv4, attackBreakoutShowLocation: false },
      lvl4Preset
    );
    assert.equal(applied.attackBreakoutShowLocation, true);
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});

test('Malakor LVL 1-3 Field Drag ability values, adjustable drag counts, and persistence migration work cleanly', () => {
  const m1 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;
  const m2 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl2')!;
  const m3 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl3')!;
  const m4 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl4')!;
  assert.equal(getCardDragsPerTurn(m1), 1);
  assert.equal(getCardDragsPerTurn(m2), 2);
  assert.equal(getCardDragsPerTurn(m3), 3);
  assert.equal(getCardDragsPerTurn(m4), 0);

  const tweakedMalakor = {
    ...m1,
    effectSlots: m1.effectSlots!.map((s) => (s.slotNumber === 2 ? { ...s, value: 5 } : s)),
  };
  assert.equal(getCardDragsPerTurn(tweakedMalakor), 5);
  assert.equal(buildEffectTextFromSlots(tweakedMalakor.effectSlots), 'Field Drag : 5 Drags / Turn');

  const resetM2 = buildMalakorDefaultExtractYCard({
    ...m2,
    effectSlots: getCardWheelSlots({}),
    effectText: '',
  });
  assert.equal(getCardDragsPerTurn(resetM2), 2);
  assert.equal(resetM2.effectText, 'Field Drag : 2 Drags / Turn');

  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  const mem = new Map<string, string>();
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return mem.size;
    },
    clear() {
      mem.clear();
    },
    getItem(k: string) {
      return mem.has(k) ? mem.get(k)! : null;
    },
    key(i: number) {
      return Array.from(mem.keys())[i] ?? null;
    },
    removeItem(k: string) {
      mem.delete(k);
    },
    setItem(k: string, v: string) {
      mem.set(k, String(v));
    },
  };

  try {
    const staleM1 = { ...m1, effectSlots: getCardWheelSlots({}), effectText: '' };
    const staleM2 = { ...m2, effectSlots: getCardWheelSlots({}), effectText: '' };
    const staleM3 = { ...m3, effectSlots: getCardWheelSlots({}), effectText: '' };
    savePersistedCards([staleM1, staleM2, staleM3]);
    const loaded = loadPersistedCards();
    assert.equal(getCardDragsPerTurn(loaded.find((c) => c.id === 'card-malakor-lvl1')!), 1);
    assert.equal(getCardDragsPerTurn(loaded.find((c) => c.id === 'card-malakor-lvl2')!), 2);
    assert.equal(getCardDragsPerTurn(loaded.find((c) => c.id === 'card-malakor-lvl3')!), 3);
    assert.equal(mem.get(STORAGE_KEYS.MALAKOR_DRAG_ABILITY_V1), '1');
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});

test('reorderDeckCardIds and reorderDeckCardGroup sort deck draw priority accurately', () => {
  const initial = ['A', 'B', 'C', 'D', 'E', 'F', 'B'];

  // Move card #6 ('F', index 5) into slot #1 (gap 0) -> becomes first card in Opening Hand
  const fFirst = reorderDeckCardIds(initial, 5, 0);
  assert.deepEqual(fFirst, ['F', 'A', 'B', 'C', 'D', 'E', 'B']);

  // Move card #1 ('F', index 0) after #3 ('B', gap 3) -> lands at index 2
  const fAfterB = reorderDeckCardIds(fFirst, 0, 3);
  assert.deepEqual(fAfterB, ['A', 'B', 'F', 'C', 'D', 'E', 'B']);

  // No-op when dropped directly before or after itself
  assert.equal(reorderDeckCardIds(initial, 2, 2), initial);
  assert.equal(reorderDeckCardIds(initial, 2, 3), initial);
  assert.equal(reorderDeckCardIds(initial, -1, 0), initial);

  // Stack summary preserves first appearance order & earliest draw slot
  const stacks = getDeckCardStacks(initial);
  assert.deepEqual(stacks, [
    { id: 'A', count: 1, firstIndex: 0 },
    { id: 'B', count: 2, firstIndex: 1 },
    { id: 'C', count: 1, firstIndex: 2 },
    { id: 'D', count: 1, firstIndex: 3 },
    { id: 'E', count: 1, firstIndex: 4 },
    { id: 'F', count: 1, firstIndex: 5 },
  ]);

  // Moving stack 'B' (groupIndex 1) to stack #1 (gap 0) groups both B copies at the start
  const bGroupFirst = reorderDeckCardGroup(initial, 1, 0);
  assert.deepEqual(bGroupFirst, ['B', 'B', 'A', 'C', 'D', 'E', 'F']);
});

test('Terrabane LVL 6 Extract Z2 + Extract Z3 Super Power migration, preset, and wheel banners work cleanly', () => {
  assert.deepEqual(formatWheelAbilityBanner({ effectId: 'super-power', amount: 85, damage: 240, ko: true }), {
    text: 'SUPER POWER · DAMAGE: 240 (KO!)',
    tone: 'damage',
  });
  assert.deepEqual(formatWheelAbilityBanner({ effectId: 'upgrade-super-power', amount: 2 }), {
    text: 'SUPER POWER UPGRADED (+2s MAX HOLD)',
    tone: 'buff',
  });

  const lv6Preset = BUILTIN_CHARACTER_ABILITY_PRESETS.find((p) => p.id === 'preset-builtin-terrabane-lvl6');
  assert.ok(lv6Preset);
  assert.equal(lv6Preset?.attackSequence, 'terrabane-extract-z2-strike');
  assert.equal(lv6Preset?.attackBreakoutShowLocation, true);
  assert.equal(lv6Preset?.effectSlots[2]?.effectId, 'super-power');
  assert.equal(lv6Preset?.effectSlots[2]?.durationMs, 6000);
  assert.equal(lv6Preset?.effectSlots[3]?.effectId, 'upgrade-super-power');

  const prevStorage = (globalThis as { localStorage?: unknown }).localStorage;
  const mem = new Map<string, string>();
  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return mem.size;
    },
    clear() {
      mem.clear();
    },
    getItem(k: string) {
      return mem.has(k) ? mem.get(k)! : null;
    },
    key(i: number) {
      return Array.from(mem.keys())[i] ?? null;
    },
    removeItem(k: string) {
      mem.delete(k);
    },
    setItem(k: string, v: string) {
      mem.set(k, String(v));
    },
  };

  try {
    const staleLv6 = {
      ...SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl6')!,
      attackSequence: 'terrabane-hammer-strike' as const,
      attackBreakoutShowLocation: undefined,
      effectSlots: [
        { slotNumber: 1 as const, effectId: 'strike' as const, enabled: true, durationMs: 1500 },
        { slotNumber: 2 as const, effectId: 'draw' as const, enabled: true, durationMs: 1600, value: 1 },
        { slotNumber: 3 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 4 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 5 as const, effectId: null, enabled: false, durationMs: 1500 },
      ],
    };
    savePersistedCards([staleLv6]);
    const loaded = loadPersistedCards();
    const migratedLv6 = loaded.find((c) => c.id === 'card-terrabane-lvl6')!;
    assert.equal(migratedLv6.attackSequence, 'terrabane-extract-z2-strike');
    assert.equal(migratedLv6.attackBreakoutShowLocation, true);
    assert.equal(getCardWheelSlots(migratedLv6)[2]?.effectId, 'super-power');
    assert.equal(getCardWheelSlots(migratedLv6)[2]?.durationMs, 6000);
    assert.equal(getCardWheelSlots(migratedLv6)[3]?.effectId, 'upgrade-super-power');
    assert.equal(mem.get(STORAGE_KEYS.TERRABANE_LVL6_EXTRACT_Z3_V1), '1');
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage: unknown }).localStorage = prevStorage;
    }
  }
});

test('prepareBattleDeckWithCard prepends 4 copies at position #1, caps at 50 cards, and enables testMode for LVL 2-6', () => {
  const lv1Hero = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const lv6Hero = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl6')!;
  const fillerCards = SEED_CARDS.filter((c) => c.id !== lv6Hero.id && c.id !== lv1Hero.id);

  // Fill a 50-card deck where lv6Hero was not yet included and leadHeroId was lv6Hero (e.g. if user had set it)
  const initialCardIds = Array.from({ length: 50 }, (_, idx) => fillerCards[idx % fillerCards.length].id);
  const prepared = prepareBattleDeckWithCard(
    {
      equippedIndex: 0,
      decks: [
        {
          name: 'MY DECK',
          leadHeroId: lv6Hero.id,
          cardIds: initialCardIds,
          testMode: false,
        },
      ],
    },
    lv6Hero,
    SEED_CARDS
  );

  const deck = prepared.decks[0];
  assert.equal(deck.testMode, true);
  assert.equal(deck.cardIds.length, 50);
  // First 4 entries (#1..#4) are all copies of lv6Hero
  assert.deepEqual(deck.cardIds.slice(0, 4), [lv6Hero.id, lv6Hero.id, lv6Hero.id, lv6Hero.id]);
  // Remaining copies of lv6Hero aren't duplicated later
  assert.equal(deck.cardIds.filter((id) => id === lv6Hero.id).length, 4);
  // Lead hero swaps away from lv6Hero to an unlocked LVL 1 hero so all 4 copies stay in opening hand
  assert.notEqual(deck.leadHeroId, lv6Hero.id);
  assert.equal(isEvolutionLockedTier(SEED_CARDS.find((c) => c.id === deck.leadHeroId)!), false);

  // For a LVL 1 card, testMode should remain false unless already enabled
  const preparedLv1 = prepareBattleDeckWithCard(
    {
      equippedIndex: 0,
      decks: [
        {
          name: 'LVL1 DECK',
          leadHeroId: lv1Hero.id,
          cardIds: initialCardIds,
          testMode: false,
        },
      ],
    },
    lv1Hero,
    SEED_CARDS
  );
  assert.equal(preparedLv1.decks[0].testMode, false);
  assert.deepEqual(preparedLv1.decks[0].cardIds.slice(0, 4), [
    lv1Hero.id,
    lv1Hero.id,
    lv1Hero.id,
    lv1Hero.id,
  ]);
});

test('validateAndBuildCustomCard builds Spell Scroll cards with zero attack/health and spellEffect metadata', () => {
  assert.equal(SEED_SPELL_CARDS.length, 6);
  const res = validateAndBuildCustomCard({
    name: 'SOUL REAPING II',
    subtitle: 'CHAINED DECREE',
    classification: 'SPELL · NECROMANCY',
    cardType: 'spell',
    spellSchool: 'NECROMANCY',
    spellTarget: 'enemy-unit',
    spellEffect: {
      kind: 'slay-below-hp',
      thresholdHp: 220,
      bonusPower: 2,
    },
    element: 'DARK',
    power: 2,
    attack: 0,
    health: 0,
    rarity: 'EPIC',
    effectText: 'Slay an enemy unit below 220 Health. Add +2 Power to your pool.',
    artKey: 'spell-soul-reaping',
    sockets: ['dark', 'drain'],
  });

  assert.equal(res.valid, true);
  assert.ok(res.sanitized);
  assert.equal(res.sanitized?.cardType, 'spell');
  assert.equal(res.sanitized?.attack, 0);
  assert.equal(res.sanitized?.health, 0);
  assert.equal(res.sanitized?.spellSchool, 'NECROMANCY');
  assert.equal(res.sanitized?.spellTarget, 'enemy-unit');
  assert.equal(res.sanitized?.spellEffect?.kind, 'slay-below-hp');
  assert.equal(res.sanitized?.spellEffect?.thresholdHp, 220);
  assert.equal(res.sanitized?.spellEffect?.bonusPower, 2);

  const clonedScrollRes = validateAndBuildCustomCard({
    name: 'SOUL REAPING CLONE',
    subtitle: 'CHAINED DECREE',
    classification: 'SPELL · NECROMANCY',
    cardType: 'spell',
    spellSchool: 'NECROMANCY',
    spellTarget: 'any-unit',
    spellCastTrigger: 'on-cast',
    spellImpactEffect: 'curse',
    spellEffect: {
      kind: 'damage',
      value: 140,
      durationTurns: 2,
    },
    spellScrollConfig: {
      scrollWidthPct: 112,
      scrollHeightPct: 96,
      portraitFrameStyle: 'none',
      portraitBorderPx: 0,
      textOffsetX: 6,
      textOffsetY: -10,
      textScale: 108,
      titleOffsetY: -4,
      titleFontScale: 110,
      effectTextOffsetY: 5,
      effectFontScale: 94,
    },
    element: 'DARK',
    power: 3,
    attack: 0,
    health: 0,
    rarity: 'LEGENDARY',
    effectText: 'Strike any unit for 140 damage and inflict Soul Hex.',
    artKey: 'spell-soul-reaping',
    sockets: [],
  });
  assert.equal(clonedScrollRes.valid, true);
  assert.equal(clonedScrollRes.sanitized?.spellCastTrigger, 'on-cast');
  assert.equal(clonedScrollRes.sanitized?.spellImpactEffect, 'curse');
  assert.equal(clonedScrollRes.sanitized?.spellScrollConfig?.scrollWidthPct, 112);
  assert.equal(clonedScrollRes.sanitized?.spellScrollConfig?.scrollHeightPct, 96);
  assert.equal(clonedScrollRes.sanitized?.spellScrollConfig?.portraitFrameStyle, 'none');
  assert.equal(clonedScrollRes.sanitized?.spellScrollConfig?.portraitBorderPx, 0);
  assert.equal(clonedScrollRes.sanitized?.spellScrollConfig?.textOffsetX, 6);
  assert.equal(clonedScrollRes.sanitized?.spellScrollConfig?.textOffsetY, -10);
  assert.equal(clonedScrollRes.sanitized?.spellScrollConfig?.textScale, 108);
});

test('stripEffectsFromCard preserves spell effectText and deduplicateAndSanitizeCards purges Soul Reaper & duplicate names', () => {
  const soulReapingSeed = SEED_CARDS.find((c) => c.id === 'card-spell-soul-reaping');
  assert.ok(soulReapingSeed);

  const afterStrip = stripEffectsFromCard(soulReapingSeed);
  assert.equal(afterStrip.effectText, soulReapingSeed.effectText);
  assert.equal(afterStrip.spellSchool, 'NECROMANCY');

  const afterReset = resetAllCharactersAndApplyCrimsonhornExample(SEED_CARDS);
  const resetSpell = afterReset.find((c) => c.id === 'card-spell-soul-reaping');
  assert.equal(resetSpell?.effectText, 'Destroy an enemy card with Power 10 or less. Add +2 Power to your pool.');
  assert.equal(resetSpell?.spellEffect?.kind, 'slay-below-power');
  assert.equal(resetSpell?.spellEffect?.thresholdPower, 10);
  assert.equal(resetSpell?.spellEffect?.bonusPower, 2);

  assert.equal(isLegacySoulReaperCard({ id: 'custom-1', name: 'SOUL REAPER' }), true);
  assert.equal(isLegacySoulReaperCard(soulReapingSeed), false);

  const wipedSoulReaping = { ...soulReapingSeed, effectText: '' };
  const legacySavedSoulReaping = {
    ...soulReapingSeed,
    effectText: 'Slay an enemy unit below 200 Health. Add +2 Power to your pool.',
    abilitySequence: 'spell-scroll-unroll' as const,
    spellEffect: {
      kind: 'slay-below-hp' as const,
      targetScope: 'enemy-unit' as const,
      thresholdHp: 200,
      bonusPower: 2,
    },
  };
  const dupSoulReaping = { ...soulReapingSeed, id: 'custom-dup-soul-reaping', isCustom: true };
  const oldSoulReaper = { ...soulReapingSeed, id: 'custom-soul-reaper', name: 'SOUL REAPER', isCustom: true };
  const terrabaneSeed = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const dupTerrabane = { ...terrabaneSeed, id: 'custom-dup-terrabane', isCustom: true };

  const cleaned = deduplicateAndSanitizeCards([
    oldSoulReaper,
    dupSoulReaping,
    wipedSoulReaping,
    dupTerrabane,
    terrabaneSeed,
  ]);
  assert.equal(cleaned.length, 2);
  assert.equal(cleaned.some((c) => c.id === 'custom-soul-reaper'), false);
  assert.equal(cleaned.filter((c) => c.name === 'SOUL REAPING').length, 1);
  assert.equal(cleaned.find((c) => c.id === 'card-spell-soul-reaping')?.effectText, soulReapingSeed.effectText);
  assert.equal(cleaned.filter((c) => c.name === 'TERRABANE LVL 1').length, 1);
  assert.equal(cleaned.find((c) => c.name === 'TERRABANE LVL 1')?.id, 'card-terrabane-lvl1');

  const migratedLegacy = deduplicateAndSanitizeCards([legacySavedSoulReaping]);
  assert.equal(migratedLegacy[0]?.spellEffect?.kind, 'slay-below-power');
  assert.equal(migratedLegacy[0]?.spellEffect?.thresholdPower, 10);
  assert.equal(migratedLegacy[0]?.abilitySequence, 'soul-reaping-hands');

  const presets: ForgePreset[] = [
    {
      id: 'p-reaper',
      name: 'Soul Reaper Old',
      cardType: 'spell',
      power: 2,
      attack: 0,
      health: 0,
      cardFrame: 'default',
      cardStyle: 'classic',
      powerStyle: 'default',
      typeShape: 'default',
      typeWidth: 100,
      typeHeight: 100,
      typeOffsetX: 0,
      typeOffsetY: 0,
      cardWidth: 100,
      cardHeight: 100,
      createdAt: 1,
    },
    {
      id: 'p-1',
      name: 'SOUL REAPING',
      cardName: 'SOUL REAPING',
      cardType: 'spell',
      power: 2,
      attack: 0,
      health: 0,
      cardFrame: 'default',
      cardStyle: 'classic',
      powerStyle: 'default',
      typeShape: 'default',
      typeWidth: 100,
      typeHeight: 100,
      typeOffsetX: 0,
      typeOffsetY: 0,
      cardWidth: 100,
      cardHeight: 100,
      createdAt: 2,
    },
    {
      id: 'p-2',
      name: 'soul reaping',
      cardName: 'SOUL REAPING',
      cardType: 'spell',
      power: 2,
      attack: 0,
      health: 0,
      cardFrame: 'default',
      cardStyle: 'classic',
      powerStyle: 'default',
      typeShape: 'default',
      typeWidth: 100,
      typeHeight: 100,
      typeOffsetX: 0,
      typeOffsetY: 0,
      cardWidth: 100,
      cardHeight: 100,
      createdAt: 3,
    },
  ];
  const dedupedPresets = deduplicateForgePresets(presets);
  assert.equal(dedupedPresets.length, 1);
  assert.equal(dedupedPresets[0].id, 'p-1');
});

test('sanitizeSettings preserves valid dialogueSpeed and falls back to normal', () => {
  assert.equal(DEFAULT_SETTINGS.dialogueSpeed, 'normal');
  assert.equal(sanitizeSettings({ ...DEFAULT_SETTINGS, dialogueSpeed: 'slow' }).dialogueSpeed, 'slow');
  assert.equal(sanitizeSettings({ ...DEFAULT_SETTINGS, dialogueSpeed: 'fast' }).dialogueSpeed, 'fast');
  assert.equal(sanitizeSettings({ ...DEFAULT_SETTINGS, dialogueSpeed: 'instant' }).dialogueSpeed, 'instant');
  assert.equal(
    sanitizeSettings({ ...DEFAULT_SETTINGS, dialogueSpeed: 'bogus' as unknown as 'normal' }).dialogueSpeed,
    'normal'
  );
});

test('sanitizeSettings clamps dialogueBackdropOpacity cleanly between 0 and 0.95', () => {
  assert.equal(DEFAULT_SETTINGS.dialogueBackdropOpacity, 0.35);
  assert.equal(sanitizeSettings({ ...DEFAULT_SETTINGS, dialogueBackdropOpacity: 0.25 }).dialogueBackdropOpacity, 0.25);
  assert.equal(sanitizeSettings({ ...DEFAULT_SETTINGS, dialogueBackdropOpacity: -0.5 }).dialogueBackdropOpacity, 0);
  assert.equal(sanitizeSettings({ ...DEFAULT_SETTINGS, dialogueBackdropOpacity: 1.4 }).dialogueBackdropOpacity, 0.95);
});

test('sanitizeSettings defaults powerPerTurnGrowth to 2 and clamps between 1 and 20', () => {
  assert.equal(DEFAULT_SETTINGS.powerPerTurnGrowth, 2);
  assert.equal(sanitizeSettings({}).powerPerTurnGrowth, 2);
  assert.equal(sanitizeSettings({ powerPerTurnGrowth: 5 }).powerPerTurnGrowth, 5);
  assert.equal(sanitizeSettings({ powerPerTurnGrowth: 0 }).powerPerTurnGrowth, 1);
  assert.equal(sanitizeSettings({ powerPerTurnGrowth: -10 }).powerPerTurnGrowth, 1);
  assert.equal(sanitizeSettings({ powerPerTurnGrowth: 50 }).powerPerTurnGrowth, 20);
});

test('mergeForgedCardWithOriginal preserves original card identity and non-forge animations while clearing reset fields', () => {
  const originalSeed = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const originalWithExtras: CardData = {
    ...originalSeed,
    subtitle: 'Old Epithet',
    cardFrame: 'flame-x',
    secondaryElement: 'FIRE',
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.4,
    superPowerCapMs: 6000,
    drawOnSummon: 2,
  };

  const forgedRes = validateAndBuildCustomCard({
    name: 'Terrabane LVL 1',
    element: 'EARTH',
    power: 15,
    attack: 25,
    health: 120,
    rarity: 'LEGENDARY',
    effectText: 'Reforged in Card Forge tab.',
    artKey: originalSeed.artKey,
    cardFrame: 'default',
    sockets: ['armor', 'fury'],
  });
  assert.equal(forgedRes.valid, true);
  assert.ok(forgedRes.sanitized);

  const merged = mergeForgedCardWithOriginal(forgedRes.sanitized!, originalWithExtras);
  assert.equal(merged.id, 'card-terrabane-lvl1');
  assert.equal(merged.isCustom, originalWithExtras.isCustom);
  assert.equal(merged.power, 15);
  assert.equal(merged.attack, 25);
  assert.equal(merged.health, 120);
  assert.equal(merged.rarity, 'LEGENDARY');
  assert.equal(merged.summonSequence, 'terrabane-summon-rise');
  assert.equal(merged.summonSpeed, 1.4);
  assert.equal(merged.superPowerCapMs, 6000);
  assert.equal(merged.drawOnSummon, 2);
  // Cleared/reset forge fields must not leak from original
  assert.equal(merged.subtitle, undefined);
  assert.equal(merged.cardFrame, undefined);
  assert.equal(merged.secondaryElement, undefined);
});


