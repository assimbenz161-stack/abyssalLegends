import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_HERO_CONFIG } from './heroLogic.ts';
import {
  beginNextPlayerTurn,
  canSpellTargetUnit,
  castSpellCard,
  CENTER_SLOT_INDEX,
  checkBattleGridVictory,
  computeSuperPowerStrikeMetrics,
  createInitialBattleGridState,
  dealOpeningHandsFromDecks,
  drawCardForSide,
  findMagneticOpenSlot,
  getCardSummonPowerCost,
  getSuperPowerTierFromHoldMs,
  getTurnMaxPower,
  getUnitRemainingDrags,
  getUnitSuperPowerCapMs,
  GRID_SLOT_COUNT,
  MAX_SUPER_POWER_CAP_MS,
  MIN_SUPER_POWER_CAP_MS,
  moveOrSwapBoardUnit,
  pickBestEnemyHandPlay,
  pickEnemyAttackPair,
  pickEnemySummonHandIndex,
  pickEnemySummonSlot,
  pickEnemyWheelAbilityAction,
  processBoardTargetImpactTicks,
  resolveBoardUnitAttack,
  resolveBoardUnitSupportAction,
  resolveBoardWheelEffectTrigger,
  summonCardToSlot,
  summonSpecificCardToBoardSlot,
} from './battleGridLogic';
import { DEFAULT_TARGET_IMPACTS } from './targetImpactVisuals';
import { clampSlotDurationMs, getCardWheelSlots, stepNonEmptyWheelSlot } from './effectVisuals';
import { reorderDeckCardIds, roundStat } from './cardLogic';
import { SEED_CARDS, SEED_SPELL_CARDS } from '../data/seedCards';

test('createInitialBattleGridState places initial hero and enemy commander in Center Slot 5 (index 4)', () => {
  const state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1', 'card-dawnblade-lvl1']);
  assert.equal(state.playerBoard.length, GRID_SLOT_COUNT);
  assert.equal(state.enemyBoard.length, GRID_SLOT_COUNT);
  assert.equal(state.playerBoard[CENTER_SLOT_INDEX]?.card.id, 'card-terrabane-lvl1');
  assert.equal(state.playerBoard[CENTER_SLOT_INDEX]?.isCommander, true);
  assert.equal(state.enemyBoard[CENTER_SLOT_INDEX]?.card.id, 'card-malakor-lvl1');
  assert.equal(state.enemyBoard[CENTER_SLOT_INDEX]?.isCommander, true);
  assert.equal(state.playerHand.length, 5);
  assert.equal(state.playerDeck.length, 20);
  assert.equal(state.enemyHand.length, 5);
  assert.equal(state.enemyDeck.length, 24);
});

test('summonCardToSlot summons bare cards with zero hidden effects, and triggers wheel-assigned summon-burst / summon-bless', () => {
  const state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  // Bare Frostveil LVL 1 summons cleanly with zero events and zero draws
  const frostveil = SEED_CARDS.find((c) => c.id === 'card-frostveil-lvl1')!;
  const bareHandState = {
    ...state,
    playerHand: [frostveil, ...state.playerHand.slice(1)],
  };

  const bareRes = summonCardToSlot(bareHandState, 'player', 0, 3, 'p-unit-bare', false, {
    allCardsCostOnePower: true,
  });
  assert.equal(bareRes.summoned, true);
  assert.equal(bareRes.nextState.playerBoard[3]?.card.id, 'card-frostveil-lvl1');
  assert.equal(bareRes.nextState.playerHand.length, 4);
  assert.equal(bareRes.drawn, 0);
  assert.equal(bareRes.intendedDraw, 0);
  assert.equal(bareRes.events.length, 0);
  assert.equal(bareRes.nextState.enemyBoard[4]?.currentHealth, 92);

  // When a card has summon-burst assigned in its wheel slots, summoning triggers it
  const burstCard = {
    ...SEED_CARDS[0],
    power: 2,
    effectSlots: [
      { slotNumber: 1 as const, effectId: 'strike' as const, enabled: true, durationMs: 1500 },
      { slotNumber: 2 as const, effectId: 'summon-burst' as const, enabled: true, durationMs: 1500, value: 50 },
      { slotNumber: 3 as const, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 4 as const, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5 as const, effectId: null, enabled: false, durationMs: 1500 },
    ],
  };
  const burstHandState = {
    ...state,
    playerHand: [burstCard, ...state.playerHand.slice(1)],
  };
  const burstRes = summonCardToSlot(burstHandState, 'player', 0, 3, 'p-unit-burst');
  assert.equal(burstRes.summoned, true);
  assert.equal(burstRes.nextState.playerPower, 0);
  assert.equal(burstRes.nextState.enemyBoard[4]?.currentHealth, 92 - 50);
  assert.equal(burstRes.events[0]?.damage, 50);
});

test('resolveBoardUnitAttack deals damage, marks attacker spent, moves KO card to Graveyard, and detects Victory', () => {
  const state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  // Drop enemy commander HP low so one Terrabane strike finishes it
  state.enemyBoard[CENTER_SLOT_INDEX] = {
    ...state.enemyBoard[CENTER_SLOT_INDEX]!,
    currentHealth: 5,
  };

  const atk = resolveBoardUnitAttack(state, 'player', CENTER_SLOT_INDEX, CENTER_SLOT_INDEX);
  assert.ok(atk.event);
  assert.equal(atk.event?.ko, true);
  assert.equal(atk.nextState.enemyBoard[CENTER_SLOT_INDEX], null);
  assert.equal(atk.nextState.enemyGraveyard.length, 1);
  assert.equal(atk.nextState.playerBoard[CENTER_SLOT_INDEX]?.hasAttacked, true);

  const outcome = checkBattleGridVictory(atk.nextState);
  assert.equal(outcome.finished, true);
  assert.equal(outcome.victory, true);
});

test('AI picks strategic summon slot, targets player units, and beginNextPlayerTurn draws and refreshes', () => {
  let state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  // Summon player unit in slot 2
  state = summonCardToSlot(state, 'player', 0, 2, 'p-1', false, {
    allCardsCostOnePower: true,
  }).nextState;

  const summonSlot = pickEnemySummonSlot(state);
  assert.equal(summonSlot, 2); // Mirrors player slot 2

  const atkPair = pickEnemyAttackPair(state);
  assert.deepEqual(atkPair, { attackerSlot: 4, targetSlot: 2 }); // Hero Guard: targets player monster in slot 2 first

  const spent = resolveBoardUnitAttack(state, 'player', 4, 4).nextState;
  assert.equal(spent.playerBoard[4]?.hasAttacked, true);

  const nextTurn = beginNextPlayerTurn(spent);
  assert.equal(nextTurn.turnNumber, 2);
  assert.equal(nextTurn.playerBoard[4]?.hasAttacked, false);
  assert.equal(nextTurn.playerHand.length, 5); // drew 1 back up from 4 -> 5
  assert.equal(nextTurn.playerDeck.length, 19);
});

test('moveOrSwapBoardUnit moves units to empty slots and swaps occupied slots across all 9 fields', () => {
  let state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  // Summon a monster to slot 2 (index 2)
  state = summonCardToSlot(state, 'player', 0, 2, 'p-unit-a', false, {
    allCardsCostOnePower: true,
  }).nextState;
  const summonedCardId = state.playerBoard[2]!.card.id;

  // Move monster from slot 2 -> empty slot 7
  const movedRes = moveOrSwapBoardUnit(state, 'player', 2, 7);
  assert.equal(movedRes.moved, true);
  assert.equal(movedRes.action, 'move');
  assert.equal(movedRes.nextState.playerBoard[2], null);
  assert.equal(movedRes.nextState.playerBoard[7]?.card.id, summonedCardId);

  // Swap monster in slot 7 with commander in slot 4
  const swapRes = moveOrSwapBoardUnit(movedRes.nextState, 'player', 7, 4);
  assert.equal(swapRes.moved, true);
  assert.equal(swapRes.action, 'swap');
  assert.equal(swapRes.nextState.playerBoard[4]?.card.id, summonedCardId);
  assert.equal(swapRes.nextState.playerBoard[7]?.card.id, 'card-terrabane-lvl1');
  assert.equal(swapRes.nextState.playerBoard[7]?.isCommander, true);

  // Reject no-op or out-of-range
  const invalidRes = moveOrSwapBoardUnit(swapRes.nextState, 'player', 0, 4);
  assert.equal(invalidRes.moved, false);
  assert.equal(invalidRes.action, 'none');
});

test('resolveBoardUnitAttack applies distinct wheel mode effects (heal, curse, lightning) and colors', () => {
  const baseState = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  // Injure player commander below maxHealth (86) so heal mode can restore HP
  baseState.playerBoard[CENTER_SLOT_INDEX] = {
    ...baseState.playerBoard[CENTER_SLOT_INDEX]!,
    currentHealth: 30,
  };

  const healAtk = resolveBoardUnitAttack(baseState, 'player', CENTER_SLOT_INDEX, CENTER_SLOT_INDEX, 'heal');
  assert.equal(healAtk.event?.mode, 'heal');
  assert.equal(healAtk.event?.color, '#38bdf8');
  assert.ok((healAtk.event?.selfHeal ?? 0) > 0);
  assert.ok((healAtk.nextState.playerBoard[CENTER_SLOT_INDEX]?.currentHealth ?? 0) > 30);

  const curseAtk = resolveBoardUnitAttack(baseState, 'player', CENTER_SLOT_INDEX, CENTER_SLOT_INDEX, 'curse');
  assert.equal(curseAtk.event?.mode, 'curse');
  assert.equal(curseAtk.event?.color, '#c084fc');
  assert.ok(
    (curseAtk.nextState.enemyBoard[CENTER_SLOT_INDEX]?.attack ?? 9999) <
      (baseState.enemyBoard[CENTER_SLOT_INDEX]?.attack ?? 0)
  );

  const expectedAtk = baseState.playerBoard[CENTER_SLOT_INDEX]!.attack;
  assert.equal(healAtk.event?.damage, expectedAtk);
  assert.equal(curseAtk.event?.damage, expectedAtk);

  const lightningAtk = resolveBoardUnitAttack(baseState, 'player', CENTER_SLOT_INDEX, CENTER_SLOT_INDEX, 'lightning');
  assert.equal(lightningAtk.event?.mode, 'lightning');
  assert.equal(lightningAtk.event?.damage, expectedAtk);
});

test('basic attacks deal the exact attack value shown on the field for monsters and Hero overrides', () => {
  const baseCard = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const monster4x8 = { ...baseCard, id: 'test-4-8', name: 'Scout 4/8', attack: 4, health: 8 };
  const heroCard6 = { ...baseCard, id: 'test-hero-6', name: 'Hero Base 6', attack: 6, health: 12 };
  const heroConfig = {
    ...DEFAULT_HERO_CONFIG,
    heroNames: ['Hero Base 6'],
    heroCardIds: ['test-hero-6'],
    heroOverridesEnabled: true,
    heroProfilesByCardId: {
      'test-hero-6': {
        customAttack: 3,
        customHealth: 10,
        canAttack: true,
      },
    },
    heroNoAttack: false,
  };

  const state = createInitialBattleGridState(
    [heroCard6, monster4x8],
    ['test-hero-6'],
    undefined,
    undefined,
    { heroConfig }
  );
  const seeded = {
    ...state,
    playerBoard: state.playerBoard.map((u, idx) =>
      idx === 0
        ? {
            uid: 'p-4-8',
            card: monster4x8,
            currentHealth: 8,
            maxHealth: 8,
            attack: 4,
            isCommander: false,
            hasAttacked: false,
            turnsSurvived: 0,
          }
        : u
    ),
    enemyBoard: state.enemyBoard.map((u, idx) =>
      idx === 0
        ? {
            uid: 'e-target',
            card: monster4x8,
            currentHealth: 8,
            maxHealth: 8,
            attack: 3,
            isCommander: false,
            hasAttacked: false,
            turnsSurvived: 0,
          }
        : u
    ),
  };

  // Hero shows customAttack 3 (not card's base 6) and deals exactly 3 damage
  assert.equal(seeded.playerBoard[CENTER_SLOT_INDEX]?.attack, 3);
  const heroHit = resolveBoardUnitAttack(seeded, 'player', CENTER_SLOT_INDEX, 0);
  assert.equal(heroHit.event?.damage, 3);
  assert.equal(heroHit.nextState.enemyBoard[0]?.currentHealth, 5);

  // 4/8 card deals exactly 4 damage (not clamped up to 6)
  const monsterHit = resolveBoardUnitAttack(seeded, 'player', 0, 0);
  assert.equal(monsterHit.event?.damage, 4);
  assert.equal(monsterHit.nextState.enemyBoard[0]?.currentHealth, 4);

  // Curse on a 3-attack target lowers attack instead of jumping up to 5
  const curseHit = resolveBoardUnitAttack(seeded, 'player', 0, 0, 'curse');
  assert.equal(curseHit.event?.damage, 4);
  assert.equal(curseHit.nextState.enemyBoard[0]?.attack, 2);
});

