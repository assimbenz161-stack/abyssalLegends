import {
  clampNumber,
  clampStatValue,
  getDefaultNextEvolutionCard,
  getElementalMultiplier,
  isEvolutionLockedTier,
  roundStat,
} from './cardLogic';
import { resolveBattleModeActionVisual } from './attackVisuals';
import {
  WHEEL_EFFECT_META,
  getCardDragsPerTurn,
  getCardWheelSlots,
  getSlotRequiredTurns,
  isWheelSlotUnlocked,
  resolveSlotValue,
} from './effectVisuals';
import { SEED_CARDS } from '../data/seedCards';
import {
  DEFAULT_TARGET_IMPACTS,
  createActiveBoardTargetImpact,
  effectModeToTargetImpactId,
  targetImpactArtworkById,
  targetImpactEffectMeta,
  wheelEffectToTargetImpactId,
} from './targetImpactVisuals';
import {
  DEFAULT_HERO_CONFIG,
  getHeroStartingSlotIndex,
  resolveCommanderWheelSlots,
  resolveHeroCommanderProfile,
} from './heroLogic';
import type {
  ActiveBoardTargetImpact,
  BattleBoardUnit,
  CardData,
  EffectModeId,
  HeroFieldConfig,
  TargetImpactEffectId,
  TargetImpactsMap,
  WheelEffectId,
} from '../types/game';

export const GRID_SLOT_COUNT = 9;
export const CENTER_SLOT_INDEX = 4; // Slot 5 of 1..9
export const MAX_HAND_SIZE = 10;
export const INITIAL_TURN_POWER = 2;
export const POWER_PER_TURN_STEP = 2;

export function getTurnMaxPower(turnNumber: number): number {
  return Math.max(1, Math.floor(turnNumber)) * POWER_PER_TURN_STEP;
}

export function getCardSummonPowerCost(
  card: Pick<CardData, 'power'>,
  allCardsCostOnePower = false
): number {
  if (allCardsCostOnePower) return 1;
  return clampStatValue(card.power, 0, 100);
}

export interface BattleGridState {
  turnNumber: number;
  playerPower: number;
  playerMaxPower: number;
  enemyPower: number;
  enemyMaxPower: number;
  playerBoard: (BattleBoardUnit | null)[];
  enemyBoard: (BattleBoardUnit | null)[];
  playerHand: CardData[];
  enemyHand: CardData[];
  playerDeck: CardData[];
  enemyDeck: CardData[];
  playerGraveyard: CardData[];
  enemyGraveyard: CardData[];
  totalDamageDealt: number;
  unitsSummoned: number;
  enemiesDefeated: number;
}

export interface CombatRuleOptions {
  allCardsCostOnePower?: boolean;
  heroesNeverDie?: boolean;
  heroesNeverDieScope?: 'player' | 'both';
}

export function isUnitProtectedByHeroesNeverDie(
  unit: BattleBoardUnit | null | undefined,
  _slotIndex: number,
  side: 'player' | 'enemy',
  options?: CombatRuleOptions
): boolean {
  if (!options?.heroesNeverDie || !unit) return false;
  if (!unit.isCommander) return false;
  const scope = options.heroesNeverDieScope ?? 'player';
  if (scope === 'both') return true;
  return side === 'player';
}

export function findCommanderSlotIndex(
  board: (BattleBoardUnit | null)[],
  fallback = CENTER_SLOT_INDEX
): number {
  const idx = board.findIndex((u) => Boolean(u?.isCommander));
  return idx >= 0 ? idx : fallback;
}

export interface GridCombatHitEvent {
  side: 'player' | 'enemy';
  fromSlot: number;
  toSlot: number;
  damage: number;
  heal?: number;
  selfHeal?: number;
  shieldAmount?: number;
  mode?: EffectModeId;
  label: string;
  color: string;
  secondary: string;
  ko: boolean;
  transformedFromCard?: CardData;
  transformedToCard?: CardData;
}

export interface TargetImpactTickEvent {
  side: 'player' | 'enemy';
  slot: number;
  effectId: TargetImpactEffectId;
  unitName: string;
  damage: number;
  heal: number;
  color: string;
  secondary: string;
  ko: boolean;
}

function attachUnitTargetImpact(
  unit: BattleBoardUnit,
  effectId: TargetImpactEffectId | null,
  sourceCardName: string,
  targetImpacts?: TargetImpactsMap
): BattleBoardUnit {
  if (!effectId || !targetImpacts) return unit;
  const created = createActiveBoardTargetImpact(effectId, sourceCardName, targetImpacts);
  if (!created) return unit;
  const existing = unit.activeImpacts ?? [];
  const filtered = existing.filter((i) => i.effectId !== effectId);
  return {
    ...unit,
    activeImpacts: [...filtered, created],
  };
}

function buildDeckPool(seedCards: CardData[], targetSize: number, priorityIds: string[] = []): CardData[] {
  const pool: CardData[] = [];
  const usedIds = new Set<string>();
  const priorityCards = priorityIds
    .map((id) => seedCards.find((c) => c.id === id))
    .filter((c): c is CardData => Boolean(c));

  for (const c of priorityCards) {
    if (!usedIds.has(c.id)) {
      usedIds.add(c.id);
      pool.push({ ...c, sockets: [...c.sockets] });
    }
  }

  for (const c of seedCards) {
    if (pool.length >= targetSize) break;
    if (!usedIds.has(c.id)) {
      usedIds.add(c.id);
      pool.push({ ...c, sockets: [...c.sockets] });
    }
  }

  let cursor = 0;
  while (pool.length < targetSize && seedCards.length > 0) {
    const src = seedCards[cursor % seedCards.length];
    pool.push({ ...src, sockets: [...src.sockets] });
    cursor++;
  }
  return pool.slice(0, targetSize);
}

export function createBoardUnit(
  card: CardData,
  uid: string,
  isCommander = false,
  heroConfig?: HeroFieldConfig | null,
  applyGlobalNoAttack = true
): BattleBoardUnit {
  if (!isCommander) {
    const hp = clampStatValue(card.health, 1, 9999);
    return {
      uid,
      card: { ...card, sockets: [...card.sockets] },
      currentHealth: hp,
      maxHealth: hp,
      attack: clampStatValue(card.attack, 0, 9999),
      isCommander: false,
      hasAttacked: false,
      turnsSurvived: 0,
      dragsUsedThisTurn: 0,
    };
  }

  const resolvedConfig =
    heroConfig && !applyGlobalNoAttack && heroConfig.heroNoAttack
      ? { ...heroConfig, heroNoAttack: false }
      : heroConfig;
  const resolved = resolveHeroCommanderProfile(card, resolvedConfig);
  const hp = clampStatValue(resolved.health, 1, 9999);
  return {
    uid,
    card: { ...card, sockets: [...card.sockets] },
    currentHealth: hp,
    maxHealth: hp,
    attack: clampStatValue(resolved.attack, 0, 9999),
    isCommander: true,
    hasAttacked: false,
    canAttack: resolved.canAttack,
    allowTransform: resolved.allowTransform,
    ...(resolved.heroEffectSlots ? { heroEffectSlots: resolved.heroEffectSlots } : {}),
    turnsSurvived: 0,
    dragsUsedThisTurn: 0,
  };
}

export interface BattleDeckInput {
  leadHeroId?: string | null;
  heroIds?: string[];
  /** Expanded decklist (duplicates allowed) from the Battle Deck Builder. */
  cardIds?: string[];
  /** When true, evolved LVL 2–6 cards in cardIds are kept in the battle deck. */
  testMode?: boolean;
  /** When true (Campaign Mode), keep the exact cardIds list (even 0–10 cards) without padding up to 25. */
  exactDeckOnly?: boolean;
}

