import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CARDS } from '../data/seedCards.ts';
import { createInitialBattleGridState } from './battleGridLogic.ts';
import { MAX_BATTLE_DECK_COPIES } from './cardLogic.ts';
import { DEFAULT_HERO_CONFIG, isCardHero } from './heroLogic.ts';
import {
  CAMPAIGN_FIRST_CARDS_LIMIT,
  CAMPAIGN_MAX_DECK_SIZE,
  CAMPAIGN_PACK_CARD_COUNT,
  CAMPAIGN_STARTER_DECK_CARD_IDS,
  CAMPAIGN_STARTER_DECK_SIZE,
  CAMPAIGN_STARTER_LEAD_HERO_ID,
  CAMPAIGN_STARTER_UNLOCKED_IDS,
  CAMPAIGN_TOTAL_STAGES,
  addCardToCampaignDeck,
  applyStageDeltaToProgression,
  buildSmartBalancedStageDeck,
  claimAllCampaignRewardCards,
  claimCampaignRewardCard,
  completeCampaignStage,
  createInitialCampaignState,
  deduplicateStageCardIds,
  getAllowedStageAndRewardCardIds,
  getCampaignDeckPoolCardIds,
  getCampaignDecksForEditor,
  getCampaignFirstTenCards,
  getCampaignReadyDecks,
  getDuplicateCardStats,
  getStageDefinition,
  hasStageEditorAllyConfig,
  loadPersistedCampaignStageOverrides,
  loadPersistedCampaignState,
  openCampaignPack,
  pruneCampaignStateToStageAndRewards,
  removeCardFromCampaignDeck,
  removeCardFromCampaignPool,
  resetCampaignPoolFresh,
  resetCampaignStageOverride,
  resolveCampaignAllyDeckForStage,
  resolveCampaignEnemyDeckInput,
  sanitizeCampaignStageOverrides,
  sanitizeCampaignState,
  savePersistedCampaignStageOverrides,
  savePersistedCampaignState,
  setCampaignLeadHero,
  sortStageCardIds,
  syncCampaignDecksIntoState,
  syncCampaignStateWithStageEditor,
  upsertCampaignStageOverride,
} from './campaignLogic.ts';

function installMemoryStorage() {
  const mem = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => (mem.has(k) ? (mem.get(k) as string) : null),
    setItem: (k: string, v: string) => void mem.set(k, String(v)),
    removeItem: (k: string) => void mem.delete(k),
  };
  return mem;
}

test('initial campaign state starts at stage 1 with Terrabane 8-card vanguard, Stage 1 Blightfang enemy, and unassigned later stages', () => {
  assert.equal(CAMPAIGN_MAX_DECK_SIZE, 50);
  assert.equal(CAMPAIGN_STARTER_DECK_SIZE, 8);
  assert.equal(MAX_BATTLE_DECK_COPIES, 20);

  const state = createInitialCampaignState();
  assert.equal(state.highestUnlockedStage, 1);
  assert.deepEqual(state.defeatedStages, []);
  assert.equal(state.campaignDeck.leadHeroId, CAMPAIGN_STARTER_LEAD_HERO_ID);
  assert.equal(state.campaignDeck.leadHeroId, 'card-terrabane-lvl1');
  assert.equal(state.campaignDeck.cardIds.length, 8);
  assert.deepEqual(state.campaignDeck.cardIds, [...CAMPAIGN_STARTER_DECK_CARD_IDS]);

  // Verify exact ally squad composition: 1x Dawnblade Lv1, 7x Ironclad Lv1 (no Alarion horse)
  const counts = state.campaignDeck.cardIds.reduce<Record<string, number>>((acc, id) => {
    acc[id] = (acc[id] ?? 0) + 1;
    return acc;
  }, {});
  assert.equal(counts['card-dawnblade-lvl1'], 1);
  assert.equal(counts['card-ironclad-lvl1'], 7);
  assert.equal(counts['card-alarion-lvl1'], undefined);

  // Starter unlocked pool hides all other cards until earned
  assert.deepEqual(state.unlockedCardIds, [...CAMPAIGN_STARTER_UNLOCKED_IDS]);
  assert.equal(state.unlockedCardIds.includes('card-alarion-lvl1'), false);
  assert.deepEqual(state.unopenedPacks, []);

  // Stage 1 Forest Crossing mission, rewards & enemy roster
  const stage1 = getStageDefinition(1);
  assert.equal(stage1.title, 'FOREST CROSSING');
  assert.equal(stage1.missionObjective, 'Defeat the enemy hero');
  assert.equal(stage1.rewardGold, 10);
  assert.equal(stage1.rewardPacks, 1);
  assert.equal(stage1.enemyLevel, 1);
  assert.equal(stage1.enemyHeroId, 'card-blightfang-lvl1');
  assert.equal(stage1.enemyAssigned, true);
  assert.equal(stage1.enemyCardIds.length, 10);
  const enemyCounts = stage1.enemyCardIds.reduce<Record<string, number>>((acc, id) => {
    acc[id] = (acc[id] ?? 0) + 1;
    return acc;
  }, {});
  assert.equal(enemyCounts['card-aeliana-lvl1'], 5);
  assert.equal(enemyCounts['card-medusara-lvl1'], 5);

  // Stage 2 & Final Boss remain unassigned until scripted
  const stage2 = getStageDefinition(2);
  assert.equal(stage2.enemyHeroId, null);
  assert.equal(stage2.enemyAssigned, false);

  const finalBoss = getStageDefinition(CAMPAIGN_TOTAL_STAGES);
  assert.equal(finalBoss.stageType, 'final-boss');
  assert.equal(finalBoss.enemyHeroId, null);
  assert.equal(finalBoss.enemyAssigned, false);
});

