import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Eye,
  Filter,
  FlaskConical,
  Grid2x2,
  Layers,
  LayoutGrid,
  Lock,
  Minus,
  MoveHorizontal,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trash2,
  X,
} from 'lucide-react';
import type { BattleDeckEntry, BattleDecksState, CardData, CardType, ElementType, HeroFieldConfig, RarityTier } from '../types/game';
import {
  MAX_BATTLE_DECK_COPIES,
  MAX_BATTLE_DECK_SIZE,
  MIN_EQUIPPABLE_BATTLE_DECK,
  createDefaultEnemyBattleDecks,
  getCardEvolutionInfo,
  getDeckCardStacks,
  getEvolutionPackCards,
  isEvolutionLockedTier,
  reorderDeckCardGroup,
  reorderDeckCardIds,
} from '../game/cardLogic';
import { DEFAULT_HERO_CONFIG, isCardHero, resolveHeroCommanderProfile } from '../game/heroLogic';
import {
  WHEEL_EFFECT_META,
  getCardWheelSlots,
  resolveSlotValue,
} from '../game/effectVisuals';
import { FantasyArt } from './FantasyArt';
import { BattleCardTile } from './BattleCardTile';
import { GameCard } from './GameCard';
import { ElementEmblem } from './PowerSocketIcon';
import { AttackStatIcon, HealthStatIcon } from './StatIcon';
import { soundEngine } from '../audio/soundEngine';
import { enterFullscreenOnPlay } from '../utils/fullscreen';
import { getCardStyleSpec } from '../game/cardForgeStyles';
import {
  loadPersistedDeckBuilderTab,
  savePersistedDeckBuilderTab,
} from '../game/uiStatePersistence';
import { useDragToSlide } from '../utils/useDragToSlide';

export interface CampaignDeckBuilderMode {
  maxDeckSize: number;
  minDeckSize?: number;
  unlockedCardIds?: string[];
  pendingRewardCardIds?: string[];
  stageNumber?: number;
  stageTitle?: string;
  stageConfiguredHeroId?: string | null;
  stageConfiguredCards?: string[];
  onClaimRewardCard?: (cardId: string, addToDeck: boolean) => void;
  onClaimAllRewards?: (addToDeck: boolean) => void;
  onRemoveCardFromPool?: (cardId: string) => void;
  onResetPoolFresh?: () => void;
  onEnterCampaignMission?: (state: BattleDecksState) => void;
}

interface BattleDeckBuilderViewProps {
  cards: CardData[];
  cachedArtMap: Record<string, string>;
  battleDecks: BattleDecksState;
  heroConfig?: HeroFieldConfig;
  campaignMode?: CampaignDeckBuilderMode;
  onPersist: (state: BattleDecksState) => void;
  onBack: () => void;
  onEnterBattle: (state: BattleDecksState) => void;
}

const RARITY_OPTIONS: ('ALL' | RarityTier)[] = ['ALL', 'COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'];
const ALL_LEVELS = [1, 2, 3, 4, 5, 6] as const;
const MAX_SAVED_DECKS = 12;
type DeckSortBy = 'default' | 'power-asc' | 'attack-desc' | 'health-desc' | 'level-asc';
type VaultViewMode = 'slide' | 'grid' | 'families';
type DeckGestureMode = 'slide' | 'reorder';
type CardDensity = 'S' | 'M' | 'L';

function getCardLevelNumber(card: CardData): number {
  const info = getCardEvolutionInfo(card);
  if (!info) return 1;
  return Math.min(6, Math.max(1, info.level));
}

function getCardFamilyTitle(cardsInFamily: CardData[]): string {
  const first = cardsInFamily[0];
  if (!first) return 'CHARACTER';
  return first.name.replace(/\s+LVL\s*\d+$/i, '').trim() || first.name;
}

function elementChipLabel(element: ElementType): string {
  switch (element) {
    case 'POISON / DARK':
      return 'Poison/Dark';
    case 'LIGHTNING':
      return 'Lightning';
    default:
      return element.charAt(0) + element.slice(1).toLowerCase();
  }
}

const inputClass =
  'bg-[#141110] border border-[#5b472f] rounded px-2 py-1.5 text-xs text-[#f3ead8] placeholder:text-[#7a6c58] focus:outline-none focus:border-amber-400/80';
const labelClass = 'block text-[8.5px] font-display font-bold tracking-[0.14em] text-[#b8aa93] mb-1';

interface DeckVaultCardTileProps {
  card: CardData;
  cachedArtMap: Record<string, string>;
  count: number;
  isLead: boolean;
  heroEligible: boolean;
  lvl: number;
  rawEvoLocked: boolean;
  evoLocked: boolean;
  evoPackLength: number;
  canAdd: boolean;
  isDeckFull: boolean;
  testMode: boolean;
  densityTileScale: number;
  isHighlighted?: boolean;
  tileRef?: (el: HTMLElement | null) => void;
  onAddCopy: (card: CardData) => void;
  onAddMaxCopies: (card: CardData) => void;
  onRemoveCopy: (cardId: string) => void;
  onSetLead: (card: CardData) => void;
  onOpenLevelPreview: (card: CardData) => void;
  onLocateInDeck: (card: CardData) => void;
  onHoverStart: (card: CardData, el: HTMLElement) => void;
  onHoverEnd: () => void;
}