export function createInitialBattleGridState(
  allCards: CardData[],
  chosenHeroIds: string[],
  battleDeck?: BattleDeckInput | null,
  enemyBattleDeck?: BattleDeckInput | null,
  options?: { heroNoAttack?: boolean; heroConfig?: HeroFieldConfig; emptyFieldIntro?: boolean }
): BattleGridState {
  const fallbackCard = allCards[0];
  const heroCards = chosenHeroIds
    .map((id) => allCards.find((c) => c.id === id))
    .filter((c): c is CardData => Boolean(c));

  // An equipped Battle Deck Builder deck overrides the commander + reserve pool:
  // its Lead Hero takes its configured Hero starting slot and its card list forms the draw pool.
  const battleLeadCard = battleDeck?.leadHeroId
    ? allCards.find((c) => c.id === battleDeck.leadHeroId)
    : undefined;
  const primaryHero = battleLeadCard || heroCards[0] || fallbackCard;

  const enemyLeadCard = enemyBattleDeck?.leadHeroId
    ? allCards.find((c) => c.id === enemyBattleDeck.leadHeroId)
    : undefined;
  const enemyCommander =
    enemyLeadCard ||
    allCards.find((c) => c.id === 'card-malakor-lvl1' && c.id !== primaryHero.id) ||
    allCards.find((c) => c.id === 'card-crimsonhorn-lvl1' && c.id !== primaryHero.id) ||
    allCards.find((c) => c.id !== primaryHero.id) ||
    fallbackCard;

  const playerBoard: (BattleBoardUnit | null)[] = Array(GRID_SLOT_COUNT).fill(null);
  const enemyBoard: (BattleBoardUnit | null)[] = Array(GRID_SLOT_COUNT).fill(null);

  const playerHeroConfig: HeroFieldConfig = {
    ...(options?.heroConfig ?? DEFAULT_HERO_CONFIG),
    ...(options?.heroNoAttack !== undefined ? { heroNoAttack: options.heroNoAttack } : {}),
  };
  const enemyHeroConfig: HeroFieldConfig = {
    ...(options?.heroConfig ?? DEFAULT_HERO_CONFIG),
    heroNoAttack: false,
  };

  const rawPlayerHeroIds = battleDeck?.heroIds && battleDeck.heroIds.length > 0
    ? battleDeck.heroIds
    : [primaryHero.id];
  const playerHeroIds = Array.from(
    new Set(rawPlayerHeroIds.filter((id): id is string => typeof id === 'string' && id.length > 0))
  ).slice(0, GRID_SLOT_COUNT);
  const rawEnemyHeroIds = enemyBattleDeck?.heroIds && enemyBattleDeck.heroIds.length > 0
    ? enemyBattleDeck.heroIds
    : [enemyCommander.id];
  const enemyHeroIds = Array.from(
    new Set(rawEnemyHeroIds.filter((id): id is string => typeof id === 'string' && id.length > 0))
  ).slice(0, GRID_SLOT_COUNT);

  // Lead hero takes the center, then flank slots; additional squad heroes fill outward.
  const heroSlotFallbacks = [
    CENTER_SLOT_INDEX,
    1,
    7,
    3,
    5,
    0,
    2,
    6,
    8,
  ];

  if (!options?.emptyFieldIntro) {
    playerHeroIds.forEach((hId, idx) => {
      const heroCard = allCards.find((c) => c.id === hId) || primaryHero;
      const fallbackSlot = heroSlotFallbacks[idx] ?? CENTER_SLOT_INDEX;
      const preferredSlot = getHeroStartingSlotIndex(
        heroCard.id,
        playerHeroConfig,
        fallbackSlot
      );
      const slot = playerBoard[preferredSlot] === null
        ? preferredSlot
        : findOpenCenterOutSlot(playerBoard, preferredSlot);
      if (slot >= 0 && !playerBoard[slot]) {
        playerBoard[slot] = createBoardUnit(heroCard, `p-cmd-${idx}`, true, playerHeroConfig, true);
      }
    });

    enemyHeroIds.forEach((hId, idx) => {
      const heroCard = allCards.find((c) => c.id === hId) || enemyCommander;
      const fallbackSlot = heroSlotFallbacks[idx] ?? CENTER_SLOT_INDEX;
      const preferredSlot = getHeroStartingSlotIndex(
        heroCard.id,
        enemyHeroConfig,
        fallbackSlot
      );
      const slot = enemyBoard[preferredSlot] === null
        ? preferredSlot
        : findOpenCenterOutSlot(enemyBoard, preferredSlot);
      if (slot >= 0 && !enemyBoard[slot]) {
        enemyBoard[slot] = createBoardUnit(heroCard, `e-cmd-${idx}`, true, enemyHeroConfig, false);
      }
    });
  }

  // Build Player reserve deck -> draw 5 into hand -> rest stays in DECK.
  const playableCards = allCards.filter((c) => !isEvolutionLockedTier(c));
  const playableSource = playableCards.length > 0 ? playableCards : allCards;
  const otherPlayerPool = playableSource.filter((c) => c.id !== primaryHero.id);
  const battlePoolSource = otherPlayerPool.length > 0 ? otherPlayerPool : playableSource;

  const allowAllPlayerLevels = Boolean(battleDeck?.testMode);
  const battleDeckCards = (battleDeck?.cardIds ?? [])
    .map((id) => allCards.find((c) => c.id === id))
    .filter(
      (c): c is CardData =>
        Boolean(
          c &&
            (battleDeck?.exactDeckOnly || c.id !== primaryHero.id) &&
            (battleDeck?.exactDeckOnly || allowAllPlayerLevels || !isEvolutionLockedTier(c))
        )
    )
    .map((c) => ({ ...c, sockets: [...c.sockets] }));

  let fullPlayerPool: CardData[];
  if (battleDeck?.exactDeckOnly) {
    fullPlayerPool = battleDeckCards;
  } else if (battleDeckCards.length >= 6) {
    fullPlayerPool = battleDeckCards;
    let padCursor = 0;
    while (fullPlayerPool.length < 25 && battlePoolSource.length > 0) {
      const src = battlePoolSource[padCursor % battlePoolSource.length];
      fullPlayerPool.push({ ...src, sockets: [...src.sockets] });
      padCursor++;
    }
  } else {
    const reserveIds = heroCards.slice(1).map((c) => c.id);
    fullPlayerPool = buildDeckPool(battlePoolSource, 25, reserveIds);
  }
  const playerHand = options?.emptyFieldIntro ? [] : fullPlayerPool.slice(0, 5);
  const playerDeck = options?.emptyFieldIntro ? fullPlayerPool : fullPlayerPool.slice(5);

  // Build Enemy reserve deck -> draw 5 into hand -> rest in DECK
  const otherEnemyPool = playableSource.filter((c) => c.id !== enemyCommander.id);
  const enemyPoolSource = otherEnemyPool.length > 0 ? otherEnemyPool : playableSource;
  const allowAllEnemyLevels = Boolean(enemyBattleDeck?.testMode);
  const customEnemyDeckCards = (enemyBattleDeck?.cardIds ?? [])
    .map((id) => allCards.find((c) => c.id === id))
    .filter(
      (c): c is CardData =>
        Boolean(
          c &&
            (enemyBattleDeck?.exactDeckOnly || c.id !== enemyCommander.id) &&
            (enemyBattleDeck?.exactDeckOnly || allowAllEnemyLevels || !isEvolutionLockedTier(c))
        )
    )
    .map((c) => ({ ...c, sockets: [...c.sockets] }));

  let fullEnemyPool: CardData[];
  if (enemyBattleDeck?.exactDeckOnly) {
    fullEnemyPool = customEnemyDeckCards;
  } else if (customEnemyDeckCards.length >= 6) {
    fullEnemyPool = customEnemyDeckCards;
    let padCursor = 0;
    while (fullEnemyPool.length < 25 && enemyPoolSource.length > 0) {
      const src = enemyPoolSource[padCursor % enemyPoolSource.length];
      fullEnemyPool.push({ ...src, sockets: [...src.sockets] });
      padCursor++;
    }
  } else {
    fullEnemyPool = buildDeckPool(enemyPoolSource, 29);
  }
  const enemyHand = options?.emptyFieldIntro ? [] : fullEnemyPool.slice(0, 5);
  const enemyDeck = options?.emptyFieldIntro ? fullEnemyPool : fullEnemyPool.slice(5);

  const startingPower = getTurnMaxPower(1);

  return {
    turnNumber: 1,
    playerPower: startingPower,
    playerMaxPower: startingPower,
    enemyPower: startingPower,
    enemyMaxPower: startingPower,
    playerBoard,
    enemyBoard,
    playerHand,
    enemyHand,
    playerDeck,
    enemyDeck,
    playerGraveyard: [],
    enemyGraveyard: [],
    totalDamageDealt: 0,
    unitsSummoned: 0,
    enemiesDefeated: 0,
  };
}

/**
 * Summons a specific card directly into a board slot (used by Campaign dialogue / scripted battle events).
 * No-ops safely if the target slot is already occupied or out of range.
 */
export function summonSpecificCardToBoardSlot(
  state: BattleGridState,
  side: 'player' | 'enemy',
  card: CardData,
  slotIndex: number,
  uid: string,
  isCommander = false,
  heroConfig?: HeroFieldConfig | null,
  applyGlobalNoAttack = side === 'player'
): { nextState: BattleGridState; summoned: boolean; unit: BattleBoardUnit | null } {
  if (slotIndex < 0 || slotIndex >= GRID_SLOT_COUNT) {
    return { nextState: state, summoned: false, unit: null };
  }
  const board = side === 'player' ? [...state.playerBoard] : [...state.enemyBoard];
  if (board[slotIndex] !== null) {
    return { nextState: state, summoned: false, unit: null };
  }
  const unit = createBoardUnit(card, uid, isCommander, heroConfig, applyGlobalNoAttack);
  board[slotIndex] = unit;
  return {
    nextState: {
      ...state,
      playerBoard: side === 'player' ? board : state.playerBoard,
      enemyBoard: side === 'enemy' ? board : state.enemyBoard,
    },
    summoned: true,
    unit,
  };
}

/**
 * Finds the nearest unoccupied slot on a 9-slot board, radiating center-out from `preferredCenter`.
 */
export function findOpenCenterOutSlot(
  board: readonly (BattleBoardUnit | null)[],
  preferredCenter = CENTER_SLOT_INDEX
): number {
  const safeCenter = Math.max(0, Math.min(GRID_SLOT_COUNT - 1, Math.round(preferredCenter)));
  const candidates = Array.from({ length: GRID_SLOT_COUNT }, (_, idx) => idx).sort(
    (a, b) => Math.abs(a - safeCenter) - Math.abs(b - safeCenter) || a - b
  );
  for (const idx of candidates) {
    if (board[idx] === null) return idx;
  }
  return -1;
}

/**
 * Deals up to `handSize` starting cards from each side's deck after an empty-field Campaign intro finishes.
 */
export function dealOpeningHandsFromDecks(
  state: BattleGridState,
  handSize = 5
): BattleGridState {
  const safeCount = Math.max(1, Math.min(MAX_HAND_SIZE, Math.round(handSize)));
  const pNeed = Math.max(0, Math.min(safeCount, MAX_HAND_SIZE) - state.playerHand.length);
  const eNeed = Math.max(0, Math.min(safeCount, MAX_HAND_SIZE) - state.enemyHand.length);
  const pDrawn = state.playerDeck.slice(0, pNeed);
  const eDrawn = state.enemyDeck.slice(0, eNeed);
  // Dealt cards keep deck order at the front of the hand, matching the opening hand convention.
  return {
    ...state,
    playerHand: [...pDrawn, ...state.playerHand],
    playerDeck: state.playerDeck.slice(pDrawn.length),
    enemyHand: [...eDrawn, ...state.enemyHand],
    enemyDeck: state.enemyDeck.slice(eDrawn.length),
  };
}

export function getElementBeamColors(element: CardData['element']): { color: string; secondary: string } {
  switch (element) {
    case 'FIRE':
      return { color: '#f97316', secondary: '#fde047' };
    case 'LIGHT':
      return { color: '#eab308', secondary: '#fef9c3' };
    case 'LIGHTNING':
      return { color: '#38bdf8', secondary: '#e0f2fe' };
    case 'POISON / DARK':
      return { color: '#22c55e', secondary: '#c084fc' };
    case 'FROST':
      return { color: '#7dd3fc', secondary: '#ffffff' };
    case 'EARTH':
      return { color: '#d97706', secondary: '#fde68a' };
    case 'DARK':
    default:
      return { color: '#a855f7', secondary: '#f3e8ff' };
  }
}

export function checkBattleGridVictory(
  state: BattleGridState,
  options?: CombatRuleOptions
): {
  finished: boolean;
  victory: boolean;
} {
  const playerCommanderAlive = state.playerBoard.some((u) => u?.isCommander && u.currentHealth > 0);
  const anyPlayerAlive = state.playerBoard.some((u) => u && u.currentHealth > 0);
  const enemyCommanderAlive = state.enemyBoard.some((u) => u?.isCommander && u.currentHealth > 0);
  const anyEnemyAlive = state.enemyBoard.some((u) => u && u.currentHealth > 0);

  const heroesNeverDie = Boolean(options?.heroesNeverDie);
  const scope = options?.heroesNeverDieScope ?? 'player';

  if (!enemyCommanderAlive || !anyEnemyAlive) {
    if (heroesNeverDie && scope === 'both') {
      return { finished: false, victory: false };
    }
    return { finished: true, victory: true };
  }
  if (!playerCommanderAlive || !anyPlayerAlive) {
    if (heroesNeverDie) {
      return { finished: false, victory: false };
    }
    return { finished: true, victory: false };
  }
  return { finished: false, victory: false };
}