test('sanitizeCampaignState migrates untouched legacy-empty save to Terrabane 8-card vanguard', () => {
  const migrated = sanitizeCampaignState(
    {
      highestUnlockedStage: 1,
      defeatedStages: [],
      selectedStage: 1,
      gold: 0,
      unopenedPacks: [],
      unlockedCardIds: [],
      campaignDeck: { leadHeroId: null, cardIds: [] },
    },
    SEED_CARDS
  );

  assert.equal(migrated.campaignDeck.leadHeroId, 'card-terrabane-lvl1');
  assert.equal(migrated.campaignDeck.cardIds.length, 8);
  assert.deepEqual(migrated.unlockedCardIds, [...CAMPAIGN_STARTER_UNLOCKED_IDS]);
});

test('sanitizeCampaignState strips unearned legacy Alarion from save while keeping pack-earned Alarion', () => {
  const stripped = sanitizeCampaignState(
    {
      highestUnlockedStage: 2,
      defeatedStages: [1],
      selectedStage: 2,
      gold: 10,
      unopenedPacks: [],
      openedHistory: [
        {
          packId: 'pack-1',
          stageNumber: 1,
          openedAt: 1000,
          cardIds: ['card-frostveil-lvl1', 'card-emberfang-lvl1', 'card-gorokan-lvl1'],
        },
      ],
      unlockedCardIds: [
        'card-terrabane-lvl1',
        'card-dawnblade-lvl1',
        'card-ironclad-lvl1',
        'card-alarion-lvl1',
        'card-frostveil-lvl1',
      ],
      campaignDeck: {
        leadHeroId: 'card-terrabane-lvl1',
        cardIds: [
          'card-dawnblade-lvl1',
          'card-ironclad-lvl1',
          'card-alarion-lvl1',
          'card-alarion-lvl1',
        ],
      },
      campaignDecks: [
        {
          name: 'TERRABANE VANGUARD',
          leadHeroId: 'card-terrabane-lvl1',
          cardIds: ['card-dawnblade-lvl1', 'card-alarion-lvl1'],
        },
      ],
    },
    SEED_CARDS
  );

  assert.equal(stripped.unlockedCardIds.includes('card-alarion-lvl1'), false);
  assert.equal(stripped.unlockedCardIds.includes('card-frostveil-lvl1'), true);
  assert.equal(stripped.campaignDeck.cardIds.includes('card-alarion-lvl1'), false);
  assert.equal(stripped.campaignDecks?.[0].cardIds.includes('card-alarion-lvl1'), false);

  const earned = sanitizeCampaignState(
    {
      highestUnlockedStage: 2,
      defeatedStages: [1],
      selectedStage: 2,
      gold: 10,
      unopenedPacks: [],
      openedHistory: [
        {
          packId: 'pack-1',
          stageNumber: 1,
          openedAt: 1000,
          cardIds: ['card-alarion-lvl1', 'card-frostveil-lvl1', 'card-gorokan-lvl1'],
        },
      ],
      unlockedCardIds: [
        'card-terrabane-lvl1',
        'card-dawnblade-lvl1',
        'card-ironclad-lvl1',
        'card-alarion-lvl1',
      ],
      campaignDeck: {
        leadHeroId: 'card-terrabane-lvl1',
        cardIds: ['card-dawnblade-lvl1', 'card-alarion-lvl1'],
      },
    },
    SEED_CARDS
  );

  assert.equal(earned.unlockedCardIds.includes('card-alarion-lvl1'), true);
  assert.equal(earned.campaignDeck.cardIds.includes('card-alarion-lvl1'), true);
});

test('campaign deck edit enforces lead hero exclusion and 50-card maximum limit', () => {
  const firstTen = getCampaignFirstTenCards(SEED_CARDS);
  assert.equal(firstTen.length, CAMPAIGN_FIRST_CARDS_LIMIT);

  const hero = firstTen[0];
  let deck = setCampaignLeadHero({ leadHeroId: null, cardIds: [] }, hero.id);
  assert.equal(deck.leadHeroId, hero.id);

  // Adding the lead hero to the campaign deck is blocked
  deck = addCardToCampaignDeck(deck, hero.id);
  assert.equal(deck.cardIds.length, 0);

  // Fill up to 50 cards and confirm 51st is rejected
  for (let i = 0; i < 55; i++) {
    const pick = firstTen[1 + (i % (firstTen.length - 1))];
    deck = addCardToCampaignDeck(deck, pick.id);
  }
  assert.equal(deck.cardIds.length, CAMPAIGN_MAX_DECK_SIZE);

  deck = removeCardFromCampaignDeck(deck, 0);
  assert.equal(deck.cardIds.length, CAMPAIGN_MAX_DECK_SIZE - 1);
});

