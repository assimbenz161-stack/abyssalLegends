import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  Filter,
  Flame,
  Hammer,
  Plus,
  RotateCcw,
  Save,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trash2,
  Users,
  Wand2,
} from 'lucide-react';
import type {
  CampaignAllyDeckMode,
  CampaignStageOverrideConfig,
  CampaignStageOverrideStore,
  CampaignStageType,
  CampaignUnlockedEffectStyle,
  CardData,
} from '../types/game';
import {
  CAMPAIGN_MAX_DECK_SIZE,
  CAMPAIGN_TOTAL_STAGES,
  buildSmartBalancedStageDeck,
  deduplicateStageCardIds,
  getDuplicateCardStats,
  getStageDefinition,
  resetCampaignStageOverride,
  sortStageCardIds,
  upsertCampaignStageOverride,
  type StageDeckSortKey,
} from '../game/campaignLogic';
import { MAX_BATTLE_DECK_COPIES } from '../game/cardLogic';
import { FantasyArt } from './FantasyArt';

interface CampaignStageDecksPanelProps {
  cards: CardData[];
  cachedArtMap: Record<string, string>;
  stageOverrides: CampaignStageOverrideStore;
  onUpdateStageOverrides: (next: CampaignStageOverrideStore, savedStageNumber?: number) => void;
  initialStage?: number;
  initialPickerCardId?: string | null;
  initialPickerCardKey?: number;
  onLoadCardIntoForge?: (cardId: string) => void;
}

const QUICK_STAGE_PRESETS = [
  { stage: 1, label: 'Stage 1 · Forest Crossing' },
  { stage: 2, label: 'Stage 2 · Outcast Hunter' },
  { stage: 5, label: 'Stage 5 · Druid' },
  { stage: 10, label: 'Stage 10 · Sylvanus Boss' },
  { stage: 51, label: 'Stage 51 · Sulfur Crossing' },
  { stage: 87, label: 'Stage 87 · Volcano Pass' },
  { stage: 500, label: 'Stage 500 · Final Boss' },
];

const MAX_HERO_SLOTS = 5;

function normalizeHeroIdsInput(
  leadHeroId?: string | null,
  heroIds?: string[],
  validIds?: Set<string>
): string[] {
  const raw =
    heroIds && heroIds.length > 0
      ? heroIds
      : leadHeroId
        ? [leadHeroId]
        : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const id of raw) {
    if (typeof id !== 'string') continue;
    const trimmed = id.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    if (validIds && !validIds.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= MAX_HERO_SLOTS) break;
  }
  return out;
}

function buildDraftFromStage(
  stageNumber: number,
  overrides: CampaignStageOverrideStore
): CampaignStageOverrideConfig {
  const safeStage = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(stageNumber)));
  const existing = overrides[safeStage];
  const resolved = getStageDefinition(safeStage, overrides);
  const enemyHeroIds = normalizeHeroIdsInput(
    existing?.enemyHeroId !== undefined ? existing.enemyHeroId : resolved.enemyHeroId,
    existing?.enemyHeroIds !== undefined ? existing.enemyHeroIds : resolved.enemyHeroIds
  );
  const allyHeroIds = normalizeHeroIdsInput(
    existing?.allyHeroId ?? null,
    existing?.allyHeroIds !== undefined ? existing.allyHeroIds : resolved.allyHeroIds
  );
  return {
    stageNumber: safeStage,
    title: existing?.title ?? resolved.title,
    description: existing?.description ?? resolved.description,
    missionObjective: existing?.missionObjective ?? resolved.missionObjective,
    stageType: existing?.stageType ?? resolved.stageType,
    enemyLevel: existing?.enemyLevel ?? resolved.enemyLevel,
    enemyHeroId: enemyHeroIds[0] ?? null,
    enemyHeroIds,
    enemyCardIds:
      existing?.enemyCardIds !== undefined ? [...existing.enemyCardIds] : [...resolved.enemyCardIds],
    enemyAssigned: existing?.enemyAssigned ?? resolved.enemyAssigned,
    allyMode: existing?.allyMode ?? 'inherit',
    allyHeroId: allyHeroIds[0] ?? null,
    allyHeroIds,
    allyCardIds: existing?.allyCardIds ? [...existing.allyCardIds] : [],
    addedAllyCardIds: existing?.addedAllyCardIds ? [...existing.addedAllyCardIds] : [],
    lostAllyCardIds: existing?.lostAllyCardIds ? [...existing.lostAllyCardIds] : [],
    applyDeltaToProgression: Boolean(existing?.applyDeltaToProgression),
    unlockedEffectStyle: existing?.unlockedEffectStyle ?? 'auto',
    rewardCardIds:
      existing?.rewardCardIds !== undefined
        ? [...existing.rewardCardIds]
        : [...(resolved.rewardCardIds ?? [])],
  };
}

function groupCardIds(ids: string[]): { cardId: string; count: number }[] {
  const map = new Map<string, number>();
  for (const id of ids) {
    map.set(id, (map.get(id) ?? 0) + 1);
  }
  return Array.from(map.entries()).map(([cardId, count]) => ({ cardId, count }));
}