test('resolveBoardUnitSupportAction heals or shields injured friendly allies on the field', () => {
  let state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  state = summonCardToSlot(state, 'player', 0, 2, 'p-ally-1', false, {
    allCardsCostOnePower: true,
  }).nextState;
  const allyBefore = Math.max(10, Math.round((state.playerBoard[2]?.maxHealth ?? 100) * 0.4));
  state.playerBoard[2] = {
    ...state.playerBoard[2]!,
    currentHealth: allyBefore,
  };

  const healed = resolveBoardUnitSupportAction(state, 'player', CENTER_SLOT_INDEX, 2, 'heal');
  assert.ok(healed.event);
  assert.equal(healed.event?.mode, 'heal');
  assert.ok((healed.event?.heal ?? 0) > 0);
  assert.ok((healed.nextState.playerBoard[2]?.currentHealth ?? 0) > allyBefore);
  assert.equal(healed.nextState.playerBoard[CENTER_SLOT_INDEX]?.hasAttacked, true);
});

test('resolveBoardWheelEffectTrigger executes tweaked draw (5 cards), heal, shield, burn, curse, overcharge, and new gallery effects', () => {
  const base = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);

  // DRAW tweaked to 5 cards on a 4-card hand (under MAX_HAND_SIZE = 10)
  const frostveilUnit = {
    ...base.playerBoard[CENTER_SLOT_INDEX]!,
    card: {
      ...SEED_CARDS.find((c) => c.id === 'card-frostveil-lvl1')!,
      effectSlots: [
        { slotNumber: 1 as const, effectId: 'strike' as const, enabled: true, durationMs: 1500 },
        { slotNumber: 2 as const, effectId: 'draw' as const, enabled: true, durationMs: 1500, value: 5 },
        { slotNumber: 3 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 4 as const, effectId: null, enabled: false, durationMs: 1500 },
        { slotNumber: 5 as const, effectId: null, enabled: false, durationMs: 1500 },
      ],
    },
  };
  const fourCardHandState = {
    ...base,
    playerHand: base.playerHand.slice(0, 4),
    playerBoard: base.playerBoard.map((u, idx) => (idx === CENTER_SLOT_INDEX ? frostveilUnit : u)),
  };
  const drawRes = resolveBoardWheelEffectTrigger(fourCardHandState, 'player', CENTER_SLOT_INDEX, 'draw', false);
  assert.equal(drawRes.triggered, true);
  assert.equal(drawRes.intendedDraw, 5);
  assert.equal(drawRes.nextState.playerHand.length, 9);
  assert.equal(drawRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.hasAttacked, true);

  // HEAL (+200 HP to wounded caster, capped or raised cleanly)
  const wounded = {
    ...base,
    playerBoard: base.playerBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, maxHealth: 300, currentHealth: 50 } : u
    ),
  };
  const healRes = resolveBoardWheelEffectTrigger(wounded, 'player', CENTER_SLOT_INDEX, 'heal');
  assert.equal(healRes.triggered, true);
  assert.equal(healRes.event?.heal, 200);
  assert.equal(healRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.currentHealth, 250);

  // SHIELD (+180 Shield fortify)
  const shieldRes = resolveBoardWheelEffectTrigger(base, 'player', CENTER_SLOT_INDEX, 'shield');
  assert.equal(shieldRes.triggered, true);
  assert.equal(shieldRes.event?.shieldAmount, 180);
  assert.equal(
    shieldRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.currentHealth,
    (base.playerBoard[CENTER_SLOT_INDEX]?.currentHealth ?? 0) + 180
  );

  // BURN (deals damage + burn bonus to opposing enemy)
  const burnRes = resolveBoardWheelEffectTrigger(base, 'player', CENTER_SLOT_INDEX, 'burn');
  assert.equal(burnRes.triggered, true);
  assert.ok((burnRes.event?.damage ?? 0) > 0);
  assert.ok(
    (burnRes.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth ?? 9999) <
      (base.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth ?? 0)
  );

  // CURSE (-25% Enemy ATK)
  const curseRes = resolveBoardWheelEffectTrigger(base, 'player', CENTER_SLOT_INDEX, 'curse');
  assert.equal(curseRes.triggered, true);
  assert.equal(
    curseRes.nextState.enemyBoard[CENTER_SLOT_INDEX]?.attack,
    Math.round((base.enemyBoard[CENTER_SLOT_INDEX]?.attack ?? 0) * 0.75)
  );

  // OVERCHARGE (+35% caster ATK + strike damage)
  const overRes = resolveBoardWheelEffectTrigger(base, 'player', CENTER_SLOT_INDEX, 'overcharge');
  assert.equal(overRes.triggered, true);
  assert.equal(
    overRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.attack,
    Math.round((base.playerBoard[CENTER_SLOT_INDEX]?.attack ?? 0) * 1.35)
  );
  assert.ok((overRes.event?.damage ?? 0) > 0);

  // BLOOD LEECH (+120 HP siphon + enemy damage)
  const bloodRes = resolveBoardWheelEffectTrigger(wounded, 'player', CENTER_SLOT_INDEX, 'blood', false, 120);
  assert.equal(bloodRes.triggered, true);
  assert.equal(bloodRes.event?.selfHeal, 120);
  assert.equal(bloodRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.currentHealth, 170);

  // POISON, THORNS, CRIT, DRAIN, FURY
  const poisonRes = resolveBoardWheelEffectTrigger(base, 'player', CENTER_SLOT_INDEX, 'poison', false, 60);
  assert.equal(poisonRes.triggered, true);
  assert.ok((poisonRes.event?.damage ?? 0) > 0);

  const thornsRes = resolveBoardWheelEffectTrigger(base, 'player', CENTER_SLOT_INDEX, 'thorns', false, 200);
  assert.equal(thornsRes.triggered, true);
  assert.equal(thornsRes.event?.shieldAmount, 200);

  const furyRes = resolveBoardWheelEffectTrigger(base, 'player', CENTER_SLOT_INDEX, 'fury', false, 50);
  assert.equal(furyRes.triggered, true);
  assert.equal(
    furyRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.attack,
    Math.min(1000, Math.round((base.playerBoard[CENTER_SLOT_INDEX]?.attack ?? 0) * 1.5))
  );
});

test('Target Impacts attach on burn hit and tick at configured turn boundary until expiry or KO', () => {
  const initial = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  const base = {
    ...initial,
    enemyBoard: initial.enemyBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, maxHealth: 250, currentHealth: 250 } : u
    ),
  };
  const burnHit = resolveBoardWheelEffectTrigger(
    base,
    'player',
    CENTER_SLOT_INDEX,
    'burn',
    false,
    undefined,
    DEFAULT_TARGET_IMPACTS
  );
  assert.equal(burnHit.triggered, true);
  const burnedEnemy = burnHit.nextState.enemyBoard[CENTER_SLOT_INDEX];
  assert.ok(burnedEnemy);
  assert.equal(burnedEnemy?.activeImpacts?.[0]?.effectId, 'burn');
  assert.equal(burnedEnemy?.activeImpacts?.[0]?.artworkId, 'fire-burning');
  assert.equal(burnedEnemy?.activeImpacts?.[0]?.timing, 'start-of-turn');
  const hpAfterStrike = burnedEnemy!.currentHealth;

  // End-of-turn should NOT tick burn when timing is start-of-turn
  const noTick = processBoardTargetImpactTicks(burnHit.nextState, 'enemy', 'end-of-turn');
  assert.equal(noTick.events.length, 0);
  assert.equal(noTick.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth, hpAfterStrike);

  // Start-of-turn ticks 45 burn damage and decrements remaining turns
  const tick1 = processBoardTargetImpactTicks(noTick.nextState, 'enemy', 'start-of-turn');
  assert.equal(tick1.events.length, 1);
  assert.equal(tick1.events[0]?.damage, 45);
  assert.equal(tick1.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth, hpAfterStrike - 45);
  assert.equal(tick1.nextState.enemyBoard[CENTER_SLOT_INDEX]?.activeImpacts?.[0]?.turnsRemaining, 2);

  // Low HP enemy dies to burn tick and moves to graveyard
  const lowHpState = {
    ...tick1.nextState,
    enemyBoard: tick1.nextState.enemyBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, currentHealth: 20 } : u
    ),
  };
  const tickKo = processBoardTargetImpactTicks(lowHpState, 'enemy', 'start-of-turn');
  assert.equal(tickKo.events[0]?.ko, true);
  assert.equal(tickKo.nextState.enemyBoard[CENTER_SLOT_INDEX], null);
  assert.equal(tickKo.nextState.enemyGraveyard.length, 1);
});

test('Power scales by +2 each turn (Turn 1 = 2 Power, Turn 10 = 20 Power) and gates card summoning', () => {
  assert.equal(getTurnMaxPower(1), 2);
  assert.equal(getTurnMaxPower(2), 4);
  assert.equal(getTurnMaxPower(10), 20);

  let state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  assert.equal(state.turnNumber, 1);
  assert.equal(state.playerPower, 2);
  assert.equal(state.playerMaxPower, 2);
  assert.equal(state.enemyPower, 2);
  assert.equal(state.enemyMaxPower, 2);

  // An expensive card (e.g. power 85) cannot be summoned on Turn 1 without enough power
  const highCostRes = summonCardToSlot(state, 'player', 0, 1, 'too-costly');
  assert.equal(highCostRes.summoned, false);
  assert.equal(highCostRes.nextState.playerPower, 2);

  // With allCardsCostOnePower testing mode enabled, any card costs 1 power and deducts 1 power
  assert.equal(getCardSummonPowerCost(state.playerHand[0], true), 1);
  const testModeRes = summonCardToSlot(state, 'player', 0, 1, 'test-cost-1', false, {
    allCardsCostOnePower: true,
  });
  assert.equal(testModeRes.summoned, true);
  assert.equal(testModeRes.nextState.playerPower, 1);

  // Advance turns from Turn 1 -> Turn 10 and verify max & current power reach 20
  let progressed = state;
  for (let t = 1; t < 10; t++) {
    progressed = beginNextPlayerTurn(progressed);
    assert.equal(progressed.turnNumber, t + 1);
    assert.equal(progressed.playerMaxPower, (t + 1) * 2);
    assert.equal(progressed.playerPower, (t + 1) * 2);
    assert.equal(progressed.enemyMaxPower, (t + 1) * 2);
    assert.equal(progressed.enemyPower, (t + 1) * 2);
  }
  assert.equal(progressed.turnNumber, 10);
  assert.equal(progressed.playerPower, 20);
  assert.equal(progressed.playerMaxPower, 20);

  // Card with power 12 succeeds on Turn 10 and leaves 8 power
  const midCostCard = { ...SEED_CARDS[0], id: 'card-mid-cost', power: 12 };
  const turn10WithMid = {
    ...progressed,
    playerHand: [midCostCard, ...progressed.playerHand],
  };
  const midRes = summonCardToSlot(turn10WithMid, 'player', 0, 2, 'mid-unit');
  assert.equal(midRes.summoned, true);
  assert.equal(midRes.nextState.playerPower, 8);

  // Enemy affordable card picker skips too-expensive cards and finds affordable ones
  assert.equal(pickEnemySummonHandIndex(state, false), -1);
  assert.equal(pickEnemySummonHandIndex(state, true) !== -1, true);
  const enemyWithOneCheap = {
    ...state,
    enemyHand: [
      { ...SEED_CARDS[0], power: 60 },
      { ...SEED_CARDS[1], power: 2 },
    ],
  };
  assert.equal(pickEnemySummonHandIndex(enemyWithOneCheap, false), 1);
});