test('sequential stage progression unlocks next stage and awards Stage 1 10 gold + 3-card pack', () => {
  let state = createInitialCampaignState();

  // Locked stage 2 cannot be completed before stage 1
  const blocked = completeCampaignStage(state, 2, 1000);
  assert.equal(blocked.firstTimeClear, false);
  assert.equal(blocked.packsAwarded.length, 0);
  assert.equal(state.highestUnlockedStage, 1);

  // Defeat stage 1 -> unlocks stage 2 + awards 1 pack + 10 gold
  const clear1 = completeCampaignStage(state, 1, 2000);
  assert.equal(clear1.firstTimeClear, true);
  assert.equal(clear1.unlockedNextStage, 2);
  assert.equal(clear1.goldAwarded, 10);
  assert.equal(clear1.packsAwarded.length, 1);
  assert.equal(clear1.packsAwarded[0].cardCount, CAMPAIGN_PACK_CARD_COUNT);
  state = clear1.nextState;

  assert.equal(state.gold, 10);
  assert.equal(state.highestUnlockedStage, 2);
  assert.deepEqual(state.defeatedStages, [1]);
  assert.equal(state.unopenedPacks.length, 1);
  assert.equal(state.totalPacksEarned, 1);

  // Open the earned pack -> reveals 3 cards and unlocks them in campaign pool
  const packOutcome = openCampaignPack(state, state.unopenedPacks[0].id, SEED_CARDS, () => 0.4);
  assert.ok(packOutcome);
  assert.equal(packOutcome.revealedCards.length, CAMPAIGN_PACK_CARD_COUNT);
  state = packOutcome.nextState;
  assert.equal(state.unopenedPacks.length, 0);
  assert.ok(state.unlockedCardIds.length >= 4);
  assert.equal(state.openedHistory.length, 1);
});

test('campaign state persists cleanly to localStorage and exactDeckOnly keeps starter 8-card and Stage 1 enemy decks exact', () => {
  installMemoryStorage();
  let state = createInitialCampaignState();
  const clear1 = completeCampaignStage(state, 1, 3000);
  state = clear1.nextState;
  savePersistedCampaignState(state);

  const loaded = loadPersistedCampaignState(SEED_CARDS);
  assert.equal(loaded.highestUnlockedStage, 2);
  assert.equal(loaded.gold, 10);
  assert.equal(loaded.unopenedPacks.length, 1);
  assert.equal(loaded.campaignDeck.leadHeroId, 'card-terrabane-lvl1');
  assert.equal(loaded.campaignDeck.cardIds.length, 8);

  // Exact deck mode keeps Terrabane + 8 allies and Blightfang + 10 enemies unpadded
  const enemyInput = resolveCampaignEnemyDeckInput(
    getStageDefinition(1),
    SEED_CARDS,
    loaded.campaignDeck.leadHeroId
  );
  assert.equal(enemyInput.leadHeroId, 'card-blightfang-lvl1');
  assert.equal(enemyInput.cardIds?.length, 10);

  const grid = createInitialBattleGridState(
    SEED_CARDS,
    [],
    {
      leadHeroId: loaded.campaignDeck.leadHeroId,
      cardIds: loaded.campaignDeck.cardIds,
      exactDeckOnly: true,
    },
    enemyInput
  );
  assert.equal(grid.playerBoard[4]?.card.id, 'card-terrabane-lvl1');
  assert.equal(grid.enemyBoard[4]?.card.id, 'card-blightfang-lvl1');
  assert.equal(grid.playerHand.length + grid.playerDeck.length, 8);
  assert.equal(grid.enemyHand.length + grid.enemyDeck.length, 10);
});

test('multi-deck Campaign sync enforces 50-card limit and filters ready decks strictly to Library Heroes', () => {
  installMemoryStorage();
  const baseState = createInitialCampaignState();
  const heroCard = SEED_CARDS.find((c) => isCardHero(c, DEFAULT_HERO_CONFIG));
  const nonHeroCard = SEED_CARDS.find((c) => !isCardHero(c, DEFAULT_HERO_CONFIG));
  assert.ok(heroCard, 'Expected at least one Hero card in SEED_CARDS');
  assert.ok(nonHeroCard, 'Expected at least one Non-Hero card in SEED_CARDS');
  const fillerIds = Array.from({ length: 56 }, (_, i) => SEED_CARDS[2 + (i % 4)].id);

  // Start editor decks from default campaign state
  const initialEditor = getCampaignDecksForEditor(baseState);
  assert.equal(initialEditor.decks.length, 1);
  assert.equal(initialEditor.decks[0].name, 'TERRABANE VANGUARD');
  assert.equal(initialEditor.equippedIndex, 0);

  // Sync two decks: Deck 1 has a valid Library Hero + >50 cards (capped to 50 & excludes hero); Deck 2 has Non-Hero lead
  const synced = syncCampaignDecksIntoState(
    baseState,
    [
      {
        name: 'ALPHA SQUAD',
        leadHeroId: heroCard.id,
        cardIds: [heroCard.id, ...fillerIds],
      },
      {
        name: 'NON HERO SQUAD',
        leadHeroId: nonHeroCard.id,
        cardIds: [SEED_CARDS[2].id],
      },
    ],
    0,
    SEED_CARDS
  );

  assert.equal(synced.campaignDeck.leadHeroId, heroCard.id);
  assert.equal(synced.campaignDeck.cardIds.length, CAMPAIGN_MAX_DECK_SIZE);
  assert.equal(synced.campaignDeck.cardIds.includes(heroCard.id), false);

  const ready = getCampaignReadyDecks(synced, SEED_CARDS, DEFAULT_HERO_CONFIG);
  assert.equal(ready.length, 1);
  assert.equal(ready[0].deck.name, 'ALPHA SQUAD');
  assert.equal(ready[0].leadHero.id, heroCard.id);
  assert.equal(ready[0].isEquipped, true);
});