export const CampaignStageDecksPanel: React.FC<CampaignStageDecksPanelProps> = ({
  cards,
  cachedArtMap,
  stageOverrides,
  onUpdateStageOverrides,
  initialStage = 1,
  initialPickerCardId = null,
  initialPickerCardKey = 0,
  onLoadCardIntoForge,
}) => {
  const safeInitialStage = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(initialStage)));
  const [selectedStage, setSelectedStage] = useState<number>(safeInitialStage);
  const [draft, setDraft] = useState<CampaignStageOverrideConfig>(() =>
    buildDraftFromStage(safeInitialStage, stageOverrides)
  );
  const [cardSearch, setCardSearch] = useState('');
  const [pickerCardId, setPickerCardId] = useState<string>(() =>
    initialPickerCardId && cards.some((c) => c.id === initialPickerCardId)
      ? initialPickerCardId
      : cards[0]?.id ?? ''
  );
  const [pickerHighlighted, setPickerHighlighted] = useState(false);
  const [listViewMode, setListViewMode] = useState<'order' | 'grouped'>('order');
  const [sortMethodByField, setSortMethodByField] = useState<Record<string, StageDeckSortKey>>({
    enemyCardIds: 'variety-interleave',
    allyCardIds: 'variety-interleave',
    addedAllyCardIds: 'power-desc',
    lostAllyCardIds: 'power-desc',
    rewardCardIds: 'power-desc',
  });
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    const target = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(initialStage)));
    setSelectedStage(target);
    setDraft(buildDraftFromStage(target, stageOverrides));
    setStatusMsg(null);
  }, [initialStage]);

  const cardById = useMemo(() => new Map(cards.map((c) => [c.id, c])), [cards]);

  const lastAppliedPickerKeyRef = React.useRef<number>(0);

  useEffect(() => {
    if (!initialPickerCardId) return;
    if (initialPickerCardKey > 0 && lastAppliedPickerKeyRef.current === initialPickerCardKey) {
      return;
    }
    const match = cardById.get(initialPickerCardId);
    if (!match) return;
    lastAppliedPickerKeyRef.current = initialPickerCardKey;
    setCardSearch('');
    setPickerCardId(match.id);
    setPickerHighlighted(true);
    setStatusMsg(
      `Loaded "${match.name}" from Card Forge — pick a squad below and click Add Selected Card.`
    );
    const timer = window.setTimeout(() => setPickerHighlighted(false), 2600);
    return () => window.clearTimeout(timer);
  }, [initialPickerCardId, initialPickerCardKey, cardById]);

  const filteredCards = useMemo(() => {
    const q = cardSearch.trim().toLowerCase();
    if (!q) return cards;
    return cards.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.element.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    );
  }, [cards, cardSearch]);

  const effectivePickerId =
    (pickerCardId && cardById.has(pickerCardId) ? pickerCardId : filteredCards[0]?.id) ?? '';

  const handleSelectStage = (stageNum: number) => {
    const safeStage = Math.max(1, Math.min(CAMPAIGN_TOTAL_STAGES, Math.floor(stageNum)));
    setSelectedStage(safeStage);
    setDraft(buildDraftFromStage(safeStage, stageOverrides));
    setStatusMsg(null);
  };

  const adjustListCount = (
    field: 'enemyCardIds' | 'allyCardIds' | 'addedAllyCardIds' | 'lostAllyCardIds' | 'rewardCardIds',
    cardId: string,
    delta: 1 | -1
  ) => {
    if (!cardId) return;
    setDraft((prev) => {
      const list = [...(prev[field] ?? [])];
      if (delta === 1) {
        if (list.length >= CAMPAIGN_MAX_DECK_SIZE) return prev;
        const currentCopies = list.filter((id) => id === cardId).length;
        if (currentCopies >= MAX_BATTLE_DECK_COPIES) return prev;
        list.push(cardId);
      } else {
        const idx = list.lastIndexOf(cardId);
        if (idx === -1) return prev;
        list.splice(idx, 1);
      }
      const extra: Partial<CampaignStageOverrideConfig> =
        field === 'enemyCardIds'
          ? { enemyAssigned: Boolean(prev.enemyHeroId) || list.length > 0 }
          : {};
      return { ...prev, ...extra, [field]: list };
    });
  };

  const removeAllOfCard = (
    field: 'enemyCardIds' | 'allyCardIds' | 'addedAllyCardIds' | 'lostAllyCardIds' | 'rewardCardIds',
    cardId: string
  ) => {
    setDraft((prev) => {
      const list = (prev[field] ?? []).filter((id) => id !== cardId);
      const extra: Partial<CampaignStageOverrideConfig> =
        field === 'enemyCardIds'
          ? { enemyAssigned: Boolean(prev.enemyHeroId) || list.length > 0 }
          : {};
      return { ...prev, ...extra, [field]: list };
    });
  };

  const moveCardSlot = (
    field: 'enemyCardIds' | 'allyCardIds' | 'addedAllyCardIds' | 'lostAllyCardIds' | 'rewardCardIds',
    fromIndex: number,
    toIndex: number
  ) => {
    setDraft((prev) => {
      const list = [...(prev[field] ?? [])];
      if (
        fromIndex < 0 ||
        fromIndex >= list.length ||
        toIndex < 0 ||
        toIndex >= list.length ||
        fromIndex === toIndex
      ) {
        return prev;
      }
      const [item] = list.splice(fromIndex, 1);
      list.splice(toIndex, 0, item);
      return { ...prev, [field]: list };
    });
  };

  const removeCardAtIndex = (
    field: 'enemyCardIds' | 'allyCardIds' | 'addedAllyCardIds' | 'lostAllyCardIds' | 'rewardCardIds',
    index: number
  ) => {
    setDraft((prev) => {
      const list = [...(prev[field] ?? [])];
      if (index < 0 || index >= list.length) return prev;
      list.splice(index, 1);
      const extra: Partial<CampaignStageOverrideConfig> =
        field === 'enemyCardIds'
          ? { enemyAssigned: Boolean(prev.enemyHeroId) || list.length > 0 }
          : {};
      return { ...prev, ...extra, [field]: list };
    });
  };

  const handleSortFieldList = (
    field: 'enemyCardIds' | 'allyCardIds' | 'addedAllyCardIds' | 'lostAllyCardIds' | 'rewardCardIds',
    sortKey: StageDeckSortKey
  ) => {
    setSortMethodByField((prev) => ({ ...prev, [field]: sortKey }));
    setDraft((prev) => {
      const list = prev[field] ?? [];
      if (list.length <= 1) return prev;
      const sorted = sortStageCardIds(list, cards, sortKey);
      return { ...prev, [field]: sorted };
    });
    const labelMap: Record<StageDeckSortKey, string> = {
      'variety-interleave': 'Smart Variety Interleave (Balanced Hand)',
      'power-desc': 'Power High → Low',
      'power-asc': 'Power Low → High',
      'attack-desc': 'Attack High → Low',
      'health-desc': 'Health High → Low',
      'rarity-desc': 'Rarity High → Low',
      'name-asc': 'Name A–Z',
    };
    setStatusMsg(`Sorted deck by ${labelMap[sortKey]} — click Save Stage ${selectedStage} to persist.`);
  };

  const handleDeduplicateFieldList = (
    field: 'enemyCardIds' | 'allyCardIds' | 'addedAllyCardIds' | 'lostAllyCardIds' | 'rewardCardIds',
    maxCopies = 2
  ) => {
    setDraft((prev) => {
      const list = prev[field] ?? [];
      const cleaned = deduplicateStageCardIds(list, maxCopies);
      const removedCount = list.length - cleaned.length;
      if (removedCount === 0) {
        setStatusMsg(`No duplicates above ${maxCopies}× found in list.`);
        return prev;
      }
      setStatusMsg(
        `Cleaned ${removedCount} excess duplicate card${removedCount === 1 ? '' : 's'} (max ${maxCopies}× per card) — click Save to persist.`
      );
      const extra: Partial<CampaignStageOverrideConfig> =
        field === 'enemyCardIds'
          ? { enemyAssigned: Boolean(prev.enemyHeroId) || cleaned.length > 0 }
          : {};
      return { ...prev, ...extra, [field]: cleaned };
    });
  };

  const handleAutoBuildEnemyDeck = () => {
    const built = buildSmartBalancedStageDeck(cards, {
      enemyLevel: draft.enemyLevel ?? 1,
      maxCards: Math.max(8, Math.min(14, (draft.enemyLevel ?? 1) >= 15 ? 14 : 10)),
      maxCopies: 2,
      excludeIds: (draft.enemyHeroIds ?? []).filter(Boolean),
    });
    setDraft((prev) => ({
      ...prev,
      enemyCardIds: built,
      enemyAssigned: Boolean(prev.enemyHeroId) || built.length > 0,
    }));
    setStatusMsg(
      `Generated balanced ${built.length}-card Smart AI Enemy Deck (max 2× per card, varied draw order) — click Save to persist.`
    );
  };

  const setHeroSlot = (field: 'enemy' | 'ally', index: number, value: string) => {
    setDraft((prev) => {
      const listKey = field === 'enemy' ? 'enemyHeroIds' : 'allyHeroIds';
      const leadKey = field === 'enemy' ? 'enemyHeroId' : 'allyHeroId';
      const list = [...(prev[listKey] ?? [])];
      while (list.length <= index) list.push('');
      if (value && list.some((id, i) => i !== index && id === value)) return prev;
      list[index] = value;
      const trimmed = list.slice(0, MAX_HERO_SLOTS);
      const lead = trimmed.find((id) => Boolean(id)) ?? null;
      const extra: Partial<CampaignStageOverrideConfig> =
        field === 'enemy'
          ? { enemyAssigned: Boolean(lead) || (prev.enemyCardIds?.length ?? 0) > 0 }
          : {};
      return { ...prev, ...extra, [listKey]: trimmed, [leadKey]: lead };
    });
  };

  const addHeroSlot = (field: 'enemy' | 'ally') => {
    setDraft((prev) => {
      const listKey = field === 'enemy' ? 'enemyHeroIds' : 'allyHeroIds';
      const list = prev[listKey] ?? [];
      const visibleCount = Math.max(1, list.length);
      if (visibleCount >= MAX_HERO_SLOTS) return prev;
      const nextList = list.length === 0 ? ['', ''] : [...list, ''];
      return { ...prev, [listKey]: nextList };
    });
  };

  const removeHeroSlot = (field: 'enemy' | 'ally', index: number) => {
    setDraft((prev) => {
      const listKey = field === 'enemy' ? 'enemyHeroIds' : 'allyHeroIds';
      const leadKey = field === 'enemy' ? 'enemyHeroId' : 'allyHeroId';
      const list = [...(prev[listKey] ?? [])];
      list.splice(index, 1);
      const lead = list.find((id) => Boolean(id)) ?? null;
      const extra: Partial<CampaignStageOverrideConfig> =
        field === 'enemy'
          ? { enemyAssigned: Boolean(lead) || (prev.enemyCardIds?.length ?? 0) > 0 }
          : {};
      return { ...prev, ...extra, [listKey]: list, [leadKey]: lead };
    });
  };

  const handleSave = () => {
    const validIds = new Set(cards.map((c) => c.id));
    const enemyHeroIds = normalizeHeroIdsInput(draft.enemyHeroId, draft.enemyHeroIds, validIds);
    const allyHeroIds = normalizeHeroIdsInput(draft.allyHeroId, draft.allyHeroIds, validIds);
    const enemyHeroId = enemyHeroIds[0] ?? null;
    const allyHeroId = allyHeroIds[0] ?? null;
    const enemyAssigned = Boolean(enemyHeroId) || (draft.enemyCardIds?.length ?? 0) > 0;
    const nextConfig: CampaignStageOverrideConfig = {
      ...draft,
      stageNumber: selectedStage,
      enemyHeroId,
      enemyHeroIds,
      allyHeroId,
      allyHeroIds,
      enemyAssigned,
      rewardCardIds: (draft.rewardCardIds ?? []).filter((id) => validIds.has(id)),
    };
    const nextStore = upsertCampaignStageOverride(stageOverrides, nextConfig);
    onUpdateStageOverrides(nextStore, selectedStage);
    setStatusMsg(
      `Saved Stage ${selectedStage} & restored Campaign Deck + Pool (extra cards removed — only Stage cards & claimed rewards kept).`
    );
  };

  const handleReset = () => {
    const nextStore = resetCampaignStageOverride(stageOverrides, selectedStage);
    onUpdateStageOverrides(nextStore);
    setDraft(buildDraftFromStage(selectedStage, nextStore));
    setStatusMsg(`Reset Stage ${selectedStage} to Campaign defaults.`);
  };

  const applyVolcanoPreset = () => {
    setDraft((prev) => ({
      ...prev,
      title: prev.title?.includes('OUTPOST') ? 'VOLCANO CALDERA PASS' : prev.title,
      allyMode: 'delta',
      lostAllyCardIds: [
        'card-ironclad-lvl1',
        'card-ironclad-lvl1',
        'card-ironclad-lvl1',
        'card-dawnblade-lvl1',
      ].filter((id) => cardById.has(id)),
      applyDeltaToProgression: true,
    }));
    setStatusMsg('Applied Volcano Casualties preset to Stage draft — click Save to persist.');
  };

  const renderHeroSlotEditor = (
    field: 'enemy' | 'ally',
    emptyLeadLabel: string,
    accentClass: string
  ) => {
    const listKey = field === 'enemy' ? 'enemyHeroIds' : 'allyHeroIds';
    const rawSlots = draft[listKey] ?? [];
    const slots = rawSlots.length > 0 ? rawSlots : [''];
    const firstFilledIdx = slots.findIndex((id) => Boolean(id));
    const leadIdx = firstFilledIdx === -1 ? 0 : firstFilledIdx;
    const sideLabel = field === 'enemy' ? 'Enemy' : 'Ally';
    const selectedCount = slots.filter((id) => Boolean(id)).length;

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-display font-bold tracking-wider text-[#c9b796]">
            {field === 'enemy' ? 'ENEMY HERO COMMANDER SLOTS' : 'ALLY HERO SLOTS'} ({selectedCount}/
            {MAX_HERO_SLOTS})
          </span>
          <button
            type="button"
            data-testid={`${field}-add-hero-slot-btn`}
            disabled={slots.length >= MAX_HERO_SLOTS}
            onClick={() => addHeroSlot(field)}
            className="px-2 py-1 rounded-md border border-[#5b472f] bg-[#1a1410] text-[10px] font-display font-bold tracking-wider text-[#e5d5ba] hover:border-amber-400 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Plus className="w-3 h-3" />
            Add Hero Slot
          </button>
        </div>

        <div className="space-y-1.5">
          {slots.map((heroId, idx) => (
            <div key={`${field}-hero-slot-${idx}`} className="flex items-center gap-1.5">
              <span
                className={`w-12 shrink-0 text-[9.5px] font-display font-bold tracking-wider ${
                  idx === leadIdx && heroId ? 'text-amber-300' : 'text-[#a99a82]'
                }`}
              >
                {idx === leadIdx ? 'LEAD' : `SLOT ${idx + 1}`}
              </span>
              <select
                aria-label={`${sideLabel} hero slot ${idx + 1}`}
                data-testid={`${field}-hero-slot-select-${idx}`}
                value={heroId}
                onChange={(e) => setHeroSlot(field, idx, e.target.value)}
                className={`flex-1 min-w-0 bg-[#120e0b] border rounded-md px-2.5 py-1.5 text-xs text-[#f3ead8] ${
                  idx === leadIdx && heroId ? accentClass : 'border-[#5b472f]'
                }`}
              >
                <option value="">{idx === leadIdx ? emptyLeadLabel : 'Empty Slot'}</option>
                {cards.map((c) => {
                  const takenElsewhere = heroId !== c.id && slots.some((id, i) => i !== idx && id === c.id);
                  return (
                    <option
                      key={`${field}-hero-opt-${idx}-${c.id}`}
                      value={c.id}
                      disabled={takenElsewhere}
                    >
                      {c.name} (ATK {c.attack} · HP {c.health})
                      {takenElsewhere ? ' · In Squad' : ''}
                    </option>
                  );
                })}
              </select>
              {onLoadCardIntoForge && heroId && (
                <button
                  type="button"
                  title="Edit hero card in Card Forge"
                  aria-label={`Load ${cardById.get(heroId)?.name ?? heroId} into Card Forge`}
                  onClick={() => onLoadCardIntoForge(heroId)}
                  className="p-1.5 rounded border border-amber-500/45 bg-[#1c1612] text-amber-300 hover:border-amber-300 cursor-pointer shrink-0"
                >
                  <Hammer className="w-3.5 h-3.5" />
                </button>
              )}
              {slots.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove ${sideLabel} hero slot ${idx + 1}`}
                  onClick={() => removeHeroSlot(field, idx)}
                  className="p-1.5 rounded border border-rose-500/40 text-rose-300 hover:bg-rose-950/50 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderCardListEditor = (
    field: 'enemyCardIds' | 'allyCardIds' | 'addedAllyCardIds' | 'lostAllyCardIds' | 'rewardCardIds',
    emptyLabel: string,
    accentClass: string
  ) => {
    const ids = draft[field] ?? [];
    const grouped = groupCardIds(ids);
    const dupStats = getDuplicateCardStats(ids, 2);
    const activeSort = sortMethodByField[field] ?? 'variety-interleave';
    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={!effectivePickerId || ids.length >= CAMPAIGN_MAX_DECK_SIZE}
            onClick={() => adjustListCount(field, effectivePickerId, 1)}
            className={`px-3 py-1.5 rounded-md border text-[11px] font-display font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 ${accentClass}`}
          >
            <Plus className="w-3.5 h-3.5" />
            Add Selected Card ({ids.length}/{CAMPAIGN_MAX_DECK_SIZE})
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {field === 'enemyCardIds' && (
              <button
                type="button"
                data-testid="stage-enemy-autobuild-btn"
                onClick={handleAutoBuildEnemyDeck}
                title="Generate a balanced, non-repetitive AI deck scaled to Enemy Level"
                className="px-2 py-1 rounded border border-amber-400/60 bg-amber-950/45 text-[10px] font-display font-bold text-amber-200 hover:border-amber-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                Smart AI Build
              </button>
            )}
            {ids.length > 0 && (
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, [field]: [] }))}
                className="px-2 py-1 rounded border border-[#4c3923] text-[10px] text-[#baa88d] hover:border-rose-400 hover:text-rose-200 cursor-pointer"
              >
                Clear List
              </button>
            )}
          </div>
        </div>

        {/* Sort, Clean Duplicates & View Mode Bar */}
        {ids.length > 0 && (
          <div className="rounded-lg border border-[#4c3923] bg-[#0e0b09] p-2 flex flex-wrap items-center gap-1.5">
            <div className="flex items-center gap-1 flex-1 min-w-[165px]">
              <ArrowUpDown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <select
                aria-label={`Sort ${field}`}
                data-testid={`${field}-sort-select`}
                value={activeSort}
                onChange={(e) => handleSortFieldList(field, e.target.value as StageDeckSortKey)}
                className="w-full bg-[#15110d] border border-[#5b472f] rounded px-2 py-1 text-[10.5px] text-[#f3ead8]"
              >
                <option value="variety-interleave">Sort: Smart Variety Interleave</option>
                <option value="power-desc">Sort: Power High → Low</option>
                <option value="power-asc">Sort: Power Low → High</option>
                <option value="attack-desc">Sort: Attack High → Low</option>
                <option value="health-desc">Sort: Health High → Low</option>
                <option value="rarity-desc">Sort: Rarity High → Low</option>
                <option value="name-asc">Sort: Name A–Z</option>
              </select>
            </div>

            <button
              type="button"
              data-testid={`${field}-sort-apply-btn`}
              onClick={() => handleSortFieldList(field, activeSort)}
              className="px-2 py-1 rounded border border-sky-400/50 bg-sky-950/40 text-[10px] font-display font-bold text-sky-200 hover:border-sky-300 cursor-pointer"
            >
              Apply Sort
            </button>

            <button
              type="button"
              data-testid={`${field}-dedupe-btn`}
              disabled={dupStats.overCapIds.length === 0}
              onClick={() => handleDeduplicateFieldList(field, 2)}
              title="Cap duplicate copies to max 2× per card so AI doesn't get stuck drawing one card"
              className="px-2 py-1 rounded border border-emerald-400/55 bg-emerald-950/40 text-[10px] font-display font-bold text-emerald-200 hover:border-emerald-300 inline-flex items-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Filter className="w-3 h-3" />
              Clean Dupes (Max 2×)
            </button>

            <div className="inline-flex rounded border border-[#54402a] overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => setListViewMode('order')}
                className={`px-2 py-1 text-[10px] font-display font-bold cursor-pointer ${
                  listViewMode === 'order'
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'bg-[#14100c] text-[#a79880]'
                }`}
              >
                Order
              </button>
              <button
                type="button"
                onClick={() => setListViewMode('grouped')}
                className={`px-2 py-1 text-[10px] font-display font-bold cursor-pointer ${
                  listViewMode === 'grouped'
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'bg-[#14100c] text-[#a79880]'
                }`}
              >
                Grouped
              </button>
            </div>
          </div>
        )}

        {dupStats.maxCopies >= 3 && (
          <div className="rounded-md border border-amber-400/50 bg-amber-950/35 px-2.5 py-1.5 text-[10.5px] text-amber-200 flex items-center justify-between gap-2">
            <span>
              Notice: Up to <strong>{dupStats.maxCopies}×</strong> identical copies in this list — consider{' '}
              <strong>Clean Dupes</strong> or <strong>Smart Variety Interleave</strong> so draws stay varied.
            </span>
          </div>
        )}

        {ids.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#4d3c27] bg-[#0e0b09] px-3 py-4 text-center text-xs text-[#9b8c74]">
            {emptyLabel}
          </div>
        ) : listViewMode === 'order' ? (
          <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
            {ids.map((cardId, idx) => {
              const card = cardById.get(cardId);
              const isOpeningHand = idx < 5;
              return (
                <div
                  key={`${field}-slot-${idx}-${cardId}`}
                  className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                    isOpeningHand
                      ? 'border-amber-500/45 bg-[#18130e]'
                      : 'border-[#4c3924] bg-[#14100d]'
                  }`}
                >
                  <div className="w-10 shrink-0 text-center">
                    <div className="text-[10px] font-mono-nums font-bold text-[#f3cf88]">
                      #{idx + 1}
                    </div>
                    {isOpeningHand && (
                      <div className="text-[8px] font-display font-bold tracking-wider text-amber-300/90">
                        HAND
                      </div>
                    )}
                  </div>
                  <div className="w-8 h-10 rounded overflow-hidden border border-[#6e5536] bg-[#090b10] shrink-0">
                    {card && (
                      <FantasyArt
                        artKey={card.artKey}
                        customArtUrl={card.customArtUrl}
                        cachedArtMap={cachedArtMap}
                        alt={card.name}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-display font-bold text-[#f3ead8] truncate">
                      {card?.name ?? cardId}
                    </div>
                    <div className="text-[10px] font-mono-nums text-[#b8aa93] truncate">
                      {card
                        ? `PWR ${card.power} · ATK ${card.attack} / HP ${card.health} · ${card.element}`
                        : cardId}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onLoadCardIntoForge && (
                      <button
                        type="button"
                        data-testid={`${field}-slot-${idx}-forge-btn`}
                        title="Load into Card Forge"
                        aria-label={`Load ${card?.name ?? cardId} into Card Forge`}
                        onClick={() => onLoadCardIntoForge(cardId)}
                        className="w-6 h-6 rounded border border-amber-500/45 bg-[#1c1612] flex items-center justify-center text-amber-300 hover:border-amber-300 cursor-pointer"
                      >
                        <Hammer className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={idx === 0}
                      title="Move to top (#1)"
                      onClick={() => moveCardSlot(field, idx, 0)}
                      className="px-1.5 h-6 rounded border border-[#5b472f] bg-[#1c1612] text-[9px] font-display font-bold text-amber-200 hover:border-amber-300 cursor-pointer disabled:opacity-30"
                    >
                      TOP
                    </button>
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Move ${card?.name ?? cardId} up`}
                      onClick={() => moveCardSlot(field, idx, idx - 1)}
                      className="w-6 h-6 rounded border border-[#5b472f] bg-[#1c1612] flex items-center justify-center text-[#e5d5ba] hover:border-amber-300 cursor-pointer disabled:opacity-30"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === ids.length - 1}
                      aria-label={`Move ${card?.name ?? cardId} down`}
                      onClick={() => moveCardSlot(field, idx, idx + 1)}
                      className="w-6 h-6 rounded border border-[#5b472f] bg-[#1c1612] flex items-center justify-center text-[#e5d5ba] hover:border-amber-300 cursor-pointer disabled:opacity-30"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove slot ${idx + 1} (${card?.name ?? cardId})`}
                      onClick={() => removeCardAtIndex(field, idx)}
                      className="p-1 rounded border border-rose-500/40 text-rose-300 hover:bg-rose-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
            {grouped.map(({ cardId, count }) => {
              const card = cardById.get(cardId);
              return (
                <div
                  key={`${field}-${cardId}`}
                  className="flex items-center gap-2 rounded-lg border border-[#4c3924] bg-[#14100d] px-2 py-1.5"
                >
                  <div className="w-8 h-10 rounded overflow-hidden border border-[#6e5536] bg-[#090b10] shrink-0">
                    {card && (
                      <FantasyArt
                        artKey={card.artKey}
                        customArtUrl={card.customArtUrl}
                        cachedArtMap={cachedArtMap}
                        alt={card.name}
                      />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] font-display font-bold text-[#f3ead8] truncate">
                      {card?.name ?? cardId}
                    </div>
                    <div className="text-[10px] font-mono-nums text-[#b8aa93]">
                      ×{count} {card ? `· PWR ${card.power} · ATK ${card.attack} / HP ${card.health}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {onLoadCardIntoForge && (
                      <button
                        type="button"
                        title="Load into Card Forge"
                        aria-label={`Load ${card?.name ?? cardId} into Card Forge`}
                        onClick={() => onLoadCardIntoForge(cardId)}
                        className="p-1 rounded border border-amber-500/45 bg-[#1c1612] text-amber-300 hover:border-amber-300 cursor-pointer"
                      >
                        <Hammer className="w-3 h-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => adjustListCount(field, cardId, -1)}
                      className="w-5 h-5 rounded border border-[#5b472f] bg-[#1c1612] text-xs font-bold text-[#e5d5ba] hover:border-amber-300 cursor-pointer"
                    >
                      -
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustListCount(field, cardId, 1)}
                      className="w-5 h-5 rounded border border-[#5b472f] bg-[#1c1612] text-xs font-bold text-[#e5d5ba] hover:border-amber-300 cursor-pointer"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${card?.name ?? cardId}`}
                      onClick={() => removeAllOfCard(field, cardId)}
                      className="p-1 rounded border border-rose-500/40 text-rose-300 hover:bg-rose-950/50 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const hasSavedOverride = Boolean(stageOverrides[selectedStage]);
  const enemyCardCount = draft.enemyCardIds?.length ?? 0;

  return (
    <section
      data-testid="campaign-stage-decks-panel"
      className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-5 border-2 border-[#7b5d38]"
    >
      {/* Header & Save Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#5b472f]/70 pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Swords className="w-5 h-5 text-amber-300 shrink-0" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              STAGE DECKS, MODE &amp; ALLY PROGRESSION CUSTOMIZER
            </h3>
            {hasSavedOverride && (
              <span className="px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-400/60 text-[10px] font-display font-bold text-emerald-200">
                CUSTOMIZED
              </span>
            )}
          </div>
          <p className="text-xs text-[#c8b99f]">
            Customize any stage&apos;s multi-hero Enemy squad &amp; exact deck (up to 50 cards), Stage Mode, Map Unlock Fantasy Glow, and Ally Progression with up to 5 ally hero slots (including friend gains &amp; Stage 87 volcano losses).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onLoadCardIntoForge && (
            <button
              type="button"
              data-testid="stage-top-load-forge-btn"
              disabled={!effectivePickerId}
              onClick={() => onLoadCardIntoForge(effectivePickerId)}
              className="btn-bronze-stone px-3 py-2 rounded-lg font-display text-xs font-bold tracking-wider text-amber-200 flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Hammer className="w-3.5 h-3.5 text-amber-300" />
              Load in Forge
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="btn-bronze-stone px-3 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Stage {selectedStage}
          </button>
          <button
            type="button"
            data-testid="stage-deck-save-btn"
            onClick={handleSave}
            className="btn-bronze-gold px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Save Stage {selectedStage}
          </button>
        </div>
      </div>

      {/* Quick Jump Stage Strip */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {QUICK_STAGE_PRESETS.map((preset) => {
            const active = selectedStage === preset.stage;
            const customized = Boolean(stageOverrides[preset.stage]);
            return (
              <button
                key={`quick-stage-${preset.stage}`}
                type="button"
                onClick={() => handleSelectStage(preset.stage)}
                className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-display font-bold tracking-wider cursor-pointer transition-colors flex items-center gap-1.5 ${
                  active
                    ? 'border-amber-300 bg-[#362614] text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                    : 'border-[#544029] bg-[#14100d] text-[#c7b79b] hover:border-amber-400/70'
                }`}
              >
                {customized && <Check className="w-3 h-3 text-emerald-300" />}
                {preset.label}
              </button>
            );
          })}

          <div className="flex items-center gap-1.5 ml-auto">
            <button
              type="button"
              disabled={selectedStage <= 1}
              aria-label="Previous Stage"
              onClick={() => handleSelectStage(selectedStage - 1)}
              className="p-1.5 rounded border border-[#5b472f] bg-[#120e0b] text-[#e5d5ba] hover:border-amber-300 cursor-pointer disabled:opacity-35"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <label
              htmlFor="stage-deck-custom-num"
              className="text-[10px] font-display font-bold tracking-wider text-[#b8aa93]"
            >
              STAGE #
            </label>
            <input
              id="stage-deck-custom-num"
              type="number"
              min={1}
              max={CAMPAIGN_TOTAL_STAGES}
              value={selectedStage}
              onChange={(e) => handleSelectStage(Number(e.target.value) || 1)}
              className="w-16 bg-[#120e0b] border border-[#5b472f] rounded-md px-2 py-1.5 text-xs text-center font-mono-nums text-[#f3ead8]"
            />
            <button
              type="button"
              disabled={selectedStage >= CAMPAIGN_TOTAL_STAGES}
              aria-label="Next Stage"
              onClick={() => handleSelectStage(selectedStage + 1)}
              className="p-1.5 rounded border border-[#5b472f] bg-[#120e0b] text-[#e5d5ba] hover:border-amber-300 cursor-pointer disabled:opacity-35"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Stage Metadata, Stage Mode & Map Unlock Fantasy Effect */}
      <div className="fantasy-inset rounded-xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-4">
          <label
            htmlFor="stage-override-title"
            className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
          >
            STAGE TITLE
          </label>
          <input
            id="stage-override-title"
            type="text"
            value={draft.title ?? ''}
            onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
            className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-2 text-xs text-[#f3ead8]"
          />
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="stage-override-mode"
            className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
          >
            STAGE MODE
          </label>
          <select
            id="stage-override-mode"
            value={draft.stageType ?? 'skirmish'}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                stageType: e.target.value as CampaignStageType,
              }))
            }
            className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-2 text-xs text-[#f3ead8]"
          >
            <option value="skirmish">Skirmish (Standard)</option>
            <option value="ally">Ally Encounter</option>
            <option value="boss">Tier / Act Boss</option>
            <option value="final-boss">Final Boss</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label
            htmlFor="stage-override-level"
            className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
          >
            ENEMY LVL
          </label>
          <input
            id="stage-override-level"
            type="number"
            min={1}
            max={999}
            value={draft.enemyLevel ?? 1}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                enemyLevel: Math.max(1, Number(e.target.value) || 1),
              }))
            }
            className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-2 text-xs font-mono-nums text-[#f3ead8]"
          />
        </div>

        <div className="md:col-span-3">
          <label
            htmlFor="stage-override-unlock-vfx"
            className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
          >
            UNLOCKED MAP FANTASY EFFECT
          </label>
          <select
            id="stage-override-unlock-vfx"
            value={draft.unlockedEffectStyle ?? 'auto'}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                unlockedEffectStyle: e.target.value as CampaignUnlockedEffectStyle,
              }))
            }
            className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-2 text-xs text-[#f3ead8]"
          >
            <option value="auto">Auto (Matches Stage Mode)</option>
            <option value="emerald-pulse">Emerald Rune Glow</option>
            <option value="golden-burst">Golden Victory Flare</option>
            <option value="arcane-flame">Arcane Crimson Flame</option>
            <option value="none">None (Static Node)</option>
          </select>
        </div>

        <div className="md:col-span-12">
          <label
            htmlFor="stage-override-desc"
            className="block text-[10px] font-display font-bold tracking-wider text-[#c9b796] mb-1"
          >
            STAGE DESCRIPTION
          </label>
          <input
            id="stage-override-desc"
            type="text"
            value={draft.description ?? ''}
            onChange={(e) => setDraft((prev) => ({ ...prev, description: e.target.value }))}
            className="w-full bg-[#120e0b] border border-[#5b472f] rounded-md px-2.5 py-1.5 text-xs text-[#f3ead8]"
          />
        </div>
      </div>

      {/* Shared Card Palette Selector */}
      <div className="rounded-xl border border-[#59442b] bg-[#14100d] p-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="w-3.5 h-3.5 text-amber-300 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={cardSearch}
            onChange={(e) => setCardSearch(e.target.value)}
            placeholder="Filter card pool to add…"
            aria-label="Filter card pool"
            className="w-full bg-[#0d0a08] border border-[#5b472f] rounded-md pl-8 pr-2.5 py-1.5 text-xs text-[#f3ead8]"
          />
        </div>
        <select
          aria-label="Card to add to stage decks"
          data-testid="stage-card-palette-select"
          value={effectivePickerId}
          onChange={(e) => setPickerCardId(e.target.value)}
          className={`flex-1 min-w-[220px] bg-[#0d0a08] border rounded-md px-2.5 py-1.5 text-xs text-[#f3ead8] transition-all ${
            pickerHighlighted
              ? 'border-amber-300 ring-2 ring-amber-400/60 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
              : 'border-[#5b472f]'
          }`}
        >
          {filteredCards.map((c) => (
            <option key={`picker-${c.id}`} value={c.id}>
              {c.name} ({c.element} · ATK {c.attack} / HP {c.health})
            </option>
          ))}
        </select>
      </div>

      {/* Dual Column: Enemy Squad vs Ally / Progression Squad */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ENEMY HERO & DECK */}
        <div className="fantasy-inset rounded-xl p-4 space-y-3.5 border border-rose-500/35">
          <div className="flex items-center justify-between gap-2 border-b border-[#4c3923] pb-2">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-rose-300" />
              <h4 className="font-display text-sm font-bold tracking-wider text-rose-200">
                ENEMY HEROES &amp; SQUAD ({enemyCardCount}/{CAMPAIGN_MAX_DECK_SIZE})
              </h4>
            </div>
            <span className="text-[10px] font-mono-nums text-[#b8aa93]">
              {draft.enemyHeroId
                ? `${(draft.enemyHeroIds ?? []).filter(Boolean).length} Hero${(draft.enemyHeroIds ?? []).filter(Boolean).length === 1 ? '' : 'es'}`
                : 'Auto Fallback'}
            </span>
          </div>

          {renderHeroSlotEditor(
            'enemy',
            'Unassigned (Auto Guardian Fallback)',
            'border-rose-400/70'
          )}

          {renderCardListEditor(
            'enemyCardIds',
            'No enemy cards assigned yet. Pick a card above and click Add Selected Card.',
            'border-rose-400/60 bg-rose-950/45 text-rose-100 hover:border-rose-300'
          )}
        </div>

        {/* ALLY HERO & PROGRESSION DECK */}
        <div className="fantasy-inset rounded-xl p-4 space-y-3.5 border border-emerald-500/35">
          <div className="flex items-center justify-between gap-2 border-b border-[#4c3923] pb-2">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-emerald-300" />
              <h4 className="font-display text-sm font-bold tracking-wider text-emerald-200">
                ALLY HERO &amp; PROGRESSION DECK
              </h4>
            </div>
            {(selectedStage === 87 || draft.allyMode === 'delta') && (
              <button
                type="button"
                onClick={applyVolcanoPreset}
                className="px-2 py-0.5 rounded border border-amber-400/60 bg-amber-950/50 text-[10px] font-display font-bold text-amber-200 hover:border-amber-300 inline-flex items-center gap-1 cursor-pointer"
              >
                <Flame className="w-3 h-3 text-orange-300" />
                Volcano Losses Preset
              </button>
            )}
          </div>

          {/* Ally Mode Selector */}
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'inherit', label: 'Inherit Deck' },
                { id: 'delta', label: 'Friends + / Lost -' },
                { id: 'custom', label: 'Custom Squad' },
              ] as const
            ).map((opt) => {
              const active = (draft.allyMode ?? 'inherit') === opt.id;
              return (
                <button
                  key={`ally-mode-${opt.id}`}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      allyMode: opt.id as CampaignAllyDeckMode,
                    }))
                  }
                  className={`px-2 py-2 rounded-lg border text-[10.5px] font-display font-bold tracking-wider cursor-pointer transition-colors ${
                    active
                      ? 'border-emerald-300 bg-emerald-950/60 text-emerald-100 shadow-[0_0_12px_rgba(52,211,153,0.25)]'
                      : 'border-[#4a3826] bg-[#120e0b] text-[#b4a389] hover:border-emerald-400/60'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {(draft.allyMode ?? 'inherit') === 'inherit' && (
            <div className="rounded-lg border border-[#4c3923] bg-[#110e0b] p-3 text-xs text-[#cbbba0] space-y-1.5">
              <div className="flex items-center gap-1.5 font-display font-bold text-emerald-300">
                <Shield className="w-3.5 h-3.5" />
                NORMAL PROGRESSION ACTIVE
              </div>
              <p>
                Stage {selectedStage} carries the player&apos;s equipped Campaign Deck &amp; earned friends forward unchanged. Switch to{' '}
                <strong>Custom Squad</strong> to set the exact deck loaded into the Campaign Pool &amp; Deck on Save, or{' '}
                <strong>Friends + / Lost -</strong> for story events like Stage 87&apos;s volcano where friends are lost or temporary allies join.
              </p>
            </div>
          )}

          {(draft.allyMode ?? 'inherit') === 'inherit' &&
            renderHeroSlotEditor(
              'ally',
              "Keep Player's Equipped Hero",
              'border-emerald-400/70'
            )}

          {draft.allyMode === 'delta' && (
            <div className="space-y-3">
              {renderHeroSlotEditor(
                'ally',
                "Keep Player's Equipped Hero",
                'border-emerald-400/70'
              )}

              <div className="space-y-1">
                <div className="text-[10px] font-display font-bold tracking-wider text-rose-300">
                  LOST FRIEND CARDS (REMOVED FROM DECK ON STAGE {selectedStage})
                </div>
                {renderCardListEditor(
                  'lostAllyCardIds',
                  'No lost cards configured for this stage.',
                  'border-rose-400/60 bg-rose-950/45 text-rose-100 hover:border-rose-300'
                )}
              </div>

              <div className="space-y-1">
                <div className="text-[10px] font-display font-bold tracking-wider text-emerald-300">
                  NEW FRIEND / REWARD ALLIES ADDED ON STAGE {selectedStage}
                </div>
                {renderCardListEditor(
                  'addedAllyCardIds',
                  'No extra ally cards added on this stage.',
                  'border-emerald-400/60 bg-emerald-950/45 text-emerald-100 hover:border-emerald-300'
                )}
              </div>

              <label className="flex items-center gap-2 rounded-lg border border-[#4c3923] bg-[#120e0b] p-2.5 text-xs text-[#dfd1ba] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.applyDeltaToProgression)}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      applyDeltaToProgression: e.target.checked,
                    }))
                  }
                  className="accent-amber-400"
                />
                <span>
                  Permanently carry these ally gains &amp; losses into Campaign Deck progression after clearing Stage {selectedStage}
                </span>
              </label>
            </div>
          )}

          {draft.allyMode === 'custom' && (
            <div className="space-y-3">
              {renderHeroSlotEditor(
                'ally',
                "Keep Player's Equipped Hero",
                'border-emerald-400/70'
              )}

              {renderCardListEditor(
                'allyCardIds',
                'Empty deck (0 cards) — player can fight solo with just their Hero, or add cards above.',
                'border-emerald-400/60 bg-emerald-950/45 text-emerald-100 hover:border-emerald-300'
              )}
            </div>
          )}

          {/* Stage Clear Reward Cards (Claimable via Campaign Deck screen) */}
          <div className="pt-3 border-t border-[#4c3923] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[10.5px] font-display font-bold tracking-wider text-amber-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>STAGE {selectedStage} VICTORY REWARD CARDS</span>
              </div>
              <span className="text-[10px] font-mono-nums text-[#b8aa93]">
                {(draft.rewardCardIds ?? []).length} card{(draft.rewardCardIds ?? []).length === 1 ? '' : 's'}
              </span>
            </div>
            <p className="text-[10.5px] text-[#b8aa93] leading-snug">
              Awarded on first victory over Stage {selectedStage}. Claimed and added to the player&apos;s deck inside the Campaign Deck screen before Stage {Math.min(CAMPAIGN_TOTAL_STAGES, selectedStage + 1)}.
            </p>
            {renderCardListEditor(
              'rewardCardIds',
              'No specific card reward assigned for this stage yet. Pick a card above (e.g. Medusa) and click Add Selected Card.',
              'border-amber-400/60 bg-amber-950/40 text-amber-100 hover:border-amber-300'
            )}
          </div>
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-400/50 bg-emerald-950/40 px-3 py-2 text-xs font-semibold text-emerald-200 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
          {statusMsg}
        </div>
      )}
    </section>
  );
};