test('Power scales using custom powerPerTurnGrowth step when configured', () => {
  assert.equal(getTurnMaxPower(1, 5), 5);
  assert.equal(getTurnMaxPower(4, 5), 20);
  assert.equal(getTurnMaxPower(3, 1), 3);

  const customState = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1'],
    null,
    null,
    { powerPerTurnGrowth: 5 }
  );
  assert.equal(customState.playerPower, 5);
  assert.equal(customState.playerMaxPower, 5);
  assert.equal(customState.enemyMaxPower, 5);
  assert.equal(customState.powerPerTurnGrowth, 5);

  const turn2 = beginNextPlayerTurn(customState);
  assert.equal(turn2.turnNumber, 2);
  assert.equal(turn2.playerMaxPower, 10);
  assert.equal(turn2.enemyMaxPower, 10);
  assert.equal(turn2.powerPerTurnGrowth, 5);

  const turn3Override = beginNextPlayerTurn(turn2, 3);
  assert.equal(turn3Override.turnNumber, 3);
  assert.equal(turn3Override.playerMaxPower, 9);
  assert.equal(turn3Override.powerPerTurnGrowth, 3);
});

test('summoning is no longer capped at 2 per turn when Power and empty board slots allow', () => {
  let state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  const cheapCards = [0, 1, 2].map((i) => ({
    ...SEED_CARDS[0],
    id: `cheap-unit-${i}`,
    power: 1,
  }));
  state = {
    ...state,
    playerPower: 6,
    playerMaxPower: 6,
    playerHand: cheapCards,
  };

  const s1 = summonCardToSlot(state, 'player', 0, 0, 'u-1');
  assert.equal(s1.summoned, true);
  const s2 = summonCardToSlot(s1.nextState, 'player', 0, 1, 'u-2');
  assert.equal(s2.summoned, true);
  const s3 = summonCardToSlot(s2.nextState, 'player', 0, 2, 'u-3');
  assert.equal(s3.summoned, true);
  assert.equal(s3.nextState.playerPower, 3);
  assert.ok(s3.nextState.playerBoard[0]);
  assert.ok(s3.nextState.playerBoard[1]);
  assert.ok(s3.nextState.playerBoard[2]);
});

test('benchmark Emberfang Lv 4 stats use clean integers in summon cost and combat damage while roundStat stays dormant', () => {
  const emberLv4 = SEED_CARDS.find((c) => c.id === 'card-emberfang-lvl4')!;
  assert.equal(getCardSummonPowerCost(emberLv4), 21);

  const baseState = createInitialBattleGridState(SEED_CARDS, ['card-emberfang-lvl4']);
  assert.equal(baseState.playerBoard[CENTER_SLOT_INDEX]?.currentHealth, 169);
  assert.equal(baseState.playerBoard[CENTER_SLOT_INDEX]?.attack, 34);

  const handState = {
    ...baseState,
    playerPower: 22,
    playerMaxPower: 22,
    playerHand: [emberLv4, ...baseState.playerHand.slice(1)],
  };
  const summonRes = summonCardToSlot(handState, 'player', 0, 0, 'ember-4-summon');
  assert.equal(summonRes.summoned, true);
  assert.equal(summonRes.nextState.playerPower, 1);

  const atkRes = resolveBoardUnitAttack(summonRes.nextState, 'enemy', CENTER_SLOT_INDEX, 0);
  assert.ok(atkRes.event);
  const remainingHp = atkRes.nextState.playerBoard[0]?.currentHealth;
  if (typeof remainingHp === 'number') {
    assert.equal(Math.round(remainingHp), remainingHp);
  }
  assert.equal(roundStat(169.31 - 24.75, 2), 144.56);
});

test('heroesNeverDie testing option protects player hero from lethal direct attacks and suppresses defeat', () => {
  const baseState = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  // Set player hero in slot 4 to 10 HP
  const woundedState = {
    ...baseState,
    playerBoard: baseState.playerBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, currentHealth: 10 } : u
    ),
  };

  // Normal lethal attack: kills hero
  const normalAtk = resolveBoardUnitAttack(
    woundedState,
    'enemy',
    CENTER_SLOT_INDEX,
    CENTER_SLOT_INDEX
  );
  assert.equal(normalAtk.event?.ko, true);
  assert.equal(normalAtk.nextState.playerBoard[CENTER_SLOT_INDEX], null);
  const normalEnd = checkBattleGridVictory(normalAtk.nextState);
  assert.equal(normalEnd.finished, true);
  assert.equal(normalEnd.victory, false);

  // With heroesNeverDie: true (default player scope)
  const immortalAtk = resolveBoardUnitAttack(
    woundedState,
    'enemy',
    CENTER_SLOT_INDEX,
    CENTER_SLOT_INDEX,
    undefined,
    undefined,
    undefined,
    { heroesNeverDie: true, heroesNeverDieScope: 'player' }
  );
  assert.equal(immortalAtk.event?.ko, false);
  assert.equal(immortalAtk.nextState.playerBoard[CENTER_SLOT_INDEX]?.currentHealth, 1);
  assert.ok(immortalAtk.nextState.playerBoard[CENTER_SLOT_INDEX]);
  const immortalCheck = checkBattleGridVictory(immortalAtk.nextState, {
    heroesNeverDie: true,
    heroesNeverDieScope: 'player',
  });
  assert.equal(immortalCheck.finished, false);

  // But enemy commander CAN be defeated under 'player' scope
  const woundedEnemyState = {
    ...immortalAtk.nextState,
    enemyBoard: immortalAtk.nextState.enemyBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, currentHealth: 5 } : u
    ),
  };
  const killEnemyAtk = resolveBoardUnitAttack(
    woundedEnemyState,
    'player',
    CENTER_SLOT_INDEX,
    CENTER_SLOT_INDEX,
    undefined,
    undefined,
    undefined,
    { heroesNeverDie: true, heroesNeverDieScope: 'player' }
  );
  assert.equal(killEnemyAtk.event?.ko, true);
  assert.equal(killEnemyAtk.nextState.enemyBoard[CENTER_SLOT_INDEX], null);
  const victoryCheck = checkBattleGridVictory(killEnemyAtk.nextState, {
    heroesNeverDie: true,
    heroesNeverDieScope: 'player',
  });
  assert.equal(victoryCheck.finished, true);
  assert.equal(victoryCheck.victory, true);

  // Under 'both' scope, enemy commander is ALSO immortal
  const killEnemyBothAtk = resolveBoardUnitAttack(
    woundedEnemyState,
    'player',
    CENTER_SLOT_INDEX,
    CENTER_SLOT_INDEX,
    undefined,
    undefined,
    undefined,
    { heroesNeverDie: true, heroesNeverDieScope: 'both' }
  );
  assert.equal(killEnemyBothAtk.event?.ko, false);
  assert.equal(killEnemyBothAtk.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth, 1);
  const bothEndCheck = checkBattleGridVictory(killEnemyBothAtk.nextState, {
    heroesNeverDie: true,
    heroesNeverDieScope: 'both',
  });
  assert.equal(bothEndCheck.finished, false);
});

test('heroesNeverDie protects hero from lethal DoT ticks in processBoardTargetImpactTicks', () => {
  const baseState = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  const heroWithBurn = {
    ...baseState.playerBoard[CENTER_SLOT_INDEX]!,
    currentHealth: 5,
    activeImpacts: [
      {
        effectId: 'burn' as const,
        sourceCardName: 'Flame Titan',
        timing: 'start-of-turn' as const,
        turnsRemaining: 2,
        tickDamage: 50,
        tickHeal: 0,
        speed: 1,
        transparency: 0.9,
        artworkId: 'fire-burning' as const,
      },
    ],
  };

  const stateWithImpact = {
    ...baseState,
    playerBoard: baseState.playerBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX ? heroWithBurn : u
    ),
  };

  const tickRes = processBoardTargetImpactTicks(stateWithImpact, 'player', 'start-of-turn', {
    heroesNeverDie: true,
    heroesNeverDieScope: 'player',
  });

  assert.equal(tickRes.events[0]?.ko, false);
  assert.equal(tickRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.currentHealth, 1);
  assert.ok(tickRes.nextState.playerBoard[CENTER_SLOT_INDEX]);
});

test('Terrabane LVL 1 Slot 3 Transformation locks until Start of Turn 3 (2 turns survived) then evolves to LVL 2', () => {
  const terrabaneLv1 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const terrabaneLv2 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl2')!;
  const baseState = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);

  const withTerrabaneHand = {
    ...baseState,
    playerHand: [terrabaneLv1, ...baseState.playerHand.slice(1)],
  };

  const sumRes = summonCardToSlot(withTerrabaneHand, 'player', 0, 2, 'tb-unit', false, {
    allCardsCostOnePower: true,
  });
  assert.equal(sumRes.summoned, true);
  assert.equal(sumRes.nextState.playerBoard[2]?.turnsSurvived, 0);

  // Turn 1 (0 turns survived): Slot 3 transform is locked and cannot trigger
  const t1Slots = getCardWheelSlots(sumRes.nextState.playerBoard[2]!.card);
  assert.equal(stepNonEmptyWheelSlot(t1Slots, 1, 1, 0), 0);
  const blockedT1 = resolveBoardWheelEffectTrigger(
    {
      ...sumRes.nextState,
      playerBoard: sumRes.nextState.playerBoard.map((u, idx) =>
        idx === 2 && u ? { ...u, hasAttacked: false } : u
      ),
    },
    'player',
    2,
    'transform',
    true,
    undefined,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS
  );
  assert.equal(blockedT1.triggered, false);

  // Turn 2 (1 turn survived): still locked
  const turn2 = beginNextPlayerTurn(sumRes.nextState);
  assert.equal(turn2.playerBoard[2]?.turnsSurvived, 1);
  const blockedT2 = resolveBoardWheelEffectTrigger(
    turn2,
    'player',
    2,
    'transform',
    true,
    undefined,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS
  );
  assert.equal(blockedT2.triggered, false);

  // Start of Turn 3 (2 turns survived): unlocks and transforms into Terrabane LVL 2!
  const turn3 = beginNextPlayerTurn(turn2);
  assert.equal(turn3.turnNumber, 3);
  assert.equal(turn3.playerBoard[2]?.turnsSurvived, 2);
  assert.equal(stepNonEmptyWheelSlot(t1Slots, 1, 1, turn3.playerBoard[2]?.turnsSurvived), 2);

  const evolved = resolveBoardWheelEffectTrigger(
    turn3,
    'player',
    2,
    'transform',
    true,
    undefined,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS
  );
  assert.equal(evolved.triggered, true);
  assert.equal(evolved.event?.transformedFromCard?.id, 'card-terrabane-lvl1');
  assert.equal(evolved.event?.transformedToCard?.id, 'card-terrabane-lvl2');
  assert.equal(evolved.nextState.playerBoard[2]?.card.id, 'card-terrabane-lvl2');
  assert.equal(evolved.nextState.playerBoard[2]?.attack, terrabaneLv2.attack);
  assert.equal(evolved.nextState.playerBoard[2]?.maxHealth, terrabaneLv2.health);
  assert.equal(evolved.nextState.playerBoard[2]?.hasAttacked, true);
});

