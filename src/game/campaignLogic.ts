import type {
  BattleDeckEntry,
  CampaignActDefinition,
  CampaignAllyDeckMode,
  CampaignDeck,
  CampaignPack,
  CampaignStageDefinition,
  CampaignStageOverrideConfig,
  CampaignStageOverrideStore,
  CampaignState,
  CampaignUnlockedEffectStyle,
  CardData,
  HeroFieldConfig,
  RarityTier,
} from '../types/game';
import type { BattleDeckInput } from './battleGridLogic';
import { isEvolutionLockedTier } from './cardLogic';
import { DEFAULT_HERO_CONFIG, isCardHero } from './heroLogic';

export const CAMPAIGN_STORAGE_KEY = 'abyssal_campaign_state_v1';
export const CAMPAIGN_STAGE_OVERRIDES_KEY = 'abyssal_campaign_stage_overrides_v1';
export const CAMPAIGN_TOTAL_STAGES = 500;
export const CAMPAIGN_STAGES_PER_ACT = 50;
export const CAMPAIGN_SUBTIER_SIZE = 10;
export const CAMPAIGN_MAX_DECK_SIZE = 50;
export const CAMPAIGN_STARTER_DECK_SIZE = 8;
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
];
export const CAMPAIGN_STARTER_UNLOCKED_IDS: readonly string[] = [
  'card-terrabane-lvl1',
  'card-dawnblade-lvl1',
  'card-ironclad-lvl1',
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
  rewardCardIds?: string[];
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
    rewardCardIds: ['card-medusara-lvl1'],
    rewardNote: '+10 Gold · Medusa Reward · 1x Starter Ally Pack · Unlock Stage 2',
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
  87: {
    title: 'VOLCANO CALDERA PASS',
    description:
      'Molten eruptions sweep the caldera — configure lost ally companions and volcanic guardians in the Campaign Editor.',
    stageType: 'skirmish',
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

export function getStageDefinition(
  stageNumber: number,
  customOverrides?: CampaignStageOverrideStore
): CampaignStageDefinition {
  const clamped = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(stageNumber)));
  const act = getActForStage(clamped);
  const override = STAGE_OVERRIDES[clamped];
  const userOverride = customOverrides?.[clamped];
  const isFinal = clamped === CAMPAIGN_TOTAL_STAGES;
  const isBoss = isFinal || clamped % 10 === 0;
  const stageType: CampaignStageDefinition['stageType'] =
    userOverride?.stageType ??
    override?.stageType ??
    (isFinal ? 'final-boss' : isBoss ? 'boss' : 'skirmish');

  const rewardPacks = override?.rewardPacks ?? (isFinal ? 5 : isBoss ? 3 : 1);
  const rewardGold =
    override?.rewardGold ??
    (isFinal ? 1000 : isBoss ? 250 + act.actNumber * 50 : 50 + (act.actNumber - 1) * 70);
  const enemyLevel =
    userOverride?.enemyLevel ??
    override?.enemyLevel ??
    Math.max(5, Math.round(5 + (clamped - 1) * 0.4));

  const cleanHeroIds = (ids: string[] | undefined): string[] =>
    Array.from(
      new Set(
        (ids ?? [])
          .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
          .map((id) => id.trim())
      )
    ).slice(0, 5);

  let rawEnemyHeroIds: string[] =
    userOverride && userOverride.enemyHeroIds !== undefined
      ? userOverride.enemyHeroIds
      : override && (override as any).enemyHeroIds
        ? (override as any).enemyHeroIds
        : userOverride?.enemyHeroId !== undefined
          ? userOverride.enemyHeroId
            ? [userOverride.enemyHeroId]
            : []
          : override?.enemyHeroId
            ? [override.enemyHeroId]
            : [];
  // Legacy/inconsistent overrides may carry a lead id alongside an empty hero list.
  if (
    rawEnemyHeroIds.length === 0 &&
    userOverride?.enemyHeroId &&
    (userOverride.enemyHeroIds !== undefined || userOverride.enemyHeroId !== undefined)
  ) {
    rawEnemyHeroIds = [userOverride.enemyHeroId];
  }
  const resolvedEnemyHeroIds = cleanHeroIds(rawEnemyHeroIds);
  const resolvedEnemyHeroId = resolvedEnemyHeroIds[0] ?? null;

  let rawAllyHeroIds: string[] =
    userOverride && userOverride.allyHeroIds !== undefined
      ? userOverride.allyHeroIds
      : (override as any)?.allyHeroIds
        ? (override as any).allyHeroIds
        : userOverride?.allyHeroId !== undefined
          ? userOverride.allyHeroId
            ? [userOverride.allyHeroId]
            : []
          : [];
  if (rawAllyHeroIds.length === 0 && userOverride?.allyHeroId) {
    rawAllyHeroIds = [userOverride.allyHeroId];
  }
  const resolvedAllyHeroIds = cleanHeroIds(rawAllyHeroIds);

  const resolvedEnemyCardIds =
    userOverride && userOverride.enemyCardIds !== undefined
      ? [...userOverride.enemyCardIds].slice(0, CAMPAIGN_MAX_DECK_SIZE)
      : override?.enemyCardIds
        ? [...override.enemyCardIds]
        : [];
  const resolvedEnemyAssigned =
    userOverride &&
    (userOverride.enemyAssigned !== undefined ||
      userOverride.enemyHeroId !== undefined ||
      userOverride.enemyHeroIds !== undefined ||
      userOverride.enemyCardIds !== undefined)
      ? Boolean(
          userOverride.enemyAssigned ??
            (Boolean(resolvedEnemyHeroId) || resolvedEnemyHeroIds.length > 0 || resolvedEnemyCardIds.length > 0)
        )
      : Boolean(override?.enemyAssigned);

  const stageIsBossLike = stageType === 'boss' || stageType === 'final-boss';

  return {
    stageNumber: clamped,
    actNumber: act.actNumber,
    title:
      userOverride?.title?.trim() ||
      override?.title ||
      (stageIsBossLike ? `BOSS CITADEL · STAGE ${clamped}` : `OUTPOST · STAGE ${clamped}`),
    description:
      userOverride?.description?.trim() ||
      override?.description ||
      (stageIsBossLike
        ? `Stage ${clamped} Boss Citadel in ${act.subtitle}. Boss & enemy cards remain empty until assigned.`
        : `Stage ${clamped} mission in ${act.subtitle}. Enemy squad remains empty until assigned.`),
    missionObjective:
      userOverride?.missionObjective?.trim() ||
      override?.missionObjective ||
      'Defeat the enemy hero',
    stageType,
    enemyLevel,
    // Kept intentionally empty/unassigned until the user specifies which boss & cards go where.
    enemyHeroId: resolvedEnemyHeroId,
    enemyHeroIds: resolvedEnemyHeroIds,
    enemyCardIds: resolvedEnemyCardIds,
    enemyAssigned: resolvedEnemyAssigned,
    rewardPacks,
    rewardGold,
    rewardNote:
      override?.rewardNote ??
      (stageIsBossLike
        ? `Hero Slot + ${rewardPacks} Packs`
        : `${rewardPacks}x Card Pack · Unlock Stage ${Math.min(CAMPAIGN_TOTAL_STAGES, clamped + 1)}`),
    rewardHeroUnlockId: null,
    rewardCardIds:
      userOverride && userOverride.rewardCardIds !== undefined
        ? [...userOverride.rewardCardIds]
        : override?.rewardCardIds
          ? [...override.rewardCardIds]
          : [],
    unlockedEffectStyle: userOverride?.unlockedEffectStyle ?? 'auto',
    allyHeroIds: resolvedAllyHeroIds,
  };
}