export function summonCardToSlot(
  state: BattleGridState,
  side: 'player' | 'enemy',
  handIndex: number,
  slotIndex: number,
  uid: string,
  skipDraw: boolean = false,
  options?: CombatRuleOptions
): {
  nextState: BattleGridState;
  summoned: boolean;
  events: GridCombatHitEvent[];
  /** Number of cards drawn by this summon (on-summon draw effect). */
  drawn: number;
  /** Intended draw count when skipDraw is true (so callers can draw sequentially). */
  intendedDraw: number;
} {
  if (slotIndex < 0 || slotIndex >= GRID_SLOT_COUNT) {
    return { nextState: state, summoned: false, events: [], drawn: 0, intendedDraw: 0 };
  }

  const hand = side === 'player' ? state.playerHand : state.enemyHand;
  const board = side === 'player' ? [...state.playerBoard] : [...state.enemyBoard];
  const enemyBoard = side === 'player' ? [...state.enemyBoard] : [...state.playerBoard];
  const enemyGraveyard =
    side === 'player' ? [...state.enemyGraveyard] : [...state.playerGraveyard];

  if (handIndex < 0 || handIndex >= hand.length) {
    return { nextState: state, summoned: false, events: [], drawn: 0, intendedDraw: 0 };
  }
  if (board[slotIndex] !== null) {
    return { nextState: state, summoned: false, events: [], drawn: 0, intendedDraw: 0 };
  }

  const card = hand[handIndex];
  if (card.cardType === 'spell') {
    return { nextState: state, summoned: false, events: [], drawn: 0, intendedDraw: 0 };
  }
  const summonCost = getCardSummonPowerCost(card, options?.allCardsCostOnePower ?? false);
  const availablePower = side === 'player' ? state.playerPower : state.enemyPower;
  if (availablePower < summonCost) {
    return { nextState: state, summoned: false, events: [], drawn: 0, intendedDraw: 0 };
  }

  const nextHand = hand.filter((_, idx) => idx !== handIndex);
  const unit = createBoardUnit(card, uid, false);
  board[slotIndex] = unit;

  // On-Summon draw effect (ORACLE WYRM draws 3 cards). Respects the hand limit.
  const sourceDeck = side === 'player' ? state.playerDeck : state.enemyDeck;
  const roomInHand = Math.max(0, MAX_HAND_SIZE - nextHand.length);
  const intendedDrawCount = Math.min(
    Math.max(0, Math.floor(card.drawOnSummon ?? 0)),
    sourceDeck.length,
    roomInHand
  );
  const drawCount = skipDraw ? 0 : intendedDrawCount;
  // Sequential draws put the last drawn card first, matching drawCardForSide.
  const drawnCards = sourceDeck.slice(0, drawCount).reverse();
  const handAfterDraw = [...drawnCards, ...nextHand];
  const deckAfterDraw = sourceDeck.slice(drawCount);

  const events: GridCombatHitEvent[] = [];
  const beam = getElementBeamColors(card.element);
  let dmgAcc = 0;
  let killsAcc = 0;

  // On-Summon Tactical Effects: strictly driven by active wheel slots assigned in Cards Libraries!
  const cardSlots = getCardWheelSlots(card);
  const summonBlessSlot = cardSlots.find(
    (s) => s.enabled && s.effectId === 'summon-bless'
  );
  if (summonBlessSlot) {
    const blessAmount = resolveSlotValue(summonBlessSlot, 'summon-bless');
    for (const adj of [slotIndex - 1, slotIndex + 1]) {
      const ally = adj >= 0 && adj < GRID_SLOT_COUNT ? board[adj] : null;
      if (ally && ally.currentHealth > 0) {
        const healed = roundStat(Math.min(blessAmount, ally.maxHealth - ally.currentHealth));
        if (healed > 0) {
          board[adj] = { ...ally, currentHealth: roundStat(ally.currentHealth + healed) };
          events.push({
            side,
            fromSlot: slotIndex,
            toSlot: adj,
            damage: 0,
            heal: healed,
            label: `${card.name} SUMMON BLESSING`,
            color: WHEEL_EFFECT_META['summon-bless'].color,
            secondary: WHEEL_EFFECT_META['summon-bless'].secondary,
            ko: false,
          });
        }
      }
    }
  }

  const summonBurstSlot = cardSlots.find(
    (s) => s.enabled && s.effectId === 'summon-burst'
  );
  if (summonBurstSlot) {
    const onSummonDmg = resolveSlotValue(summonBurstSlot, 'summon-burst');
    const candidateSlots = [slotIndex - 1, slotIndex, slotIndex + 1];
    for (const targetSlot of candidateSlots) {
      if (targetSlot < 0 || targetSlot >= GRID_SLOT_COUNT) continue;
      const target = enemyBoard[targetSlot];
      if (!target || target.currentHealth <= 0) continue;

      const targetSide = side === 'player' ? 'enemy' : 'player';
      const isProtected = isUnitProtectedByHeroesNeverDie(target, targetSlot, targetSide, options);
      const nextHp = roundStat(
        isProtected
          ? Math.max(1, target.currentHealth - onSummonDmg)
          : Math.max(0, target.currentHealth - onSummonDmg)
      );
      const ko = !isProtected && nextHp <= 0;
      dmgAcc = roundStat(dmgAcc + onSummonDmg);
      if (ko) {
        enemyBoard[targetSlot] = null;
        enemyGraveyard.push(target.card);
        if (side === 'player') killsAcc++;
      } else {
        enemyBoard[targetSlot] = { ...target, currentHealth: nextHp };
      }
      events.push({
        side,
        fromSlot: slotIndex,
        toSlot: targetSlot,
        damage: onSummonDmg,
        label: `${card.name} SUMMON BLAST`,
        color: beam.color,
        secondary: beam.secondary,
        ko,
      });
    }
  }

  const nextState: BattleGridState = {
    ...state,
    playerPower:
      side === 'player'
        ? roundStat(Math.max(0, state.playerPower - summonCost))
        : state.playerPower,
    enemyPower:
      side === 'enemy'
        ? roundStat(Math.max(0, state.enemyPower - summonCost))
        : state.enemyPower,
    playerBoard: side === 'player' ? board : enemyBoard,
    enemyBoard: side === 'player' ? enemyBoard : board,
    playerHand: side === 'player' ? handAfterDraw : state.playerHand,
    enemyHand: side === 'player' ? state.enemyHand : handAfterDraw,
    playerDeck: side === 'player' ? deckAfterDraw : state.playerDeck,
    enemyDeck: side === 'player' ? state.enemyDeck : deckAfterDraw,
    playerGraveyard: side === 'player' ? state.playerGraveyard : enemyGraveyard,
    enemyGraveyard: side === 'player' ? enemyGraveyard : state.enemyGraveyard,
    totalDamageDealt: state.totalDamageDealt + (side === 'player' ? dmgAcc : 0),
    unitsSummoned: state.unitsSummoned + (side === 'player' ? 1 : 0),
    enemiesDefeated: state.enemiesDefeated + killsAcc,
  };

  return { nextState, summoned: true, events, drawn: drawCount, intendedDraw: intendedDrawCount };
}

export interface CastSpellResult {
  nextState: BattleGridState;
  cast: boolean;
  reason?:
    | 'NOT_A_SPELL'
    | 'INSUFFICIENT_POWER'
    | 'INVALID_TARGET'
    | 'TARGET_TOO_HIGH_HP';
  events: GridCombatHitEvent[];
  drawn: number;
  intendedDraw: number;
  bonusPowerAdded: number;
  castCard?: CardData;
}

export function canSpellTargetUnit(
  spellCard: CardData,
  targetSide: 'player' | 'enemy',
  targetUnit: BattleBoardUnit | null | undefined,
  casterSide: 'player' | 'enemy' = 'player'
): boolean {
  if (spellCard.cardType !== 'spell') return false;
  if (!targetUnit || targetUnit.currentHealth <= 0) return false;
  const targetRule = spellCard.spellTarget ?? 'none';
  if (targetRule === 'any-unit') {
    return true;
  }
  if (targetRule === 'enemy-unit') {
    return targetSide !== casterSide;
  }
  if (targetRule === 'ally-unit') {
    return targetSide === casterSide;
  }
  return false;
}

function attachCustomSpellTargetImpact(
  unit: BattleBoardUnit,
  effectId: TargetImpactEffectId,
  sourceCardName: string,
  targetImpacts?: TargetImpactsMap,
  overrides?: { tickDamage?: number; tickHeal?: number; turnsRemaining?: number }
): BattleBoardUnit {
  const created = targetImpacts
    ? createActiveBoardTargetImpact(effectId, sourceCardName, targetImpacts)
    : null;
  const meta = targetImpactEffectMeta(effectId);
  const defaultCfg = DEFAULT_TARGET_IMPACTS[effectId];
  const baseImpact: ActiveBoardTargetImpact = created ?? {
    effectId,
    artworkId: defaultCfg.artworkId,
    sourceCardName,
    turnsRemaining: overrides?.turnsRemaining ?? meta.defaultTurns,
    timing: defaultCfg.timing,
    speed: defaultCfg.speed,
    transparency: defaultCfg.transparency,
    tickDamage: overrides?.tickDamage ?? (meta.beneficial ? 0 : 25),
    tickHeal: overrides?.tickHeal ?? (meta.beneficial ? 25 : 0),
  };
  const nextImpact: ActiveBoardTargetImpact = {
    ...baseImpact,
    ...(overrides?.tickDamage !== undefined ? { tickDamage: overrides.tickDamage } : {}),
    ...(overrides?.tickHeal !== undefined ? { tickHeal: overrides.tickHeal } : {}),
    ...(overrides?.turnsRemaining !== undefined
      ? { turnsRemaining: overrides.turnsRemaining }
      : {}),
  };
  const existing = unit.activeImpacts ?? [];
  const filtered = existing.filter((i) => i.effectId !== effectId);
  return {
    ...unit,
    activeImpacts: [...filtered, nextImpact],
  };
}