test('custom Transform turn counts (1 turn and 3 turns) unlock at Turn 2 and Turn 4 respectively', () => {
  const terrabaneLv1 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const oneTurnCard = {
    ...terrabaneLv1,
    effectSlots: terrabaneLv1.effectSlots!.map((s) =>
      s.effectId === 'transform' ? { ...s, value: 1, requiredTurns: 1 } : s
    ),
  };
  const threeTurnCard = {
    ...terrabaneLv1,
    effectSlots: terrabaneLv1.effectSlots!.map((s) =>
      s.effectId === 'transform' ? { ...s, value: 3, requiredTurns: 3 } : s
    ),
  };

  const baseState = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  const seeded = {
    ...baseState,
    playerBoard: baseState.playerBoard.map((u, idx) => {
      if (idx === 1) {
        return {
          uid: 'u-1t',
          card: oneTurnCard,
          currentHealth: oneTurnCard.health,
          maxHealth: oneTurnCard.health,
          attack: oneTurnCard.attack,
          isCommander: false,
          hasAttacked: false,
          turnsSurvived: 0,
        };
      }
      if (idx === 3) {
        return {
          uid: 'u-3t',
          card: threeTurnCard,
          currentHealth: threeTurnCard.health,
          maxHealth: threeTurnCard.health,
          attack: threeTurnCard.attack,
          isCommander: false,
          hasAttacked: false,
          turnsSurvived: 0,
        };
      }
      return u;
    }),
  };

  // Start of Turn 2: 1-turn unlocks, 3-turn stays locked
  const t2 = beginNextPlayerTurn(seeded);
  assert.equal(
    resolveBoardWheelEffectTrigger(t2, 'player', 1, 'transform', true, undefined, undefined, undefined, SEED_CARDS)
      .triggered,
    true
  );
  assert.equal(
    resolveBoardWheelEffectTrigger(t2, 'player', 3, 'transform', true, undefined, undefined, undefined, SEED_CARDS)
      .triggered,
    false
  );

  // Start of Turn 4 (3 turns survived): 3-turn unlocks
  const t4 = beginNextPlayerTurn(beginNextPlayerTurn(t2));
  assert.equal(
    resolveBoardWheelEffectTrigger(t4, 'player', 3, 'transform', true, undefined, undefined, undefined, SEED_CARDS)
      .triggered,
    true
  );
});

test('createInitialBattleGridState honors custom enemyBattleDeck leadHeroId and deck cards', () => {
  const customEnemyIds = [
    'card-dawnblade-lvl1',
    'card-emberfang-lvl1',
    'card-crimsonhorn-lvl1',
    'card-terrabane-lvl1',
    'card-frostveil-lvl1',
    'card-duskweaver-lvl1',
  ];
  const state = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1', 'card-malakor-lvl1'],
    { leadHeroId: 'card-terrabane-lvl1', cardIds: customEnemyIds },
    {
      leadHeroId: 'card-malakor-lvl1',
      cardIds: customEnemyIds,
    }
  );

  assert.equal(state.enemyBoard[CENTER_SLOT_INDEX]?.card.id, 'card-malakor-lvl1');
  assert.equal(state.enemyBoard[CENTER_SLOT_INDEX]?.isCommander, true);
  assert.equal(state.enemyHand.length, 5);
  const firstSixIds = [...state.enemyHand, ...state.enemyDeck].slice(0, customEnemyIds.length).map((c) => c.id);
  assert.deepEqual(firstSixIds, customEnemyIds);
});

test('Terrabane LVL 2 Slot 3 Fury boosts ATK by default +20% and obeys adjustable custom percentages', () => {
  const terrabaneLv2 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl2')!;
  assert.equal(terrabaneLv2.power, 16);
  assert.equal(terrabaneLv2.attack, 18);
  assert.equal(terrabaneLv2.health, 120);

  const lv2Slots = getCardWheelSlots(terrabaneLv2);
  assert.equal(lv2Slots[2].effectId, 'fury');
  assert.equal(lv2Slots[2].value, 20);

  const customLv2 = {
    ...terrabaneLv2,
    effectSlots: lv2Slots.map((s) => (s.slotNumber === 3 ? { ...s, value: 35 } : s)),
  };

  const baseState = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  const seeded = {
    ...baseState,
    playerBoard: baseState.playerBoard.map((u, idx) => {
      if (idx === 1) {
        return {
          uid: 'tb-lv2-default',
          card: terrabaneLv2,
          currentHealth: terrabaneLv2.health,
          maxHealth: terrabaneLv2.health,
          attack: terrabaneLv2.attack,
          isCommander: false,
          hasAttacked: false,
          turnsSurvived: 0,
        };
      }
      if (idx === 3) {
        return {
          uid: 'tb-lv2-custom',
          card: customLv2,
          currentHealth: customLv2.health,
          maxHealth: customLv2.health,
          attack: customLv2.attack,
          isCommander: false,
          hasAttacked: false,
          turnsSurvived: 0,
        };
      }
      return u;
    }),
  };

  const defaultRes = resolveBoardWheelEffectTrigger(
    seeded,
    'player',
    1,
    'fury',
    false,
    undefined,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS
  );
  assert.equal(defaultRes.triggered, true);
  // 18 * 1.20 = 21.6 -> Math.round = 22
  assert.equal(defaultRes.nextState.playerBoard[1]?.attack, Math.round(18 * 1.2));

  const customRes = resolveBoardWheelEffectTrigger(
    defaultRes.nextState,
    'player',
    3,
    'fury',
    false,
    undefined,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS
  );
  assert.equal(customRes.triggered, true);
  // 18 * 1.35 = 24.3 -> Math.round = 24
  assert.equal(customRes.nextState.playerBoard[3]?.attack, Math.round(18 * 1.35));
});

test('findMagneticOpenSlot handles exact hits, padded gap hits, magnetic row snap, occupied skipping, and out-of-band nulls', () => {
  const slotRects = [
    { index: 0, left: 0, right: 80, top: 300, bottom: 420 },
    { index: 1, left: 100, right: 180, top: 300, bottom: 420 },
    { index: 2, left: 200, right: 280, top: 300, bottom: 420 },
  ];
  // Slot 1 is occupied, Slots 0 & 2 are open
  const occupancy = [null, { uid: 'occupied' }, null];

  // Exact hit inside open slot 0
  assert.equal(findMagneticOpenSlot(40, 360, slotRects, occupancy), 0);

  // Gap-tolerant padded hit near slot 2 (190 is between 180 and 200, within 18px padX of slot 2 and slot 1 is occupied)
  assert.equal(findMagneticOpenSlot(190, 360, slotRects, occupancy), 2);

  // Dropping on occupied slot 1 center (140, 360): inside padX of neither open slot, snaps magnetically to nearest open slot (0 vs 2; 140 -> 0 center=40 dist=100, 2 center=240 dist=100; tie picks 0, slightly right 150 picks 2)
  assert.equal(findMagneticOpenSlot(150, 360, slotRects, occupancy), 2);

  // Magnetic snap slightly above/below player row within row margins
  assert.equal(findMagneticOpenSlot(45, 260, slotRects, occupancy), 0);
  assert.equal(findMagneticOpenSlot(240, 465, slotRects, occupancy), 2);

  // Far out of band returns null so cancelling summon drops back to hand
  assert.equal(findMagneticOpenSlot(40, 120, slotRects, occupancy), null);
  assert.equal(findMagneticOpenSlot(600, 360, slotRects, occupancy), null);
});

test('createInitialBattleGridState preserves LVL 2-6 Lead Heroes and deck cards when testMode is enabled', () => {
  const testCards = [
    'card-terrabane-lvl3',
    'card-terrabane-lvl4',
    'card-malakor-lvl3',
    'card-emberfang-lvl5',
    'card-frostveil-lvl6',
    'card-dawnblade-lvl2',
  ];
  const testState = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1'],
    { leadHeroId: 'card-terrabane-lvl2', cardIds: testCards, testMode: true },
    { leadHeroId: 'card-malakor-lvl5', cardIds: testCards, testMode: true }
  );

  assert.equal(testState.playerBoard[CENTER_SLOT_INDEX]?.card.id, 'card-terrabane-lvl2');
  assert.equal(testState.enemyBoard[CENTER_SLOT_INDEX]?.card.id, 'card-malakor-lvl5');
  assert.deepEqual(
    [...testState.playerHand, ...testState.playerDeck].slice(0, testCards.length).map((c) => c.id),
    testCards
  );
  assert.deepEqual(
    [...testState.enemyHand, ...testState.enemyDeck].slice(0, testCards.length).map((c) => c.id),
    testCards
  );

  // Without testMode, LVL 2-6 deck cards are filtered out
  const standardState = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1'],
    { leadHeroId: 'card-terrabane-lvl1', cardIds: testCards, testMode: false }
  );
  assert.equal(
    [...standardState.playerHand, ...standardState.playerDeck].some((c) => testCards.includes(c.id)),
    false
  );
});

test('Field Drag enforces drag-only movement, commander immunity, Malakor LVL 1-3 per-turn limits, and turn reset', () => {
  const malakor1 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;
  const malakor2 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl2')!;
  const malakor3 = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl3')!;
  const normalMonster = SEED_CARDS.find((c) => c.id === 'card-frostveil-lvl1')!;

  const base = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  const seeded = {
    ...base,
    playerPower: 100,
    playerMaxPower: 100,
    playerHand: [normalMonster, malakor1, malakor2, malakor3],
  };

  // Summon normal monster (slot 0), Malakor LVL 1 (slot 1), Malakor LVL 2 (slot 2), Malakor LVL 3 (slot 3)
  let state = summonCardToSlot(seeded, 'player', 0, 0, 'u-normal', true).nextState;
  state = summonCardToSlot(state, 'player', 0, 1, 'u-m1', true).nextState;
  state = summonCardToSlot(state, 'player', 0, 2, 'u-m2', true).nextState;
  state = summonCardToSlot(state, 'player', 0, 3, 'u-m3', true).nextState;

  // Normal monster & Center Hero have 0 drags and are blocked when enforceDragAbility is true
  assert.equal(getUnitRemainingDrags(state.playerBoard[0], 0), 0);
  assert.equal(getUnitRemainingDrags(state.playerBoard[CENTER_SLOT_INDEX], CENTER_SLOT_INDEX), 0);
  assert.equal(
    moveOrSwapBoardUnit(state, 'player', 0, 5, { enforceDragAbility: true }).moved,
    false
  );
  assert.equal(
    moveOrSwapBoardUnit(state, 'player', CENTER_SLOT_INDEX, 5, { enforceDragAbility: true }).moved,
    false
  );

  // Even a Drag monster cannot displace the Center Hero (Slot 4)
  assert.equal(
    moveOrSwapBoardUnit(state, 'player', 1, CENTER_SLOT_INDEX, { enforceDragAbility: true }).moved,
    false
  );

  // Malakor LVL 1 has 1 drag per turn
  assert.equal(getUnitRemainingDrags(state.playerBoard[1], 1), 1);
  const m1Move1 = moveOrSwapBoardUnit(state, 'player', 1, 5, { enforceDragAbility: true });
  assert.equal(m1Move1.moved, true);
  assert.equal(getUnitRemainingDrags(m1Move1.nextState.playerBoard[5], 5), 0);
  // Second drag in same turn is blocked
  assert.equal(
    moveOrSwapBoardUnit(m1Move1.nextState, 'player', 5, 6, { enforceDragAbility: true }).moved,
    false
  );

  // Malakor LVL 2 has 2 drags per turn (swap with normal monster in slot 0, then move to slot 7)
  assert.equal(getUnitRemainingDrags(m1Move1.nextState.playerBoard[2], 2), 2);
  const m2Move1 = moveOrSwapBoardUnit(m1Move1.nextState, 'player', 2, 0, {
    enforceDragAbility: true,
  });
  assert.equal(m2Move1.moved, true);
  assert.equal(m2Move1.action, 'swap');
  assert.equal(getUnitRemainingDrags(m2Move1.nextState.playerBoard[0], 0), 1);
  const m2Move2 = moveOrSwapBoardUnit(m2Move1.nextState, 'player', 0, 7, {
    enforceDragAbility: true,
  });
  assert.equal(m2Move2.moved, true);
  assert.equal(getUnitRemainingDrags(m2Move2.nextState.playerBoard[7], 7), 0);
  assert.equal(
    moveOrSwapBoardUnit(m2Move2.nextState, 'player', 7, 8, { enforceDragAbility: true }).moved,
    false
  );

  // Malakor LVL 3 has 3 drags per turn
  let m3State = m2Move2.nextState;
  assert.equal(getUnitRemainingDrags(m3State.playerBoard[3], 3), 3);
  m3State = moveOrSwapBoardUnit(m3State, 'player', 3, 6, { enforceDragAbility: true }).nextState;
  assert.equal(getUnitRemainingDrags(m3State.playerBoard[6], 6), 2);
  m3State = moveOrSwapBoardUnit(m3State, 'player', 6, 8, { enforceDragAbility: true }).nextState;
  assert.equal(getUnitRemainingDrags(m3State.playerBoard[8], 8), 1);
  m3State = moveOrSwapBoardUnit(m3State, 'player', 8, 3, { enforceDragAbility: true }).nextState;
  assert.equal(getUnitRemainingDrags(m3State.playerBoard[3], 3), 0);
  assert.equal(
    moveOrSwapBoardUnit(m3State, 'player', 3, 6, { enforceDragAbility: true }).moved,
    false
  );

  // Clicking 'drag' on the scroll wheel does not consume hasAttacked
  const wheelDragCheck = resolveBoardWheelEffectTrigger(m3State, 'player', 3, 'drag');
  assert.equal(wheelDragCheck.triggered, false);
  assert.equal(wheelDragCheck.nextState.playerBoard[3]?.hasAttacked, false);

  // Next turn resets all per-turn drag counters
  const nextTurn = beginNextPlayerTurn(m3State);
  assert.equal(getUnitRemainingDrags(nextTurn.playerBoard[5], 5), 1);
  assert.equal(getUnitRemainingDrags(nextTurn.playerBoard[7], 7), 2);
  assert.equal(getUnitRemainingDrags(nextTurn.playerBoard[3], 3), 3);
});