export function getStagesInRange(
  startStage: number,
  endStage: number,
  customOverrides?: CampaignStageOverrideStore
): CampaignStageDefinition[] {
  const start = Math.max(1, startStage);
  const end = Math.min(CAMPAIGN_TOTAL_STAGES, endStage);
  const list: CampaignStageDefinition[] = [];
  for (let s = start; s <= end; s++) {
    list.push(getStageDefinition(s, customOverrides));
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
    pendingRewardCardIds: [],
    claimedRewardCardIds: [],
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

  // Strip legacy starter 'card-alarion-lvl1' unless legitimately earned via a Campaign Pack
  const LEGACY_REMOVED_STARTER_ID = 'card-alarion-lvl1';
  const earnedAlarionViaPack = openedHistory.some(
    (entry) => Array.isArray(entry.cardIds) && entry.cardIds.includes(LEGACY_REMOVED_STARTER_ID)
  );

  const sanitizedCampaignDeck = earnedAlarionViaPack
    ? campaignDeck
    : {
        ...campaignDeck,
        cardIds: campaignDeck.cardIds.filter((id) => id !== LEGACY_REMOVED_STARTER_ID),
      };

  const sanitizedCampaignDecks = rawCampaignDecks?.map((deck) =>
    earnedAlarionViaPack
      ? deck
      : {
          ...deck,
          cardIds: deck.cardIds.filter((id) => id !== LEGACY_REMOVED_STARTER_ID),
        }
  );

  // Respect the player's actual unlocked pool — never forcibly re-inject removed starter cards.
  const filteredUnlockedIds = earnedAlarionViaPack
    ? unlockedCardIds
    : unlockedCardIds.filter((id) => id !== LEGACY_REMOVED_STARTER_ID);

  const pendingRewardCardIds = Array.isArray(parsed.pendingRewardCardIds)
    ? parsed.pendingRewardCardIds
        .filter((id): id is string => typeof id === 'string' && validIds.has(id))
        .slice(0, CAMPAIGN_MAX_DECK_SIZE)
    : [];

  const claimedRewardCardIds = Array.isArray(parsed.claimedRewardCardIds)
    ? Array.from(
        new Set(
          parsed.claimedRewardCardIds.filter(
            (id): id is string => typeof id === 'string' && validIds.has(id)
          )
        )
      )
    : [];

  return {
    highestUnlockedStage,
    defeatedStages,
    selectedStage,
    gold,
    unopenedPacks,
    totalPacksEarned,
    openedHistory,
    unlockedCardIds: filteredUnlockedIds,
    pendingRewardCardIds,
    claimedRewardCardIds,
    campaignDeck: sanitizedCampaignDeck,
    ...(sanitizedCampaignDecks
      ? { campaignDecks: sanitizedCampaignDecks, campaignEquippedDeckIndex }
      : {}),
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
  rewardCardsAwarded: string[];
  goldAwarded: number;
  unlockedNextStage: number | null;
}

export function completeCampaignStage(
  state: CampaignState,
  stageNumber: number,
  now = Date.now(),
  customOverrides?: CampaignStageOverrideStore
): CampaignStageClearResult {
  const stage = getStageDefinition(stageNumber, customOverrides);
  const alreadyDefeated = state.defeatedStages.includes(stage.stageNumber);

  // Sequential rule: must defeat current unlocked stage to advance, or replay a cleared stage.
  if (stage.stageNumber > state.highestUnlockedStage) {
    return {
      nextState: state,
      firstTimeClear: false,
      packsAwarded: [],
      rewardCardsAwarded: [],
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

  const rewardCardsAwarded = alreadyDefeated
    ? []
    : [...(stage.rewardCardIds ?? [])];

  const existingPending = state.pendingRewardCardIds ?? [];
  const nextPendingRewards =
    rewardCardsAwarded.length > 0
      ? [...existingPending, ...rewardCardsAwarded].slice(0, CAMPAIGN_MAX_DECK_SIZE)
      : existingPending;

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
    pendingRewardCardIds: nextPendingRewards,
  };

  return {
    nextState,
    firstTimeClear: !alreadyDefeated,
    packsAwarded,
    rewardCardsAwarded,
    goldAwarded,
    unlockedNextStage,
  };
}

/**
 * Claims one pending stage reward card (e.g. Medusa from Stage 1), unlocking it
 * in the Campaign Pool and optionally adding it directly to the equipped deck.
 */
export function claimCampaignRewardCard(
  state: CampaignState,
  cardId: string,
  options?: { addToDeck?: boolean }
): CampaignState {
  const pending = [...(state.pendingRewardCardIds ?? [])];
  const idx = pending.indexOf(cardId);
  if (idx === -1) return state;
  pending.splice(idx, 1);

  const nextUnlocked = Array.from(new Set([...state.unlockedCardIds, cardId]));
  const nextClaimed = Array.from(new Set([...(state.claimedRewardCardIds ?? []), cardId]));
  let nextDeck = state.campaignDeck;
  let nextDecks = state.campaignDecks;
  const equippedIdx = state.campaignEquippedDeckIndex ?? 0;

  if (
    options?.addToDeck &&
    cardId !== state.campaignDeck.leadHeroId &&
    state.campaignDeck.cardIds.length < CAMPAIGN_MAX_DECK_SIZE
  ) {
    nextDeck = {
      ...state.campaignDeck,
      cardIds: [...state.campaignDeck.cardIds, cardId],
    };
    if (state.campaignDecks && state.campaignDecks.length > 0) {
      nextDecks = state.campaignDecks.map((d, i) =>
        i === equippedIdx && d.leadHeroId !== cardId && d.cardIds.length < CAMPAIGN_MAX_DECK_SIZE
          ? { ...d, cardIds: [...d.cardIds, cardId] }
          : d
      );
    }
  }

  return {
    ...state,
    unlockedCardIds: nextUnlocked,
    pendingRewardCardIds: pending,
    claimedRewardCardIds: nextClaimed,
    campaignDeck: nextDeck,
    ...(nextDecks ? { campaignDecks: nextDecks } : {}),
  };
}

/**
 * Claims all pending stage reward cards into the Campaign Pool, optionally adding
 * each one directly into the equipped Campaign Deck up to CAMPAIGN_MAX_DECK_SIZE.
 */
export function claimAllCampaignRewardCards(
  state: CampaignState,
  options?: { addToDeck?: boolean }
): CampaignState {
  let current = state;
  const toClaim = [...(state.pendingRewardCardIds ?? [])];
  for (const cardId of toClaim) {
    current = claimCampaignRewardCard(current, cardId, options);
  }
  return current;
}

/**
 * Removes a single unwanted card ID from the player's unlocked Campaign Pool
 * without deleting their other unlocked cards or pending rewards.
 */
export function removeCardFromCampaignPool(
  state: CampaignState,
  cardId: string
): CampaignState {
  const nextUnlocked = state.unlockedCardIds.filter((id) => id !== cardId);
  return {
    ...state,
    unlockedCardIds: nextUnlocked,
  };
}

/**
 * Resets the Campaign Pool & active deck to strictly fresh:
 * uses the given stage's Stage Editor ally configuration if set to 'custom',
 * or leaves both pool and deck completely empty (0 cards) if no custom squad is configured.
 * Earned pending rewards remain claimable.
 */
export function resetCampaignPoolFresh(
  state: CampaignState,
  stageNumber?: number,
  stageOverrides?: CampaignStageOverrideStore,
  allCards?: CardData[]
): CampaignState {
  const validIds = allCards ? new Set(allCards.map((c) => c.id)) : null;
  const cfg = stageNumber ? stageOverrides?.[stageNumber] : undefined;
  const useCustomStage = cfg?.allyMode === 'custom';

  const freshHeroId = useCustomStage
    ? ((cfg.allyHeroIds?.[0] ?? cfg.allyHeroId ?? null) || null)
    : null;
  const validFreshHeroId =
    freshHeroId && (!validIds || validIds.has(freshHeroId)) ? freshHeroId : null;

  const freshCardIds = useCustomStage
    ? (cfg.allyCardIds ?? [])
        .filter((id) => (!validIds || validIds.has(id)) && id !== validFreshHeroId)
        .slice(0, CAMPAIGN_MAX_DECK_SIZE)
    : [];

  const freshPool = Array.from(
    new Set([
      ...(validFreshHeroId ? [validFreshHeroId] : []),
      ...(useCustomStage ? (cfg.allyHeroIds ?? []).filter((id) => !validIds || validIds.has(id)) : []),
      ...freshCardIds,
    ])
  );

  const equippedIdx = state.campaignEquippedDeckIndex ?? 0;
  const baseDecks = getCampaignDecksForEditor(state).decks;
  const nextDecks = baseDecks.map((d, i) =>
    i === equippedIdx
      ? {
          ...d,
          leadHeroId: validFreshHeroId ?? '',
          cardIds: [...freshCardIds],
        }
      : d
  );

  return {
    ...state,
    unlockedCardIds: freshPool,
    campaignDeck: {
      leadHeroId: validFreshHeroId,
      cardIds: [...freshCardIds],
    },
    campaignDecks: nextDecks,
    campaignEquippedDeckIndex: Math.max(0, Math.min(nextDecks.length - 1, equippedIdx)),
  };
}

/**
 * Returns true if any stage override explicitly configures an ally deck
 * (custom squad, ally cards, ally heroes, or delta ally additions).
 */
export function hasStageEditorAllyConfig(
  stageOverrides?: CampaignStageOverrideStore
): boolean {
  if (!stageOverrides) return false;
  return Object.values(stageOverrides).some(
    (cfg) =>
      cfg.allyMode === 'custom' ||
      (cfg.allyCardIds?.length ?? 0) > 0 ||
      (cfg.allyHeroIds?.length ?? 0) > 0 ||
      Boolean(cfg.allyHeroId) ||
      (cfg.addedAllyCardIds?.length ?? 0) > 0
  );
}

/**
 * Returns ONLY the exact card IDs authored inside the Campaign Stage Editor
 * (up through the active stage, or all stages if none specified) PLUS claimed
 * reward cards (e.g. Medusa). Unwanted/extra starter cards are excluded.
 */
export function getAllowedStageAndRewardCardIds(
  state: CampaignState,
  stageNumber?: number,
  stageOverrides?: CampaignStageOverrideStore,
  allCards?: CardData[]
): string[] {
  const validIds = allCards ? new Set(allCards.map((c) => c.id)) : null;
  const ids = new Set<string>();
  const addIfValid = (id: string | null | undefined) => {
    if (!id) return;
    if (!validIds || validIds.has(id)) ids.add(id);
  };

  if (stageOverrides) {
    const entries = Object.values(stageOverrides);
    const scopedEntries =
      stageNumber && entries.some((e) => e.stageNumber <= stageNumber)
        ? entries.filter((e) => e.stageNumber <= stageNumber)
        : entries;
    for (const cfg of scopedEntries) {
      for (const id of cfg.allyHeroIds ?? []) addIfValid(id);
      addIfValid(cfg.allyHeroId);
      for (const id of cfg.allyCardIds ?? []) addIfValid(id);
      for (const id of cfg.addedAllyCardIds ?? []) addIfValid(id);
    }
  }

  for (const id of state.claimedRewardCardIds ?? []) addIfValid(id);

  // When advancing to later stages (e.g. Stage 2 inherit), preserve reward cards
  // earned from already-defeated earlier stages so they stay usable in the pool.
  if (stageNumber && stageNumber > 1 && state.defeatedStages.length > 0) {
    for (const defeatedNum of state.defeatedStages) {
      if (defeatedNum < stageNumber) {
        const defeatedStage = getStageDefinition(defeatedNum, stageOverrides);
        for (const id of defeatedStage.rewardCardIds ?? []) addIfValid(id);
      }
    }
  }

  return Array.from(ids);
}

/**
 * Restores and strictly syncs Campaign Deck & Pool immediately when the user saves
 * a stage in the Campaign Stage Editor tab:
 * - Removes EVERY extra card not configured in the Stage tab or claimed rewards.
 * - If the saved stage uses `allyMode: 'custom'`, restores the equipped Campaign Deck
 *   to that stage's exact Hero & card list so the user can open Deck Edit to see,
 *   sort, edit, or clear them freely.
 */
export function syncCampaignStateWithStageEditor(
  state: CampaignState,
  savedStageNumber: number,
  stageOverrides: CampaignStageOverrideStore,
  allCards?: CardData[]
): CampaignState {
  const validIds = allCards ? new Set(allCards.map((c) => c.id)) : null;
  const isValid = (id: string | null | undefined): id is string =>
    Boolean(id && (!validIds || validIds.has(id)));

  const cfg = stageOverrides[savedStageNumber];
  const cfgMode: CampaignAllyDeckMode = cfg?.allyMode ?? 'inherit';
  const cfgHeroIds = Array.from(
    new Set(
      [...(cfg?.allyHeroIds ?? []), cfg?.allyHeroId ?? ''].filter((id): id is string => isValid(id))
    )
  ).slice(0, 5);
  const hasExplicitAllyEdit =
    Boolean(cfg) &&
    (cfgMode === 'custom' ||
      (cfgMode === 'delta' && (cfg.addedAllyCardIds?.length ?? 0) > 0) ||
      (savedStageNumber === 1 && cfgHeroIds.length > 0));

  // If the user saved a later stage in 'inherit' mode with no ally changes
  // (e.g., only editing enemy deck or title), preserve the existing pool/deck
  // and just prune any disallowed cards if Stage Editor manages allies.
  if (!hasExplicitAllyEdit) {
    if (!hasStageEditorAllyConfig(stageOverrides)) return state;
    return pruneCampaignStateToStageAndRewards(state, stageOverrides, allCards, savedStageNumber);
  }

  // Delete ALL cards in the pool & ALL deck content, then add ONLY the cards
  // from this saved stage edit into both the pool AND the deck content.
  const stageLeadHeroId: string | null = cfgHeroIds[0] ?? null;
  const rawStageDeckCards =
    cfgMode === 'custom'
      ? (cfg?.allyCardIds ?? [])
      : cfgMode === 'delta'
        ? (cfg?.addedAllyCardIds ?? [])
        : (cfg?.allyCardIds ?? []);

  const nextCardIds = rawStageDeckCards
    .filter((id) => isValid(id) && id !== stageLeadHeroId)
    .slice(0, CAMPAIGN_MAX_DECK_SIZE);

  // Pool contains strictly every hero + deck card authored in this saved stage edit.
  const nextUnlockedIds = Array.from(new Set([...cfgHeroIds, ...nextCardIds]));

  const currentEquipped = getCampaignDecksForEditor(state).decks[state.campaignEquippedDeckIndex ?? 0];
  const deckName =
    currentEquipped?.name?.trim().toUpperCase().slice(0, 24) ||
    `STAGE ${savedStageNumber} DECK`;

  const nextDecks: BattleDeckEntry[] = [
    {
      name: deckName,
      leadHeroId: stageLeadHeroId ?? '',
      cardIds: [...nextCardIds],
    },
  ];

  return {
    ...state,
    unlockedCardIds: nextUnlockedIds,
    claimedRewardCardIds: [],
    campaignDeck: {
      leadHeroId: stageLeadHeroId,
      cardIds: [...nextCardIds],
    },
    campaignDecks: nextDecks,
    campaignEquippedDeckIndex: 0,
  };
}

/**
 * Strips ONLY disallowed extra cards (anything not authored in the Campaign Stage
 * Editor tab, claimed rewards, or pack pulls) from unlockedCardIds, campaignDeck,
 * and campaignDecks WITHOUT resetting the user's custom deck order or removals.
 * Returns the exact same state reference if nothing needed to be removed.
 */
export function pruneCampaignStateToStageAndRewards(
  state: CampaignState,
  stageOverrides?: CampaignStageOverrideStore,
  allCards?: CardData[],
  stageNumber?: number
): CampaignState {
  if (!hasStageEditorAllyConfig(stageOverrides)) return state;
  const allowedList = getAllowedStageAndRewardCardIds(
    state,
    stageNumber,
    stageOverrides,
    allCards
  );
  const allowedSet = new Set(allowedList);

  const nextUnlocked = state.unlockedCardIds.filter((id) => allowedSet.has(id));
  const nextLeadHeroId =
    state.campaignDeck.leadHeroId && allowedSet.has(state.campaignDeck.leadHeroId)
      ? state.campaignDeck.leadHeroId
      : null;
  const nextCardIds = state.campaignDeck.cardIds.filter(
    (id) => allowedSet.has(id) && id !== nextLeadHeroId
  );

  let changed =
    nextUnlocked.length !== state.unlockedCardIds.length ||
    nextLeadHeroId !== state.campaignDeck.leadHeroId ||
    nextCardIds.length !== state.campaignDeck.cardIds.length;

  const nextDecks = state.campaignDecks?.map((d) => {
    const cleanHero = d.leadHeroId && allowedSet.has(d.leadHeroId) ? d.leadHeroId : '';
    const cleanCards = d.cardIds.filter((id) => allowedSet.has(id) && id !== cleanHero);
    if (cleanHero !== d.leadHeroId || cleanCards.length !== d.cardIds.length) {
      changed = true;
    }
    return {
      ...d,
      leadHeroId: cleanHero,
      cardIds: cleanCards,
    };
  });

  if (!changed) return state;

  return {
    ...state,
    unlockedCardIds: nextUnlocked,
    campaignDeck: {
      leadHeroId: nextLeadHeroId,
      cardIds: nextCardIds,
    },
    ...(nextDecks ? { campaignDecks: nextDecks } : {}),
  };
}

/**
 * Returns the exact card IDs visible in the Campaign Deck Builder pool.
 * Once the user configures any stage's ally deck in the Stage Editor tab,
 * strictly returns ONLY Stage Editor cards + claimed rewards + pack pulls
 * (removing all unrequested extra/starter cards).
 */
export function getCampaignDeckPoolCardIds(
  state: CampaignState,
  stageNumber?: number,
  stageOverrides?: CampaignStageOverrideStore,
  allCards?: CardData[]
): string[] {
  if (hasStageEditorAllyConfig(stageOverrides)) {
    return getAllowedStageAndRewardCardIds(state, stageNumber, stageOverrides, allCards);
  }
  const validIds = allCards ? new Set(allCards.map((c) => c.id)) : null;
  const ids = new Set<string>();
  for (const id of state.unlockedCardIds) {
    if (!validIds || validIds.has(id)) ids.add(id);
  }
  for (const id of state.claimedRewardCardIds ?? []) {
    if (!validIds || validIds.has(id)) ids.add(id);
  }
  return Array.from(ids);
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
  rng: () => number = Math.random,
  stageOverrides?: CampaignStageOverrideStore
): OpenPackOutcome | null {
  const pack = state.unopenedPacks.find((p) => p.id === packId);
  if (!pack) return null;

  const cardById = new Map(allCards.map((c) => [c.id, c]));
  const sourceStage = getStageDefinition(pack.sourceStage, stageOverrides);
  const configuredRewardIds = (sourceStage.rewardCardIds ?? []).filter((id) =>
    cardById.has(id)
  );

  let revealedCards: CardData[];
  if (configuredRewardIds.length > 0) {
    // Award the stage's configured reward cards across all 3 pack slots
    // (e.g. Stage 1 reward ['card-medusara-lvl1'] reveals 3 Medusa cards).
    const rewardCards = configuredRewardIds
      .map((id) => cardById.get(id))
      .filter((c): c is CardData => Boolean(c));
    revealedCards = Array.from(
      { length: CAMPAIGN_PACK_CARD_COUNT },
      (_, idx) => rewardCards[idx % rewardCards.length]
    );
  } else {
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
    revealedCards = [byRarityDesc[1], byRarityDesc[0], byRarityDesc[2]];
  }

  const revealedIds = revealedCards.map((c) => c.id);
  const revealedIdSet = new Set(revealedIds);
  const newUnlocked = Array.from(new Set([...state.unlockedCardIds, ...revealedIds]));
  const newClaimedRewards = Array.from(
    new Set([...(state.claimedRewardCardIds ?? []), ...revealedIds])
  );
  // Clear matching pending reward entries already delivered by this pack
  const nextPendingRewards = (state.pendingRewardCardIds ?? []).filter(
    (id) => !revealedIdSet.has(id)
  );

  const nextState: CampaignState = {
    ...state,
    unopenedPacks: state.unopenedPacks.filter((p) => p.id !== pack.id),
    unlockedCardIds: newUnlocked,
    claimedRewardCardIds: newClaimedRewards,
    pendingRewardCardIds: nextPendingRewards,
    openedHistory: [
      {
        packId: pack.id,
        openedAt: Date.now(),
        cardIds: revealedIds,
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
  const validIds = new Set(allCards.map((c) => c.id));
  const stageHeroIds = Array.from(
    new Set(
      (stage.enemyHeroIds && stage.enemyHeroIds.length > 0
        ? stage.enemyHeroIds
        : stage.enemyHeroId
          ? [stage.enemyHeroId]
          : []
      ).filter((id): id is string => typeof id === 'string' && validIds.has(id))
    )
  ).slice(0, 5);
  const exactEnemyCardIds = stage.enemyCardIds
    .filter((id) => validIds.has(id))
    .slice(0, CAMPAIGN_MAX_DECK_SIZE);

  // Assigned stages always load their exact configured deck list (even when empty)
  // and every configured enemy hero commander slot.
  if (stage.enemyAssigned || stageHeroIds.length > 0) {
    if (stageHeroIds.length > 0) {
      return {
        leadHeroId: stageHeroIds[0],
        heroIds: stageHeroIds,
        cardIds: exactEnemyCardIds,
        exactDeckOnly: true,
      };
    }
    // Assigned cards without an explicit hero still keep the exact card list
    // while borrowing a safe fallback commander.
    if (exactEnemyCardIds.length > 0) {
      const playable = allCards.filter((c) => !isEvolutionLockedTier(c));
      const pool = playable.length > 0 ? playable : allCards;
      const fallbackGuardian =
        pool.find((c) => c.id !== playerLeadHeroId && c.id === 'card-malakor-lvl1') ??
        pool.find((c) => c.id !== playerLeadHeroId) ??
        pool[0];
      return {
        leadHeroId: fallbackGuardian?.id ?? null,
        heroIds: fallbackGuardian ? [fallbackGuardian.id] : [],
        cardIds: exactEnemyCardIds,
        exactDeckOnly: true,
      };
    }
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
    heroIds: guardian ? [guardian.id] : [],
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

const VALID_STAGE_TYPES = new Set<CampaignStageDefinition['stageType']>([
  'skirmish',
  'ally',
  'boss',
  'final-boss',
]);

const VALID_UNLOCK_EFFECTS = new Set<CampaignUnlockedEffectStyle>([
  'auto',
  'emerald-pulse',
  'golden-burst',
  'arcane-flame',
  'none',
]);

const VALID_ALLY_MODES = new Set<CampaignAllyDeckMode>(['inherit', 'delta', 'custom']);

export function sanitizeCampaignStageOverrideConfig(
  raw: unknown,
  stageNumber: number,
  allCards?: CardData[]
): CampaignStageOverrideConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<CampaignStageOverrideConfig>;
  const safeStage = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(stageNumber)));
  const validIds = allCards ? new Set(allCards.map((c) => c.id)) : null;

  const filterCardIds = (list: unknown): string[] | undefined => {
    if (!Array.isArray(list)) return undefined;
    return list
      .filter((id): id is string => typeof id === 'string' && id.trim().length > 0 && (!validIds || validIds.has(id)))
      .slice(0, CAMPAIGN_MAX_DECK_SIZE);
  };

  const out: CampaignStageOverrideConfig = { stageNumber: safeStage };

  if (typeof parsed.title === 'string' && parsed.title.trim()) {
    out.title = parsed.title.trim().slice(0, 80);
  }
  if (typeof parsed.description === 'string' && parsed.description.trim()) {
    out.description = parsed.description.trim().slice(0, 400);
  }
  if (typeof parsed.missionObjective === 'string' && parsed.missionObjective.trim()) {
    out.missionObjective = parsed.missionObjective.trim().slice(0, 120);
  }
  if (parsed.stageType && VALID_STAGE_TYPES.has(parsed.stageType)) {
    out.stageType = parsed.stageType;
  }
  if (typeof parsed.enemyLevel === 'number' && Number.isFinite(parsed.enemyLevel)) {
    out.enemyLevel = Math.max(1, Math.min(999, Math.round(parsed.enemyLevel)));
  }
  const filterHeroIds = (list: unknown): string[] | undefined => {
    if (!Array.isArray(list)) return undefined;
    return Array.from(
      new Set(
        list
          .filter((id): id is string => typeof id === 'string' && id.trim().length > 0 && (!validIds || validIds.has(id.trim())))
          .map((id) => id.trim())
      )
    ).slice(0, 5);
  };
  const filterHeroId = (value: unknown): string | null | undefined => {
    if (value === null) return null;
    if (typeof value === 'string' && value.trim() && (!validIds || validIds.has(value.trim()))) {
      return value.trim();
    }
    return undefined;
  };

  let enemyHeroIds = filterHeroIds(parsed.enemyHeroIds);
  const rawEnemyHeroId = filterHeroId(parsed.enemyHeroId);
  if (rawEnemyHeroId && (!enemyHeroIds || enemyHeroIds.length === 0)) {
    enemyHeroIds = [rawEnemyHeroId];
  }
  if (enemyHeroIds !== undefined) {
    out.enemyHeroIds = enemyHeroIds;
    if (enemyHeroIds.length > 0) out.enemyHeroId = enemyHeroIds[0];
  }
  if (rawEnemyHeroId === null && (!enemyHeroIds || enemyHeroIds.length === 0)) {
    out.enemyHeroId = null;
  }
  const enemyCardIds = filterCardIds(parsed.enemyCardIds);
  if (enemyCardIds !== undefined) {
    out.enemyCardIds = enemyCardIds;
  }
  if (typeof parsed.enemyAssigned === 'boolean') {
    out.enemyAssigned = parsed.enemyAssigned;
  }

  if (parsed.allyMode && VALID_ALLY_MODES.has(parsed.allyMode)) {
    out.allyMode = parsed.allyMode;
  }
  let allyHeroIds = filterHeroIds(parsed.allyHeroIds);
  const rawAllyHeroId = filterHeroId(parsed.allyHeroId);
  if (rawAllyHeroId && (!allyHeroIds || allyHeroIds.length === 0)) {
    allyHeroIds = [rawAllyHeroId];
  }
  if (allyHeroIds !== undefined) {
    out.allyHeroIds = allyHeroIds;
    if (allyHeroIds.length > 0) out.allyHeroId = allyHeroIds[0];
  }
  if (rawAllyHeroId === null && (!allyHeroIds || allyHeroIds.length === 0)) {
    out.allyHeroId = null;
  }
  const allyCardIds = filterCardIds(parsed.allyCardIds);
  if (allyCardIds !== undefined) out.allyCardIds = allyCardIds;
  const addedAllyCardIds = filterCardIds(parsed.addedAllyCardIds);
  if (addedAllyCardIds !== undefined) out.addedAllyCardIds = addedAllyCardIds;
  const lostAllyCardIds = filterCardIds(parsed.lostAllyCardIds);
  if (lostAllyCardIds !== undefined) out.lostAllyCardIds = lostAllyCardIds;

  if (typeof parsed.applyDeltaToProgression === 'boolean') {
    out.applyDeltaToProgression = parsed.applyDeltaToProgression;
  }
  if (parsed.unlockedEffectStyle && VALID_UNLOCK_EFFECTS.has(parsed.unlockedEffectStyle)) {
    out.unlockedEffectStyle = parsed.unlockedEffectStyle;
  }
  const rewardCardIds = filterCardIds(parsed.rewardCardIds);
  if (rewardCardIds !== undefined) {
    out.rewardCardIds = rewardCardIds;
  }

  return out;
}

export function sanitizeCampaignStageOverrides(
  raw: unknown,
  allCards?: CardData[]
): CampaignStageOverrideStore {
  if (!raw || typeof raw !== 'object') return {};
  const out: CampaignStageOverrideStore = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    const stageNumber = Math.floor(Number(key));
    if (!Number.isFinite(stageNumber) || stageNumber < 1 || stageNumber > CAMPAIGN_TOTAL_STAGES) {
      continue;
    }
    const clean = sanitizeCampaignStageOverrideConfig(val, stageNumber, allCards);
    if (clean) out[stageNumber] = clean;
  }
  return out;
}

export function loadPersistedCampaignStageOverrides(
  allCards?: CardData[]
): CampaignStageOverrideStore {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(CAMPAIGN_STAGE_OVERRIDES_KEY);
    if (!raw) return {};
    return sanitizeCampaignStageOverrides(JSON.parse(raw), allCards);
  } catch {
    return {};
  }
}

export function savePersistedCampaignStageOverrides(
  store: CampaignStageOverrideStore
): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(CAMPAIGN_STAGE_OVERRIDES_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function upsertCampaignStageOverride(
  store: CampaignStageOverrideStore,
  config: CampaignStageOverrideConfig
): CampaignStageOverrideStore {
  const safeStage = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(config.stageNumber)));
  return {
    ...store,
    [safeStage]: {
      ...config,
      stageNumber: safeStage,
    },
  };
}

export function resetCampaignStageOverride(
  store: CampaignStageOverrideStore,
  stageNumber: number
): CampaignStageOverrideStore {
  const next = { ...store };
  delete next[Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(stageNumber)))];
  return next;
}

