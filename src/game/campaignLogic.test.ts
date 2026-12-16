import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SEED_CARDS } from '../data/seedCards.ts';
import { createInitialBattleGridState } from './battleGridLogic.ts';
import {
  CAMPAIGN_FIRST_CARDS_LIMIT,
  CAMPAIGN_MAX_DECK_SIZE,
  CAMPAIGN_PACK_CARD_COUNT,
  CAMPAIGN_TOTAL_STAGES,
  addCardToCampaignDeck,
  completeCampaignStage,
  createInitialCampaignState,
  getCampaignFirstTenCards,
  getStageDefinition,
  loadPersistedCampaignState,
  openCampaignPack,
  removeCardFromCampaignDeck,
  resolveCampaignEnemyDeckInput,
  savePersistedCampaignState,
  setCampaignLeadHero,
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

test('initial campaign state starts at stage 1 with empty 10-card deck and empty enemy/boss assignments', () => {
  const state = createInitialCampaignState();
  assert.equal(state.highestUnlockedStage, 1);
  assert.deepEqual(state.defeatedStages, []);
  assert.equal(state.campaignDeck.leadHeroId, null);
  assert.deepEqual(state.campaignDeck.cardIds, []);
  assert.deepEqual(state.unlockedCardIds, []);
  assert.deepEqual(state.unopenedPacks, []);

  const stage1 = getStageDefinition(1);
  assert.equal(stage1.title, 'FOREST CROSSING');
  assert.equal(stage1.enemyHeroId, null);
  assert.deepEqual(stage1.enemyCardIds, []);
  assert.equal(stage1.enemyAssigned, false);

  const finalBoss = getStageDefinition(CAMPAIGN_TOTAL_STAGES);
  assert.equal(finalBoss.stageType, 'final-boss');
  assert.equal(finalBoss.enemyHeroId, null);
  assert.equal(finalBoss.enemyAssigned, false);
});

test('campaign deck edit enforces empty start, lead hero exclusion, and 10-card limit', () => {
  const firstTen = getCampaignFirstTenCards(SEED_CARDS);
  assert.equal(firstTen.length, CAMPAIGN_FIRST_CARDS_LIMIT);

  const hero = firstTen[0];
  let deck = setCampaignLeadHero({ leadHeroId: null, cardIds: [] }, hero.id);
  assert.equal(deck.leadHeroId, hero.id);

  // Adding the lead hero to the 10-card deck is blocked
  deck = addCardToCampaignDeck(deck, hero.id);
  assert.equal(deck.cardIds.length, 0);

  // Fill up to 10 cards and confirm 11th is rejected
  for (let i = 0; i < 12; i++) {
    const pick = firstTen[1 + (i % (firstTen.length - 1))];
    deck = addCardToCampaignDeck(deck, pick.id);
  }
  assert.equal(deck.cardIds.length, CAMPAIGN_MAX_DECK_SIZE);

  deck = removeCardFromCampaignDeck(deck, 0);
  assert.equal(deck.cardIds.length, CAMPAIGN_MAX_DECK_SIZE - 1);
});

test('sequential stage progression unlocks next stage and awards 3-card packs that unlock cards', () => {
  let state = createInitialCampaignState();

  // Locked stage 2 cannot be completed before stage 1
  const blocked = completeCampaignStage(state, 2, 1000);
  assert.equal(blocked.firstTimeClear, false);
  assert.equal(blocked.packsAwarded.length, 0);
  assert.equal(state.highestUnlockedStage, 1);

  // Defeat stage 1 -> unlocks stage 2 + awards 1 pack + gold
  const clear1 = completeCampaignStage(state, 1, 2000);
  assert.equal(clear1.firstTimeClear, true);
  assert.equal(clear1.unlockedNextStage, 2);
  assert.equal(clear1.packsAwarded.length, 1);
  assert.equal(clear1.packsAwarded[0].cardCount, CAMPAIGN_PACK_CARD_COUNT);
  state = clear1.nextState;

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
  assert.ok(state.unlockedCardIds.length >= 1);
  assert.equal(state.openedHistory.length, 1);
});

test('campaign state persists cleanly to localStorage and exactDeckOnly keeps 0-10 card decks unpadded', () => {
  installMemoryStorage();
  let state = createInitialCampaignState();
  const clear1 = completeCampaignStage(state, 1, 3000);
  state = clear1.nextState;
  state = {
    ...state,
    campaignDeck: setCampaignLeadHero({ leadHeroId: null, cardIds: [] }, SEED_CARDS[0].id),
  };
  savePersistedCampaignState(state);

  const loaded = loadPersistedCampaignState(SEED_CARDS);
  assert.equal(loaded.highestUnlockedStage, 2);
  assert.equal(loaded.unopenedPacks.length, 1);
  assert.equal(loaded.campaignDeck.leadHeroId, SEED_CARDS[0].id);

  // Exact deck mode with 0 cards keeps hand & deck empty (no 25-card padding)
  const enemyInput = resolveCampaignEnemyDeckInput(getStageDefinition(1), SEED_CARDS, SEED_CARDS[0].id);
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
  assert.equal(grid.playerBoard[4]?.card.id, SEED_CARDS[0].id);
  assert.equal(grid.playerHand.length, 0);
  assert.equal(grid.playerDeck.length, 0);
});