test('Reordered deck cards determine exact opening hand (#1-#5) and sequential draw order (#6+)', () => {
  const orderedIds = [
    'card-dawnblade-lvl1',
    'card-frostveil-lvl1',
    'card-emberfang-lvl1',
    'card-veilwing-lvl1',
    'card-crimsonhorn-lvl1',
    'card-malakor-lvl1',
    'card-blightfang-lvl1',
    'card-duskweaver-lvl1',
    'card-voltreaver-lvl1',
    'card-ironclad-lvl1',
  ];

  // Simulate dragging #6 (Malakor, idx 5) to #1 (Start Hand) and #10 (Ironclad, idx 9) to #6 (first draw)
  const afterDrag1 = reorderDeckCardIds(orderedIds, 5, 0);
  const finalOrder = reorderDeckCardIds(afterDrag1, 9, 5);

  const battle = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1'], {
    leadHeroId: 'card-terrabane-lvl1',
    cardIds: finalOrder,
  });

  // Opening hand matches cards #1..#5 in exact order
  assert.deepEqual(
    battle.playerHand.map((c) => c.id),
    finalOrder.slice(0, 5)
  );
  // Next card in deck is #6 ('card-ironclad-lvl1'), drawn first on Turn 2
  assert.equal(battle.playerDeck[0]?.id, 'card-ironclad-lvl1');
  const turn2 = beginNextPlayerTurn(battle);
  assert.equal(turn2.playerHand[0]?.id, 'card-ironclad-lvl1');
});

test('multi-hero squads place up to five distinct commanders collision-safely on both sides', () => {
  const heroIds = [
    'card-terrabane-lvl1',
    'card-malakor-lvl1',
    'card-dawnblade-lvl1',
    'card-blightfang-lvl1',
    'card-frostveil-lvl1',
  ];
  // Force every hero to prefer the same center slot to exercise collision fallback.
  const heroProfilesByCardId = Object.fromEntries(
    heroIds.map((id) => [id, { startingSlot: 5 }])
  );
  const grid = createInitialBattleGridState(
    SEED_CARDS,
    [],
    {
      leadHeroId: heroIds[0],
      heroIds,
      cardIds: ['card-ironclad-lvl1', 'card-ironclad-lvl1'],
      exactDeckOnly: true,
    },
    {
      leadHeroId: heroIds[1],
      heroIds: [...heroIds].reverse(),
      cardIds: ['card-blightfang-lvl1'],
      exactDeckOnly: true,
    },
    {
      heroConfig: { ...DEFAULT_HERO_CONFIG, heroProfilesByCardId },
    }
  );

  const playerUnits = grid.playerBoard.filter((u): u is NonNullable<typeof u> => Boolean(u));
  const enemyUnits = grid.enemyBoard.filter((u): u is NonNullable<typeof u> => Boolean(u));
  assert.equal(playerUnits.length, 5);
  assert.equal(enemyUnits.length, 5);
  assert.deepEqual(
    playerUnits.map((u) => u.card.id).sort(),
    [...heroIds].sort()
  );
  assert.deepEqual(
    enemyUnits.map((u) => u.card.id).sort(),
    [...heroIds].sort()
  );
  assert.ok(playerUnits.every((u) => u.isCommander));
  assert.ok(enemyUnits.every((u) => u.isCommander));
  // Lead hero takes the shared preferred slot, the rest fan out to different open slots.
  assert.equal(grid.playerBoard[CENTER_SLOT_INDEX]?.card.id, heroIds[0]);
  assert.equal(grid.enemyBoard[CENTER_SLOT_INDEX]?.card.id, heroIds[4]);
  const occupiedPlayerSlots = grid.playerBoard
    .map((u, idx) => (u ? idx : -1))
    .filter((idx) => idx >= 0);
  assert.equal(new Set(occupiedPlayerSlots).size, 5);
});

test('exact campaign decks preserve duplicate and evolved-tier cards without padding and deal in deck order', () => {
  const exactOrder = [
    'card-blightfang-lvl6',
    'card-ironclad-lvl2',
    'card-ironclad-lvl2',
    'card-malakor-lvl6',
    'card-aeliana-lvl1',
    'card-medusara-lvl1',
    'card-blightfang-lvl6',
  ];
  const grid = createInitialBattleGridState(
    SEED_CARDS,
    [],
    {
      leadHeroId: 'card-terrabane-lvl1',
      heroIds: ['card-terrabane-lvl1', 'card-dawnblade-lvl1'],
      cardIds: exactOrder,
      exactDeckOnly: true,
    },
    {
      leadHeroId: 'card-blightfang-lvl1',
      cardIds: exactOrder,
      exactDeckOnly: true,
    }
  );

  assert.deepEqual(
    [...grid.playerHand, ...grid.playerDeck].map((c) => c.id),
    exactOrder
  );
  assert.deepEqual(
    [...grid.enemyHand, ...grid.enemyDeck].map((c) => c.id),
    exactOrder
  );
  assert.deepEqual(
    grid.playerHand.map((c) => c.id),
    exactOrder.slice(0, 5)
  );
  assert.deepEqual(
    grid.playerDeck.map((c) => c.id),
    exactOrder.slice(5)
  );

  // Empty-field intro starts with full deck in deck and deals the first 5 in order.
  const intro = createInitialBattleGridState(
    SEED_CARDS,
    [],
    {
      leadHeroId: 'card-terrabane-lvl1',
      cardIds: exactOrder,
      exactDeckOnly: true,
    },
    {
      leadHeroId: 'card-blightfang-lvl1',
      cardIds: exactOrder,
      exactDeckOnly: true,
    },
    { emptyFieldIntro: true }
  );
  assert.equal(intro.playerHand.length, 0);
  assert.deepEqual(intro.playerDeck.map((c) => c.id), exactOrder);
  const dealt = dealOpeningHandsFromDecks(intro, 5);
  assert.deepEqual(dealt.playerHand.map((c) => c.id), exactOrder.slice(0, 5));
  assert.deepEqual(dealt.playerDeck.map((c) => c.id), exactOrder.slice(5));
  assert.deepEqual(dealt.enemyHand.map((c) => c.id), exactOrder.slice(0, 5));
  assert.deepEqual(dealt.enemyDeck.map((c) => c.id), exactOrder.slice(5));
});