export interface ResolvedCampaignAllyDeck extends BattleDeckInput {
  cardIds: string[];
  mode: CampaignAllyDeckMode;
  heroIds: string[];
  lostCardIds: string[];
  addedCardIds: string[];
  allySummary: string;
}

/**
 * Resolves the player/ally deck for a specific stage, preserving persistent
 * Campaign Deck progression by default ('inherit'), applying stage friend
 * gains/losses (e.g. Stage 87 volcano casualties in 'delta' mode), or swapping
 * to an explicit custom ally hero & squad ('custom' mode).
 */
export function resolveCampaignAllyDeckForStage(
  state: CampaignState,
  stageNumber: number,
  overrides?: CampaignStageOverrideStore,
  allCards?: CardData[]
): ResolvedCampaignAllyDeck {
  const validIds = allCards ? new Set(allCards.map((c) => c.id)) : null;
  const baseLead = state.campaignDeck.leadHeroId;
  const baseCards = state.campaignDeck.cardIds.filter((id) => !validIds || validIds.has(id));
  const cfg = overrides?.[stageNumber];
  const mode: CampaignAllyDeckMode = cfg?.allyMode ?? 'inherit';

  const defaultHeroIds = baseLead ? [baseLead] : [];
  const pickHeroIds = (preferredIds?: string[], fallbackId?: string | null): string[] => {
    const raw = preferredIds && preferredIds.length > 0
      ? preferredIds
      : fallbackId
        ? [fallbackId]
        : defaultHeroIds;
    return Array.from(
      new Set(raw.filter((id): id is string => typeof id === 'string' && (!validIds || validIds.has(id))))
    ).slice(0, 5);
  };

  if (!cfg || mode === 'inherit') {
    const heroIds = pickHeroIds(cfg?.allyHeroIds, cfg?.allyHeroId);
    return {
      leadHeroId: heroIds[0] ?? baseLead,
      heroIds,
      cardIds: [...baseCards].slice(0, CAMPAIGN_MAX_DECK_SIZE),
      exactDeckOnly: true,
      mode: 'inherit',
      lostCardIds: [],
      addedCardIds: [],
      allySummary: 'Standard Campaign Deck',
    };
  }

  if (mode === 'custom') {
    const heroIds = pickHeroIds(cfg.allyHeroIds, cfg.allyHeroId);
    const customLead = heroIds[0] ?? baseLead;
    const customCards = (cfg.allyCardIds ?? [])
      .filter((id) => (!validIds || validIds.has(id)) && !heroIds.includes(id))
      .slice(0, CAMPAIGN_MAX_DECK_SIZE);
    return {
      leadHeroId: customLead ?? null,
      heroIds,
      cardIds: customCards,
      exactDeckOnly: true,
      mode: 'custom',
      lostCardIds: [],
      addedCardIds: [],
      allySummary: 'Custom Stage Ally Squad',
    };
  }

  // 'delta' mode: apply per-copy removals (lostAllyCardIds) and additions (addedAllyCardIds)
  const working = [...baseCards];
  const actuallyLost: string[] = [];
  for (const lostId of cfg.lostAllyCardIds ?? []) {
    const idx = working.indexOf(lostId);
    if (idx !== -1) {
      working.splice(idx, 1);
      actuallyLost.push(lostId);
    }
  }

  const heroIds = pickHeroIds(cfg.allyHeroIds, cfg.allyHeroId);
  const effectiveLead = heroIds[0] ?? baseLead;

  const actuallyAdded: string[] = [];
  for (const addId of cfg.addedAllyCardIds ?? []) {
    if (validIds && !validIds.has(addId)) continue;
    if (heroIds.includes(addId)) continue;
    if (working.length >= CAMPAIGN_MAX_DECK_SIZE) break;
    working.push(addId);
    actuallyAdded.push(addId);
  }

  return {
    leadHeroId: effectiveLead ?? null,
    heroIds,
    cardIds: working.slice(0, CAMPAIGN_MAX_DECK_SIZE),
    exactDeckOnly: true,
    mode: 'delta',
    lostCardIds: actuallyLost,
    addedCardIds: actuallyAdded,
    allySummary: `Stage Adjustments: +${actuallyAdded.length} / -${actuallyLost.length}`,
  };
}