test('per-stage overrides customize enemy deck, ally volcano losses, permanent progression deltas, and unlock effects', () => {
  installMemoryStorage();
  const baseState = createInitialCampaignState();

  // Stage 87 defaults to Volcano Caldera Pass
  const default87 = getStageDefinition(87);
  assert.equal(default87.stageType, 'skirmish');
  assert.match(default87.title, /VOLCANO/i);

  let overrides = upsertCampaignStageOverride({}, {
    stageNumber: 2,
    stageType: 'boss',
    title: 'CUSTOM SHADOW AMBUSH',
    enemyHeroId: 'card-malakor-lvl1',
    enemyCardIds: ['card-aeliana-lvl1', 'card-medusara-lvl1'],
    allyMode: 'custom',
    allyHeroId: 'card-terrabane-lvl1',
    allyCardIds: ['card-dawnblade-lvl1', 'card-alarion-lvl1'],
    unlockedEffectStyle: 'arcane-flame',
  });

  overrides = upsertCampaignStageOverride(overrides, {
    stageNumber: 87,
    allyMode: 'delta',
    addedAllyCardIds: ['card-blightfang-lvl1'],
    lostAllyCardIds: ['card-ironclad-lvl1', 'card-ironclad-lvl1'],
    applyDeltaToProgression: true,
    unlockedEffectStyle: 'golden-burst',
  });

  savePersistedCampaignStageOverrides(overrides);
  const reloadedOverrides = loadPersistedCampaignStageOverrides();

  const customStage2 = getStageDefinition(2, reloadedOverrides);
  assert.equal(customStage2.stageType, 'boss');
  assert.equal(customStage2.title, 'CUSTOM SHADOW AMBUSH');
  assert.equal(customStage2.enemyHeroId, 'card-malakor-lvl1');
  assert.equal(customStage2.enemyCardIds.length, 2);
  assert.equal(customStage2.unlockedEffectStyle, 'arcane-flame');

  // Ally custom mode overrides squad
  const ally2 = resolveCampaignAllyDeckForStage(baseState, 2, reloadedOverrides, SEED_CARDS);
  assert.equal(ally2.mode, 'custom');
  assert.deepEqual(ally2.cardIds, ['card-dawnblade-lvl1', 'card-alarion-lvl1']);

  // Stage 87 delta mode removes 2 Ironclads and adds 1 Blightfang: 8 - 2 + 1 = 7
  const ally87 = resolveCampaignAllyDeckForStage(baseState, 87, reloadedOverrides, SEED_CARDS);
  assert.equal(ally87.mode, 'delta');
  assert.equal(ally87.cardIds.length, 7);
  assert.equal(ally87.cardIds.includes('card-blightfang-lvl1'), true);
  assert.equal(ally87.cardIds.filter((id) => id === 'card-ironclad-lvl1').length, 5);

  // Applying Stage 87 delta permanently carries updated roster forward into progression
  const after87 = applyStageDeltaToProgression(baseState, 87, reloadedOverrides, SEED_CARDS);
  assert.equal(after87.campaignDeck.cardIds.length, 7);
  assert.equal(after87.unlockedCardIds.includes('card-blightfang-lvl1'), true);

  const resetStore = resetCampaignStageOverride(reloadedOverrides, 2);
  assert.equal(getStageDefinition(2, resetStore).enemyHeroId, null);
});

