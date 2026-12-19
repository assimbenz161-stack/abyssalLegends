import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  Film,
  Flame,
  GripVertical,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  Save,
  Search,
  Skull,
  Sparkles,
  Sword,
  Upload,
  X,
} from 'lucide-react';
import type {
  CardAbilitySequenceId,
  CardAttackSequenceId,
  CardData,
  CardEffectRuleMeta,
  CardSummonSequenceId,
  CardWheelSlot,
  CharacterAbilityPreset,
  DeletedArchiveItem,
  SpellEffectConfig,
  SpellEffectKind,
  SpellTargetMode,
  TargetImpactConfig,
  TargetImpactEffectId,
  TargetImpactsMap,
  WheelEffectId,
  WheelShapeId,
} from '../types/game';
import { BattleCardTile } from './BattleCardTile';
import { SpellScrollCard } from './SpellScrollCard';
import { CardScrollWheel, WHEEL_SHAPE_OPTIONS, WheelEffectBadge } from './CardScrollWheel';
import { TargetImpactArtworkThumb } from './TargetImpactOverlay';
import {
  AttackSequenceFrameThumb,
  CardAttackSequenceOverlay,
} from './CardAttackSequenceOverlay';
import { AttackPreviewModal } from './AttackPreviewModal';
import { EffectPreviewModal } from './EffectPreviewModal';
import { SummonPreviewModal } from './SummonPreviewModal';
import { TargetImpactPreviewModal } from './TargetImpactPreviewModal';
import { ElementEmblem } from './PowerSocketIcon';
import { BUNDLED_ART_URLS, BUNDLED_CARD_ART } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import { extractSpellScrollStripFromSheetUrl } from '../game/spellScrollExtractor';
import {
  applyCharacterAbilityPresetToCard,
  applyCrimsonhornLv5ExtractYExample,
  applyTerrabaneDrawAbilityExample,
  cardHasAnyEffects,
  deleteCharacterAbilityPreset,
  getDefaultNextEvolutionCard,
  getEvolutionPackCards,
  loadCharacterAbilityPresets,
  saveNamedCharacterAbilityPreset,
  stripEffectsFromCard,
  upsertAutoSavedCharacterPreset,
} from '../game/cardLogic';
import {
  DEFAULT_SLOT_DURATION_MS,
  EFFECT_GALLERY_ITEMS,
  MIN_SLOT_DURATION_MS,
  WHEEL_EFFECT_META,
  buildEffectTextFromSlots,
  clampSlotDurationMs,
  clampSlotValue,
  getCardWheelSlots,
  getSlotRequiredTurns,
  isWheelSlotActive,
  isWheelSlotUnlocked,
  maxSlotDurationMsForEffect,
  resolveSlotValue,
  stepNonEmptyWheelSlot,
  wheelEffectToModeId,
} from '../game/effectVisuals';
import {
  MAX_SUPER_POWER_CAP_MS,
  MIN_SUPER_POWER_CAP_MS,
  computeSuperPowerStrikeMetrics,
} from '../game/battleGridLogic';
import { preloadExtractZ3SuperFrames } from '../game/extractZ3SuperSheet';
import { SuperPowerHoldOverlay } from './SuperPowerHoldOverlay';
import {
  DEFAULT_CARD_ABILITY_SMOOTHNESS,
  DEFAULT_CARD_ATTACK_SMOOTHNESS,
  DEFAULT_CARD_ATTACK_SPEED,
  DEFAULT_CARD_SUMMON_SMOOTHNESS,
  TERRABANE_EXTRACT_Z1_ID,
  TERRABANE_EXTRACT_Z2_ID,
  SOUL_REAPING_HANDS_ID,
  defaultAbilitySequenceForCard,
  abilitySequenceIdsForCard,
  abilitySequenceOptionsForCard,
  attackSequenceIdsForCard,
  attackSequenceOptionsForCard,
  summonSequenceIdsForCard,
  buildMalakorDefaultExtractYCard,
  cardAbilitySequenceSpec,
  cardAttackSequenceSpec,
  cardSummonSequenceSpec,
  summonSequenceOptionsForCard,
  clampAttackSmoothness,
  clampAttackSpeed,
  resolveBreakoutLocationBgUrl,
  resolveCardAbilityPlayback,
  resolveCardAbilitySequenceId,
  resolveCardAttackPlayback,
  resolveCardAttackSequenceId,
  resolveCardSummonPlayback,
  resolveCardSummonSequenceId,
  resolveExtractAutoLvl3StrikeForCard,
  resolveExtractAutoLvl3Z3HeroForCard,
} from '../game/attackSequences';
import {
  TARGET_IMPACT_TIMING_LABELS,
  artworksForImpactEffect,
  clampImpactSpeed,
  clampImpactTransparency,
  formatImpactSpeedLabel,
  loadPersistedTargetImpacts,
  savePersistedTargetImpacts,
  targetImpactArtworkById,
  targetImpactEffectMeta,
} from '../game/targetImpactVisuals';

interface LibraryAbilitiesAnimationsStudioProps {
  cards: CardData[];
  cachedArtMap: Record<string, string>;
  onUpdateCard?: (card: CardData) => void;
  onReplaceAllCards?: (cards: CardData[]) => void;
  onArchiveDeletedEffects?: (
    entry: Omit<Extract<DeletedArchiveItem, { kind: 'effect' }>, 'id' | 'deletedAt' | 'kind'>
  ) => void;
  targetImpacts?: TargetImpactsMap;
  onUpdateTargetImpacts?: (next: TargetImpactsMap) => void;
  externalPresetsSyncKey?: number;
  onPresetsChanged?: () => void;
  onPlayWithCard?: (card: CardData) => void;
}

type StudioCenterTab = 'ability' | 'summon';
type ExtractYChannel = 'ability' | 'summon' | 'attack';
type StageMode = 'idle' | 'ability' | 'summon' | 'attack' | 'target-impact';

/** Abilities flow remembers the last chosen card across restarts (default: Terrabane LVL 1). */
const ABILITIES_LAST_CARD_STORAGE_KEY = 'abyssal_abilities_last_card_v1';
const ABILITIES_DRAFTS_STORAGE_KEY = 'abyssal_abilities_drafts_v1';
const ABILITIES_TABS_STORAGE_KEY = 'abyssal_abilities_tabs_v1';

/** Unsaved tweak state kept per character/level, so each card has its own settings. */
interface AbilityDraftSnapshot {
  draftSlots: CardWheelSlot[];
  selectedSlotIdx: number;
  wheelShape: WheelShapeId;
  ruleMeta: CardEffectRuleMeta;
  abilitySequenceId: CardAbilitySequenceId;
  abilitySpeed: number;
  abilitySmoothness: number;
  summonSequenceId: CardSummonSequenceId;
  summonSpeed: number;
  summonSmoothness: number;
  attackSequenceId: CardAttackSequenceId;
  attackSpeed: number;
  attackSmoothness: number;
  attackBreakoutShowLocation?: boolean;
  spellTarget?: SpellTargetMode;
  spellEffect?: SpellEffectConfig;
  spellCastTrigger?: CardData['spellCastTrigger'];
  spellImpactEffect?: TargetImpactEffectId;
  spellEffectText?: string;
  spellPowerCost?: number;
  customAbilityStripUrl?: string;
  customAbilityFrameCount?: number;
  customAbilityBoxWidthPct?: number;
  customAbilityBoxHeightPct?: number;
  customAbilityCenterLeftPct?: number;
  customAbilityCenterTopPct?: number;
}

function loadPersistedAbilityDrafts(): Record<string, AbilityDraftSnapshot> {
  try {
    const raw = localStorage.getItem(ABILITIES_DRAFTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, AbilityDraftSnapshot>)
      : {};
  } catch {
    return {};
  }
}