/**
 * Applies stage delta losses / added friend cards permanently into CampaignState
 * when the stage override has `applyDeltaToProgression: true`.
 */
export function applyStageDeltaToProgression(
  state: CampaignState,
  stageNumber: number,
  overrides?: CampaignStageOverrideStore,
  allCards?: CardData[]
): CampaignState {
  const cfg = overrides?.[stageNumber];
  if (!cfg || cfg.allyMode !== 'delta' || !cfg.applyDeltaToProgression) {
    return state;
  }
  const resolved = resolveCampaignAllyDeckForStage(state, stageNumber, overrides, allCards);
  const nextUnlocked = Array.from(
    new Set([...state.unlockedCardIds, ...resolved.addedCardIds])
  );
  const { decks, equippedIndex } = getCampaignDecksForEditor(state);
  const nextDecks = decks.map((deck, idx) =>
    idx === equippedIndex
      ? {
          ...deck,
          leadHeroId: resolved.leadHeroId ?? deck.leadHeroId,
          cardIds: [...resolved.cardIds],
        }
      : deck
  );

  return {
    ...state,
    unlockedCardIds: nextUnlocked,
    campaignDeck: {
      leadHeroId: resolved.leadHeroId ?? null,
      cardIds: [...resolved.cardIds],
    },
    campaignDecks: nextDecks,
    campaignEquippedDeckIndex: equippedIndex,
  };
}