test('multi-hero stage overrides sanitize, keep up to 5 unique heroes, sync lead ids, and resolve enemy/ally squads', () => {
  installMemoryStorage();
  const enemyHeroIds = [
    'card-blightfang-lvl1',
    'card-malakor-lvl1',
    'card-blightfang-lvl1',
    'card-frostveil-lvl1',
    'card-dawnblade-lvl1',
    'card-emberfang-lvl1',
    'card-terrabane-lvl1',
    'not-a-real-card',
  ];
  const allyHeroIds = [
    'card-terrabane-lvl1',
    'card-dawnblade-lvl1',
    'card-dawnblade-lvl1',
    'card-emberfang-lvl1',
  ];
  const stored = sanitizeCampaignStageOverrides(
    {
      3: {
        stageNumber: 3,
        enemyHeroIds,
        enemyHeroId: 'stale-lead-id',
        enemyCardIds: [
          'card-blightfang-lvl6',
          'card-ironclad-lvl2',
          'card-ironclad-lvl2',
          'not-a-real-card',
        ],
        enemyAssigned: true,
        allyMode: 'custom',
        allyHeroIds,
        allyHeroId: 'stale-ally-lead',
        allyCardIds: ['card-frostveil-lvl1', 'card-frostveil-lvl1'],
      },
      4: {
        stageNumber: 4,
        enemyHeroId: 'card-malakor-lvl1',
        enemyCardIds: ['card-ironclad-lvl1'],
        allyMode: 'delta',
        allyHeroId: 'card-dawnblade-lvl1',
        addedAllyCardIds: ['card-dawnblade-lvl1'],
      },
    },
    SEED_CARDS
  );

  assert.deepEqual(stored[3].enemyHeroIds, [
    'card-blightfang-lvl1',
    'card-malakor-lvl1',
    'card-frostveil-lvl1',
    'card-dawnblade-lvl1',
    'card-emberfang-lvl1',
  ]);
  assert.equal(stored[3].enemyHeroId, 'card-blightfang-lvl1');
  assert.deepEqual(stored[3].allyHeroIds, [
    'card-terrabane-lvl1',
    'card-dawnblade-lvl1',
    'card-emberfang-lvl1',
  ]);
  assert.equal(stored[3].allyHeroId, 'card-terrabane-lvl1');
  // Legacy single-hero overrides are promoted into one-element hero lists.
  assert.deepEqual(stored[4].enemyHeroIds, ['card-malakor-lvl1']);
  assert.deepEqual(stored[4].allyHeroIds, ['card-dawnblade-lvl1']);

  const stage3 = getStageDefinition(3, stored);
  assert.deepEqual(stage3.enemyHeroIds, stored[3].enemyHeroIds);
  assert.equal(stage3.enemyHeroId, 'card-blightfang-lvl1');
  assert.deepEqual(stage3.allyHeroIds, stored[3].allyHeroIds);

  const enemyInput = resolveCampaignEnemyDeckInput(stage3, SEED_CARDS, 'card-terrabane-lvl1');
  assert.deepEqual(enemyInput.heroIds, stored[3].enemyHeroIds);
  assert.equal(enemyInput.leadHeroId, 'card-blightfang-lvl1');
  assert.equal(enemyInput.exactDeckOnly, true);
  // Exact campaign deck keeps duplicates and evolved-tier cards unfiltered.
  assert.deepEqual(enemyInput.cardIds, [
    'card-blightfang-lvl6',
    'card-ironclad-lvl2',
    'card-ironclad-lvl2',
  ]);

  const baseState = createInitialCampaignState();
  const allyCustom = resolveCampaignAllyDeckForStage(baseState, 3, stored, SEED_CARDS);
  assert.deepEqual(allyCustom.heroIds, stored[3].allyHeroIds);
  assert.equal(allyCustom.leadHeroId, 'card-terrabane-lvl1');
  assert.deepEqual(allyCustom.cardIds, ['card-frostveil-lvl1', 'card-frostveil-lvl1']);

  const delta = resolveCampaignAllyDeckForStage(baseState, 4, stored, SEED_CARDS);
  assert.deepEqual(delta.heroIds, ['card-dawnblade-lvl1']);
  assert.equal(delta.leadHeroId, 'card-dawnblade-lvl1');

  const inherit = resolveCampaignAllyDeckForStage(baseState, 9, stored, SEED_CARDS);
  assert.deepEqual(inherit.heroIds, ['card-terrabane-lvl1']);
});

test('assigned enemy cards without an explicit hero still load exact deck with a fallback commander', () => {
  const stage = getStageDefinition(4, {
    4: {
      stageNumber: 4,
      enemyAssigned: true,
      enemyHeroId: null,
      enemyHeroIds: [],
      enemyCardIds: ['card-blightfang-lvl6', 'card-ironclad-lvl3'],
    },
  });
  const input = resolveCampaignEnemyDeckInput(stage, SEED_CARDS, 'card-terrabane-lvl1');
  assert.equal(input.exactDeckOnly, true);
  assert.deepEqual(input.cardIds, ['card-blightfang-lvl6', 'card-ironclad-lvl3']);
  assert.ok(input.leadHeroId);
  assert.notEqual(input.leadHeroId, 'card-terrabane-lvl1');
  assert.deepEqual(input.heroIds, [input.leadHeroId]);
});