export function castSpellCard(
  state: BattleGridState,
  side: 'player' | 'enemy',
  handIndex: number,
  targetSide?: 'player' | 'enemy',
  targetSlot?: number,
  options?: CombatRuleOptions,
  targetImpacts?: TargetImpactsMap,
  skipDraw: boolean = false
): CastSpellResult {
  const hand = side === 'player' ? state.playerHand : state.enemyHand;
  if (handIndex < 0 || handIndex >= hand.length) {
    return {
      nextState: state,
      cast: false,
      reason: 'NOT_A_SPELL',
      events: [],
      drawn: 0,
      intendedDraw: 0,
      bonusPowerAdded: 0,
    };
  }

  const card = hand[handIndex];
  if (card.cardType !== 'spell') {
    return {
      nextState: state,
      cast: false,
      reason: 'NOT_A_SPELL',
      events: [],
      drawn: 0,
      intendedDraw: 0,
      bonusPowerAdded: 0,
    };
  }

  const castCost = getCardSummonPowerCost(card, options?.allCardsCostOnePower ?? false);
  const availablePower = side === 'player' ? state.playerPower : state.enemyPower;
  if (availablePower < castCost) {
    return {
      nextState: state,
      cast: false,
      reason: 'INSUFFICIENT_POWER',
      events: [],
      drawn: 0,
      intendedDraw: 0,
      bonusPowerAdded: 0,
    };
  }

  const targetRule = card.spellTarget ?? 'none';
  const effect = card.spellEffect ?? { kind: 'damage', value: 80 };
  const playerBoard = [...state.playerBoard];
  const enemyBoard = [...state.enemyBoard];
  const casterSlot = findCommanderSlotIndex(side === 'player' ? playerBoard : enemyBoard);
  const playerGraveyard = [...state.playerGraveyard];
  const enemyGraveyard = [...state.enemyGraveyard];
  const events: GridCombatHitEvent[] = [];
  const beam = getElementBeamColors(card.element);
  let dmgAcc = 0;
  let killsAcc = 0;
  let intendedDrawCount = 0;

  if (targetRule === 'enemy-unit' || targetRule === 'ally-unit' || targetRule === 'any-unit') {
    const resolvedTargetSide: 'player' | 'enemy' =
      targetSide ?? (targetRule === 'ally-unit' ? side : side === 'player' ? 'enemy' : 'player');
    if (
      targetSlot === undefined ||
      targetSlot < 0 ||
      targetSlot >= GRID_SLOT_COUNT
    ) {
      return {
        nextState: state,
        cast: false,
        reason: 'INVALID_TARGET',
        events: [],
        drawn: 0,
        intendedDraw: 0,
        bonusPowerAdded: 0,
      };
    }

    const targetBoard = resolvedTargetSide === 'player' ? playerBoard : enemyBoard;
    const targetGraveyard = resolvedTargetSide === 'player' ? playerGraveyard : enemyGraveyard;
    const targetUnit = targetBoard[targetSlot];

    if (!canSpellTargetUnit(card, resolvedTargetSide, targetUnit, side) || !targetUnit) {
      return {
        nextState: state,
        cast: false,
        reason: 'INVALID_TARGET',
        events: [],
        drawn: 0,
        intendedDraw: 0,
        bonusPowerAdded: 0,
      };
    }

    const targetProtected = isUnitProtectedByHeroesNeverDie(
      targetUnit,
      targetSlot,
      resolvedTargetSide,
      options
    );

    if (effect.kind === 'slay-below-hp') {
      const thresholdHp = Math.max(1, effect.thresholdHp ?? 200);
      if (targetUnit.currentHealth >= thresholdHp) {
        return {
          nextState: state,
          cast: false,
          reason: 'TARGET_TOO_HIGH_HP',
          events: [],
          drawn: 0,
          intendedDraw: 0,
          bonusPowerAdded: 0,
        };
      }
      const dmg = targetProtected
        ? Math.max(0, roundStat(targetUnit.currentHealth - 1))
        : Math.max(0, roundStat(targetUnit.currentHealth));
      const ko = !targetProtected;
      if (ko) {
        targetBoard[targetSlot] = null;
        targetGraveyard.push(targetUnit.card);
        if (resolvedTargetSide !== side) killsAcc += 1;
      } else {
        targetBoard[targetSlot] = { ...targetUnit, currentHealth: 1 };
      }
      dmgAcc += dmg;
      events.push({
        side,
        fromSlot: casterSlot,
        toSlot: targetSlot,
        damage: dmg,
        mode: 'curse',
        label: `${card.name}`,
        color: beam.color,
        secondary: beam.secondary,
        ko,
      });
    } else if (effect.kind === 'damage') {
      const rawDmg = Math.max(1, Math.round(effect.value ?? 100));
      const nextHp = roundStat(
        targetProtected
          ? Math.max(1, targetUnit.currentHealth - rawDmg)
          : Math.max(0, targetUnit.currentHealth - rawDmg)
      );
      const ko = !targetProtected && nextHp <= 0;
      if (ko) {
        targetBoard[targetSlot] = null;
        targetGraveyard.push(targetUnit.card);
        if (resolvedTargetSide !== side) killsAcc += 1;
      } else {
        let survivingUnit: BattleBoardUnit = { ...targetUnit, currentHealth: nextHp };
        if (card.spellImpactEffect) {
          survivingUnit = attachCustomSpellTargetImpact(
            survivingUnit,
            card.spellImpactEffect,
            card.name,
            targetImpacts,
            { turnsRemaining: effect.durationTurns ?? 2 }
          );
        }
        targetBoard[targetSlot] = survivingUnit;
      }
      dmgAcc += rawDmg;
      events.push({
        side,
        fromSlot: casterSlot,
        toSlot: targetSlot,
        damage: rawDmg,
        mode: 'lightning',
        label: `${card.name}`,
        color: beam.color,
        secondary: beam.secondary,
        ko,
      });
    } else if (effect.kind === 'heal') {
      const healAmount = Math.max(1, Math.round(effect.value ?? 160));
      const actualHeal = roundStat(
        Math.max(0, Math.min(targetUnit.maxHealth - targetUnit.currentHealth, healAmount))
      );
      targetBoard[targetSlot] = attachCustomSpellTargetImpact(
        { ...targetUnit, currentHealth: roundStat(targetUnit.currentHealth + actualHeal) },
        card.spellImpactEffect ?? 'heal',
        card.name,
        targetImpacts,
        { tickHeal: 0, turnsRemaining: effect.durationTurns ?? 1 }
      );
      events.push({
        side: resolvedTargetSide,
        fromSlot: casterSlot,
        toSlot: targetSlot,
        damage: 0,
        heal: actualHeal > 0 ? actualHeal : healAmount,
        mode: 'heal',
        label: `${card.name}`,
        color: '#34d399',
        secondary: '#6ee7b7',
        ko: false,
      });
    } else if (effect.kind === 'shield') {
      const shieldAmount = Math.max(1, Math.round(effect.value ?? 140));
      targetBoard[targetSlot] = attachCustomSpellTargetImpact(
        {
          ...targetUnit,
          currentHealth: roundStat(targetUnit.currentHealth + shieldAmount),
          maxHealth: roundStat(targetUnit.maxHealth + shieldAmount),
        },
        'shield',
        card.name,
        targetImpacts,
        { tickHeal: 0, turnsRemaining: 2 }
      );
      events.push({
        side: resolvedTargetSide,
        fromSlot: casterSlot,
        toSlot: targetSlot,
        damage: 0,
        heal: shieldAmount,
        shieldAmount,
        mode: 'shield',
        label: `${card.name}`,
        color: '#38bdf8',
        secondary: '#bae6fd',
        ko: false,
      });
    } else if (effect.kind === 'curse-burn' || effect.kind === 'curse-poison') {
      const dotDamage = Math.max(1, Math.round(effect.value ?? 45));
      const durationTurns = Math.max(1, Math.round(effect.durationTurns ?? 3));
      const impactId: TargetImpactEffectId = effect.kind === 'curse-burn' ? 'burn' : 'poison';
      targetBoard[targetSlot] = attachCustomSpellTargetImpact(
        targetUnit,
        impactId,
        card.name,
        targetImpacts,
        { tickDamage: dotDamage, turnsRemaining: durationTurns }
      );
      events.push({
        side,
        fromSlot: casterSlot,
        toSlot: targetSlot,
        damage: 0,
        mode: 'curse',
        label: `${card.name} (${dotDamage}/turn × ${durationTurns})`,
        color: effect.kind === 'curse-burn' ? '#f97316' : '#a855f7',
        secondary: effect.kind === 'curse-burn' ? '#fde047' : '#84cc16',
        ko: false,
      });
    }
  } else if (targetRule === 'all-enemies' || effect.kind === 'aoe-damage') {
    const oppSide: 'player' | 'enemy' = side === 'player' ? 'enemy' : 'player';
    const oppBoard = oppSide === 'player' ? playerBoard : enemyBoard;
    const oppGraveyard = oppSide === 'player' ? playerGraveyard : enemyGraveyard;
    const dmg = Math.max(1, Math.round(effect.value ?? 75));
    for (let slot = 0; slot < GRID_SLOT_COUNT; slot++) {
      const unit = oppBoard[slot];
      if (!unit || unit.currentHealth <= 0) continue;
      const isProtected = isUnitProtectedByHeroesNeverDie(unit, slot, oppSide, options);
      const nextHp = roundStat(
        isProtected ? Math.max(1, unit.currentHealth - dmg) : Math.max(0, unit.currentHealth - dmg)
      );
      const ko = !isProtected && nextHp <= 0;
      if (ko) {
        oppBoard[slot] = null;
        oppGraveyard.push(unit.card);
        killsAcc += 1;
      } else {
        let survivingEnemy: BattleBoardUnit = { ...unit, currentHealth: nextHp };
        if (card.spellImpactEffect) {
          survivingEnemy = attachCustomSpellTargetImpact(
            survivingEnemy,
            card.spellImpactEffect,
            card.name,
            targetImpacts,
            { turnsRemaining: effect.durationTurns ?? 2 }
          );
        }
        oppBoard[slot] = survivingEnemy;
      }
      dmgAcc += dmg;
      events.push({
        side,
        fromSlot: casterSlot,
        toSlot: slot,
        damage: dmg,
        mode: 'lightning',
        label: `${card.name}`,
        color: beam.color,
        secondary: beam.secondary,
        ko,
      });
    }
  } else if (targetRule === 'all-allies') {
    const allyBoard = side === 'player' ? playerBoard : enemyBoard;
    const amount = Math.max(1, Math.round(effect.value ?? 100));
    for (let slot = 0; slot < GRID_SLOT_COUNT; slot++) {
      const unit = allyBoard[slot];
      if (!unit || unit.currentHealth <= 0) continue;
      if (effect.kind === 'shield') {
        allyBoard[slot] = attachCustomSpellTargetImpact(
          {
            ...unit,
            currentHealth: roundStat(unit.currentHealth + amount),
            maxHealth: roundStat(unit.maxHealth + amount),
          },
          'shield',
          card.name,
          targetImpacts,
          { tickHeal: 0, turnsRemaining: 2 }
        );
        events.push({
          side,
          fromSlot: casterSlot,
          toSlot: slot,
          damage: 0,
          heal: amount,
          shieldAmount: amount,
          mode: 'shield',
          label: `${card.name}`,
          color: '#38bdf8',
          secondary: '#bae6fd',
          ko: false,
        });
      } else {
        const actualHeal = roundStat(
          Math.max(0, Math.min(unit.maxHealth - unit.currentHealth, amount))
        );
        allyBoard[slot] = {
          ...unit,
          currentHealth: roundStat(unit.currentHealth + actualHeal),
        };
        events.push({
          side,
          fromSlot: casterSlot,
          toSlot: slot,
          damage: 0,
          heal: actualHeal > 0 ? actualHeal : amount,
          mode: 'heal',
          label: `${card.name}`,
          color: '#34d399',
          secondary: '#6ee7b7',
          ko: false,
        });
      }
    }
  }

  // Hand / Graveyard / Draw / Power pool resolution
  const nextHand = hand.filter((_, idx) => idx !== handIndex);
  const casterDeck = side === 'player' ? state.playerDeck : state.enemyDeck;
  if (effect.kind === 'draw') {
    const requestedDraw = Math.max(1, Math.round(effect.value ?? 1));
    const roomInHand = Math.max(0, MAX_HAND_SIZE - nextHand.length);
    intendedDrawCount = Math.min(requestedDraw, casterDeck.length, roomInHand);
  }
  const drawCount = skipDraw ? 0 : intendedDrawCount;
  const drawnCards = casterDeck.slice(0, drawCount).reverse();
  const handAfterDraw = [...drawnCards, ...nextHand];
  const deckAfterDraw = casterDeck.slice(drawCount);

  if (side === 'player') {
    playerGraveyard.push(card);
  } else {
    enemyGraveyard.push(card);
  }

  const bonusPowerAdded =
    effect.kind === 'gain-power'
      ? Math.max(0, Math.round((effect.value ?? 0) + (effect.bonusPower ?? 0)))
      : Math.max(0, Math.round(effect.bonusPower ?? 0));

  const nextPlayerPower =
    side === 'player'
      ? roundStat(Math.max(0, state.playerPower - castCost) + bonusPowerAdded)
      : state.playerPower;
  const nextEnemyPower =
    side === 'enemy'
      ? roundStat(Math.max(0, state.enemyPower - castCost) + bonusPowerAdded)
      : state.enemyPower;

  const nextState: BattleGridState = {
    ...state,
    playerPower: nextPlayerPower,
    enemyPower: nextEnemyPower,
    playerBoard,
    enemyBoard,
    playerHand: side === 'player' ? handAfterDraw : state.playerHand,
    enemyHand: side === 'player' ? state.enemyHand : handAfterDraw,
    playerDeck: side === 'player' ? deckAfterDraw : state.playerDeck,
    enemyDeck: side === 'player' ? state.enemyDeck : deckAfterDraw,
    playerGraveyard,
    enemyGraveyard,
    totalDamageDealt: state.totalDamageDealt + (side === 'player' ? dmgAcc : 0),
    enemiesDefeated: state.enemiesDefeated + (side === 'player' ? killsAcc : 0),
  };

  return {
    nextState,
    cast: true,
    events,
    drawn: drawCount,
    intendedDraw: intendedDrawCount,
    bonusPowerAdded,
    castCard: card,
  };
}

/** Remaining battlefield drags this turn for a unit (0 for heroes, non-drag units, or spent drags). */
export function getUnitRemainingDrags(
  unit: BattleBoardUnit | null | undefined,
  _slotIndex?: number
): number {
  if (!unit || unit.currentHealth <= 0) return 0;
  if (unit.isCommander) return 0;
  const maxDrags = getCardDragsPerTurn(unit.card);
  if (maxDrags <= 0) return 0;
  return Math.max(0, maxDrags - (unit.dragsUsedThisTurn ?? 0));
}