export type StageDeckSortKey =
  | 'variety-interleave'
  | 'power-desc'
  | 'power-asc'
  | 'attack-desc'
  | 'health-desc'
  | 'rarity-desc'
  | 'name-asc';

export function getDuplicateCardStats(
  cardIds: string[],
  softCap = 2
): {
  maxCopies: number;
  overCapIds: string[];
  counts: Record<string, number>;
} {
  const counts: Record<string, number> = {};
  let maxCopies = 0;
  for (const id of cardIds) {
    const next = (counts[id] ?? 0) + 1;
    counts[id] = next;
    if (next > maxCopies) maxCopies = next;
  }
  const overCapIds = Object.entries(counts)
    .filter(([, c]) => c > softCap)
    .map(([id]) => id);
  return { maxCopies, overCapIds, counts };
}

export function deduplicateStageCardIds(
  cardIds: string[],
  maxCopiesPerCard = 2
): string[] {
  const cap = Math.max(1, Math.floor(maxCopiesPerCard));
  const counts = new Map<string, number>();
  const out: string[] = [];
  for (const id of cardIds) {
    const cur = counts.get(id) ?? 0;
    if (cur < cap) {
      counts.set(id, cur + 1);
      out.push(id);
    }
  }
  return out;
}

export function sortStageCardIds(
  cardIds: string[],
  allCards: CardData[],
  sortBy: StageDeckSortKey
): string[] {
  if (cardIds.length <= 1) return [...cardIds];
  const byId = new Map(allCards.map((c) => [c.id, c]));

  const compareCards = (idA: string, idB: string, mode: Exclude<StageDeckSortKey, 'variety-interleave'>): number => {
    const a = byId.get(idA);
    const b = byId.get(idB);
    if (!a || !b) return idA.localeCompare(idB);
    if (mode === 'power-desc') {
      return b.power - a.power || b.attack + b.health - (a.attack + a.health) || a.name.localeCompare(b.name);
    }
    if (mode === 'power-asc') {
      return a.power - b.power || b.attack + b.health - (a.attack + a.health) || a.name.localeCompare(b.name);
    }
    if (mode === 'attack-desc') {
      return b.attack - a.attack || b.power - a.power || b.health - a.health || a.name.localeCompare(b.name);
    }
    if (mode === 'health-desc') {
      return b.health - a.health || b.attack - a.attack || b.power - a.power || a.name.localeCompare(b.name);
    }
    if (mode === 'rarity-desc') {
      return (
        RARITY_ORDER[b.rarity] - RARITY_ORDER[a.rarity] ||
        b.power - a.power ||
        b.attack + b.health - (a.attack + a.health) ||
        a.name.localeCompare(b.name)
      );
    }
    return a.name.localeCompare(b.name) || b.power - a.power;
  };

  if (sortBy === 'variety-interleave') {
    const buckets = new Map<string, string[]>();
    for (const id of cardIds) {
      const list = buckets.get(id);
      if (list) list.push(id);
      else buckets.set(id, [id]);
    }
    // Order distinct cards from highest power curve + combat rating so early hand sees variety & impact
    const orderedKeys = Array.from(buckets.keys()).sort((idA, idB) =>
      compareCards(idA, idB, 'power-asc')
    );
    const result: string[] = [];
    let added = true;
    while (added) {
      added = false;
      for (const key of orderedKeys) {
        const list = buckets.get(key)!;
        const item = list.shift();
        if (item !== undefined) {
          result.push(item);
          added = true;
        }
      }
    }
    return result;
  }

  return [...cardIds].sort((a, b) => compareCards(a, b, sortBy));
}