test('stage deck deduplication, sorting, interleaving, and smart AI deck builder prevent duplicate clutter', () => {
  const medusara = 'card-medusara-lvl1';
  const aeliana = 'card-aeliana-lvl1';
  const dawnblade = 'card-dawnblade-lvl1';
  const ironclad = 'card-ironclad-lvl1';

  const cluttered = [
    ...Array(10).fill(medusara),
    ...Array(5).fill(aeliana),
    dawnblade,
    ironclad,
  ];
  const stats = getDuplicateCardStats(cluttered, 2);
  assert.equal(stats.maxCopies, 10);
  assert.equal(stats.overCapIds.includes(medusara), true);
  assert.equal(stats.overCapIds.includes(aeliana), true);

  const cleaned = deduplicateStageCardIds(cluttered, 2);
  assert.equal(cleaned.filter((id) => id === medusara).length, 2);
  assert.equal(cleaned.filter((id) => id === aeliana).length, 2);
  assert.equal(cleaned.length, 6);

  // Interleave spaces duplicates apart so opening draw slots don't clump
  const interleaved = sortStageCardIds(cleaned, SEED_CARDS, 'variety-interleave');
  assert.equal(interleaved.length, 6);
  const openingFourUnique = new Set(interleaved.slice(0, 4)).size;
  assert.equal(openingFourUnique, 4);

  // Sort by Power Desc puts highest power first
  const byPowerDesc = sortStageCardIds(cleaned, SEED_CARDS, 'power-desc');
  const byId = new Map(SEED_CARDS.map((c) => [c.id, c]));
  for (let i = 1; i < byPowerDesc.length; i++) {
    assert.ok((byId.get(byPowerDesc[i - 1])?.power ?? 0) >= (byId.get(byPowerDesc[i])?.power ?? 0));
  }

  // Smart balanced AI deck caps duplicates and respects excludeIds
  const built = buildSmartBalancedStageDeck(SEED_CARDS, {
    enemyLevel: 5,
    maxCards: 10,
    maxCopies: 2,
    excludeIds: ['card-blightfang-lvl1'],
  });
  assert.equal(built.length, 10);
  assert.equal(built.includes('card-blightfang-lvl1'), false);
  const builtStats = getDuplicateCardStats(built, 2);
  assert.equal(builtStats.overCapIds.length, 0);
});

test('Stage 1 awards Medusa as a claimable reward card and claiming adds her for Stage 2 progression', () => {
  const initial = createInitialCampaignState();
  const stage1 = getStageDefinition(1);
  assert.deepEqual(stage1.rewardCardIds, ['card-medusara-lvl1']);

  const clear1 = completeCampaignStage(initial, 1, 5000);
  assert.equal(clear1.firstTimeClear, true);
  assert.deepEqual(clear1.rewardCardsAwarded, ['card-medusara-lvl1']);
  assert.deepEqual(clear1.nextState.pendingRewardCardIds, ['card-medusara-lvl1']);
  // Not forced into unlocked pool or deck until the user claims it
  assert.equal(clear1.nextState.unlockedCardIds.includes('card-medusara-lvl1'), false);

  // Claim Medusa and add straight to deck for Stage 2
  const claimed = claimCampaignRewardCard(clear1.nextState, 'card-medusara-lvl1', { addToDeck: true });
  assert.deepEqual(claimed.pendingRewardCardIds, []);
  assert.equal(claimed.unlockedCardIds.includes('card-medusara-lvl1'), true);
  assert.equal(claimed.campaignDeck.cardIds.includes('card-medusara-lvl1'), true);
  assert.equal(claimed.campaignDecks?.[0].cardIds.includes('card-medusara-lvl1'), true);

  // Stage 2 inherits upgraded deck including Medusa
  const stage2Deck = resolveCampaignAllyDeckForStage(claimed, 2, {}, SEED_CARDS);
  assert.equal(stage2Deck.cardIds.includes('card-medusara-lvl1'), true);

  // Custom Stage Editor rewardCardIds override Stage 2 reward
  const overrides = upsertCampaignStageOverride({}, {
    stageNumber: 2,
    rewardCardIds: ['card-frostveil-lvl1', 'card-emberfang-lvl1'],
  });
  const clear2 = completeCampaignStage(claimed, 2, 6000, overrides);
  assert.deepEqual(clear2.rewardCardsAwarded, ['card-frostveil-lvl1', 'card-emberfang-lvl1']);
  const claimedAll = claimAllCampaignRewardCards(clear2.nextState, { addToDeck: false });
  assert.deepEqual(claimedAll.pendingRewardCardIds, []);
  assert.equal(claimedAll.unlockedCardIds.includes('card-frostveil-lvl1'), true);
  assert.equal(claimedAll.unlockedCardIds.includes('card-emberfang-lvl1'), true);
});

