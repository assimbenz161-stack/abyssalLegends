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
  completeCampaignStage,
  createInitialCampaignState,
  getCampaignDecksForEditor,
  getCampaignFirstTenCards,
  getCampaignReadyDecks,
  getStageDefinition,
  loadPersistedCampaignState,
  openCampaignPack,
  removeCardFromCampaignDeck,
  resolveCampaignEnemyDeckInput,
  sanitizeCampaignState,
  savePersistedCampaignState,
  setCampaignLeadHero,
  syncCampaignDecksIntoState,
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

test('initial campaign state starts at stage 1 with Terrabane 10-card vanguard, Stage 1 Blightfang enemy, and unassigned later stages', () => {
  assert.equal(CAMPAIGN_MAX_DECK_SIZE, 50);
  assert.equal(CAMPAIGN_STARTER_DECK_SIZE, 10);
  assert.equal(MAX_BATTLE_DECK_COPIES, 20);

  const state = createInitialCampaignState();
  assert.equal(state.highestUnlockedStage, 1);
  assert.deepEqual(state.defeatedStages, []);
  assert.equal(state.campaignDeck.leadHeroId, CAMPAIGN_STARTER_LEAD_HERO_ID);
  assert.equal(state.campaignDeck.leadHeroId, 'card-terrabane-lvl1');
  assert.equal(state.campaignDeck.cardIds.length, 10);
  assert.deepEqual(state.campaignDeck.cardIds, [...CAMPAIGN_STARTER_DECK_CARD_IDS]);

  // Verify exact ally squad composition: 1x Dawnblade Lv1, 7x Ironclad Lv1, 2x Alarion Lv1
  const counts = state.campaignDeck.cardIds.reduce<Record<string, number>>((acc, id) => {
    acc[id] = (acc[id] ?? 0) + 1;
    return acc;
  }, {});
  assert.equal(counts['card-dawnblade-lvl1'], 1);
  assert.equal(counts['card-ironclad-lvl1'], 7);
  assert.equal(counts['card-alarion-lvl1'], 2);

  // Starter unlocked pool hides all other cards until earned
  assert.deepEqual(state.unlockedCardIds, [...CAMPAIGN_STARTER_UNLOCKED_IDS]);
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

test('sanitizeCampaignState migrates untouched legacy-empty save to Terrabane 10-card vanguard', () => {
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
  assert.equal(migrated.campaignDeck.cardIds.length, 10);
  assert.deepEqual(migrated.unlockedCardIds, [...CAMPAIGN_STARTER_UNLOCKED_IDS]);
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

test('campaign state persists cleanly to localStorage and exactDeckOnly keeps starter 10-card and Stage 1 enemy decks exact', () => {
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
  assert.equal(loaded.campaignDeck.cardIds.length, 10);

  // Exact deck mode keeps Terrabane + 10 allies and Blightfang + 10 enemies unpadded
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
  assert.equal(grid.playerHand.length + grid.playerDeck.length, 10);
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
