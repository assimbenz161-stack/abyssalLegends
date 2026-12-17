import type {
  BattleDeckEntry,
  CampaignActDefinition,
  CampaignDeck,
  CampaignPack,
  CampaignStageDefinition,
  CampaignState,
  CardData,
  HeroFieldConfig,
  RarityTier,
} from '../types/game';
import type { BattleDeckInput } from './battleGridLogic';
import { isEvolutionLockedTier } from './cardLogic';
import { DEFAULT_HERO_CONFIG, isCardHero } from './heroLogic';

export const CAMPAIGN_STORAGE_KEY = 'abyssal_campaign_state_v1';
export const CAMPAIGN_TOTAL_STAGES = 500;
export const CAMPAIGN_STAGES_PER_ACT = 50;
export const CAMPAIGN_SUBTIER_SIZE = 10;
export const CAMPAIGN_MAX_DECK_SIZE = 50;
export const CAMPAIGN_STARTER_DECK_SIZE = 10;
export const CAMPAIGN_FIRST_CARDS_LIMIT = 10;
export const CAMPAIGN_PACK_CARD_COUNT = 3;
export const CAMPAIGN_TEST_HERO_ID = 'card-terrabane-lvl1';

export const CAMPAIGN_STARTER_LEAD_HERO_ID = 'card-terrabane-lvl1';
export const CAMPAIGN_STARTER_DECK_CARD_IDS: readonly string[] = [
  'card-dawnblade-lvl1',
  'card-ironclad-lvl1',
  'card-ironclad-lvl1',
  'card-ironclad-lvl1',
  'card-ironclad-lvl1',
  'card-ironclad-lvl1',
  'card-ironclad-lvl1',
  'card-ironclad-lvl1',
  'card-alarion-lvl1',
  'card-alarion-lvl1',
];
export const CAMPAIGN_STARTER_UNLOCKED_IDS: readonly string[] = [
  'card-terrabane-lvl1',
  'card-dawnblade-lvl1',
  'card-ironclad-lvl1',
  'card-alarion-lvl1',
];

export const CAMPAIGN_ACTS: CampaignActDefinition[] = [
  { actNumber: 1, title: 'ACT I', subtitle: 'THE VERDANT WILDS', startStage: 1, endStage: 50, theme: 'verdant' },
  { actNumber: 2, title: 'ACT II', subtitle: 'THE SCORCHED CHASM', startStage: 51, endStage: 100, theme: 'scorched' },
  { actNumber: 3, title: 'ACT III', subtitle: 'FROSTBITE PEAKS', startStage: 101, endStage: 150, theme: 'frost' },
  { actNumber: 4, title: 'ACT IV', subtitle: 'ROTROT SWAMP', startStage: 151, endStage: 200, theme: 'swamp' },
  { actNumber: 5, title: 'ACT V', subtitle: 'SUNKEN ABYSS', startStage: 201, endStage: 250, theme: 'abyss' },
  { actNumber: 6, title: 'ACT VI', subtitle: 'CITADEL OF SHADOWS', startStage: 251, endStage: 300, theme: 'shadow' },
  { actNumber: 7, title: 'ACT VII', subtitle: 'CAVERNS OF ASH', startStage: 301, endStage: 350, theme: 'ash' },
  { actNumber: 8, title: 'ACT VIII', subtitle: 'DESOLATE WASTES', startStage: 351, endStage: 400, theme: 'wastes' },
  { actNumber: 9, title: 'ACT IX', subtitle: 'BLOODFIRE CRAGS', startStage: 401, endStage: 450, theme: 'bloodfire' },
  { actNumber: 10, title: 'ACT X', subtitle: 'ABYSSAL THRONE', startStage: 451, endStage: 500, theme: 'throne' },
];

interface StageOverride {
  title: string;
  description: string;
  missionObjective?: string;
  stageType?: CampaignStageDefinition['stageType'];
  rewardNote?: string;
  rewardGold?: number;
  rewardPacks?: number;
  enemyLevel?: number;
  enemyHeroId?: string | null;
  enemyCardIds?: string[];
  enemyAssigned?: boolean;
}