export function moveOrSwapBoardUnit(
  state: BattleGridState,
  side: 'player' | 'enemy',
  fromSlot: number,
  toSlot: number,
  options?: { enforceDragAbility?: boolean }
): {
  nextState: BattleGridState;
  moved: boolean;
  action: 'move' | 'swap' | 'none';
} {
  if (
    fromSlot < 0 ||
    fromSlot >= GRID_SLOT_COUNT ||
    toSlot < 0 ||
    toSlot >= GRID_SLOT_COUNT ||
    fromSlot === toSlot
  ) {
    return { nextState: state, moved: false, action: 'none' };
  }

  const board = side === 'player' ? [...state.playerBoard] : [...state.enemyBoard];
  const sourceUnit = board[fromSlot];
  if (!sourceUnit || sourceUnit.currentHealth <= 0) {
    return { nextState: state, moved: false, action: 'none' };
  }
  // Do not allow moving the Hero / Commander out of their assigned Hero slot
  if (side === 'player' && sourceUnit.isCommander) {
    return { nextState: state, moved: false, action: 'none' };
  }

  const targetUnit = board[toSlot];
  if (options?.enforceDragAbility) {
    if (getUnitRemainingDrags(sourceUnit, fromSlot) <= 0) {
      return { nextState: state, moved: false, action: 'none' };
    }
    if (targetUnit?.isCommander) {
      return { nextState: state, moved: false, action: 'none' };
    }
  }

  board[toSlot] = {
    ...sourceUnit,
    dragsUsedThisTurn: (sourceUnit.dragsUsedThisTurn ?? 0) + 1,
  };
  board[fromSlot] = targetUnit;

  return {
    nextState: {
      ...state,
      playerBoard: side === 'player' ? board : state.playerBoard,
      enemyBoard: side === 'player' ? state.enemyBoard : board,
    },
    moved: true,
    action: targetUnit ? 'swap' : 'move',
  };
}

export function resolveBoardUnitAttack(
  state: BattleGridState,
  attackerSide: 'player' | 'enemy',
  attackerSlot: number,
  targetSlot: number,
  modeOverride?: EffectModeId,
  targetImpacts?: TargetImpactsMap,
  wheelEffectOverride?: WheelEffectId,
  options?: CombatRuleOptions
): {
  nextState: BattleGridState;
  event: GridCombatHitEvent | null;
} {
  const atkBoard = attackerSide === 'player' ? [...state.playerBoard] : [...state.enemyBoard];
  const defBoard = attackerSide === 'player' ? [...state.enemyBoard] : [...state.playerBoard];
  const defGraveyard =
    attackerSide === 'player' ? [...state.enemyGraveyard] : [...state.playerGraveyard];

  const attacker = atkBoard[attackerSlot];
  const defender = defBoard[targetSlot];
  if (!attacker || !defender || attacker.hasAttacked || attacker.currentHealth <= 0 || defender.currentHealth <= 0) {
    return { nextState: state, event: null };
  }

  const defSide = attackerSide === 'player' ? 'enemy' : 'player';
  const defenderProtected = isUnitProtectedByHeroesNeverDie(defender, targetSlot, defSide, options);
  const attackerProtected = isUnitProtectedByHeroesNeverDie(attacker, attackerSlot, attackerSide, options);

  const mode: EffectModeId =
    modeOverride ?? attacker.card.attackMode ?? 'strike';
  // Unarmed Heroes / 0-attack units cannot perform basic physical strikes until equipped with a weapon/buff
  if (attacker.attack <= 0 && mode === 'strike' && (!wheelEffectOverride || wheelEffectOverride === 'strike')) {
    return { nextState: state, event: null };
  }
  const elemMult = getElementalMultiplier(attacker.card.element, defender.card.element);
  const rawBase = Math.round(attacker.attack * 0.62 * elemMult);
  const modeFactor =
    mode === 'lightning'
      ? 1.15
      : mode === 'heal'
      ? 0.85
      : mode === 'shield'
      ? 0.9
      : 1;
  const damage = clampNumber(Math.round(rawBase * modeFactor), 6, 560);
  const nextHp = roundStat(
    defenderProtected
      ? Math.max(1, defender.currentHealth - damage)
      : Math.max(0, defender.currentHealth - damage),
    0
  );
  const ko = !defenderProtected && nextHp <= 0;

  let selfHeal = 0;
  let shieldAmount = 0;
  let nextAttackerHp = attackerProtected
    ? Math.max(1, attacker.currentHealth)
    : attacker.currentHealth;
  if (mode === 'heal') {
    selfHeal = roundStat(
      Math.min(attacker.maxHealth - attacker.currentHealth, Math.max(6, Math.round(damage * 0.45))),
      0
    );
    nextAttackerHp = roundStat(attacker.currentHealth + selfHeal, 0);
  } else if (mode === 'shield') {
    shieldAmount = Math.max(8, Math.round(attacker.card.power * 0.65));
    nextAttackerHp = roundStat(
      Math.min(attacker.maxHealth, attacker.currentHealth + Math.round(shieldAmount * 0.5)),
      0
    );
  }

  let updatedAttacker: BattleBoardUnit = {
    ...attacker,
    currentHealth: nextAttackerHp,
    hasAttacked: true,
  };
  const impactId = wheelEffectOverride
    ? wheelEffectToTargetImpactId(wheelEffectOverride)
    : effectModeToTargetImpactId(mode);
  if (impactId === 'heal' || impactId === 'shield' || impactId === 'overcharge') {
    updatedAttacker = attachUnitTargetImpact(
      updatedAttacker,
      impactId,
      attacker.card.name,
      targetImpacts
    );
  }
  atkBoard[attackerSlot] = updatedAttacker;
  if (ko) {
    defBoard[targetSlot] = null;
    defGraveyard.push(defender.card);
  } else {
    const nextDefAtk =
      mode === 'curse' ? Math.max(5, Math.round(defender.attack * 0.9)) : defender.attack;
    let updatedDefender: BattleBoardUnit = { ...defender, currentHealth: nextHp, attack: nextDefAtk };
    if (impactId === 'burn' || impactId === 'poison' || impactId === 'curse' || impactId === 'drain') {
      updatedDefender = attachUnitTargetImpact(
        updatedDefender,
        impactId,
        attacker.card.name,
        targetImpacts
      );
    }
    defBoard[targetSlot] = updatedDefender;
  }

  const spec = resolveBattleModeActionVisual(attacker.card, mode);
  const modeLabel =
    mode === 'heal'
      ? `${attacker.card.name} LIFE DRAIN`
      : mode === 'shield'
      ? `${attacker.card.name} SHIELD BASH`
      : mode === 'lightning'
      ? `${attacker.card.name} STORM BOLT`
      : mode === 'curse'
      ? `${attacker.card.name} HEX CURSE`
      : `${attacker.card.name} STRIKE`;

  const event: GridCombatHitEvent = {
    side: attackerSide,
    fromSlot: attackerSlot,
    toSlot: targetSlot,
    damage,
    selfHeal: selfHeal > 0 ? selfHeal : undefined,
    shieldAmount: shieldAmount > 0 ? shieldAmount : undefined,
    mode,
    label: modeLabel,
    color: spec.beamColor,
    secondary: spec.beamSecondary,
    ko,
  };

  const nextState: BattleGridState = {
    ...state,
    playerBoard: attackerSide === 'player' ? atkBoard : defBoard,
    enemyBoard: attackerSide === 'player' ? defBoard : atkBoard,
    playerGraveyard: attackerSide === 'player' ? state.playerGraveyard : defGraveyard,
    enemyGraveyard: attackerSide === 'player' ? defGraveyard : state.enemyGraveyard,
    totalDamageDealt: state.totalDamageDealt + (attackerSide === 'player' ? damage : 0),
    enemiesDefeated: state.enemiesDefeated + (attackerSide === 'player' && ko ? 1 : 0),
  };

  return { nextState, event };
}

export function resolveBoardUnitSupportAction(
  state: BattleGridState,
  side: 'player' | 'enemy',
  casterSlot: number,
  targetSlot: number,
  mode: 'heal' | 'shield',
  targetImpacts?: TargetImpactsMap
): {
  nextState: BattleGridState;
  event: GridCombatHitEvent | null;
} {
  const board = side === 'player' ? [...state.playerBoard] : [...state.enemyBoard];
  const caster = board[casterSlot];
  const target = board[targetSlot];
  if (!caster || !target || caster.hasAttacked || caster.currentHealth <= 0 || target.currentHealth <= 0) {
    return { nextState: state, event: null };
  }

  const potency = clampNumber(
    Math.round(caster.attack * 0.35 + caster.card.power * 1.4),
    16,
    260
  );
  const healGain = mode === 'heal' ? potency : Math.round(potency * 0.55);
  const actualHeal = roundStat(
    Math.max(0, Math.min(target.maxHealth - target.currentHealth, healGain))
  );
  const shieldAmount = mode === 'shield' ? potency : 0;

  if (casterSlot === targetSlot) {
    board[casterSlot] = attachUnitTargetImpact(
      {
        ...caster,
        currentHealth: roundStat(caster.currentHealth + actualHeal),
        hasAttacked: true,
      },
      mode,
      caster.card.name,
      targetImpacts
    );
  } else {
    board[casterSlot] = { ...caster, hasAttacked: true };
    board[targetSlot] = attachUnitTargetImpact(
      {
        ...target,
        currentHealth: roundStat(target.currentHealth + actualHeal),
      },
      mode,
      caster.card.name,
      targetImpacts
    );
  }

  const spec = resolveBattleModeActionVisual(caster.card, mode);
  const event: GridCombatHitEvent = {
    side,
    fromSlot: casterSlot,
    toSlot: targetSlot,
    damage: 0,
    heal: actualHeal > 0 ? actualHeal : healGain,
    shieldAmount: shieldAmount > 0 ? shieldAmount : undefined,
    mode,
    label: mode === 'shield' ? `${caster.card.name} AEGIS WARD` : `${caster.card.name} HEALING`,
    color: spec.beamColor,
    secondary: spec.beamSecondary,
    ko: false,
  };

  return {
    nextState: {
      ...state,
      playerBoard: side === 'player' ? board : state.playerBoard,
      enemyBoard: side === 'player' ? state.enemyBoard : board,
    },
    event,
  };
}

export const MIN_SUPER_POWER_CAP_MS = 2000;
export const SUPER_POWER_STEP_MS = 2000;
export const MAX_SUPER_POWER_CAP_MS = 6000;

export function getUnitSuperPowerCapMs(
  unit?: Pick<BattleBoardUnit, 'superPowerCapMs'> | null
): number {
  const raw = unit?.superPowerCapMs;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return MIN_SUPER_POWER_CAP_MS;
  return Math.max(MIN_SUPER_POWER_CAP_MS, Math.min(MAX_SUPER_POWER_CAP_MS, Math.round(raw)));
}

export function getSuperPowerTierFromHoldMs(holdMs: number): 1 | 2 | 3 {
  if (holdMs > 4000) return 3;
  if (holdMs > 2000) return 2;
  return 1;
}

export function computeSuperPowerStrikeMetrics(
  casterAttack: number,
  baseAmount: number,
  holdMs: number,
  elemMult = 1
): {
  tier: 1 | 2 | 3;
  primaryDamage: number;
  splashDamage: number;
  splashScope: 'none' | 'adjacent' | 'all';
} {
  const clampedHold = Math.max(250, Math.min(MAX_SUPER_POWER_CAP_MS, Math.round(holdMs)));
  const tier = getSuperPowerTierFromHoldMs(clampedHold);
  if (tier === 1) {
    const progress = clampedHold / 2000;
    const primaryDamage = clampNumber(
      Math.round(baseAmount * (0.45 + 0.55 * progress) + casterAttack * 0.45 * elemMult),
      25,
      450
    );
    return { tier: 1, primaryDamage, splashDamage: 0, splashScope: 'none' };
  }
  if (tier === 2) {
    const progress = (clampedHold - 2000) / 2000;
    const primaryDamage = clampNumber(
      Math.round(baseAmount * (1.25 + 0.55 * progress) + casterAttack * 0.75 * elemMult),
      60,
      750
    );
    const splashDamage = clampNumber(Math.round(primaryDamage * 0.5), 25, 420);
    return { tier: 2, primaryDamage, splashDamage, splashScope: 'adjacent' };
  }
  const progress = (clampedHold - 4000) / 2000;
  const primaryDamage = clampNumber(
    Math.round(baseAmount * (2.15 + 1.1 * progress) + casterAttack * 1.15 * elemMult),
    110,
    1200
  );
  const splashDamage = clampNumber(Math.round(primaryDamage * 0.55), 55, 680);
  return { tier: 3, primaryDamage, splashDamage, splashScope: 'all' };
}