export function buildSmartBalancedStageDeck(
  allCards: CardData[],
  options?: {
    enemyLevel?: number;
    maxCards?: number;
    maxCopies?: number;
    excludeIds?: string[];
  }
): string[] {
  const enemyLevel = Math.max(1, Math.round(options?.enemyLevel ?? 5));
  const maxCards = Math.max(4, Math.min(CAMPAIGN_MAX_DECK_SIZE, Math.round(options?.maxCards ?? 10)));
  const maxCopies = Math.max(1, Math.min(4, Math.round(options?.maxCopies ?? 2)));
  const exclude = new Set(options?.excludeIds ?? []);

  const baseCandidates = allCards.filter((c) => {
    if (exclude.has(c.id)) return false;
    if (enemyLevel < 15 && isEvolutionLockedTier(c)) return false;
    return true;
  });
  const pool = baseCandidates.length > 0 ? baseCandidates : allCards.filter((c) => !exclude.has(c.id));
  if (pool.length === 0) return [];

  const units = pool
    .filter((c) => c.cardType !== 'spell')
    .sort((a, b) => b.power - a.power || b.attack + b.health - (a.attack + a.health));
  const spells = pool
    .filter((c) => c.cardType === 'spell')
    .sort((a, b) => b.power - a.power);

  // Pick varied power curve: early drops (power <= 3), mid drops (4-7), heavy threats (8+)
  const lowUnits = units.filter((c) => c.power <= 3);
  const midUnits = units.filter((c) => c.power >= 4 && c.power <= 7);
  const highUnits = units.filter((c) => c.power >= 8);

  const picked: string[] = [];
  const counts = new Map<string, number>();
  const tryPush = (c: CardData | undefined): boolean => {
    if (!c || picked.length >= maxCards) return false;
    const cur = counts.get(c.id) ?? 0;
    if (cur >= maxCopies) return false;
    counts.set(c.id, cur + 1);
    picked.push(c.id);
    return true;
  };

  // Ensure diverse units across tiers first (1 copy of distinct cards, then up to maxCopies)
  for (let round = 0; round < maxCopies && picked.length < maxCards; round++) {
    for (let i = 0; i < Math.max(lowUnits.length, midUnits.length, highUnits.length, spells.length); i++) {
      if (picked.length >= maxCards) break;
      if (i < lowUnits.length) tryPush(lowUnits[i]);
      if (i < midUnits.length) tryPush(midUnits[i]);
      if (i === 0 && spells.length > 0 && round === 0) {
        tryPush(spells[0]);
        if (maxCards >= 10 && spells.length > 1) tryPush(spells[1]);
      }
      if (i < highUnits.length && (enemyLevel >= 6 || lowUnits.length + midUnits.length < 4)) {
        tryPush(highUnits[i]);
      }
    }
  }

  // Fill any remaining slots from full pool respecting maxCopies
  let round = 0;
  while (picked.length < maxCards && round < maxCopies + 1) {
    let added = false;
    for (const c of pool) {
      if (picked.length >= maxCards) break;
      if (tryPush(c)) added = true;
    }
    if (!added) break;
    round++;
  }

  return sortStageCardIds(picked.slice(0, maxCards), allCards, 'variety-interleave');
}