const STAGE_OVERRIDES: Record<number, StageOverride> = {
  1: {
    title: 'FOREST CROSSING',
    description:
      'Defeat the enemy hero Blightfang (Lv. 1) at Forest Crossing with Terrabane and his first companions.',
    missionObjective: 'Defeat the enemy hero',
    stageType: 'skirmish',
    enemyLevel: 1,
    enemyHeroId: 'card-blightfang-lvl1',
    enemyCardIds: [
      'card-aeliana-lvl1',
      'card-aeliana-lvl1',
      'card-aeliana-lvl1',
      'card-aeliana-lvl1',
      'card-aeliana-lvl1',
      'card-medusara-lvl1',
      'card-medusara-lvl1',
      'card-medusara-lvl1',
      'card-medusara-lvl1',
      'card-medusara-lvl1',
    ],
    enemyAssigned: true,
    rewardGold: 10,
    rewardPacks: 1,
    rewardNote: '+10 Gold · 1x Starter Ally Pack · Unlock Stage 2',
  },
  2: {
    title: 'THE OUTCAST HUNTER',
    description: 'Ally Encounter — Earn your place along the woodland frontier.',
    stageType: 'ally',
    rewardNote: '1x Ally Pack · Unlock Stage 3',
  },
  3: {
    title: 'MOSSGLEN RUINS',
    description: 'Clear the ancient mossy archway guarding the northern path.',
    stageType: 'skirmish',
  },
  4: {
    title: 'FORGOTTEN OUTPOST',
    description: 'Breach the ruined watchtower deep in the Verdant Wilds.',
    stageType: 'skirmish',
  },
  5: {
    title: 'DRUID OF THE WILD',
    description: 'Ally Encounter — Test your 10-card squad against the forest warden.',
    stageType: 'ally',
    rewardNote: '1x Ally Pack · Unlock Stage 6',
  },
  6: {
    title: 'MOSSCRAG PASS',
    description: 'Navigate the canyon ridge leading toward the river crossing.',
    stageType: 'skirmish',
  },
  7: {
    title: 'ANCIENT BRIDGE',
    description: 'Hold the stone span across the emerald gorge.',
    stageType: 'skirmish',
  },
  8: {
    title: 'OVERGROWN PALISADE',
    description: 'Break through the thorn-bound barricades before the camp.',
    stageType: 'skirmish',
  },
  9: {
    title: "HUNTER'S CAMP",
    description: 'Defeat the outer vanguard guarding Sylvanus’s domain.',
    stageType: 'skirmish',
  },
  10: {
    title: 'SYLVANUS THE CORRUPTED',
    description: 'Tier Boss — Defeat the corrupted guardian of the Verdant Wilds.',
    stageType: 'boss',
    rewardNote: 'Hero Ally + 3 Packs',
  },
  50: {
    title: 'VERDANT CITADEL BOSS',
    description: 'Act I Citadel Boss — Awaiting final boss roster assignment.',
    stageType: 'boss',
    rewardNote: 'Hero Ally + 3 Packs · Unlock Act II',
  },
  51: {
    title: 'SULFUR CROSSING',
    description:
      'The sulfur guards block the pass into the Scorched Chasm. Defeat them to advance.',
    stageType: 'skirmish',
    rewardNote: '1x Elite Card Pack · Unlock Stage 52',
  },
  52: {
    title: 'ASHEN RIDGE',
    description: 'Cross the obsidian ledge overlooking the molten chasm.',
    stageType: 'skirmish',
  },
  60: {
    title: 'MALAKOR THE FLAMEBORN',
    description: 'Tier Boss — Boss card & enemy deck pending final assignment.',
    stageType: 'boss',
    rewardNote: 'Hero Card + 3 Packs',
  },
  100: {
    title: 'SCORCHED BOSS CITADEL',
    description: 'Act II Citadel Boss — Awaiting boss assignment.',
    stageType: 'boss',
    rewardNote: 'Hero Card + 3 Packs · Unlock Act III',
  },
  500: {
    title: 'THE ABYSSAL THRONE — FINAL BOSS',
    description: 'Final Campaign Boss — Awaiting final boss assignment.',
    stageType: 'final-boss',
    rewardNote: 'Final Boss Crown + 5 Packs',
  },
};