test('Extract Z3 Super Power & Upgrade Super Power scale hold cap (2s -> 4s -> 6s) and rock barrage tiers', () => {
  assert.equal(clampSlotDurationMs(6000, 'super-power'), MAX_SUPER_POWER_CAP_MS);
  assert.equal(clampSlotDurationMs(6000, 'burn'), 3000);
  assert.equal(getSuperPowerTierFromHoldMs(1800), 1);
  assert.equal(getSuperPowerTierFromHoldMs(2000), 1);
  assert.equal(getSuperPowerTierFromHoldMs(2200), 2);
  assert.equal(getSuperPowerTierFromHoldMs(4000), 2);
  assert.equal(getSuperPowerTierFromHoldMs(4200), 3);
  assert.equal(getSuperPowerTierFromHoldMs(6000), 3);

  const terrabaneLv6 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl6')!;
  const enemyFiller = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl4')!;
  const baseState = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl6']);
  const seeded = {
    ...baseState,
    enemyBoard: baseState.enemyBoard.map((u, idx) => {
      if (idx === 0 || idx === 3 || idx === 5) {
        return {
          uid: `e-tank-${idx}`,
          card: enemyFiller,
          currentHealth: 1000,
          maxHealth: 1000,
          attack: enemyFiller.attack,
          isCommander: false,
          hasAttacked: false,
          turnsSurvived: 0,
        };
      }
      if (idx === CENTER_SLOT_INDEX && u) {
        return { ...u, currentHealth: 1200, maxHealth: 1200 };
      }
      return u;
    }),
  };

  const heroUnit = seeded.playerBoard[CENTER_SLOT_INDEX]!;
  assert.equal(heroUnit.card.id, terrabaneLv6.id);
  assert.equal(getUnitSuperPowerCapMs(heroUnit), MIN_SUPER_POWER_CAP_MS);

  // Attempting to hold 6s before upgrading stays clamped at 2s (Tier 1 single target)
  const tier1Res = resolveBoardWheelEffectTrigger(
    seeded,
    'player',
    CENTER_SLOT_INDEX,
    'super-power',
    false,
    85,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS,
    6000
  );
  assert.equal(tier1Res.triggered, true);
  assert.equal(tier1Res.superPowerTier, 1);
  assert.equal(tier1Res.splashEvents?.length ?? 0, 0);
  const t1Metrics = computeSuperPowerStrikeMetrics(heroUnit.attack, 85, 2000, 1);
  assert.equal(tier1Res.event?.damage, t1Metrics.primaryDamage);
  // Hero Guard: Tier 1 single-target strikes nearest monster (slot 3) while monsters guard the Enemy Hero
  assert.equal(tier1Res.event?.toSlot, 3);
  assert.equal(tier1Res.nextState.enemyBoard[0]?.currentHealth, 1000);
  assert.equal(tier1Res.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth, 1200);

  // First Upgrade Super Power -> 4s cap
  const upg1 = resolveBoardWheelEffectTrigger(
    seeded,
    'player',
    CENTER_SLOT_INDEX,
    'upgrade-super-power',
    false,
    2
  );
  assert.equal(upg1.triggered, true);
  assert.equal(upg1.superPowerCapMs, 4000);
  assert.equal(getUnitSuperPowerCapMs(upg1.nextState.playerBoard[CENTER_SLOT_INDEX]), 4000);

  const refreshedAfterUpg1 = {
    ...upg1.nextState,
    playerBoard: upg1.nextState.playerBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, hasAttacked: false } : u
    ),
  };

  // Holding 4s unleashes Tier 2 rock fire targeting nearest monster (slot 3) + burn;
  // Hero Guard keeps the Enemy Commander on slot 4 untouched and unburned while monsters live.
  const tier2Res = resolveBoardWheelEffectTrigger(
    refreshedAfterUpg1,
    'player',
    CENTER_SLOT_INDEX,
    'super-power',
    false,
    85,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS,
    4000
  );
  assert.equal(tier2Res.triggered, true);
  assert.equal(tier2Res.superPowerTier, 2);
  assert.equal(tier2Res.event?.toSlot, 3);
  assert.equal(tier2Res.splashEvents?.length, 0);
  assert.ok((tier2Res.nextState.enemyBoard[3]?.currentHealth ?? 1000) < 1000);
  assert.equal(tier2Res.nextState.enemyBoard[3]?.activeImpacts?.[0]?.effectId, 'burn');
  assert.equal(tier2Res.nextState.enemyBoard[0]?.currentHealth, 1000);
  assert.equal(tier2Res.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth, 1200);
  assert.equal(tier2Res.nextState.enemyBoard[CENTER_SLOT_INDEX]?.activeImpacts?.length ?? 0, 0);

  // When center slot 4 is a monster (not a guarded Hero), Tier 2 splashes adjacent monsters (slots 3 and 5)
  const allMonstersCenter = {
    ...refreshedAfterUpg1,
    enemyBoard: refreshedAfterUpg1.enemyBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, isCommander: false } : u
    ),
  };
  const tier2AdjacentRes = resolveBoardWheelEffectTrigger(
    allMonstersCenter,
    'player',
    CENTER_SLOT_INDEX,
    'super-power',
    false,
    85,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS,
    4000
  );
  assert.equal(tier2AdjacentRes.triggered, true);
  assert.equal(tier2AdjacentRes.superPowerTier, 2);
  assert.equal(tier2AdjacentRes.splashEvents?.length, 2);
  assert.ok((tier2AdjacentRes.nextState.enemyBoard[3]?.currentHealth ?? 1000) < 1000);
  assert.ok((tier2AdjacentRes.nextState.enemyBoard[5]?.currentHealth ?? 1000) < 1000);
  assert.equal(tier2AdjacentRes.nextState.enemyBoard[0]?.currentHealth, 1000);
  assert.equal(tier2AdjacentRes.nextState.enemyBoard[CENTER_SLOT_INDEX]?.activeImpacts?.[0]?.effectId, 'burn');

  // Second Upgrade Super Power -> 6s max cap
  const upg2 = resolveBoardWheelEffectTrigger(
    refreshedAfterUpg1,
    'player',
    CENTER_SLOT_INDEX,
    'upgrade-super-power',
    false,
    2
  );
  assert.equal(upg2.triggered, true);
  assert.equal(upg2.superPowerCapMs, 6000);

  // Third upgrade blocked since 6s is max
  const upg3Blocked = resolveBoardWheelEffectTrigger(
    {
      ...upg2.nextState,
      playerBoard: upg2.nextState.playerBoard.map((u, idx) =>
        idx === CENTER_SLOT_INDEX && u ? { ...u, hasAttacked: false } : u
      ),
    },
    'player',
    CENTER_SLOT_INDEX,
    'upgrade-super-power',
    false,
    2
  );
  assert.equal(upg3Blocked.triggered, false);

  // Full 6s hold hits primary monster (slot 3) + ALL other monsters (slots 0, 5), keeping guarded Hero untouched
  const tier3Res = resolveBoardWheelEffectTrigger(
    {
      ...upg2.nextState,
      playerBoard: upg2.nextState.playerBoard.map((u, idx) =>
        idx === CENTER_SLOT_INDEX && u ? { ...u, hasAttacked: false } : u
      ),
    },
    'player',
    CENTER_SLOT_INDEX,
    'super-power',
    false,
    85,
    DEFAULT_TARGET_IMPACTS,
    undefined,
    SEED_CARDS,
    6000
  );
  assert.equal(tier3Res.triggered, true);
  assert.equal(tier3Res.superPowerTier, 3);
  assert.equal(tier3Res.event?.toSlot, 3);
  assert.equal(tier3Res.splashEvents?.length, 2);
  assert.ok((tier3Res.nextState.enemyBoard[0]?.currentHealth ?? 1000) < 1000);
  assert.ok((tier3Res.nextState.enemyBoard[5]?.currentHealth ?? 1000) < 1000);
  assert.equal(tier3Res.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth, 1200);
});

test('heroNoAttack zeroes player commander attack, blocks unarmed strike, and still allows utility abilities', () => {
  const unarmedState = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1'],
    undefined,
    undefined,
    { heroNoAttack: true }
  );

  const playerHero = unarmedState.playerBoard[CENTER_SLOT_INDEX];
  assert.ok(playerHero);
  assert.equal(playerHero?.attack, 0);
  // Enemy boss keeps its own attack unless enemy card itself has 0 attack
  assert.ok((unarmedState.enemyBoard[CENTER_SLOT_INDEX]?.attack ?? 0) > 0);

  // Unarmed basic strike is blocked
  const strikeRes = resolveBoardUnitAttack(
    unarmedState,
    'player',
    CENTER_SLOT_INDEX,
    CENTER_SLOT_INDEX,
    'strike'
  );
  assert.equal(strikeRes.event, null);
  assert.equal(strikeRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.hasAttacked, false);

  // Utility wheel abilities (like shield) remain usable
  const shieldRes = resolveBoardWheelEffectTrigger(
    unarmedState,
    'player',
    CENTER_SLOT_INDEX,
    'shield'
  );
  assert.equal(shieldRes.triggered, true);
  assert.ok(
    (shieldRes.nextState.playerBoard[CENTER_SLOT_INDEX]?.currentHealth ?? 0) >
      (playerHero?.currentHealth ?? 0)
  );
});

test('Spell Scroll cards cannot be summoned to slots, are skipped by AI summon picker, and resolve castSpellCard effects', () => {
  const soulReaping = SEED_SPELL_CARDS.find((c) => c.id === 'card-spell-soul-reaping')!;
  const cinderTempest = SEED_SPELL_CARDS.find((c) => c.id === 'card-spell-cinder-tempest')!;
  const glacialWard = SEED_SPELL_CARDS.find((c) => c.id === 'card-spell-glacial-ward')!;
  const aetherSurge = SEED_SPELL_CARDS.find((c) => c.id === 'card-spell-aether-surge')!;
  const venomBlight = SEED_SPELL_CARDS.find((c) => c.id === 'card-spell-venom-blight')!;

  let state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  state = {
    ...state,
    playerPower: 6,
    playerHand: [soulReaping, cinderTempest, glacialWard, aetherSurge, venomBlight],
    enemyHand: [soulReaping, cinderTempest],
    enemyPower: 10,
  };

  // Spells cannot be summoned as board units
  const summonBlocked = summonCardToSlot(state, 'player', 0, 2, 'spell-unit-nope');
  assert.equal(summonBlocked.summoned, false);
  assert.equal(summonBlocked.nextState.playerBoard[2], null);

  // Enemy AI skips spell cards when picking units to summon
  assert.equal(pickEnemySummonHandIndex(state), -1);

  // Targeting validation respects enemy-unit vs ally-unit
  const playerHero = state.playerBoard[CENTER_SLOT_INDEX]!;
  const enemyBoss = state.enemyBoard[CENTER_SLOT_INDEX]!;
  assert.equal(canSpellTargetUnit(soulReaping, 'enemy', enemyBoss, 'player'), true);
  assert.equal(canSpellTargetUnit(soulReaping, 'player', playerHero, 'player'), false);
  assert.equal(canSpellTargetUnit(glacialWard, 'player', playerHero, 'player'), true);
  assert.equal(canSpellTargetUnit(glacialWard, 'enemy', enemyBoss, 'player'), false);

  // Soul Reaping refuses targets with Power > 10
  state.enemyBoard[CENTER_SLOT_INDEX] = {
    ...enemyBoss,
    card: { ...enemyBoss.card, power: 14 },
    currentHealth: 240,
    maxHealth: 240,
  };
  const reapFail = castSpellCard(state, 'player', 0, 'enemy', CENTER_SLOT_INDEX);
  assert.equal(reapFail.cast, false);
  assert.equal(reapFail.reason, 'TARGET_TOO_HIGH_POWER');

  // Legacy slay-below-hp custom spells still enforce TARGET_TOO_HIGH_HP
  const legacyHpReap = {
    ...soulReaping,
    id: 'custom-legacy-hp-reap',
    spellEffect: {
      kind: 'slay-below-hp' as const,
      targetScope: 'enemy-unit' as const,
      thresholdHp: 200,
      bonusPower: 2,
    },
  };
  const legacyFail = castSpellCard(
    { ...state, playerHand: [legacyHpReap] },
    'player',
    0,
    'enemy',
    CENTER_SLOT_INDEX
  );
  assert.equal(legacyFail.cast, false);
  assert.equal(legacyFail.reason, 'TARGET_TOO_HIGH_HP');

  // Place a tanky non-commander enemy in slot 1 (Power 8 <= 10, even with high HP) and cast Soul Reaping -> destroy + +2 Power
  const gruntCard = SEED_CARDS.find((c) => c.id === 'card-frostveil-lvl1')!;
  state.enemyBoard[1] = {
    uid: 'enemy-grunt-1',
    card: gruntCard,
    attack: 20,
    currentHealth: 260,
    maxHealth: 260,
    isCommander: false,
    hasAttacked: false,
  };
  const reapOk = castSpellCard(state, 'player', 0, 'enemy', 1);
  assert.equal(reapOk.cast, true);
  assert.equal(reapOk.bonusPowerAdded, 2);
  // Started with 6 Power, spent 2, gained +2 => still 6
  assert.equal(reapOk.nextState.playerPower, 6);
  assert.equal(reapOk.nextState.enemyBoard[1], null);
  assert.ok(reapOk.nextState.enemyGraveyard.some((c) => c.id === gruntCard.id));
  assert.ok(reapOk.nextState.playerGraveyard.some((c) => c.id === soulReaping.id));

  // Cast Cinder Tempest (now index 0 after Soul Reaping left hand) -> AoE hits enemy commander
  const beforeBossHp = reapOk.nextState.enemyBoard[CENTER_SLOT_INDEX]!.currentHealth;
  const cinderRes = castSpellCard(reapOk.nextState, 'player', 0);
  assert.equal(cinderRes.cast, true);
  assert.equal(
    cinderRes.nextState.enemyBoard[CENTER_SLOT_INDEX]!.currentHealth,
    beforeBossHp - 75
  );

  // Cast Glacial Ward (now index 0) on player commander -> adds +140 Armor Shield
  const beforePlayerHp = cinderRes.nextState.playerBoard[CENTER_SLOT_INDEX]!.currentHealth;
  const wardRes = castSpellCard(
    { ...cinderRes.nextState, playerPower: 6 },
    'player',
    0,
    'player',
    CENTER_SLOT_INDEX
  );
  assert.equal(wardRes.cast, true);
  assert.equal(
    wardRes.nextState.playerBoard[CENTER_SLOT_INDEX]!.currentHealth,
    beforePlayerHp + 140
  );

  // Cast Venom Blight (now index 1, after Aether Surge at 0) -> inflicts poison DoT & ticks
  const blightRes = castSpellCard(
    { ...wardRes.nextState, playerPower: 6 },
    'player',
    1,
    'enemy',
    CENTER_SLOT_INDEX,
    undefined,
    DEFAULT_TARGET_IMPACTS
  );
  assert.equal(blightRes.cast, true);
  const poisonedBoss = blightRes.nextState.enemyBoard[CENTER_SLOT_INDEX]!;
  assert.ok(poisonedBoss.activeImpacts?.some((i) => i.effectId === 'poison' && i.tickDamage === 45));

  const tickRes = processBoardTargetImpactTicks(blightRes.nextState, 'enemy', 'start-of-turn');
  assert.equal(
    tickRes.nextState.enemyBoard[CENTER_SLOT_INDEX]!.currentHealth,
    poisonedBoss.currentHealth - 45
  );

  // Cast Aether Surge (index 0) -> draws 2 cards and adds +2 Power
  const surgeInputState = {
    ...tickRes.nextState,
    playerPower: 4,
    playerHand: [aetherSurge],
  };
  const surgeRes = castSpellCard(surgeInputState, 'player', 0);
  assert.equal(surgeRes.cast, true);
  assert.equal(surgeRes.drawn, 2);
  assert.equal(surgeRes.nextState.playerHand.length, 2);
  // 4 power - 2 cost + 2 bonus = 4
  assert.equal(surgeRes.nextState.playerPower, 4);
});