export function resolveBoardWheelEffectTrigger(
  state: BattleGridState,
  side: 'player' | 'enemy',
  unitSlot: number,
  effectId: WheelEffectId,
  skipDraw = false,
  slotValueOverride?: number,
  targetImpacts?: TargetImpactsMap,
  options?: CombatRuleOptions,
  allCards: CardData[] = SEED_CARDS,
  holdDurationMs?: number
): {
  nextState: BattleGridState;
  triggered: boolean;
  event: GridCombatHitEvent | null;
  splashEvents?: GridCombatHitEvent[];
  intendedDraw: number;
  superPowerCapMs?: number;
  superPowerTier?: 1 | 2 | 3;
} {
  if (unitSlot < 0 || unitSlot >= GRID_SLOT_COUNT || effectId === 'strike' || effectId === 'drag') {
    return { nextState: state, triggered: false, event: null, intendedDraw: 0 };
  }

  const board = side === 'player' ? [...state.playerBoard] : [...state.enemyBoard];
  const oppBoard = side === 'player' ? [...state.enemyBoard] : [...state.playerBoard];
  const oppGraveyard =
    side === 'player' ? [...state.enemyGraveyard] : [...state.playerGraveyard];

  const caster = board[unitSlot];
  if (!caster || caster.hasAttacked || caster.currentHealth <= 0) {
    return { nextState: state, triggered: false, event: null, intendedDraw: 0 };
  }

  const casterWheelSlots = caster.isCommander
    ? resolveCommanderWheelSlots(caster.card, undefined, caster.heroEffectSlots, caster.allowTransform)
    : getCardWheelSlots(caster.card);
  const matchedSlot = casterWheelSlots.find(
    (s) => s.enabled && s.effectId === effectId
  );
  const amount = slotValueOverride ?? resolveSlotValue(matchedSlot, effectId);
  const meta = WHEEL_EFFECT_META[effectId];

  if (effectId === 'transform') {
    if (caster.isCommander && caster.allowTransform === false) {
      return { nextState: state, triggered: false, event: null, intendedDraw: 0 };
    }
    if (!matchedSlot || !isWheelSlotUnlocked(matchedSlot, caster.turnsSurvived ?? 0)) {
      return { nextState: state, triggered: false, event: null, intendedDraw: 0 };
    }
    const requiredTurns =
      slotValueOverride !== undefined ? slotValueOverride : getSlotRequiredTurns(matchedSlot);
    if ((caster.turnsSurvived ?? 0) < requiredTurns) {
      return { nextState: state, triggered: false, event: null, intendedDraw: 0 };
    }

    const cardPool = allCards.length > 0 ? allCards : SEED_CARDS;
    const explicitTarget = matchedSlot.targetCardId
      ? cardPool.find((c) => c.id === matchedSlot.targetCardId) ??
        SEED_CARDS.find((c) => c.id === matchedSlot.targetCardId)
      : undefined;
    const targetCard =
      explicitTarget ??
      getDefaultNextEvolutionCard(caster.card, cardPool) ??
      getDefaultNextEvolutionCard(caster.card, SEED_CARDS);
    if (!targetCard) {
      return { nextState: state, triggered: false, event: null, intendedDraw: 0 };
    }

    const nextMaxHp = clampStatValue(targetCard.health, 1, 1000);
    const hpBonus = Math.max(0, nextMaxHp - caster.maxHealth);
    const nextHp = clampStatValue(Math.min(nextMaxHp, caster.currentHealth + hpBonus), 1, 1000);
    const nextAtk = clampStatValue(targetCard.attack, 0, 1000);

    board[unitSlot] = {
      ...caster,
      card: { ...targetCard, sockets: [...targetCard.sockets] },
      currentHealth: nextHp,
      maxHealth: nextMaxHp,
      attack: nextAtk,
      hasAttacked: true,
      turnsSurvived: 0,
    };

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : state.playerBoard,
        enemyBoard: side === 'player' ? state.enemyBoard : board,
      },
      triggered: true,
      intendedDraw: 0,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: unitSlot,
        damage: 0,
        mode: 'lightning',
        label: `${caster.card.name} -> ${targetCard.name}`,
        color: meta.color,
        secondary: meta.secondary,
        ko: false,
        transformedFromCard: caster.card,
        transformedToCard: targetCard,
      },
    };
  }

  if (effectId === 'draw') {
    const deck = side === 'player' ? state.playerDeck : state.enemyDeck;
    const hand = side === 'player' ? state.playerHand : state.enemyHand;
    const room = Math.max(0, MAX_HAND_SIZE - hand.length);
    const intendedDraw = Math.min(amount, deck.length, room);
    const drawNow = skipDraw ? 0 : intendedDraw;
    const drawnCards = deck.slice(0, drawNow).reverse();
    const nextHand = [...drawnCards, ...hand];
    const nextDeck = deck.slice(drawNow);

    board[unitSlot] = { ...caster, hasAttacked: true };

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : state.playerBoard,
        enemyBoard: side === 'player' ? state.enemyBoard : board,
        playerHand: side === 'player' ? nextHand : state.playerHand,
        enemyHand: side === 'player' ? state.enemyHand : nextHand,
        playerDeck: side === 'player' ? nextDeck : state.playerDeck,
        enemyDeck: side === 'player' ? state.enemyDeck : nextDeck,
      },
      triggered: true,
      intendedDraw,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: unitSlot,
        damage: 0,
        label: `${caster.card.name} DRAW CARDS`,
        color: meta.color,
        secondary: meta.secondary,
        ko: false,
      },
    };
  }

  if (effectId === 'heal' || effectId === 'summon-bless') {
    // Prefer the most wounded ally on board (for summon-bless, adjacent or self; for heal, any ally)
    const candidateIndices =
      effectId === 'summon-bless'
        ? [unitSlot - 1, unitSlot, unitSlot + 1].filter(
            (i) => i >= 0 && i < GRID_SLOT_COUNT && board[i] && board[i]!.currentHealth > 0
          )
        : board.map((u, idx) => (u && u.currentHealth > 0 ? idx : -1)).filter((i) => i !== -1);

    let bestTargetSlot = unitSlot;
    let lowestRatio = caster.currentHealth / Math.max(1, caster.maxHealth);
    for (const idx of candidateIndices) {
      const u = board[idx];
      if (!u) continue;
      const ratio = u.currentHealth / Math.max(1, u.maxHealth);
      if (ratio < lowestRatio) {
        lowestRatio = ratio;
        bestTargetSlot = idx;
      }
    }
    const target = board[bestTargetSlot] ?? caster;
    const healGain = roundStat(
      Math.min(amount, Math.max(0, target.maxHealth - target.currentHealth))
    );

    if (bestTargetSlot === unitSlot) {
      board[unitSlot] = attachUnitTargetImpact(
        {
          ...caster,
          currentHealth: roundStat(caster.currentHealth + healGain),
          hasAttacked: true,
        },
        'heal',
        caster.card.name,
        targetImpacts
      );
    } else {
      board[unitSlot] = { ...caster, hasAttacked: true };
      board[bestTargetSlot] = attachUnitTargetImpact(
        {
          ...target,
          currentHealth: roundStat(target.currentHealth + healGain),
        },
        'heal',
        caster.card.name,
        targetImpacts
      );
    }

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : state.playerBoard,
        enemyBoard: side === 'player' ? state.enemyBoard : board,
      },
      triggered: true,
      intendedDraw: 0,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: bestTargetSlot,
        damage: 0,
        heal: healGain > 0 ? healGain : amount,
        mode: 'heal',
        label: `${caster.card.name} ${meta.label}`,
        color: meta.color,
        secondary: meta.secondary,
        ko: false,
      },
    };
  }

  if (effectId === 'shield' || effectId === 'thorns') {
    const shieldGain = amount;
    const nextMax = roundStat(Math.max(caster.maxHealth, caster.currentHealth + shieldGain));
    board[unitSlot] = attachUnitTargetImpact(
      {
        ...caster,
        currentHealth: roundStat(Math.min(1400, caster.currentHealth + shieldGain)),
        maxHealth: Math.min(1400, nextMax),
        hasAttacked: true,
      },
      'shield',
      caster.card.name,
      targetImpacts
    );

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : state.playerBoard,
        enemyBoard: side === 'player' ? state.enemyBoard : board,
      },
      triggered: true,
      intendedDraw: 0,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: unitSlot,
        damage: 0,
        shieldAmount: shieldGain,
        mode: 'shield',
        label: `${caster.card.name} ${meta.label}`,
        color: meta.color,
        secondary: meta.secondary,
        ko: false,
      },
    };
  }

  if (effectId === 'upgrade-super-power') {
    const currentCap = getUnitSuperPowerCapMs(caster);
    if (currentCap >= MAX_SUPER_POWER_CAP_MS) {
      return {
        nextState: state,
        triggered: false,
        event: null,
        intendedDraw: 0,
        superPowerCapMs: currentCap,
        superPowerTier: 3,
      };
    }
    const stepMs = Math.max(1000, Math.min(4000, Math.round(amount * 1000)));
    const nextCap = Math.min(MAX_SUPER_POWER_CAP_MS, currentCap + stepMs);
    const nextTier = getSuperPowerTierFromHoldMs(nextCap);
    board[unitSlot] = {
      ...caster,
      superPowerCapMs: nextCap,
      hasAttacked: true,
    };

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : state.playerBoard,
        enemyBoard: side === 'player' ? state.enemyBoard : board,
      },
      triggered: true,
      intendedDraw: 0,
      superPowerCapMs: nextCap,
      superPowerTier: nextTier,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: unitSlot,
        damage: 0,
        mode: 'lightning',
        label: `${caster.card.name} SUPER POWER ${(nextCap / 1000).toFixed(0)}S`,
        color: meta.color,
        secondary: meta.secondary,
        ko: false,
      },
    };
  }

  // Targeted offensive wheel effects: pick opposing or nearest enemy
  let targetSlot = oppBoard[unitSlot] && oppBoard[unitSlot]!.currentHealth > 0 ? unitSlot : -1;
  if (targetSlot === -1) {
    const candidates = oppBoard
      .map((u, idx) => (u && u.currentHealth > 0 ? idx : -1))
      .filter((idx) => idx !== -1)
      .sort((a, b) => Math.abs(a - unitSlot) - Math.abs(b - unitSlot));
    targetSlot = candidates[0] ?? -1;
  }

  if (targetSlot === -1) {
    return { nextState: state, triggered: false, event: null, intendedDraw: 0 };
  }

  const target = oppBoard[targetSlot]!;
  const targetSide = side === 'player' ? 'enemy' : 'player';
  const isProtected = isUnitProtectedByHeroesNeverDie(target, targetSlot, targetSide, options);
  const elemMult = getElementalMultiplier(caster.card.element, target.card.element);

  if (effectId === 'super-power') {
    const unitCapMs = getUnitSuperPowerCapMs(caster);
    const requestedHold =
      typeof holdDurationMs === 'number' && Number.isFinite(holdDurationMs)
        ? holdDurationMs
        : unitCapMs;
    const effectiveHoldMs = Math.max(350, Math.min(unitCapMs, Math.round(requestedHold)));
    const metrics = computeSuperPowerStrikeMetrics(caster.attack, amount, effectiveHoldMs, elemMult);

    const applySuperHit = (slotIdx: number, dmg: number, applyBurn: boolean): GridCombatHitEvent | null => {
      const opp = oppBoard[slotIdx];
      if (!opp || opp.currentHealth <= 0) return null;
      const oppProtected = isUnitProtectedByHeroesNeverDie(opp, slotIdx, targetSide, options);
      const nextHp = roundStat(
        oppProtected ? Math.max(1, opp.currentHealth - dmg) : Math.max(0, opp.currentHealth - dmg),
        0
      );
      const hitKo = !oppProtected && nextHp <= 0;
      if (hitKo) {
        oppBoard[slotIdx] = null;
        oppGraveyard.push(opp.card);
      } else {
        const updatedOpp: BattleBoardUnit = { ...opp, currentHealth: nextHp };
        oppBoard[slotIdx] = applyBurn
          ? attachUnitTargetImpact(updatedOpp, 'burn', caster.card.name, targetImpacts)
          : updatedOpp;
      }
      return {
        side,
        fromSlot: unitSlot,
        toSlot: slotIdx,
        damage: dmg,
        mode: 'strike',
        label:
          metrics.tier === 3
            ? `${caster.card.name} FULL SUPER POWER`
            : metrics.tier === 2
              ? `${caster.card.name} UPGRADED SUPER POWER`
              : `${caster.card.name} SUPER POWER`,
        color: '#f97316',
        secondary: '#fef08a',
        ko: hitKo,
      };
    };

    const primaryEvent = applySuperHit(targetSlot, metrics.primaryDamage, metrics.tier >= 2)!;
    const splashTargets: number[] = [];
    if (metrics.splashScope === 'adjacent') {
      for (const s of [targetSlot - 1, targetSlot + 1]) {
        if (s >= 0 && s < GRID_SLOT_COUNT && oppBoard[s] && oppBoard[s]!.currentHealth > 0) {
          splashTargets.push(s);
        }
      }
    } else if (metrics.splashScope === 'all') {
      for (let s = 0; s < GRID_SLOT_COUNT; s++) {
        if (s !== targetSlot && oppBoard[s] && oppBoard[s]!.currentHealth > 0) {
          splashTargets.push(s);
        }
      }
    }

    const splashEvents: GridCombatHitEvent[] = [];
    for (const s of splashTargets) {
      const ev = applySuperHit(s, metrics.splashDamage, metrics.tier === 3);
      if (ev) splashEvents.push(ev);
    }

    const totalDmg =
      primaryEvent.damage + splashEvents.reduce((sum, ev) => sum + ev.damage, 0);
    const totalKo =
      (primaryEvent.ko ? 1 : 0) + splashEvents.filter((ev) => ev.ko).length;

    board[unitSlot] = { ...caster, hasAttacked: true };

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : oppBoard,
        enemyBoard: side === 'player' ? oppBoard : board,
        playerGraveyard: side === 'player' ? state.playerGraveyard : oppGraveyard,
        enemyGraveyard: side === 'player' ? oppGraveyard : state.enemyGraveyard,
        totalDamageDealt: state.totalDamageDealt + (side === 'player' ? totalDmg : 0),
        enemiesDefeated: state.enemiesDefeated + (side === 'player' ? totalKo : 0),
      },
      triggered: true,
      intendedDraw: 0,
      superPowerCapMs: unitCapMs,
      superPowerTier: metrics.tier,
      event: primaryEvent,
      splashEvents,
    };
  }

  if (effectId === 'burn' || effectId === 'poison') {
    const damage = clampNumber(Math.round(caster.attack * 0.55 * elemMult) + amount, 10, 700);
    const nextHp = roundStat(
      isProtected ? Math.max(1, target.currentHealth - damage) : Math.max(0, target.currentHealth - damage),
      0
    );
    const ko = !isProtected && nextHp <= 0;
    board[unitSlot] = { ...caster, hasAttacked: true };
    if (ko) {
      oppBoard[targetSlot] = null;
      oppGraveyard.push(target.card);
    } else {
      oppBoard[targetSlot] = attachUnitTargetImpact(
        { ...target, currentHealth: nextHp },
        effectId,
        caster.card.name,
        targetImpacts
      );
    }

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : oppBoard,
        enemyBoard: side === 'player' ? oppBoard : board,
        playerGraveyard: side === 'player' ? state.playerGraveyard : oppGraveyard,
        enemyGraveyard: side === 'player' ? oppGraveyard : state.enemyGraveyard,
        totalDamageDealt: state.totalDamageDealt + (side === 'player' ? damage : 0),
        enemiesDefeated: state.enemiesDefeated + (side === 'player' && ko ? 1 : 0),
      },
      triggered: true,
      intendedDraw: 0,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: targetSlot,
        damage,
        mode: effectId === 'poison' ? 'curse' : 'strike',
        label: `${caster.card.name} ${meta.label}`,
        color: meta.color,
        secondary: meta.secondary,
        ko,
      },
    };
  }

  if (effectId === 'curse') {
    const damage = clampNumber(Math.round(caster.attack * 0.48 * elemMult), 8, 480);
    const nextHp = roundStat(
      isProtected ? Math.max(1, target.currentHealth - damage) : Math.max(0, target.currentHealth - damage),
      0
    );
    const ko = !isProtected && nextHp <= 0;
    const atkFactor = Math.max(0.25, (100 - amount) / 100);
    board[unitSlot] = { ...caster, hasAttacked: true };
    if (ko) {
      oppBoard[targetSlot] = null;
      oppGraveyard.push(target.card);
    } else {
      oppBoard[targetSlot] = attachUnitTargetImpact(
        {
          ...target,
          currentHealth: nextHp,
          attack: Math.max(5, Math.round(target.attack * atkFactor)),
        },
        'curse',
        caster.card.name,
        targetImpacts
      );
    }

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : oppBoard,
        enemyBoard: side === 'player' ? oppBoard : board,
        playerGraveyard: side === 'player' ? state.playerGraveyard : oppGraveyard,
        enemyGraveyard: side === 'player' ? oppGraveyard : state.enemyGraveyard,
        totalDamageDealt: state.totalDamageDealt + (side === 'player' ? damage : 0),
        enemiesDefeated: state.enemiesDefeated + (side === 'player' && ko ? 1 : 0),
      },
      triggered: true,
      intendedDraw: 0,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: targetSlot,
        damage,
        mode: 'curse',
        label: `${caster.card.name} ${meta.label}`,
        color: meta.color,
        secondary: meta.secondary,
        ko,
      },
    };
  }

  if (effectId === 'overcharge' || effectId === 'fury') {
    const boostedAtk = Math.min(1000, Math.round(caster.attack * ((100 + amount) / 100)));
    const damage = clampNumber(Math.round(boostedAtk * 0.58 * elemMult), 10, 720);
    const nextHp = roundStat(
      isProtected ? Math.max(1, target.currentHealth - damage) : Math.max(0, target.currentHealth - damage),
      0
    );
    const ko = !isProtected && nextHp <= 0;
    board[unitSlot] = attachUnitTargetImpact(
      { ...caster, attack: boostedAtk, hasAttacked: true },
      'overcharge',
      caster.card.name,
      targetImpacts
    );
    if (ko) {
      oppBoard[targetSlot] = null;
      oppGraveyard.push(target.card);
    } else {
      oppBoard[targetSlot] = { ...target, currentHealth: nextHp };
    }

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : oppBoard,
        enemyBoard: side === 'player' ? oppBoard : board,
        playerGraveyard: side === 'player' ? state.playerGraveyard : oppGraveyard,
        enemyGraveyard: side === 'player' ? oppGraveyard : state.enemyGraveyard,
        totalDamageDealt: state.totalDamageDealt + (side === 'player' ? damage : 0),
        enemiesDefeated: state.enemiesDefeated + (side === 'player' && ko ? 1 : 0),
      },
      triggered: true,
      intendedDraw: 0,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: targetSlot,
        damage,
        mode: effectId === 'overcharge' ? 'lightning' : 'strike',
        label: `${caster.card.name} ${meta.label}`,
        color: meta.color,
        secondary: meta.secondary,
        ko,
      },
    };
  }

  if (effectId === 'drain' || effectId === 'blood') {
    const damage = clampNumber(Math.round(caster.attack * 0.48 * elemMult) + amount, 10, 680);
    const nextHp = roundStat(
      isProtected ? Math.max(1, target.currentHealth - damage) : Math.max(0, target.currentHealth - damage),
      0
    );
    const ko = !isProtected && nextHp <= 0;
    const siphonAmount = effectId === 'drain' ? 50 : amount;
    const actualHeal = roundStat(
      Math.min(caster.maxHealth - caster.currentHealth, siphonAmount)
    );
    board[unitSlot] = {
      ...caster,
      currentHealth: roundStat(caster.currentHealth + actualHeal),
      hasAttacked: true,
    };
    if (ko) {
      oppBoard[targetSlot] = null;
      oppGraveyard.push(target.card);
    } else {
      oppBoard[targetSlot] = attachUnitTargetImpact(
        { ...target, currentHealth: nextHp },
        'drain',
        caster.card.name,
        targetImpacts
      );
    }

    return {
      nextState: {
        ...state,
        playerBoard: side === 'player' ? board : oppBoard,
        enemyBoard: side === 'player' ? oppBoard : board,
        playerGraveyard: side === 'player' ? state.playerGraveyard : oppGraveyard,
        enemyGraveyard: side === 'player' ? oppGraveyard : state.enemyGraveyard,
        totalDamageDealt: state.totalDamageDealt + (side === 'player' ? damage : 0),
        enemiesDefeated: state.enemiesDefeated + (side === 'player' && ko ? 1 : 0),
      },
      triggered: true,
      intendedDraw: 0,
      event: {
        side,
        fromSlot: unitSlot,
        toSlot: targetSlot,
        damage,
        selfHeal: actualHeal > 0 ? actualHeal : siphonAmount,
        mode: 'curse',
        label: `${caster.card.name} ${meta.label}`,
        color: meta.color,
        secondary: meta.secondary,
        ko,
      },
    };
  }

  // 'crit' or 'summon-burst' manual trigger
  const isExecuteCrit = effectId === 'crit' && target.currentHealth < target.maxHealth * 0.5;
  const baseDmg =
    effectId === 'summon-burst'
      ? amount
      : Math.round(caster.attack * 0.52 * elemMult) + amount;
  const damage = clampNumber(isExecuteCrit ? baseDmg * 2 : baseDmg, 10, 820);
  const nextHp = roundStat(
    isProtected ? Math.max(1, target.currentHealth - damage) : Math.max(0, target.currentHealth - damage),
    0
  );
  const ko = !isProtected && nextHp <= 0;
  board[unitSlot] = { ...caster, hasAttacked: true };
  if (ko) {
    oppBoard[targetSlot] = null;
    oppGraveyard.push(target.card);
  } else {
    oppBoard[targetSlot] = { ...target, currentHealth: nextHp };
  }

  return {
    nextState: {
      ...state,
      playerBoard: side === 'player' ? board : oppBoard,
      enemyBoard: side === 'player' ? oppBoard : board,
      playerGraveyard: side === 'player' ? state.playerGraveyard : oppGraveyard,
      enemyGraveyard: side === 'player' ? oppGraveyard : state.enemyGraveyard,
      totalDamageDealt: state.totalDamageDealt + (side === 'player' ? damage : 0),
      enemiesDefeated: state.enemiesDefeated + (side === 'player' && ko ? 1 : 0),
    },
    triggered: true,
    intendedDraw: 0,
    event: {
      side,
      fromSlot: unitSlot,
      toSlot: targetSlot,
      damage,
      mode: effectId === 'crit' ? 'strike' : 'curse',
      label: `${caster.card.name} ${meta.label}`,
      color: meta.color,
      secondary: meta.secondary,
      ko,
    },
  };
}