export function getActForStage(stageNumber: number): CampaignActDefinition {
  const clamped = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(stageNumber)));
  const idx = Math.floor((clamped - 1) / CAMPAIGN_STAGES_PER_ACT);
  return CAMPAIGN_ACTS[idx] ?? CAMPAIGN_ACTS[0];
}

export function getStageDefinition(stageNumber: number): CampaignStageDefinition {
  const clamped = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(stageNumber)));
  const act = getActForStage(clamped);
  const override = STAGE_OVERRIDES[clamped];
  const isFinal = clamped === CAMPAIGN_TOTAL_STAGES;
  const isBoss = isFinal || clamped % 10 === 0;
  const stageType: CampaignStageDefinition['stageType'] =
    override?.stageType ?? (isFinal ? 'final-boss' : isBoss ? 'boss' : 'skirmish');

  const rewardPacks = override?.rewardPacks ?? (isFinal ? 5 : isBoss ? 3 : 1);
  const rewardGold =
    override?.rewardGold ??
    (isFinal ? 1000 : isBoss ? 250 + act.actNumber * 50 : 50 + (act.actNumber - 1) * 70);
  const enemyLevel = override?.enemyLevel ?? Math.max(5, Math.round(5 + (clamped - 1) * 0.4));

  return {
    stageNumber: clamped,
    actNumber: act.actNumber,
    title: override?.title ?? (isBoss ? `BOSS CITADEL · STAGE ${clamped}` : `OUTPOST · STAGE ${clamped}`),
    description:
      override?.description ??
      (isBoss
        ? `Stage ${clamped} Boss Citadel in ${act.subtitle}. Boss & enemy cards remain empty until assigned.`
        : `Stage ${clamped} mission in ${act.subtitle}. Enemy squad remains empty until assigned.`),
    missionObjective: override?.missionObjective ?? 'Defeat the enemy hero',
    stageType,
    enemyLevel,
    // Kept intentionally empty/unassigned until the user specifies which boss & cards go where.
    enemyHeroId: override?.enemyHeroId ?? null,
    enemyCardIds: override?.enemyCardIds ? [...override.enemyCardIds] : [],
    enemyAssigned: Boolean(override?.enemyAssigned),
    rewardPacks,
    rewardGold,
    rewardNote:
      override?.rewardNote ??
      (isBoss
        ? `Hero Slot + ${rewardPacks} Packs`
        : `${rewardPacks}x Card Pack · Unlock Stage ${Math.min(CAMPAIGN_TOTAL_STAGES, clamped + 1)}`),
    rewardHeroUnlockId: null,
  };
}

export function getStagesInRange(startStage: number, endStage: number): CampaignStageDefinition[] {
  const start = Math.max(1, startStage);
  const end = Math.min(CAMPAIGN_TOTAL_STAGES, endStage);
  const list: CampaignStageDefinition[] = [];
  for (let s = start; s <= end; s++) {
    list.push(getStageDefinition(s));
  }
  return list;
}

export function createInitialCampaignState(): CampaignState {
  const starterDeckIds = [...CAMPAIGN_STARTER_DECK_CARD_IDS];
  return {
    highestUnlockedStage: 1,
    defeatedStages: [],
    selectedStage: 1,
    gold: 0,
    unopenedPacks: [],
    totalPacksEarned: 0,
    openedHistory: [],
    unlockedCardIds: [...CAMPAIGN_STARTER_UNLOCKED_IDS],
    campaignDeck: {
      leadHeroId: CAMPAIGN_STARTER_LEAD_HERO_ID,
      cardIds: starterDeckIds,
    },
    campaignDecks: [
      {
        name: 'TERRABANE VANGUARD',
        leadHeroId: CAMPAIGN_STARTER_LEAD_HERO_ID,
        cardIds: starterDeckIds,
      },
    ],
    campaignEquippedDeckIndex: 0,
  };
}