test('Hero Role overrides affect only Slot 5 Commander while identical card copies in deck keep base stats and transform', () => {
  const terrabaneLv1 = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const blightfangLv1 = SEED_CARDS.find((c) => c.id === 'card-blightfang-lvl1')!;

  const heroConfig = {
    ...DEFAULT_HERO_CONFIG,
    heroOverridesEnabled: true,
    heroCardIds: ['card-terrabane-lvl1', 'card-blightfang-lvl1'],
    heroProfilesByCardId: {
      'card-terrabane-lvl1': {
        customHealth: 200,
        customAttack: 5,
        canAttack: true,
        allowTransform: false,
      },
      'card-blightfang-lvl1': {
        customHealth: 180,
        customAttack: 12,
        canAttack: false,
        allowTransform: false,
      },
    },
  };

  let state = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1'],
    {
      leadHeroId: 'card-terrabane-lvl1',
      cardIds: Array(10).fill('card-terrabane-lvl1'),
      exactDeckOnly: true,
    },
    {
      leadHeroId: 'card-blightfang-lvl1',
      cardIds: Array(10).fill('card-blightfang-lvl1'),
      exactDeckOnly: true,
    },
    { heroConfig }
  );

  // Slot 5 Commanders receive overridden Hero Role stats
  const playerCommander = state.playerBoard[CENTER_SLOT_INDEX]!;
  assert.equal(playerCommander.maxHealth, 200);
  assert.equal(playerCommander.currentHealth, 200);
  assert.equal(playerCommander.attack, 5);
  assert.equal(playerCommander.canAttack, true);
  assert.equal(playerCommander.allowTransform, false);

  // Enemy Commander with canAttack: false gets 0 attack and is skipped by AI attacker selection
  const enemyCommander = state.enemyBoard[CENTER_SLOT_INDEX]!;
  assert.equal(enemyCommander.maxHealth, 180);
  assert.equal(enemyCommander.attack, 0);
  assert.equal(enemyCommander.canAttack, false);
  assert.equal(pickEnemyAttackPair(state), null);

  // Summon a regular deck copy of Terrabane LVL 1 into Slot 0 -> MUST keep base card stats & transform
  state = {
    ...state,
    playerPower: Math.max(20, terrabaneLv1.power),
    playerHand: [terrabaneLv1],
  };
  const summonRes = summonCardToSlot(state, 'player', 0, 0, 'normal-terrabane-unit');
  assert.equal(summonRes.summoned, true);
  const summonedCopy = summonRes.nextState.playerBoard[0]!;
  assert.equal(summonedCopy.isCommander, false);
  assert.equal(summonedCopy.maxHealth, terrabaneLv1.health);
  assert.equal(summonedCopy.attack, terrabaneLv1.attack);
  assert.notEqual(summonedCopy.maxHealth, 200);

  // Advance turns so both Slot 5 Commander and Slot 0 unit have 2+ turnsSurvived
  const agedState: typeof state = {
    ...summonRes.nextState,
    playerBoard: summonRes.nextState.playerBoard.map((u) =>
      u ? { ...u, turnsSurvived: 3, hasAttacked: false } : null
    ),
  };

  // Commander transform is blocked when allowTransform === false
  const cmdTransform = resolveBoardWheelEffectTrigger(
    agedState,
    'player',
    CENTER_SLOT_INDEX,
    'transform',
    false,
    1,
    undefined,
    undefined,
    SEED_CARDS
  );
  assert.equal(cmdTransform.triggered, false);
  assert.equal(cmdTransform.nextState.playerBoard[CENTER_SLOT_INDEX]?.card.id, terrabaneLv1.id);

  // Normal unit copy transforms cleanly into Lv. 2!
  const unitTransform = resolveBoardWheelEffectTrigger(
    agedState,
    'player',
    0,
    'transform',
    false,
    1,
    undefined,
    undefined,
    SEED_CARDS
  );
  assert.equal(unitTransform.triggered, true);
  assert.equal(unitTransform.nextState.playerBoard[0]?.card.id, 'card-terrabane-lvl2');

  // Enemy Commander keeps base card stats when heroOverridesEnabled is false
  const unoverriddenState = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1'],
    { leadHeroId: 'card-terrabane-lvl1', exactDeckOnly: true, cardIds: [] },
    { leadHeroId: 'card-blightfang-lvl1', exactDeckOnly: true, cardIds: [] },
    {
      heroConfig: {
        ...heroConfig,
        heroOverridesEnabled: false,
      },
    }
  );
  assert.equal(unoverriddenState.playerBoard[CENTER_SLOT_INDEX]?.maxHealth, terrabaneLv1.health);
  assert.equal(unoverriddenState.playerBoard[CENTER_SLOT_INDEX]?.attack, terrabaneLv1.attack);
  assert.equal(unoverriddenState.enemyBoard[CENTER_SLOT_INDEX]?.maxHealth, blightfangLv1.health);
  assert.equal(unoverriddenState.enemyBoard[CENTER_SLOT_INDEX]?.attack, blightfangLv1.attack);
});

test('Spells with any-unit target either side and attach custom spellImpactEffect onto surviving targets', () => {
  const cinderTempest = SEED_SPELL_CARDS.find((c) => c.id === 'card-spell-cinder-tempest')!;
  const anyUnitBurnSpell = {
    ...cinderTempest,
    id: 'spell-custom-any-unit',
    name: 'ASHEN DECREE',
    power: 1,
    spellTarget: 'any-unit' as const,
    spellEffect: { kind: 'damage' as const, value: 40, durationTurns: 2 },
    spellImpactEffect: 'burn' as const,
  };
  const aoeCurseSpell = {
    ...cinderTempest,
    id: 'spell-custom-aoe-curse',
    name: 'GLOOM STORM',
    power: 1,
    spellTarget: 'all-enemies' as const,
    spellEffect: { kind: 'aoe-damage' as const, value: 30, durationTurns: 3 },
    spellImpactEffect: 'curse' as const,
  };

  let state = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  const playerHero = state.playerBoard[CENTER_SLOT_INDEX]!;
  const enemyBoss = state.enemyBoard[CENTER_SLOT_INDEX]!;

  // any-unit validates both ally and enemy board units
  assert.equal(canSpellTargetUnit(anyUnitBurnSpell, 'player', playerHero, 'player'), true);
  assert.equal(canSpellTargetUnit(anyUnitBurnSpell, 'enemy', enemyBoss, 'player'), true);

  state = {
    ...state,
    playerPower: 10,
    playerHand: [anyUnitBurnSpell, aoeCurseSpell],
  };

  // Targeted hit on enemy commander leaves it alive with custom burn impact attached
  const singleRes = castSpellCard(
    state,
    'player',
    0,
    'enemy',
    CENTER_SLOT_INDEX,
    undefined,
    DEFAULT_TARGET_IMPACTS
  );
  assert.equal(singleRes.cast, true);
  const burnedBoss = singleRes.nextState.enemyBoard[CENTER_SLOT_INDEX]!;
  assert.equal(burnedBoss.currentHealth, enemyBoss.currentHealth - 40);
  assert.ok(burnedBoss.activeImpacts?.some((i) => i.effectId === 'burn' && i.turnsRemaining === 2));

  // AoE spell attaches custom curse impact to surviving enemy targets
  const aoeRes = castSpellCard(
    singleRes.nextState,
    'player',
    0,
    undefined,
    undefined,
    undefined,
    DEFAULT_TARGET_IMPACTS
  );
  assert.equal(aoeRes.cast, true);
  const cursedBoss = aoeRes.nextState.enemyBoard[CENTER_SLOT_INDEX]!;
  assert.equal(cursedBoss.currentHealth, burnedBoss.currentHealth - 30);
  assert.ok(cursedBoss.activeImpacts?.some((i) => i.effectId === 'curse' && i.turnsRemaining === 3));
});

test('Hero custom startingSlot places Hero in chosen slot and leaves Slot 5 as a normal unit slot', () => {
  const ironclad = SEED_CARDS.find((c) => c.id === 'card-ironclad-lvl1')!;
  const cinderTempest = SEED_SPELL_CARDS.find((c) => c.id === 'card-spell-cinder-tempest')!;
  const customHeroConfig = {
    ...DEFAULT_HERO_CONFIG,
    heroProfilesByCardId: {
      'card-terrabane-lvl1': { startingSlot: 2 },
    },
  };

  let state = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1'],
    { leadHeroId: 'card-terrabane-lvl1', cardIds: Array(10).fill('card-ironclad-lvl1'), exactDeckOnly: true },
    { leadHeroId: 'card-blightfang-lvl1', cardIds: Array(10).fill('card-ironclad-lvl1'), exactDeckOnly: true },
    { heroConfig: customHeroConfig }
  );

  // Terrabane spawns in Slot 2 (index 1); Slot 5 (index 4) is empty & normal!
  assert.equal(state.playerBoard[1]?.isCommander, true);
  assert.equal(state.playerBoard[1]?.card.id, 'card-terrabane-lvl1');
  assert.equal(state.playerBoard[CENTER_SLOT_INDEX], null);

  // Dragging Hero from Slot 2 is forbidden
  assert.equal(getUnitRemainingDrags(state.playerBoard[1], 1), 0);
  const heroMove = moveOrSwapBoardUnit(state, 'player', 1, 0);
  assert.equal(heroMove.moved, false);

  // Summoning a monster directly into Slot 5 (index 4) works normally & monster can move out of Slot 5
  state = {
    ...state,
    playerPower: 20,
    playerHand: [ironclad, cinderTempest],
  };
  const summonSlot5 = summonCardToSlot(state, 'player', 0, CENTER_SLOT_INDEX, 'slot5-monster');
  assert.equal(summonSlot5.summoned, true);
  assert.equal(summonSlot5.nextState.playerBoard[CENTER_SLOT_INDEX]?.isCommander, false);

  const monsterMoveOut = moveOrSwapBoardUnit(
    summonSlot5.nextState,
    'player',
    CENTER_SLOT_INDEX,
    2,
    { enforceDragAbility: false }
  );
  assert.equal(monsterMoveOut.moved, true);
  assert.equal(monsterMoveOut.nextState.playerBoard[2]?.uid, 'slot5-monster');

  // Spell cast originates from Hero's Slot 2 (index 1) rather than hardcoded index 4
  const spellCast = castSpellCard(monsterMoveOut.nextState, 'player', 0);
  assert.equal(spellCast.cast, true);
  assert.equal(spellCast.events[0]?.fromSlot, 1);

  // heroesNeverDie protects Hero at Slot 2, not a normal monster at Slot 5
  const stateWithSlot5Unit = {
    ...summonSlot5.nextState,
    enemyBoard: summonSlot5.nextState.enemyBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, attack: 9999 } : u
    ),
    playerBoard: summonSlot5.nextState.playerBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, currentHealth: 10 } : u
    ),
  };
  const lethalOnSlot5 = resolveBoardUnitAttack(
    stateWithSlot5Unit,
    'enemy',
    CENTER_SLOT_INDEX,
    CENTER_SLOT_INDEX,
    undefined,
    undefined,
    undefined,
    { heroesNeverDie: true, heroesNeverDieScope: 'player' }
  );
  assert.equal(lethalOnSlot5.nextState.playerBoard[CENTER_SLOT_INDEX], null);

  const nearDeathHero = {
    ...lethalOnSlot5.nextState,
    enemyBoard: lethalOnSlot5.nextState.enemyBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, hasAttacked: false } : u
    ),
    playerBoard: lethalOnSlot5.nextState.playerBoard.map((u, idx) =>
      idx === 1 && u ? { ...u, currentHealth: 5 } : u
    ),
  };
  const lethalOnHeroSlot2 = resolveBoardUnitAttack(
    nearDeathHero,
    'enemy',
    CENTER_SLOT_INDEX,
    1,
    undefined,
    undefined,
    undefined,
    { heroesNeverDie: true, heroesNeverDieScope: 'player' }
  );
  assert.equal(lethalOnHeroSlot2.nextState.playerBoard[1]?.currentHealth, 1);
});