export function drawCardForSide(state: BattleGridState, side: 'player' | 'enemy'): BattleGridState {
  const deck = side === 'player' ? state.playerDeck : state.enemyDeck;
  const hand = side === 'player' ? state.playerHand : state.enemyHand;
  if (deck.length === 0 || hand.length >= MAX_HAND_SIZE) {
    return state;
  }
  const [drawn, ...restDeck] = deck;
  // Newest draw becomes the first (leftmost) hand card, so it can fly in from the deck onto it.
  const nextHand = [drawn, ...hand];
  return {
    ...state,
    playerDeck: side === 'player' ? restDeck : state.playerDeck,
    enemyDeck: side === 'player' ? state.enemyDeck : restDeck,
    playerHand: side === 'player' ? nextHand : state.playerHand,
    enemyHand: side === 'player' ? state.enemyHand : nextHand,
  };
}

export function beginNextPlayerTurn(state: BattleGridState): BattleGridState {
  const drawn = drawCardForSide(state, 'player');
  const nextTurnNumber = state.turnNumber + 1;
  const nextMaxPower = getTurnMaxPower(nextTurnNumber);
  return {
    ...drawn,
    turnNumber: nextTurnNumber,
    playerPower: nextMaxPower,
    playerMaxPower: nextMaxPower,
    enemyPower: nextMaxPower,
    enemyMaxPower: nextMaxPower,
    playerBoard: drawn.playerBoard.map((u) =>
      u
        ? {
            ...u,
            hasAttacked: false,
            turnsSurvived: (u.turnsSurvived ?? 0) + 1,
            dragsUsedThisTurn: 0,
          }
        : null
    ),
    enemyBoard: drawn.enemyBoard.map((u) =>
      u
        ? {
            ...u,
            hasAttacked: false,
            turnsSurvived: (u.turnsSurvived ?? 0) + 1,
            dragsUsedThisTurn: 0,
          }
        : null
    ),
  };
}