test('fresh pool reset removes unwanted extra cards, sanitize never re-injects starters, and empty deck stays empty', () => {
  const dirty = createInitialCampaignState();
  // User deletes unwanted card from pool -> sanitize must NOT put it back
  const pruned = removeCardFromCampaignPool(dirty, 'card-ironclad-lvl1');
  assert.equal(pruned.unlockedCardIds.includes('card-ironclad-lvl1'), false);
  const reloaded = sanitizeCampaignState(pruned, SEED_CARDS);
  assert.equal(reloaded.unlockedCardIds.includes('card-ironclad-lvl1'), false);

  // Fresh reset with no custom stage override clears pool and deck to completely empty (0 cards)
  const freshEmpty = resetCampaignPoolFresh(
    { ...dirty, pendingRewardCardIds: ['card-medusara-lvl1'] },
    1,
    {},
    SEED_CARDS
  );
  assert.deepEqual(freshEmpty.unlockedCardIds, []);
  assert.equal(freshEmpty.campaignDeck.leadHeroId, null);
  assert.deepEqual(freshEmpty.campaignDeck.cardIds, []);
  // Pending earned rewards remain safely claimable
  assert.deepEqual(freshEmpty.pendingRewardCardIds, ['card-medusara-lvl1']);

  // Empty campaign deck (0 cards) stays completely empty in battle under exactDeckOnly
  const emptyGrid = createInitialBattleGridState(
    SEED_CARDS,
    [],
    {
      leadHeroId: 'card-terrabane-lvl1',
      cardIds: [],
      exactDeckOnly: true,
    },
    {
      leadHeroId: 'card-blightfang-lvl1',
      cardIds: [],
      exactDeckOnly: true,
    }
  );
  assert.equal(emptyGrid.playerHand.length, 0);
  assert.equal(emptyGrid.playerDeck.length, 0);

  // Fresh reset with Stage Editor 'custom' ally squad loads only those exact cards into pool & deck
  const customStageOverrides = upsertCampaignStageOverride({}, {
    stageNumber: 1,
    allyMode: 'custom',
    allyHeroId: 'card-terrabane-lvl1',
    allyHeroIds: ['card-terrabane-lvl1'],
    allyCardIds: ['card-dawnblade-lvl1'],
  });
  const freshFromStage = resetCampaignPoolFresh(dirty, 1, customStageOverrides, SEED_CARDS);
  assert.equal(freshFromStage.campaignDeck.leadHeroId, 'card-terrabane-lvl1');
  assert.deepEqual(freshFromStage.campaignDeck.cardIds, ['card-dawnblade-lvl1']);
  assert.deepEqual(
    getCampaignDeckPoolCardIds(freshFromStage, 1, customStageOverrides, SEED_CARDS).sort(),
    ['card-dawnblade-lvl1', 'card-terrabane-lvl1']
  );
});

test('Stage Editor Save wipes pool & deck and loads strictly that saved stage cards (including LVL 2/4), then rewards carry into Stage 2', () => {
  assert.equal(hasStageEditorAllyConfig({}), false);

  const stage1Overrides = upsertCampaignStageOverride({}, {
    stageNumber: 1,
    allyMode: 'custom',
    allyHeroId: 'card-frostveil-lvl1',
    allyHeroIds: ['card-frostveil-lvl1'],
    allyCardIds: ['card-ironclad-lvl1', 'card-ironclad-lvl2', 'card-ironclad-lvl4'],
    rewardCardIds: ['card-medusara-lvl1'],
  });
  assert.equal(hasStageEditorAllyConfig(stage1Overrides), true);

  // Dirty state full of unwanted starter cards, pack history, extra deck slots & old rewards
  const dirty = {
    ...createInitialCampaignState(),
    unlockedCardIds: [
      'card-terrabane-lvl1',
      'card-dawnblade-lvl1',
      'card-ironclad-lvl1',
      'card-medusara-lvl1',
    ],
    claimedRewardCardIds: ['card-medusara-lvl1'],
    openedHistory: [
      {
        packId: 'old-pack',
        stageNumber: 1,
        openedAt: 1000,
        cardIds: ['card-dawnblade-lvl1', 'card-alarion-lvl1'],
      },
    ],
    campaignDeck: {
      leadHeroId: 'card-terrabane-lvl1',
      cardIds: ['card-ironclad-lvl1', 'card-dawnblade-lvl1', 'card-medusara-lvl1'],
    },
    campaignDecks: [
      {
        name: 'OLD STARTER',
        leadHeroId: 'card-terrabane-lvl1',
        cardIds: ['card-ironclad-lvl1', 'card-dawnblade-lvl1'],
      },
      {
        name: 'EXTRA TRASH DECK',
        leadHeroId: 'card-dawnblade-lvl1',
        cardIds: ['card-alarion-lvl1'],
      },
    ],
  };

  // Saving Stage 1 wipes ALL old pool & deck cards and loads ONLY Stage 1's exact cards
  const synced = syncCampaignStateWithStageEditor(dirty, 1, stage1Overrides, SEED_CARDS);
  assert.equal(synced.campaignDeck.leadHeroId, 'card-frostveil-lvl1');
  assert.deepEqual(synced.campaignDeck.cardIds, [
    'card-ironclad-lvl1',
    'card-ironclad-lvl2',
    'card-ironclad-lvl4',
  ]);
  assert.equal(synced.campaignDecks?.length, 1);
  assert.equal(synced.campaignDecks?.[0].leadHeroId, 'card-frostveil-lvl1');
  assert.deepEqual(synced.campaignDecks?.[0].cardIds, [
    'card-ironclad-lvl1',
    'card-ironclad-lvl2',
    'card-ironclad-lvl4',
  ]);
  assert.deepEqual(
    [...synced.unlockedCardIds].sort(),
    [
      'card-frostveil-lvl1',
      'card-ironclad-lvl1',
      'card-ironclad-lvl2',
      'card-ironclad-lvl4',
    ].sort()
  );
  assert.equal(synced.unlockedCardIds.includes('card-terrabane-lvl1'), false);
  assert.equal(synced.unlockedCardIds.includes('card-dawnblade-lvl1'), false);
  assert.equal(synced.unlockedCardIds.includes('card-alarion-lvl1'), false);
  assert.equal(synced.unlockedCardIds.includes('card-medusara-lvl1'), false);

  // After clearing Stage 1 and claiming Medusa, Stage 2 pool includes Stage 1 cards + Medusa only
  const afterClaim = claimCampaignRewardCard(
    { ...synced, pendingRewardCardIds: ['card-medusara-lvl1'] },
    'card-medusara-lvl1',
    { addToDeck: true }
  );
  const allowedStage2 = getAllowedStageAndRewardCardIds(afterClaim, 2, stage1Overrides, SEED_CARDS).sort();
  assert.deepEqual(allowedStage2, [
    'card-frostveil-lvl1',
    'card-ironclad-lvl1',
    'card-ironclad-lvl2',
    'card-ironclad-lvl4',
    'card-medusara-lvl1',
  ]);
  assert.deepEqual(
    getCampaignDeckPoolCardIds(afterClaim, 2, stage1Overrides, SEED_CARDS).sort(),
    allowedStage2
  );

  // Load-time prune removes unwanted cards while preserving user's custom deck order & edits
  const editedWithTrash = {
    ...afterClaim,
    unlockedCardIds: [...afterClaim.unlockedCardIds, 'card-dawnblade-lvl1'],
    campaignDeck: {
      leadHeroId: 'card-frostveil-lvl1',
      cardIds: ['card-medusara-lvl1', 'card-dawnblade-lvl1', 'card-ironclad-lvl1'],
    },
    campaignDecks: [
      {
        name: 'MY EDITED DECK',
        leadHeroId: 'card-frostveil-lvl1',
        cardIds: ['card-medusara-lvl1', 'card-dawnblade-lvl1', 'card-ironclad-lvl1'],
      },
    ],
  };
  const pruned = pruneCampaignStateToStageAndRewards(
    editedWithTrash,
    stage1Overrides,
    SEED_CARDS,
    2
  );
  assert.deepEqual(pruned.campaignDeck.cardIds, ['card-medusara-lvl1', 'card-ironclad-lvl1']);
  assert.deepEqual(pruned.campaignDecks?.[0].cardIds, ['card-medusara-lvl1', 'card-ironclad-lvl1']);
  assert.equal(pruned.unlockedCardIds.includes('card-dawnblade-lvl1'), false);
  assert.equal(
    pruneCampaignStateToStageAndRewards(pruned, stage1Overrides, SEED_CARDS, 2),
    pruned
  );
});