test('emptyFieldIntro initializes blank boards and hands, then supports progressive summoning & opening deal', () => {
  const terrabane = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const blightfang = SEED_CARDS.find((c) => c.id === 'card-blightfang-lvl1')!;

  const introState = createInitialBattleGridState(
    SEED_CARDS,
    ['card-terrabane-lvl1'],
    { leadHeroId: 'card-terrabane-lvl1' },
    { leadHeroId: 'card-blightfang-lvl1' },
    { emptyFieldIntro: true }
  );

  assert.equal(introState.playerBoard.every((u) => u === null), true);
  assert.equal(introState.enemyBoard.every((u) => u === null), true);
  assert.equal(introState.playerHand.length, 0);
  assert.equal(introState.enemyHand.length, 0);
  assert.ok(introState.playerDeck.length >= 5);
  assert.ok(introState.enemyDeck.length >= 5);

  const step1 = summonSpecificCardToBoardSlot(introState, 'enemy', blightfang, 4, 'dlg-e-hero', true);
  assert.equal(step1.summoned, true);
  assert.equal(step1.nextState.enemyBoard[4]?.card.id, 'card-blightfang-lvl1');

  const step2 = summonSpecificCardToBoardSlot(step1.nextState, 'player', terrabane, 1, 'dlg-p-hero', true);
  assert.equal(step2.summoned, true);
  assert.equal(step2.nextState.playerBoard[1]?.card.id, 'card-terrabane-lvl1');

  const dealt = dealOpeningHandsFromDecks(step2.nextState, 5);
  assert.equal(dealt.playerHand.length, 5);
  assert.equal(dealt.enemyHand.length, 5);
});

test('enemy drawCardForSide skips 3rd+ duplicate clutter when varied cards remain in enemyDeck', () => {
  const medusara = SEED_CARDS.find((c) => c.id === 'card-medusara-lvl1') ?? SEED_CARDS[0];
  const aeliana = SEED_CARDS.find((c) => c.id === 'card-aeliana-lvl1') ?? SEED_CARDS[1];
  const ironclad = SEED_CARDS.find((c) => c.id === 'card-ironclad-lvl1') ?? SEED_CARDS[2];

  const base = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);
  const cloggedState = {
    ...base,
    enemyHand: [medusara, medusara, aeliana],
    enemyDeck: [medusara, medusara, medusara, ironclad],
  };

  const afterDraw = drawCardForSide(cloggedState, 'enemy');
  assert.equal(afterDraw.enemyHand[0].id, ironclad.id);
  assert.equal(
    afterDraw.enemyHand.filter((c) => c.id === medusara.id).length,
    2
  );
});

test('smart adaptive AI plays best Power/field card, casts lethal/removal spells, targets lethal & uses wheel transform', () => {
  const ironclad = SEED_CARDS.find((c) => c.id === 'card-ironclad-lvl1')!;
  const malakor = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1')!;
  const frostveil = SEED_CARDS.find((c) => c.id === 'card-frostveil-lvl1')!;
  const boltSpell = SEED_SPELL_CARDS.find((c) => c.spellEffect?.kind === 'damage') ?? SEED_SPELL_CARDS[0];
  const healSpell = SEED_SPELL_CARDS.find((c) => c.spellEffect?.kind === 'heal');

  const base = createInitialBattleGridState(SEED_CARDS, ['card-terrabane-lvl1']);

  // 1) Picks highest-impact affordable card based on Power & combat stats
  const weakUnit = { ...ironclad, id: 'weak-1', power: 2, attack: 20, health: 40 };
  const strongUnit = { ...malakor, id: 'strong-6', power: 6, attack: 160, health: 240 };
  const powerState = {
    ...base,
    enemyPower: 6,
    enemyHand: [weakUnit, strongUnit],
  };
  assert.equal(pickEnemySummonHandIndex(powerState, false), 1);

  // 2) Casts lethal / removal spell onto a low-HP player threat instead of wasting heal on full HP allies
  const removalState = {
    ...base,
    enemyPower: 8,
    enemyHand: [
      ...(healSpell ? [healSpell] : []),
      { ...boltSpell, power: 2, spellTarget: 'enemy-unit' as const, spellEffect: { kind: 'damage' as const, value: 150 } },
    ],
    playerBoard: base.playerBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, currentHealth: 110 } : u
    ),
  };
  const playDecision = pickBestEnemyHandPlay(removalState, false);
  assert.ok(playDecision);
  assert.equal(playDecision?.kind, 'spell');
  if (playDecision?.kind === 'spell') {
    assert.equal(playDecision.targetSlot, CENTER_SLOT_INDEX);
  }

  // 3) Hero Guard Rule: pickEnemyAttackPair must target player monsters first even if Commander is wounded
  const lethalAttackState = {
    ...base,
    enemyBoard: base.enemyBoard.map((u, idx) => {
      if (idx === 0) {
        return {
          uid: 'e-flank',
          card: strongUnit,
          currentHealth: 200,
          maxHealth: 200,
          attack: 120,
          isCommander: false,
          hasAttacked: false,
          turnsSurvived: 1,
        };
      }
      if (idx === CENTER_SLOT_INDEX && u) {
        return { ...u, hasAttacked: true };
      }
      return u;
    }),
    playerBoard: base.playerBoard.map((u, idx) => {
      if (idx === 0) {
        return {
          uid: 'p-wall',
          card: ironclad,
          currentHealth: 500,
          maxHealth: 500,
          attack: 10,
          isCommander: false,
          hasAttacked: false,
          turnsSurvived: 1,
        };
      }
      if (idx === CENTER_SLOT_INDEX && u) {
        return { ...u, currentHealth: 30 };
      }
      return u;
    }),
  };
  const atkPair = pickEnemyAttackPair(lethalAttackState);
  assert.deepEqual(atkPair, { attackerSlot: 0, targetSlot: 0 });
  // Direct attack on player Hero while monster p-wall is alive is blocked
  const blockedEnemyHit = resolveBoardUnitAttack(lethalAttackState, 'enemy', 0, CENTER_SLOT_INDEX);
  assert.equal(blockedEnemyHit.event, null);
  // Once player monster is destroyed, enemy AI targets the exposed Player Commander
  const exposedPlayerState = {
    ...lethalAttackState,
    playerBoard: lethalAttackState.playerBoard.map((u, idx) => (idx === 0 ? null : u)),
  };
  assert.deepEqual(pickEnemyAttackPair(exposedPlayerState), {
    attackerSlot: 0,
    targetSlot: CENTER_SLOT_INDEX,
  });
  // Symmetrically, player cannot attack enemy Hero while an enemy monster (slot 0) is alive
  const blockedPlayerHit = resolveBoardUnitAttack(
    lethalAttackState,
    'player',
    CENTER_SLOT_INDEX,
    CENTER_SLOT_INDEX
  );
  assert.equal(blockedPlayerHit.event, null);
  const exposedEnemyState = {
    ...lethalAttackState,
    enemyBoard: lethalAttackState.enemyBoard.map((u, idx) => (idx === 0 ? null : u)),
  };
  assert.ok(
    resolveBoardUnitAttack(exposedEnemyState, 'player', CENTER_SLOT_INDEX, CENTER_SLOT_INDEX).event
  );

  // 4) pickEnemyWheelAbilityAction triggers unlocked transform evolution
  const terrabane = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const transformReadyState = {
    ...base,
    enemyBoard: base.enemyBoard.map((u, idx) =>
      idx === 2
        ? {
            uid: 'e-evo',
            card: terrabane,
            currentHealth: terrabane.health,
            maxHealth: terrabane.health,
            attack: terrabane.attack,
            isCommander: false,
            hasAttacked: false,
            turnsSurvived: 3,
          }
        : idx === CENTER_SLOT_INDEX && u
          ? { ...u, hasAttacked: true }
          : u
    ),
  };
  const wheelAction = pickEnemyWheelAbilityAction(transformReadyState, SEED_CARDS);
  assert.ok(wheelAction);
  assert.equal(wheelAction?.unitSlot, 2);
  assert.equal(wheelAction?.effectId, 'transform');
});

test('Acidic Corrosion attaches acidic-corrosion-layer and deals exact tweaked Tweak Ability damage only at End of Turn', () => {
  const initial = createInitialBattleGridState(SEED_CARDS, ['card-medusara-lvl1']);
  const base = {
    ...initial,
    enemyBoard: initial.enemyBoard.map((u, idx) =>
      idx === CENTER_SLOT_INDEX && u ? { ...u, maxHealth: 200, currentHealth: 200 } : u
    ),
  };

  // Triggering Acidic Corrosion with tweaked value = 22 touches target (0 instant DMG) and applies General overlay
  const res = resolveBoardWheelEffectTrigger(
    base,
    'player',
    CENTER_SLOT_INDEX,
    'acidic-corrosion',
    false,
    22,
    DEFAULT_TARGET_IMPACTS
  );
  assert.equal(res.triggered, true);
  assert.equal(res.event?.damage, 0);
  const corrodedEnemy = res.nextState.enemyBoard[CENTER_SLOT_INDEX];
  assert.ok(corrodedEnemy);
  assert.equal(corrodedEnemy?.currentHealth, 200);
  assert.equal(corrodedEnemy?.activeImpacts?.[0]?.effectId, 'acidic-corrosion');
  assert.equal(corrodedEnemy?.activeImpacts?.[0]?.artworkId, 'acidic-corrosion-layer');
  assert.equal(corrodedEnemy?.activeImpacts?.[0]?.timing, 'end-of-turn');
  assert.equal(corrodedEnemy?.activeImpacts?.[0]?.tickDamage, 22);

  // Start-of-turn must NOT tick Acidic Corrosion
  const startTick = processBoardTargetImpactTicks(res.nextState, 'enemy', 'start-of-turn');
  assert.equal(startTick.events.length, 0);
  assert.equal(startTick.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth, 200);

  // End-of-turn deals exact tweaked damage (22)
  const endTick = processBoardTargetImpactTicks(startTick.nextState, 'enemy', 'end-of-turn');
  assert.equal(endTick.events.length, 1);
  assert.equal(endTick.events[0]?.damage, 22);
  assert.equal(endTick.nextState.enemyBoard[CENTER_SLOT_INDEX]?.currentHealth, 178);

  // Normal Strike / attack from Medusara LVL 1 also coats surviving Terrabane LVL 1 with acidic-corrosion-layer
  const terrabane = SEED_CARDS.find((c) => c.id === 'card-terrabane-lvl1')!;
  const medusara = SEED_CARDS.find((c) => c.id === 'card-medusara-lvl1')!;
  const medVsTerra = {
    ...initial,
    playerBoard: initial.playerBoard.map((u, idx) =>
      idx === 0
        ? {
            uid: 'p-med',
            card: medusara,
            currentHealth: medusara.health,
            maxHealth: medusara.health,
            attack: medusara.attack,
            isCommander: false,
            hasAttacked: false,
          }
        : u
    ),
    enemyBoard: initial.enemyBoard.map((u, idx) =>
      idx === 0
        ? {
            uid: 'e-terra',
            card: terrabane,
            currentHealth: terrabane.health,
            maxHealth: terrabane.health,
            attack: terrabane.attack,
            isCommander: false,
            hasAttacked: false,
          }
        : u
    ),
  };
  const strikeHit = resolveBoardUnitAttack(
    medVsTerra,
    'player',
    0,
    0,
    'strike',
    DEFAULT_TARGET_IMPACTS,
    'strike'
  );
  assert.ok(strikeHit.event);
  assert.equal(
    strikeHit.nextState.enemyBoard[0]?.activeImpacts?.[0]?.effectId,
    'acidic-corrosion'
  );
  assert.equal(
    strikeHit.nextState.enemyBoard[0]?.activeImpacts?.[0]?.artworkId,
    'acidic-corrosion-layer'
  );
});