export function pickEnemySummonHandIndex(
  state: BattleGridState,
  allCardsCostOnePower = false
): number {
  let bestIdx = -1;
  let bestScore = -1;
  for (let i = 0; i < state.enemyHand.length; i++) {
    const card = state.enemyHand[i];
    if (card.cardType === 'spell') continue;
    const cost = getCardSummonPowerCost(card, allCardsCostOnePower);
    if (cost <= state.enemyPower) {
      const score = cost * 1000 + card.attack + card.health;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

export function pickEnemySummonSlot(state: BattleGridState): number | null {
  // Prefer open slots opposite occupied player units, then center-out flanks (3, 5, 2, 6, 1, 7, 0, 8)
  const openSlots = state.enemyBoard
    .map((u, idx) => (u === null ? idx : -1))
    .filter((idx) => idx !== -1);
  if (openSlots.length === 0) return null;

  const opposingOpen = openSlots.filter((idx) => state.playerBoard[idx] !== null);
  if (opposingOpen.length > 0) {
    // Sort closest to center slot 4
    opposingOpen.sort((a, b) => Math.abs(a - CENTER_SLOT_INDEX) - Math.abs(b - CENTER_SLOT_INDEX));
    return opposingOpen[0];
  }

  openSlots.sort((a, b) => Math.abs(a - CENTER_SLOT_INDEX) - Math.abs(b - CENTER_SLOT_INDEX));
  return openSlots[0];
}

export function pickEnemyAttackPair(
  state: BattleGridState
): { attackerSlot: number; targetSlot: number } | null {
  const attackerSlot = state.enemyBoard.findIndex(
    (u) => u !== null && u.currentHealth > 0 && !u.hasAttacked && u.canAttack !== false && u.attack > 0
  );
  if (attackerSlot === -1) return null;

  // Prefer directly opposing player unit, otherwise nearest occupied player unit (tie-break: lowest HP)
  const directTarget = state.playerBoard[attackerSlot];
  if (directTarget && directTarget.currentHealth > 0) {
    return { attackerSlot, targetSlot: attackerSlot };
  }

  const occupiedPlayerSlots = state.playerBoard
    .map((u, idx) => (u && u.currentHealth > 0 ? idx : -1))
    .filter((idx) => idx !== -1);
  if (occupiedPlayerSlots.length === 0) return null;

  occupiedPlayerSlots.sort((a, b) => {
    const distDiff = Math.abs(a - attackerSlot) - Math.abs(b - attackerSlot);
    if (distDiff !== 0) return distDiff;
    return (state.playerBoard[a]?.currentHealth ?? 9999) - (state.playerBoard[b]?.currentHealth ?? 9999);
  });

  return { attackerSlot, targetSlot: occupiedPlayerSlots[0] };
}

export function processBoardTargetImpactTicks(
  state: BattleGridState,
  side: 'player' | 'enemy',
  timing: 'start-of-turn' | 'end-of-turn',
  options?: CombatRuleOptions
): {
  nextState: BattleGridState;
  events: TargetImpactTickEvent[];
} {
  const board = side === 'player' ? [...state.playerBoard] : [...state.enemyBoard];
  const graveyard = side === 'player' ? [...state.playerGraveyard] : [...state.enemyGraveyard];
  const events: TargetImpactTickEvent[] = [];
  let totalPlayerDmg = 0;
  let enemiesDefeatedDelta = 0;

  for (let slot = 0; slot < board.length; slot++) {
    const unit = board[slot];
    if (!unit || unit.currentHealth <= 0 || !unit.activeImpacts?.length) continue;

    const isProtected = isUnitProtectedByHeroesNeverDie(unit, slot, side, options);
    let hp = unit.currentHealth;
    let ko = false;
    const remainingImpacts: ActiveBoardTargetImpact[] = [];

    for (const impact of unit.activeImpacts) {
      const shouldTick =
        impact.timing === timing || (impact.timing === 'always' && timing === 'start-of-turn');
      if (!shouldTick) {
        remainingImpacts.push(impact);
        continue;
      }

      const meta = targetImpactEffectMeta(impact.effectId);
      const art = targetImpactArtworkById(impact.artworkId);
      let dmg = 0;
      let heal = 0;

      if (!ko) {
        if (meta.beneficial) {
          heal = roundStat(Math.min(unit.maxHealth - hp, Math.max(0, impact.tickHeal)));
          hp = roundStat(hp + heal);
        } else if (impact.tickDamage > 0) {
          dmg = impact.tickDamage;
          hp = roundStat(isProtected ? Math.max(1, hp - dmg) : Math.max(0, hp - dmg));
          if (side === 'enemy') totalPlayerDmg += dmg;
          if (!isProtected && hp <= 0) ko = true;
        }
      }

      if (dmg > 0 || heal > 0) {
        events.push({
          side,
          slot,
          effectId: impact.effectId,
          unitName: unit.card.name,
          damage: dmg,
          heal,
          color: art.primaryColor,
          secondary: art.secondaryColor,
          ko,
        });
      }

      const nextTurns = impact.turnsRemaining - 1;
      if (!ko && nextTurns > 0) {
        remainingImpacts.push({ ...impact, turnsRemaining: nextTurns });
      }
    }

    if (ko) {
      board[slot] = null;
      graveyard.push(unit.card);
      if (side === 'enemy') enemiesDefeatedDelta++;
    } else {
      board[slot] = {
        ...unit,
        currentHealth: hp,
        activeImpacts: remainingImpacts.length > 0 ? remainingImpacts : undefined,
      };
    }
  }

  return {
    nextState: {
      ...state,
      playerBoard: side === 'player' ? board : state.playerBoard,
      enemyBoard: side === 'player' ? state.enemyBoard : board,
      playerGraveyard: side === 'player' ? graveyard : state.playerGraveyard,
      enemyGraveyard: side === 'player' ? state.enemyGraveyard : graveyard,
      totalDamageDealt: state.totalDamageDealt + totalPlayerDmg,
      enemiesDefeated: state.enemiesDefeated + enemiesDefeatedDelta,
    },
    events,
  };
}

export interface SlotBoundingRect {
  index: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Resolves the target open player slot for drag-and-drop summoning.
 * First checks generous padded hit-boxes around open slots; if the pointer lands
 * in a gap or near the player board row, magnetically snaps to the nearest open slot.
 */
export function findMagneticOpenSlot(
  clientX: number,
  clientY: number,
  slotRects: SlotBoundingRect[],
  boardOccupancy: (unknown | null)[],
  options?: {
    padX?: number;
    padY?: number;
    maxSnapDistancePx?: number;
    rowTopMarginPx?: number;
    rowBottomMarginPx?: number;
  }
): number | null {
  if (slotRects.length === 0) return null;

  const padX = options?.padX ?? 18;
  const padY = options?.padY ?? 22;
  const maxSnapDist = options?.maxSnapDistancePx ?? 135;
  const rowTopMargin = options?.rowTopMarginPx ?? 72;
  const rowBottomMargin = options?.rowBottomMarginPx ?? 84;

  // 1. Exact hit inside any open slot rect takes immediate priority
  for (const r of slotRects) {
    if (boardOccupancy[r.index] !== null) continue;
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      return r.index;
    }
  }

  // 2. Padded hit around an open slot (if cursor is in the gap near an empty slot, pick closest center)
  let bestPaddedIdx: number | null = null;
  let bestPaddedDistSq = Infinity;
  for (const r of slotRects) {
    if (boardOccupancy[r.index] !== null) continue;
    if (
      clientX >= r.left - padX &&
      clientX <= r.right + padX &&
      clientY >= r.top - padY &&
      clientY <= r.bottom + padY
    ) {
      const cx = (r.left + r.right) * 0.5;
      const cy = (r.top + r.bottom) * 0.5;
      const distSq = (clientX - cx) ** 2 + (clientY - cy) ** 2;
      if (distSq < bestPaddedDistSq) {
        bestPaddedDistSq = distSq;
        bestPaddedIdx = r.index;
      }
    }
  }
  if (bestPaddedIdx !== null) return bestPaddedIdx;

  // 3. Magnetic snap inside player battlefield row band (even across larger gaps or just above/below slots)
  let minTop = Infinity;
  let maxBottom = -Infinity;
  let minLeft = Infinity;
  let maxRight = -Infinity;
  for (const r of slotRects) {
    if (r.top < minTop) minTop = r.top;
    if (r.bottom > maxBottom) maxBottom = r.bottom;
    if (r.left < minLeft) minLeft = r.left;
    if (r.right > maxRight) maxRight = r.right;
  }

  if (
    clientY < minTop - rowTopMargin ||
    clientY > maxBottom + rowBottomMargin ||
    clientX < minLeft - maxSnapDist ||
    clientX > maxRight + maxSnapDist
  ) {
    return null;
  }

  let bestSnapIdx: number | null = null;
  let bestSnapDistSq = maxSnapDist * maxSnapDist;
  for (const r of slotRects) {
    if (boardOccupancy[r.index] !== null) continue;
    const cx = (r.left + r.right) * 0.5;
    const cy = (r.top + r.bottom) * 0.5;
    const distSq = (clientX - cx) ** 2 + (clientY - cy) ** 2;
    if (distSq <= bestSnapDistSq) {
      bestSnapDistSq = distSq;
      bestSnapIdx = r.index;
    }
  }

  return bestSnapIdx;
}