export function sanitizeCampaignDeck(
  raw: unknown,
  allCards: CardData[]
): CampaignDeck {
  const parsed = raw && typeof raw === 'object' ? (raw as Partial<CampaignDeck>) : {};
  const validIds = new Set(allCards.map((c) => c.id));
  const leadHeroId =
    typeof parsed.leadHeroId === 'string' && validIds.has(parsed.leadHeroId)
      ? parsed.leadHeroId
      : null;

  const cardIds = Array.isArray(parsed.cardIds)
    ? parsed.cardIds
        .filter((id): id is string => typeof id === 'string' && validIds.has(id) && id !== leadHeroId)
        .slice(0, CAMPAIGN_MAX_DECK_SIZE)
    : [];

  return { leadHeroId, cardIds };
}

export function sanitizeCampaignState(
  raw: unknown,
  allCards: CardData[]
): CampaignState {
  const fallback = createInitialCampaignState();
  if (!raw || typeof raw !== 'object') return fallback;
  const parsed = raw as Partial<CampaignState>;
  const validIds = new Set(allCards.map((c) => c.id));

  const defeatedStages = Array.isArray(parsed.defeatedStages)
    ? Array.from(
        new Set(
          parsed.defeatedStages
            .filter((n): n is number => typeof n === 'number' && Number.isFinite(n))
            .map((n) => Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(n))))
        )
      ).sort((a, b) => a - b)
    : [];

  const maxDefeated = defeatedStages.length > 0 ? defeatedStages[defeatedStages.length - 1] : 0;
  const rawHighest =
    typeof parsed.highestUnlockedStage === 'number' && Number.isFinite(parsed.highestUnlockedStage)
      ? Math.floor(parsed.highestUnlockedStage)
      : 1;
  const highestUnlockedStage = Math.max(
    1,
    Math.min(CAMPAIGN_TOTAL_STAGES, Math.max(rawHighest, Math.min(CAMPAIGN_TOTAL_STAGES, maxDefeated + 1)))
  );

  const selectedStage =
    typeof parsed.selectedStage === 'number' && Number.isFinite(parsed.selectedStage)
      ? Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(parsed.selectedStage)))
      : highestUnlockedStage;

  const gold =
    typeof parsed.gold === 'number' && Number.isFinite(parsed.gold) && parsed.gold >= 0
      ? Math.floor(parsed.gold)
      : 0;

  const unopenedPacks: CampaignPack[] = Array.isArray(parsed.unopenedPacks)
    ? parsed.unopenedPacks
        .filter((p): p is CampaignPack => Boolean(p && typeof p === 'object' && typeof p.id === 'string'))
        .map((p) => ({
          id: p.id,
          sourceStage:
            typeof p.sourceStage === 'number' && Number.isFinite(p.sourceStage)
              ? Math.max(1, Math.floor(p.sourceStage))
              : 1,
          label: typeof p.label === 'string' && p.label.trim() ? p.label.trim() : 'Campaign Pack',
          cardCount: CAMPAIGN_PACK_CARD_COUNT,
          earnedAt: typeof p.earnedAt === 'number' ? p.earnedAt : Date.now(),
        }))
    : [];

  const unlockedCardIds = Array.isArray(parsed.unlockedCardIds)
    ? Array.from(
        new Set(
          parsed.unlockedCardIds.filter(
            (id): id is string => typeof id === 'string' && validIds.has(id)
          )
        )
      )
    : [];

  const openedHistory = Array.isArray(parsed.openedHistory)
    ? parsed.openedHistory
        .filter(
          (entry): entry is CampaignState['openedHistory'][number] =>
            Boolean(entry && typeof entry === 'object' && typeof entry.packId === 'string')
        )
        .slice(0, 60)
    : [];

  const totalPacksEarned =
    typeof parsed.totalPacksEarned === 'number' && Number.isFinite(parsed.totalPacksEarned)
      ? Math.max(unopenedPacks.length + openedHistory.length, Math.floor(parsed.totalPacksEarned))
      : unopenedPacks.length + openedHistory.length;

  const campaignDeck = sanitizeCampaignDeck(parsed.campaignDeck, allCards);
  const rawCampaignDecks = Array.isArray(parsed.campaignDecks)
    ? parsed.campaignDecks
        .filter((d): d is BattleDeckEntry => Boolean(d && typeof d === 'object'))
        .map((d, idx) => {
          const heroId =
            typeof d.leadHeroId === 'string' && validIds.has(d.leadHeroId)
              ? d.leadHeroId
              : '';
          const ids = Array.isArray(d.cardIds)
            ? d.cardIds
                .filter((id): id is string => typeof id === 'string' && validIds.has(id) && id !== heroId)
                .slice(0, CAMPAIGN_MAX_DECK_SIZE)
            : [];
          return {
            name:
              typeof d.name === 'string' && d.name.trim()
                ? d.name.trim().toUpperCase().slice(0, 24)
                : `CAMPAIGN DECK ${idx + 1}`,
            leadHeroId: heroId,
            cardIds: ids,
            ...(d.testMode ? { testMode: true } : {}),
          };
        })
        .slice(0, 12)
    : undefined;

  const rawEquippedIdx =
    typeof parsed.campaignEquippedDeckIndex === 'number' &&
    Number.isFinite(parsed.campaignEquippedDeckIndex)
      ? Math.floor(parsed.campaignEquippedDeckIndex)
      : 0;
  const campaignEquippedDeckIndex =
    rawCampaignDecks && rawCampaignDecks.length > 0
      ? Math.max(0, Math.min(rawCampaignDecks.length - 1, rawEquippedIdx))
      : undefined;

  // Migrate untouched legacy empty starter saves to Terrabane's 10-card starter squad
  const isUntouchedLegacyEmpty =
    defeatedStages.length === 0 &&
    unopenedPacks.length === 0 &&
    openedHistory.length === 0 &&
    unlockedCardIds.length === 0 &&
    !campaignDeck.leadHeroId &&
    campaignDeck.cardIds.length === 0 &&
    (!rawCampaignDecks || rawCampaignDecks.every((d) => !d.leadHeroId && d.cardIds.length === 0));

  if (isUntouchedLegacyEmpty) {
    const starter = createInitialCampaignState();
    return {
      ...starter,
      selectedStage,
      gold,
    };
  }

  // Ensure any cards already equipped in starter/campaign decks remain unlocked in the pool
  const mergedUnlockedIds = Array.from(
    new Set([
      ...unlockedCardIds,
      ...CAMPAIGN_STARTER_UNLOCKED_IDS.filter((id) => validIds.has(id)),
    ])
  );

  return {
    highestUnlockedStage,
    defeatedStages,
    selectedStage,
    gold,
    unopenedPacks,
    totalPacksEarned,
    openedHistory,
    unlockedCardIds: mergedUnlockedIds,
    campaignDeck,
    ...(rawCampaignDecks ? { campaignDecks: rawCampaignDecks, campaignEquippedDeckIndex } : {}),
  };
}