test('Stage 1 Victory Pack reveals 3 Medusa cards, adds to pool, and Stage 2 inherit keeps old cards plus Medusa', () => {
  const stageOverrides = upsertCampaignStageOverride({}, {
    stageNumber: 1,
    allyMode: 'custom',
    allyHeroId: 'card-terrabane-lvl1',
    allyHeroIds: ['card-terrabane-lvl1'],
    allyCardIds: ['card-ironclad-lvl1', 'card-dawnblade-lvl1'],
    rewardCardIds: ['card-medusara-lvl1'],
  });

  // Start Stage 1 fresh from Stage Editor save
  let state = syncCampaignStateWithStageEditor(
    createInitialCampaignState(),
    1,
    stageOverrides,
    SEED_CARDS
  );

  // Beat Stage 1 -> awards Stage 1 Victory Pack
  const clear1 = completeCampaignStage(state, 1, 9000, stageOverrides);
  assert.equal(clear1.packsAwarded.length, 1);
  state = clear1.nextState;

  // Open Stage 1 pack -> reveals 3 Medusa cards and adds Medusa straight to pool & claimed rewards
  const packOutcome = openCampaignPack(
    state,
    state.unopenedPacks[0].id,
    SEED_CARDS,
    () => 0.4,
    stageOverrides
  );
  assert.ok(packOutcome);
  assert.deepEqual(
    packOutcome.revealedCards.map((c) => c.id),
    ['card-medusara-lvl1', 'card-medusara-lvl1', 'card-medusara-lvl1']
  );
  state = packOutcome.nextState;
  assert.equal(state.unlockedCardIds.includes('card-medusara-lvl1'), true);
  assert.equal(state.claimedRewardCardIds?.includes('card-medusara-lvl1'), true);
  assert.deepEqual(state.pendingRewardCardIds, []);

  // Stage 2 (inherit) keeps old Stage 1 cards PLUS Medusa inside the visible Campaign Pool
  const stage2Overrides = upsertCampaignStageOverride(stageOverrides, {
    stageNumber: 2,
    allyMode: 'inherit',
  });
  const stage2Pool = getCampaignDeckPoolCardIds(state, 2, stage2Overrides, SEED_CARDS).sort();
  assert.deepEqual(stage2Pool, [
    'card-dawnblade-lvl1',
    'card-ironclad-lvl1',
    'card-medusara-lvl1',
    'card-terrabane-lvl1',
  ]);

  // Saving Stage 2 in inherit mode does NOT wipe Stage 1 cards or Medusa
  const afterSave2 = syncCampaignStateWithStageEditor(state, 2, stage2Overrides, SEED_CARDS);
  assert.deepEqual(afterSave2.campaignDeck.cardIds, ['card-ironclad-lvl1', 'card-dawnblade-lvl1']);
  assert.equal(afterSave2.unlockedCardIds.includes('card-medusara-lvl1'), true);
  assert.equal(afterSave2.claimedRewardCardIds?.includes('card-medusara-lvl1'), true);
});