const DeckVaultCardTile = memo<DeckVaultCardTileProps>(({
  card,
  cachedArtMap,
  count,
  isLead,
  heroEligible,
  lvl,
  rawEvoLocked,
  evoLocked,
  evoPackLength,
  canAdd,
  isDeckFull,
  testMode,
  densityTileScale,
  isHighlighted = false,
  tileRef,
  onAddCopy,
  onAddMaxCopies,
  onRemoveCopy,
  onSetLead,
  onOpenLevelPreview,
  onLocateInDeck,
  onHoverStart,
  onHoverEnd,
}) => {
  const hasEvoPack = evoPackLength > 1;
  return (
    <div
      ref={tileRef}
      data-pool-card-id={card.id}
      onMouseDown={(e) => {
        if (e.button === 1) {
          e.preventDefault();
          e.stopPropagation();
          onLocateInDeck(card);
        }
      }}
      onAuxClick={(e) => {
        if (e.button === 1) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      className={`flex flex-col items-center gap-1.5 rounded-xl transition-all duration-200 ${
        isHighlighted
          ? 'ring-4 ring-amber-300 shadow-[0_0_28px_rgba(251,191,36,0.95)] scale-[1.04] bg-amber-500/15 animate-pulse p-1 -m-1 z-20'
          : ''
      }`}
    >
      <div
        className={`relative flex justify-center rounded-[11px] transition-transform duration-150 ${
          isLead
            ? 'ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.55)]'
            : evoLocked
              ? 'opacity-65 saturate-[0.75]'
              : testMode && rawEvoLocked
                ? 'ring-1 ring-cyan-400/70 shadow-[0_0_12px_rgba(34,211,238,0.28)]'
                : ''
        }`}
      >
        <BattleCardTile
          card={card}
          cachedArtMap={cachedArtMap}
          variant="hand"
          cardScale={densityTileScale}
          isSelected={false}
          ariaLabel={
            evoLocked
              ? `${card.name} — Evolution Tier locked (enable Test Mode or add LVL 1)`
              : `Add ${card.name} to battle deck (${card.power} power, ${card.attack} attack, ${card.health} health)`
          }
          onClick={() => onAddCopy(card)}
          onContextMenu={(e) => {
            e.preventDefault();
            onRemoveCopy(card.id);
          }}
          onHoverStart={(el) => onHoverStart(card, el)}
          onHoverEnd={onHoverEnd}
        />
        {/* Level, Hero, or Lead indicator */}
        <div className="pointer-events-none absolute -top-1.5 -left-1.5 z-10 flex items-center gap-1">
          {isLead ? (
            <span className="px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-300 text-[#241a0c] font-display text-[8px] font-black flex items-center gap-0.5 border border-amber-100 shadow-[0_2px_8px_rgba(0,0,0,0.8)] tracking-wider">
              <Crown className="w-2.5 h-2.5 fill-current" /> LEAD {lvl > 1 ? `L${lvl}` : ''}
            </span>
          ) : evoLocked ? (
            <span className="px-1.5 py-0.5 rounded-full bg-[#17131a]/95 border border-slate-400/70 text-slate-200 font-display text-[7.5px] font-extrabold flex items-center gap-0.5 shadow-md tracking-wider">
              <Lock className="w-2.5 h-2.5 text-amber-300" /> LVL {lvl}
            </span>
          ) : rawEvoLocked && testMode ? (
            <span className="px-1.5 py-0.5 rounded-full bg-cyan-950/95 border border-cyan-400/80 text-cyan-200 font-display text-[7.5px] font-extrabold flex items-center gap-0.5 shadow-md tracking-wider">
              <FlaskConical className="w-2.5 h-2.5 text-cyan-300" /> LVL {lvl}
            </span>
          ) : hasEvoPack ? (
            <span className="px-1.5 py-0.5 rounded-full bg-[#102133]/95 border border-sky-400/80 text-sky-200 font-display text-[7.5px] font-extrabold flex items-center gap-0.5 shadow-md tracking-wider">
              <Layers className="w-2.5 h-2.5 text-sky-300" /> L1→{evoPackLength}
            </span>
          ) : card.cardType === 'spell' ? (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-950/95 border border-emerald-400/80 text-emerald-200 font-display text-[7px] font-black shadow-md tracking-wider">
              SPELL
            </span>
          ) : null}
          {heroEligible && !isLead && (
            <span className="px-1.5 py-0.5 rounded-full bg-[#2a1d0b]/95 border border-amber-400/80 text-amber-200 font-display text-[7px] font-black shadow-md tracking-wider">
              HERO
            </span>
          )}
        </div>

        {/* In-deck count badge */}
        {count > 0 && (
          <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-10 min-w-5 h-5 px-1 rounded-full bg-amber-400 text-[#241a0c] font-display text-[10px] font-extrabold flex items-center justify-center border border-amber-200 shadow tabular-nums">
            ×{count}
          </span>
        )}

        {/* Set Lead Hero (designated Heroes only) */}
        <button
          type="button"
          disabled={evoLocked || !heroEligible}
          onClick={(e) => {
            e.stopPropagation();
            onSetLead(card);
          }}
          aria-label={
            heroEligible
              ? `Set ${card.name} as Lead Hero`
              : `${card.name} is a Non-Hero unit (Deck only)`
          }
          title={
            !heroEligible
              ? `${card.name} is a Non-Hero unit — only designated Heroes can lead Slot 5 (manage in Libraries → Heroes)`
              : evoLocked
                ? 'Evolution tiers (LVL 2–6) locked — click ENABLE TEST to test directly'
                : isLead
                  ? 'Current Lead Hero'
                  : 'Set as Lead Hero'
          }
          className={`absolute -bottom-1.5 -right-1.5 z-10 w-6 h-6 rounded-full flex items-center justify-center border shadow transition-colors ${
            !heroEligible
              ? 'bg-black/55 border-[#3f3529] text-[#5e5446] opacity-40 cursor-not-allowed'
              : evoLocked
                ? 'bg-black/65 border-slate-600/60 text-slate-500 cursor-not-allowed'
                : isLead
                  ? 'bg-amber-400 border-amber-200 text-[#241a0c] ring-2 ring-amber-300/80 shadow-[0_0_12px_rgba(251,191,36,0.8)] cursor-pointer'
                  : 'bg-black/75 border-amber-400/60 text-amber-300 hover:bg-amber-400 hover:text-[#241a0c] cursor-pointer'
          }`}
        >
          <Crown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Inline card quick tools */}
      <div className="flex items-center gap-1 rounded-md border border-[#3a2d1f] bg-[#13100e]/95 px-1 py-0.5 shadow-sm">
        <button
          type="button"
          disabled={count === 0}
          onClick={() => onRemoveCopy(card.id)}
          title="Remove 1 copy"
          aria-label={`Remove 1 copy of ${card.name}`}
          className="w-5 h-5 rounded flex items-center justify-center text-[#d2c4ab] hover:bg-rose-900/50 hover:text-rose-200 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          <Minus className="w-2.5 h-2.5" />
        </button>
        <button
          type="button"
          disabled={!canAdd && evoLocked}
          onClick={() => onAddCopy(card)}
          title={evoLocked ? 'Enable Test Mode to add LVL 2–6' : 'Add 1 copy'}
          aria-label={`Add 1 copy of ${card.name}`}
          className={`px-1.5 h-5 rounded flex items-center justify-center font-display text-[9px] font-extrabold tabular-nums cursor-pointer ${
            evoLocked ? 'text-slate-500 hover:text-amber-200' : 'text-amber-200 hover:bg-amber-500/25'
          }`}
        >
          {count > 0 ? `×${count}` : <Plus className="w-2.5 h-2.5" />}
        </button>
        <button
          type="button"
          disabled={evoLocked || count >= MAX_BATTLE_DECK_COPIES || isDeckFull}
          onClick={() => onAddMaxCopies(card)}
          title={`Add max copies (up to ${MAX_BATTLE_DECK_COPIES}×)`}
          className="px-1 h-5 rounded text-[8px] font-display font-bold tracking-wider text-emerald-300 hover:bg-emerald-900/40 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
        >
          MAX
        </button>
        <button
          type="button"
          onClick={() => onOpenLevelPreview(card)}
          title="Preview all evolution levels (LVL 1–6)"
          aria-label={`Preview levels for ${card.name}`}
          className="px-1.5 h-5 rounded border border-sky-500/40 bg-sky-950/40 hover:bg-sky-800/50 text-[8px] font-display font-bold tracking-wider text-sky-200 inline-flex items-center gap-0.5 cursor-pointer"
        >
          <Eye className="w-2.5 h-2.5" />
          LVLS
        </button>
      </div>
    </div>
  );
});

DeckVaultCardTile.displayName = 'DeckVaultCardTile';

export const BattleDeckBuilderView: React.FC<BattleDeckBuilderViewProps> = ({
  cards,
  cachedArtMap,
  battleDecks,
  heroConfig = DEFAULT_HERO_CONFIG,
  campaignMode,
  onPersist,
  onBack,
  onEnterBattle,
}) => {
  const initialEnemyFallback = useMemo(
    () =>
      battleDecks.enemyDecks && battleDecks.enemyDecks.length > 0
        ? {
            enemyDecks: battleDecks.enemyDecks,
            enemyEquippedIndex: battleDecks.enemyEquippedIndex ?? 0,
          }
        : createDefaultEnemyBattleDecks(cards, battleDecks.decks[battleDecks.equippedIndex]?.leadHeroId),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const effectiveMaxDeckSize = campaignMode ? campaignMode.maxDeckSize : MAX_BATTLE_DECK_SIZE;
  const effectiveMinDeckSize = campaignMode ? (campaignMode.minDeckSize ?? 0) : MIN_EQUIPPABLE_BATTLE_DECK;

  const [teamMode, setTeamMode] = useState<'player' | 'enemy'>(() =>
    campaignMode ? 'player' : loadPersistedDeckBuilderTab()
  );
  // Remember the army tab so a reload reopens Deck Builder on the same side.
  useEffect(() => {
    if (!campaignMode) savePersistedDeckBuilderTab(teamMode);
  }, [teamMode, campaignMode]);
  const [playerDecks, setPlayerDecks] = useState<BattleDeckEntry[]>(battleDecks.decks);
  const [playerEquippedIdx, setPlayerEquippedIdx] = useState<number>(battleDecks.equippedIndex);
  const [playerActiveIdx, setPlayerActiveIdx] = useState<number>(battleDecks.equippedIndex);

  const [enemyDecks, setEnemyDecks] = useState<BattleDeckEntry[]>(initialEnemyFallback.enemyDecks);
  const [enemyEquippedIdx, setEnemyEquippedIdx] = useState<number>(
    initialEnemyFallback.enemyEquippedIndex
  );
  const [enemyActiveIdx, setEnemyActiveIdx] = useState<number>(
    initialEnemyFallback.enemyEquippedIndex
  );

  const activeSide = campaignMode ? 'player' : teamMode;
  const decks = activeSide === 'player' ? playerDecks : enemyDecks;
  const equippedIndex = activeSide === 'player' ? playerEquippedIdx : enemyEquippedIdx;
  const activeIdx = activeSide === 'player' ? playerActiveIdx : enemyActiveIdx;

  const firstActive = battleDecks.decks[battleDecks.equippedIndex] ?? battleDecks.decks[0];
  // Initial draft follows the restored army tab (enemy tab shows the enemy equipped deck).
  const initialDraft =
    activeSide === 'enemy'
      ? (initialEnemyFallback.enemyDecks[initialEnemyFallback.enemyEquippedIndex] ??
        initialEnemyFallback.enemyDecks[0])
      : firstActive;
  const [draftName, setDraftName] = useState(
    initialDraft?.name ?? (campaignMode ? 'CAMPAIGN DECK 1' : 'NEW DECK')
  );
  const [leadHeroId, setLeadHeroId] = useState(
    initialDraft?.leadHeroId ?? (campaignMode ? '' : cards.find((c) => c.cardType !== 'spell')?.id ?? '')
  );
  const [deckIds, setDeckIds] = useState<string[]>(initialDraft?.cardIds ?? []);
  const [testMode, setTestMode] = useState<boolean>(Boolean(initialDraft?.testMode));
  const [notice, setNotice] = useState<string | null>(null);

  // Filters, level toggles, layouts & preview modal
  const [search, setSearch] = useState('');
  const [cardTypeFilter, setCardTypeFilter] = useState<'ALL' | CardType>('ALL');
  const [elementFilter, setElementFilter] = useState<'ALL' | ElementType>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | RarityTier>('ALL');
  const [sortBy, setSortBy] = useState<DeckSortBy>('default');
  const [powerMin, setPowerMin] = useState('0');
  const [powerMax, setPowerMax] = useState('100');
  const [attackMin, setAttackMin] = useState('0');
  const [attackMax, setAttackMax] = useState('1000');
  const [showEffectText, setShowEffectText] = useState(true);
  const [enabledLevels, setEnabledLevels] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
    6: true,
  });
  const [viewMode, setViewMode] = useState<VaultViewMode>(() => (campaignMode ? 'slide' : 'grid'));
  const [deckGestureMode, setDeckGestureMode] = useState<DeckGestureMode>('slide');
  const [cardDensity, setCardDensity] = useState<CardDensity>('M');
  const [inDeckOnly, setInDeckOnly] = useState(false);
  const [heroesOnly, setHeroesOnly] = useState(false);
  const [levelPreview, setLevelPreview] = useState<{ title: string; cards: CardData[] } | null>(null);

  const [deckTrayMode, setDeckTrayMode] = useState<'order' | 'stacks'>('order');
  const [deckDrag, setDeckDrag] = useState<{
    mode: 'order' | 'stacks';
    fromIndex: number;
    insertIndex: number;
    card: CardData;
    count: number;
  } | null>(null);
  const deckDragRef = useRef(deckDrag);
  deckDragRef.current = deckDrag;
  const dragGhostRef = useRef<HTMLDivElement | null>(null);
  const dragGhostLabelRef = useRef<HTMLSpanElement | null>(null);
  const deckIdsRef = useRef(deckIds);
  deckIdsRef.current = deckIds;
  const deckStripRef = useRef<HTMLDivElement | null>(null);
  const deckItemRefs = useRef<(HTMLElement | null)[]>([]);
  const poolCardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const suppressNextDeckClickRef = useRef(false);

  const [highlightedPoolCardId, setHighlightedPoolCardId] = useState<string | null>(null);
  const [highlightedDeckCardId, setHighlightedDeckCardId] = useState<string | null>(null);
  const [highlightedDeckSlotIdx, setHighlightedDeckSlotIdx] = useState<number | null>(null);
  const [highlightedLeadHero, setHighlightedLeadHero] = useState(false);
  const poolHighlightTimerRef = useRef<number | null>(null);
  const deckHighlightTimerRef = useRef<number | null>(null);
  const lastLocatedSlotRef = useRef<{ cardId: string; slotIdx: number } | null>(null);

  useEffect(() => {
    return () => {
      if (poolHighlightTimerRef.current !== null) window.clearTimeout(poolHighlightTimerRef.current);
      if (deckHighlightTimerRef.current !== null) window.clearTimeout(deckHighlightTimerRef.current);
    };
  }, []);

  // Hover inspect: the hovered card plus the anchor rect of the grid tile.
  const [inspect, setInspect] = useState<{ card: CardData; rect: DOMRect } | null>(null);
  const inspectRef = useRef(inspect);
  inspectRef.current = inspect;
  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const lastInspectWheelRef = useRef(0);
  const isInspectActive = Boolean(inspect);

  const shouldTranslateHoverWheel = useCallback((e: React.WheelEvent<HTMLDivElement>) => {
    if (e.shiftKey) return true;
    const currentInspect = inspectRef.current;
    if (!currentInspect) return true;
    const pack = getEvolutionPackCards(currentInspect.card, cardsRef.current);
    return pack.length <= 1;
  }, []);

  const poolSlide = useDragToSlide({
    enabled: viewMode === 'slide',
    shouldTranslateWheel: shouldTranslateHoverWheel,
    onDragStart: () => setInspect(null),
  });

  const deckStripSlide = useDragToSlide({
    enabled: true,
    shouldTranslateWheel: shouldTranslateHoverWheel,
    onDragStart: () => setInspect(null),
  });

  const attachDeckStripRef = useCallback(
    (node: HTMLDivElement | null) => {
      deckStripRef.current = node;
      deckStripSlide.setContainerRef(node);
    },
    [deckStripSlide.setContainerRef]
  );

  // While hovering any card with an Evolution Pack, vertical mouse-wheel scrolling steps through LVL 1–6.
  useEffect(() => {
    if (!isInspectActive) return;
    const handleWheel = (e: WheelEvent) => {
      if (e.shiftKey) return;
      const currentInspect = inspectRef.current;
      if (!currentInspect) return;
      const pack = getEvolutionPackCards(currentInspect.card, cardsRef.current);
      if (pack.length <= 1) return;

      // Preserve horizontal wheel/trackpad scrolling for the deck tray strip.
      if (Math.abs(e.deltaY) < 1 || Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;

      e.preventDefault();
      e.stopPropagation();

      const now = performance.now();
      if (now - lastInspectWheelRef.current < 65) return;
      lastInspectWheelRef.current = now;

      const step = e.deltaY > 0 ? 1 : -1;
      setInspect((prev) => {
        if (!prev) return null;
        const latestPack = getEvolutionPackCards(prev.card, cardsRef.current);
        if (latestPack.length <= 1) return prev;
        const idx = latestPack.findIndex((c) => c.id === prev.card.id);
        const baseIdx = idx >= 0 ? idx : 0;
        const nextIdx = (baseIdx + step + latestPack.length) % latestPack.length;
        const nextCard = latestPack[nextIdx];
        if (!nextCard || nextCard.id === prev.card.id) return prev;
        return { ...prev, card: nextCard };
      });
    };

    window.addEventListener('wheel', handleWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleWheel);
  }, [isInspectActive]);

  useEffect(() => {
    if (!levelPreview) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLevelPreview(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [levelPreview]);

  const elements = useMemo(() => {
    const seen: ElementType[] = [];
    for (const c of cards) if (!seen.includes(c.element)) seen.push(c.element);
    return seen;
  }, [cards]);

  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const deckCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const id of deckIds) map.set(id, (map.get(id) ?? 0) + 1);
    return map;
  }, [deckIds]);

  const deckCards = useMemo(
    () =>
      getDeckCardStacks(deckIds)
        .map((stack, stackIndex) => ({
          card: cardById.get(stack.id),
          count: stack.count,
          id: stack.id,
          firstIndex: stack.firstIndex,
          stackIndex,
        }))
        .filter(
          (
            row
          ): row is {
            card: CardData;
            count: number;
            id: string;
            firstIndex: number;
            stackIndex: number;
          } => Boolean(row.card)
        ),
    [deckIds, cardById]
  );

  const deckOrderCards = useMemo(
    () =>
      deckIds
        .map((id, slotIndex) => ({ card: cardById.get(id), id, slotIndex }))
        .filter((row): row is { card: CardData; id: string; slotIndex: number } => Boolean(row.card)),
    [deckIds, cardById]
  );

  const deckLevelCounts = useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const id of deckIds) {
      const c = cards.find((item) => item.id === id);
      if (!c) continue;
      const lvl = getCardLevelNumber(c);
      counts[lvl] = (counts[lvl] ?? 0) + 1;
    }
    return counts;
  }, [deckIds, cards]);

  const leadCard = cards.find((c) => c.id === leadHeroId);

  const unlockedCardSet = useMemo(
    () =>
      campaignMode?.unlockedCardIds
        ? new Set(campaignMode.unlockedCardIds)
        : null,
    [campaignMode?.unlockedCardIds]
  );

  // Any card explicitly inside the Campaign/Stage pool (including LVL 2–6 cards
  // authored in the Stage Editor) is unlocked and freely editable in Deck Edit.
  const isCardEvoLocked = useCallback(
    (card: CardData) => {
      if (testMode) return false;
      if (unlockedCardSet && unlockedCardSet.has(card.id)) return false;
      return isEvolutionLockedTier(card);
    },
    [testMode, unlockedCardSet]
  );

  const isCardVisibleInPool = useCallback(
    (card: CardData) => {
      if (!unlockedCardSet) return true;
      return (
        unlockedCardSet.has(card.id) ||
        card.id === leadHeroId ||
        (deckCounts.get(card.id) ?? 0) > 0
      );
    },
    [unlockedCardSet, leadHeroId, deckCounts]
  );

  const levelTotals = useMemo(() => {
    const counts: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const c of cards) {
      if (!isCardVisibleInPool(c)) continue;
      const lvl = getCardLevelNumber(c);
      counts[lvl] = (counts[lvl] ?? 0) + 1;
    }
    return counts;
  }, [cards, isCardVisibleInPool]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pMin = Number(powerMin) || 0;
    const pMax = powerMax === '' ? 100 : Number(powerMax) || 100;
    const aMin = Number(attackMin) || 0;
    const aMax = attackMax === '' ? 1000 : Number(attackMax) || 1000;
    const list = cards.filter((c) => {
      if (!isCardVisibleInPool(c)) return false;
      const lvl = getCardLevelNumber(c);
      const cType: CardType = c.cardType === 'spell' ? 'spell' : 'unit';
      if (cardTypeFilter !== 'ALL' && cType !== cardTypeFilter) return false;
      if (enabledLevels[lvl] === false) return false;
      if (heroesOnly && !isCardHero(c, heroConfig)) return false;
      if (inDeckOnly && (deckCounts.get(c.id) ?? 0) === 0 && c.id !== leadHeroId) return false;
      if (elementFilter !== 'ALL' && c.element !== elementFilter) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (c.power < pMin || c.power > pMax) return false;
      if (c.attack < aMin || c.attack > aMax) return false;
      if (
        q &&
        !`${c.name} ${c.spellSchool ?? ''} ${c.effectText} ${c.element} ${c.rarity} LVL ${lvl}`.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (sortBy === 'power-asc') {
      return [...list].sort((a, b) => a.power - b.power || b.attack - a.attack);
    }
    if (sortBy === 'attack-desc') {
      return [...list].sort((a, b) => b.attack - a.attack || a.power - b.power);
    }
    if (sortBy === 'health-desc') {
      return [...list].sort((a, b) => b.health - a.health || b.attack - a.attack);
    }
    if (sortBy === 'level-asc') {
      return [...list].sort(
        (a, b) => getCardLevelNumber(a) - getCardLevelNumber(b) || a.name.localeCompare(b.name)
      );
    }
    return list;
  }, [
    cards,
    isCardVisibleInPool,
    cardTypeFilter,
    enabledLevels,
    heroesOnly,
    heroConfig,
    inDeckOnly,
    deckCounts,
    leadHeroId,
    search,
    elementFilter,
    rarityFilter,
    sortBy,
    powerMin,
    powerMax,
    attackMin,
    attackMax,
  ]);

  const groupedFamilies = useMemo(() => {
    const groups = new Map<
      string,
      { familyId: string; title: string; cards: CardData[]; fullPack: CardData[] }
    >();
    for (const card of filteredCards) {
      const info = getCardEvolutionInfo(card);
      const familyId = info?.familyId ?? card.id;
      let existing = groups.get(familyId);
      if (!existing) {
        const rawPack = getEvolutionPackCards(card, cards).filter((c) =>
          isCardVisibleInPool(c)
        );
        const fullPack = rawPack.length > 0 ? rawPack : [card];
        existing = {
          familyId,
          title: getCardFamilyTitle(fullPack),
          cards: [],
          fullPack,
        };
        groups.set(familyId, existing);
      }
      existing.cards.push(card);
    }
    return Array.from(groups.values()).map((g) => ({
      ...g,
      cards: [...g.cards].sort((a, b) => getCardLevelNumber(a) - getCardLevelNumber(b)),
    }));
  }, [filteredCards, cards, isCardVisibleInPool]);

  const allLevelsEnabled = ALL_LEVELS.every((lvl) => enabledLevels[lvl] !== false);
  const onlyLvl1Enabled =
    enabledLevels[1] !== false && ALL_LEVELS.slice(1).every((lvl) => enabledLevels[lvl] === false);
  const onlyEvo26Enabled =
    enabledLevels[1] === false && ALL_LEVELS.slice(1).every((lvl) => enabledLevels[lvl] !== false);

  const hasActiveFilters =
    search.trim() !== '' ||
    cardTypeFilter !== 'ALL' ||
    elementFilter !== 'ALL' ||
    rarityFilter !== 'ALL' ||
    sortBy !== 'default' ||
    powerMin !== '0' ||
    powerMax !== '100' ||
    attackMin !== '0' ||
    attackMax !== '1000' ||
    !allLevelsEnabled ||
    inDeckOnly ||
    heroesOnly;

  const clearFilters = () => {
    soundEngine.playClick();
    setSearch('');
    setCardTypeFilter('ALL');
    setElementFilter('ALL');
    setRarityFilter('ALL');
    setSortBy('default');
    setPowerMin('0');
    setPowerMax('100');
    setAttackMin('0');
    setAttackMax('1000');
    setEnabledLevels({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true });
    setInDeckOnly(false);
    setHeroesOnly(false);
  };

  const toggleLevel = (lvl: number) => {
    soundEngine.playClick();
    setEnabledLevels((prev) => ({ ...prev, [lvl]: prev[lvl] === false }));
  };

  const applyLevelPreset = (preset: 'all' | 'lvl1' | 'evo26') => {
    soundEngine.playClick();
    if (preset === 'all') {
      setEnabledLevels({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true });
    } else if (preset === 'lvl1') {
      setEnabledLevels({ 1: true, 2: false, 3: false, 4: false, 5: false, 6: false });
    } else {
      setEnabledLevels({ 1: false, 2: true, 3: true, 4: true, 5: true, 6: true });
    }
  };

  // Mana curve & element breakdown
  const manaCurve = useMemo(() => {
    const buckets = Array.from({ length: 10 }, () => 0);
    for (const id of deckIds) {
      const card = cards.find((c) => c.id === id);
      if (!card) continue;
      buckets[Math.min(9, Math.max(0, Math.floor(card.power / 10)))]++;
    }
    return buckets;
  }, [deckIds, cards]);
  const manaMax = Math.max(1, ...manaCurve);
  const avgPower =
    deckIds.length > 0
      ? Math.round(
          deckIds.reduce((sum, id) => sum + (cards.find((c) => c.id === id)?.power ?? 0), 0) /
            deckIds.length
        )
      : 0;
  const topElements = useMemo(() => {
    const counts = new Map<ElementType, number>();
    for (const id of deckIds) {
      const c = cards.find((card) => card.id === id);
      if (!c) continue;
      counts.set(c.element, (counts.get(c.element) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }, [deckIds, cards]);

  const buildCombinedState = (overrides?: {
    nextPlayerDecks?: BattleDeckEntry[];
    nextPlayerEquippedIdx?: number;
    nextEnemyDecks?: BattleDeckEntry[];
    nextEnemyEquippedIdx?: number;
  }): BattleDecksState => ({
    decks: overrides?.nextPlayerDecks ?? playerDecks,
    equippedIndex: overrides?.nextPlayerEquippedIdx ?? playerEquippedIdx,
    enemyDecks: overrides?.nextEnemyDecks ?? enemyDecks,
    enemyEquippedIndex: overrides?.nextEnemyEquippedIdx ?? enemyEquippedIdx,
  });

  const persistCurrentState = (nextState: BattleDecksState) => {
    setPlayerDecks(nextState.decks);
    setPlayerEquippedIdx(nextState.equippedIndex);
    if (nextState.enemyDecks) setEnemyDecks(nextState.enemyDecks);
    if (typeof nextState.enemyEquippedIndex === 'number') {
      setEnemyEquippedIdx(nextState.enemyEquippedIndex);
    }
    onPersist(nextState);
  };

  const makeDeckEntry = (
    name: string,
    lead: string,
    cardIds: string[],
    isTest: boolean
  ): BattleDeckEntry =>
    isTest
      ? { name, leadHeroId: lead, cardIds, testMode: true }
      : { name, leadHeroId: lead, cardIds };

  const handleToggleTestMode = () => {
    soundEngine.playClick();
    if (!testMode) {
      setTestMode(true);
      setNotice(
        'Test Mode ENABLED — you can now add any LVL 1–6 card directly to your deck or set it as Lead Hero!'
      );
      return;
    }

    // Disabling Test Mode: strip locked LVL 2–6 cards and demote LVL 2–6 Lead Hero back to LVL 1.
    const nextDeckIds = deckIds.filter((id) => {
      const card = cards.find((c) => c.id === id);
      return card ? !isEvolutionLockedTier(card) : false;
    });
    let nextLead = leadHeroId;
    const currentLead = cards.find((c) => c.id === leadHeroId);
    if (currentLead && isEvolutionLockedTier(currentLead)) {
      const info = getCardEvolutionInfo(currentLead);
      const lvl1 = info
        ? cards.find((c) => {
            const cInfo = getCardEvolutionInfo(c);
            return cInfo && cInfo.familyId === info.familyId && cInfo.level === 1;
          })
        : undefined;
      nextLead = lvl1?.id ?? cards.find((c) => !isEvolutionLockedTier(c))?.id ?? '';
    }
    const strippedCount = deckIds.length - nextDeckIds.length;
    setTestMode(false);
    setDeckIds(nextDeckIds);
    setLeadHeroId(nextLead);
    setNotice(
      strippedCount > 0 || nextLead !== leadHeroId
        ? `Test Mode disabled — removed ${strippedCount} LVL 2–6 card(s) and restored standard Evolution Pack rules.`
        : 'Test Mode disabled — standard Evolution Pack rules active.'
    );
  };

  const handleSwitchTeamMode = (nextMode: 'player' | 'enemy') => {
    if (nextMode === teamMode) return;
    soundEngine.playClick();
    // Stash active draft edits onto the outgoing side before switching
    const cleanName =
      draftName.trim().toUpperCase().slice(0, 24) ||
      (teamMode === 'player' ? `DECK ${activeIdx + 1}` : `ENEMY DECK ${activeIdx + 1}`);
    const updatedOutgoing = decks.map((d, i) =>
      i === activeIdx ? makeDeckEntry(cleanName, leadHeroId, deckIds, testMode) : d
    );
    const combined =
      teamMode === 'player'
        ? buildCombinedState({ nextPlayerDecks: updatedOutgoing })
        : buildCombinedState({ nextEnemyDecks: updatedOutgoing });
    persistCurrentState(combined);

    setTeamMode(nextMode);
    const targetDecks = nextMode === 'player' ? combined.decks : (combined.enemyDecks ?? enemyDecks);
    const targetIdx =
      nextMode === 'player'
        ? playerActiveIdx
        : Math.min(enemyActiveIdx, Math.max(0, targetDecks.length - 1));
    const targetDeck = targetDecks[targetIdx] ?? targetDecks[0];
    setDraftName(targetDeck?.name ?? (nextMode === 'player' ? 'DECK 1' : 'OBSIDIAN LEGION'));
    setLeadHeroId(targetDeck?.leadHeroId ?? cards[0]?.id ?? '');
    setDeckIds(targetDeck?.cardIds ?? []);
    setTestMode(Boolean(targetDeck?.testMode));
    setNotice(
      nextMode === 'enemy'
        ? `Switched to Enemy Army Editor — customize the opponent's Lead Hero & Battle Deck.`
        : `Switched to Player Army Editor.`
    );
  };

  const commitDraft = (equip: boolean, enterBattle: boolean): BattleDecksState | null => {
    const prefix = activeSide === 'player' ? (campaignMode ? 'CAMPAIGN DECK' : 'DECK') : 'ENEMY DECK';
    const name = draftName.trim().toUpperCase().slice(0, 24) || `${prefix} ${activeIdx + 1}`;
    if ((equip || enterBattle) && !leadHeroId) {
      setNotice('Choose a Hero from Libraries → Heroes before equipping this deck.');
      return null;
    }
    if (leadHeroId) {
      const candidateLead = cardById.get(leadHeroId);
      if (!candidateLead || !isCardHero(candidateLead, heroConfig)) {
        setNotice('Lead Hero must be one of the designated Heroes in Libraries → Heroes.');
        return null;
      }
    }
    if ((equip || enterBattle) && deckIds.length < effectiveMinDeckSize) {
      setNotice(
        `Battle decks need at least ${effectiveMinDeckSize} cards to equip (now ${deckIds.length}/${effectiveMaxDeckSize}).`
      );
      return null;
    }
    const nextSideDecks = decks.map((d, i) =>
      i === activeIdx ? makeDeckEntry(name, leadHeroId, deckIds, testMode) : d
    );
    const nextEquipped = equip || enterBattle ? activeIdx : equippedIndex;
    const next: BattleDecksState =
      activeSide === 'player'
        ? buildCombinedState({
            nextPlayerDecks: nextSideDecks,
            nextPlayerEquippedIdx: nextEquipped,
          })
        : buildCombinedState({
            nextEnemyDecks: nextSideDecks,
            nextEnemyEquippedIdx: nextEquipped,
          });

    persistCurrentState(next);
    setDraftName(name);
    if (enterBattle) {
      soundEngine.playVictory();
      enterFullscreenOnPlay();
      setNotice(`Equipped ${activeSide === 'enemy' ? 'Enemy ' : ''}"${name}" — entering battle!`);
      if (campaignMode?.onEnterCampaignMission) {
        campaignMode.onEnterCampaignMission(next);
      } else {
        onEnterBattle(next);
      }
    } else if (equip) {
      soundEngine.playVictory();
      setNotice(
        `Saved & equipped ${activeSide === 'enemy' ? 'Enemy ' : ''}"${name}" (${deckIds.length} cards${testMode ? ' · TEST MODE' : ''}).`
      );
    } else {
      soundEngine.playClick();
      setNotice(`Saved "${name}" (${deckIds.length} cards${testMode ? ' · TEST MODE' : ''}).`);
    }
    return next;
  };

  const handleReturn = () => {
    soundEngine.playClick();
    // In Campaign mode, automatically keep active deck edits persisted when returning fast.
    if (campaignMode) {
      const name =
        draftName.trim().toUpperCase().slice(0, 24) || `CAMPAIGN DECK ${activeIdx + 1}`;
      const candidateLead = leadHeroId ? cardById.get(leadHeroId) : undefined;
      const validHeroId = candidateLead && isCardHero(candidateLead, heroConfig) ? candidateLead.id : '';
      const nextSideDecks = decks.map((d, i) =>
        i === activeIdx ? makeDeckEntry(name, validHeroId, deckIds.slice(0, effectiveMaxDeckSize), testMode) : d
      );
      const nextEquipped =
        validHeroId && !decks[equippedIndex]?.leadHeroId ? activeIdx : equippedIndex;
      persistCurrentState(
        buildCombinedState({
          nextPlayerDecks: nextSideDecks,
          nextPlayerEquippedIdx: nextEquipped,
        })
      );
    }
    onBack();
  };

  const loadDeck = (idx: number) => {
    const deck = decks[idx];
    if (!deck) return;
    soundEngine.playClick();
    if (campaignMode) {
      // Preserve edits on the outgoing campaign deck slot before switching
      const cleanName = draftName.trim().toUpperCase().slice(0, 24) || `CAMPAIGN DECK ${activeIdx + 1}`;
      const nextSideDecks = decks.map((d, i) =>
        i === activeIdx ? makeDeckEntry(cleanName, leadHeroId, deckIds.slice(0, effectiveMaxDeckSize), testMode) : d
      );
      persistCurrentState(buildCombinedState({ nextPlayerDecks: nextSideDecks }));
    }
    if (activeSide === 'player') setPlayerActiveIdx(idx);
    else setEnemyActiveIdx(idx);
    setDraftName(deck.name);
    setLeadHeroId(deck.leadHeroId);
    setDeckIds(deck.cardIds);
    setTestMode(Boolean(deck.testMode));
    setNotice(`Loaded ${activeSide === 'enemy' ? 'Enemy ' : ''}deck "${deck.name}".`);
  };

  const createNewDeck = () => {
    if (decks.length >= MAX_SAVED_DECKS) {
      setNotice(`Deck vault is full (${MAX_SAVED_DECKS} decks max).`);
      return;
    }
    soundEngine.playClick();
    // Stash current draft on the current slot before creating a new deck
    const stashedName =
      draftName.trim().toUpperCase().slice(0, 24) ||
      `${campaignMode ? 'CAMPAIGN DECK' : activeSide === 'enemy' ? 'ENEMY DECK' : 'DECK'} ${activeIdx + 1}`;
    const stashedDecks = decks.map((d, i) =>
      i === activeIdx ? makeDeckEntry(stashedName, leadHeroId, deckIds, testMode) : d
    );

    const fallbackLead =
      activeSide === 'enemy'
        ? cards.find((c) => (c.id === 'card-malakor-lvl1' || c.id === 'card-crimsonhorn-lvl1') && isCardHero(c, heroConfig))?.id ??
          cards.find((c) => isCardHero(c, heroConfig) && !isEvolutionLockedTier(c))?.id ??
          cards.find((c) => isCardHero(c, heroConfig))?.id ??
          cards.find((c) => c.cardType !== 'spell')?.id ??
          ''
        : cards.find((c) => c.id === 'card-terrabane-lvl1' && isCardHero(c, heroConfig))?.id ??
          cards.find((c) => isCardHero(c, heroConfig) && !isEvolutionLockedTier(c))?.id ??
          cards.find((c) => isCardHero(c, heroConfig))?.id ??
          (campaignMode ? '' : cards.find((c) => c.cardType !== 'spell')?.id ?? '');
    const entry: BattleDeckEntry = makeDeckEntry(
      `${activeSide === 'enemy' ? 'ENEMY LEGION' : campaignMode ? 'CAMPAIGN DECK' : 'NEW DECK'} ${stashedDecks.length + 1}`,
      fallbackLead,
      [],
      testMode
    );
    const nextSideDecks = [...stashedDecks, entry];
    const nextState =
      activeSide === 'player'
        ? buildCombinedState({ nextPlayerDecks: nextSideDecks })
        : buildCombinedState({ nextEnemyDecks: nextSideDecks });
    persistCurrentState(nextState);
    const newIdx = nextSideDecks.length - 1;
    if (activeSide === 'player') setPlayerActiveIdx(newIdx);
    else setEnemyActiveIdx(newIdx);
    setDraftName(entry.name);
    setLeadHeroId(entry.leadHeroId);
    setDeckIds([]);
    setTestMode(Boolean(entry.testMode));
    setNotice(`New empty ${activeSide === 'enemy' ? 'enemy ' : ''}deck created — choose a Hero & add cards, then Save Deck.`);
  };

  const duplicateCurrentDeck = () => {
    if (decks.length >= MAX_SAVED_DECKS) {
      setNotice(`Deck vault is full (${MAX_SAVED_DECKS} decks max).`);
      return;
    }
    soundEngine.playClick();
    const copyName = `${draftName.trim().toUpperCase().slice(0, 18) || 'DECK'} COPY`;
    const entry = makeDeckEntry(copyName, leadHeroId, [...deckIds], testMode);
    const nextSideDecks = [...decks, entry];
    const nextState =
      activeSide === 'player'
        ? buildCombinedState({ nextPlayerDecks: nextSideDecks })
        : buildCombinedState({ nextEnemyDecks: nextSideDecks });
    persistCurrentState(nextState);
    const newIdx = nextSideDecks.length - 1;
    if (activeSide === 'player') setPlayerActiveIdx(newIdx);
    else setEnemyActiveIdx(newIdx);
    setDraftName(entry.name);
    setTestMode(Boolean(entry.testMode));
    setNotice(`Duplicated "${copyName}".`);
  };

  const deleteCurrentDeck = () => {
    if (decks.length <= 1) {
      setNotice('Keep at least one deck in this army vault.');
      return;
    }
    soundEngine.playClick();
    const removedName = decks[activeIdx]?.name ?? 'Deck';
    const nextSideDecks = decks.filter((_, i) => i !== activeIdx);
    const nextEquipped =
      equippedIndex === activeIdx
        ? 0
        : equippedIndex > activeIdx
        ? equippedIndex - 1
        : equippedIndex;
    const nextActive = Math.min(activeIdx, nextSideDecks.length - 1);
    const nextState =
      activeSide === 'player'
        ? buildCombinedState({
            nextPlayerDecks: nextSideDecks,
            nextPlayerEquippedIdx: nextEquipped,
          })
        : buildCombinedState({
            nextEnemyDecks: nextSideDecks,
            nextEnemyEquippedIdx: nextEquipped,
          });
    persistCurrentState(nextState);
    if (activeSide === 'player') setPlayerActiveIdx(nextActive);
    else setEnemyActiveIdx(nextActive);
    const loaded = nextSideDecks[nextActive];
    setDraftName(loaded.name);
    setLeadHeroId(loaded.leadHeroId);
    setDeckIds(loaded.cardIds);
    setTestMode(Boolean(loaded.testMode));
    setNotice(`Deleted "${removedName}".`);
  };

  const autoFillDeck = () => {
    const targetSize = Math.min(effectiveMaxDeckSize, Math.max(Math.min(25, effectiveMaxDeckSize), deckIds.length + 10));
    if (deckIds.length >= effectiveMaxDeckSize) {
      setNotice(`Deck is already at full capacity (${effectiveMaxDeckSize} cards).`);
      return;
    }
    const basePool = filteredCards.length > 0 ? filteredCards : cards;
    const candidatePool = basePool.filter(
      (c) => !isCardEvoLocked(c) && c.id !== leadHeroId
    );
    if (candidatePool.length === 0) {
      setNotice(
        testMode
          ? 'No matching cards found for Auto-Fill.'
          : 'Enable LVL 1 or turn on ENABLE TEST to Auto-Fill with higher-level cards.'
      );
      return;
    }

    const nextIds = [...deckIds];
    const counts = new Map<string, number>();
    for (const id of nextIds) counts.set(id, (counts.get(id) ?? 0) + 1);

    let added = 0;
    for (let round = 0; round < MAX_BATTLE_DECK_COPIES && nextIds.length < targetSize; round++) {
      for (const c of candidatePool) {
        if (nextIds.length >= targetSize) break;
        const cur = counts.get(c.id) ?? 0;
        if (cur >= MAX_BATTLE_DECK_COPIES) continue;
        nextIds.push(c.id);
        counts.set(c.id, cur + 1);
        added++;
      }
    }
    soundEngine.playClick();
    setDeckIds(nextIds);
    setNotice(
      added > 0
        ? `Auto-filled +${added} cards (${nextIds.length}/${effectiveMaxDeckSize}).`
        : `All matching cards are already at max copies (${MAX_BATTLE_DECK_COPIES}×).`
    );
  };

  const addCopy = useCallback((card: CardData, forceAllow = false) => {
    const currentDeck = deckIdsRef.current;
    const curCount = currentDeck.reduce((acc, id) => (id === card.id ? acc + 1 : acc), 0);
    if (campaignMode && card.id === leadHeroId) {
      soundEngine.playClick();
      setNotice(`${card.name} is already set as your Campaign Lead Hero.`);
      return;
    }
    if (!forceAllow && isCardEvoLocked(card)) {
      soundEngine.playClick();
      setNotice(
        `${card.name} is an Evolution Tier (LVL 2–6). Add its LVL 1 card, or click ENABLE TEST to test any level directly!`
      );
      return;
    }
    if (curCount >= MAX_BATTLE_DECK_COPIES) {
      setNotice(`${card.name} is already at max copies (${MAX_BATTLE_DECK_COPIES}).`);
      return;
    }
    if (currentDeck.length >= effectiveMaxDeckSize) {
      setNotice(`Deck is full (${effectiveMaxDeckSize} cards max).`);
      return;
    }
    soundEngine.playClick();
    if (testMode && isEvolutionLockedTier(card)) {
      setNotice(`Added ${card.name} directly to deck (Test Mode).`);
    } else {
      const pack = getEvolutionPackCards(card, cardsRef.current);
      setNotice(
        pack.length > 1
          ? `Added ${card.name} + linked Evolution Pack (LVL 1 → LVL ${pack.length}) to deck.`
          : null
      );
    }
    setDeckIds((prev) => (prev.length >= effectiveMaxDeckSize ? prev : [...prev, card.id]));
  }, [campaignMode, effectiveMaxDeckSize, isCardEvoLocked, leadHeroId, testMode]);

  const addMaxCopies = useCallback((card: CardData) => {
    if (campaignMode && card.id === leadHeroId) {
      soundEngine.playClick();
      setNotice(`${card.name} is already set as your Campaign Lead Hero.`);
      return;
    }
    if (isCardEvoLocked(card)) {
      soundEngine.playClick();
      setNotice(
        `${card.name} is LVL 2–6. Click ENABLE TEST to add higher levels directly!`
      );
      return;
    }
    const currentDeck = deckIdsRef.current;
    const current = currentDeck.reduce((acc, id) => (id === card.id ? acc + 1 : acc), 0);
    const roomInCopyLimit = MAX_BATTLE_DECK_COPIES - current;
    const roomInDeck = effectiveMaxDeckSize - currentDeck.length;
    const toAdd = Math.max(0, Math.min(roomInCopyLimit, roomInDeck));
    if (toAdd <= 0) {
      setNotice(
        roomInCopyLimit <= 0
          ? `${card.name} is already at max copies (${MAX_BATTLE_DECK_COPIES}×).`
          : `Deck is full (${effectiveMaxDeckSize} cards max).`
      );
      return;
    }
    soundEngine.playClick();
    setDeckIds((prev) => [...prev, ...Array.from({ length: toAdd }, () => card.id)]);
    setNotice(`Added ${toAdd}× ${card.name} (now ${current + toAdd}× in deck).`);
  }, [campaignMode, effectiveMaxDeckSize, isCardEvoLocked, leadHeroId]);

  const removeCopy = useCallback((cardId: string) => {
    if (!deckIdsRef.current.includes(cardId)) return;
    soundEngine.playClick();
    setDeckIds((prev) => {
      const idx = prev.lastIndexOf(cardId);
      if (idx === -1) return prev;
      const next = [...prev];
      next.splice(idx, 1);
      return next;
    });
  }, []);

  const removeCopyAt = useCallback((slotIndex: number) => {
    if (slotIndex < 0 || slotIndex >= deckIdsRef.current.length) return;
    soundEngine.playClick();
    setDeckIds((prev) => {
      if (slotIndex < 0 || slotIndex >= prev.length) return prev;
      const next = [...prev];
      next.splice(slotIndex, 1);
      return next;
    });
  }, []);

  const beginDeckTrayDrag = (
    e: React.PointerEvent<HTMLElement>,
    payload: {
      mode: 'order' | 'stacks';
      fromIndex: number;
      card: CardData;
      count: number;
      itemCount: number;
    }
  ) => {
    if (e.button !== 0 || payload.itemCount <= 1) return;

    const startX = e.clientX;
    const startY = e.clientY;
    let lastX = e.clientX;
    let lastY = e.clientY;
    let started = false;
    let rafId = 0;
    let lastInsertIdx = payload.fromIndex;
    let itemMidpoints: number[] = [];

    const snapshotMidpoints = () => {
      const next: number[] = [];
      for (let i = 0; i < payload.itemCount; i++) {
        const el = deckItemRefs.current[i];
        if (!el) {
          next.push(Infinity);
          continue;
        }
        const rect = el.getBoundingClientRect();
        next.push(rect.left + rect.width / 2);
      }
      itemMidpoints = next;
    };

    const computeInsertIndexFast = (clientX: number): number => {
      for (let i = 0; i < itemMidpoints.length; i++) {
        if (clientX < itemMidpoints[i]) return i;
      }
      return payload.itemCount;
    };

    const formatTargetLabel = (insertIdx: number): string => {
      const targetIdx = insertIdx > payload.fromIndex ? insertIdx - 1 : insertIdx;
      const targetNum = targetIdx + 1;
      if (payload.mode === 'order') {
        return targetNum <= 5 ? `→ #${targetNum} START` : `→ #${targetNum}`;
      }
      return `→ STACK #${targetNum}`;
    };

    const updateGhostPositionAndInsert = (forceInsertSync = false) => {
      const ghost = dragGhostRef.current;
      if (ghost) {
        ghost.style.transform = `translate3d(${lastX}px, ${lastY}px, 0) translate(-50%, -62%) rotate(-2deg) scale(1.06)`;
      }
      const nextInsert = computeInsertIndexFast(lastX);
      if (nextInsert !== lastInsertIdx || forceInsertSync) {
        lastInsertIdx = nextInsert;
        if (dragGhostLabelRef.current) {
          dragGhostLabelRef.current.textContent = formatTargetLabel(nextInsert);
        }
        setDeckDrag((prev) =>
          prev
            ? prev.insertIndex === nextInsert
              ? prev
              : { ...prev, insertIndex: nextInsert }
            : {
                mode: payload.mode,
                fromIndex: payload.fromIndex,
                insertIndex: nextInsert,
                card: payload.card,
                count: payload.count,
              }
        );
      }
    };

    const runDragFrame = () => {
      if (!started) return;
      const strip = deckStripRef.current;
      if (strip) {
        const rect = strip.getBoundingClientRect();
        const edgeZone = Math.min(84, Math.max(40, rect.width * 0.14));
        let delta = 0;
        if (lastX < rect.left + edgeZone) {
          const ratio = Math.min(1, (rect.left + edgeZone - lastX) / edgeZone);
          delta = -Math.ceil(4 + ratio * 14);
        } else if (lastX > rect.right - edgeZone) {
          const ratio = Math.min(1, (lastX - (rect.right - edgeZone)) / edgeZone);
          delta = Math.ceil(4 + ratio * 14);
        }
        if (delta !== 0) {
          const prevScroll = strip.scrollLeft;
          strip.scrollLeft += delta;
          if (strip.scrollLeft !== prevScroll) {
            snapshotMidpoints();
          }
        }
      }
      updateGhostPositionAndInsert();
      rafId = window.requestAnimationFrame(runDragFrame);
    };

    const cleanup = () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('blur', onPointerCancel);
      window.removeEventListener('keydown', onKeyDown);
    };

    const finishDrag = (commit: boolean) => {
      cleanup();
      if (started) {
        window.setTimeout(() => {
          suppressNextDeckClickRef.current = false;
        }, 0);
        if (commit) {
          snapshotMidpoints();
          const finalInsert = computeInsertIndexFast(lastX);
          const currentIds = deckIdsRef.current;
          if (payload.mode === 'order') {
            const reordered = reorderDeckCardIds(currentIds, payload.fromIndex, finalInsert);
            if (reordered !== currentIds) {
              setDeckIds(reordered);
              soundEngine.playClick();
              const targetIdx = finalInsert > payload.fromIndex ? finalInsert - 1 : finalInsert;
              const drawSlot = targetIdx + 1;
              setNotice(
                `Moved ${payload.card.name} to Draw #${drawSlot}${drawSlot <= 5 ? ' (Opening Hand 1–5)' : ''}.`
              );
            }
          } else {
            const reordered = reorderDeckCardGroup(currentIds, payload.fromIndex, finalInsert);
            if (reordered !== currentIds) {
              setDeckIds(reordered);
              soundEngine.playClick();
              const targetIdx = finalInsert > payload.fromIndex ? finalInsert - 1 : finalInsert;
              setNotice(
                `Moved ${payload.card.name} (×${payload.count}) to Stack #${targetIdx + 1}.`
              );
            }
          }
        }
        setDeckDrag(null);
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      lastX = ev.clientX;
      lastY = ev.clientY;
      if (!started) {
        if (Math.hypot(lastX - startX, lastY - startY) < 6) return;
        started = true;
        suppressNextDeckClickRef.current = true;
        setInspect(null);
        snapshotMidpoints();
        const firstInsert = computeInsertIndexFast(lastX);
        lastInsertIdx = firstInsert;
        setDeckDrag({
          mode: payload.mode,
          fromIndex: payload.fromIndex,
          insertIndex: firstInsert,
          card: payload.card,
          count: payload.count,
        });
        window.requestAnimationFrame(() => updateGhostPositionAndInsert(true));
        rafId = window.requestAnimationFrame(runDragFrame);
      } else if (dragGhostRef.current) {
        dragGhostRef.current.style.transform = `translate3d(${lastX}px, ${lastY}px, 0) translate(-50%, -62%) rotate(-2deg) scale(1.06)`;
      }
    };

    const onPointerUp = () => finishDrag(true);
    const onPointerCancel = () => finishDrag(false);
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') finishDrag(false);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerCancel);
    window.addEventListener('blur', onPointerCancel);
    window.addEventListener('keydown', onKeyDown);
  };

  const setLead = useCallback((card: CardData, forceAllow = false) => {
    if (!isCardHero(card, heroConfig)) {
      soundEngine.playClick();
      setNotice(
        `${card.name} is a Non-Hero unit — only designated Heroes can lead Slot 5 (manage in Libraries → Heroes).`
      );
      return;
    }
    const isExplicitHeroCard =
      Array.isArray(heroConfig?.heroCardIds) && heroConfig.heroCardIds.includes(card.id);
    if (!forceAllow && !isExplicitHeroCard && isCardEvoLocked(card)) {
      soundEngine.playClick();
      setNotice(
        `${card.name} is LVL 2–6 — choose an assigned Hero level in Libraries → Heroes, or click ENABLE TEST to test any level as Lead!`
      );
      return;
    }
    soundEngine.playClick();
    setLeadHeroId(card.id);
    if (campaignMode) {
      // A hero sits in Slot 5 as commander/deck cover and is excluded from the 10-card draw deck.
      setDeckIds((prev) => prev.filter((id) => id !== card.id));
    }
    setNotice(
      `${card.name} set as ${activeSide === 'enemy' ? 'Enemy ' : ''}Lead Hero (Deck Cover & Slot 5)${testMode && isEvolutionLockedTier(card) ? ' [TEST MODE]' : ''}.`
    );
  }, [activeSide, campaignMode, heroConfig, isCardEvoLocked, testMode]);

  const sortDeckCards = () => {
    if (deckIds.length <= 1) return;
    soundEngine.playClick();
    const byId = new Map(cards.map((c) => [c.id, c]));
    const sorted = [...deckIds].sort((idA, idB) => {
      const a = byId.get(idA);
      const b = byId.get(idB);
      if (!a || !b) return idA.localeCompare(idB);
      return (
        a.power - b.power ||
        getCardLevelNumber(a) - getCardLevelNumber(b) ||
        a.name.localeCompare(b.name)
      );
    });
    setDeckIds(sorted);
    setNotice('Sorted deck cards by Power & Level.');
  };

  const openLevelPreview = useCallback((card: CardData) => {
    soundEngine.playClick();
    setInspect(null);
    const pack = getEvolutionPackCards(card, cardsRef.current);
    const list = pack.length > 0 ? pack : [card];
    setLevelPreview({
      title: getCardFamilyTitle(list),
      cards: list,
    });
  }, []);

  const triggerPoolHighlight = useCallback((cardId: string) => {
    if (poolHighlightTimerRef.current !== null) {
      window.clearTimeout(poolHighlightTimerRef.current);
    }
    setHighlightedPoolCardId(cardId);
    poolHighlightTimerRef.current = window.setTimeout(() => {
      setHighlightedPoolCardId(null);
      poolHighlightTimerRef.current = null;
    }, 2200);
  }, []);

  const triggerDeckHighlight = useCallback(
    (opts: { cardId?: string | null; slotIdx?: number | null; leadHero?: boolean }) => {
      if (deckHighlightTimerRef.current !== null) {
        window.clearTimeout(deckHighlightTimerRef.current);
      }
      setHighlightedDeckCardId(opts.cardId ?? null);
      setHighlightedDeckSlotIdx(typeof opts.slotIdx === 'number' ? opts.slotIdx : null);
      setHighlightedLeadHero(Boolean(opts.leadHero));
      deckHighlightTimerRef.current = window.setTimeout(() => {
        setHighlightedDeckCardId(null);
        setHighlightedDeckSlotIdx(null);
        setHighlightedLeadHero(false);
        deckHighlightTimerRef.current = null;
      }, 2200);
    },
    []
  );

  const scrollAndHighlightPoolCard = useCallback(
    (cardId: string) => {
      const el = poolCardRefs.current.get(cardId);
      if (!el) return;
      const scroller = poolSlide.containerRef.current;
      if (viewMode === 'slide' && scroller) {
        const scrollerRect = scroller.getBoundingClientRect();
        const elRect = el.getBoundingClientRect();
        const targetScrollLeft =
          scroller.scrollLeft + (elRect.left - scrollerRect.left) - (scrollerRect.width - elRect.width) / 2;
        scroller.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: 'smooth' });
        if (elRect.top < 78 || elRect.bottom > window.innerHeight - 190) {
          scroller.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } else {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
      }
      triggerPoolHighlight(cardId);
    },
    [poolSlide.containerRef, triggerPoolHighlight, viewMode]
  );

  const locateCardInPool = useCallback(
    (card: CardData) => {
      soundEngine.playClick();
      setInspect(null);
      const isVisibleNow = filteredCards.some((c) => c.id === card.id);
      if (!isVisibleNow) {
        setSearch('');
        setCardTypeFilter('ALL');
        setElementFilter('ALL');
        setRarityFilter('ALL');
        setPowerMin('0');
        setPowerMax('100');
        setAttackMin('0');
        setAttackMax('1000');
        setEnabledLevels({ 1: true, 2: true, 3: true, 4: true, 5: true, 6: true });
        setInDeckOnly(false);
        setHeroesOnly(false);
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => {
            scrollAndHighlightPoolCard(card.id);
          });
        });
      } else {
        scrollAndHighlightPoolCard(card.id);
      }
      setNotice(`Located ${card.name} in Card Pool.`);
    },
    [filteredCards, scrollAndHighlightPoolCard]
  );

  const locateCardInDeck = useCallback(
    (card: CardData) => {
      soundEngine.playClick();
      setInspect(null);

      const matchingSlots: number[] = [];
      for (let i = 0; i < deckIds.length; i++) {
        if (deckIds[i] === card.id) matchingSlots.push(i);
      }

      if (matchingSlots.length === 0) {
        if (card.id === leadHeroId) {
          triggerDeckHighlight({ leadHero: true });
          setNotice(`Located ${card.name} in Lead Hero Slot.`);
          return;
        }
        setNotice(`${card.name} is not in your active deck yet — left-click to add a copy.`);
        return;
      }

      if (deckTrayMode === 'order') {
        const last = lastLocatedSlotRef.current;
        let pickSlot = matchingSlots[0];
        if (last && last.cardId === card.id) {
          const nextIdx = matchingSlots.find((s) => s > last.slotIdx);
          pickSlot = nextIdx !== undefined ? nextIdx : matchingSlots[0];
        }
        lastLocatedSlotRef.current = { cardId: card.id, slotIdx: pickSlot };

        const targetEl = deckItemRefs.current[pickSlot];
        const strip = deckStripRef.current;
        if (strip && targetEl) {
          const stripRect = strip.getBoundingClientRect();
          const itemRect = targetEl.getBoundingClientRect();
          const targetScrollLeft =
            strip.scrollLeft + (itemRect.left - stripRect.left) - (stripRect.width - itemRect.width) / 2;
          strip.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: 'smooth' });
        }
        triggerDeckHighlight({
          cardId: card.id,
          slotIdx: pickSlot,
          leadHero: card.id === leadHeroId,
        });
        setNotice(
          `Located ${card.name} in Deck Cards (#${pickSlot + 1}${matchingSlots.length > 1 ? ` · ${matchingSlots.length}× in deck` : ''}).`
        );
      } else {
        const stackIdx = deckCards.findIndex((row) => row.id === card.id);
        const targetEl = stackIdx >= 0 ? deckItemRefs.current[stackIdx] : null;
        const strip = deckStripRef.current;
        if (strip && targetEl) {
          const stripRect = strip.getBoundingClientRect();
          const itemRect = targetEl.getBoundingClientRect();
          const targetScrollLeft =
            strip.scrollLeft + (itemRect.left - stripRect.left) - (stripRect.width - itemRect.width) / 2;
          strip.scrollTo({ left: Math.max(0, targetScrollLeft), behavior: 'smooth' });
        }
        triggerDeckHighlight({
          cardId: card.id,
          leadHero: card.id === leadHeroId,
        });
        setNotice(`Located ${card.name} in Deck Cards.`);
      }
    },
    [deckCards, deckIds, deckTrayMode, leadHeroId, triggerDeckHighlight]
  );

  const handleHoverStart = useCallback(
    (card: CardData, el: HTMLElement) => {
      if (!deckDragRef.current && !poolSlide.isSliding && !deckStripSlide.isSliding) {
        setInspect({ card, rect: el.getBoundingClientRect() });
      }
    },
    [deckStripSlide.isSliding, poolSlide.isSliding]
  );

  const handleHoverEnd = useCallback(() => {
    setInspect(null);
  }, []);

  // Refresh scroll bounds whenever pool cards, layout mode, or deck strip items change
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      poolSlide.refreshScrollBounds();
      deckStripSlide.refreshScrollBounds();
    });
    return () => window.cancelAnimationFrame(id);
  }, [
    filteredCards.length,
    viewMode,
    cardDensity,
    deckIds.length,
    deckTrayMode,
    poolSlide.refreshScrollBounds,
    deckStripSlide.refreshScrollBounds,
  ]);

  // Keep the inspect card fully on screen: prefer the tile's right side,
  // flip to the left near the edge, and clamp vertically above the footer tray.
  // For bottom deck tray cards, float the preview cleanly above the thumbnail.
  const inspectStyle = (rect: DOMRect, hasPack: boolean) => {
    const popW = 244;
    const popH = hasPack ? 426 : 344;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

    const isNearBottom = rect.bottom > vh - 210;

    let left: number;
    let top: number;

    if (isNearBottom) {
      // Float directly above the bottom card, centered if possible
      left = Math.max(12, Math.min(vw - popW - 12, rect.left + rect.width / 2 - popW / 2));
      top = Math.max(10, rect.top - popH - 14);
    } else {
      left = rect.right + 14;
      if (left + popW > vw - 10) left = rect.left - popW - 14;
      if (left < 10) left = Math.max(10, Math.min(vw - popW - 10, rect.left));
      const maxTop = vh > popH + 220 ? vh - popH - 196 : vh - popH - 12;
      top = Math.max(10, Math.min(rect.top - 16, maxTop));
    }

    return { left, top };
  };

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="min-h-[100dvh] w-full bg-[#0d1016] text-[#f3ead8] flex flex-col"
    >
      {/* Header — sticky top-0 so Return button is ALWAYS visible while scrolling */}
      <header
        className={`sticky top-0 z-40 border-b px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-3 shadow-[0_6px_20px_rgba(0,0,0,0.85)] ${
          activeSide === 'enemy'
            ? 'border-rose-500/50 bg-gradient-to-r from-[#1d1012] via-[#171112] to-[#1d1012]'
            : 'border-[#5b472f] bg-[#171311]'
        }`}
      >
        <button
          type="button"
          data-testid="deck-builder-return-btn"
          onClick={handleReturn}
          className="btn-bronze-stone px-3.5 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-display font-bold tracking-wider cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-amber-300" />
          {campaignMode ? 'RETURN TO CAMPAIGN' : 'RETURN'}
        </button>

        {/* Player Army vs Enemy Army Mode Switcher (hidden inside Campaign Mode) */}
        {!campaignMode && (
          <div
            role="group"
            aria-label="Army editor mode"
            className="inline-flex rounded-lg p-0.5 bg-[#0e0b0a] border border-[#5b472f] shrink-0"
          >
            <button
              type="button"
              data-testid="deck-mode-player"
              onClick={() => handleSwitchTeamMode('player')}
              className={`px-3 py-1.5 rounded-md font-display text-[11px] font-bold tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
                teamMode === 'player'
                  ? 'bg-gradient-to-b from-amber-500 to-amber-700 text-[#1b1105] shadow-[0_0_10px_rgba(245,158,11,0.45)]'
                  : 'text-[#b8aa93] hover:text-amber-200'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              PLAYER ARMY
            </button>
            <button
              type="button"
              data-testid="deck-mode-enemy"
              onClick={() => handleSwitchTeamMode('enemy')}
              className={`px-3 py-1.5 rounded-md font-display text-[11px] font-bold tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors ${
                teamMode === 'enemy'
                  ? 'bg-gradient-to-b from-rose-600 to-rose-900 text-rose-50 shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                  : 'text-[#b8aa93] hover:text-rose-200'
              }`}
            >
              <Skull className="w-3.5 h-3.5" />
              ENEMY ARMY
            </button>
          </div>
        )}

        <h1
          className={`flex-1 text-center font-display text-sm sm:text-lg font-extrabold tracking-[0.14em] truncate ${
            activeSide === 'enemy' ? 'text-rose-300' : 'text-[#f3cf88]'
          }`}
        >
          {campaignMode
            ? `CAMPAIGN DECK BUILDER · MAX ${effectiveMaxDeckSize} CARDS${campaignMode.stageNumber ? ` (STAGE ${campaignMode.stageNumber})` : ''}`
            : activeSide === 'enemy'
              ? 'ENEMY ARMY BUILDER - CUSTOMIZE AI OPPONENT'
              : 'BATTLE DECK BUILDER - FORGE YOUR ARMY'}
        </h1>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="deck-enable-test-btn"
            aria-pressed={testMode}
            onClick={handleToggleTestMode}
            title="Unlock LVL 2–6 cards so you can put any evolution level directly into your deck or Lead Hero slot to test in Battle"
            className={`px-3 py-1.5 rounded-lg font-display text-[11px] font-extrabold tracking-wider flex items-center gap-1.5 border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              testMode
                ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-[#041418] border-cyan-200 shadow-[0_0_16px_rgba(34,211,238,0.65)]'
                : 'bg-[#1a1512] border-cyan-500/45 text-cyan-200 hover:border-cyan-300 hover:bg-cyan-950/40'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5" />
            {testMode ? 'TEST MODE ON · ANY LVL' : 'ENABLE TEST'}
          </button>

          {campaignMode ? (
            <div className="hidden xl:flex items-center gap-2 text-[10px] font-display tracking-wider">
              <span className="px-2 py-1 rounded bg-[#110e0c] border border-amber-500/40 text-amber-200">
                DECK: {playerDecks[playerEquippedIdx]?.name ?? 'CAMPAIGN DECK 1'} · {deckIds.length}/{effectiveMaxDeckSize}
              </span>
            </div>
          ) : (
            <div className="hidden xl:flex items-center gap-2 text-[10px] font-display tracking-wider">
              <span className="px-2 py-1 rounded bg-[#110e0c] border border-amber-500/40 text-amber-200">
                YOURS: {playerDecks[playerEquippedIdx]?.name ?? 'DEFAULT'}
              </span>
              <span className="px-2 py-1 rounded bg-[#180d10] border border-rose-500/40 text-rose-200">
                ENEMY: {enemyDecks[enemyEquippedIdx]?.name ?? 'DEFAULT'}
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Campaign Unclaimed Stage Reward Cards Tray (e.g. Medusa earned from Stage 1) */}
      {campaignMode && (campaignMode.pendingRewardCardIds?.length ?? 0) > 0 && (
        <section
          data-testid="campaign-pending-rewards-banner"
          className="border-b-2 border-amber-500/70 bg-gradient-to-r from-[#24180b] via-[#2e1e0d] to-[#24180b] px-4 sm:px-6 py-3"
        >
          <div className="max-w-[1440px] mx-auto space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="font-display text-xs sm:text-sm font-extrabold tracking-wider text-amber-200">
                  STAGE REWARDS READY TO CLAIM ({campaignMode.pendingRewardCardIds!.length})
                </span>
                <span className="text-[11px] text-[#e0cca8] hidden sm:inline">
                  Claim to add reward cards to your pool &amp; upgrade your deck for the next stage.
                </span>
              </div>
              {campaignMode.pendingRewardCardIds!.length > 1 && campaignMode.onClaimAllRewards && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      campaignMode.onClaimAllRewards?.(false);
                      setNotice('Claimed all stage reward cards into your Campaign Pool.');
                    }}
                    className="px-2.5 py-1 rounded border border-amber-400/60 bg-[#1a130b] hover:border-amber-300 text-[10px] font-display font-bold tracking-wider text-amber-200 cursor-pointer"
                  >
                    Claim All to Pool
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ids = campaignMode.pendingRewardCardIds ?? [];
                      soundEngine.playClick();
                      campaignMode.onClaimAllRewards?.(true);
                      setDeckIds((prev) => {
                        const room = Math.max(0, effectiveMaxDeckSize - prev.length);
                        const addable = ids.filter((id) => id !== leadHeroId).slice(0, room);
                        return [...prev, ...addable];
                      });
                      setNotice('Claimed all reward cards and added them to your active deck.');
                    }}
                    className="btn-bronze-gold px-2.5 py-1 rounded text-[10px] font-display font-bold tracking-wider cursor-pointer"
                  >
                    Claim All &amp; Add to Deck
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-2.5">
              {campaignMode.pendingRewardCardIds!.map((cardId, idx) => {
                const rewardCard = cardById.get(cardId);
                if (!rewardCard) return null;
                const canAddToDeck =
                  cardId !== leadHeroId && deckIds.length < effectiveMaxDeckSize;
                return (
                  <div
                    key={`pending-reward-${cardId}-${idx}`}
                    data-testid={`pending-reward-card-${cardId}`}
                    className="flex items-center gap-3 rounded-lg border border-amber-400/75 bg-[#120d08]/95 px-3 py-2 shadow-[0_0_18px_rgba(245,158,11,0.25)]"
                  >
                    <div className="w-10 h-12 rounded overflow-hidden border border-amber-400/70 bg-[#0b0d12] shrink-0">
                      <FantasyArt
                        artKey={rewardCard.artKey}
                        customArtUrl={rewardCard.customArtUrl}
                        cachedArtMap={cachedArtMap}
                        alt={rewardCard.name}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-xs font-extrabold text-amber-100 truncate">
                        {rewardCard.name}
                      </div>
                      <div className="text-[10px] font-mono-nums text-[#cbbba0]">
                        PWR {rewardCard.power} · ATK {rewardCard.attack} · HP {rewardCard.health}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            campaignMode.onClaimRewardCard?.(cardId, false);
                            setNotice(`Claimed ${rewardCard.name} into your Campaign Pool!`);
                          }}
                          className="px-2 py-0.5 rounded border border-amber-400/60 bg-[#23190f] hover:border-amber-300 text-[9.5px] font-display font-bold tracking-wider text-amber-200 cursor-pointer"
                        >
                          Claim
                        </button>
                        <button
                          type="button"
                          disabled={!canAddToDeck}
                          onClick={() => {
                            soundEngine.playClick();
                            campaignMode.onClaimRewardCard?.(cardId, true);
                            if (canAddToDeck) {
                              setDeckIds((prev) =>
                                prev.length < effectiveMaxDeckSize ? [...prev, cardId] : prev
                              );
                            }
                            setNotice(`Claimed ${rewardCard.name} and added it to your active deck!`);
                          }}
                          className="px-2 py-0.5 rounded border border-emerald-400/75 bg-emerald-900/70 hover:bg-emerald-800/80 text-[9.5px] font-display font-bold tracking-wider text-emerald-100 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          + Claim &amp; Add
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Toolbar: deck identity + saved decks + filters + level controls */}
      <section className="border-b border-[#403222] bg-[#141110] px-4 sm:px-6 py-3 space-y-2.5">
        <div className="max-w-[1440px] mx-auto space-y-2.5">
          {/* Row 1: active deck / saved decks / quick actions */}
          <div className="flex flex-col lg:flex-row lg:items-end gap-2.5 lg:justify-between">
            <div className="flex flex-wrap items-end gap-2 min-w-0">
              <div className="min-w-0">
                <label className={labelClass} htmlFor="battle-deck-name">
                  {teamMode === 'enemy' ? 'ENEMY DECK NAME:' : 'ACTIVE NAME:'}
                </label>
                <input
                  id="battle-deck-name"
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value.toUpperCase())}
                  maxLength={24}
                  className={`${inputClass} w-48 max-w-full font-display font-bold tracking-wider`}
                  placeholder="DECK NAME"
                />
              </div>
              <button
                type="button"
                onClick={() => { soundEngine.playClick(); setNotice(`Deck renamed to "${draftName.trim().toUpperCase() || 'UNNAMED'}".`); }}
                className="btn-bronze-gold px-2.5 py-1.5 rounded font-display text-[10px] font-bold tracking-wider cursor-pointer whitespace-nowrap shrink-0"
              >
                RENAME
              </button>
              <button
                type="button"
                onClick={autoFillDeck}
                title="Fill deck using current visible filters"
                className="px-2.5 py-1.5 rounded border border-emerald-500/50 bg-emerald-950/40 hover:bg-emerald-900/50 font-display text-[10px] font-bold tracking-wider text-emerald-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                AUTO-FILL
              </button>
              {campaignMode &&
                (campaignMode.stageConfiguredHeroId ||
                  (campaignMode.stageConfiguredCards &&
                    campaignMode.stageConfiguredCards.length > 0)) && (
                  <button
                    type="button"
                    data-testid="campaign-sync-stage-deck-btn"
                    onClick={() => {
                      soundEngine.playClick();
                      const nextHero = campaignMode.stageConfiguredHeroId ?? '';
                      const nextCards = (campaignMode.stageConfiguredCards ?? []).filter(
                        (id) => id !== nextHero
                      );
                      setLeadHeroId(nextHero);
                      setDeckIds(nextCards.slice(0, effectiveMaxDeckSize));
                      setNotice(
                        `Synced deck from Stage ${campaignMode.stageNumber ?? ''} Editor (${nextCards.length} cards). Save to keep.`
                      );
                    }}
                    title="Load the exact Lead Hero & card list configured in the Campaign Stage Editor"
                    className="px-2.5 py-1.5 rounded border border-sky-400/60 bg-sky-950/45 hover:bg-sky-900/55 font-display text-[10px] font-bold tracking-wider text-sky-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Layers className="w-3 h-3" />
                    SYNC STAGE {campaignMode.stageNumber ?? ''}
                  </button>
                )}
              {campaignMode?.onResetPoolFresh && (
                <button
                  type="button"
                  data-testid="campaign-fresh-reset-btn"
                  onClick={() => {
                    soundEngine.playClick();
                    campaignMode.onResetPoolFresh?.();
                    const freshHero = campaignMode.stageConfiguredHeroId ?? '';
                    const freshCards = (campaignMode.stageConfiguredCards ?? []).filter(
                      (id) => id !== freshHero
                    );
                    setLeadHeroId(freshHero);
                    setDeckIds(freshCards.slice(0, effectiveMaxDeckSize));
                    setNotice(
                      freshCards.length > 0 || freshHero
                        ? `Campaign pool reset fresh to Stage ${campaignMode.stageNumber ?? ''} Editor (${freshCards.length} cards).`
                        : 'Campaign pool & deck reset completely fresh (0 cards). Add rewards or configure Stage Editor.'
                    );
                  }}
                  title="Remove extra/unwanted cards from your campaign pool and reset fresh to the Stage Editor configuration (or empty)"
                  className="px-2.5 py-1.5 rounded border border-rose-500/55 bg-rose-950/40 hover:bg-rose-900/50 font-display text-[10px] font-bold tracking-wider text-rose-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                  FRESH RESET
                </button>
              )}
              {leadCard && (
                <button
                  type="button"
                  onClick={() => openLevelPreview(leadCard)}
                  title="Preview all evolution levels of your Lead Hero"
                  className="px-2.5 py-1.5 rounded border border-amber-500/50 bg-amber-950/35 hover:bg-amber-900/45 font-display text-[10px] font-bold tracking-wider text-amber-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="w-3 h-3" />
                  PREVIEW LEAD LVLS
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-end gap-2 lg:justify-end">
              {/* Hero Photo Deck Cover Preview */}
              {leadCard && (
                <div
                  className="hidden sm:flex items-center gap-2 px-2 py-1 rounded-md border border-amber-500/45 bg-[#110e0c]"
                  title={`Deck Cover Hero: ${leadCard.name}`}
                >
                  <div className="w-7 h-7 rounded-full overflow-hidden border border-amber-300/80 shrink-0 bg-[#0b0d12]">
                    <FantasyArt
                      artKey={leadCard.artKey}
                      customArtUrl={leadCard.customArtUrl}
                      cachedArtMap={cachedArtMap}
                      alt={leadCard.name}
                    />
                  </div>
                  <div className="leading-tight">
                    <div className="text-[7.5px] font-display font-bold tracking-wider text-amber-300">
                      DECK HERO
                    </div>
                    <div className="text-[10px] font-display font-bold text-[#f3ead8] max-w-[110px] truncate">
                      {leadCard.name}
                    </div>
                  </div>
                </div>
              )}
              <div>
                <label className={labelClass} htmlFor="battle-saved-decks">
                  {activeSide === 'enemy'
                    ? `ENEMY DECKS (${decks.length}):`
                    : campaignMode
                      ? `CAMPAIGN DECKS (${decks.length}):`
                      : `SAVED DECKS (${decks.length}):`}
                </label>
                <select
                  id="battle-saved-decks"
                  value={activeIdx}
                  onChange={(e) => loadDeck(Number(e.target.value))}
                  className={`${inputClass} w-52 max-w-full cursor-pointer`}
                >
                  {decks.map((deck, i) => (
                    <option key={`${deck.name}-${i}`} value={i}>
                      {activeSide === 'enemy' ? 'FOE' : 'DECK'} {i + 1}: {deck.name}
                      {deck.testMode ? ' [TEST]' : ''}
                      {i === equippedIndex ? '  ✓ EQUIPPED' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={createNewDeck}
                className="btn-bronze-stone px-2.5 py-1.5 rounded-md text-[10px] font-display font-bold tracking-wider whitespace-nowrap cursor-pointer"
              >
                + NEW DECK
              </button>
              <button
                type="button"
                onClick={duplicateCurrentDeck}
                title="Duplicate active deck"
                className="px-2.5 py-1.5 rounded-md border border-[#5b472f] bg-[#1c1713] hover:border-amber-400/70 text-[10px] font-display font-bold tracking-wider text-[#e5d6bd] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Copy className="w-3 h-3" />
                DUPLICATE
              </button>
              <button
                type="button"
                disabled={decks.length <= 1}
                onClick={deleteCurrentDeck}
                title="Delete active deck"
                className="px-2.5 py-1.5 rounded-md border border-rose-500/40 bg-rose-950/30 hover:bg-rose-900/45 disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-display font-bold tracking-wider text-rose-200 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                DELETE
              </button>
            </div>
          </div>

          {/* Row 2: filters & sorting */}
          <div className="flex flex-wrap items-end gap-x-3.5 gap-y-2.5">
            <div className="min-w-[190px] flex-1 max-w-[260px]">
              <label className={labelClass} htmlFor="battle-deck-search">ADVANCED FILTER &amp; SEARCH:</label>
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8a7d6a] pointer-events-none" />
                <input
                  id="battle-deck-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`${inputClass} w-full pl-7`}
                  placeholder="Search Name, Effect, LVL..."
                />
              </div>
            </div>

            <div>
              <span className={labelClass}>CARD TYPE:</span>
              <div className="inline-flex rounded-md overflow-hidden border border-[#5b472f] bg-[#0e0b0a]">
                {(
                  [
                    ['ALL', 'ALL'],
                    ['unit', 'UNITS'],
                    ['spell', 'SPELLS'],
                  ] as const
                ).map(([ct, label], idx) => (
                  <button
                    key={ct}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setCardTypeFilter(ct);
                    }}
                    className={`px-2 py-1 text-[9.5px] font-display font-bold tracking-wider cursor-pointer ${
                      idx > 0 ? 'border-l border-[#5b472f]' : ''
                    } ${
                      cardTypeFilter === ct
                        ? ct === 'spell'
                          ? 'bg-emerald-500/85 text-[#061812]'
                          : 'bg-amber-400 text-[#241a0c]'
                        : 'text-[#b8aa93] hover:text-amber-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className={labelClass}>ELEMENT / TYPE:</span>
              <div className="flex flex-wrap gap-1.5 max-w-[420px]">
                <button
                  type="button"
                  onClick={() => setElementFilter('ALL')}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider border cursor-pointer transition-colors ${
                    elementFilter === 'ALL'
                      ? 'bg-amber-400/90 text-[#241a0c] border-amber-200'
                      : 'bg-[#1d1813] text-[#cfc1a8] border-[#5b472f] hover:border-amber-400/70'
                  }`}
                >
                  All
                </button>
                {elements.map((el) => (
                  <button
                    key={el}
                    type="button"
                    onClick={() => setElementFilter(el)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider border cursor-pointer transition-colors inline-flex items-center gap-1 ${
                      elementFilter === el
                        ? 'bg-amber-400/90 text-[#241a0c] border-amber-200'
                        : 'bg-[#1d1813] text-[#cfc1a8] border-[#5b472f] hover:border-amber-400/70'
                    }`}
                  >
                    <ElementEmblem element={el} className="w-3.5 h-3.5" />
                    {elementChipLabel(el)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className={labelClass}>POWER:</span>
              <div className="flex items-center gap-1 text-[10px] text-[#8a7d6a]">
                <input type="number" min={0} max={100} value={powerMin} onChange={(e) => setPowerMin(e.target.value)} className={`${inputClass} w-12`} aria-label="Minimum power" />
                <span>-</span>
                <input type="number" min={0} max={100} value={powerMax} onChange={(e) => setPowerMax(e.target.value)} className={`${inputClass} w-12`} aria-label="Maximum power" />
              </div>
            </div>

            <div>
              <span className={labelClass}>ATTACK:</span>
              <div className="flex items-center gap-1 text-[10px] text-[#8a7d6a]">
                <input type="number" min={0} max={1000} step={10} value={attackMin} onChange={(e) => setAttackMin(e.target.value)} className={`${inputClass} w-14`} aria-label="Minimum attack" />
                <span>-</span>
                <input type="number" min={0} max={1000} step={10} value={attackMax} onChange={(e) => setAttackMax(e.target.value)} className={`${inputClass} w-14`} aria-label="Maximum attack" />
              </div>
            </div>

            <div>
              <label className={labelClass} htmlFor="battle-deck-rarity">RARITY:</label>
              <select
                id="battle-deck-rarity"
                value={rarityFilter}
                onChange={(e) => setRarityFilter(e.target.value as 'ALL' | RarityTier)}
                className={`${inputClass} w-28 cursor-pointer`}
              >
                {RARITY_OPTIONS.map((r) => (
                  <option key={r} value={r}>
                    {r === 'ALL' ? 'All' : r.charAt(0) + r.slice(1).toLowerCase()}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="battle-deck-sort">SORT BY:</label>
              <select
                id="battle-deck-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as DeckSortBy)}
                className={`${inputClass} w-32 cursor-pointer`}
              >
                <option value="default">Collection Order</option>
                <option value="level-asc">Level (1 → 6)</option>
                <option value="power-asc">Power (Low→High)</option>
                <option value="attack-desc">Attack (High→Low)</option>
                <option value="health-desc">Health (High→Low)</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="px-2.5 py-1.5 rounded border border-[#5b472f] bg-[#1a1511] hover:border-amber-400/70 text-[10px] font-display font-bold tracking-wider text-amber-200 inline-flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                RESET FILTERS
              </button>
            )}
          </div>

          {/* Row 3: Hide/Enable Levels + Layout Mode + Card Size + Deck Tools */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-[#2d2318]">
            {/* Level Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[8.5px] font-display font-bold tracking-[0.14em] text-[#b8aa93] mr-1">
                SHOW / HIDE LEVELS:
              </span>
              {ALL_LEVELS.map((lvl) => {
                const enabled = enabledLevels[lvl] !== false;
                const total = levelTotals[lvl] ?? 0;
                return (
                  <button
                    key={lvl}
                    type="button"
                    data-testid={`deck-level-toggle-${lvl}`}
                    aria-pressed={enabled}
                    onClick={() => toggleLevel(lvl)}
                    title={enabled ? `Hide LVL ${lvl} cards` : `Show LVL ${lvl} cards`}
                    className={`px-2 py-1 rounded-md border font-display text-[10px] font-extrabold tracking-wider inline-flex items-center gap-1 cursor-pointer transition-all ${
                      enabled
                        ? lvl === 1
                          ? 'bg-amber-400/90 text-[#241a0c] border-amber-200 shadow-sm'
                          : testMode
                            ? 'bg-cyan-500/25 text-cyan-100 border-cyan-400/70'
                            : 'bg-[#2a2117] text-amber-200 border-amber-500/50'
                        : 'bg-[#110e0c] text-[#6d6253] border-[#382b1d] opacity-65 hover:opacity-100'
                    }`}
                  >
                    <span>LVL {lvl}</span>
                    <span className="text-[8.5px] opacity-80 tabular-nums">({total})</span>
                  </button>
                );
              })}

              <div className="inline-flex rounded-md overflow-hidden border border-[#4c3b27] ml-1">
                <button
                  type="button"
                  onClick={() => applyLevelPreset('all')}
                  className={`px-2 py-1 text-[9px] font-display font-bold tracking-wider cursor-pointer ${
                    allLevelsEnabled ? 'bg-amber-500/80 text-[#1b1105]' : 'bg-[#191410] text-[#b8aa93] hover:text-amber-200'
                  }`}
                >
                  ALL LVLS
                </button>
                <button
                  type="button"
                  onClick={() => applyLevelPreset('lvl1')}
                  className={`px-2 py-1 text-[9px] font-display font-bold tracking-wider border-l border-[#4c3b27] cursor-pointer ${
                    onlyLvl1Enabled ? 'bg-amber-500/80 text-[#1b1105]' : 'bg-[#191410] text-[#b8aa93] hover:text-amber-200'
                  }`}
                >
                  LVL 1 ONLY
                </button>
                <button
                  type="button"
                  onClick={() => applyLevelPreset('evo26')}
                  className={`px-2 py-1 text-[9px] font-display font-bold tracking-wider border-l border-[#4c3b27] cursor-pointer ${
                    onlyEvo26Enabled ? 'bg-cyan-500/80 text-[#05181d]' : 'bg-[#191410] text-[#b8aa93] hover:text-cyan-200'
                  }`}
                >
                  EVO 2–6
                </button>
              </div>
            </div>

            {/* Layout Mode, Size & Quick Toggles */}
            <div className="flex flex-wrap items-center gap-2 ml-auto">
              {/* View Layout Switcher */}
              <div className="inline-flex rounded-md overflow-hidden border border-[#5b472f] bg-[#0e0b0a]">
                <button
                  type="button"
                  data-testid="deck-layout-slide"
                  onClick={() => { soundEngine.playClick(); setViewMode('slide'); }}
                  className={`px-2.5 py-1 text-[9.5px] font-display font-bold tracking-wider inline-flex items-center gap-1 cursor-pointer ${
                    viewMode === 'slide'
                      ? 'bg-amber-400 text-[#241a0c]'
                      : 'text-[#b8aa93] hover:text-amber-200'
                  }`}
                >
                  <MoveHorizontal className="w-3 h-3" />
                  SLIDE
                </button>
                <button
                  type="button"
                  data-testid="deck-layout-grid"
                  onClick={() => { soundEngine.playClick(); setViewMode('grid'); }}
                  className={`px-2.5 py-1 text-[9.5px] font-display font-bold tracking-wider inline-flex items-center gap-1 border-l border-[#5b472f] cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-amber-400 text-[#241a0c]'
                      : 'text-[#b8aa93] hover:text-amber-200'
                  }`}
                >
                  <LayoutGrid className="w-3 h-3" />
                  GRID
                </button>
                <button
                  type="button"
                  data-testid="deck-layout-families"
                  onClick={() => { soundEngine.playClick(); setViewMode('families'); }}
                  className={`px-2.5 py-1 text-[9.5px] font-display font-bold tracking-wider inline-flex items-center gap-1 border-l border-[#5b472f] cursor-pointer ${
                    viewMode === 'families'
                      ? 'bg-amber-400 text-[#241a0c]'
                      : 'text-[#b8aa93] hover:text-amber-200'
                  }`}
                >
                  <Layers className="w-3 h-3" />
                  FAMILIES (1–6)
                </button>
              </div>

              {/* Card Size Density */}
              <div className="inline-flex rounded-md overflow-hidden border border-[#5b472f] bg-[#0e0b0a]" title="Card preview size">
                {(['S', 'M', 'L'] as const).map((size, idx) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => { soundEngine.playClick(); setCardDensity(size); }}
                    className={`px-2 py-1 text-[9.5px] font-display font-bold tracking-wider cursor-pointer ${
                      idx > 0 ? 'border-l border-[#5b472f]' : ''
                    } ${
                      cardDensity === size
                        ? 'bg-[#e2b458] text-[#241a0c]'
                        : 'text-[#b8aa93] hover:text-amber-200'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>

              {/* Heroes Only filter */}
              <button
                type="button"
                data-testid="deck-filter-heroes-only"
                aria-pressed={heroesOnly}
                onClick={() => { soundEngine.playClick(); setHeroesOnly((v) => !v); }}
                title="Show only characters designated as Heroes in Libraries → Heroes"
                className={`px-2.5 py-1 rounded-md border text-[9.5px] font-display font-bold tracking-wider inline-flex items-center gap-1 cursor-pointer ${
                  heroesOnly
                    ? 'bg-amber-400/25 border-amber-300 text-amber-200'
                    : 'bg-[#1d1813] border-[#5b472f] text-[#b8aa93] hover:border-amber-400/60'
                }`}
              >
                <Crown className="w-3 h-3" />
                HEROES ONLY
              </button>

              {/* In Deck Only filter */}
              <button
                type="button"
                aria-pressed={inDeckOnly}
                onClick={() => { soundEngine.playClick(); setInDeckOnly((v) => !v); }}
                className={`px-2.5 py-1 rounded-md border text-[9.5px] font-display font-bold tracking-wider inline-flex items-center gap-1 cursor-pointer ${
                  inDeckOnly
                    ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                    : 'bg-[#1d1813] border-[#5b472f] text-[#b8aa93] hover:border-amber-400/60'
                }`}
              >
                <Filter className="w-3 h-3" />
                IN DECK ({deckCards.length})
              </button>

              {/* Effect Text ON/OFF */}
              <div className="flex items-center gap-1.5">
                <span className="text-[8.5px] font-display font-bold tracking-[0.14em] text-[#b8aa93] hidden xl:inline">
                  EFFECTS:
                </span>
                <div className="flex rounded-full overflow-hidden border border-[#5b472f] shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowEffectText(true)}
                    aria-pressed={showEffectText}
                    className={`px-2 py-1 text-[9.5px] font-bold tracking-wider cursor-pointer ${showEffectText ? 'bg-amber-400 text-[#241a0c]' : 'bg-[#1d1813] text-[#8a7d6a]'}`}
                  >
                    ON
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowEffectText(false)}
                    aria-pressed={!showEffectText}
                    className={`px-2 py-1 text-[9.5px] font-bold tracking-wider cursor-pointer ${!showEffectText ? 'bg-amber-400 text-[#241a0c]' : 'bg-[#1d1813] text-[#8a7d6a]'}`}
                  >
                    OFF
                  </button>
                </div>
              </div>
            </div>
          </div>

          {notice && (
            <p className={`text-[11px] font-semibold max-w-[920px] ${testMode ? 'text-cyan-300' : 'text-emerald-300'}`}>
              {notice}
            </p>
          )}
        </div>
      </section>

      {/* Card vault grid / evolution families — the same in-game battle cards */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-4 relative isolate z-10">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="font-display text-xs font-bold tracking-[0.16em] text-[#f3cf88]">
              {viewMode === 'families'
                ? `EVOLUTION FAMILIES (${groupedFamilies.length} CHARACTERS · ${filteredCards.length} CARDS)`
                : `CARD VAULT (${filteredCards.length} SHOWN)`}
            </h2>
            {campaignMode ? (
              <span className="px-2 py-0.5 rounded-full bg-amber-950/45 border border-amber-400/50 text-[9px] font-display font-bold tracking-wider text-amber-200">
                CAMPAIGN POOL · UNLOCKED CARDS ONLY (LOCKED HIDDEN) · UP TO {MAX_BATTLE_DECK_COPIES}× COPIES
              </span>
            ) : testMode ? (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/70 text-[9px] font-display font-extrabold tracking-wider text-cyan-200 inline-flex items-center gap-1">
                <FlaskConical className="w-2.5 h-2.5" /> TEST MODE ACTIVE · ALL LEVELS DIRECTLY PLAYABLE
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-[#1a1511] border border-[#4a3723] text-[9px] font-display font-bold tracking-wider text-[#b8aa93]">
                STANDARD PACK RULES · LVL 2–6 LOCKED (USE ENABLE TEST TO OVERRIDE)
              </span>
            )}
          </div>
          <span className="text-[10px] text-[#8a7d6a] hidden sm:inline">
            {viewMode === 'slide'
              ? 'Drag background or cards to slide · Left-click to add · Right-click to remove · Middle-click to locate in Deck'
              : 'Left-click card to add · Right-click to remove · Middle-click to locate in Deck · Crown sets Lead'}
          </span>
        </div>

        {(() => {
          const densityTileScale = cardDensity === 'S' ? 0.88 : cardDensity === 'L' ? 1.16 : 1.0;
          const gridColsClass =
            cardDensity === 'S'
              ? 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-7 xl:grid-cols-8 2xl:grid-cols-9'
              : cardDensity === 'L'
                ? 'grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
                : 'grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8';

          const isDeckFull = deckIds.length >= effectiveMaxDeckSize;

          const renderVaultCard = (card: CardData) => {
            const count = deckCounts.get(card.id) ?? 0;
            const isLead = leadHeroId === card.id;
            const heroEligible = isCardHero(card, heroConfig);
            const lvl = getCardLevelNumber(card);
            const rawEvoLocked = isEvolutionLockedTier(card);
            const evoLocked = isCardEvoLocked(card);
            const evoPack = getEvolutionPackCards(card, cards);
            const canAdd = !evoLocked && count < MAX_BATTLE_DECK_COPIES && !isDeckFull;

            return (
              <DeckVaultCardTile
                key={card.id}
                card={card}
                cachedArtMap={cachedArtMap}
                count={count}
                isLead={isLead}
                heroEligible={heroEligible}
                lvl={lvl}
                rawEvoLocked={rawEvoLocked}
                evoLocked={evoLocked}
                evoPackLength={evoPack.length}
                canAdd={canAdd}
                isDeckFull={isDeckFull}
                testMode={testMode}
                densityTileScale={densityTileScale}
                isHighlighted={highlightedPoolCardId === card.id}
                tileRef={(el) => {
                  if (el) poolCardRefs.current.set(card.id, el);
                  else poolCardRefs.current.delete(card.id);
                }}
                onAddCopy={addCopy}
                onAddMaxCopies={addMaxCopies}
                onRemoveCopy={removeCopy}
                onSetLead={setLead}
                onOpenLevelPreview={openLevelPreview}
                onLocateInDeck={locateCardInDeck}
                onHoverStart={handleHoverStart}
                onHoverEnd={handleHoverEnd}
              />
            );
          };

          if (filteredCards.length === 0) {
            return (
              <div className="fantasy-inset rounded-xl py-14 text-center text-sm text-[#b8aa93]">
                No cards match those filters. Try enabling more levels or resetting filters.
              </div>
            );
          }

          if (viewMode === 'slide') {
            return (
              <div className="relative flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Slide card pool left"
                  disabled={!poolSlide.canScrollLeft}
                  onClick={() => poolSlide.slideBy(-360)}
                  className="hidden sm:flex w-8 h-24 rounded-lg border border-[#5b472f] bg-[#16120f]/95 hover:border-amber-400 text-amber-200 items-center justify-center shrink-0 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div
                  ref={poolSlide.setContainerRef}
                  data-testid="card-pool-slide-strip"
                  {...poolSlide.containerProps}
                  className={`flex-1 overflow-x-auto forge-gallery-scroll rounded-xl border border-[#3a2d1f] bg-[#100d0b]/75 px-3 py-3 select-none ${
                    poolSlide.isSliding ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  <div
                    className={
                      filteredCards.length <= 8
                        ? 'flex items-start gap-3.5 w-max min-w-full py-1 px-1'
                        : 'grid grid-rows-2 grid-flow-col auto-cols-max items-start gap-x-3.5 gap-y-4 w-max py-1 px-1'
                    }
                  >
                    {filteredCards.map((card) => renderVaultCard(card))}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Slide card pool right"
                  disabled={!poolSlide.canScrollRight}
                  onClick={() => poolSlide.slideBy(360)}
                  className="hidden sm:flex w-8 h-24 rounded-lg border border-[#5b472f] bg-[#16120f]/95 hover:border-amber-400 text-amber-200 items-center justify-center shrink-0 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            );
          }

          if (viewMode === 'families') {
            return (
              <div className="space-y-4">
                {groupedFamilies.map((family) => {
                  const familyCopies = family.fullPack.reduce(
                    (sum, c) => sum + (deckCounts.get(c.id) ?? 0),
                    0
                  );
                  const hasLeadInFamily = family.fullPack.some((c) => c.id === leadHeroId);
                  return (
                    <section
                      key={family.familyId}
                      className="rounded-xl border border-[#4a3925] bg-[#13100e]/90 p-3.5 shadow-lg"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-3 border-b border-[#2e2419]">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <ElementEmblem element={family.cards[0].element} className="w-4 h-4" />
                          <h3 className="font-display text-xs sm:text-sm font-extrabold tracking-[0.14em] text-[#f3cf88]">
                            {family.title}
                          </h3>
                          <span className="text-[9.5px] font-display tracking-wider px-2 py-0.5 rounded-full bg-[#1d1712] border border-[#4c3b27] text-[#cfc1a8]">
                            {family.fullPack.length} TIER{family.fullPack.length === 1 ? '' : 'S'}
                          </span>
                          {familyCopies > 0 && (
                            <span className="text-[9.5px] font-display font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/60 text-amber-200">
                              IN DECK: ×{familyCopies}
                            </span>
                          )}
                          {hasLeadInFamily && (
                            <span className="text-[9.5px] font-display font-bold tracking-wider px-2 py-0.5 rounded-full bg-amber-400 text-[#241a0c] inline-flex items-center gap-1">
                              <Crown className="w-2.5 h-2.5 fill-current" /> LEAD FAMILY
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => openLevelPreview(family.fullPack[0])}
                          className="px-2.5 py-1 rounded-md border border-sky-400/60 bg-sky-950/45 hover:bg-sky-900/60 font-display text-[9.5px] font-bold tracking-wider text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Grid2x2 className="w-3 h-3" />
                          PREVIEW ALL LVLS ({family.fullPack.length})
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 justify-items-center items-start gap-x-2.5 gap-y-4">
                        {family.cards.map((card) => renderVaultCard(card))}
                      </div>
                    </section>
                  );
                })}
              </div>
            );
          }

          return (
            <div className={`grid ${gridColsClass} justify-items-center items-start gap-x-2 gap-y-4`}>
              {filteredCards.map((card) => renderVaultCard(card))}
            </div>
          );
        })()}
      </main>

      {/* Multi-Level Evolution Preview Comparison Modal */}
      {levelPreview && (
        <div
          data-testid="deck-level-preview-modal"
          onClick={() => setLevelPreview(null)}
          className="fixed inset-0 z-[80] bg-black/82 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[1380px] max-h-[92dvh] rounded-2xl border border-[#72593a] bg-[#120f0d] shadow-[0_24px_80px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden"
          >
            <header className="px-4 sm:px-6 py-3 border-b border-[#3f3122] bg-[#191411] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <ElementEmblem element={levelPreview.cards[0].element} className="w-5 h-5" />
                <div>
                  <h2 className="font-display text-sm sm:text-base font-extrabold tracking-[0.14em] text-[#f3cf88]">
                    {levelPreview.title} — EVOLUTION LEVEL PREVIEWS
                  </h2>
                  <p className="text-[10.5px] text-[#b8aa93]">
                    Compare all {levelPreview.cards.length} level tier{levelPreview.cards.length === 1 ? '' : 's'}, stats &amp; wheel abilities side-by-side
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handleToggleTestMode}
                  className={`px-3 py-1.5 rounded-lg font-display text-[10px] font-extrabold tracking-wider flex items-center gap-1.5 border cursor-pointer ${
                    testMode
                      ? 'bg-gradient-to-r from-cyan-500 to-emerald-500 text-[#041418] border-cyan-200'
                      : 'bg-[#1b1612] border-cyan-500/50 text-cyan-200 hover:border-cyan-300'
                  }`}
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  {testMode ? 'TEST MODE ON' : 'ENABLE TEST TO ADD ANY LVL'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowEffectText((v) => !v)}
                  className="px-2.5 py-1.5 rounded-lg border border-[#5b472f] bg-[#1b1612] text-[10px] font-display font-bold tracking-wider text-[#e5d6bd] cursor-pointer"
                >
                  EFFECTS: {showEffectText ? 'ON' : 'OFF'}
                </button>
                <button
                  type="button"
                  onClick={() => setLevelPreview(null)}
                  aria-label="Close level preview"
                  className="w-8 h-8 rounded-lg border border-[#5b472f] bg-[#1e1814] hover:border-amber-300 text-[#e5d6bd] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </header>

            <div className="flex-1 overflow-auto p-4 sm:p-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {levelPreview.cards.map((tierCard, idx) => {
                  const lvl = getCardLevelNumber(tierCard);
                  const prevCard = idx > 0 ? levelPreview.cards[idx - 1] : null;
                  const atkDelta = prevCard ? tierCard.attack - prevCard.attack : 0;
                  const hpDelta = prevCard ? tierCard.health - prevCard.health : 0;
                  const pwrDelta = prevCard ? tierCard.power - prevCard.power : 0;
                  const count = deckCounts.get(tierCard.id) ?? 0;
                  const isLead = leadHeroId === tierCard.id;
                  const locked = isCardEvoLocked(tierCard);
                  const slots = getCardWheelSlots(tierCard).filter((s) => s.enabled && s.effectId);

                  return (
                    <div
                      key={tierCard.id}
                      className={`rounded-xl border p-3 flex flex-col items-center gap-2.5 ${
                        isLead
                          ? 'border-amber-400 bg-[#1e1710] shadow-[0_0_20px_rgba(251,191,36,0.22)]'
                          : testMode && isEvolutionLockedTier(tierCard)
                            ? 'border-cyan-500/45 bg-[#11191d]'
                            : 'border-[#3f3122] bg-[#171310]'
                      }`}
                    >
                      {/* Top badge row */}
                      <div className="w-full flex items-center justify-between gap-1">
                        <span
                          className={`px-2 py-0.5 rounded-full font-display text-[10px] font-black tracking-wider ${
                            lvl === 1
                              ? 'bg-amber-400 text-[#241a0c]'
                              : testMode
                                ? 'bg-cyan-500/30 border border-cyan-400/70 text-cyan-100'
                                : 'bg-[#2a2117] border border-amber-500/40 text-amber-200'
                          }`}
                        >
                          LVL {lvl}
                        </span>
                        <div className="flex items-center gap-1">
                          {count > 0 && (
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#241a0c] font-display text-[9px] font-black">
                              ×{count}
                            </span>
                          )}
                          {isLead && (
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-[#241a0c] font-display text-[8.5px] font-black inline-flex items-center gap-0.5">
                              <Crown className="w-2.5 h-2.5 fill-current" /> LEAD
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Stat comparison strip */}
                      <div className="w-full grid grid-cols-3 gap-1 text-center rounded-lg bg-[#0e0c0a] border border-[#2f251b] p-1.5">
                        <div>
                          <div className="text-[8px] font-display text-[#8a7d6a]">PWR</div>
                          <div className="text-[11px] font-mono-nums font-bold text-sky-300">{tierCard.power}</div>
                          {pwrDelta > 0 && <div className="text-[8px] text-emerald-400">+{pwrDelta}</div>}
                        </div>
                        <div>
                          <div className="text-[8px] font-display text-[#8a7d6a]">ATK</div>
                          <div className="text-[11px] font-mono-nums font-bold text-amber-300">{tierCard.attack}</div>
                          {atkDelta > 0 && <div className="text-[8px] text-emerald-400">+{atkDelta}</div>}
                        </div>
                        <div>
                          <div className="text-[8px] font-display text-[#8a7d6a]">HP</div>
                          <div className="text-[11px] font-mono-nums font-bold text-emerald-300">{tierCard.health}</div>
                          {hpDelta > 0 && <div className="text-[8px] text-emerald-400">+{hpDelta}</div>}
                        </div>
                      </div>

                      {/* Full card preview — left-click adds, right-click removes */}
                      <div
                        className="flex justify-center cursor-pointer"
                        title="Left-click to add copy · Right-click to remove copy"
                        onClick={() => addCopy(tierCard)}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeCopy(tierCard.id);
                        }}
                      >
                        <GameCard
                          card={tierCard}
                          cachedArtMap={cachedArtMap}
                          socketLayout="none"
                          enableTilt={false}
                          compact
                          showPowerLabel={getCardStyleSpec(tierCard.cardStyle).layout === 'crest-bar'}
                          effectOpen={showEffectText}
                        />
                      </div>

                      {/* Wheel Abilities summary */}
                      <div className="w-full flex flex-wrap gap-1 justify-center min-h-[24px]">
                        {slots.map((slot) => {
                          const eff = slot.effectId!;
                          const meta = WHEEL_EFFECT_META[eff];
                          const val = resolveSlotValue(slot, eff);
                          const detail =
                            eff === 'transform'
                              ? `→ LVL ${slot.value ?? lvl + 1}`
                              : meta?.formatShortDetail(val) ?? eff.toUpperCase();
                          return (
                            <span
                              key={slot.slotNumber}
                              className="px-1.5 py-0.5 rounded bg-[#0f0d0b] border border-[#3c2f20] text-[8.5px] font-display text-[#dfd2bc]"
                              title={`Wheel Slot ${slot.slotNumber}: ${meta?.label ?? eff}`}
                            >
                              S{slot.slotNumber}: {detail}
                            </span>
                          );
                        })}
                      </div>

                      {/* Direct Deck Actions */}
                      <div className="w-full mt-auto pt-2 border-t border-[#2d2318] flex flex-col gap-1.5">
                        {locked ? (
                          <button
                            type="button"
                            onClick={() => {
                              setTestMode(true);
                              addCopy(tierCard, true);
                            }}
                            className="w-full py-1.5 rounded-md border border-cyan-400/60 bg-cyan-950/45 hover:bg-cyan-900/60 font-display text-[9.5px] font-bold tracking-wider text-cyan-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <FlaskConical className="w-3 h-3" />
                            ENABLE TEST &amp; ADD LVL {lvl}
                          </button>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={count === 0}
                              onClick={() => removeCopy(tierCard.id)}
                              className="px-2 py-1.5 rounded border border-[#4a3926] bg-[#1e1813] text-[10px] font-bold text-[#d5c7af] hover:border-rose-400/70 disabled:opacity-35 cursor-pointer"
                            >
                              -1
                            </button>
                            <button
                              type="button"
                              disabled={count >= MAX_BATTLE_DECK_COPIES || deckIds.length >= effectiveMaxDeckSize}
                              onClick={() => addCopy(tierCard)}
                              className="flex-1 py-1.5 rounded border border-emerald-500/60 bg-emerald-950/50 hover:bg-emerald-900/60 font-display text-[9.5px] font-bold tracking-wider text-emerald-200 disabled:opacity-40 cursor-pointer"
                            >
                              + ADD ({count}/{MAX_BATTLE_DECK_COPIES})
                            </button>
                            <button
                              type="button"
                              disabled={count >= MAX_BATTLE_DECK_COPIES || deckIds.length >= effectiveMaxDeckSize}
                              onClick={() => addMaxCopies(tierCard)}
                              className="px-2 py-1.5 rounded border border-amber-500/50 bg-amber-950/40 hover:bg-amber-900/50 font-display text-[9px] font-bold text-amber-200 disabled:opacity-40 cursor-pointer"
                            >
                              MAX
                            </button>
                          </div>
                        )}
                        {(() => {
                          const tierIsHero = isCardHero(tierCard, heroConfig);
                          return (
                            <button
                              type="button"
                              disabled={locked || !tierIsHero}
                              onClick={() => setLead(tierCard)}
                              className={`w-full py-1 rounded font-display text-[9.5px] font-bold tracking-wider inline-flex items-center justify-center gap-1 border cursor-pointer ${
                                locked || !tierIsHero
                                  ? 'border-[#33281d] bg-[#13100d] text-[#6d6253] cursor-not-allowed'
                                  : isLead
                                    ? 'bg-amber-400 border-amber-200 text-[#241a0c]'
                                    : 'border-amber-500/50 bg-[#1f1811] text-amber-200 hover:bg-amber-500/20'
                              }`}
                            >
                              <Crown className="w-3 h-3" />
                              {isLead
                                ? 'CURRENT LEAD HERO'
                                : !tierIsHero
                                  ? 'NON-HERO (DECK ONLY)'
                                  : `SET LVL ${lvl} AS LEAD`}
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hover inspect — the game's big card with effect text + Evolution Pack strip */}
      {inspect && (() => {
        const pack = getEvolutionPackCards(inspect.card, cards);
        const hasPack = pack.length > 1;
        return (
          <div
            data-testid="deck-card-inspect"
            className="fixed z-[60] pointer-events-none drop-shadow-[0_18px_40px_rgba(0,0,0,0.95)] flex flex-col items-center gap-1.5"
            style={inspectStyle(inspect.rect, hasPack)}
          >
            <GameCard
              card={inspect.card}
              cachedArtMap={cachedArtMap}
              socketLayout="none"
              enableTilt={false}
              compact
              showPowerLabel={getCardStyleSpec(inspect.card.cardStyle).layout === 'crest-bar'}
              effectOpen={showEffectText}
            />
            {hasPack && (
              <div className="w-[244px] rounded-lg border border-sky-400/60 bg-[#0d141e]/95 px-2 py-1.5 shadow-xl">
                <div className="font-display text-[8px] font-bold tracking-widest text-sky-300 mb-1 flex items-center justify-between gap-1">
                  <span>EVOLUTION PACK (LVL 1→{pack.length})</span>
                  <span className="px-1 py-px rounded bg-sky-500/20 border border-sky-400/50 text-[7px] text-sky-200">
                    SCROLL ↕
                  </span>
                </div>
                {isEvolutionLockedTier(inspect.card) && (
                  <div className={`font-display text-[7.5px] font-bold tracking-wider mb-1 ${testMode ? 'text-cyan-300' : 'text-amber-300'}`}>
                    {testMode ? 'TEST UNLOCKED' : 'ENABLE TEST OR ADD LVL 1'}
                  </div>
                )}
                <div className="grid grid-cols-6 gap-1">
                  {pack.map((tier, idx) => (
                    <div
                      key={tier.id}
                      className={`rounded overflow-hidden border text-center ${
                        tier.id === inspect.card.id
                          ? 'border-amber-300 ring-1 ring-amber-300'
                          : 'border-[#4a3926] opacity-80'
                      }`}
                    >
                      <div className="h-7 w-full bg-[#090b10]">
                        <FantasyArt
                          artKey={tier.artKey}
                          customArtUrl={tier.customArtUrl}
                          cachedArtMap={cachedArtMap}
                          alt={tier.name}
                        />
                      </div>
                      <div className="bg-black/90 text-[7px] font-display font-bold text-amber-200 leading-tight py-0.5">
                        L{idx + 1}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Bottom bar: Lead Hero | deck contents strip | save actions (no backdrop-blur for 60fps drag performance) */}
      <footer className="sticky bottom-0 z-40 border-t border-[#5b472f] bg-[#141110]/98 px-4 sm:px-6 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.85)]">
        <div className="max-w-[1420px] mx-auto flex flex-col lg:flex-row items-stretch gap-2.5">
          {/* Lead Hero Slot */}
          <section
            className={`fantasy-panel rounded-lg px-3 py-2 w-full lg:w-[195px] shrink-0 transition-all ${
              activeSide === 'enemy' ? 'border-rose-500/45' : ''
            } ${
              highlightedLeadHero
                ? 'ring-4 ring-amber-300 shadow-[0_0_26px_rgba(251,191,36,0.95)] animate-pulse'
                : ''
            }`}
          >
            <h3
              className={`font-display text-[10px] font-extrabold tracking-[0.16em] text-center ${
                activeSide === 'enemy' ? 'text-rose-300' : 'text-[#f3cf88]'
              }`}
            >
              {activeSide === 'enemy'
                ? 'ENEMY COMMANDER'
                : campaignMode
                  ? 'HERO · DECK COVER'
                  : 'LEAD HERO SLOT'}
            </h3>
            {leadCard ? (
              <div
                className="mt-1.5 flex items-center gap-2 min-w-0 cursor-pointer group"
                onMouseDown={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    e.stopPropagation();
                    locateCardInPool(leadCard);
                  }
                }}
                onAuxClick={(e) => {
                  if (e.button === 1) {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
                onMouseEnter={(e) => setInspect({ card: leadCard, rect: e.currentTarget.getBoundingClientRect() })}
                onMouseLeave={() => setInspect(null)}
                title={`${leadCard.name} — Middle-click to locate in Card Pool`}
              >
                <div
                  className={`relative shrink-0 overflow-hidden border-2 border-amber-400/80 group-hover:border-amber-300 transition-colors shadow-md ${
                    heroConfig.circleShapeEnabled ? 'w-[70px] h-[70px] rounded-full' : 'w-[64px] h-[88px] rounded-md'
                  }`}
                >
                  <FantasyArt artKey={leadCard.artKey} customArtUrl={leadCard.customArtUrl} cachedArtMap={cachedArtMap} alt={leadCard.name} />
                  <span
                    className="absolute top-0.5 right-0.5 min-w-5 h-5 px-1 rounded-full flex items-center justify-center border border-amber-300 font-display text-[9px] font-extrabold text-white tabular-nums"
                    style={{ background: 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1d4ed8 58%, #0f172a 100%)' }}
                  >
                    {leadCard.power}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="font-display text-[11px] font-bold text-[#f3ead8] group-hover:text-amber-200 truncate transition-colors">{leadCard.name}</div>
                  {(() => {
                    const heroProfile = resolveHeroCommanderProfile(leadCard, heroConfig);
                    const hasRoleCustom =
                      heroProfile.health !== leadCard.health ||
                      heroProfile.attack !== leadCard.attack ||
                      !heroProfile.canAttack;
                    return (
                      <div className="text-[9px] font-mono-nums text-[#b8aa93]">
                        ATK {heroProfile.canAttack ? heroProfile.attack : '0 (No Atk)'} · HP {heroProfile.health}
                        {hasRoleCustom && (
                          <span className="ml-1 text-amber-300 font-bold">HERO</span>
                        )}
                      </div>
                    );
                  })()}
                  <div className="text-[8px] text-[#8a7d6a] truncate flex items-center gap-1">
                    <span>{leadCard.element}</span>
                    {!isCardHero(leadCard, heroConfig) && (
                      <span className="text-rose-300 font-bold">· NON-HERO</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspect(null);
                        soundEngine.playClick();
                        setLeadHeroId('');
                        setNotice('Lead Hero cleared — click a crown on any card to set one.');
                      }}
                      className="text-[8.5px] font-bold tracking-wider text-[#8a7d6a] hover:text-rose-300 cursor-pointer"
                    >
                      REMOVE LEAD
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openLevelPreview(leadCard);
                      }}
                      className="text-[8.5px] font-bold tracking-wider text-sky-300 hover:text-sky-200 cursor-pointer"
                    >
                      LVLS
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-1.5 rounded-md border border-dashed border-[#6e5638] py-3 px-2 text-center text-[9px] font-display tracking-wider text-[#8a7d6a] leading-relaxed">
                NO LEAD HERO
                <span className="block text-[8px] font-sans tracking-normal">Click a crown on any card</span>
              </div>
            )}
          </section>

          {/* Deck contents strip — drag cards to organize draw order (#1–#5 opening hand) */}
          <section className="fantasy-panel rounded-lg px-3 py-2 flex-1 min-w-0">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  className={`font-display text-[11px] font-extrabold tracking-[0.16em] tabular-nums ${
                    activeSide === 'enemy' ? 'text-rose-300' : 'text-[#f3cf88]'
                  }`}
                >
                  {activeSide === 'enemy' ? 'ENEMY CARDS' : 'DECK CARDS'} ({deckIds.length} / {effectiveMaxDeckSize})
                </h3>
                {/* Draw Order vs Grouped Stacks toggle */}
                <div
                  role="group"
                  aria-label="Deck tray view mode"
                  className="inline-flex rounded border border-[#5b472f] bg-[#0e0b0a] overflow-hidden"
                >
                  <button
                    type="button"
                    data-testid="deck-tray-mode-order"
                    onClick={() => {
                      soundEngine.playClick();
                      setDeckTrayMode('order');
                    }}
                    title="Show every card slot in exact battle draw order (#1–#5 Opening Hand, #6+ Draw Pile)"
                    className={`px-2 py-0.5 text-[8.5px] font-display font-bold tracking-wider cursor-pointer transition-colors ${
                      deckTrayMode === 'order'
                        ? 'bg-amber-400 text-[#241a0c]'
                        : 'text-[#b8aa93] hover:text-amber-200'
                    }`}
                  >
                    DRAW ORDER
                  </button>
                  <button
                    type="button"
                    data-testid="deck-tray-mode-stacks"
                    onClick={() => {
                      soundEngine.playClick();
                      setDeckTrayMode('stacks');
                    }}
                    title="Group duplicate copies into stacks (drag stacks to reorder groups)"
                    className={`px-2 py-0.5 text-[8.5px] font-display font-bold tracking-wider border-l border-[#5b472f] cursor-pointer transition-colors ${
                      deckTrayMode === 'stacks'
                        ? 'bg-amber-400 text-[#241a0c]'
                        : 'text-[#b8aa93] hover:text-amber-200'
                    }`}
                  >
                    STACKS
                  </button>
                </div>
                {/* Slide vs Reorder gesture mode toggle */}
                <div
                  role="group"
                  aria-label="Deck tray drag behavior"
                  className="inline-flex rounded border border-[#5b472f] bg-[#0e0b0a] overflow-hidden"
                >
                  <button
                    type="button"
                    data-testid="deck-gesture-slide"
                    onClick={() => {
                      soundEngine.playClick();
                      setDeckGestureMode('slide');
                    }}
                    title="Click and drag across deck cards to slide horizontally"
                    className={`px-2 py-0.5 text-[8.5px] font-display font-bold tracking-wider inline-flex items-center gap-1 cursor-pointer transition-colors ${
                      deckGestureMode === 'slide'
                        ? 'bg-amber-400 text-[#241a0c]'
                        : 'text-[#b8aa93] hover:text-amber-200'
                    }`}
                  >
                    <MoveHorizontal className="w-2.5 h-2.5" />
                    SLIDE
                  </button>
                  <button
                    type="button"
                    data-testid="deck-gesture-reorder"
                    onClick={() => {
                      soundEngine.playClick();
                      setDeckGestureMode('reorder');
                    }}
                    title="Drag deck cards to reorder draw sequence (#1–#5 Opening Hand)"
                    className={`px-2 py-0.5 text-[8.5px] font-display font-bold tracking-wider border-l border-[#5b472f] cursor-pointer transition-colors ${
                      deckGestureMode === 'reorder'
                        ? 'bg-amber-400 text-[#241a0c]'
                        : 'text-[#b8aa93] hover:text-amber-200'
                    }`}
                  >
                    REORDER
                  </button>
                </div>
                {testMode && (
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/60 text-[8.5px] font-display font-extrabold tracking-wider text-cyan-200">
                    TEST
                  </span>
                )}
                {/* Level tier distribution */}
                {deckIds.length > 0 && (
                  <div className="hidden lg:flex items-center gap-1">
                    {ALL_LEVELS.filter((lvl) => (deckLevelCounts[lvl] ?? 0) > 0).map((lvl) => (
                      <span
                        key={lvl}
                        className={`px-1.5 py-0.5 rounded text-[8.5px] font-display font-bold border ${
                          lvl > 1
                            ? 'bg-cyan-950/60 border-cyan-500/50 text-cyan-200'
                            : 'bg-[#181310] border-[#4a3723] text-[#d6c9b2]'
                        }`}
                      >
                        L{lvl}:{deckLevelCounts[lvl]}
                      </span>
                    ))}
                  </div>
                )}
                {topElements.length > 0 && (
                  <div className="hidden md:flex items-center gap-1">
                    {topElements.map(([el, count]) => (
                      <span
                        key={el}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#181310] border border-[#4a3723] text-[9px] text-[#d6c9b2]"
                      >
                        <ElementEmblem element={el} className="w-3 h-3" />
                        {count}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
                {deckIds.length > 1 && (
                  <span className="hidden xl:inline text-[9px] text-[#b8aa93]">
                    {deckGestureMode === 'slide'
                      ? 'Drag cards to slide · Middle-click to locate in Pool'
                      : 'Drag cards to reorder (#1–#5 start) · Middle-click to locate in Pool'}
                  </span>
                )}
                <div className="hidden sm:flex items-end gap-[3px] h-6" title="Total power curve" aria-hidden="true">
                  {manaCurve.map((n, i) => (
                    <span
                      key={i}
                      className="w-[5px] rounded-t-sm bg-gradient-to-t from-[#7c4a12] via-[#d99b38] to-[#fde68a]"
                      style={{ height: `${Math.max(10, (n / manaMax) * 100)}%` }}
                    />
                  ))}
                </div>
                <span className="text-[9px] font-mono-nums text-[#b8aa93] whitespace-nowrap">AVG PWR {avgPower}</span>
                {deckIds.length > 1 && (
                  <button
                    type="button"
                    onClick={sortDeckCards}
                    title="Sort deck cards by Power and Level"
                    className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    <ArrowUpDown className="w-3 h-3" /> SORT
                  </button>
                )}
                {deckIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => { soundEngine.playClick(); setDeckIds([]); setNotice('Deck emptied.'); }}
                    className="inline-flex items-center gap-1 text-[9px] font-bold tracking-wider text-[#8a7d6a] hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" /> CLEAR
                  </button>
                )}
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Slide deck cards left"
                disabled={!deckStripSlide.canScrollLeft}
                onClick={() => deckStripSlide.slideBy(-280)}
                className="hidden sm:flex w-6 h-[116px] rounded border border-[#5b472f] bg-[#16120f]/95 hover:border-amber-400 text-amber-200 items-center justify-center shrink-0 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div
                ref={attachDeckStripRef}
                data-testid="deck-tray-strip"
                {...deckStripSlide.containerProps}
                className={`flex-1 flex gap-2.5 overflow-x-auto forge-gallery-scroll py-1.5 px-1 items-center min-h-[134px] sm:min-h-[146px] select-none ${
                  deckStripSlide.isSliding ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                {deckIds.length === 0 ? (
                  <p className="text-[11px] text-[#8a7d6a] px-1">
                    No cards yet — left-click cards in the vault above to add copies (right-click to remove).
                  </p>
                ) : deckTrayMode === 'order' ? (
                deckOrderCards.map(({ card, slotIndex }, idx) => {
                  const lvl = getCardLevelNumber(card);
                  const isStartHand = slotIndex < 5;
                  const count = deckCounts.get(card.id) ?? 1;
                  const totalItems = deckOrderCards.length;
                  const isDraggedSource =
                    deckDrag?.mode === 'order' && deckDrag.fromIndex === slotIndex;
                  const showInsertBefore =
                    deckDrag?.mode === 'order' &&
                    deckDrag.insertIndex === idx &&
                    deckDrag.fromIndex !== idx &&
                    deckDrag.fromIndex !== idx - 1;
                  const showInsertAfter =
                    idx === totalItems - 1 &&
                    deckDrag?.mode === 'order' &&
                    deckDrag.insertIndex === totalItems &&
                    deckDrag.fromIndex !== totalItems - 1;
                  const showStartHandDivider = idx === 5;

                  return (
                    <React.Fragment key={`${card.id}-slot-${slotIndex}`}>
                      {showStartHandDivider && (
                        <div
                          aria-hidden="true"
                          className="shrink-0 self-stretch flex flex-col items-center justify-center px-1 border-l-2 border-dashed border-amber-400/50 text-[7.5px] font-display font-extrabold tracking-wider text-amber-300/80 leading-tight select-none"
                          title="Cards #1–#5 are your Starting Hand; #6+ are drawn from your deck in order"
                        >
                          <span>NEXT</span>
                          <span>DRAWS</span>
                          <span>→</span>
                        </div>
                      )}
                      <div
                        ref={(el) => {
                          deckItemRefs.current[idx] = el;
                        }}
                        className="relative shrink-0 flex items-center"
                      >
                        {showInsertBefore && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -left-[7px] top-0 bottom-0 z-20 flex flex-col items-center"
                          >
                            <span className="px-1 py-px rounded bg-amber-300 text-[#1d1306] font-display text-[7px] font-black leading-none shadow whitespace-nowrap mb-0.5">
                              #{idx < deckDrag.fromIndex ? idx + 1 : idx}
                            </span>
                            <div className="w-[3px] flex-1 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.95)]" />
                          </div>
                        )}
                        <button
                          type="button"
                          draggable={false}
                          data-testid={`deck-tray-card-${slotIndex}`}
                          onDragStart={(e) => e.preventDefault()}
                          onMouseDown={(e) => {
                            if (e.button === 1) {
                              e.preventDefault();
                              e.stopPropagation();
                              locateCardInPool(card);
                            }
                          }}
                          onAuxClick={(e) => {
                            if (e.button === 1) {
                              e.preventDefault();
                              e.stopPropagation();
                            }
                          }}
                          onPointerDown={(e) => {
                            if (deckGestureMode === 'reorder' && e.button === 0 && totalItems > 1) {
                              e.stopPropagation();
                              beginDeckTrayDrag(e, {
                                mode: 'order',
                                fromIndex: slotIndex,
                                card,
                                count,
                                itemCount: totalItems,
                              });
                            }
                          }}
                          onClick={() => {
                            if (suppressNextDeckClickRef.current) return;
                            addCopy(card);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (count <= 1) setInspect(null);
                            removeCopyAt(slotIndex);
                          }}
                          onMouseEnter={(e) => {
                            if (!deckDragRef.current && !deckStripSlide.isSliding) {
                              setInspect({ card, rect: e.currentTarget.getBoundingClientRect() });
                            }
                          }}
                          onMouseLeave={() => setInspect(null)}
                          title={`Draw #${slotIndex + 1}${isStartHand ? ' (Opening Hand)' : ''} · ${card.name} — ${deckGestureMode === 'slide' ? 'Drag to slide' : 'Drag to reorder'} · Left-click to add · Right-click to remove · Middle-click to locate in Pool`}
                          aria-label={`Draw position ${slotIndex + 1}${isStartHand ? ', opening hand' : ''}: ${card.name}. Middle-click to locate in card pool, left-click to add a copy, right-click to remove.`}
                          className={`relative shrink-0 w-[88px] h-[122px] sm:w-[98px] sm:h-[134px] rounded-[8px] overflow-hidden border-2 bg-[#121014] flex flex-col transition-transform duration-100 shadow-[0_4px_12px_rgba(0,0,0,0.85)] group text-left ${
                            deckGestureMode === 'slide' || totalItems > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                          } ${
                            isDraggedSource
                              ? 'opacity-30 scale-95 border-amber-300'
                              : highlightedDeckSlotIdx === slotIndex ||
                                  (highlightedDeckSlotIdx === null && highlightedDeckCardId === card.id)
                                ? 'ring-4 ring-amber-300 border-amber-200 shadow-[0_0_26px_rgba(251,191,36,0.95)] scale-[1.06] animate-pulse z-10'
                                : isStartHand
                                  ? lvl > 1
                                    ? 'border-cyan-300 ring-1 ring-amber-400/65 hover:scale-[1.03]'
                                    : 'border-amber-400/90 hover:border-amber-200 hover:scale-[1.03]'
                                  : lvl > 1
                                    ? 'border-cyan-400/80 hover:border-cyan-200 hover:scale-[1.03]'
                                    : 'border-[#72767d] hover:border-amber-300 hover:scale-[1.03]'
                          }`}
                        >
                          <div className="relative flex-1 w-full bg-[#0b0d12] overflow-hidden">
                            <FantasyArt
                              artKey={card.artKey}
                              customArtUrl={card.customArtUrl}
                              cachedArtMap={cachedArtMap}
                              alt={card.name}
                              artScale={card.artScale}
                              artPanX={card.artPanX}
                              artPanY={card.artPanY}
                            />
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/35"
                            />

                            {/* Top-left Element Emblem & Level Badge */}
                            <div className="pointer-events-none absolute top-1 left-1 flex items-center gap-1">
                              <ElementEmblem
                                element={card.element}
                                secondaryElement={card.secondaryElement}
                                sizePx={16}
                                className="shadow-[0_0_6px_rgba(0,0,0,0.9)]"
                              />
                              <span
                                className={`px-1 py-px rounded text-[8px] font-display font-extrabold leading-none border ${
                                  lvl > 1
                                    ? 'bg-cyan-500 border-cyan-200 text-[#041418]'
                                    : 'bg-[#15110e]/90 border-[#685338] text-[#e8dac2]'
                                }`}
                              >
                                L{lvl}
                              </span>
                            </div>

                            {/* Top-right Power Orb */}
                            <span
                              className="pointer-events-none absolute top-1 right-1 min-w-[20px] h-[20px] px-1 rounded-full flex items-center justify-center border border-amber-300 font-display text-[9px] font-extrabold text-white tabular-nums shadow-md"
                              style={{ background: 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1d4ed8 58%, #0f172a 100%)' }}
                            >
                              {card.power}
                            </span>

                            {/* Draw order position badge (#1–#5 START vs #6+ DECK) */}
                            <span
                              className={`pointer-events-none absolute bottom-4 right-1 px-1.5 py-0.5 rounded font-display text-[8.5px] font-black leading-none border shadow-md tabular-nums ${
                                isStartHand
                                  ? 'bg-amber-400 border-amber-100 text-[#241a0c]'
                                  : 'bg-[#171310]/92 border-[#6e5638] text-[#e5d6bd]'
                              }`}
                            >
                              #{slotIndex + 1}{isStartHand ? ' START' : ''}
                            </span>

                            {/* Card Name */}
                            <div className="pointer-events-none absolute inset-x-0 bottom-0 px-1 pb-0.5">
                              <div
                                className="truncate text-center font-display text-[8px] sm:text-[8.5px] font-bold tracking-wide text-[#f3dfb6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                                style={card.nameColor ? { color: card.nameColor } : undefined}
                              >
                                {card.name}
                              </div>
                            </div>
                          </div>

                          {/* Bottom ATK | HP Stat Bar */}
                          <div className="grid grid-cols-2 items-center px-1.5 py-0.5 bg-[#191411] border-t border-[#4b3a27] text-[9px] font-display font-bold tabular-nums shrink-0">
                            <span className="inline-flex items-center gap-0.5 text-amber-300 justify-self-start">
                              <AttackStatIcon
                                icon={card.attackIcon}
                                color={card.attackIconColor}
                                sizePx={10}
                              />
                              {card.attack}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-emerald-300 justify-self-end">
                              {card.health}
                              <HealthStatIcon
                                icon={card.healthIcon}
                                color={card.healthIconColor}
                                sizePx={10}
                              />
                            </span>
                          </div>
                        </button>
                        {showInsertAfter && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute -right-[7px] top-0 bottom-0 z-20 flex flex-col items-center"
                          >
                            <span className="px-1 py-px rounded bg-amber-300 text-[#1d1306] font-display text-[7px] font-black leading-none shadow whitespace-nowrap mb-0.5">
                              #{totalItems}
                            </span>
                            <div className="w-[3px] flex-1 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.95)]" />
                          </div>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })
              ) : (
                deckCards.map(({ card, count, firstIndex, stackIndex }, idx) => {
                  const lvl = getCardLevelNumber(card);
                  const totalItems = deckCards.length;
                  const isDraggedSource =
                    deckDrag?.mode === 'stacks' && deckDrag.fromIndex === stackIndex;
                  const showInsertBefore =
                    deckDrag?.mode === 'stacks' &&
                    deckDrag.insertIndex === idx &&
                    deckDrag.fromIndex !== idx &&
                    deckDrag.fromIndex !== idx - 1;
                  const showInsertAfter =
                    idx === totalItems - 1 &&
                    deckDrag?.mode === 'stacks' &&
                    deckDrag.insertIndex === totalItems &&
                    deckDrag.fromIndex !== totalItems - 1;

                  return (
                    <div
                      key={card.id}
                      ref={(el) => {
                        deckItemRefs.current[idx] = el;
                      }}
                      className="relative shrink-0 flex items-center"
                    >
                      {showInsertBefore && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -left-[7px] top-0 bottom-0 z-20 flex flex-col items-center"
                        >
                          <div className="w-[3px] flex-1 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.95)]" />
                        </div>
                      )}
                      <button
                        type="button"
                        draggable={false}
                        data-testid={`deck-tray-stack-${stackIndex}`}
                        onDragStart={(e) => e.preventDefault()}
                        onMouseDown={(e) => {
                          if (e.button === 1) {
                            e.preventDefault();
                            e.stopPropagation();
                            locateCardInPool(card);
                          }
                        }}
                        onAuxClick={(e) => {
                          if (e.button === 1) {
                            e.preventDefault();
                            e.stopPropagation();
                          }
                        }}
                        onPointerDown={(e) => {
                          if (deckGestureMode === 'reorder' && e.button === 0 && totalItems > 1) {
                            e.stopPropagation();
                            beginDeckTrayDrag(e, {
                              mode: 'stacks',
                              fromIndex: stackIndex,
                              card,
                              count,
                              itemCount: totalItems,
                            });
                          }
                        }}
                        onClick={() => {
                          if (suppressNextDeckClickRef.current) return;
                          addCopy(card);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          removeCopy(card.id);
                          if (count <= 1) {
                            setInspect(null);
                          }
                        }}
                        onMouseEnter={(e) => {
                          if (!deckDragRef.current && !deckStripSlide.isSliding) {
                            setInspect({ card, rect: e.currentTarget.getBoundingClientRect() });
                          }
                        }}
                        onMouseLeave={() => setInspect(null)}
                        title={`${card.name} (${count}/${MAX_BATTLE_DECK_COPIES}, starts #${firstIndex + 1}) — ${deckGestureMode === 'slide' ? 'Drag to slide' : 'Drag stack to reorder'} · Left-click to add · Right-click to remove · Middle-click to locate in Pool`}
                        aria-label={`${card.name}, ${count} in deck, first draw position ${firstIndex + 1}. Middle-click to locate in card pool, left-click to add one copy, right-click to remove one copy.`}
                        className={`relative shrink-0 w-[88px] h-[122px] sm:w-[98px] sm:h-[134px] rounded-[8px] overflow-hidden border-2 bg-[#121014] flex flex-col transition-transform duration-100 shadow-[0_4px_12px_rgba(0,0,0,0.85)] group text-left ${
                          deckGestureMode === 'slide' || totalItems > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'
                        } ${
                          isDraggedSource
                            ? 'opacity-30 scale-95 border-amber-300'
                            : highlightedDeckCardId === card.id
                              ? 'ring-4 ring-amber-300 border-amber-200 shadow-[0_0_26px_rgba(251,191,36,0.95)] scale-[1.06] animate-pulse z-10'
                              : lvl > 1
                                ? 'border-cyan-400/85 hover:border-cyan-200 hover:scale-[1.03]'
                                : 'border-[#8b8f96] hover:border-amber-300 hover:scale-[1.03]'
                        }`}
                      >
                        <div className="relative flex-1 w-full bg-[#0b0d12] overflow-hidden">
                          <FantasyArt
                            artKey={card.artKey}
                            customArtUrl={card.customArtUrl}
                            cachedArtMap={cachedArtMap}
                            alt={card.name}
                            artScale={card.artScale}
                            artPanX={card.artPanX}
                            artPanY={card.artPanY}
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/90 via-black/15 to-black/35"
                          />

                          {/* Top-left Element Emblem & Level Badge */}
                          <div className="pointer-events-none absolute top-1 left-1 flex items-center gap-1">
                            <ElementEmblem
                              element={card.element}
                              secondaryElement={card.secondaryElement}
                              sizePx={16}
                              className="shadow-[0_0_6px_rgba(0,0,0,0.9)]"
                            />
                            <span
                              className={`px-1 py-px rounded text-[8px] font-display font-extrabold leading-none border ${
                                lvl > 1
                                  ? 'bg-cyan-500 border-cyan-200 text-[#041418]'
                                  : 'bg-[#15110e]/90 border-[#685338] text-[#e8dac2]'
                              }`}
                            >
                              L{lvl}
                            </span>
                          </div>

                          {/* Top-right Power Orb */}
                          <span
                            className="pointer-events-none absolute top-1 right-1 min-w-[20px] h-[20px] px-1 rounded-full flex items-center justify-center border border-amber-300 font-display text-[9px] font-extrabold text-white tabular-nums shadow-md"
                            style={{ background: 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1d4ed8 58%, #0f172a 100%)' }}
                          >
                            {card.power}
                          </span>

                          {/* First draw slot tag on bottom-left above name */}
                          <span
                            className={`pointer-events-none absolute bottom-4 left-1 px-1 py-0.5 rounded font-display text-[8px] font-black leading-none border shadow-md tabular-nums ${
                              firstIndex < 5
                                ? 'bg-amber-400/95 border-amber-100 text-[#241a0c]'
                                : 'bg-[#171310]/90 border-[#5b472f] text-[#cfc1a8]'
                            }`}
                          >
                            #{firstIndex + 1}
                          </span>

                          {/* Copy count badge */}
                          <span
                            className={`pointer-events-none absolute bottom-4 right-1 px-1.5 py-0.5 rounded font-display text-[9.5px] font-black leading-none border shadow-md tabular-nums ${
                              count > 1
                                ? 'bg-amber-400 border-amber-100 text-[#241a0c]'
                                : 'bg-[#1a1510]/90 border-[#6e5638] text-amber-200'
                            }`}
                          >
                            ×{count}
                          </span>

                          {/* Card Name */}
                          <div className="pointer-events-none absolute inset-x-0 bottom-0 px-1 pb-0.5">
                            <div
                              className="truncate text-center font-display text-[8px] sm:text-[8.5px] font-bold tracking-wide text-[#f3dfb6] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                              style={card.nameColor ? { color: card.nameColor } : undefined}
                            >
                              {card.name}
                            </div>
                          </div>
                        </div>

                        {/* Bottom ATK | HP Stat Bar */}
                        <div className="grid grid-cols-2 items-center px-1.5 py-0.5 bg-[#191411] border-t border-[#4b3a27] text-[9px] font-display font-bold tabular-nums shrink-0">
                          <span className="inline-flex items-center gap-0.5 text-amber-300 justify-self-start">
                            <AttackStatIcon
                              icon={card.attackIcon}
                              color={card.attackIconColor}
                              sizePx={10}
                            />
                            {card.attack}
                          </span>
                          <span className="inline-flex items-center gap-0.5 text-emerald-300 justify-self-end">
                            {card.health}
                            <HealthStatIcon
                              icon={card.healthIcon}
                              color={card.healthIconColor}
                              sizePx={10}
                            />
                          </span>
                        </div>
                      </button>
                      {showInsertAfter && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute -right-[7px] top-0 bottom-0 z-20 flex flex-col items-center"
                        >
                          <div className="w-[3px] flex-1 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.95)]" />
                        </div>
                      )}
                    </div>
                  );
                })
              )}
              </div>
              <button
                type="button"
                aria-label="Slide deck cards right"
                disabled={!deckStripSlide.canScrollRight}
                onClick={() => deckStripSlide.slideBy(280)}
                className="hidden sm:flex w-6 h-[116px] rounded border border-[#5b472f] bg-[#16120f]/95 hover:border-amber-400 text-amber-200 items-center justify-center shrink-0 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </section>

          {/* Save actions */}
          <div className="w-full lg:w-[200px] shrink-0 flex flex-col gap-1.5 justify-center">
            <button
              type="button"
              onClick={() => commitDraft(false, false)}
              className="btn-bronze-gold py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Save className="w-4 h-4" />
              SAVE DECK
            </button>
            <button
              type="button"
              onClick={() => commitDraft(true, false)}
              className="btn-bronze-orange py-2 rounded-lg font-display text-xs font-bold tracking-wider text-white cursor-pointer inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Check className="w-4 h-4" />
              SAVE &amp; EQUIP
            </button>
            <button
              type="button"
              onClick={() => commitDraft(true, true)}
              className="py-1.5 rounded-lg border border-sky-400/60 bg-sky-950/50 hover:bg-sky-900/60 font-display text-[10px] font-bold tracking-wider text-sky-200 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              <Play className="w-3 h-3 fill-current" />
              {campaignMode
                ? campaignMode.stageNumber
                  ? `PLAY STAGE ${campaignMode.stageNumber}`
                  : 'PLAY CAMPAIGN'
                : 'ENTER BATTLE'}
            </button>
            <p className="text-center text-[8.5px] text-[#8a7d6a] leading-tight inline-flex items-center justify-center gap-1">
              <Swords className="w-2.5 h-2.5 shrink-0" />
              MIN {effectiveMinDeckSize} · MAX {effectiveMaxDeckSize} ·{' '}
              {campaignMode ? 'Hero photo becomes Deck Cover' : 'equipped deck powers Battle Mode'}
            </p>
          </div>
        </div>
      </footer>

      {/* GPU-composited Floating dragged deck card preview (no React re-render per mouse pixel) */}
      {deckDrag && (() => {
        const targetIdx =
          deckDrag.insertIndex > deckDrag.fromIndex
            ? deckDrag.insertIndex - 1
            : deckDrag.insertIndex;
        const targetNum = targetIdx + 1;
        const targetLabel =
          deckDrag.mode === 'order'
            ? targetNum <= 5
              ? `→ #${targetNum} START`
              : `→ #${targetNum}`
            : `→ STACK #${targetNum}`;
        return (
          <div
            ref={dragGhostRef}
            aria-hidden="true"
            className="fixed top-0 left-0 z-[75] pointer-events-none flex flex-col items-center gap-1 will-change-transform"
            style={{
              transform: 'translate3d(-9999px, -9999px, 0)',
            }}
          >
            <span
              ref={dragGhostLabelRef}
              className="px-2 py-0.5 rounded bg-amber-300 text-[#1d1306] font-display text-[9px] font-black tracking-wider border border-amber-100 shadow-[0_4px_14px_rgba(0,0,0,0.9)]"
            >
              {targetLabel}
            </span>
            <div className="w-[88px] h-[122px] rounded-[8px] overflow-hidden border-2 border-amber-300 bg-[#121014] flex flex-col shadow-[0_14px_34px_rgba(0,0,0,0.95)]">
              <div className="relative flex-1 w-full bg-[#0b0d12] overflow-hidden">
                <FantasyArt
                  artKey={deckDrag.card.artKey}
                  customArtUrl={deckDrag.card.customArtUrl}
                  cachedArtMap={cachedArtMap}
                  alt={deckDrag.card.name}
                  artScale={deckDrag.card.artScale}
                  artPanX={deckDrag.card.artPanX}
                  artPanY={deckDrag.card.artPanY}
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 px-1 pb-0.5 truncate text-center font-display text-[8px] font-bold text-[#f3dfb6]">
                  {deckDrag.card.name}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