function savePersistedAbilityDrafts(drafts: Record<string, AbilityDraftSnapshot>): void {
  try {
    const entries = Object.entries(drafts).slice(-40);
    localStorage.setItem(ABILITIES_DRAFTS_STORAGE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {}
}

function loadPersistedAbilitiesTabs(): { centerTab: StudioCenterTab; extractChannel: ExtractYChannel } {
  const fallback: { centerTab: StudioCenterTab; extractChannel: ExtractYChannel } = {
    centerTab: 'ability',
    extractChannel: 'ability',
  };
  try {
    const raw = localStorage.getItem(ABILITIES_TABS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<{ centerTab: string; extractChannel: string }>;
    return {
      centerTab: parsed.centerTab === 'summon' ? 'summon' : 'ability',
      extractChannel:
        parsed.extractChannel === 'summon' || parsed.extractChannel === 'attack'
          ? parsed.extractChannel
          : 'ability',
    };
  } catch {
    return fallback;
  }
}

export function cardLevelNumber(card: Pick<CardData, 'id' | 'artKey' | 'name'>): number {
  const fromId = card.id.match(/lvl(\d+)/i)?.[1] ?? card.artKey?.match(/lvl(\d+)/i)?.[1];
  const fromName = card.name?.match(/LVL\s*(\d+)/i)?.[1];
  const parsed = Number(fromId ?? fromName ?? 1);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

/** Groups a card with its LVL 1–6 family (e.g. card-terrabane-lvl2 -> card-terrabane). */
export function characterBaseKey(card: Pick<CardData, 'id' | 'artKey' | 'name'>): string {
  const fromId = card.id.replace(/-lvl\d+$/i, '');
  if (fromId !== card.id) return fromId;
  const fromArt = card.artKey?.replace(/-lvl\d+$/i, '');
  if (fromArt && fromArt !== card.artKey) return fromArt;
  return card.name.replace(/\s*LVL\s*\d+.*$/i, '').trim().toLowerCase() || card.id;
}

export function characterDisplayName(groupCards: CardData[]): string {
  const lowest = [...groupCards].sort((a, b) => cardLevelNumber(a) - cardLevelNumber(b))[0];
  return (lowest?.name ?? 'Card').replace(/\s*LVL\s*\d+.*$/i, '').trim() || 'Card';
}

const DEFAULT_RULE_META: CardEffectRuleMeta = {
  triggerCondition: 'manual',
  targeting: 'single',
  statusDurationTurns: 3,
  maxStacks: 1,
  onTurnStart: 'none',
  environmental: 'none',
  triggerTiming: 'instant',
  durationOnEnemy: 'end-of-turn',
  screenShake: 'none',
};

const FILTER_LABEL_CLASS =
  'block text-[9.5px] font-display font-bold tracking-[0.13em] text-[#b8aa93] mb-1 uppercase';
const FILTER_INPUT_CLASS =
  'bg-[#13100e] border border-[#5b472f] rounded-md px-2.5 py-1.5 text-[11px] text-[#f3ead8] placeholder:text-[#7a6c58] focus:outline-none focus:border-amber-400/80';

const LATEST_MODIFIED_CARD_IDS = [
  'card-spell-soul-reaping',
  'card-glaciermaw-lvl6',
  'card-kitsara-lvl1',
  'card-blightfang-lvl6',
  'card-malakor-lvl6',
  'card-ursarion-lvl1',
  'card-ravenna-lvl1',
  'card-luminara-lvl1',
  'card-thalassor-lvl1',
  'card-vesperion-lvl1',
  'card-kairozen-lvl1',
] as const;

// Auto-version storage key from the list itself + manual bump so newly updated cards
// always surface immediately even if an earlier batch was dismissed.
const CHECKED_RECENT_CARDS_STORAGE_KEY = `abyssal_checked_recent_cards_v4_${LATEST_MODIFIED_CARD_IDS.length}_${LATEST_MODIFIED_CARD_IDS.slice(0, 2).join('_')}`;

function loadCheckedRecentCardIds(): string[] {
  try {
    const raw = localStorage.getItem(CHECKED_RECENT_CARDS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

const SLOT_DURATION_TICKS_SEC = [0.5, 1.0, 1.5, 2.0, 3.0];
const SUPER_POWER_DURATION_TICKS_SEC = [1.0, 2.0, 3.0, 4.0, 5.0, 6.0];

const SPELL_EFFECT_KIND_OPTIONS: { value: SpellEffectKind; label: string }[] = [
  { value: 'slay-below-power', label: 'Destroy Card (Power <= X)' },
  { value: 'slay-below-hp', label: 'Slay Below HP' },
  { value: 'damage', label: 'Direct Damage' },
  { value: 'aoe-damage', label: 'AoE Enemy Damage' },
  { value: 'heal', label: 'Restore Health' },
  { value: 'shield', label: 'Grant Shield (+HP)' },
  { value: 'draw', label: 'Draw Cards' },
  { value: 'gain-power', label: 'Gain Power' },
  { value: 'curse-burn', label: 'Inflict Burn (DoT)' },
  { value: 'curse-poison', label: 'Inflict Poison (DoT)' },
];

const SPELL_TARGET_OPTIONS: { value: SpellTargetMode; label: string }[] = [
  { value: 'enemy-unit', label: 'Enemy Unit (Click Target)' },
  { value: 'ally-unit', label: 'Ally Unit (Click Target)' },
  { value: 'any-unit', label: 'Any Unit (Click Target)' },
  { value: 'all-enemies', label: 'All Enemies (Click Again)' },
  { value: 'all-allies', label: 'All Allies (Click Again)' },
  { value: 'none', label: 'Instant / Self (Click Again)' },
];

const SPELL_CAST_TRIGGER_OPTIONS: {
  value: NonNullable<CardData['spellCastTrigger']>;
  label: string;
}[] = [
  { value: 'on-cast', label: 'On Cast (Unroll Sheet & Resolve)' },
  { value: 'instant-burst', label: 'Instant Arcana Burst (Rapid Resolve)' },
  { value: 'lingering-turn', label: 'Lingering Echo (Turn-End Impact)' },
];

const SPELL_IMPACT_VFX_OPTIONS: { id: TargetImpactEffectId | 'none'; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'curse', label: 'Soul Curse' },
  { id: 'burn', label: 'Burn Flame' },
  { id: 'poison', label: 'Venom Cloud' },
  { id: 'acidic-corrosion', label: 'Acidic Corrosion (General Layer)' },
  { id: 'strike', label: 'Crimson Impact' },
  { id: 'heal', label: 'Divine Heal' },
  { id: 'shield', label: 'Aegis Barrier' },
  { id: 'drain', label: 'Soul Drain' },
  { id: 'overcharge', label: 'Storm Surge' },
];

export const LibraryAbilitiesAnimationsStudio: React.FC<
  LibraryAbilitiesAnimationsStudioProps
> = ({
  cards,
  cachedArtMap,
  onUpdateCard,
  onReplaceAllCards: _onReplaceAllCards,
  onArchiveDeletedEffects,
  targetImpacts: targetImpactsProp,
  onUpdateTargetImpacts,
  externalPresetsSyncKey = 0,
  onPresetsChanged,
  onPlayWithCard,
}) => {
  // ================= STEP 1+2: CHARACTER -> LEVEL (persisted; default Terrabane LVL 1) =================
  const [selectedCardId, setSelectedCardId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(ABILITIES_LAST_CARD_STORAGE_KEY);
      if (saved && cards.some((c) => c.id === saved)) return saved;
    } catch {}
    return (
      cards.find((c) => c.id === 'card-terrabane-lvl1')?.id ??
      cards.find((c) => c.name.toUpperCase().startsWith('TERRABANE'))?.id ??
      cards.find((c) => c.id === 'card-malakor-lvl1')?.id ??
      cards[0]?.id ??
      ''
    );
  });

  const selectedCard = useMemo(
    () => cards.find((c) => c.id === selectedCardId) ?? cards[0] ?? null,
    [cards, selectedCardId]
  );

  const isSpellCard = selectedCard?.cardType === 'spell';

  // Remember the last chosen card so restarting the app returns to it.
  useEffect(() => {
    if (!selectedCard?.id) return;
    try {
      localStorage.setItem(ABILITIES_LAST_CARD_STORAGE_KEY, selectedCard.id);
    } catch {}
  }, [selectedCard?.id]);

  const monsterCount = useMemo(
    () => cards.filter((c) => c.cardType !== 'spell').length,
    [cards]
  );
  const spellCount = useMemo(
    () => cards.filter((c) => c.cardType === 'spell').length,
    [cards]
  );
  const [cardCategoryFilter, setCardCategoryFilter] = useState<'all' | 'unit' | 'spell'>('all');

  const characterGroups = useMemo(() => {
    const groups = new Map<string, CardData[]>();
    for (const card of cards) {
      if (cardCategoryFilter === 'spell' && card.cardType !== 'spell') continue;
      if (cardCategoryFilter === 'unit' && card.cardType === 'spell') continue;
      const base = characterBaseKey(card);
      const list = groups.get(base) ?? [];
      list.push(card);
      groups.set(base, list);
    }
    return [...groups.entries()].map(([base, groupCards]) => ({
      base,
      label: characterDisplayName(groupCards),
      isSpellGroup: groupCards.every((c) => c.cardType === 'spell'),
      cards: [...groupCards].sort((a, b) => cardLevelNumber(a) - cardLevelNumber(b)),
    }));
  }, [cards, cardCategoryFilter]);

  const selectedCharacterGroup = useMemo(
    () =>
      characterGroups.find((g) => selectedCard && g.base === characterBaseKey(selectedCard)) ??
      characterGroups[0] ??
      null,
    [characterGroups, selectedCard]
  );

  // Fast character/spell searchable combobox (filters & ranks prefix matches first).
  const [characterSearch, setCharacterSearch] = useState('');
  const [characterPickerOpen, setCharacterPickerOpen] = useState(false);
  const [characterHighlightIdx, setCharacterHighlightIdx] = useState(0);
  const [checkedRecentIds, setCheckedRecentIds] = useState<string[]>(loadCheckedRecentCardIds);
  const [draggedSlotIdx, setDraggedSlotIdx] = useState<number | null>(null);
  const [dragOverSlotIdx, setDragOverSlotIdx] = useState<number | null>(null);
  const characterPickerRef = React.useRef<HTMLDivElement | null>(null);
  const characterListRef = React.useRef<HTMLDivElement | null>(null);

  const uncheckedRecentCards = useMemo(
    () =>
      LATEST_MODIFIED_CARD_IDS.map((id) => cards.find((c) => c.id === id)).filter(
        (c): c is CardData => Boolean(c) && !checkedRecentIds.includes(c.id)
      ),
    [cards, checkedRecentIds]
  );

  const totalAvailableRecentCount = useMemo(
    () => LATEST_MODIFIED_CARD_IDS.filter((id) => cards.some((c) => c.id === id)).length,
    [cards]
  );

  const handleCheckRecentCard = (cardId: string) => {
    soundEngine.playClick();
    setCheckedRecentIds((prev) => {
      if (prev.includes(cardId)) return prev;
      const next = [...prev, cardId];
      try {
        localStorage.setItem(CHECKED_RECENT_CARDS_STORAGE_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setCharacterSearch('');
    setCharacterPickerOpen(false);
    selectCardAndStash(cardId);
  };

  const handleResetRecentCards = () => {
    soundEngine.playClick();
    setCheckedRecentIds([]);
    try {
      localStorage.removeItem(CHECKED_RECENT_CARDS_STORAGE_KEY);
    } catch {}
  };

  const filteredCharacterGroups = useMemo(() => {
    const q = characterSearch.trim().toLowerCase();
    if (!q) return characterGroups;
    const matches = characterGroups.filter((g) =>
      g.cards.some(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.element.toLowerCase().includes(q) ||
          (c.cardType === 'spell' && 'spell scroll'.includes(q)) ||
          `lv${cardLevelNumber(c)}`.includes(q) ||
          `lvl${cardLevelNumber(c)}`.includes(q) ||
          g.label.toLowerCase().includes(q)
      )
    );
    return [...matches].sort((a, b) => {
      const aExact = a.label.toLowerCase() === q ? 0 : a.label.toLowerCase().startsWith(q) ? 1 : 2;
      const bExact = b.label.toLowerCase() === q ? 0 : b.label.toLowerCase().startsWith(q) ? 1 : 2;
      if (aExact !== bExact) return aExact - bExact;
      return a.label.localeCompare(b.label);
    });
  }, [characterGroups, characterSearch]);

  useEffect(() => {
    setCharacterHighlightIdx(0);
  }, [characterSearch, cardCategoryFilter]);

  useEffect(() => {
    if (!characterPickerOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (characterPickerRef.current && !characterPickerRef.current.contains(e.target as Node)) {
        setCharacterPickerOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocDown);
    return () => document.removeEventListener('mousedown', onDocDown);
  }, [characterPickerOpen]);

  // Per-card draft cache: stash the outgoing card's tweaks before switching so each
  // character/level keeps its own ability + animation settings (persisted across restarts).
  const draftCacheRef = React.useRef<Record<string, AbilityDraftSnapshot>>(
    loadPersistedAbilityDrafts()
  );
  function selectCardAndStash(nextId: string) {
    if (selectedCard?.id && selectedCard.id !== nextId) {
      const snapshot: AbilityDraftSnapshot = {
        draftSlots,
        selectedSlotIdx,
        wheelShape,
        ruleMeta,
        abilitySequenceId,
        abilitySpeed,
        abilitySmoothness,
        summonSequenceId,
        summonSpeed,
        summonSmoothness,
        attackSequenceId,
        attackSpeed,
        attackSmoothness,
        attackBreakoutShowLocation,
        spellTarget,
        spellEffect,
        spellCastTrigger,
        spellImpactEffect,
        spellEffectText,
        spellPowerCost,
        customAbilityStripUrl,
        customAbilityFrameCount,
        customAbilityBoxWidthPct,
        customAbilityBoxHeightPct,
        customAbilityCenterLeftPct,
        customAbilityCenterTopPct,
      };
      draftCacheRef.current = { ...draftCacheRef.current, [selectedCard.id]: snapshot };
      savePersistedAbilityDrafts(draftCacheRef.current);
    }
    setSelectedCardId(nextId);
  }

  const handleChooseCategoryFilter = (nextCat: 'all' | 'unit' | 'spell') => {
    soundEngine.playClick();
    setCardCategoryFilter(nextCat);
    if (nextCat === 'spell' && selectedCard?.cardType !== 'spell') {
      const firstSpell = cards.find((c) => c.cardType === 'spell');
      if (firstSpell) selectCardAndStash(firstSpell.id);
    } else if (nextCat === 'unit' && selectedCard?.cardType === 'spell') {
      const firstMonster =
        cards.find((c) => c.id === 'card-terrabane-lvl1') ??
        cards.find((c) => c.cardType !== 'spell');
      if (firstMonster) selectCardAndStash(firstMonster.id);
    }
  };

  const handleChooseCharacter = (base: string) => {
    const group = characterGroups.find((g) => g.base === base);
    if (!group?.cards.length) return;
    soundEngine.playClick();
    const wantedLevel = selectedCard ? cardLevelNumber(selectedCard) : 1;
    const sameLevel = group.cards.find((c) => cardLevelNumber(c) === wantedLevel);
    selectCardAndStash((sameLevel ?? group.cards[0]).id);
  };

  const handleChooseLevel = (cardId: string) => {
    soundEngine.playClick();
    selectCardAndStash(cardId);
  };

  // ================= COLUMN 2 & 3 WORKSPACE STATE =================
  const [centerTab, setCenterTab] = useState<StudioCenterTab>(() => loadPersistedAbilitiesTabs().centerTab);
  const [extractChannel, setExtractChannel] = useState<ExtractYChannel>(
    () => loadPersistedAbilitiesTabs().extractChannel
  );
  const [showAbilityPickerForFilledSlot, setShowAbilityPickerForFilledSlot] = useState(false);
  useEffect(() => {
    try {
      localStorage.setItem(ABILITIES_TABS_STORAGE_KEY, JSON.stringify({ centerTab, extractChannel }));
    } catch {}
  }, [centerTab, extractChannel]);
  const [stageMode, setStageMode] = useState<StageMode>('idle');
  const [stageReplayToken, setStageReplayToken] = useState(0);
  const [stagePaused, setStagePaused] = useState(false);
  const [stageLoop, setStageLoop] = useState(false);
  const [stage3dEnabled, setStage3dEnabled] = useState(true);
  const [stage3dTilt, setStage3dTilt] = useState({ rx: 3, ry: -5 });
  const [simTurnsSurvived, setSimTurnsSurvived] = useState<number>(2);
  const [studioSimSuperCapMs, setStudioSimSuperCapMs] = useState<number>(MIN_SUPER_POWER_CAP_MS);
  const [studioSuperHold, setStudioSuperHold] = useState<{
    holdMs: number;
    unitCapMs: number;
    effectiveMaxHoldMs: number;
    baseDamage: number;
    launching: boolean;
    launchProgress: number;
  } | null>(null);
  const [transformedPreviewCard, setTransformedPreviewCard] = useState<CardData | null>(null);
  const [wheelScrollPulseActive, setWheelScrollPulseActive] = useState(false);
  const transformTimerRef = React.useRef<number | null>(null);
  const wheelPulseTimerRef = React.useRef<number | null>(null);
  const wheelStageRef = React.useRef<HTMLDivElement | null>(null);
  const studioCardAnchorRef = React.useRef<HTMLDivElement | null>(null);
  const studioEnemyTargetRef = React.useRef<HTMLSpanElement | null>(null);
  const studioSuperRafRef = React.useRef<number | null>(null);
  const studioSuperLaunchRafRef = React.useRef<number | null>(null);
  const studioSuperCleanupRef = React.useRef<(() => void) | null>(null);
  const suppressStageCardClickRef = React.useRef(false);
  const wheelScrollHandlerRef = React.useRef<(dir: 1 | -1) => void>(() => {});

  // Wheel Slots & Shape & Trigger Rule
  const [draftSlots, setDraftSlots] = useState<CardWheelSlot[]>(() =>
    getCardWheelSlots(selectedCard)
  );
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(() => {
    const slots = getCardWheelSlots(selectedCard);
    const nonStrikeActive = slots.findIndex((s, i) => i > 0 && isWheelSlotActive(s) && s.effectId);
    return nonStrikeActive >= 0 ? nonStrikeActive : 1;
  });
  const [wheelShape, setWheelShape] = useState<WheelShapeId>(
    () => selectedCard?.wheelShape ?? 'octagon'
  );
  const [ruleMeta, setRuleMeta] = useState<CardEffectRuleMeta>(
    () => selectedCard?.effectRuleMeta ?? DEFAULT_RULE_META
  );
  const [studioNotice, setStudioNotice] = useState<string | null>(null);
  const [abilityPresets, setAbilityPresets] = useState<CharacterAbilityPreset[]>(() =>
    loadCharacterAbilityPresets()
  );
  const [presetNameDraft, setPresetNameDraft] = useState('');

  useEffect(() => {
    if (!externalPresetsSyncKey) return;
    setAbilityPresets(loadCharacterAbilityPresets());
  }, [externalPresetsSyncKey]);

  // Extract Y Channels: Ability, Summon, Combat Strike
  const [abilitySequenceId, setAbilitySequenceId] = useState<CardAbilitySequenceId>(() =>
    resolveCardAbilitySequenceId(selectedCard)
  );
  const [abilitySpeed, setAbilitySpeed] = useState<number>(() =>
    clampAttackSpeed(selectedCard?.abilitySpeed)
  );
  const [abilitySmoothness, setAbilitySmoothness] = useState<number>(() =>
    clampAttackSmoothness(selectedCard?.abilitySmoothness ?? DEFAULT_CARD_ABILITY_SMOOTHNESS)
  );

  const [summonSequenceId, setSummonSequenceId] = useState<CardSummonSequenceId>(() =>
    resolveCardSummonSequenceId(selectedCard)
  );
  const [summonSpeed, setSummonSpeed] = useState<number>(() =>
    clampAttackSpeed(selectedCard?.summonSpeed)
  );
  const [summonSmoothness, setSummonSmoothness] = useState<number>(() =>
    clampAttackSmoothness(selectedCard?.summonSmoothness ?? DEFAULT_CARD_SUMMON_SMOOTHNESS)
  );

  const [attackSequenceId, setAttackSequenceId] = useState<CardAttackSequenceId>(() =>
    resolveCardAttackSequenceId(selectedCard)
  );
  const [attackSpeed, setAttackSpeed] = useState<number>(() =>
    clampAttackSpeed(selectedCard?.attackSpeed)
  );
  const [attackSmoothness, setAttackSmoothness] = useState<number>(() =>
    clampAttackSmoothness(selectedCard?.attackSmoothness ?? DEFAULT_CARD_ATTACK_SMOOTHNESS)
  );
  const [attackBreakoutShowLocation, setAttackBreakoutShowLocation] = useState<boolean>(() =>
    resolveCardAttackPlayback(selectedCard).showBreakoutLocation
  );

  // Spell Cast Action Studio states (slot-free, strike-free)
  const [spellTarget, setSpellTarget] = useState<SpellTargetMode>(
    () => selectedCard?.spellTarget ?? 'enemy-unit'
  );
  const [spellEffect, setSpellEffect] = useState<SpellEffectConfig>(
    () => selectedCard?.spellEffect ?? { kind: 'damage', value: 120, bonusPower: 0 }
  );
  const [spellCastTrigger, setSpellCastTrigger] = useState<NonNullable<CardData['spellCastTrigger']>>(
    () => selectedCard?.spellCastTrigger ?? 'on-cast'
  );
  const [spellImpactEffect, setSpellImpactEffect] = useState<TargetImpactEffectId | undefined>(
    () => selectedCard?.spellImpactEffect
  );
  const [spellEffectText, setSpellEffectText] = useState<string>(
    () => selectedCard?.effectText ?? ''
  );
  const [spellPowerCost, setSpellPowerCost] = useState<number>(() => selectedCard?.power ?? 2);
  const [customAbilityStripUrl, setCustomAbilityStripUrl] = useState<string>(
    () => selectedCard?.customAbilityStripUrl ?? ''
  );
  const [customAbilityFrameCount, setCustomAbilityFrameCount] = useState<number>(
    () => selectedCard?.customAbilityFrameCount ?? 6
  );
  const [customAbilityBoxWidthPct, setCustomAbilityBoxWidthPct] = useState<number>(
    () => selectedCard?.customAbilityBoxWidthPct ?? 160
  );
  const [customAbilityBoxHeightPct, setCustomAbilityBoxHeightPct] = useState<number>(
    () => selectedCard?.customAbilityBoxHeightPct ?? 160
  );
  const [customAbilityCenterLeftPct, setCustomAbilityCenterLeftPct] = useState<number>(
    () => selectedCard?.customAbilityCenterLeftPct ?? 50
  );
  const [customAbilityCenterTopPct, setCustomAbilityCenterTopPct] = useState<number>(
    () => selectedCard?.customAbilityCenterTopPct ?? 50
  );
  const [spellStageScrollOpen, setSpellStageScrollOpen] = useState(false);
  const [extractingSpellSheet, setExtractingSpellSheet] = useState(false);
  const spellSheetInputRef = React.useRef<HTMLInputElement | null>(null);

  const [selectedExtractStage, setSelectedExtractStage] = useState<number | null>(null);
  const [sheetModalOpen, setSheetModalOpen] = useState(false);

  // Target Impacts (Continuous Burn/Poison/Curse DOT config)
  const [savedTargetImpacts, setSavedTargetImpacts] = useState<TargetImpactsMap>(() =>
    targetImpactsProp ?? loadPersistedTargetImpacts()
  );
  useEffect(() => {
    if (targetImpactsProp) setSavedTargetImpacts(targetImpactsProp);
  }, [targetImpactsProp]);
  const [selectedImpactEffectId, setSelectedImpactEffectId] =
    useState<TargetImpactEffectId>('burn');
  const [draftImpactConfig, setDraftImpactConfig] = useState<TargetImpactConfig>(() =>
    (targetImpactsProp ?? loadPersistedTargetImpacts()).burn
  );
  useEffect(() => {
    setDraftImpactConfig(savedTargetImpacts[selectedImpactEffectId]);
  }, [selectedImpactEffectId, savedTargetImpacts]);

  const hydratedCardIdRef = React.useRef<string | null>(null);

  // Modals
  const [effectPreviewOpen, setEffectPreviewOpen] = useState(false);
  const [attackPreviewOpen, setAttackPreviewOpen] = useState(false);
  const [summonPreviewOpen, setSummonPreviewOpen] = useState(false);
  const [impactPreviewOpen, setImpactPreviewOpen] = useState(false);

  // Hydrate when switching cards in Column 1 — restore this card's own stashed tweaks if any.
  useEffect(() => {
    hydratedCardIdRef.current = selectedCard?.id ?? null;
    const cachedDraft = selectedCard ? draftCacheRef.current[selectedCard.id] : undefined;
    if (cachedDraft) {
      setDraftSlots(cachedDraft.draftSlots);
      setSelectedSlotIdx(cachedDraft.selectedSlotIdx);
      const cachedSlot = cachedDraft.draftSlots[cachedDraft.selectedSlotIdx];
      const cachedHasEffect = Boolean(
        cachedSlot && isWheelSlotActive(cachedSlot) && cachedSlot.effectId
      );
      setShowAbilityPickerForFilledSlot(cachedDraft.selectedSlotIdx > 0 && !cachedHasEffect);
      setWheelShape(cachedDraft.wheelShape);
      setRuleMeta(cachedDraft.ruleMeta);
      setAbilitySequenceId(cachedDraft.abilitySequenceId);
      setAbilitySpeed(clampAttackSpeed(cachedDraft.abilitySpeed));
      setAbilitySmoothness(clampAttackSmoothness(cachedDraft.abilitySmoothness));
      setSummonSequenceId(cachedDraft.summonSequenceId);
      setSummonSpeed(clampAttackSpeed(cachedDraft.summonSpeed));
      setSummonSmoothness(clampAttackSmoothness(cachedDraft.summonSmoothness));
      setAttackSequenceId(cachedDraft.attackSequenceId);
      setAttackSpeed(clampAttackSpeed(cachedDraft.attackSpeed));
      setAttackSmoothness(clampAttackSmoothness(cachedDraft.attackSmoothness));
      setAttackBreakoutShowLocation(
        typeof cachedDraft.attackBreakoutShowLocation === 'boolean'
          ? cachedDraft.attackBreakoutShowLocation
          : true
      );
      setSpellTarget(cachedDraft.spellTarget ?? selectedCard?.spellTarget ?? 'enemy-unit');
      setSpellEffect(
        cachedDraft.spellEffect ??
          selectedCard?.spellEffect ?? { kind: 'damage', value: 120, bonusPower: 0 }
      );
      setSpellCastTrigger(
        cachedDraft.spellCastTrigger ?? selectedCard?.spellCastTrigger ?? 'on-cast'
      );
      setSpellImpactEffect(
        cachedDraft.spellImpactEffect !== undefined
          ? cachedDraft.spellImpactEffect
          : selectedCard?.spellImpactEffect
      );
      setSpellEffectText(cachedDraft.spellEffectText ?? selectedCard?.effectText ?? '');
      setSpellPowerCost(cachedDraft.spellPowerCost ?? selectedCard?.power ?? 2);
      setCustomAbilityStripUrl(
        cachedDraft.customAbilityStripUrl ?? selectedCard?.customAbilityStripUrl ?? ''
      );
      setCustomAbilityFrameCount(
        cachedDraft.customAbilityFrameCount ?? selectedCard?.customAbilityFrameCount ?? 6
      );
      setCustomAbilityBoxWidthPct(
        cachedDraft.customAbilityBoxWidthPct ?? selectedCard?.customAbilityBoxWidthPct ?? 160
      );
      setCustomAbilityBoxHeightPct(
        cachedDraft.customAbilityBoxHeightPct ?? selectedCard?.customAbilityBoxHeightPct ?? 160
      );
      setCustomAbilityCenterLeftPct(
        cachedDraft.customAbilityCenterLeftPct ?? selectedCard?.customAbilityCenterLeftPct ?? 50
      );
      setCustomAbilityCenterTopPct(
        cachedDraft.customAbilityCenterTopPct ?? selectedCard?.customAbilityCenterTopPct ?? 50
      );
      if (selectedCard?.cardType === 'spell') {
        setCenterTab('ability');
      }
      setSelectedExtractStage(null);
      setStageMode('idle');
      setStageLoop(false);
      setStagePaused(false);
      setSpellStageScrollOpen(false);
      setTransformedPreviewCard(null);
      setWheelScrollPulseActive(false);
      setStudioNotice(null);
      return;
    }
    const loadedSlots = getCardWheelSlots(selectedCard);
    setDraftSlots(loadedSlots);
    const nonStrikeIdx = loadedSlots.findIndex(
      (s, i) => i > 0 && isWheelSlotActive(s) && s.effectId
    );
    const initialSlotIdx = nonStrikeIdx >= 0 ? nonStrikeIdx : 1;
    setSelectedSlotIdx(initialSlotIdx);
    const initialHasEffect = Boolean(
      loadedSlots[initialSlotIdx] &&
        isWheelSlotActive(loadedSlots[initialSlotIdx]) &&
        loadedSlots[initialSlotIdx].effectId
    );
    setShowAbilityPickerForFilledSlot(!initialHasEffect);
    setWheelShape(selectedCard?.wheelShape ?? 'octagon');
    setRuleMeta({ ...DEFAULT_RULE_META, ...(selectedCard?.effectRuleMeta ?? {}) });

    setAbilitySequenceId(resolveCardAbilitySequenceId(selectedCard));
    setAbilitySpeed(clampAttackSpeed(selectedCard?.abilitySpeed));
    setAbilitySmoothness(
      clampAttackSmoothness(selectedCard?.abilitySmoothness ?? DEFAULT_CARD_ABILITY_SMOOTHNESS)
    );

    setSummonSequenceId(resolveCardSummonSequenceId(selectedCard));
    setSummonSpeed(clampAttackSpeed(selectedCard?.summonSpeed));
    setSummonSmoothness(
      clampAttackSmoothness(selectedCard?.summonSmoothness ?? DEFAULT_CARD_SUMMON_SMOOTHNESS)
    );

    setAttackSequenceId(resolveCardAttackSequenceId(selectedCard));
    setAttackSpeed(clampAttackSpeed(selectedCard?.attackSpeed));
    setAttackSmoothness(
      clampAttackSmoothness(selectedCard?.attackSmoothness ?? DEFAULT_CARD_ATTACK_SMOOTHNESS)
    );
    setAttackBreakoutShowLocation(resolveCardAttackPlayback(selectedCard).showBreakoutLocation);

    setSpellTarget(selectedCard?.spellTarget ?? 'enemy-unit');
    setSpellEffect(selectedCard?.spellEffect ?? { kind: 'damage', value: 120, bonusPower: 0 });
    setSpellCastTrigger(selectedCard?.spellCastTrigger ?? 'on-cast');
    setSpellImpactEffect(selectedCard?.spellImpactEffect);
    setSpellEffectText(selectedCard?.effectText ?? '');
    setSpellPowerCost(selectedCard?.power ?? 2);
    setCustomAbilityStripUrl(selectedCard?.customAbilityStripUrl ?? '');
    setCustomAbilityFrameCount(selectedCard?.customAbilityFrameCount ?? 6);
    setCustomAbilityBoxWidthPct(selectedCard?.customAbilityBoxWidthPct ?? 160);
    setCustomAbilityBoxHeightPct(selectedCard?.customAbilityBoxHeightPct ?? 160);
    setCustomAbilityCenterLeftPct(selectedCard?.customAbilityCenterLeftPct ?? 50);
    setCustomAbilityCenterTopPct(selectedCard?.customAbilityCenterTopPct ?? 50);
    if (selectedCard?.cardType === 'spell') {
      setCenterTab('ability');
    }

    setSelectedExtractStage(null);
    setStageMode('idle');
    setStageLoop(false);
    setStagePaused(false);
    setSpellStageScrollOpen(false);
    setTransformedPreviewCard(null);
    setWheelScrollPulseActive(false);
    setStudioSimSuperCapMs(MIN_SUPER_POWER_CAP_MS);
    if (studioSuperRafRef.current !== null) {
      cancelAnimationFrame(studioSuperRafRef.current);
      studioSuperRafRef.current = null;
    }
    if (studioSuperLaunchRafRef.current !== null) {
      cancelAnimationFrame(studioSuperLaunchRafRef.current);
      studioSuperLaunchRafRef.current = null;
    }
    studioSuperCleanupRef.current?.();
    studioSuperCleanupRef.current = null;
    setStudioSuperHold(null);
    if (transformTimerRef.current !== null) {
      window.clearTimeout(transformTimerRef.current);
      transformTimerRef.current = null;
    }
    if (wheelPulseTimerRef.current !== null) {
      window.clearTimeout(wheelPulseTimerRef.current);
      wheelPulseTimerRef.current = null;
    }
    setStudioNotice(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedCard?.id]);

  // Persist this card's live tweaks (skipped during switch transitions via hydratedCardIdRef).
  useEffect(() => {
    if (!selectedCard?.id || hydratedCardIdRef.current !== selectedCard.id) return;
    const snapshot: AbilityDraftSnapshot = {
      draftSlots,
      selectedSlotIdx,
      wheelShape,
      ruleMeta,
      abilitySequenceId,
      abilitySpeed,
      abilitySmoothness,
      summonSequenceId,
      summonSpeed,
      summonSmoothness,
      attackSequenceId,
      attackSpeed,
      attackSmoothness,
      attackBreakoutShowLocation,
      spellTarget,
      spellEffect,
      spellCastTrigger,
      spellImpactEffect,
      spellEffectText,
      spellPowerCost,
      customAbilityStripUrl,
      customAbilityFrameCount,
      customAbilityBoxWidthPct,
      customAbilityBoxHeightPct,
      customAbilityCenterLeftPct,
      customAbilityCenterTopPct,
    };
    draftCacheRef.current = { ...draftCacheRef.current, [selectedCard.id]: snapshot };
    savePersistedAbilityDrafts(draftCacheRef.current);
  }, [
    selectedCard?.id,
    draftSlots,
    selectedSlotIdx,
    wheelShape,
    ruleMeta,
    abilitySequenceId,
    abilitySpeed,
    abilitySmoothness,
    summonSequenceId,
    summonSpeed,
    summonSmoothness,
    attackSequenceId,
    attackSpeed,
    attackSmoothness,
    attackBreakoutShowLocation,
    spellTarget,
    spellEffect,
    spellCastTrigger,
    spellImpactEffect,
    spellEffectText,
    spellPowerCost,
    customAbilityStripUrl,
    customAbilityFrameCount,
    customAbilityBoxWidthPct,
    customAbilityBoxHeightPct,
    customAbilityCenterLeftPct,
    customAbilityCenterTopPct,
  ]);

  useEffect(() => {
    const el = wheelStageRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
      e.preventDefault();
      e.stopPropagation();
      wheelScrollHandlerRef.current(e.deltaY >= 0 ? 1 : -1);
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', onNativeWheel);
    };
  }, []);

  useEffect(() => {
    preloadExtractZ3SuperFrames();
    return () => {
      if (transformTimerRef.current !== null) {
        window.clearTimeout(transformTimerRef.current);
      }
      if (wheelPulseTimerRef.current !== null) {
        window.clearTimeout(wheelPulseTimerRef.current);
      }
      if (studioSuperRafRef.current !== null) {
        cancelAnimationFrame(studioSuperRafRef.current);
      }
      if (studioSuperLaunchRafRef.current !== null) {
        cancelAnimationFrame(studioSuperLaunchRafRef.current);
      }
      studioSuperCleanupRef.current?.();
    };
  }, []);

  // Auto-clear one-shot stage animations back to idle unless looping or frozen on a frame
  useEffect(() => {
    if (
      stageLoop ||
      stagePaused ||
      selectedExtractStage !== null ||
      stageMode === 'idle' ||
      stageMode === 'target-impact'
    ) {
      return;
    }
    const cardSnapshot: CardData = {
      ...(selectedCard ?? { id: 'preview' }),
      abilitySequence: abilitySequenceId,
      abilitySpeed,
      abilitySmoothness,
      customAbilityStripUrl: customAbilityStripUrl || undefined,
      customAbilityFrameCount: customAbilityStripUrl ? customAbilityFrameCount : undefined,
      summonSequence: summonSequenceId,
      summonSpeed,
      summonSmoothness,
      attackSequence: attackSequenceId,
      attackSpeed,
      attackSmoothness,
    } as CardData;

    const ms =
      stageMode === 'ability'
        ? resolveCardAbilityPlayback(cardSnapshot).durationMs
        : stageMode === 'summon'
          ? resolveCardSummonPlayback(cardSnapshot).durationMs
          : resolveCardAttackPlayback(cardSnapshot).durationMs;

    const timer = window.setTimeout(() => {
      setStageMode('idle');
    }, ms + 60);
    return () => window.clearTimeout(timer);
  }, [
    stageMode,
    stageReplayToken,
    stageLoop,
    stagePaused,
    selectedExtractStage,
    selectedCard,
    abilitySequenceId,
    abilitySpeed,
    abilitySmoothness,
    summonSequenceId,
    summonSpeed,
    summonSmoothness,
    attackSequenceId,
    attackSpeed,
    attackSmoothness,
  ]);

  const currentSlot = draftSlots[selectedSlotIdx] ?? draftSlots[1];
  const activeSlotEffectId: WheelEffectId | null =
    currentSlot && isWheelSlotActive(currentSlot) ? currentSlot.effectId : null;
  const activeEffectMeta = activeSlotEffectId ? WHEEL_EFFECT_META[activeSlotEffectId] : null;
  const activeSlotValue = activeSlotEffectId
    ? resolveSlotValue(currentSlot, activeSlotEffectId)
    : 0;
  useEffect(() => {
    if (
      activeSlotEffectId === 'acidic-corrosion' ||
      activeSlotEffectId === 'burn' ||
      activeSlotEffectId === 'poison' ||
      activeSlotEffectId === 'curse'
    ) {
      setSelectedImpactEffectId(activeSlotEffectId);
    }
  }, [activeSlotEffectId]);
  const activeSlotDurationSec = Number(
    (
      clampSlotDurationMs(
        currentSlot?.durationMs ?? DEFAULT_SLOT_DURATION_MS,
        activeSlotEffectId
      ) / 1000
    ).toFixed(1)
  );

  const resolvedAbilitySpec = useMemo(
    () => cardAbilitySequenceSpec(abilitySequenceId),
    [abilitySequenceId]
  );
  const resolvedSummonSpec = useMemo(
    () => cardSummonSequenceSpec(summonSequenceId),
    [summonSequenceId]
  );
  const resolvedAttackSpec = useMemo(
    () => cardAttackSequenceSpec(attackSequenceId),
    [attackSequenceId]
  );

  const activeExtractSpec =
    centerTab === 'summon'
      ? resolvedSummonSpec
      : selectedSlotIdx === 0 || extractChannel === 'attack'
        ? resolvedAttackSpec
        : resolvedAbilitySpec;

  const activeImpactMeta = useMemo(
    () => targetImpactEffectMeta(selectedImpactEffectId),
    [selectedImpactEffectId]
  );
  const availableImpactArtworks = useMemo(
    () => artworksForImpactEffect(selectedImpactEffectId),
    [selectedImpactEffectId]
  );
  const activeImpactArtwork = useMemo(
    () => targetImpactArtworkById(draftImpactConfig.artworkId),
    [draftImpactConfig.artworkId]
  );

  // ================= PERSISTENCE HANDLERS =================
  const persistCardConfig = (
    nextSlots: CardWheelSlot[],
    nextShape: WheelShapeId,
    nextMeta: CardEffectRuleMeta,
    nextAbilitySeq: CardAbilitySequenceId,
    nextAbilitySpd: number,
    nextAbilitySm: number,
    nextSummonSeq: CardSummonSequenceId,
    nextSummonSpd: number,
    nextSummonSm: number,
    nextAttackSeq: CardAttackSequenceId,
    nextAttackSpd: number,
    nextAttackSm: number,
    noticeText?: string,
    nextBreakoutShowLocation?: boolean
  ): CardData | null => {
    if (!selectedCard) return null;

    if (selectedCard.cardType === 'spell') {
      const updatedSpell: CardData = {
        ...selectedCard,
        power: Math.max(0, Math.min(10, Math.round(spellPowerCost))),
        effectText: spellEffectText.trim() || selectedCard.effectText,
        effectSlots: undefined,
        wheelShape: undefined,
        effectRuleMeta: undefined,
        drawOnSummon: undefined,
        attackMode: undefined,
        spellTarget,
        spellEffect,
        spellCastTrigger,
        spellImpactEffect,
        abilitySequence: nextAbilitySeq,
        abilitySpeed: clampAttackSpeed(nextAbilitySpd),
        abilitySmoothness: clampAttackSmoothness(nextAbilitySm),
        customAbilityStripUrl: customAbilityStripUrl || undefined,
        customAbilityFrameCount: customAbilityStripUrl ? customAbilityFrameCount : undefined,
        customAbilityBoxWidthPct,
        customAbilityBoxHeightPct,
        customAbilityCenterLeftPct,
        customAbilityCenterTopPct,
      };
      onUpdateCard?.(updatedSpell);
      if (noticeText) setStudioNotice(noticeText);
      return updatedSpell;
    }

    const primaryActive =
      nextSlots.find((s, i) => i > 0 && isWheelSlotActive(s)) ??
      nextSlots.find((s) => isWheelSlotActive(s));
    const focusEffId =
      nextSlots[selectedSlotIdx]?.effectId ?? primaryActive?.effectId ?? 'strike';
    const syncedMode = wheelEffectToModeId(focusEffId);

    const resolvedBreakoutShowLocation =
      typeof nextBreakoutShowLocation === 'boolean'
        ? nextBreakoutShowLocation
        : attackBreakoutShowLocation;
    const updatedCard: CardData = {
      ...selectedCard,
      wheelShape: nextShape,
      effectRuleMeta: nextMeta,
      effectSlots: nextSlots,
      attackMode: syncedMode,
      effectText: buildEffectTextFromSlots(nextSlots),
      drawOnSummon: undefined,
      abilitySequence: nextAbilitySeq,
      abilitySpeed: clampAttackSpeed(nextAbilitySpd),
      abilitySmoothness: clampAttackSmoothness(nextAbilitySm),
      summonSequence: nextSummonSeq,
      summonSpeed: clampAttackSpeed(nextSummonSpd),
      summonSmoothness: clampAttackSmoothness(nextSummonSm),
      attackSequence: nextAttackSeq,
      attackSpeed: clampAttackSpeed(nextAttackSpd),
      attackSmoothness: clampAttackSmoothness(nextAttackSm),
      attackBreakoutShowLocation: resolvedBreakoutShowLocation,
    };

    onUpdateCard?.(updatedCard);
    setAbilityPresets(upsertAutoSavedCharacterPreset(updatedCard));
    onPresetsChanged?.();

    if (noticeText) setStudioNotice(noticeText);
    return updatedCard;
  };

  const applyPresetToSelectedCard = (preset: CharacterAbilityPreset) => {
    if (!selectedCard) return;
    soundEngine.playClick();
    const updatedCard = applyCharacterAbilityPresetToCard(selectedCard, preset);
    onUpdateCard?.(updatedCard);
    const nextSlots = getCardWheelSlots(updatedCard);
    setDraftSlots(nextSlots);
    const nonStrikeIdx = nextSlots.findIndex(
      (s, i) => i > 0 && isWheelSlotActive(s) && s.effectId
    );
    setSelectedSlotIdx(nonStrikeIdx >= 0 ? nonStrikeIdx : 1);
    setWheelShape(updatedCard.wheelShape ?? 'octagon');
    setRuleMeta({ ...DEFAULT_RULE_META, ...(updatedCard.effectRuleMeta ?? {}) });
    setAbilitySequenceId(resolveCardAbilitySequenceId(updatedCard));
    setAbilitySpeed(clampAttackSpeed(updatedCard.abilitySpeed));
    setAbilitySmoothness(
      clampAttackSmoothness(updatedCard.abilitySmoothness ?? DEFAULT_CARD_ABILITY_SMOOTHNESS)
    );
    setSummonSequenceId(resolveCardSummonSequenceId(updatedCard));
    setSummonSpeed(clampAttackSpeed(updatedCard.summonSpeed));
    setSummonSmoothness(
      clampAttackSmoothness(updatedCard.summonSmoothness ?? DEFAULT_CARD_SUMMON_SMOOTHNESS)
    );
    setAttackSequenceId(resolveCardAttackSequenceId(updatedCard));
    setAttackSpeed(clampAttackSpeed(updatedCard.attackSpeed));
    setAttackSmoothness(
      clampAttackSmoothness(updatedCard.attackSmoothness ?? DEFAULT_CARD_ATTACK_SMOOTHNESS)
    );
    setAttackBreakoutShowLocation(resolveCardAttackPlayback(updatedCard).showBreakoutLocation);
    setStudioNotice(`Loaded preset "${preset.name}" onto ${selectedCard.name}.`);
  };

  const handleSaveNamedPreset = () => {
    if (!selectedCard) return;
    soundEngine.playClick();
    const updatedCard: CardData = {
      ...selectedCard,
      wheelShape,
      effectRuleMeta: ruleMeta,
      effectSlots: draftSlots,
      effectText: buildEffectTextFromSlots(draftSlots),
      abilitySequence: abilitySequenceId,
      abilitySpeed,
      abilitySmoothness,
      summonSequence: summonSequenceId,
      summonSpeed,
      summonSmoothness,
      attackSequence: attackSequenceId,
      attackSpeed,
      attackSmoothness,
      attackBreakoutShowLocation,
    };
    const nextName =
      presetNameDraft.trim() ||
      `${selectedCard.name} · ${buildEffectTextFromSlots(draftSlots).split('\n')[0] || 'Custom'}`;
    const nextPresets = saveNamedCharacterAbilityPreset(nextName, updatedCard);
    setAbilityPresets(nextPresets);
    setPresetNameDraft('');
    onPresetsChanged?.();
    setStudioNotice(`Saved ability preset "${nextName}".`);
  };

  const handleDeletePreset = (presetId: string) => {
    soundEngine.playClick();
    const nextPresets = deleteCharacterAbilityPreset(presetId);
    setAbilityPresets(nextPresets);
    onPresetsChanged?.();
  };

  const handleSaveCard = (customNotice?: string): CardData | null => {
    soundEngine.playClick();
    if (!selectedCard) return null;
    if (selectedCard.cardType === 'spell') {
      return persistCardConfig(
        draftSlots,
        wheelShape,
        ruleMeta,
        abilitySequenceId,
        abilitySpeed,
        abilitySmoothness,
        summonSequenceId,
        summonSpeed,
        summonSmoothness,
        attackSequenceId,
        attackSpeed,
        attackSmoothness,
        customNotice ?? `Saved Spell Action & Cast Animation settings onto ${selectedCard.name}.`
      );
    }
    const label = activeEffectMeta
      ? `${activeEffectMeta.label} (${activeEffectMeta.formatShortDetail(activeSlotValue)})`
      : 'Wheel configuration';
    return persistCardConfig(
      draftSlots,
      wheelShape,
      ruleMeta,
      abilitySequenceId,
      abilitySpeed,
      abilitySmoothness,
      summonSequenceId,
      summonSpeed,
      summonSmoothness,
      attackSequenceId,
      attackSpeed,
      attackSmoothness,
      customNotice ?? `Saved ${label} & animation settings onto ${selectedCard.name}.`
    );
  };

  const handleSpellSheetUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setExtractingSpellSheet(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image'));
        reader.readAsDataURL(file);
      });
      const dims = await new Promise<{ w: number; h: number }>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({ w: img.naturalWidth || 1, h: img.naturalHeight || 1 });
        img.onerror = () => reject(new Error('Invalid image'));
        img.src = dataUrl;
      });
      if (dims.w >= dims.h * 3.4) {
        const estimatedFrames = Math.max(1, Math.min(12, Math.round(dims.w / dims.h)));
        setCustomAbilityStripUrl(dataUrl);
        setCustomAbilityFrameCount(estimatedFrames);
        setAbilitySequenceId('custom-movie-ability');
        setStudioNotice(
          `Loaded ${estimatedFrames}-frame horizontal spell strip onto ${selectedCard?.name ?? 'spell'}. Click Save Setting on That Card to keep it.`
        );
      } else {
        const extracted = await extractSpellScrollStripFromSheetUrl(dataUrl, {
          adaptiveBackground: true,
        });
        setCustomAbilityStripUrl(extracted.stripDataUrl);
        setCustomAbilityFrameCount(extracted.frameCount || 6);
        setAbilitySequenceId('custom-movie-ability');
        setStudioNotice(
          `Extracted 6-frame RGBA Spell Cast strip from sprite sheet! Click Test Spell Cast or Save Setting on That Card.`
        );
      }
      setSelectedExtractStage(null);
      setStagePaused(false);
      setStageMode('ability');
      setSpellStageScrollOpen(true);
      setStageReplayToken((t) => t + 1);
    } catch {
      setStudioNotice('Could not extract spell sheet — please upload a PNG/WebP 3×2 sheet or 6-frame strip.');
    } finally {
      setExtractingSpellSheet(false);
    }
  };

  const handlePlayGameWithCard = () => {
    if (!selectedCard) return;
    const savedCard = handleSaveCard(
      `Prepared ${selectedCard.name} (#1 first × 4 copies) and launching Battle Mode…`
    );
    if (savedCard && onPlayWithCard) {
      onPlayWithCard(savedCard);
    }
  };

  const handleToggleStrikeSlot = () => {
    soundEngine.playClick();
    const strikeIdx = draftSlots.findIndex((s) => s.effectId === 'strike');
    const targetIdx = strikeIdx >= 0 ? strikeIdx : 0;
    const nextSlots = draftSlots.map((slot, idx) =>
      idx === targetIdx ? { ...slot, effectId: 'strike' as const, enabled: !slot.enabled } : slot
    );
    setDraftSlots(nextSlots);
    persistCardConfig(
      nextSlots,
      wheelShape,
      ruleMeta,
      abilitySequenceId,
      abilitySpeed,
      abilitySmoothness,
      summonSequenceId,
      summonSpeed,
      summonSmoothness,
      attackSequenceId,
      attackSpeed,
      attackSmoothness,
      `Strike Mode ${nextSlots[targetIdx].enabled ? 'enabled' : 'disabled'} on ${selectedCard?.name}.`
    );
  };

  const handleSelectGalleryEffect = (effectId: WheelEffectId) => {
    soundEngine.playClick();
    const isStrikeSelected = draftSlots[selectedSlotIdx]?.effectId === 'strike';
    const fallbackIdx = draftSlots.findIndex((s) => s.effectId !== 'strike');
    const targetIdx = isStrikeSelected ? (fallbackIdx >= 0 ? fallbackIdx : 1) : selectedSlotIdx;
    if (isStrikeSelected) setSelectedSlotIdx(targetIdx);
    const nextSlots = draftSlots.map((slot, idx) =>
      idx === targetIdx
        ? {
            ...slot,
            effectId,
            enabled: true,
            durationMs:
              effectId === 'super-power'
                ? slot.effectId === 'super-power'
                  ? clampSlotDurationMs(slot.durationMs || MAX_SUPER_POWER_CAP_MS, 'super-power')
                  : MAX_SUPER_POWER_CAP_MS
                : clampSlotDurationMs(slot.durationMs || DEFAULT_SLOT_DURATION_MS, effectId),
            value: clampSlotValue(effectId, slot.effectId === effectId ? slot.value : undefined),
            ...(effectId === 'transform'
              ? {
                  requiredTurns: clampSlotValue(
                    'transform',
                    slot.effectId === 'transform' ? slot.requiredTurns ?? slot.value : undefined
                  ),
                  targetCardId:
                    slot.targetCardId ??
                    (selectedCard ? getDefaultNextEvolutionCard(selectedCard, cards)?.id : undefined),
                }
              : {}),
          }
        : slot
    );
    setDraftSlots(nextSlots);
    setStudioNotice(null);
  };

  const handleClearSlot = (slotIdx: number) => {
    const removedSlot = draftSlots[slotIdx];
    if (!removedSlot || removedSlot.effectId === 'strike') return;
    soundEngine.playClick();
    if (selectedCard && removedSlot?.effectId) {
      onArchiveDeletedEffects?.({
        title: `${selectedCard.name} · Slot ${slotIdx + 1} (${WHEEL_EFFECT_META[removedSlot.effectId].label})`,
        summary: `Removed ${WHEEL_EFFECT_META[removedSlot.effectId].label} from Wheel Slot ${slotIdx + 1} on ${selectedCard.name}.`,
        scope: 'wheel-slot',
        cardSnapshots: [selectedCard],
      });
    }
    const nextSlots = draftSlots.map((slot, idx) =>
      idx === slotIdx ? { ...slot, effectId: null, enabled: false, value: undefined } : slot
    );
    setDraftSlots(nextSlots);
    persistCardConfig(
      nextSlots,
      wheelShape,
      ruleMeta,
      abilitySequenceId,
      abilitySpeed,
      abilitySmoothness,
      summonSequenceId,
      summonSpeed,
      summonSmoothness,
      attackSequenceId,
      attackSpeed,
      attackSmoothness,
      `Cleared Slot ${slotIdx + 1} on ${selectedCard?.name}.`
    );
  };

  const handleReorderSlots = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= draftSlots.length ||
      toIdx >= draftSlots.length
    ) {
      return;
    }
    soundEngine.playClick();
    const reordered = [...draftSlots];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    const nextSlots = reordered.map((slot, idx) => ({
      ...slot,
      slotNumber: idx + 1,
    }));
    let nextSelectedIdx = selectedSlotIdx;
    if (selectedSlotIdx === fromIdx) {
      nextSelectedIdx = toIdx;
    } else if (fromIdx < selectedSlotIdx && toIdx >= selectedSlotIdx) {
      nextSelectedIdx = selectedSlotIdx - 1;
    } else if (fromIdx > selectedSlotIdx && toIdx <= selectedSlotIdx) {
      nextSelectedIdx = selectedSlotIdx + 1;
    }
    setDraftSlots(nextSlots);
    setSelectedSlotIdx(nextSelectedIdx);
    persistCardConfig(
      nextSlots,
      wheelShape,
      ruleMeta,
      abilitySequenceId,
      abilitySpeed,
      abilitySmoothness,
      summonSequenceId,
      summonSpeed,
      summonSmoothness,
      attackSequenceId,
      attackSpeed,
      attackSmoothness,
      `Moved Slot ${fromIdx + 1} to Slot ${toIdx + 1} on ${selectedCard?.name}.`
    );
  };

  const handleClearExtraSlots = () => {
    soundEngine.playClick();
    if (selectedCard && draftSlots.some((s) => s.effectId !== 'strike' && Boolean(s.effectId))) {
      onArchiveDeletedEffects?.({
        title: `${selectedCard.name} · Non-Strike Wheel Slots`,
        summary: `Cleared non-Strike wheel abilities from ${selectedCard.name}.`,
        scope: 'wheel-slot',
        cardSnapshots: [selectedCard],
      });
    }
    const nextSlots = draftSlots.map((slot) =>
      slot.effectId === 'strike' ? slot : { ...slot, effectId: null, enabled: false, value: undefined }
    );
    const nextSelectedIdx = nextSlots.findIndex((s) => s.effectId !== 'strike');
    setDraftSlots(nextSlots);
    setSelectedSlotIdx(nextSelectedIdx >= 0 ? nextSelectedIdx : 1);
    persistCardConfig(
      nextSlots,
      wheelShape,
      ruleMeta,
      abilitySequenceId,
      abilitySpeed,
      abilitySmoothness,
      summonSequenceId,
      summonSpeed,
      summonSmoothness,
      attackSequenceId,
      attackSpeed,
      attackSmoothness,
      `Cleared Slots 2–5 on ${selectedCard?.name}.`
    );
  };

  const handleResetSelectedCardToDefault = () => {
    soundEngine.playClick();
    if (!selectedCard) return;

    if (selectedCard.cardType === 'spell') {
      const defaultSeq = defaultAbilitySequenceForCard(selectedCard);
      const nextSpell: CardData = {
        ...selectedCard,
        abilitySequence: defaultSeq,
        abilitySpeed: 1,
        abilitySmoothness: DEFAULT_CARD_ABILITY_SMOOTHNESS,
        customAbilityStripUrl: undefined,
        customAbilityFrameCount: undefined,
        customAbilityBoxWidthPct: undefined,
        customAbilityBoxHeightPct: undefined,
        customAbilityCenterLeftPct: undefined,
        customAbilityCenterTopPct: undefined,
        spellCastTrigger: 'on-cast',
      };
      delete draftCacheRef.current[selectedCard.id];
      savePersistedAbilityDrafts(draftCacheRef.current);
      onUpdateCard?.(nextSpell);
      setAbilitySequenceId(defaultSeq);
      setAbilitySpeed(1);
      setAbilitySmoothness(DEFAULT_CARD_ABILITY_SMOOTHNESS);
      setCustomAbilityStripUrl('');
      setCustomAbilityFrameCount(6);
      setCustomAbilityBoxWidthPct(160);
      setCustomAbilityBoxHeightPct(160);
      setCustomAbilityCenterLeftPct(50);
      setCustomAbilityCenterTopPct(50);
      setSpellCastTrigger('on-cast');
      setSpellTarget(nextSpell.spellTarget ?? 'enemy-unit');
      setSpellEffect(nextSpell.spellEffect ?? { kind: 'damage', value: 120, bonusPower: 0 });
      setSpellImpactEffect(nextSpell.spellImpactEffect);
      setSpellEffectText(nextSpell.effectText);
      setSpellPowerCost(nextSpell.power);
      setSelectedExtractStage(null);
      setStageMode('idle');
      setSpellStageScrollOpen(false);
      setStudioNotice(`Restored ${selectedCard.name} to cloned 6-frame Scroll Unroll defaults.`);
      return;
    }

    const isTerrabane =
      selectedCard.id.startsWith('card-terrabane-') ||
      selectedCard.name.toUpperCase().startsWith('TERRABANE');
    const isMalakor =
      selectedCard.id === 'card-malakor-lvl1' ||
      selectedCard.id === 'card-malakor-lvl2' ||
      selectedCard.id === 'card-malakor-lvl3' ||
      selectedCard.name.toUpperCase() === 'MALAKOR LVL 1' ||
      selectedCard.name.toUpperCase() === 'MALAKOR LVL 2' ||
      selectedCard.name.toUpperCase() === 'MALAKOR LVL 3';

    let nextCard: CardData;
    if (isTerrabane) {
      nextCard = applyTerrabaneDrawAbilityExample(selectedCard);
    } else if (isMalakor) {
      nextCard = buildMalakorDefaultExtractYCard(selectedCard);
    } else if (selectedCard.id === 'card-crimsonhorn-lvl5') {
      nextCard = applyCrimsonhornLv5ExtractYExample(selectedCard);
    } else {
      if (cardHasAnyEffects(selectedCard)) {
        onArchiveDeletedEffects?.({
          title: `${selectedCard.name} · All Card Effects`,
          summary: `Cleared all wheel slots and custom effect rules from ${selectedCard.name}.`,
          scope: 'card-effects',
          cardSnapshots: [selectedCard],
        });
      }
      nextCard = stripEffectsFromCard(selectedCard);
    }

    // Reset wins over any stashed unsaved draft for this card.
    delete draftCacheRef.current[selectedCard.id];
    savePersistedAbilityDrafts(draftCacheRef.current);
    onUpdateCard?.(nextCard);
    const nextSlots = getCardWheelSlots(nextCard);
    setDraftSlots(nextSlots);
    const nonStrikeIdx = nextSlots.findIndex((s, i) => i > 0 && isWheelSlotActive(s) && s.effectId);
    setSelectedSlotIdx(nonStrikeIdx >= 0 ? nonStrikeIdx : 1);
    setWheelShape(nextCard.wheelShape ?? 'octagon');
    setRuleMeta(nextCard.effectRuleMeta ?? DEFAULT_RULE_META);
    setAbilitySequenceId(resolveCardAbilitySequenceId(nextCard));
    setAbilitySpeed(clampAttackSpeed(nextCard.abilitySpeed));
    setAbilitySmoothness(
      clampAttackSmoothness(nextCard.abilitySmoothness ?? DEFAULT_CARD_ABILITY_SMOOTHNESS)
    );
    setSummonSequenceId(resolveCardSummonSequenceId(nextCard));
    setSummonSpeed(clampAttackSpeed(nextCard.summonSpeed));
    setSummonSmoothness(
      clampAttackSmoothness(nextCard.summonSmoothness ?? DEFAULT_CARD_SUMMON_SMOOTHNESS)
    );
    setAttackSequenceId(resolveCardAttackSequenceId(nextCard));
    setAttackSpeed(clampAttackSpeed(nextCard.attackSpeed));
    setAttackSmoothness(
      clampAttackSmoothness(nextCard.attackSmoothness ?? DEFAULT_CARD_ATTACK_SMOOTHNESS)
    );
    setAttackBreakoutShowLocation(resolveCardAttackPlayback(nextCard).showBreakoutLocation);
    setSelectedExtractStage(null);
    setStageMode('idle');

    setStudioNotice(
      isTerrabane
        ? `Restored ${selectedCard.name} to default Slot 2 Draw : 1 Card & Extract Y animations.`
        : isMalakor
          ? `Restored ${selectedCard.name} to default Field Drag ability${selectedCard.id === 'card-malakor-lvl1' ? ' & Extract Y Summon / Caldera Strike' : ''}.`
          : `Reset ${selectedCard.name} abilities to default.`
    );
  };

  const handleSaveTargetImpact = () => {
    soundEngine.playClick();
    const normalized: TargetImpactConfig = {
      effectId: selectedImpactEffectId,
      artworkId: draftImpactConfig.artworkId,
      timing: draftImpactConfig.timing,
      speed: clampImpactSpeed(draftImpactConfig.speed),
      transparency: clampImpactTransparency(draftImpactConfig.transparency),
    };
    const nextMap: TargetImpactsMap = {
      ...savedTargetImpacts,
      [selectedImpactEffectId]: normalized,
    };
    setSavedTargetImpacts(nextMap);
    savePersistedTargetImpacts(nextMap);
    onUpdateTargetImpacts?.(nextMap);
    setStudioNotice(
      `Saved ${activeImpactMeta.title}: ${activeImpactArtwork.shortName} (${TARGET_IMPACT_TIMING_LABELS[normalized.timing]} · ${formatImpactSpeedLabel(normalized.speed)} · ${normalized.transparency}%).`
    );
  };

  // ================= SCROLL → CLICK INTERACTIVE STAGE HANDLERS =================
  const triggerSlotAnimationOnStage = (slotIdx: number) => {
    const slot = draftSlots[slotIdx];
    if (!slot || !isWheelSlotActive(slot) || !slot.effectId) return;

    if (!isWheelSlotUnlocked(slot, simTurnsSurvived)) {
      const req = getSlotRequiredTurns(slot);
      setStudioNotice(
        `Slot ${slot.slotNumber} Transformation is locked until Turn ${req + 1} (currently ${simTurnsSurvived}/${req} turns survived).`
      );
      return;
    }

    soundEngine.playCardOverlay();
    setSelectedExtractStage(null);
    setStagePaused(false);
    setStageLoop(false);
    if (transformTimerRef.current !== null) {
      window.clearTimeout(transformTimerRef.current);
      transformTimerRef.current = null;
    }

    if (slot.effectId === 'transform' && selectedCard) {
      const targetCard =
        (slot.targetCardId ? cards.find((c) => c.id === slot.targetCardId) : undefined) ??
        getDefaultNextEvolutionCard(selectedCard, cards);
      if (targetCard) {
        setTransformedPreviewCard(targetCard);
        setStageMode('idle');
        setStageReplayToken((t) => t + 1);
        setStudioNotice(
          `In-Place Evolution: ${selectedCard.name} → ${targetCard.name}!`
        );
        transformTimerRef.current = window.setTimeout(() => {
          setTransformedPreviewCard(null);
          transformTimerRef.current = null;
        }, 1750);
        return;
      }
    }

    setTransformedPreviewCard(null);
    if (slot.effectId === 'drag') {
      const dragsPerTurn = resolveSlotValue(slot, 'drag');
      setStageMode('idle');
      setStudioNotice(
        `Field Drag: allows dragging this monster across Player Slots up to ${dragsPerTurn} ${dragsPerTurn === 1 ? 'time' : 'times'} per turn.`
      );
      return;
    }
    if (slot.effectId === 'upgrade-super-power') {
      const stepSec = Math.max(1, Math.min(4, resolveSlotValue(slot, 'upgrade-super-power')));
      const nextCap = Math.min(MAX_SUPER_POWER_CAP_MS, studioSimSuperCapMs + stepSec * 1000);
      setStudioSimSuperCapMs(nextCap);
      setStageMode('ability');
      setStageReplayToken((t) => t + 1);
      setStudioNotice(
        nextCap > studioSimSuperCapMs
          ? `Upgrade Super Power: stage hold limit expanded to ${(nextCap / 1000).toFixed(0)}s!`
          : `Super Power stage cap already maxed at ${(nextCap / 1000).toFixed(0)}s!`
      );
      return;
    }
    if (slot.effectId === 'super-power') {
      const stopLimitMs = clampSlotDurationMs(
        slot.durationMs ?? MAX_SUPER_POWER_CAP_MS,
        'super-power'
      );
      const effectiveCap = Math.max(500, Math.min(studioSimSuperCapMs, stopLimitMs));
      const baseDamage = resolveSlotValue(slot, 'super-power');
      if (studioSuperRafRef.current !== null || studioSuperLaunchRafRef.current !== null) return;
      const demoStarted = performance.now();
      let done = false;
      setStudioSuperHold({
        holdMs: 0,
        unitCapMs: studioSimSuperCapMs,
        effectiveMaxHoldMs: effectiveCap,
        baseDamage,
        launching: false,
        launchProgress: 0,
      });
      const stepDemo = () => {
        if (done) return;
        const elapsed = performance.now() - demoStarted;
        if (elapsed >= effectiveCap) {
          done = true;
          studioSuperRafRef.current = null;
          const launchStart = performance.now();
          const metrics = computeSuperPowerStrikeMetrics(
            selectedCard?.attack ?? 62,
            baseDamage,
            effectiveCap,
            1
          );
          setStudioSuperHold({
            holdMs: effectiveCap,
            unitCapMs: studioSimSuperCapMs,
            effectiveMaxHoldMs: effectiveCap,
            baseDamage,
            launching: true,
            launchProgress: 0,
          });
          setStudioNotice(
            `Extract Z3 Super Power Tier ${metrics.tier} (${(effectiveCap / 1000).toFixed(1)}s): ${metrics.primaryDamage} DMG${metrics.splashScope !== 'none' ? ` + ${metrics.splashDamage} ${metrics.splashScope.toUpperCase()} ROCKS` : ''}. Hold Left-Click on Super Power to control timing!`
          );
          const stepLaunch = () => {
            const lp = Math.min(1, (performance.now() - launchStart) / 540);
            if (lp < 1) {
              setStudioSuperHold((cur) => (cur ? { ...cur, launchProgress: lp } : null));
              studioSuperLaunchRafRef.current = requestAnimationFrame(stepLaunch);
            } else {
              studioSuperLaunchRafRef.current = null;
              setStudioSuperHold(null);
            }
          };
          studioSuperLaunchRafRef.current = requestAnimationFrame(stepLaunch);
          return;
        }
        setStudioSuperHold((cur) => (cur ? { ...cur, holdMs: elapsed } : null));
        studioSuperRafRef.current = requestAnimationFrame(stepDemo);
      };
      studioSuperRafRef.current = requestAnimationFrame(stepDemo);
      return;
    }
    if (slot.effectId === 'strike') {
      setStageMode('attack');
    } else {
      setStageMode('ability');
    }
    if (slot.effectId === 'acidic-corrosion') {
      const dmg = resolveSlotValue(slot, 'acidic-corrosion');
      setStudioNotice(
        `Acidic Corrosion (General Layer): target loses ${dmg} HP at End of Turn — click FULL STAGE MODAL to watch it touch & tick on an enemy.`
      );
    }
    setStageReplayToken((t) => t + 1);
  };

  const startStudioSuperPowerHold = (slotOverride?: CardWheelSlot) => {
    const targetSlot =
      slotOverride ??
      draftSlots[selectedSlotIdx] ??
      draftSlots.find((s) => isWheelSlotActive(s) && s.effectId === 'super-power');
    if (!targetSlot || targetSlot.effectId !== 'super-power') return;
    if (studioSuperRafRef.current !== null || studioSuperLaunchRafRef.current !== null) return;

    preloadExtractZ3SuperFrames();
    soundEngine.playCardOverlay();
    const stopLimitMs = clampSlotDurationMs(
      targetSlot.durationMs ?? MAX_SUPER_POWER_CAP_MS,
      'super-power'
    );
    const effectiveMaxHoldMs = Math.max(500, Math.min(studioSimSuperCapMs, stopLimitMs));
    const baseDamage = resolveSlotValue(targetSlot, 'super-power');
    const startedAt = performance.now();
    let released = false;
    let pointerReleased = false;

    setStudioSuperHold({
      holdMs: 0,
      unitCapMs: studioSimSuperCapMs,
      effectiveMaxHoldMs,
      baseDamage,
      launching: false,
      launchProgress: 0,
    });

    const finalizeHold = (finalHoldMs: number, releasedByPointer = false) => {
      if (released) return;
      released = true;
      if (releasedByPointer) pointerReleased = true;
      if (studioSuperRafRef.current !== null) {
        cancelAnimationFrame(studioSuperRafRef.current);
        studioSuperRafRef.current = null;
      }
      studioSuperCleanupRef.current?.();
      studioSuperCleanupRef.current = null;

      suppressStageCardClickRef.current = true;
      let cleanupDone = false;
      const blockClick = (clickEv: MouseEvent) => {
        clickEv.preventDefault();
        clickEv.stopPropagation();
      };
      const finishClickSuppression = () => {
        if (cleanupDone) return;
        cleanupDone = true;
        window.removeEventListener('click', blockClick, true);
        window.removeEventListener('mouseup', onTrailingUp, true);
        window.removeEventListener('pointerup', onTrailingUp, true);
        window.removeEventListener('blur', finishClickSuppression);
        suppressStageCardClickRef.current = false;
      };
      const onTrailingUp = () => {
        pointerReleased = true;
        window.setTimeout(finishClickSuppression, 220);
      };
      window.addEventListener('click', blockClick, true);
      if (pointerReleased) {
        window.setTimeout(finishClickSuppression, 240);
      } else {
        window.addEventListener('mouseup', onTrailingUp, true);
        window.addEventListener('pointerup', onTrailingUp, true);
        window.addEventListener('blur', finishClickSuppression);
        window.setTimeout(finishClickSuppression, 8000);
      }

      const clampedFinal = Math.max(350, Math.min(effectiveMaxHoldMs, Math.round(finalHoldMs)));
      const metrics = computeSuperPowerStrikeMetrics(
        selectedCard?.attack ?? 62,
        baseDamage,
        clampedFinal,
        1
      );
      setStudioNotice(
        `Extract Z3 Super Power Tier ${metrics.tier} launched (${(clampedFinal / 1000).toFixed(1)}s hold): ${metrics.primaryDamage} DMG${metrics.splashScope !== 'none' ? ` + ${metrics.splashDamage} ${metrics.splashScope.toUpperCase()} ROCKS` : ''}!`
      );
      soundEngine.playAbility('flame', metrics.tier === 3);

      const launchStart = performance.now();
      setStudioSuperHold((cur) =>
        cur ? { ...cur, holdMs: clampedFinal, launching: true, launchProgress: 0 } : null
      );
      const stepLaunch = () => {
        const p = Math.min(1, (performance.now() - launchStart) / 540);
        if (p < 1) {
          setStudioSuperHold((cur) => (cur ? { ...cur, launchProgress: p } : null));
          studioSuperLaunchRafRef.current = requestAnimationFrame(stepLaunch);
        } else {
          studioSuperLaunchRafRef.current = null;
          setStudioSuperHold(null);
        }
      };
      studioSuperLaunchRafRef.current = requestAnimationFrame(stepLaunch);
    };

    const onRelease = () => {
      finalizeHold(performance.now() - startedAt, true);
    };
    studioSuperCleanupRef.current = () => {
      window.removeEventListener('mouseup', onRelease);
      window.removeEventListener('blur', onRelease);
    };
    window.addEventListener('mouseup', onRelease);
    window.addEventListener('blur', onRelease);

    const tick = () => {
      if (released) return;
      const elapsed = performance.now() - startedAt;
      if (elapsed >= effectiveMaxHoldMs) {
        finalizeHold(effectiveMaxHoldMs, false);
        return;
      }
      setStudioSuperHold((cur) => (cur ? { ...cur, holdMs: elapsed } : null));
      studioSuperRafRef.current = requestAnimationFrame(tick);
    };
    studioSuperRafRef.current = requestAnimationFrame(tick);
  };

  const handlePreviewWheelScroll = (dir: 1 | -1) => {
    setWheelScrollPulseActive(true);
    if (wheelPulseTimerRef.current !== null) {
      window.clearTimeout(wheelPulseTimerRef.current);
    }
    wheelPulseTimerRef.current = window.setTimeout(() => {
      setWheelScrollPulseActive(false);
      wheelPulseTimerRef.current = null;
    }, 900);

    const nextIdx = stepNonEmptyWheelSlot(draftSlots, selectedSlotIdx, dir, simTurnsSurvived);
    if (nextIdx !== selectedSlotIdx) {
      soundEngine.playClick();
      setSelectedSlotIdx(nextIdx);
    }
  };
  wheelScrollHandlerRef.current = handlePreviewWheelScroll;

  const handleWheelSlotClickOnStage = (slotIdx: number) => {
    const slot = draftSlots[slotIdx];
    if (!slot || !isWheelSlotActive(slot) || !slot.effectId) return;
    if (!isWheelSlotUnlocked(slot, simTurnsSurvived)) {
      const req = getSlotRequiredTurns(slot);
      setStudioNotice(
        `Slot ${slot.slotNumber} Transformation is locked until Turn ${req + 1} (${simTurnsSurvived}/${req}T). Switch SIMULATE TURN to T${req + 1} to test.`
      );
      return;
    }
    setSelectedSlotIdx(slotIdx);
    triggerSlotAnimationOnStage(slotIdx);
  };

  const cardPortraitUrl = selectedCard
    ? cachedArtMap[selectedCard.id] ||
      selectedCard.customArtUrl ||
      BUNDLED_CARD_ART[selectedCard.artKey] ||
      ''
    : '';

  // STEP 4 options: only this character's own strike arts (Terrabane LVL 2 → Attack 1/2).
  const isLvl2TerrabaneSelected = Boolean(
    selectedCard &&
      (selectedCard.id === 'card-terrabane-lvl2' ||
        selectedCard.artKey === 'terrabane-lvl2' ||
        selectedCard.name?.toUpperCase() === 'TERRABANE LVL 2')
  );
  const step4AttackOptions: CardAttackSequenceId[] = attackSequenceIdsForCard(selectedCard).filter(
    (id) => id !== 'none'
  );
  // Per-character allowed Extract Y sequences for the Step 5 animation picker.
  const allowedAbilitySequenceIds = abilitySequenceIdsForCard(selectedCard);
  const allowedSummonSequenceIds = summonSequenceIdsForCard(selectedCard);
  const allowedAttackSequenceIds = attackSequenceIdsForCard(selectedCard);

  const breakoutLocationPreviewUrl =
    resolveBreakoutLocationBgUrl(
      selectedCard ? { ...selectedCard, attackBreakoutShowLocation: true } : selectedCard,
      attackSequenceId
    ) ?? BUNDLED_ART_URLS.arenaBg;

  const selectAttackSequenceForCard = (nextSeqId: CardAttackSequenceId) => {
    setAttackSequenceId(nextSeqId);
    const nextBreakoutShowLocation =
      nextSeqId === TERRABANE_EXTRACT_Z2_ID ? true : attackBreakoutShowLocation;
    if (nextSeqId === TERRABANE_EXTRACT_Z2_ID) {
      setAttackBreakoutShowLocation(nextBreakoutShowLocation);
    }
    setExtractChannel('attack');
    setCenterTab('ability');
    setSelectedExtractStage(null);
    setStagePaused(false);
    setStageMode('attack');
    setStageReplayToken((t) => t + 1);
    if (selectedCard) {
      const spec = cardAttackSequenceSpec(nextSeqId);
      persistCardConfig(
        draftSlots,
        wheelShape,
        ruleMeta,
        abilitySequenceId,
        abilitySpeed,
        abilitySmoothness,
        summonSequenceId,
        summonSpeed,
        summonSmoothness,
        nextSeqId,
        attackSpeed,
        attackSmoothness,
        `Saved ${selectedCard.name} attack mode (${spec.label}) across deck & battlefield.`,
        nextBreakoutShowLocation
      );
    }
  };

  const handleToggleBreakoutLocation = (nextShow?: boolean) => {
    soundEngine.playClick();
    const resolvedNextShow =
      typeof nextShow === 'boolean' ? nextShow : !attackBreakoutShowLocation;
    setAttackBreakoutShowLocation(resolvedNextShow);
    setSelectedExtractStage(null);
    setStagePaused(false);
    setStageMode('attack');
    setStageReplayToken((t) => t + 1);
    if (selectedCard) {
      persistCardConfig(
        draftSlots,
        wheelShape,
        ruleMeta,
        abilitySequenceId,
        abilitySpeed,
        abilitySmoothness,
        summonSequenceId,
        summonSpeed,
        summonSmoothness,
        attackSequenceId,
        attackSpeed,
        attackSmoothness,
        `Saved ${selectedCard.name} card location (${resolvedNextShow ? 'Character + Location' : 'Character Only'}) across deck & battlefield.`,
        resolvedNextShow
      );
    }
  };

  const handleSelectWheelSlotInPanel1 = (slotIdx: number) => {
    soundEngine.playClick();
    setSelectedSlotIdx(slotIdx);
    const clickedSlot = draftSlots[slotIdx];
    const hasEffect = Boolean(clickedSlot && isWheelSlotActive(clickedSlot) && clickedSlot.effectId);
    setCenterTab('ability');
    if (clickedSlot?.effectId === 'strike') {
      setExtractChannel('attack');
      setShowAbilityPickerForFilledSlot(false);
    } else {
      setExtractChannel('ability');
      setShowAbilityPickerForFilledSlot(!hasEffect);
    }
  };

  const autoLvl3Strike = resolveExtractAutoLvl3StrikeForCard(selectedCard);
  const autoLvl3StripUrl =
    attackSequenceId === TERRABANE_EXTRACT_Z1_ID ? autoLvl3Strike?.stripUrl : undefined;

  const previewCardWithDraft: CardData | null = selectedCard
    ? selectedCard.cardType === 'spell'
      ? {
          ...selectedCard,
          power: Math.max(0, Math.min(10, Math.round(spellPowerCost))),
          effectText: spellEffectText || selectedCard.effectText,
          effectSlots: undefined,
          wheelShape: undefined,
          effectRuleMeta: undefined,
          spellTarget,
          spellEffect,
          spellCastTrigger,
          spellImpactEffect,
          abilitySequence: abilitySequenceId,
          abilitySpeed,
          abilitySmoothness,
          customAbilityStripUrl: customAbilityStripUrl || undefined,
          customAbilityFrameCount: customAbilityStripUrl ? customAbilityFrameCount : undefined,
          customAbilityBoxWidthPct,
          customAbilityBoxHeightPct,
          customAbilityCenterLeftPct,
          customAbilityCenterTopPct,
        }
      : {
          ...selectedCard,
          wheelShape,
          effectRuleMeta: ruleMeta,
          effectSlots: draftSlots,
          effectText: buildEffectTextFromSlots(draftSlots),
          abilitySequence: abilitySequenceId,
          abilitySpeed,
          abilitySmoothness,
          summonSequence: summonSequenceId,
          summonSpeed,
          summonSmoothness,
          attackSequence: attackSequenceId,
          attackSpeed,
          attackSmoothness,
          attackBreakoutShowLocation,
        }
    : null;

  return (
    <div className="space-y-4 mb-8">
      {/* Studio Header */}
      <div className="fantasy-panel rounded-xl px-5 py-3.5 border border-[#7c5d36] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f5d28c] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            {isSpellCard ? 'SPELL CAST ACTION STUDIO · SLOT-FREE' : 'ACTION STUDIO · WEBP & WEBGL2'}
          </h2>
          <p className="text-xs text-[#c8b99f] mt-0.5">
            {isSpellCard
              ? 'Panel 1: Spell Trigger & Effect → Panel 2: 6-Frame Spell Cast Animation & Target Impact → Panel 3: Scroll Stage Preview.'
              : 'Panel 1: Hero, Ability Slots, Card Location & Wheel Shape → Panel 2: Tweak Ability / Summon Animations → Panel 3: Stage Preview & Play.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!selectedCard}
            onClick={handleResetSelectedCardToDefault}
            className="btn-bronze-stone px-3 py-1.5 rounded-lg font-display text-[10.5px] font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
            RESET DEFAULT
          </button>
          <button
            type="button"
            disabled={!selectedCard}
            onClick={() => handleSaveCard()}
            className="btn-bronze-gold px-3.5 py-1.5 rounded-lg font-display text-[10.5px] font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5" />
            SAVE SETTING ON THAT CARD
          </button>
        </div>
      </div>

      {studioNotice && (
        <div
          role="status"
          className="fantasy-inset rounded-lg px-3.5 py-2 text-xs text-emerald-300 flex items-center justify-between gap-2 border border-emerald-500/40"
        >
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{studioNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setStudioNotice(null)}
            className="text-[#9e8e76] hover:text-white cursor-pointer"
            aria-label="Dismiss notice"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Saved Character Ability Presets (Hidden for Slot-Free Spells; replaced by clean Spell mode bar) */}
      {isSpellCard ? (
        <div
          data-testid="spell-studio-mode-bar"
          className="fantasy-inset rounded-xl px-4 py-2.5 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2 text-xs text-emerald-200">
            <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>
              <strong className="font-display tracking-wider">SPELL SCROLL ACTION MODE:</strong>{' '}
              Zero wheel slots &amp; zero strike — configure cast trigger, effect, 6-frame scroll unroll sheet, and target impact VFX.
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleChooseCategoryFilter('unit')}
            className="btn-bronze-stone px-2.5 py-1 rounded-md font-display text-[10px] font-bold tracking-wider cursor-pointer"
          >
            SWITCH TO MONSTERS ({monsterCount})
          </button>
        </div>
      ) : (
        <div
          data-testid="ability-presets-bar"
          className="fantasy-inset rounded-xl px-4 py-3 border border-[#5f4a30] space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bookmark className="w-4 h-4 text-amber-300 shrink-0" />
              <span className="font-display text-xs font-bold tracking-wider text-[#f3cf88]">
                CHARACTER ABILITY PRESETS
              </span>
              <span className="text-[11px] text-[#b4a48a]">
                Edits auto-save for your cards &amp; sync to cloud so Slot 2/3 setups are always ready.
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={presetNameDraft}
                onChange={(e) => setPresetNameDraft(e.target.value)}
                placeholder="Preset name..."
                aria-label="New ability preset name"
                className={`${FILTER_INPUT_CLASS} w-40 sm:w-48`}
              />
              <button
                type="button"
                disabled={!selectedCard}
                onClick={handleSaveNamedPreset}
                className="btn-bronze-stone px-3 py-1.5 rounded-md font-display text-[10px] font-bold tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <Save className="w-3 h-3 text-amber-300" />
                SAVE PRESET
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {abilityPresets.map((preset) => {
              const matchesSelected = selectedCard?.id === preset.cardId;
              return (
                <div
                  key={preset.id}
                  className={`inline-flex items-center rounded-md border text-[10px] font-display font-bold tracking-wider transition-colors ${
                    matchesSelected
                      ? 'border-amber-400/80 bg-[#2d2113] text-amber-100'
                      : 'border-[#54412b] bg-[#16120e] text-[#d6c6ac]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => applyPresetToSelectedCard(preset)}
                    title={`Apply "${preset.name}" onto ${selectedCard?.name ?? 'card'}`}
                    className="px-2.5 py-1 cursor-pointer hover:text-amber-200 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <span className="text-[9px] text-amber-300/90">
                      {preset.isBuiltIn ? 'PRESET' : preset.isAutoSaved ? 'AUTO' : 'SAVED'}
                    </span>
                    <span>{preset.name}</span>
                  </button>
                  {!preset.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => handleDeletePreset(preset.id)}
                      aria-label={`Delete preset ${preset.name}`}
                      className="pr-2 pl-1 py-1 text-[#9b8b74] hover:text-rose-300 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Full 6-Stage Reference Sheet Drawer */}
      {sheetModalOpen && activeExtractSpec.sheetUrl && (
        <div className="fantasy-panel rounded-xl p-4 border border-amber-400/50 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
                {activeExtractSpec.label} · 6-STAGE EXTRACT Y SHEET
              </h3>
              <p className="text-xs text-[#c8b99f]">{activeExtractSpec.subtitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setSheetModalOpen(false)}
              className="w-7 h-7 rounded bg-[#99382f] text-white flex items-center justify-center cursor-pointer"
              aria-label="Close reference sheet"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="rounded-lg overflow-hidden border border-[#5b472f] bg-black/75 p-2 flex justify-center">
            <img
              src={activeExtractSpec.sheetUrl}
              alt={`${activeExtractSpec.label} 6-Frame Sheet`}
              className="max-h-[480px] w-auto object-contain rounded"
            />
          </div>
        </div>
      )}

      {/* ================= CLEAN 3-COLUMN WORKSPACE ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* ============ COL 1 (4/12): HERO, ABILITY SLOTS, LOCATION & WHEEL SHAPE ============ */}
        <section
          data-testid="unified-manage-cards"
          className="lg:col-span-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto rounded-xl border border-[#6e5635] bg-gradient-to-b from-[#1a1511] to-[#110f0d] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.65)] flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#443523] pb-2">
            <h3 className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
              {isSpellCard
                ? 'PANEL 1 · SPELL ACTION & TRIGGER'
                : 'PANEL 1 · HERO, SLOTS, LOCATION & SHAPE'}
            </h3>
            <span className="text-[10px] font-display font-bold tracking-wider text-[#cbb89a] tabular-nums">
              {characterGroups.length} {cardCategoryFilter === 'spell' ? 'spells' : 'entries'}
            </span>
          </div>

          {/* Fast Category Filter: ALL | MONSTERS | SPELLS */}
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['all', `ALL (${cards.length})`],
                ['unit', `MONSTERS (${monsterCount})`],
                ['spell', `SPELLS (${spellCount})`],
              ] as const
            ).map(([catId, label]) => {
              const active = cardCategoryFilter === catId;
              return (
                <button
                  key={catId}
                  type="button"
                  data-testid={`abilities-filter-${catId}`}
                  aria-pressed={active}
                  onClick={() => handleChooseCategoryFilter(catId)}
                  className={`py-1.5 px-2 rounded-md border font-display text-[9.5px] font-bold tracking-wider cursor-pointer transition-all ${
                    active
                      ? catId === 'spell'
                        ? 'border-emerald-400 bg-[#102920] text-emerald-100 shadow-[0_0_10px_rgba(16,185,129,0.28)]'
                        : 'border-amber-400 bg-[#352614] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                      : 'border-[#4a3a27] bg-[#16120f] text-[#b8a78f] hover:border-[#8a6a3e]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Quick-check bar for recently updated cards (each chip disappears once clicked) */}
          {uncheckedRecentCards.length > 0 ? (
            <div
              data-testid="abilities-recent-check-bar"
              className="rounded-lg border border-amber-400/45 bg-[#16110b] px-2.5 py-2 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[9px] font-bold tracking-[0.12em] text-amber-300 uppercase">
                  RECENTLY UPDATED · CLICK TO CHECK ({uncheckedRecentCards.length})
                </span>
                {checkedRecentIds.length > 0 && (
                  <button
                    type="button"
                    data-testid="recent-check-show-all"
                    onClick={handleResetRecentCards}
                    className="inline-flex items-center gap-1 text-[8.5px] font-display font-bold tracking-wider text-amber-200/80 hover:text-amber-100 uppercase cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    Show All
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {uncheckedRecentCards.map((recentCard) => {
                  const thumb =
                    cachedArtMap[recentCard.id] ||
                    recentCard.customArtUrl ||
                    BUNDLED_CARD_ART[recentCard.artKey] ||
                    '';
                  return (
                    <button
                      key={recentCard.id}
                      type="button"
                      data-testid={`recent-check-${recentCard.id}`}
                      onClick={() => handleCheckRecentCard(recentCard.id)}
                      className="flex items-center gap-1.5 rounded-md border border-[#5f492d] bg-[#1e1710] hover:border-amber-400 hover:bg-[#2a1f13] px-1.5 py-1 text-[9.5px] font-display font-bold text-[#f3e3c3] cursor-pointer transition-colors"
                    >
                      {thumb && (
                        <img
                          src={thumb}
                          alt={recentCard.name}
                          className="w-4 h-5 rounded-sm object-cover border border-amber-400/40 shrink-0"
                        />
                      )}
                      <span>{recentCard.name.replace(/\s+LVL\s+/i, ' LV')}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : checkedRecentIds.length > 0 && totalAvailableRecentCount > 0 ? (
            <button
              type="button"
              data-testid="recent-check-restore-all"
              onClick={handleResetRecentCards}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-amber-400/35 bg-[#16110b]/75 hover:border-amber-400/70 hover:bg-[#1f170f] px-2.5 py-1.5 text-[9px] font-display font-bold tracking-[0.11em] text-amber-200/80 hover:text-amber-100 uppercase cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3" />
              Show Recently Updated ({totalAvailableRecentCount})
            </button>
          ) : null}

          {/* STEP 1 — CLICKABLE NOW-EDITING BANNER + SEARCHABLE CHARACTER / SPELL COMBOBOX */}
          <div ref={characterPickerRef} className="relative space-y-2">
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className={FILTER_LABEL_CLASS}>NOW EDITING · CLICK TO SWITCH</span>
                <span className="text-[9.5px] font-mono text-amber-200/75">
                  {filteredCharacterGroups.length} ready
                </span>
              </div>
              {selectedCard && (
                <button
                  type="button"
                  data-testid="abilities-now-editing-toggle"
                  aria-expanded={characterPickerOpen}
                  onClick={() => {
                    soundEngine.playClick();
                    setCharacterPickerOpen((prev) => !prev);
                  }}
                  className={`w-full text-left rounded-lg border p-2 flex items-center gap-2.5 cursor-pointer transition-colors ${
                    characterPickerOpen
                      ? 'border-amber-400 bg-[#1c150f] shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                      : 'border-[#745a36] bg-[#14100d] hover:border-amber-400/75 hover:bg-[#19130e]'
                  }`}
                >
                  {cardPortraitUrl && (
                    <img
                      src={cardPortraitUrl}
                      alt={selectedCard.name}
                      className="w-10 h-12 rounded object-cover border border-amber-400/50 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-xs font-bold tracking-wider text-[#f6e6c4] truncate flex items-center gap-1.5">
                      <span className="truncate">{selectedCard.name}</span>
                      {isSpellCard && (
                        <span className="px-1.5 py-0.2 rounded bg-emerald-950/90 border border-emerald-400/60 text-[8px] text-emerald-200 shrink-0">
                          SPELL
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-[#baa78b] flex items-center gap-1.5 mt-0.5">
                      <ElementEmblem element={selectedCard.element} className="w-3 h-3" />
                      <span>{selectedCard.element}</span>
                      <span>·</span>
                      <span className="text-amber-200 truncate">
                        {isSpellCard
                          ? spellEffectText || selectedCard.effectText || 'Spell Scroll'
                          : buildEffectTextFromSlots(draftSlots) || 'No Ability'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[9.5px] font-display font-bold text-amber-300/90 shrink-0">
                    <span>{characterPickerOpen ? 'CLOSE' : 'CHANGE'}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${characterPickerOpen ? 'rotate-180' : ''}`}
                    />
                  </div>
                </button>
              )}
            </div>

            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-amber-300/80 pointer-events-none" />
              <input
                type="search"
                value={characterSearch}
                onFocus={() => setCharacterPickerOpen(true)}
                onChange={(e) => {
                  setCharacterSearch(e.target.value);
                  setCharacterPickerOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setCharacterPickerOpen(true);
                    const nextIdx = Math.min(
                      Math.max(0, filteredCharacterGroups.length - 1),
                      characterHighlightIdx + 1
                    );
                    setCharacterHighlightIdx(nextIdx);
                    const el = characterListRef.current?.querySelector(`[data-idx="${nextIdx}"]`);
                    el?.scrollIntoView({ block: 'nearest' });
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setCharacterPickerOpen(true);
                    const nextIdx = Math.max(0, characterHighlightIdx - 1);
                    setCharacterHighlightIdx(nextIdx);
                    const el = characterListRef.current?.querySelector(`[data-idx="${nextIdx}"]`);
                    el?.scrollIntoView({ block: 'nearest' });
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const pick =
                      filteredCharacterGroups[characterHighlightIdx] ?? filteredCharacterGroups[0];
                    if (pick) {
                      handleChooseCharacter(pick.base);
                      setCharacterSearch('');
                      setCharacterPickerOpen(false);
                    }
                  } else if (e.key === 'Escape') {
                    setCharacterSearch('');
                    setCharacterPickerOpen(false);
                  }
                }}
                placeholder="Type name, element, spell, or LV… (↑↓ + Enter)"
                aria-label="Search characters in Abilities studio"
                aria-expanded={characterPickerOpen}
                role="combobox"
                aria-controls="abilities-character-listbox"
                data-testid="abilities-character-search"
                className={`${FILTER_INPUT_CLASS} w-full pl-8 pr-8`}
              />
              {characterSearch && (
                <button
                  type="button"
                  aria-label="Clear character search"
                  onClick={() => {
                    setCharacterSearch('');
                    setCharacterPickerOpen(true);
                  }}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-[#9b8b74] hover:text-rose-300 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Instant visual picker list — click any row OR navigate with ↑/↓ + Enter */}
            {(characterPickerOpen || characterSearch.trim().length > 0) && (
              <div
                ref={characterListRef}
                id="abilities-character-listbox"
                role="listbox"
                className="mt-1.5 max-h-64 overflow-y-auto rounded-lg border border-amber-400/50 bg-[#120e0b]/98 shadow-[0_14px_34px_rgba(0,0,0,0.65)] divide-y divide-[#2e2318]"
              >
                {filteredCharacterGroups.length === 0 ? (
                  <p className="text-[10.5px] text-[#b8aa93] py-3 px-3 text-center">
                    No card matches “{characterSearch.trim()}”.
                  </p>
                ) : (
                  filteredCharacterGroups.map((group, idx) => {
                    const repCard = group.cards[0];
                    const thumbUrl = repCard
                      ? cachedArtMap[repCard.id] ||
                        repCard.customArtUrl ||
                        BUNDLED_CARD_ART[repCard.artKey] ||
                        ''
                      : '';
                    const isActive = selectedCharacterGroup?.base === group.base;
                    const isHighlighted = idx === characterHighlightIdx;
                    return (
                      <button
                        key={group.base}
                        type="button"
                        role="option"
                        data-idx={idx}
                        aria-selected={isActive}
                        onMouseEnter={() => setCharacterHighlightIdx(idx)}
                        onClick={() => {
                          handleChooseCharacter(group.base);
                          setCharacterSearch('');
                          setCharacterPickerOpen(false);
                        }}
                        className={`w-full px-2 py-1.5 flex items-center gap-2.5 text-left cursor-pointer transition-colors ${
                          isHighlighted
                            ? 'bg-amber-500/20 text-amber-100'
                            : isActive
                              ? 'bg-[#2a1f14] text-amber-100'
                              : 'hover:bg-[#1e1711] text-[#e7d9c2]'
                        }`}
                      >
                        <div className="w-8 h-10 rounded overflow-hidden border border-[#5a442e] bg-[#0a0806] shrink-0">
                          {thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={group.label}
                              className="w-full h-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display text-[11px] font-bold tracking-wide truncate">
                              {group.label}
                            </span>
                            {group.isSpellGroup && (
                              <span className="px-1.5 py-0.2 rounded bg-emerald-950/90 border border-emerald-400/55 text-[8px] font-bold text-emerald-200 shrink-0">
                                SPELL
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[9.5px] text-[#b8a78f] mt-0.5">
                            {repCard && (
                              <>
                                <ElementEmblem element={repCard.element} className="w-2.5 h-2.5" />
                                <span>{repCard.element}</span>
                                {!group.isSpellGroup && (
                                  <>
                                    <span>·</span>
                                    <span className="text-amber-200/85 truncate">
                                      LV {group.cards.map((c) => cardLevelNumber(c)).join(' · ')}
                                    </span>
                                  </>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                        {isActive && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {/* Accessible synced native select fallback */}
            <select
              aria-label="Choose character in Abilities studio"
              data-testid="abilities-character-select"
              value={selectedCharacterGroup?.base ?? ''}
              onChange={(e) => {
                if (e.target.value) handleChooseCharacter(e.target.value);
              }}
              tabIndex={-1}
              className="sr-only"
            >
              {filteredCharacterGroups.map((group) => (
                <option key={group.base} value={group.base}>
                  {group.label}{' '}
                  {group.isSpellGroup
                    ? '(SPELL)'
                    : `(LV ${group.cards.map((c) => cardLevelNumber(c)).join(' · ')})`}
                </option>
              ))}
            </select>
          </div>

          {isSpellCard ? (
            /* SLOT-FREE SPELL TRIGGER & EFFECT CONTROLS (ZERO SLOTS, ZERO WHEEL, ZERO STRIKE) */
            <div data-testid="spell-action-panel1" className="space-y-2.5">
              <div className="rounded-lg border border-emerald-500/40 bg-[#0d1814] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[10px] font-bold tracking-wider text-emerald-200">
                    STEP 2 · CAST TRIGGER &amp; TARGET
                  </span>
                  <span className="text-[9px] font-display font-bold text-amber-200">
                    {spellPowerCost} POWER
                  </span>
                </div>

                <div>
                  <label htmlFor="spell-cast-trigger-select" className={FILTER_LABEL_CLASS}>
                    CAST TRIGGER TIMING
                  </label>
                  <select
                    id="spell-cast-trigger-select"
                    value={spellCastTrigger}
                    onChange={(e) =>
                      setSpellCastTrigger(
                        e.target.value as NonNullable<CardData['spellCastTrigger']>
                      )
                    }
                    className={`${FILTER_INPUT_CLASS} w-full cursor-pointer`}
                  >
                    {SPELL_CAST_TRIGGER_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#181412]">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="spell-target-mode-select" className={FILTER_LABEL_CLASS}>
                    TARGET RULE
                  </label>
                  <select
                    id="spell-target-mode-select"
                    value={spellTarget}
                    onChange={(e) => setSpellTarget(e.target.value as SpellTargetMode)}
                    className={`${FILTER_INPUT_CLASS} w-full cursor-pointer`}
                  >
                    {SPELL_TARGET_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#181412]">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                    <span>Power Cost</span>
                    <span className="font-mono-nums text-amber-200 font-bold">{spellPowerCost}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={8}
                    step={1}
                    value={spellPowerCost}
                    onChange={(e) => setSpellPowerCost(Number(e.target.value))}
                    aria-label="Spell power cost"
                    className="w-full fantasy-slider"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-[#5a422a] bg-[#14110f] p-2.5 space-y-2">
                <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88] block">
                  STEP 3 · SPELL EFFECT &amp; POTENCY
                </span>
                <div>
                  <label htmlFor="spell-effect-kind-select" className={FILTER_LABEL_CLASS}>
                    EFFECT KIND
                  </label>
                  <select
                    id="spell-effect-kind-select"
                    value={spellEffect.kind}
                    onChange={(e) => {
                      const nextKind = e.target.value as SpellEffectKind;
                      setSpellEffect((prev) => {
                        const next = {
                          ...prev,
                          kind: nextKind,
                          ...(nextKind === 'slay-below-power' && prev.thresholdPower == null
                            ? { thresholdPower: 10 }
                            : {}),
                        };
                        if (nextKind === 'slay-below-power') {
                          const thr = Math.max(0, Math.round(next.thresholdPower ?? 10));
                          const bonus = Math.max(0, Math.round(next.bonusPower ?? 0));
                          setSpellEffectText(
                            `Destroy an enemy card with Power ${thr} or less.${
                              bonus > 0 ? ` Add +${bonus} Power to your pool.` : ''
                            }`
                          );
                        }
                        return next;
                      });
                    }}
                    className={`${FILTER_INPUT_CLASS} w-full cursor-pointer`}
                  >
                    {SPELL_EFFECT_KIND_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value} className="bg-[#181412]">
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                {spellEffect.kind === 'slay-below-power' ? (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10px] text-[#cbb89a]">
                      <span>Destroy Card Power (&lt;= X)</span>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={spellEffect.thresholdPower ?? 10}
                          onChange={(e) => {
                            const nextThreshold = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
                            setSpellEffect((prev) => {
                              const bonus = Math.max(0, Math.round(prev.bonusPower ?? 0));
                              if (
                                !spellEffectText.trim() ||
                                /destroy an enemy card with power\s+\d+\s+or less/i.test(spellEffectText) ||
                                /slay an enemy unit below/i.test(spellEffectText)
                              ) {
                                setSpellEffectText(
                                  `Destroy an enemy card with Power ${nextThreshold} or less.${
                                    bonus > 0 ? ` Add +${bonus} Power to your pool.` : ''
                                  }`
                                );
                              }
                              return { ...prev, thresholdPower: nextThreshold };
                            });
                          }}
                          aria-label="Destroy max Power number"
                          className={`${FILTER_INPUT_CLASS} w-14 text-center font-mono-nums text-emerald-200 font-bold py-0.5`}
                        />
                        <span className="font-mono-nums text-emerald-300 font-bold">PWR</span>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={40}
                      step={1}
                      value={Math.min(40, spellEffect.thresholdPower ?? 10)}
                      onChange={(e) => {
                        const nextThreshold = Number(e.target.value);
                        setSpellEffect((prev) => {
                          const bonus = Math.max(0, Math.round(prev.bonusPower ?? 0));
                          if (
                            !spellEffectText.trim() ||
                            /destroy an enemy card with power\s+\d+\s+or less/i.test(spellEffectText) ||
                            /slay an enemy unit below/i.test(spellEffectText)
                          ) {
                            setSpellEffectText(
                              `Destroy an enemy card with Power ${nextThreshold} or less.${
                                bonus > 0 ? ` Add +${bonus} Power to your pool.` : ''
                              }`
                            );
                          }
                          return { ...prev, thresholdPower: nextThreshold };
                        });
                      }}
                      aria-label="Spell destroy Power threshold"
                      className="w-full fantasy-slider"
                    />
                  </div>
                ) : spellEffect.kind === 'slay-below-hp' ? (
                  <div>
                    <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                      <span>Slay Threshold HP</span>
                      <span className="font-mono-nums text-amber-200 font-bold">
                        &lt; {spellEffect.thresholdHp ?? 200} HP
                      </span>
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={600}
                      step={25}
                      value={spellEffect.thresholdHp ?? 200}
                      onChange={(e) =>
                        setSpellEffect((prev) => ({
                          ...prev,
                          thresholdHp: Number(e.target.value),
                        }))
                      }
                      aria-label="Spell slay HP threshold"
                      className="w-full fantasy-slider"
                    />
                  </div>
                ) : (
                  <div>
                    <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                      <span>
                        {spellEffect.kind === 'draw'
                          ? 'Draw Cards'
                          : spellEffect.kind === 'gain-power'
                            ? 'Power Gained'
                            : 'Effect Potency'}
                      </span>
                      <span className="font-mono-nums text-amber-200 font-bold">
                        {spellEffect.value ?? 100}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={spellEffect.kind === 'draw' || spellEffect.kind === 'gain-power' ? 1 : 20}
                      max={spellEffect.kind === 'draw' || spellEffect.kind === 'gain-power' ? 6 : 400}
                      step={spellEffect.kind === 'draw' || spellEffect.kind === 'gain-power' ? 1 : 10}
                      value={spellEffect.value ?? 100}
                      onChange={(e) =>
                        setSpellEffect((prev) => ({
                          ...prev,
                          value: Number(e.target.value),
                        }))
                      }
                      aria-label="Spell effect potency"
                      className="w-full fantasy-slider"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="spell-bonus-power" className={FILTER_LABEL_CLASS}>
                      ADD POWER TO POOL
                    </label>
                    <input
                      id="spell-bonus-power"
                      type="number"
                      min={0}
                      max={15}
                      value={spellEffect.bonusPower ?? 0}
                      onChange={(e) => {
                        const nextBonus = Math.max(0, Math.min(15, Math.round(Number(e.target.value) || 0)));
                        setSpellEffect((prev) => {
                          if (prev.kind === 'slay-below-power') {
                            const thr = Math.max(0, Math.round(prev.thresholdPower ?? 10));
                            if (
                              !spellEffectText.trim() ||
                              /destroy an enemy card with power\s+\d+\s+or less/i.test(spellEffectText) ||
                              /slay an enemy unit below/i.test(spellEffectText)
                            ) {
                              setSpellEffectText(
                                `Destroy an enemy card with Power ${thr} or less.${
                                  nextBonus > 0 ? ` Add +${nextBonus} Power to your pool.` : ''
                                }`
                              );
                            }
                          }
                          return {
                            ...prev,
                            bonusPower: nextBonus,
                          };
                        });
                      }}
                      className={`${FILTER_INPUT_CLASS} w-full`}
                    />
                  </div>
                  <div>
                    <label htmlFor="spell-duration-turns" className={FILTER_LABEL_CLASS}>
                      DURATION TURNS
                    </label>
                    <input
                      id="spell-duration-turns"
                      type="number"
                      min={1}
                      max={6}
                      value={spellEffect.durationTurns ?? 2}
                      onChange={(e) =>
                        setSpellEffect((prev) => ({
                          ...prev,
                          durationTurns: Math.max(1, Math.min(6, Number(e.target.value) || 1)),
                        }))
                      }
                      className={`${FILTER_INPUT_CLASS} w-full`}
                    />
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* STEP 2 - CHOOSE LEVEL */}
              {selectedCharacterGroup && (
                <div>
                  <span className={FILTER_LABEL_CLASS}>
                    STEP 2 · CHOOSE LEVEL — {selectedCharacterGroup.label}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCharacterGroup.cards.map((card) => {
                      const lvl = cardLevelNumber(card);
                      const active = selectedCard?.id === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          data-testid={`abilities-level-${card.id}`}
                          aria-pressed={active}
                          onClick={() => handleChooseLevel(card.id)}
                          className={`px-2.5 py-1 rounded-md border font-display text-[10px] font-bold tracking-wider cursor-pointer transition-all ${
                            active
                              ? 'border-amber-400 bg-amber-400/90 text-[#241a0c]'
                              : 'border-[#4a3a27] bg-[#16120f] text-[#b8a78f] hover:border-[#8a6a3e]'
                          }`}
                        >
                          LV {lvl}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 5 Scroll Wheel Slots */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={FILTER_LABEL_CLASS}>
                      STEP 3 · WHEEL ABILITY — CHOOSE A SLOT ({draftSlots.filter((s) => isWheelSlotActive(s)).length}/5)
                    </span>
                    <span className="text-[8.5px] text-[#9c8c75] whitespace-nowrap">
                      · Drag to reorder
                    </span>
                  </div>
                  {draftSlots.some((s) => s.effectId !== 'strike' && isWheelSlotActive(s)) && (
                    <button
                      type="button"
                      onClick={handleClearExtraSlots}
                      className="inline-flex items-center gap-1 text-[9.5px] font-display font-bold tracking-wider text-[#a7977e] hover:text-rose-300 cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      Clear Extra
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {draftSlots.map((slot, slotIdx) => {
                    const isSelected = selectedSlotIdx === slotIdx;
                    const isStrikeSlot = slot.effectId === 'strike';
                    const hasEffect = isWheelSlotActive(slot) && slot.effectId;
                    const meta = hasEffect ? WHEEL_EFFECT_META[slot.effectId!] : null;
                    const isDragging = draggedSlotIdx === slotIdx;
                    const isDropTarget =
                      draggedSlotIdx !== null &&
                      dragOverSlotIdx === slotIdx &&
                      draggedSlotIdx !== slotIdx;

                    return (
                      <div
                        key={`studio-slot-${slot.slotNumber}-${slot.effectId ?? 'empty'}`}
                        data-testid={`forge-slot-${slot.slotNumber}`}
                        role="button"
                        tabIndex={0}
                        draggable
                        onDragStart={(e) => {
                          setDraggedSlotIdx(slotIdx);
                          setDragOverSlotIdx(slotIdx);
                          e.dataTransfer.effectAllowed = 'move';
                          try {
                            e.dataTransfer.setData('text/plain', String(slotIdx));
                          } catch {}
                        }}
                        onDragOver={(e) => {
                          if (draggedSlotIdx === null) return;
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverSlotIdx !== slotIdx) {
                            setDragOverSlotIdx(slotIdx);
                          }
                        }}
                        onDragLeave={() => {
                          if (dragOverSlotIdx === slotIdx) {
                            setDragOverSlotIdx(null);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const raw = e.dataTransfer.getData('text/plain');
                          const parsed = raw !== '' ? Number.parseInt(raw, 10) : NaN;
                          const fromIdx =
                            draggedSlotIdx !== null
                              ? draggedSlotIdx
                              : Number.isFinite(parsed)
                                ? parsed
                                : -1;
                          setDraggedSlotIdx(null);
                          setDragOverSlotIdx(null);
                          if (fromIdx >= 0 && fromIdx !== slotIdx) {
                            handleReorderSlots(fromIdx, slotIdx);
                          }
                        }}
                        onDragEnd={() => {
                          setDraggedSlotIdx(null);
                          setDragOverSlotIdx(null);
                        }}
                        onClick={() => handleSelectWheelSlotInPanel1(slotIdx)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleSelectWheelSlotInPanel1(slotIdx);
                          }
                        }}
                        className={`relative rounded-lg px-2 py-1.5 cursor-pointer transition-all flex items-center gap-1.5 ${
                          isDragging ? 'opacity-45 scale-[0.99]' : ''
                        } ${
                          isDropTarget
                            ? 'border-2 border-amber-300 bg-amber-500/15 ring-2 ring-amber-400/50 shadow-[0_0_16px_rgba(251,191,36,0.38)]'
                            : isSelected
                              ? 'border-2 border-amber-400 bg-gradient-to-r from-[#3a2b19] to-[#1b150f] shadow-[0_0_12px_rgba(251,191,36,0.25)]'
                              : hasEffect
                                ? 'border border-[#614b31] bg-[#181410] hover:border-amber-400/60'
                                : 'border border-dashed border-[#493b2c] bg-[#14110f] hover:border-[#785e3a]'
                        }`}
                      >
                        <span
                          title="Drag to reorder slot"
                          aria-label={`Drag Slot ${slot.slotNumber} to reorder`}
                          className="text-[#8e7a60] hover:text-amber-300 cursor-grab active:cursor-grabbing shrink-0 -ml-0.5"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </span>

                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center font-display text-[10px] font-bold shrink-0 border ${
                            isSelected
                              ? 'bg-amber-400 text-[#221608] border-amber-200'
                              : 'bg-[#221b15] text-[#cbb89a] border-[#5b472f]'
                          }`}
                        >
                          {slot.slotNumber}
                        </span>

                        {meta ? (
                          <WheelEffectBadge effectId={meta.id} size="sm" />
                        ) : (
                          <div className="w-7 h-7 rounded-lg border border-[#493b2c] bg-[#1d1814] flex items-center justify-center shrink-0">
                            <Plus className="w-3.5 h-3.5 text-[#8c7b65]" />
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <div className="font-display text-[10.5px] font-bold tracking-wider text-[#f3e5c8] truncate flex items-center gap-1.5">
                            <span className="truncate">
                              {meta ? `Slot ${slot.slotNumber} · ${meta.label}` : `Slot ${slot.slotNumber} · Empty`}
                            </span>
                            {meta?.id === 'transform' && !isWheelSlotUnlocked(slot, simTurnsSurvived) && (
                              <span className="px-1 py-0.2 rounded bg-amber-950/90 border border-amber-500/60 text-[8px] text-amber-300 shrink-0">
                                LOCKED {simTurnsSurvived}/{getSlotRequiredTurns(slot)}T
                              </span>
                            )}
                          </div>
                          <div className="text-[9px] text-[#9c8c75] truncate">
                            {meta
                              ? meta.id === 'transform'
                                ? `Survive ${getSlotRequiredTurns(slot)}T → ${
                                    (slot.targetCardId
                                      ? cards.find((c) => c.id === slot.targetCardId)?.name
                                      : selectedCard
                                        ? getDefaultNextEvolutionCard(selectedCard, cards)?.name
                                        : undefined) ?? 'Next Tier'
                                  } · ${(slot.durationMs / 1000).toFixed(1)}s`
                                : `${meta.formatShortDetail(resolveSlotValue(slot))} · ${(slot.durationMs / 1000).toFixed(1)}s`
                              : 'Click to assign an ability'}
                          </div>
                        </div>

                        {isStrikeSlot ? (
                          <button
                            type="button"
                            role="switch"
                            aria-checked={slot.enabled}
                            aria-label={`Toggle Slot ${slot.slotNumber} Strike Mode`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleToggleStrikeSlot();
                            }}
                            className={`relative w-8 h-4 rounded-full transition-colors cursor-pointer border shrink-0 ${
                              slot.enabled
                                ? 'bg-[#c58932] border-amber-200/80'
                                : 'bg-[#2a231c] border-[#5a4733]'
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 w-2.5 h-2.5 rounded-full bg-white shadow transition-transform ${
                                slot.enabled ? 'left-[17px]' : 'left-0.5 opacity-60'
                              }`}
                            />
                          </button>
                        ) : hasEffect ? (
                          <button
                            type="button"
                            aria-label={`Clear Slot ${slot.slotNumber}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleClearSlot(slotIdx);
                            }}
                            className="w-5 h-5 rounded-full bg-black/45 hover:bg-rose-900/80 border border-[#614b34] text-[#b8a78f] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* CARD LOCATION — Monster Cards */}
              <div data-testid="panel1-card-location">
                <span className={FILTER_LABEL_CLASS}>CARD LOCATION · ALL MONSTERS</span>
                <div
                  data-testid="breakout-location-controls"
                  className="rounded-lg border border-amber-500/45 bg-[#15110d] p-2.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-[9.5px] font-bold tracking-wider text-amber-200">
                        {attackBreakoutShowLocation ? 'CHARACTER + LOCATION (ON)' : 'CHARACTER ONLY (OFF)'}
                      </div>
                      <div className="text-[8.5px] text-[#b4a48a] truncate">
                        Enable or disable scene location backdrop for this card
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={attackBreakoutShowLocation}
                      aria-label="Enable or disable card location backdrop"
                      data-testid="toggle-breakout-location"
                      onClick={() => handleToggleBreakoutLocation()}
                      className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer border shrink-0 ${
                        attackBreakoutShowLocation
                          ? 'bg-[#c58932] border-amber-200/80'
                          : 'bg-[#2a231c] border-[#5a4733]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
                          attackBreakoutShowLocation ? 'left-[21px]' : 'left-0.5 opacity-70'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="breakout-location-off"
                      aria-pressed={!attackBreakoutShowLocation}
                      onClick={() => handleToggleBreakoutLocation(false)}
                      className={`px-2 py-1.5 rounded-md border text-left cursor-pointer transition-all ${
                        !attackBreakoutShowLocation
                          ? 'border-amber-400 bg-[#362615] text-amber-100'
                          : 'border-[#4b3b29] bg-[#14100d] text-[#b4a48a] hover:border-amber-400/50'
                      }`}
                    >
                      <div className="font-display text-[9.5px] font-bold tracking-wider">LOCATION OFF</div>
                      <div className="text-[8.5px] opacity-80">Character Only</div>
                    </button>
                    <button
                      type="button"
                      data-testid="breakout-location-on"
                      aria-pressed={attackBreakoutShowLocation}
                      onClick={() => handleToggleBreakoutLocation(true)}
                      className={`px-2 py-1.5 rounded-md border text-left cursor-pointer transition-all flex items-center gap-2 ${
                        attackBreakoutShowLocation
                          ? 'border-amber-400 bg-[#362615] text-amber-100'
                          : 'border-[#4b3b29] bg-[#14100d] text-[#b4a48a] hover:border-amber-400/50'
                      }`}
                    >
                      {breakoutLocationPreviewUrl && (
                        <img
                          src={breakoutLocationPreviewUrl}
                          alt=""
                          className="w-6 h-8 rounded object-cover border border-amber-400/40 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="font-display text-[9.5px] font-bold tracking-wider">LOCATION ON</div>
                        <div className="text-[8.5px] opacity-80 truncate">Character + Scene</div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Wheel Mode Shape */}
              <div>
                <span className={FILTER_LABEL_CLASS}>WHEEL MODE SHAPE</span>
                <div className="grid grid-cols-5 gap-1">
                  {WHEEL_SHAPE_OPTIONS.map((opt) => {
                    const active = wheelShape === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`wheel-shape-${opt.id}`}
                        aria-pressed={active}
                        onClick={() => {
                          soundEngine.playClick();
                          setWheelShape(opt.id);
                          if (selectedCard) {
                            persistCardConfig(
                              draftSlots,
                              opt.id,
                              ruleMeta,
                              abilitySequenceId,
                              abilitySpeed,
                              abilitySmoothness,
                              summonSequenceId,
                              summonSpeed,
                              summonSmoothness,
                              attackSequenceId,
                              attackSpeed,
                              attackSmoothness,
                              `Updated ${selectedCard.name} wheel shape to ${opt.label}.`
                            );
                          }
                        }}
                        className={`py-1.5 px-1 rounded-md border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                          active
                            ? 'border-amber-400 bg-[#362715] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                            : 'border-[#4a3a27] bg-[#16120f] text-[#b8a78f] hover:border-[#8a6a3e]'
                        }`}
                      >
                        <span
                          className="w-4 h-4 block"
                          style={{
                            clipPath: opt.clipPath,
                            background: active
                              ? 'linear-gradient(155deg, #fde68a, #f97316)'
                              : 'linear-gradient(155deg, #8b7e6b, #3a332b)',
                          }}
                        />
                        <span className="font-display text-[8px] font-bold tracking-wider truncate w-full text-center">
                          {opt.label.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </section>

        {/* ============ COL 2 (4/12): DIRECT SLOT TWEAK OR SPELL CAST ANIMATION STUDIO ============ */}
        <section className="lg:col-span-4 rounded-xl border border-[#6e5635] bg-gradient-to-b from-[#1a1511] to-[#110f0d] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.65)] flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#443523] pb-2">
            <h3 className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
              {isSpellCard
                ? 'PANEL 2 · SPELL ANIMATION & IMPACT'
                : centerTab === 'summon'
                  ? 'PANEL 2 · SUMMON ANIMATION'
                  : selectedSlotIdx === 0
                    ? 'PANEL 2 · SLOT 1 STRIKE & ANIMATION'
                    : activeSlotEffectId
                      ? `PANEL 2 · TWEAK SLOT ${selectedSlotIdx + 1}`
                      : `PANEL 2 · ASSIGN SLOT ${selectedSlotIdx + 1}`}
            </h3>
            <span
              className={`text-[10px] font-display font-bold ${
                isSpellCard ? 'text-emerald-300' : 'text-amber-300'
              }`}
            >
              {isSpellCard ? 'SPELL CAST' : `SLOT ${selectedSlotIdx + 1}`}
            </span>
          </div>

          {isSpellCard ? (
            <div data-testid="spell-action-panel2" className="space-y-3">
              {/* 1. CHOOSE SPELL CAST ANIMATION SHEET */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className={FILTER_LABEL_CLASS}>1 · CHOOSE SPELL CAST ANIMATION SHEET</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={spellSheetInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleSpellSheetUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={extractingSpellSheet}
                      onClick={() => spellSheetInputRef.current?.click()}
                      className="px-2 py-0.5 rounded border border-emerald-400/60 bg-emerald-950/60 hover:bg-emerald-900/80 font-display text-[9px] font-bold tracking-wider text-emerald-200 inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-2.5 h-2.5" />
                      {extractingSpellSheet ? 'EXTRACTING…' : 'EXTRACT 3×2 SHEET'}
                    </button>
                    {customAbilityStripUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setCustomAbilityStripUrl('');
                          setAbilitySequenceId(defaultAbilitySequenceForCard(selectedCard));
                        }}
                        className="px-2 py-0.5 rounded border border-[#5a4733] bg-[#1a1410] hover:border-rose-400 font-display text-[9px] font-bold text-[#cbb89a] hover:text-rose-200 cursor-pointer"
                      >
                        CLEAR STRIP
                      </button>
                    )}
                  </div>
                </div>

                {abilitySequenceOptionsForCard(selectedCard)
                  .filter((opt) => allowedAbilitySequenceIds.includes(opt.id))
                  .map((seqOpt) => {
                    const isSel = abilitySequenceId === seqOpt.id;
                    return (
                      <button
                        key={seqOpt.id}
                        type="button"
                        aria-pressed={isSel}
                        onClick={() => {
                          soundEngine.playClick();
                          setAbilitySequenceId(seqOpt.id);
                          setSelectedExtractStage(null);
                          setStageMode('ability');
                          setSpellStageScrollOpen(true);
                          setStagePaused(false);
                          setStageReplayToken((t) => t + 1);
                        }}
                        className={`w-full px-3 py-2 rounded-lg border flex items-center gap-2.5 cursor-pointer text-left transition-all ${
                          isSel
                            ? 'bg-gradient-to-b from-[#1a3a2a] to-[#0e1f17] border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.28)]'
                            : 'bg-[#181310] border-[#5a442e] hover:border-emerald-400/60'
                        }`}
                      >
                        {seqOpt.stages.length > 0 || (seqOpt.id === 'custom-movie-ability' && customAbilityStripUrl) ? (
                          <AttackSequenceFrameThumb
                            sequenceId={seqOpt.id}
                            stageNumber={4}
                            stripUrl={
                              seqOpt.id === 'custom-movie-ability'
                                ? customAbilityStripUrl || undefined
                                : undefined
                            }
                            className="w-10 h-10 rounded border border-emerald-400/40 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded border border-[#5a442e] bg-[#120e0b] flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4 text-[#b9a88e]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-[11px] font-bold tracking-wider text-[#f3ead8] truncate">
                            {seqOpt.label}
                          </div>
                          <div className="text-[10px] text-[#b4a48a] truncate">
                            {seqOpt.subtitle}
                          </div>
                        </div>
                        {isSel && <Check className="w-4 h-4 text-emerald-300 shrink-0" />}
                      </button>
                    );
                  })}
              </div>

              {/* 2. TWEAK SPELL CAST ANIMATION & OVERLAY GEOMETRY */}
              <div className="rounded-lg border border-[#4a3a28] bg-[#14110f] p-2.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88]">
                    2 · TWEAK SPELL ANIMATION &amp; SCALE
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setAbilitySpeed(1.0);
                      setAbilitySmoothness(DEFAULT_CARD_ABILITY_SMOOTHNESS);
                      setCustomAbilityBoxWidthPct(160);
                      setCustomAbilityBoxHeightPct(160);
                      setCustomAbilityCenterLeftPct(50);
                      setCustomAbilityCenterTopPct(50);
                    }}
                    className="text-[9.5px] font-display font-bold text-[#bfb097] hover:text-amber-200 cursor-pointer"
                  >
                    RESET
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                    <span>Cast Speed</span>
                    <span className="font-mono-nums text-amber-200 font-bold">
                      {abilitySpeed.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={3.0}
                    step={0.05}
                    value={abilitySpeed}
                    onChange={(e) => {
                      setAbilitySpeed(clampAttackSpeed(Number(e.target.value)));
                      setStageMode('ability');
                      setStagePaused(false);
                    }}
                    aria-label="Spell cast playback speed"
                    className="w-full fantasy-slider"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                    <span>60fps Smoothstep Blend</span>
                    <span className="font-mono-nums text-amber-200 font-bold">
                      {abilitySmoothness}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={abilitySmoothness}
                    onChange={(e) => {
                      setAbilitySmoothness(clampAttackSmoothness(Number(e.target.value)));
                      setStageMode('ability');
                      setStagePaused(false);
                    }}
                    aria-label="Spell cast smoothness blend"
                    className="w-full fantasy-slider"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <div>
                    <div className="flex justify-between text-[9.5px] text-[#cbb89a] mb-0.5">
                      <span>Sheet Width</span>
                      <span className="font-mono-nums text-amber-200">{customAbilityBoxWidthPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={80}
                      max={280}
                      step={5}
                      value={customAbilityBoxWidthPct}
                      onChange={(e) => setCustomAbilityBoxWidthPct(Number(e.target.value))}
                      aria-label="Spell animation box width"
                      className="w-full fantasy-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[9.5px] text-[#cbb89a] mb-0.5">
                      <span>Sheet Length</span>
                      <span className="font-mono-nums text-amber-200">{customAbilityBoxHeightPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={80}
                      max={280}
                      step={5}
                      value={customAbilityBoxHeightPct}
                      onChange={(e) => setCustomAbilityBoxHeightPct(Number(e.target.value))}
                      aria-label="Spell animation box length"
                      className="w-full fantasy-slider"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <div className="flex justify-between text-[9.5px] text-[#cbb89a] mb-0.5">
                      <span>Center X</span>
                      <span className="font-mono-nums text-amber-200">{customAbilityCenterLeftPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={80}
                      step={1}
                      value={customAbilityCenterLeftPct}
                      onChange={(e) => setCustomAbilityCenterLeftPct(Number(e.target.value))}
                      aria-label="Spell animation center X"
                      className="w-full fantasy-slider"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[9.5px] text-[#cbb89a] mb-0.5">
                      <span>Center Y</span>
                      <span className="font-mono-nums text-amber-200">{customAbilityCenterTopPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={20}
                      max={80}
                      step={1}
                      value={customAbilityCenterTopPct}
                      onChange={(e) => setCustomAbilityCenterTopPct(Number(e.target.value))}
                      aria-label="Spell animation center Y"
                      className="w-full fantasy-slider"
                    />
                  </div>
                </div>
              </div>

              {/* 3. 6-STAGE SPELL SEQUENCE SCRUBBER */}
              {(resolvedAbilitySpec.stages.length > 0 || customAbilityStripUrl) && (
                <div className="space-y-2 rounded-lg border border-[#4a3a28] bg-[#14110f] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88]">
                      3 · 6-STAGE SPELL SEQUENCE
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSelectedExtractStage(null);
                        setStageMode('ability');
                        setSpellStageScrollOpen(true);
                        setStagePaused(false);
                        setStageReplayToken((t) => t + 1);
                      }}
                      className={`px-2 py-0.5 rounded font-display text-[9px] font-bold tracking-wider border cursor-pointer ${
                        selectedExtractStage === null
                          ? 'bg-emerald-950/70 border-emerald-400/70 text-emerald-200'
                          : 'bg-[#1d1712] border-[#5a4733] text-[#bfb097] hover:border-emerald-400/50'
                      }`}
                    >
                      LIVE 60FPS
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(resolvedAbilitySpec.stages.length > 0
                      ? resolvedAbilitySpec.stages
                      : cardAbilitySequenceSpec('spell-scroll-unroll').stages
                    ).map((st) => {
                      const isStageSel = selectedExtractStage === st.stageNumber;
                      return (
                        <button
                          key={st.stageNumber}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setSelectedExtractStage(st.stageNumber);
                            setStageMode('ability');
                            setStagePaused(false);
                          }}
                          className={`rounded-lg border overflow-hidden text-left cursor-pointer transition-all bg-[#0e0b0a] ${
                            isStageSel
                              ? 'border-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.35)]'
                              : 'border-[#4a3a27] hover:border-emerald-400/50'
                          }`}
                        >
                          <div className="relative h-12 w-full">
                            <AttackSequenceFrameThumb
                              sequenceId={
                                resolvedAbilitySpec.id === 'none' || resolvedAbilitySpec.id === 'custom-movie-ability'
                                  ? 'spell-scroll-unroll'
                                  : resolvedAbilitySpec.id
                              }
                              stageNumber={st.stageNumber}
                              stripUrl={customAbilityStripUrl || undefined}
                              className="w-full h-full"
                            />
                            <span className="absolute top-1 left-1 px-1 rounded bg-black/80 font-display text-[8px] font-bold text-emerald-300">
                              F{st.stageNumber}
                            </span>
                          </div>
                          <div className="px-1.5 py-1 border-t border-[#2b2218]">
                            <div className="font-display text-[8px] font-bold tracking-wide text-[#f2e4c7] truncate">
                              {st.stageTitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. TARGET IMPACT VFX ON HIT */}
              <div className="rounded-lg border border-orange-500/40 bg-[#18100a] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[10px] font-bold tracking-wider text-orange-200">
                    4 · TARGET IMPACT VFX ON HIT
                  </span>
                  {spellImpactEffect && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playModalOpen();
                        setSelectedImpactEffectId(spellImpactEffect);
                        setImpactPreviewOpen(true);
                      }}
                      className="px-2 py-0.5 rounded border border-[#614a32] bg-[#140e09] text-[9px] font-display font-bold text-amber-200 cursor-pointer"
                    >
                      PREVIEW VFX
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {SPELL_IMPACT_VFX_OPTIONS.map((opt) => {
                    const active = (spellImpactEffect ?? 'none') === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSpellImpactEffect(opt.id === 'none' ? undefined : opt.id);
                          if (opt.id !== 'none') setSelectedImpactEffectId(opt.id);
                        }}
                        className={`py-1 px-1.5 rounded border font-display text-[8.5px] font-bold tracking-wider cursor-pointer truncate ${
                          active
                            ? 'border-orange-400 bg-[#3a2010] text-orange-100'
                            : 'border-[#4a3a27] bg-[#14100c] text-[#b4a48a] hover:border-orange-400/50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleSaveCard()}
                disabled={!selectedCard}
                className="w-full btn-bronze-gold py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer disabled:opacity-50"
              >
                SAVE SETTING ON THAT CARD
              </button>
            </div>
          ) : (
            <>
              {/* Clean 2-Tab Switcher: ABILITY & SUMMON */}
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    ['ability', 'ABILITY', Sparkles],
                    ['summon', 'SUMMON', Flame],
                  ] as [StudioCenterTab, string, React.ComponentType<{ className?: string }>][]
                ).map(([tabId, label, Icon]) => {
                  const active = centerTab === tabId;
                  return (
                    <button
                      key={tabId}
                      type="button"
                      data-testid={`studio-tab-${tabId}`}
                      onClick={() => {
                        soundEngine.playClick();
                        setCenterTab(tabId);
                        if (tabId === 'summon') {
                          setExtractChannel('summon');
                          setStageMode('summon');
                          setStagePaused(false);
                          setStageReplayToken((t) => t + 1);
                        } else {
                          const nextChannel = selectedSlotIdx === 0 ? 'attack' : 'ability';
                          setExtractChannel(nextChannel);
                          setStageMode('idle');
                        }
                      }}
                      className={`py-2 px-2.5 rounded-md font-display text-[10.5px] font-bold tracking-wider cursor-pointer border inline-flex items-center justify-center gap-1.5 transition-all ${
                        active
                          ? 'btn-bronze-gold text-amber-100 border-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                          : 'bg-[#171310] text-[#b9a88e] border-[#4b3b29] hover:border-amber-400/60'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>

          {/* ---- TAB 1: ABILITY (SLOT 1 STRIKE OR SLOTS 2-5 CHOOSE -> TWEAK ABILITY -> CHOOSE ANIMATION -> TWEAK ANIMATION) ---- */}
          {!isSpellCard && centerTab === 'ability' && (
            <div className="space-y-3">
              {selectedSlotIdx === 0 ? (
                <>
                  {/* SLOT 1 STRIKE ENABLE + ATTACK MODE + STRIKE ANIMATION */}
                  <div className="rounded-lg border border-[#5a422a] bg-[#14110f] p-3 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <WheelEffectBadge effectId="strike" size="sm" />
                        <div>
                          <div className="font-display text-[11px] font-bold tracking-wider text-amber-200">
                            SLOT 1 · PHYSICAL STRIKE
                          </div>
                          <div className="text-[9.5px] text-[#b4a48a]">
                            {currentSlot?.enabled ? 'Active on Scroll Wheel' : 'Disabled on Scroll Wheel'}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={Boolean(currentSlot?.enabled)}
                        onClick={handleToggleStrikeSlot}
                        className={`relative w-9 h-4.5 rounded-full transition-colors cursor-pointer border shrink-0 ${
                          currentSlot?.enabled
                            ? 'bg-[#c58932] border-amber-200/80'
                            : 'bg-[#2a231c] border-[#5a4733]'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${
                            currentSlot?.enabled ? 'left-[19px]' : 'left-0.5 opacity-70'
                          }`}
                        />
                      </button>
                    </div>

                    {step4AttackOptions.length > 0 && (
                      <div>
                        <span className={FILTER_LABEL_CLASS}>CHOOSE STRIKE ATTACK MODE</span>
                        <div className="flex flex-col gap-1.5">
                          {step4AttackOptions.map((optId, idx) => {
                            const spec = cardAttackSequenceSpec(optId);
                            const active = attackSequenceId === optId;
                            return (
                              <button
                                key={optId}
                                type="button"
                                data-testid={`abilities-attack-mode-${optId}`}
                                aria-pressed={active}
                                onClick={() => {
                                  soundEngine.playClick();
                                  selectAttackSequenceForCard(optId);
                                }}
                                className={`px-2.5 py-2 rounded-md border text-left cursor-pointer transition-all ${
                                  active
                                    ? 'border-amber-400 bg-[#362715] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                                    : 'border-[#4a3a27] bg-[#16120f] text-[#b8a78f] hover:border-[#8a6a3e]'
                                }`}
                              >
                                <span className="block font-display text-[10px] font-bold tracking-wider">
                                  ATTACK {idx + 1}
                                  {isLvl2TerrabaneSelected ? ' / 2' : ''} · {spec.label}
                                </span>
                                <span className="block text-[9px] opacity-75 mt-0.5 truncate">
                                  {spec.subtitle}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* CHOOSE STRIKE ANIMATION */}
                  <div className="space-y-1.5">
                    <span className={FILTER_LABEL_CLASS}>CHOOSE STRIKE ANIMATION</span>
                    {attackSequenceOptionsForCard(selectedCard)
                      .filter((opt) => allowedAttackSequenceIds.includes(opt.id))
                      .map((seqOpt) => {
                        const isSel = attackSequenceId === seqOpt.id;
                        return (
                          <button
                            key={seqOpt.id}
                            type="button"
                            aria-pressed={isSel}
                            onClick={() => {
                              soundEngine.playClick();
                              selectAttackSequenceForCard(seqOpt.id);
                            }}
                            className={`w-full px-3 py-2 rounded-lg border flex items-center gap-2.5 cursor-pointer text-left transition-all ${
                              isSel
                                ? 'bg-gradient-to-b from-[#4a3620] to-[#241a10] border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                                : 'bg-[#181310] border-[#5a442e] hover:border-[#8f6e43]'
                            }`}
                          >
                            {seqOpt.stages.length > 0 ? (
                              <AttackSequenceFrameThumb
                                sequenceId={seqOpt.id}
                                stageNumber={4}
                                stripUrl={
                                  seqOpt.id === TERRABANE_EXTRACT_Z1_ID
                                    ? autoLvl3Strike?.stripUrl
                                    : undefined
                                }
                                className="w-10 h-10 rounded border border-amber-400/40 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded border border-[#5a442e] bg-[#120e0b] flex items-center justify-center shrink-0">
                                <Sword className="w-4 h-4 text-[#b9a88e]" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="font-display text-[11px] font-bold tracking-wider text-[#f3ead8] truncate">
                                {seqOpt.label}
                              </div>
                              <div className="text-[10px] text-[#b4a48a] truncate">
                                {seqOpt.subtitle}
                              </div>
                            </div>
                            {isSel && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                  </div>

                  {/* TWEAK STRIKE ANIMATION */}
                  <div className="rounded-lg border border-[#4a3a28] bg-[#14110f] p-2.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88]">
                        TWEAK STRIKE ANIMATION · SPEED &amp; 60FPS
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setAttackSpeed(DEFAULT_CARD_ATTACK_SPEED);
                          setAttackSmoothness(DEFAULT_CARD_ATTACK_SMOOTHNESS);
                        }}
                        className="text-[9.5px] font-display font-bold text-[#bfb097] hover:text-amber-200 cursor-pointer"
                      >
                        RESET
                      </button>
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                        <span>Playback Speed</span>
                        <span className="font-mono-nums text-amber-200 font-bold">
                          {attackSpeed.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.25}
                        max={3.0}
                        step={0.05}
                        value={attackSpeed}
                        onChange={(e) => {
                          setAttackSpeed(clampAttackSpeed(Number(e.target.value)));
                          setStageMode('attack');
                          setStagePaused(false);
                        }}
                        aria-label="Strike playback speed"
                        className="w-full fantasy-slider"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                        <span>60fps Smoothstep Blend</span>
                        <span className="font-mono-nums text-amber-200 font-bold">
                          {attackSmoothness}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={attackSmoothness}
                        onChange={(e) => {
                          setAttackSmoothness(clampAttackSmoothness(Number(e.target.value)));
                          setStageMode('attack');
                          setStagePaused(false);
                        }}
                        aria-label="Strike smoothness blend"
                        className="w-full fantasy-slider"
                      />
                    </div>
                  </div>

                  {resolvedAttackSpec.stages.length > 0 && (
                    <div className="space-y-2 rounded-lg border border-[#4a3a28] bg-[#14110f] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88]">
                          STRIKE 6-STAGE SEQUENCE
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSelectedExtractStage(null);
                              setStageMode('attack');
                              setStagePaused(false);
                              setStageReplayToken((t) => t + 1);
                            }}
                            className={`px-2 py-0.5 rounded font-display text-[9px] font-bold tracking-wider border cursor-pointer ${
                              selectedExtractStage === null
                                ? 'bg-amber-950/70 border-amber-400/70 text-amber-200'
                                : 'bg-[#1d1712] border-[#5a4733] text-[#bfb097] hover:border-amber-400/50'
                            }`}
                          >
                            LIVE 60FPS
                          </button>
                          {resolvedAttackSpec.sheetUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setExtractChannel('attack');
                                setSheetModalOpen((v) => !v);
                              }}
                              className="px-2 py-0.5 rounded font-display text-[9px] font-bold tracking-wider border border-[#5a4733] bg-[#1d1712] hover:border-amber-400/60 text-amber-200 cursor-pointer inline-flex items-center gap-1"
                            >
                              <Film className="w-2.5 h-2.5" />
                              SHEET
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {resolvedAttackSpec.stages.map((st) => {
                          const isStageSel = selectedExtractStage === st.stageNumber;
                          return (
                            <button
                              key={st.stageNumber}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setSelectedExtractStage(st.stageNumber);
                                setStageMode('attack');
                                setStagePaused(false);
                              }}
                              className={`rounded-lg border overflow-hidden text-left cursor-pointer transition-all bg-[#0e0b0a] ${
                                isStageSel
                                  ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                                  : 'border-[#4a3a27] hover:border-[#8c6b3f]'
                              }`}
                            >
                              <div className="relative h-12 w-full">
                                <AttackSequenceFrameThumb
                                  sequenceId={resolvedAttackSpec.id}
                                  stageNumber={st.stageNumber}
                                  stripUrl={autoLvl3StripUrl}
                                  className="w-full h-full"
                                />
                                <span className="absolute top-1 left-1 px-1 rounded bg-black/80 font-display text-[8px] font-bold text-amber-300">
                                  F{st.stageNumber}
                                </span>
                              </div>
                              <div className="px-1.5 py-1 border-t border-[#2b2218]">
                                <div className="font-display text-[8px] font-bold tracking-wide text-[#f2e4c7] truncate">
                                  {st.stageTitle}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <>
                  {/* SLOTS 2–5: IF FILLED DIRECT TO TWEAK + CHANGE BUTTON; IF EMPTY SHOW CHOOSE ABILITY FIRST */}
                  {activeSlotEffectId && activeEffectMeta ? (
                    <div className="rounded-lg border border-amber-400/45 bg-[#1b150e] px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <WheelEffectBadge effectId={activeSlotEffectId} size="sm" />
                        <div className="min-w-0">
                          <div className="font-display text-[10.5px] font-bold tracking-wider text-amber-200 truncate">
                            SLOT {selectedSlotIdx + 1} · {activeEffectMeta.label}
                          </div>
                          <div className="text-[9.5px] text-[#b4a48a] truncate">
                            {activeEffectMeta.formatShortDetail(activeSlotValue)} · {activeSlotDurationSec.toFixed(1)}s
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="toggle-ability-picker"
                        onClick={() => {
                          soundEngine.playClick();
                          setShowAbilityPickerForFilledSlot((v) => !v);
                        }}
                        className="px-2.5 py-1 rounded border border-[#6a5233] bg-[#14100d] hover:border-amber-400 font-display text-[9px] font-bold tracking-wider text-amber-200 cursor-pointer shrink-0"
                      >
                        {showAbilityPickerForFilledSlot ? 'HIDE PICKER' : 'CHANGE ABILITY'}
                      </button>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-dashed border-amber-400/45 bg-[#16120e] px-3 py-2 text-[10.5px] text-amber-100/90">
                      Slot {selectedSlotIdx + 1} is empty — <strong>1. Choose Ability</strong> below, then tweak it and its animation.
                    </div>
                  )}

                  {/* 1. CHOOSE ABILITY GRID (Auto-expanded when Slot is Empty; toggleable when Filled) */}
                  {(!activeSlotEffectId || showAbilityPickerForFilledSlot) && (
                    <div data-testid="panel2-choose-ability-grid">
                      <div className="flex items-center justify-between mb-1">
                        <span className={FILTER_LABEL_CLASS}>
                          1 · CHOOSE ABILITY &rarr; SLOT {selectedSlotIdx + 1}
                        </span>
                        <span className="text-[9.5px] text-amber-300/80 font-display font-bold">
                          {EFFECT_GALLERY_ITEMS.length} ABILITIES
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5 max-h-[210px] overflow-y-auto forge-gallery-scroll pr-1">
                        {EFFECT_GALLERY_ITEMS.map((item) => {
                          const assigned = currentSlot?.effectId === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              data-testid={`gallery-effect-${item.id}`}
                              aria-pressed={assigned}
                              onClick={() => handleSelectGalleryEffect(item.id)}
                              className={`rounded-lg border p-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                                assigned
                                  ? 'border-amber-400 bg-[#352614] shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                                  : 'border-[#4a3a28] bg-[#161310] hover:border-amber-400/60'
                              }`}
                            >
                              <WheelEffectBadge effectId={item.id} size="sm" />
                              <span className="font-display text-[9px] font-bold tracking-wider text-center text-[#f3ead8] leading-tight">
                                {item.label}
                              </span>
                              {item.artScope === 'general' && (
                                <span className="px-1.5 py-[1px] rounded border border-lime-400/60 bg-lime-950/80 text-[7.5px] font-display font-bold tracking-wider text-lime-200">
                                  GENERAL
                                </span>
                              )}
                              {item.artScope === 'creature' && (
                                <span className="px-1.5 py-[1px] rounded border border-amber-400/50 bg-amber-950/70 text-[7.5px] font-display font-bold tracking-wider text-amber-200">
                                  UNIQUE
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* 2. TWEAK ABILITY */}
                  <div className="rounded-lg border border-[#5a422a] bg-[#14110f] p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={FILTER_LABEL_CLASS}>
                        {!activeSlotEffectId ? '2 · TWEAK ABILITY' : `TWEAK ABILITY · SLOT ${selectedSlotIdx + 1}`}
                      </span>
                      {activeEffectMeta && (
                        <span className="text-[10px] font-display font-bold text-amber-300">
                          {activeEffectMeta.label}
                        </span>
                      )}
                    </div>

                    {activeEffectMeta?.tweak ? (
                      <div className="space-y-2.5">
                        <div>
                          <div className="flex items-center justify-between text-[11px] font-display font-bold tracking-wider mb-1.5">
                            <span className="text-[#d6c6ac]">{activeEffectMeta.tweak.label}</span>
                            <span
                              data-testid="slot-value-readout"
                              className="text-amber-200 tabular-nums text-xs"
                            >
                              {activeEffectMeta.formatShortDetail(activeSlotValue)}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={activeEffectMeta.tweak.min}
                            max={activeEffectMeta.tweak.max}
                            step={activeEffectMeta.tweak.step}
                            value={activeSlotValue}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setDraftSlots((prev) =>
                                prev.map((slot, idx) =>
                                  idx === selectedSlotIdx && slot.effectId
                                    ? {
                                        ...slot,
                                        value: clampSlotValue(slot.effectId, val),
                                        ...(slot.effectId === 'transform'
                                          ? { requiredTurns: clampSlotValue('transform', val) }
                                          : {}),
                                      }
                                    : slot
                                )
                              );
                            }}
                            aria-label={activeEffectMeta.tweak.label}
                            className="fantasy-slider w-full cursor-pointer"
                          />
                          <div className="grid grid-cols-5 gap-1 mt-2">
                            {activeEffectMeta.tweak.presets.map((preset) => {
                              const isPreset = activeSlotValue === preset;
                              return (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    setDraftSlots((prev) =>
                                      prev.map((slot, idx) =>
                                        idx === selectedSlotIdx && slot.effectId
                                          ? {
                                              ...slot,
                                              value: clampSlotValue(slot.effectId, preset),
                                              ...(slot.effectId === 'transform'
                                                ? { requiredTurns: clampSlotValue('transform', preset) }
                                                : {}),
                                            }
                                          : slot
                                      )
                                    );
                                  }}
                                  className={`py-1 rounded border text-[10px] font-display font-bold cursor-pointer transition-colors ${
                                    isPreset
                                      ? 'border-amber-400 bg-[#3a2a16] text-amber-100'
                                      : 'border-[#4a3a27] bg-[#16120f] text-[#a7977e] hover:text-[#e6d6bc]'
                                  }`}
                                >
                                  {activeSlotEffectId === 'draw'
                                    ? `${preset} ${preset === 1 ? 'Card' : 'Cards'}`
                                    : activeSlotEffectId === 'transform'
                                      ? `${preset} ${preset === 1 ? 'Turn' : 'Turns'}`
                                      : activeEffectMeta.tweak?.unit === '%'
                                        ? `+${preset}%`
                                        : preset}
                                </button>
                              );
                            })}
                          </div>

                          {selectedCard &&
                            (activeSlotEffectId === 'fury' || activeSlotEffectId === 'overcharge') && (
                              <div className="mt-2 rounded-md border border-orange-400/45 bg-[#24140b] px-2.5 py-1.5 flex items-center justify-between text-[10.5px]">
                                <span className="font-display font-bold tracking-wider text-orange-200">
                                  BATTLE ATK SURGE
                                </span>
                                <span className="font-mono-nums font-bold text-amber-200">
                                  {selectedCard.attack} ATK &rarr;{' '}
                                  {Math.min(
                                    1000,
                                    Math.round(selectedCard.attack * ((100 + activeSlotValue) / 100))
                                  )}{' '}
                                  ATK (+{activeSlotValue}%)
                                </span>
                              </div>
                            )}
                        </div>

                        {activeSlotEffectId === 'transform' &&
                          selectedCard &&
                          (() => {
                            const packCards = getEvolutionPackCards(selectedCard, cards).filter(
                              (c) => c.id !== selectedCard.id
                            );
                            const packIds = new Set(packCards.map((c) => c.id));
                            const otherCards = cards.filter(
                              (c) => c.id !== selectedCard.id && !packIds.has(c.id)
                            );
                            const resolvedTargetId =
                              currentSlot?.targetCardId ??
                              getDefaultNextEvolutionCard(selectedCard, cards)?.id ??
                              packCards[0]?.id ??
                              '';
                            return (
                              <div className="rounded-md border border-sky-500/40 bg-[#0d1420] p-2 space-y-1.5">
                                <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-wider">
                                  <span className="text-sky-200">EVOLVES INTO TARGET CARD</span>
                                  <span className="text-amber-300">
                                    Unlocks Turn {activeSlotValue + 1}
                                  </span>
                                </div>
                                <select
                                  id="studio-transform-target"
                                  value={resolvedTargetId}
                                  onChange={(e) => {
                                    const nextTargetId = e.target.value;
                                    soundEngine.playClick();
                                    setDraftSlots((prev) =>
                                      prev.map((slot, idx) =>
                                        idx === selectedSlotIdx && slot.effectId === 'transform'
                                          ? { ...slot, targetCardId: nextTargetId }
                                          : slot
                                      )
                                    );
                                  }}
                                  aria-label="Target evolution card"
                                  className={`${FILTER_INPUT_CLASS} w-full cursor-pointer`}
                                >
                                  {packCards.length > 0 && (
                                    <optgroup label="Evolution Pack Tiers" className="bg-[#181412]">
                                      {packCards.map((c) => (
                                        <option key={c.id} value={c.id} className="bg-[#181412]">
                                          {c.name} (ATK {c.attack} · HP {c.health})
                                        </option>
                                      ))}
                                    </optgroup>
                                  )}
                                  <optgroup label="All Cards" className="bg-[#181412]">
                                    {otherCards.map((c) => (
                                      <option key={c.id} value={c.id} className="bg-[#181412]">
                                        {c.name} (ATK {c.attack} · HP {c.health})
                                      </option>
                                    ))}
                                  </optgroup>
                                </select>
                                <div className="text-[9.5px] text-sky-200/80">
                                  Slot stays locked until Turn {activeSlotValue + 1} (Survive{' '}
                                  {activeSlotValue} {activeSlotValue === 1 ? 'Turn' : 'Turns'}), then
                                  scrolling &amp; clicking bridges both cards with Extract Y.
                                </div>
                              </div>
                            );
                          })()}
                      </div>
                    ) : (
                      <div className="text-[11px] text-[#a9987e]">
                        Pick an ability from the grid above to customize its potency and behavior.
                      </div>
                    )}

                    {/* Trigger Duration (Super Power allows 0.5s - 6.0s hold stop limit) */}
                    <div>
                      <div className="flex items-center justify-between text-[10.5px] font-display font-bold tracking-wider mb-1">
                        <span className="text-[#c5b396]">
                          {activeSlotEffectId === 'super-power'
                            ? 'STOP DURATION (HOLD LIMIT)'
                            : 'ACTIVATION TIMING'}
                        </span>
                        <span className="text-amber-200 tabular-nums">
                          {activeSlotDurationSec.toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={MIN_SLOT_DURATION_MS / 1000}
                        max={maxSlotDurationMsForEffect(activeSlotEffectId) / 1000}
                        step={0.1}
                        value={activeSlotDurationSec}
                        onChange={(e) => {
                          const ms = clampSlotDurationMs(
                            Math.round(Number(e.target.value) * 1000),
                            activeSlotEffectId
                          );
                          setDraftSlots((prev) =>
                            prev.map((slot, idx) =>
                              idx === selectedSlotIdx ? { ...slot, durationMs: ms } : slot
                            )
                          );
                        }}
                        aria-label="Trigger duration in seconds"
                        className="fantasy-slider w-full cursor-pointer"
                      />
                      <div className="flex items-center justify-between mt-1">
                        {(activeSlotEffectId === 'super-power'
                          ? SUPER_POWER_DURATION_TICKS_SEC
                          : SLOT_DURATION_TICKS_SEC
                        ).map((sec) => {
                          const match = Math.abs(activeSlotDurationSec - sec) < 0.06;
                          return (
                            <button
                              key={sec}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                const ms = clampSlotDurationMs(
                                  Math.round(sec * 1000),
                                  activeSlotEffectId
                                );
                                setDraftSlots((prev) =>
                                  prev.map((slot, idx) =>
                                    idx === selectedSlotIdx ? { ...slot, durationMs: ms } : slot
                                  )
                                );
                              }}
                              className={`text-[10px] font-display font-bold cursor-pointer ${
                                match ? 'text-amber-200' : 'text-[#8a7d6a] hover:text-[#d6c4a8]'
                              }`}
                            >
                              {sec.toFixed(1)}s
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Rule Dropdowns */}
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label htmlFor="studio-trigger-condition" className={FILTER_LABEL_CLASS}>
                          ACTIVATION
                        </label>
                        <select
                          id="studio-trigger-condition"
                          value={ruleMeta.triggerCondition}
                          onChange={(e) =>
                            setRuleMeta((prev) => ({
                              ...prev,
                              triggerCondition: e.target.value as CardEffectRuleMeta['triggerCondition'],
                            }))
                          }
                          className={`${FILTER_INPUT_CLASS} w-full cursor-pointer`}
                        >
                          <option value="manual" className="bg-[#181412]">
                            Scroll → Click (Manual)
                          </option>
                          <option value="on-summon" className="bg-[#181412]">
                            On Summon (Auto)
                          </option>
                          <option value="on-turn-start" className="bg-[#181412]">
                            On Turn Start
                          </option>
                          <option value="on-hit" className="bg-[#181412]">
                            On Taking Damage
                          </option>
                          <option value="on-death" className="bg-[#181412]">
                            On Death
                          </option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="studio-targeting" className={FILTER_LABEL_CLASS}>
                          TARGETING
                        </label>
                        <select
                          id="studio-targeting"
                          value={ruleMeta.targeting}
                          onChange={(e) =>
                            setRuleMeta((prev) => ({
                              ...prev,
                              targeting: e.target.value as CardEffectRuleMeta['targeting'],
                            }))
                          }
                          className={`${FILTER_INPUT_CLASS} w-full cursor-pointer`}
                        >
                          <option value="single" className="bg-[#181412]">
                            Single Target
                          </option>
                          <option value="neighbors-aoe" className="bg-[#181412]">
                            Target &amp; Neighbors
                          </option>
                          <option value="all-enemies" className="bg-[#181412]">
                            All Enemies
                          </option>
                          <option value="self-buff" className="bg-[#181412]">
                            Self / Draw
                          </option>
                        </select>
                      </div>
                    </div>

                    {/* Inline Status DoT / General Border Art control when acidic-corrosion / burn / poison / curse is active */}
                    {(activeSlotEffectId === 'acidic-corrosion' ||
                      activeSlotEffectId === 'burn' ||
                      activeSlotEffectId === 'poison' ||
                      activeSlotEffectId === 'curse') && (
                      <div
                        data-testid="studio-status-art-panel"
                        className={`rounded-md border p-2.5 space-y-2 ${
                          activeSlotEffectId === 'acidic-corrosion'
                            ? 'border-lime-500/55 bg-[#0c1710]'
                            : 'border-orange-500/40 bg-[#1a110b]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            className={`font-display text-[9.5px] font-bold tracking-wider uppercase ${
                              activeSlotEffectId === 'acidic-corrosion'
                                ? 'text-lime-300'
                                : 'text-orange-200'
                            }`}
                          >
                            {activeSlotEffectId === 'acidic-corrosion'
                              ? 'GENERAL BORDER ART · ACIDIC CORROSION'
                              : `STATUS DOT VISUAL (${activeImpactMeta.title})`}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {activeSlotEffectId === 'acidic-corrosion' && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playModalOpen();
                                  setEffectPreviewOpen(true);
                                }}
                                className="px-2 py-0.5 rounded border border-lime-400/80 bg-lime-950/80 hover:bg-lime-900 text-[9px] font-display font-bold text-lime-100 cursor-pointer"
                              >
                                WATCH STAGE
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playModalOpen();
                                setImpactPreviewOpen(true);
                              }}
                              className="px-2 py-0.5 rounded border border-[#614a32] bg-[#140e09] text-[9px] font-display font-bold text-amber-200 cursor-pointer"
                            >
                              PREVIEW DOT
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveTargetImpact}
                              className="px-2 py-0.5 rounded border border-amber-400/70 bg-amber-900/60 text-[9px] font-display font-bold text-amber-100 cursor-pointer"
                            >
                              SAVE DOT
                            </button>
                          </div>
                        </div>

                        {activeSlotEffectId === 'acidic-corrosion' && (() => {
                          const sampleVictim =
                            cards.find(
                              (c) =>
                                c.id === 'card-terrabane-lvl1' && c.id !== selectedCard?.id
                            ) ??
                            cards.find((c) => c.cardType !== 'spell' && c.id !== selectedCard?.id) ??
                            previewCardWithDraft ??
                            selectedCard;
                          if (!sampleVictim) return null;
                          const sampleImpact = {
                            effectId: 'acidic-corrosion' as const,
                            artworkId:
                              draftImpactConfig.effectId === 'acidic-corrosion'
                                ? draftImpactConfig.artworkId
                                : savedTargetImpacts['acidic-corrosion'].artworkId,
                            timing: 'end-of-turn' as const,
                            speed:
                              draftImpactConfig.effectId === 'acidic-corrosion'
                                ? draftImpactConfig.speed
                                : savedTargetImpacts['acidic-corrosion'].speed,
                            transparency:
                              draftImpactConfig.effectId === 'acidic-corrosion'
                                ? draftImpactConfig.transparency
                                : savedTargetImpacts['acidic-corrosion'].transparency,
                            turnsRemaining: 3,
                            tickDamage: activeSlotValue,
                            tickHeal: 0,
                            sourceCardName: selectedCard?.name ?? 'MEDUSARA LVL 1',
                          };
                          return (
                            <div className="rounded border border-lime-500/35 bg-[#08100a] p-2 flex items-center gap-3">
                              <div className="shrink-0">
                                <BattleCardTile
                                  card={sampleVictim}
                                  cachedArtMap={cachedArtMap}
                                  variant="board"
                                  cardScale={0.56}
                                  currentHealth={sampleVictim.health}
                                  maxHealth={sampleVictim.health}
                                  activeImpacts={[sampleImpact]}
                                  impactVariant="preview"
                                  ariaLabel={`Poisoned ${sampleVictim.name} preview`}
                                />
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="font-display text-[9.5px] font-bold text-lime-200 tracking-wide">
                                  EXTRACTED GREEN ART ON TARGET
                                </div>
                                <p className="text-[10px] leading-snug text-[#c7d6c3]">
                                  Attacked / poisoned cards get this reusable green border layer and lose{' '}
                                  <strong className="text-lime-300">-{activeSlotValue} HP</strong> at End of Turn.
                                </p>
                              </div>
                            </div>
                          );
                        })()}

                        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                          {availableImpactArtworks.map((artOpt) => {
                            const isSel = draftImpactConfig.artworkId === artOpt.id;
                            return (
                              <button
                                key={artOpt.id}
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  setDraftImpactConfig((prev) => ({ ...prev, artworkId: artOpt.id }));
                                }}
                                className={`px-2 py-1 rounded border flex items-center gap-1.5 shrink-0 cursor-pointer ${
                                  isSel
                                    ? 'border-lime-400 bg-[#1a2b1d]'
                                    : 'border-[#4a3a27] bg-[#14100c]'
                                }`}
                              >
                                <TargetImpactArtworkThumb artwork={artOpt} className="w-7 h-7 shrink-0" />
                                <span className="font-display text-[8.5px] font-bold text-[#fde68a]">
                                  {artOpt.shortName}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 3. CHOOSE ABILITY ANIMATION */}
                  <div className="space-y-1.5">
                    <span className={FILTER_LABEL_CLASS}>
                      {!activeSlotEffectId ? '3 · CHOOSE ABILITY ANIMATION' : 'CHOOSE ABILITY ANIMATION'}
                    </span>
                    {abilitySequenceOptionsForCard(selectedCard)
                      .filter((opt) => allowedAbilitySequenceIds.includes(opt.id))
                      .map((seqOpt) => {
                        const isSel = abilitySequenceId === seqOpt.id;
                        return (
                          <button
                            key={seqOpt.id}
                            type="button"
                            aria-pressed={isSel}
                            onClick={() => {
                              soundEngine.playClick();
                              setAbilitySequenceId(seqOpt.id);
                              setExtractChannel('ability');
                              setSelectedExtractStage(null);
                              setStageMode('ability');
                              setStagePaused(false);
                              setStageReplayToken((t) => t + 1);
                            }}
                            className={`w-full px-3 py-2 rounded-lg border flex items-center gap-2.5 cursor-pointer text-left transition-all ${
                              isSel
                                ? 'bg-gradient-to-b from-[#4a3620] to-[#241a10] border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                                : 'bg-[#181310] border-[#5a442e] hover:border-[#8f6e43]'
                            }`}
                          >
                            {seqOpt.stages.length > 0 ? (
                              <AttackSequenceFrameThumb
                                sequenceId={seqOpt.id}
                                stageNumber={4}
                                className="w-10 h-10 rounded border border-amber-400/40 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded border border-[#5a442e] bg-[#120e0b] flex items-center justify-center shrink-0">
                                <Sparkles className="w-4 h-4 text-[#b9a88e]" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="font-display text-[11px] font-bold tracking-wider text-[#f3ead8] truncate">
                                {seqOpt.label}
                              </div>
                              <div className="text-[10px] text-[#b4a48a] truncate">
                                {seqOpt.subtitle}
                              </div>
                            </div>
                            {isSel && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                          </button>
                        );
                      })}
                  </div>

                  {/* 4. TWEAK ABILITY ANIMATION */}
                  <div className="rounded-lg border border-[#4a3a28] bg-[#14110f] p-2.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88]">
                        {!activeSlotEffectId ? '4 · TWEAK ABILITY ANIMATION' : 'TWEAK ABILITY ANIMATION'} · SPEED &amp; 60FPS
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setAbilitySpeed(1.0);
                          setAbilitySmoothness(DEFAULT_CARD_ABILITY_SMOOTHNESS);
                        }}
                        className="text-[9.5px] font-display font-bold text-[#bfb097] hover:text-amber-200 cursor-pointer"
                      >
                        RESET
                      </button>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                        <span>Playback Speed</span>
                        <span className="font-mono-nums text-amber-200 font-bold">
                          {abilitySpeed.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.25}
                        max={3.0}
                        step={0.05}
                        value={abilitySpeed}
                        onChange={(e) => {
                          setAbilitySpeed(clampAttackSpeed(Number(e.target.value)));
                          setExtractChannel('ability');
                          setStageMode('ability');
                          setStagePaused(false);
                        }}
                        aria-label="Ability playback speed"
                        className="w-full fantasy-slider"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                        <span>60fps Smoothstep Blend</span>
                        <span className="font-mono-nums text-amber-200 font-bold">
                          {abilitySmoothness}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        value={abilitySmoothness}
                        onChange={(e) => {
                          setAbilitySmoothness(clampAttackSmoothness(Number(e.target.value)));
                          setExtractChannel('ability');
                          setStageMode('ability');
                          setStagePaused(false);
                        }}
                        aria-label="Ability smoothness blend"
                        className="w-full fantasy-slider"
                      />
                    </div>
                  </div>

                  {resolvedAbilitySpec.stages.length > 0 && (
                    <div className="space-y-2 rounded-lg border border-[#4a3a28] bg-[#14110f] p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88]">
                          ABILITY 6-STAGE SEQUENCE
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setSelectedExtractStage(null);
                              setExtractChannel('ability');
                              setStageMode('ability');
                              setStagePaused(false);
                              setStageReplayToken((t) => t + 1);
                            }}
                            className={`px-2 py-0.5 rounded font-display text-[9px] font-bold tracking-wider border cursor-pointer ${
                              selectedExtractStage === null
                                ? 'bg-amber-950/70 border-amber-400/70 text-amber-200'
                                : 'bg-[#1d1712] border-[#5a4733] text-[#bfb097] hover:border-amber-400/50'
                            }`}
                          >
                            LIVE 60FPS
                          </button>
                          {resolvedAbilitySpec.sheetUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setExtractChannel('ability');
                                setSheetModalOpen((v) => !v);
                              }}
                              className="px-2 py-0.5 rounded font-display text-[9px] font-bold tracking-wider border border-[#5a4733] bg-[#1d1712] hover:border-amber-400/60 text-amber-200 cursor-pointer inline-flex items-center gap-1"
                            >
                              <Film className="w-2.5 h-2.5" />
                              SHEET
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {resolvedAbilitySpec.stages.map((st) => {
                          const isStageSel = selectedExtractStage === st.stageNumber;
                          return (
                            <button
                              key={st.stageNumber}
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                setSelectedExtractStage(st.stageNumber);
                                setStageMode('ability');
                                setStagePaused(false);
                              }}
                              className={`rounded-lg border overflow-hidden text-left cursor-pointer transition-all bg-[#0e0b0a] ${
                                isStageSel
                                  ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                                  : 'border-[#4a3a27] hover:border-[#8c6b3f]'
                              }`}
                            >
                              <div className="relative h-12 w-full">
                                <AttackSequenceFrameThumb
                                  sequenceId={resolvedAbilitySpec.id}
                                  stageNumber={st.stageNumber}
                                  className="w-full h-full"
                                />
                                <span className="absolute top-1 left-1 px-1 rounded bg-black/80 font-display text-[8px] font-bold text-amber-300">
                                  F{st.stageNumber}
                                </span>
                              </div>
                              <div className="px-1.5 py-1 border-t border-[#2b2218]">
                                <div className="font-display text-[8px] font-bold tracking-wide text-[#f2e4c7] truncate">
                                  {st.stageTitle}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}

              <button
                type="button"
                onClick={() => handleSaveCard()}
                disabled={!selectedCard}
                className="w-full btn-bronze-gold py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer disabled:opacity-50"
              >
                SAVE SETTING ON THAT CARD
              </button>
            </div>
          )}

          {/* ---- TAB 2: SUMMON (CHOOSE SUMMON ANIMATION & TWEAK SUMMON ANIMATION) ---- */}
          {!isSpellCard && centerTab === 'summon' && (
            <div className="space-y-3">
              {/* 1. Choose Summon Animation */}
              <div className="space-y-1.5">
                <span className={FILTER_LABEL_CLASS}>1 · CHOOSE SUMMON ANIMATION</span>
                {summonSequenceOptionsForCard(selectedCard)
                  .filter((opt) => allowedSummonSequenceIds.includes(opt.id))
                  .map((seqOpt) => {
                    const isSel = summonSequenceId === seqOpt.id;
                    return (
                      <button
                        key={seqOpt.id}
                        type="button"
                        aria-pressed={isSel}
                        onClick={() => {
                          soundEngine.playClick();
                          setSummonSequenceId(seqOpt.id);
                          setExtractChannel('summon');
                          setSelectedExtractStage(null);
                          setStageMode('summon');
                          setStagePaused(false);
                          setStageReplayToken((t) => t + 1);
                        }}
                        className={`w-full px-3 py-2 rounded-lg border flex items-center gap-2.5 cursor-pointer text-left transition-all ${
                          isSel
                            ? 'bg-gradient-to-b from-[#4a3620] to-[#241a10] border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                            : 'bg-[#181310] border-[#5a442e] hover:border-[#8f6e43]'
                        }`}
                      >
                        {seqOpt.stages.length > 0 ? (
                          <AttackSequenceFrameThumb
                            sequenceId={seqOpt.id}
                            stageNumber={4}
                            className="w-10 h-10 rounded border border-amber-400/40 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded border border-[#5a442e] bg-[#120e0b] flex items-center justify-center shrink-0">
                            <Flame className="w-4 h-4 text-[#b9a88e]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-display text-[11px] font-bold tracking-wider text-[#f3ead8] truncate">
                            {seqOpt.label}
                          </div>
                          <div className="text-[10px] text-[#b4a48a] truncate">
                            {seqOpt.subtitle}
                          </div>
                        </div>
                        {isSel && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                      </button>
                    );
                  })}
              </div>

              {/* 2. Tweak Summon Animation */}
              <div className="rounded-lg border border-[#4a3a28] bg-[#14110f] p-2.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88]">
                    2 · TWEAK SUMMON ANIMATION · SPEED &amp; 60FPS
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSummonSpeed(1.0);
                      setSummonSmoothness(DEFAULT_CARD_SUMMON_SMOOTHNESS);
                    }}
                    className="text-[9.5px] font-display font-bold text-[#bfb097] hover:text-amber-200 cursor-pointer"
                  >
                    RESET
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                    <span>Playback Speed</span>
                    <span className="font-mono-nums text-amber-200 font-bold">
                      {summonSpeed.toFixed(2)}x
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={3.0}
                    step={0.05}
                    value={summonSpeed}
                    onChange={(e) => {
                      setSummonSpeed(clampAttackSpeed(Number(e.target.value)));
                      setExtractChannel('summon');
                      setStageMode('summon');
                      setStagePaused(false);
                    }}
                    aria-label="Summon playback speed"
                    className="w-full fantasy-slider"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-[10px] text-[#cbb89a] mb-1">
                    <span>60fps Smoothstep Blend</span>
                    <span className="font-mono-nums text-amber-200 font-bold">
                      {summonSmoothness}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={summonSmoothness}
                    onChange={(e) => {
                      setSummonSmoothness(clampAttackSmoothness(Number(e.target.value)));
                      setExtractChannel('summon');
                      setStageMode('summon');
                      setStagePaused(false);
                    }}
                    aria-label="Summon smoothness blend"
                    className="w-full fantasy-slider"
                  />
                </div>
              </div>

              {resolvedSummonSpec.stages.length > 0 && (
                <div className="space-y-2 rounded-lg border border-[#4a3a28] bg-[#14110f] p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[10px] font-bold tracking-wider text-[#f3cf88]">
                      SUMMON 6-STAGE SEQUENCE
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSelectedExtractStage(null);
                          setExtractChannel('summon');
                          setStageMode('summon');
                          setStagePaused(false);
                          setStageReplayToken((t) => t + 1);
                        }}
                        className={`px-2 py-0.5 rounded font-display text-[9px] font-bold tracking-wider border cursor-pointer ${
                          selectedExtractStage === null
                            ? 'bg-amber-950/70 border-amber-400/70 text-amber-200'
                            : 'bg-[#1d1712] border-[#5a4733] text-[#bfb097] hover:border-amber-400/50'
                        }`}
                      >
                        LIVE 60FPS
                      </button>
                      {resolvedSummonSpec.sheetUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setExtractChannel('summon');
                            setSheetModalOpen((v) => !v);
                          }}
                          className="px-2 py-0.5 rounded font-display text-[9px] font-bold tracking-wider border border-[#5a4733] bg-[#1d1712] hover:border-amber-400/60 text-amber-200 cursor-pointer inline-flex items-center gap-1"
                        >
                          <Film className="w-2.5 h-2.5" />
                          SHEET
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {resolvedSummonSpec.stages.map((st) => {
                      const isStageSel = selectedExtractStage === st.stageNumber;
                      return (
                        <button
                          key={st.stageNumber}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setSelectedExtractStage(st.stageNumber);
                            setStageMode('summon');
                            setStagePaused(false);
                          }}
                          className={`rounded-lg border overflow-hidden text-left cursor-pointer transition-all bg-[#0e0b0a] ${
                            isStageSel
                              ? 'border-amber-400 shadow-[0_0_12px_rgba(251,191,36,0.35)]'
                              : 'border-[#4a3a27] hover:border-[#8c6b3f]'
                          }`}
                        >
                          <div className="relative h-12 w-full">
                            <AttackSequenceFrameThumb
                              sequenceId={resolvedSummonSpec.id}
                              stageNumber={st.stageNumber}
                              className="w-full h-full"
                            />
                            <span className="absolute top-1 left-1 px-1 rounded bg-black/80 font-display text-[8px] font-bold text-amber-300">
                              F{st.stageNumber}
                            </span>
                          </div>
                          <div className="px-1.5 py-1 border-t border-[#2b2218]">
                            <div className="font-display text-[8px] font-bold tracking-wide text-[#f2e4c7] truncate">
                              {st.stageTitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={!selectedCard}
                onClick={() =>
                  handleSaveCard(
                    `Saved ${selectedCard?.name} summon animation (${summonSpeed.toFixed(2)}x) onto card.`
                  )
                }
                className="w-full btn-bronze-gold py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer disabled:opacity-50"
              >
                SAVE SETTING ON THAT CARD
              </button>
            </div>
          )}
            </>
          )}
        </section>

        {/* ============ COL 3 (4/12): INTERACTIVE SCROLL -> CLICK STAGE / SPELL STAGE ============ */}
        <section className="lg:col-span-4 lg:sticky lg:top-4 rounded-xl border border-amber-400/45 bg-gradient-to-b from-[#1d1813] to-[#110f0d] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.65)] flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 border-b border-[#443523] pb-2">
            <h3 className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
              {isSpellCard ? 'SPELL CAST STAGE PREVIEW' : 'PREVIEW ON THE FIELD'}
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-pressed={stage3dEnabled}
                onClick={() => {
                  soundEngine.playClick();
                  setStage3dEnabled((v) => !v);
                }}
                className={`px-2 py-0.5 rounded border font-display text-[9px] font-bold tracking-wider cursor-pointer ${
                  stage3dEnabled
                    ? 'border-amber-400/70 bg-amber-950/50 text-amber-200'
                    : 'border-[#5a4733] bg-[#1a1510] text-[#9b8b74]'
                }`}
              >
                3D {stage3dEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                aria-pressed={stageLoop}
                onClick={() => {
                  soundEngine.playClick();
                  const next = !stageLoop;
                  setStageLoop(next);
                  if (next && stageMode === 'idle') {
                    setStageMode(
                      isSpellCard
                        ? 'ability'
                        : centerTab === 'summon'
                          ? 'summon'
                          : selectedSlotIdx === 0
                            ? 'attack'
                            : 'ability'
                    );
                  }
                  setStagePaused(false);
                  setStageReplayToken((t) => t + 1);
                }}
                className={`px-2 py-0.5 rounded border font-display text-[9px] font-bold cursor-pointer inline-flex items-center gap-1 ${
                  stageLoop
                    ? 'border-amber-400 bg-[#3a2a16] text-amber-100'
                    : 'border-[#5d472d] bg-[#1a1510] text-[#d8cab2]'
                }`}
              >
                <Repeat className="w-2.5 h-2.5" />
                LOOP
              </button>
            </div>
          </div>

          {/* Interactive Transport Controls */}
          {isSpellCard ? (
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-testid="abilities-test-spell-cast"
                disabled={!selectedCard}
                onClick={() => {
                  soundEngine.playCardOverlay();
                  setSelectedExtractStage(null);
                  setStagePaused(false);
                  setSpellStageScrollOpen(true);
                  setStageMode('ability');
                  setStageReplayToken((t) => t + 1);
                }}
                className="py-1.5 px-2 rounded-md border border-emerald-400/70 bg-[#10261b] hover:border-emerald-300 font-display text-[9.5px] font-bold text-emerald-100 inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3 text-emerald-300" />
                TEST SPELL CAST
              </button>
              <button
                type="button"
                disabled={!selectedCard}
                onClick={() => {
                  soundEngine.playClick();
                  setSpellStageScrollOpen((v) => !v);
                }}
                className={`py-1.5 px-2 rounded-md border font-display text-[9.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  spellStageScrollOpen
                    ? 'border-amber-400 bg-[#3a2a16] text-amber-100'
                    : 'border-[#5d472d] bg-[#1a1510] hover:border-amber-400 text-[#d8cab2]'
                }`}
              >
                {spellStageScrollOpen ? 'ROLL SHUT' : 'UNROLL SCROLL'}
              </button>
              <button
                type="button"
                aria-pressed={stagePaused}
                onClick={() => {
                  soundEngine.playClick();
                  setStagePaused((p) => !p);
                }}
                className={`py-1.5 px-2 rounded-md border font-display text-[9.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  stagePaused
                    ? 'border-amber-400 bg-[#3a2a16] text-amber-100'
                    : 'border-[#5d472d] bg-[#1a1510] hover:border-amber-400 text-[#d8cab2]'
                }`}
              >
                <Pause className="w-3 h-3" />
                {stagePaused ? 'RESUME' : 'PAUSE'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-testid="abilities-test-ability"
                disabled={!selectedCard}
                onClick={() => {
                  if (selectedSlotIdx === 0) {
                    soundEngine.playCardOverlay();
                    setSelectedExtractStage(null);
                    setStagePaused(false);
                    setStageMode('attack');
                    setStageReplayToken((t) => t + 1);
                  } else if (currentSlot && isWheelSlotActive(currentSlot) && currentSlot.effectId) {
                    triggerSlotAnimationOnStage(selectedSlotIdx);
                  } else {
                    soundEngine.playCardOverlay();
                    setSelectedExtractStage(null);
                    setStagePaused(false);
                    setStageMode('ability');
                    setStageReplayToken((t) => t + 1);
                  }
                }}
                className="py-1.5 px-2 rounded-md border border-[#5d472d] bg-[#1a1510] hover:border-amber-400 font-display text-[9.5px] font-bold text-amber-100 inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Sparkles className="w-3 h-3 text-amber-300" />
                TEST ABILITY
              </button>
              <button
                type="button"
                disabled={!selectedCard}
                onClick={() => {
                  soundEngine.playCardOverlay();
                  setSelectedExtractStage(null);
                  setStagePaused(false);
                  setStageMode('summon');
                  setStageReplayToken((t) => t + 1);
                }}
                className="py-1.5 px-2 rounded-md border border-[#5d472d] bg-[#1a1510] hover:border-amber-400 font-display text-[9.5px] font-bold text-amber-100 inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Flame className="w-3 h-3 text-orange-300" />
                TEST SUMMON
              </button>
              <button
                type="button"
                aria-pressed={stagePaused}
                onClick={() => {
                  soundEngine.playClick();
                  setStagePaused((p) => !p);
                }}
                className={`py-1.5 px-2 rounded-md border font-display text-[9.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer ${
                  stagePaused
                    ? 'border-amber-400 bg-[#3a2a16] text-amber-100'
                    : 'border-[#5d472d] bg-[#1a1510] hover:border-amber-400 text-[#d8cab2]'
                }`}
              >
                <Pause className="w-3 h-3" />
                {stagePaused ? 'RESUME' : 'PAUSE'}
              </button>
            </div>
          )}

          {/* Turn Survival Simulator & WebGL2 Transform Test Strip */}
          {draftSlots.some((s) => isWheelSlotActive(s) && s.effectId === 'transform') && (
            <div className="rounded-lg border border-sky-500/40 bg-[#0d1420] px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="font-display text-[9.5px] font-bold tracking-wider text-sky-200 uppercase">
                SIMULATE TURN
              </span>
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3].map((survived) => {
                  const active = simTurnsSurvived === survived;
                  return (
                    <button
                      key={survived}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSimTurnsSurvived(survived);
                      }}
                      className={`px-2 py-0.5 rounded font-display text-[9px] font-bold border cursor-pointer transition-colors ${
                        active
                          ? 'bg-sky-600/80 border-sky-300 text-white shadow-[0_0_8px_rgba(56,189,248,0.5)]'
                          : 'bg-[#141a26] border-[#334155] text-slate-300 hover:border-sky-400/60'
                      }`}
                    >
                      T{survived + 1} ({survived}T)
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    const tIdx = draftSlots.findIndex(
                      (s) => isWheelSlotActive(s) && s.effectId === 'transform'
                    );
                    if (tIdx >= 0) {
                      const req = getSlotRequiredTurns(draftSlots[tIdx]);
                      if (simTurnsSurvived < req) setSimTurnsSurvived(req);
                      setSelectedSlotIdx(tIdx);
                      window.setTimeout(() => triggerSlotAnimationOnStage(tIdx), 20);
                    }
                  }}
                  className="ml-1 px-2 py-0.5 rounded font-display text-[9px] font-bold border border-amber-400/80 bg-amber-950/70 text-amber-200 hover:bg-amber-800/70 cursor-pointer"
                >
                  WEBGL2 MORPH
                </button>
              </div>
            </div>
          )}

          {/* Extract Z3 Super Power Cap Simulator & Hold-Left-Click Test Strip */}
          {draftSlots.some(
            (s) =>
              isWheelSlotActive(s) &&
              (s.effectId === 'super-power' || s.effectId === 'upgrade-super-power')
          ) &&
            (() => {
              const superSlot = draftSlots.find(
                (s) => isWheelSlotActive(s) && s.effectId === 'super-power'
              );
              const stopLimitMs = superSlot
                ? clampSlotDurationMs(superSlot.durationMs ?? MAX_SUPER_POWER_CAP_MS, 'super-power')
                : MAX_SUPER_POWER_CAP_MS;
              const effectiveCapSec = (
                Math.max(500, Math.min(studioSimSuperCapMs, stopLimitMs)) / 1000
              ).toFixed(1);
              return (
                <div className="rounded-lg border border-orange-500/45 bg-[#1b0f08] px-2.5 py-2 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="font-display text-[9.5px] font-bold tracking-wider text-orange-200 uppercase">
                      EXTRACT Z3 CAP ({(studioSimSuperCapMs / 1000).toFixed(0)}s)
                    </span>
                    <div className="flex items-center gap-1">
                      {[
                        { cap: 2000, label: '2s Base' },
                        { cap: 4000, label: '4s +1' },
                        { cap: 6000, label: '6s Full' },
                      ].map((opt) => {
                        const active = studioSimSuperCapMs === opt.cap;
                        return (
                          <button
                            key={opt.cap}
                            type="button"
                            onClick={() => {
                              soundEngine.playClick();
                              setStudioSimSuperCapMs(opt.cap);
                            }}
                            className={`px-1.5 py-0.5 rounded font-display text-[9px] font-bold border cursor-pointer ${
                              active
                                ? 'bg-orange-600/80 border-orange-300 text-white'
                                : 'bg-[#120b07] border-[#4d3521] text-amber-200/75 hover:border-orange-400/70'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  {superSlot && (
                    <button
                      type="button"
                      data-testid="studio-super-power-hold-btn"
                      onMouseDown={(e) => {
                        if (e.button !== 0) return;
                        e.preventDefault();
                        const spIdx = draftSlots.findIndex((s) => s.effectId === 'super-power');
                        if (spIdx >= 0) setSelectedSlotIdx(spIdx);
                        startStudioSuperPowerHold(superSlot);
                      }}
                      className="w-full py-1.5 px-2.5 rounded-md border border-orange-400/75 bg-gradient-to-r from-[#5a2208] via-[#7c2d12] to-[#5a2208] hover:brightness-110 font-display text-[10px] font-bold tracking-wider text-amber-100 inline-flex items-center justify-center gap-1.5 cursor-pointer select-none shadow-[0_0_14px_rgba(249,115,22,0.35)]"
                    >
                      <Flame className="w-3.5 h-3.5 text-orange-300" />
                      HOLD LEFT-CLICK · SUPER POWER ({effectiveCapSec}s STOP)
                    </button>
                  )}
                </div>
              );
            })()}

          {/* Live Cavern Stage (Scroll Wheel highlights without scrolling page, Click activates!) */}
          <div
            ref={wheelStageRef}
            data-testid="forge-live-preview-stage"
            onMouseMove={(e) => {
              if (!stage3dEnabled) return;
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0 || rect.height <= 0) return;
              const px = (e.clientX - rect.left) / rect.width - 0.5;
              const py = (e.clientY - rect.top) / rect.height - 0.5;
              setStage3dTilt({
                rx: Number((-py * 18).toFixed(2)),
                ry: Number((px * 22).toFixed(2)),
              });
            }}
            onMouseLeave={() => {
              setStage3dTilt({ rx: 3, ry: -5 });
            }}
            className="relative h-[350px] rounded-xl overflow-visible border border-[#6a5233] bg-[#090b10] flex items-center justify-center select-none shadow-inner overscroll-contain"
            style={{ perspective: '980px' }}
          >
            <img
              src={cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-75 rounded-xl"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-black/55 via-[#0d0a12]/20 to-black/80 rounded-xl"
            />
            {/* Battlefield field: enemy row (top), midfield line, your slot podium (bottom) */}
            <div aria-hidden="true" className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
              <span className="absolute top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-black/60 border border-rose-400/40 font-display text-[8px] font-bold tracking-widest text-rose-200 z-20">
                ENEMY FIELD
              </span>
              {(() => {
                const showReapingTarget =
                  isSpellCard && abilitySequenceId === SOUL_REAPING_HANDS_ID;
                const sampleReapVictim = showReapingTarget
                  ? (cards.find(
                      (c) =>
                        c.cardType !== 'spell' &&
                        c.power <= (spellEffect.thresholdPower ?? 10)
                    ) ??
                    cards.find((c) => c.cardType !== 'spell') ??
                    null)
                  : null;
                const reapingActive =
                  showReapingTarget &&
                  (stageMode === 'ability' || selectedExtractStage !== null);
                return (
                  <span
                    ref={studioEnemyTargetRef}
                    className={`absolute top-8 left-1/2 -translate-x-1/2 flex items-center justify-center ${
                      sampleReapVictim
                        ? 'z-30 w-24 h-28'
                        : 'w-16 h-20 rounded-lg border border-dashed border-rose-300/30 bg-black/30 opacity-60'
                    }`}
                  >
                    {sampleReapVictim ? (
                      <div className="relative flex items-center justify-center">
                        <div
                          key={`studio-reap-victim-${stageReplayToken}-${selectedExtractStage ?? 'live'}-${stagePaused}`}
                          className={
                            reapingActive && !stagePaused && selectedExtractStage === null
                              ? 'animate-soul-reap-pull'
                              : undefined
                          }
                          style={
                            selectedExtractStage !== null
                              ? {
                                  transform:
                                    selectedExtractStage >= 5
                                      ? 'translateY(14px) scale(0.65) rotate(-4deg)'
                                      : selectedExtractStage >= 4
                                        ? 'scale(0.9) rotate(2deg)'
                                        : 'scale(1)',
                                  opacity:
                                    selectedExtractStage === 6
                                      ? 0.25
                                      : selectedExtractStage === 5
                                        ? 0.72
                                        : 1,
                                }
                              : undefined
                          }
                        >
                          <BattleCardTile
                            card={sampleReapVictim}
                            cachedArtMap={cachedArtMap}
                            variant="board"
                            ownerSide="enemy"
                            cardScale={0.62}
                            currentHealth={sampleReapVictim.health}
                            maxHealth={sampleReapVictim.health}
                          />
                        </div>
                        {reapingActive && (
                          <CardAttackSequenceOverlay
                            sequenceId={SOUL_REAPING_HANDS_ID}
                            mode="ability"
                            stageNumber={selectedExtractStage}
                            paused={stagePaused}
                            replayKey={`target-${stageReplayToken}`}
                            loop={stageLoop}
                            speed={abilitySpeed}
                            smoothness={abilitySmoothness}
                            customStripUrl={customAbilityStripUrl || null}
                            customFrameCount={customAbilityFrameCount}
                            boxWidthPct={160}
                            boxHeightPct={160}
                            centerLeftPct="50%"
                            centerTopPct="52%"
                            showStageBadge
                          />
                        )}
                      </div>
                    ) : (
                      <Skull className="w-5 h-5 text-rose-200/60" />
                    )}
                  </span>
                );
              })()}
              <span className="absolute left-0 right-0 top-1/2 h-px bg-amber-200/25" />
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-24 h-6 rounded-full border border-amber-200/20" />
              <span className="absolute bottom-5 left-1/2 -translate-x-1/2 w-44 h-8 rounded-[50%] bg-amber-400/15 border border-amber-300/40 shadow-[0_0_18px_rgba(251,191,36,0.25)]" />
              <span className="absolute bottom-1.5 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-black/60 border border-amber-400/40 font-display text-[8px] font-bold tracking-widest text-amber-200">
                YOUR FIELD SLOT
              </span>
            </div>

            {previewCardWithDraft ? (
              isSpellCard ? (
                <div
                  key={`studio-spell-stage-${stageMode}-${stageReplayToken}-${stageLoop}`}
                  className="relative z-10 inline-flex items-center justify-center transition-transform duration-150 ease-out mt-14"
                  style={{
                    transform: stage3dEnabled
                      ? `rotateX(${stage3dTilt.rx}deg) rotateY(${stage3dTilt.ry}deg)`
                      : 'none',
                  }}
                >
                  <div className="relative">
                    <SpellScrollCard
                      card={previewCardWithDraft}
                      cachedArtMap={cachedArtMap}
                      sizeMode="card"
                      effectOpen={spellStageScrollOpen}
                      onToggleEffect={() => setSpellStageScrollOpen((v) => !v)}
                    />
                    {(stageMode === 'ability' || selectedExtractStage !== null) &&
                      abilitySequenceId !== 'none' &&
                      abilitySequenceId !== SOUL_REAPING_HANDS_ID && (
                        <CardAttackSequenceOverlay
                          sequenceId={abilitySequenceId}
                          mode="ability"
                          stageNumber={selectedExtractStage}
                          paused={stagePaused}
                          replayKey={stageReplayToken}
                          loop={stageLoop}
                          speed={abilitySpeed}
                          smoothness={abilitySmoothness}
                          customStripUrl={customAbilityStripUrl || null}
                          customFrameCount={customAbilityFrameCount}
                          boxWidthPct={customAbilityBoxWidthPct}
                          boxHeightPct={customAbilityBoxHeightPct}
                          centerLeftPct={`${customAbilityCenterLeftPct}%`}
                          centerTopPct={`${customAbilityCenterTopPct}%`}
                          showStageBadge
                        />
                      )}
                  </div>
                </div>
              ) : (
                <div
                  key={`studio-stage-${stageMode}-${stageReplayToken}-${stageLoop}-${transformedPreviewCard?.id ?? 'base'}`}
                  className="relative z-10 inline-flex items-center -ml-3 transition-transform duration-150 ease-out"
                  style={{
                    transform: stage3dEnabled
                      ? `rotateX(${stage3dTilt.rx}deg) rotateY(${stage3dTilt.ry}deg)`
                      : 'none',
                  }}
                >
                  <div
                    ref={studioCardAnchorRef}
                    className="relative"
                    onMouseDown={(e) => {
                      if (e.button !== 0 || activeSlotEffectId !== 'super-power' || !currentSlot) return;
                      e.preventDefault();
                      startStudioSuperPowerHold(currentSlot);
                    }}
                  >
                    <BattleCardTile
                      card={transformedPreviewCard ?? previewCardWithDraft}
                      cachedArtMap={cachedArtMap}
                      variant="board"
                      cardScale={1.15}
                      currentHealth={(transformedPreviewCard ?? previewCardWithDraft).health}
                      maxHealth={(transformedPreviewCard ?? previewCardWithDraft).health}
                      activeImpacts={
                        activeSlotEffectId === 'acidic-corrosion'
                          ? [
                              {
                                effectId: 'acidic-corrosion',
                                artworkId:
                                  draftImpactConfig.effectId === 'acidic-corrosion'
                                    ? draftImpactConfig.artworkId
                                    : savedTargetImpacts['acidic-corrosion'].artworkId,
                                timing: 'end-of-turn',
                                speed:
                                  draftImpactConfig.effectId === 'acidic-corrosion'
                                    ? draftImpactConfig.speed
                                    : savedTargetImpacts['acidic-corrosion'].speed,
                                transparency:
                                  draftImpactConfig.effectId === 'acidic-corrosion'
                                    ? draftImpactConfig.transparency
                                    : savedTargetImpacts['acidic-corrosion'].transparency,
                                turnsRemaining: 3,
                                tickDamage: activeSlotValue,
                                tickHeal: 0,
                                sourceCardName: (transformedPreviewCard ?? previewCardWithDraft).name,
                              },
                            ]
                          : undefined
                      }
                      impactVariant="preview"
                      turnsSurvived={simTurnsSurvived}
                      animState={transformedPreviewCard ? 'transform' : 'idle'}
                      onClick={() => {
                        if (suppressStageCardClickRef.current) return;
                        triggerSlotAnimationOnStage(selectedSlotIdx);
                      }}
                      attackSequenceActive={stageMode === 'attack'}
                      attackSequenceStage={stageMode === 'attack' ? selectedExtractStage : null}
                      attackSequencePaused={stageMode === 'attack' ? stagePaused : false}
                      attackSequenceReplayKey={stageMode === 'attack' ? stageReplayToken : undefined}
                      attackSequenceLoop={stageLoop}
                      showAttackSequenceStageBadge={stageMode === 'attack'}
                      superPowerBreakoutActive={Boolean(studioSuperHold)}
                      summonSequenceActive={stageMode === 'summon'}
                      summonSequenceStage={stageMode === 'summon' ? selectedExtractStage : null}
                      summonSequencePaused={stageMode === 'summon' ? stagePaused : false}
                      summonSequenceReplayKey={stageMode === 'summon' ? stageReplayToken : undefined}
                      summonSequenceLoop={stageLoop}
                      showSummonSequenceStageBadge={stageMode === 'summon'}
                      abilitySequenceActive={stageMode === 'ability'}
                      abilitySequenceStage={stageMode === 'ability' ? selectedExtractStage : null}
                      abilitySequencePaused={stageMode === 'ability' ? stagePaused : false}
                      abilitySequenceReplayKey={stageMode === 'ability' ? stageReplayToken : undefined}
                      abilitySequenceLoop={stageLoop}
                      showAbilitySequenceStageBadge={stageMode === 'ability'}
                      ariaLabel={`Interactive preview ${(transformedPreviewCard ?? previewCardWithDraft).name}`}
                    />
                  </div>

                  <CardScrollWheel
                    selectedIndex={selectedSlotIdx}
                    slots={draftSlots}
                    shape={wheelShape}
                    showRuneHalo={false}
                    haloColor={activeEffectMeta?.glow ?? 'rgba(217, 119, 6, 0.78)'}
                    inline
                    compact
                    interactive
                    turnsSurvived={simTurnsSurvived}
                    onSelectSlot={(idx) => handleWheelSlotClickOnStage(idx)}
                    onHoldStartSlot={(idx) => {
                      setSelectedSlotIdx(idx);
                      startStudioSuperPowerHold(draftSlots[idx]);
                    }}
                  />
                </div>
              )
            ) : (
              <div className="relative z-10 text-xs text-[#9b8b74]">Panel 1: choose a character or spell</div>
            )}
          </div>

          <div className="fantasy-inset rounded-lg px-3 py-2 text-[10.5px] text-[#d6c6ac] flex items-center justify-between gap-2">
            <span>
              {isSpellCard ? (
                <>
                  Click scroll to unroll, or <strong className="text-emerald-300">TEST SPELL CAST</strong> at{' '}
                  <strong className="text-amber-200 tabular-nums">{abilitySpeed.toFixed(2)}x</strong>.
                </>
              ) : centerTab === 'summon' ? (
                <>
                  Summon preview at{' '}
                  <strong className="text-amber-200 tabular-nums">{summonSpeed.toFixed(2)}x</strong>{' '}
                  — click <strong className="text-amber-300">TEST SUMMON</strong> or save.
                </>
              ) : (
                <>
                  Scroll wheel to select a slot, click slot/card to preview, then{' '}
                  <strong className="text-amber-300">Save Setting on That Card</strong>.
                </>
              )}
            </span>
            <button
              type="button"
              data-testid="panel3-save-setting-btn"
              disabled={!selectedCard}
              onClick={() => handleSaveCard()}
              className="px-2.5 py-1 rounded bg-amber-600/80 hover:bg-amber-500 text-white font-display text-[9.5px] font-bold tracking-wider cursor-pointer shrink-0 disabled:opacity-40 whitespace-nowrap"
            >
              SAVE SETTING ON THAT CARD
            </button>
          </div>

          {/* Modal Launcher & Play With Card */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              data-testid="abilities-full-stage-modal-btn"
              disabled={!selectedCard}
              onClick={() => {
                soundEngine.playModalOpen();
                if (isSpellCard) {
                  setEffectPreviewOpen(true);
                } else if (centerTab === 'summon' || stageMode === 'summon') {
                  setSummonPreviewOpen(true);
                } else if (
                  selectedSlotIdx === 0 ||
                  stageMode === 'attack' ||
                  activeSlotEffectId === 'strike'
                ) {
                  setAttackPreviewOpen(true);
                } else {
                  setEffectPreviewOpen(true);
                }
              }}
              className="btn-bronze-stone py-2 rounded-lg font-display text-[10.5px] font-bold tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 text-amber-300 fill-current" />
              FULL STAGE MODAL
            </button>
            <button
              type="button"
              data-testid="abilities-play-with-card-btn"
              disabled={!selectedCard || !onPlayWithCard}
              onClick={handlePlayGameWithCard}
              className="btn-bronze-gold py-2 rounded-lg font-display text-[10px] font-bold tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              PLAY THE GAME WITH THIS CARD
            </button>
          </div>
        </section>
      </div>

      {/* Preview Modals */}
      {attackPreviewOpen && previewCardWithDraft && (
        <AttackPreviewModal
          attackerCard={previewCardWithDraft}
          enemyCards={cards}
          attackArtId="element"
          attackModeLabel={activeEffectMeta?.label ?? 'Strike Mode'}
          cachedArtMap={cachedArtMap}
          onClose={() => setAttackPreviewOpen(false)}
        />
      )}

      {effectPreviewOpen && previewCardWithDraft && (() => {
        const fallbackActiveIdx = draftSlots.findIndex(
          (s, i) => i > 0 && isWheelSlotActive(s) && Boolean(s.effectId)
        );
        const modalSlotIdx = activeSlotEffectId
          ? selectedSlotIdx
          : fallbackActiveIdx >= 0
            ? fallbackActiveIdx
            : selectedSlotIdx;
        const modalSlot = draftSlots[modalSlotIdx];
        const modalEffectId: WheelEffectId =
          (modalSlot && isWheelSlotActive(modalSlot) ? modalSlot.effectId : null) ??
          activeSlotEffectId ??
          'draw';
        const dotKey: TargetImpactEffectId | null =
          modalEffectId === 'acidic-corrosion' ||
          modalEffectId === 'burn' ||
          modalEffectId === 'poison' ||
          modalEffectId === 'curse'
            ? modalEffectId
            : null;
        return (
          <EffectPreviewModal
            card={previewCardWithDraft}
            effectId={modalEffectId}
            slots={draftSlots}
            activeSlotIndex={modalSlotIdx}
            visualArtId="none"
            hideAura
            attackArtId="element"
            durationMs={modalSlot?.durationMs ?? DEFAULT_SLOT_DURATION_MS}
            enemyCards={cards}
            initialSimTurns={simTurnsSurvived}
            initialSuperCapMs={studioSimSuperCapMs}
            activeImpactConfig={
              dotKey
                ? draftImpactConfig.effectId === dotKey
                  ? draftImpactConfig
                  : savedTargetImpacts[dotKey]
                : undefined
            }
            cachedArtMap={cachedArtMap}
            onClose={() => setEffectPreviewOpen(false)}
          />
        );
      })()}

      {summonPreviewOpen && previewCardWithDraft && (
        <SummonPreviewModal
          card={previewCardWithDraft}
          summonArtId="element"
          cachedArtMap={cachedArtMap}
          onClose={() => setSummonPreviewOpen(false)}
        />
      )}

      {impactPreviewOpen && (
        <TargetImpactPreviewModal
          cards={cards}
          config={draftImpactConfig}
          cachedArtMap={cachedArtMap}
          onClose={() => setImpactPreviewOpen(false)}
        />
      )}

      {studioSuperHold && (() => {
        const srcRect = studioCardAnchorRef.current?.getBoundingClientRect();
        const dstRect = studioEnemyTargetRef.current?.getBoundingClientRect();
        const fromPos = srcRect
          ? { x: srcRect.left + srcRect.width / 2, y: srcRect.top + srcRect.height / 2 }
          : null;
        const toPos = dstRect
          ? { x: dstRect.left + dstRect.width / 2, y: dstRect.top + dstRect.height / 2 }
          : null;
        const z3Hero = resolveExtractAutoLvl3Z3HeroForCard(selectedCard);
        return (
          <SuperPowerHoldOverlay
            active={!studioSuperHold.launching}
            holdMs={studioSuperHold.holdMs}
            unitCapMs={studioSuperHold.unitCapMs}
            effectiveMaxHoldMs={studioSuperHold.effectiveMaxHoldMs}
            launching={studioSuperHold.launching}
            launchProgress={studioSuperHold.launchProgress}
            fromPos={fromPos}
            toPos={toPos}
            casterName={selectedCard?.name ?? 'TERRABANE LVL 6'}
            baseDamage={studioSuperHold.baseDamage}
            casterAttack={selectedCard?.attack ?? 62}
            heroUrl={z3Hero?.url ?? null}
            heroCenterXPct={z3Hero?.centerXPct ?? null}
            heroHandXPct={z3Hero?.handXPct ?? null}
            heroHandYPct={z3Hero?.handYPct ?? null}
            introStripUrl={z3Hero?.introStripUrl ?? null}
            introFrameCount={z3Hero?.introFrameCount}
            introHoldFrameIndex={z3Hero?.introHoldFrameIndex}
            rocksStripUrl={z3Hero?.rocksStripUrl ?? null}
            rocksFrameCount={z3Hero?.rocksFrameCount}
            themeVariant={z3Hero?.themeVariant}
            chargeStyle={z3Hero?.chargeStyle}
          />
        );
      })()}
    </div>
  );
};