export function loadPersistedCampaignState(allCards: CardData[]): CampaignState {
  try {
    if (typeof localStorage === 'undefined') return createInitialCampaignState();
    const raw = localStorage.getItem(CAMPAIGN_STORAGE_KEY);
    if (!raw) return createInitialCampaignState();
    return sanitizeCampaignState(JSON.parse(raw), allCards);
  } catch {
    return createInitialCampaignState();
  }
}

export function savePersistedCampaignState(state: CampaignState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function addCardToCampaignDeck(
  deck: CampaignDeck,
  cardId: string
): CampaignDeck {
  if (cardId === deck.leadHeroId) return deck;
  if (deck.cardIds.length >= CAMPAIGN_MAX_DECK_SIZE) return deck;
  return {
    ...deck,
    cardIds: [...deck.cardIds, cardId],
  };
}

export function removeCardFromCampaignDeck(
  deck: CampaignDeck,
  index: number
): CampaignDeck {
  if (index < 0 || index >= deck.cardIds.length) return deck;
  return {
    ...deck,
    cardIds: deck.cardIds.filter((_, idx) => idx !== index),
  };
}

export function setCampaignLeadHero(
  deck: CampaignDeck,
  heroId: string | null
): CampaignDeck {
  return {
    leadHeroId: heroId,
    cardIds: heroId ? deck.cardIds.filter((id) => id !== heroId) : deck.cardIds,
  };
}

export interface CampaignStageClearResult {
  nextState: CampaignState;
  firstTimeClear: boolean;
  packsAwarded: CampaignPack[];
  goldAwarded: number;
  unlockedNextStage: number | null;
}

export function completeCampaignStage(
  state: CampaignState,
  stageNumber: number,
  now = Date.now()
): CampaignStageClearResult {
  const stage = getStageDefinition(stageNumber);
  const alreadyDefeated = state.defeatedStages.includes(stage.stageNumber);

  // Sequential rule: must defeat current unlocked stage to advance, or replay a cleared stage.
  if (stage.stageNumber > state.highestUnlockedStage) {
    return {
      nextState: state,
      firstTimeClear: false,
      packsAwarded: [],
      goldAwarded: 0,
      unlockedNextStage: null,
    };
  }

  const packCount = alreadyDefeated ? 1 : stage.rewardPacks;
  const goldAwarded = alreadyDefeated ? 25 : stage.rewardGold;
  const packsAwarded: CampaignPack[] = Array.from({ length: packCount }, (_, idx) => ({
    id: `pack-s${stage.stageNumber}-${now}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    sourceStage: stage.stageNumber,
    label:
      stage.stageType === 'boss' || stage.stageType === 'final-boss'
        ? `Boss Reward Pack (Stage ${stage.stageNumber})`
        : stage.actNumber === 1 && stage.stageNumber === 1
          ? 'Starter Ally Pack'
          : `Stage ${stage.stageNumber} Card Pack`,
    cardCount: CAMPAIGN_PACK_CARD_COUNT,
    earnedAt: now + idx,
  }));

  const defeatedStages = alreadyDefeated
    ? state.defeatedStages
    : [...state.defeatedStages, stage.stageNumber].sort((a, b) => a - b);

  const unlockedNextStage =
    !alreadyDefeated && stage.stageNumber < CAMPAIGN_TOTAL_STAGES
      ? Math.max(state.highestUnlockedStage, stage.stageNumber + 1)
      : null;

  const highestUnlockedStage = unlockedNextStage
    ? Math.max(state.highestUnlockedStage, unlockedNextStage)
    : state.highestUnlockedStage;

  const nextSelectedStage = unlockedNextStage ?? state.selectedStage;

  const nextState: CampaignState = {
    ...state,
    highestUnlockedStage,
    defeatedStages,
    selectedStage: nextSelectedStage,
    gold: state.gold + goldAwarded,
    unopenedPacks: [...state.unopenedPacks, ...packsAwarded],
    totalPacksEarned: state.totalPacksEarned + packsAwarded.length,
  };

  return {
    nextState,
    firstTimeClear: !alreadyDefeated,
    packsAwarded,
    goldAwarded,
    unlockedNextStage,
  };
}

/**
 * Returns the first 10 playable LVL-1 / base cards in the library (respecting the
 * "only the 10 first cards" rule for Campaign rewards & deck progression).
 */
export function getCampaignFirstTenCards(allCards: CardData[]): CardData[] {
  const basePlayable = allCards.filter((c) => !isEvolutionLockedTier(c));
  const pool = basePlayable.length > 0 ? basePlayable : allCards;
  return pool.slice(0, CAMPAIGN_FIRST_CARDS_LIMIT);
}

const RARITY_ORDER: Record<RarityTier, number> = {
  COMMON: 1,
  UNCOMMON: 2,
  RARE: 3,
  EPIC: 4,
  LEGENDARY: 5,
};

export interface OpenPackOutcome {
  nextState: CampaignState;
  pack: CampaignPack;
  revealedCards: CardData[];
}

export function openCampaignPack(
  state: CampaignState,
  packId: string,
  allCards: CardData[],
  rng: () => number = Math.random
): OpenPackOutcome | null {
  const pack = state.unopenedPacks.find((p) => p.id === packId);
  if (!pack) return null;

  const firstTen = getCampaignFirstTenCards(allCards);
  const pool = firstTen.length > 0 ? firstTen : allCards;
  if (pool.length === 0) return null;

  const byRarity = (tiers: RarityTier[]) =>
    pool.filter((c) => tiers.includes(c.rarity));

  const commonPool = byRarity(['COMMON', 'UNCOMMON']);
  const rarePlusPool = byRarity(['RARE', 'EPIC', 'LEGENDARY']);
  const epicLegendPool = byRarity(['EPIC', 'LEGENDARY']);

  const pickFrom = (candidates: CardData[]): CardData => {
    const source = candidates.length > 0 ? candidates : pool;
    const idx = Math.min(source.length - 1, Math.max(0, Math.floor(rng() * source.length)));
    return source[idx];
  };

  // Slot 1: Common/Uncommon leaning, Slot 2: High-tier showcase (center), Slot 3: Rare/Epic leaning
  const slot1 = pickFrom(commonPool);
  const slot2 = pickFrom(epicLegendPool.length > 0 ? epicLegendPool : rarePlusPool);
  const slot3 = pickFrom(rarePlusPool.length > 0 ? rarePlusPool : pool);

  const byRarityDesc = [slot1, slot2, slot3].sort(
    (a, b) => RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity]
  );
  // Center pedestal (SLOT 2) showcases the highest-rarity card
  const revealedCards = [byRarityDesc[1], byRarityDesc[0], byRarityDesc[2]];

  const newUnlocked = Array.from(
    new Set([...state.unlockedCardIds, ...revealedCards.map((c) => c.id)])
  );

  const nextState: CampaignState = {
    ...state,
    unopenedPacks: state.unopenedPacks.filter((p) => p.id !== pack.id),
    unlockedCardIds: newUnlocked,
    openedHistory: [
      {
        packId: pack.id,
        openedAt: Date.now(),
        cardIds: revealedCards.map((c) => c.id),
      },
      ...state.openedHistory,
    ].slice(0, 60),
  };

  return {
    nextState,
    pack,
    revealedCards,
  };
}

/**
 * Resolves the enemy BattleDeckInput for a Campaign Stage.
 * When the stage's boss/deck is still empty (pending user assignment), uses a safe
 * test skirmish guardian so unlocked stages can still be fought and defeated end-to-end.
 */
export function resolveCampaignEnemyDeckInput(
  stage: CampaignStageDefinition,
  allCards: CardData[],
  playerLeadHeroId?: string | null
): BattleDeckInput {
  if (stage.enemyAssigned && stage.enemyHeroId) {
    return {
      leadHeroId: stage.enemyHeroId,
      cardIds: stage.enemyCardIds.slice(0, CAMPAIGN_MAX_DECK_SIZE),
      exactDeckOnly: true,
    };
  }

  const playable = allCards.filter((c) => !isEvolutionLockedTier(c));
  const pool = playable.length > 0 ? playable : allCards;
  const guardian =
    pool.find((c) => c.id !== playerLeadHeroId && c.id === 'card-malakor-lvl1') ??
    pool.find((c) => c.id !== playerLeadHeroId) ??
    pool[0];

  const supportCardIds = pool
    .filter((c) => c.id !== guardian?.id && c.id !== playerLeadHeroId)
    .slice(0, stage.stageType === 'boss' || stage.stageType === 'final-boss' ? 4 : 2)
    .map((c) => c.id);

  return {
    leadHeroId: guardian?.id ?? null,
    cardIds: supportCardIds,
    exactDeckOnly: true,
  };
}

/**
 * Returns the Campaign's editable BattleDeckEntry list for the Campaign Deck Editor,
 * falling back to the legacy single `campaignDeck` or a blank 10-card starter slot.
 */
export function getCampaignDecksForEditor(
  state: CampaignState
): { decks: BattleDeckEntry[]; equippedIndex: number } {
  if (state.campaignDecks && state.campaignDecks.length > 0) {
    const idx = Math.max(
      0,
      Math.min(state.campaignDecks.length - 1, state.campaignEquippedDeckIndex ?? 0)
    );
    return { decks: state.campaignDecks, equippedIndex: idx };
  }
  const hasLegacy =
    Boolean(state.campaignDeck.leadHeroId) || state.campaignDeck.cardIds.length > 0;
  if (hasLegacy) {
    return {
      decks: [
        {
          name: 'CAMPAIGN DECK 1',
          leadHeroId: state.campaignDeck.leadHeroId ?? '',
          cardIds: state.campaignDeck.cardIds.slice(0, CAMPAIGN_MAX_DECK_SIZE),
        },
      ],
      equippedIndex: 0,
    };
  }
  return {
    decks: [
      {
        name: 'CAMPAIGN DECK 1',
        leadHeroId: '',
        cardIds: [],
      },
    ],
    equippedIndex: 0,
  };
}

/**
 * Persists edited Campaign decks back onto CampaignState, enforcing the 10-card limit
 * and keeping `campaignState.campaignDeck` synchronized with the equipped slot.
 */
export function syncCampaignDecksIntoState(
  state: CampaignState,
  decks: BattleDeckEntry[],
  equippedIndex: number,
  allCards: CardData[]
): CampaignState {
  const validIds = new Set(allCards.map((c) => c.id));
  const normalizedDecks: BattleDeckEntry[] = (decks.length > 0
    ? decks
    : [{ name: 'CAMPAIGN DECK 1', leadHeroId: '', cardIds: [] }]
  )
    .slice(0, 12)
    .map((d, idx) => {
      const heroId = d.leadHeroId && validIds.has(d.leadHeroId) ? d.leadHeroId : '';
      const ids = d.cardIds
        .filter((id) => validIds.has(id) && id !== heroId)
        .slice(0, CAMPAIGN_MAX_DECK_SIZE);
      return {
        name: d.name.trim().toUpperCase().slice(0, 24) || `CAMPAIGN DECK ${idx + 1}`,
        leadHeroId: heroId,
        cardIds: ids,
        ...(d.testMode ? { testMode: true } : {}),
      };
    });

  const safeIdx = Math.max(0, Math.min(normalizedDecks.length - 1, equippedIndex));
  const active = normalizedDecks[safeIdx];

  return {
    ...state,
    campaignDecks: normalizedDecks,
    campaignEquippedDeckIndex: safeIdx,
    campaignDeck: {
      leadHeroId: active?.leadHeroId ? active.leadHeroId : null,
      cardIds: active?.cardIds ?? [],
    },
  };
}

export interface CampaignReadyDeckOption {
  index: number;
  deck: BattleDeckEntry;
  leadHero: CardData;
  isEquipped: boolean;
}

/**
 * Returns all saved Campaign decks that have a valid Library Hero assigned (`isCardHero`).
 * Used by the Mission Door Deck Chooser before launching into a stage battle.
 */
export function getCampaignReadyDecks(
  state: CampaignState,
  allCards: CardData[],
  heroConfig: HeroFieldConfig = DEFAULT_HERO_CONFIG
): CampaignReadyDeckOption[] {
  const { decks, equippedIndex } = getCampaignDecksForEditor(state);
  const byId = new Map(allCards.map((c) => [c.id, c]));
  const options: CampaignReadyDeckOption[] = [];
  decks.forEach((deck, index) => {
    const hero = deck.leadHeroId ? byId.get(deck.leadHeroId) : undefined;
    if (!hero || !isCardHero(hero, heroConfig)) return;
    options.push({
      index,
      deck,
      leadHero: hero,
      isEquipped: index === equippedIndex,
    });
  });
  return options;
}
