import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Eye,
  Layers,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { CardData, ElementType, ForgePreset } from '../types/game';
import { FantasyArt } from './FantasyArt';
import { GameCard } from './GameCard';
import { getCardFrameSpec, getCardStyleSpec } from '../game/cardForgeStyles';
import { formatStatDisplay } from '../game/cardLogic';
import { soundEngine } from '../audio/soundEngine';

export interface EvolutionFamilyGroup {
  id: string;
  label: string;
  classification: string;
  primaryElement: ElementType;
  accentClass: string;
  badgeClass: string;
  cards: CardData[];
}

type CategoryFilter = 'all' | 'evolution' | 'custom' | 'saved';

interface FullCharactersPresetsModalProps {
  open: boolean;
  onClose: () => void;
  cachedArtMap: Record<string, string>;
  evolutionFamilies: EvolutionFamilyGroup[];
  customForgedCards: CardData[];
  savedPresets: ForgePreset[];
  selectedPresetId: string;
  onSelectPreset: (presetId: string) => void;
  onDeleteSavedPreset?: (presetId: string) => void;
}

function forgePresetToPreviewCard(preset: ForgePreset): CardData {
  const elements = preset.elements && preset.elements.length > 0 ? preset.elements : ['FIRE' as ElementType];
  return {
    id: preset.id,
    cardType: preset.cardType,
    spellSchool: preset.spellSchool,
    spellTarget: preset.spellTarget,
    spellEffect: preset.spellEffect,
    spellScrollConfig: preset.spellScrollConfig,
    name: (preset.cardName || preset.name || 'SAVED PRESET').toUpperCase(),
    subtitle: preset.subtitleEnabled === false ? undefined : preset.subtitle,
    element: elements[0],
    secondaryElement: elements[1] && elements[1] !== elements[0] ? elements[1] : undefined,
    classification: preset.classification,
    nameColor: preset.nameColor,
    classificationColor: preset.classificationColor,
    power: preset.power,
    attackRange: preset.attackRange ?? 'melee',
    attack: preset.attack,
    health: preset.health,
    attackIcon: preset.attackIcon,
    attackColor: preset.attackColor,
    attackIconColor: preset.attackIconColor,
    attackSize: preset.attackSize,
    attackOffsetX: preset.attackOffsetX,
    attackOffsetY: preset.attackOffsetY,
    healthIcon: preset.healthIcon,
    healthColor: preset.healthColor,
    healthIconColor: preset.healthIconColor,
    healthSize: preset.healthSize,
    healthOffsetX: preset.healthOffsetX,
    healthOffsetY: preset.healthOffsetY,
    rarity: preset.rarity ?? 'LEGENDARY',
    effectText: preset.effectTextEnabled === false ? '' : preset.effectText ?? '',
    artKey: preset.artKey ?? 'terrabane-lvl1',
    customArtUrl: preset.customArtUrl,
    artScale: preset.artScale,
    artPanX: preset.artPanX,
    artPanY: preset.artPanY,
    sockets: [],
    cardFrame: preset.cardFrame,
    cardStyle: preset.cardStyle,
    crestButton: preset.crestButton,
    powerStyle: preset.powerStyle,
    typeShape: preset.typeShape,
    typeWidth: preset.typeWidth,
    typeHeight: preset.typeHeight,
    typeOffsetX: preset.typeOffsetX,
    typeOffsetY: preset.typeOffsetY,
    cardWidth: preset.cardWidth,
    cardHeight: preset.cardHeight,
  };
}

function extractLevelBadge(card: CardData, idx: number): string {
  const match = card.id.match(/lvl(\d+)/i) || card.name.match(/lvl\s*(\d+)/i);
  return `LV ${match ? match[1] : idx + 1}`;
}

export const FullCharactersPresetsModal: React.FC<FullCharactersPresetsModalProps> = ({
  open,
  onClose,
  cachedArtMap,
  evolutionFamilies,
  customForgedCards,
  savedPresets,
  selectedPresetId,
  onSelectPreset,
  onDeleteSavedPreset,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [elementFilter, setElementFilter] = useState<'ALL' | ElementType>('ALL');
  // All Lv1–Lv6 families start folded/collapsed for clean overview
  const [expandedFamilies, setExpandedFamilies] = useState<Record<string, boolean>>({});
  const [sectionOpen, setSectionOpen] = useState({
    evolution: true,
    custom: true,
    saved: true,
  });
  const [previewTargetId, setPreviewTargetId] = useState<string>('');

  useEffect(() => {
    if (!open) return;
    // Reset Lv1–Lv6 families to folded/collapsed every time the modal opens
    setExpandedFamilies({});
    if (selectedPresetId) {
      setPreviewTargetId(selectedPresetId);
    } else if (customForgedCards[0]) {
      setPreviewTargetId(`card:${customForgedCards[0].id}`);
    } else if (evolutionFamilies[0]?.cards[0]) {
      setPreviewTargetId(`card:${evolutionFamilies[0].cards[0].id}`);
    } else if (savedPresets[0]) {
      setPreviewTargetId(savedPresets[0].id);
    }
  }, [open, selectedPresetId, customForgedCards, evolutionFamilies, savedPresets]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const query = search.trim().toLowerCase();

  const matchesCardQuery = (card: CardData, extraText = '') => {
    if (
      elementFilter !== 'ALL' &&
      card.element !== elementFilter &&
      card.secondaryElement !== elementFilter
    ) {
      return false;
    }
    if (!query) return true;
    const hay = `${card.name} ${card.subtitle ?? ''} ${card.classification ?? ''} ${card.element} ${card.secondaryElement ?? ''} ${card.rarity} ${extraText}`.toLowerCase();
    return hay.includes(query);
  };

  const filteredFamilies = useMemo(() => {
    if (category !== 'all' && category !== 'evolution') return [];
    return evolutionFamilies
      .map((fam) => {
        const familyMatch =
          !query ||
          fam.label.toLowerCase().includes(query) ||
          fam.classification.toLowerCase().includes(query) ||
          fam.primaryElement.toLowerCase().includes(query);
        const matchedCards = fam.cards.filter((card) =>
          matchesCardQuery(card, `${fam.label} ${fam.classification}`)
        );
        const visibleCards = familyMatch
          ? fam.cards.filter(
              (c) =>
                elementFilter === 'ALL' ||
                c.element === elementFilter ||
                c.secondaryElement === elementFilter
            )
          : matchedCards;
        return {
          ...fam,
          visibleCards,
        };
      })
      .filter((fam) => fam.visibleCards.length > 0);
  }, [evolutionFamilies, category, elementFilter, query]);

  const filteredCustom = useMemo(() => {
    if (category !== 'all' && category !== 'custom') return [];
    return customForgedCards.filter((c) => matchesCardQuery(c, 'custom forged'));
  }, [customForgedCards, category, elementFilter, query]);

  const filteredSaved = useMemo(() => {
    if (category !== 'all' && category !== 'saved') return [];
    return savedPresets.filter((p) => {
      const elements = p.elements ?? [];
      if (elementFilter !== 'ALL' && !elements.includes(elementFilter)) {
        return false;
      }
      if (!query) return true;
      const hay = `${p.name} ${p.cardName ?? ''} ${p.classification ?? ''} ${elements.join(' ')} ${p.rarity ?? ''}`.toLowerCase();
      return hay.includes(query);
    });
  }, [savedPresets, category, elementFilter, query]);

  const activePreview = useMemo<{
    presetId: string;
    label: string;
    card: CardData;
    isSavedPreset: boolean;
  } | null>(() => {
    if (!previewTargetId) return null;
    if (previewTargetId.startsWith('card:')) {
      const cid = previewTargetId.slice('card:'.length);
      const allCardPool = [
        ...evolutionFamilies.flatMap((f) => f.cards),
        ...customForgedCards,
      ];
      const found = allCardPool.find((c) => c.id === cid);
      if (found) {
        return {
          presetId: previewTargetId,
          label: found.name,
          card: found,
          isSavedPreset: false,
        };
      }
    }
    const preset = savedPresets.find((p) => p.id === previewTargetId);
    if (preset) {
      return {
        presetId: preset.id,
        label: preset.name,
        card: forgePresetToPreviewCard(preset),
        isSavedPreset: true,
      };
    }
    return null;
  }, [previewTargetId, evolutionFamilies, customForgedCards, savedPresets]);

  if (!open) return null;

  const totalCharactersCount =
    evolutionFamilies.reduce((sum, f) => sum + f.cards.length, 0) +
    customForgedCards.length +
    savedPresets.length;

  const toggleFamily = (familyId: string) => {
    soundEngine.playClick();
    setExpandedFamilies((prev) => ({
      ...prev,
      [familyId]: !prev[familyId],
    }));
  };

  const expandAllFamilies = () => {
    soundEngine.playClick();
    const next: Record<string, boolean> = {};
    for (const fam of evolutionFamilies) {
      next[fam.id] = true;
    }
    setExpandedFamilies(next);
    setSectionOpen((prev) => ({ ...prev, evolution: true }));
  };

  const collapseAllFamilies = () => {
    soundEngine.playClick();
    setExpandedFamilies({});
  };

  const handleLoadAndClose = (presetId: string) => {
    soundEngine.playClick();
    onSelectPreset(presetId);
    onClose();
  };

  const allExpanded =
    filteredFamilies.length > 0 &&
    filteredFamilies.every((f) => Boolean(expandedFamilies[f.id]));

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/82 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Full Characters Presets Preview"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[1340px] max-h-[92dvh] rounded-2xl border-2 border-[#7b5d36] bg-gradient-to-b from-[#1a1511] via-[#13100d] to-[#0c0a08] shadow-[0_28px_80px_rgba(0,0,0,0.95)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="border-b border-[#4a3925] bg-[#16120e] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg border border-amber-400/60 bg-gradient-to-b from-[#3d2d18] to-[#20170c] flex items-center justify-center shrink-0 shadow">
              <Layers className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-base sm:text-lg font-extrabold tracking-wider text-[#f5d28c]">
                  FULL CHARACTERS PRESETS PREVIEW
                </h2>
                <span className="px-2 py-0.5 rounded-full border border-amber-500/50 bg-amber-950/60 text-[10px] font-mono-nums font-bold text-amber-200">
                  {totalCharactersCount} TOTAL
                </span>
              </div>
              <p className="text-[11px] text-[#baa98f]">
                Lv 1–6 evolution characters stay neatly folded — click any character row to unfold its 6 levels, preview, or load straight into Card Forge.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onClose();
            }}
            aria-label="Close Full Characters Presets Preview"
            className="btn-bronze-stone px-3 py-1.5 rounded-lg font-display text-xs font-bold tracking-wider text-amber-100 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            CLOSE
          </button>
        </div>

        {/* Search, Category Filter & Fold/Unfold Controls */}
        <div className="border-b border-[#3a2d1f] bg-[#120f0c] px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-3.5 h-3.5 text-[#a9987e] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search character, Lv 1–6, element, or preset..."
                aria-label="Search character presets"
                className="w-full rounded-lg border border-[#4d3c28] bg-[#0b0908] pl-8 pr-7 py-1.5 text-xs text-[#f5ebd6] placeholder:text-[#756650] focus:outline-none focus:border-amber-400"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear preset search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#9b8b74] hover:text-amber-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={elementFilter}
              onChange={(e) => setElementFilter(e.target.value as 'ALL' | ElementType)}
              aria-label="Filter presets by element"
              className="rounded-lg border border-[#4d3c28] bg-[#0b0908] px-2.5 py-1.5 text-xs text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              <option value="ALL">All Elements</option>
              <option value="FIRE">FIRE</option>
              <option value="DARK">DARK</option>
              <option value="POISON / DARK">POISON / DARK</option>
              <option value="LIGHTNING">LIGHTNING</option>
              <option value="FROST">FROST</option>
              <option value="EARTH">EARTH</option>
              <option value="LIGHT">LIGHT</option>
            </select>
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'ALL' },
                { id: 'evolution', label: `LV 1–6 SETS (${evolutionFamilies.length})` },
                { id: 'custom', label: `CUSTOM (${customForgedCards.length})` },
                { id: 'saved', label: `SAVED (${savedPresets.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCategory(tab.id);
                }}
                className={`px-2.5 py-1 rounded-md border font-display text-[10px] font-bold tracking-wider cursor-pointer transition-colors ${
                  category === tab.id
                    ? 'border-amber-400 bg-[#3a2a16] text-amber-100 shadow-[0_0_10px_rgba(245,158,11,0.28)]'
                    : 'border-[#433423] bg-[#16120e] text-[#b9a88e] hover:border-amber-400/60'
                }`}
              >
                {tab.label}
              </button>
            ))}

            {(category === 'all' || category === 'evolution') && (
              <button
                type="button"
                onClick={allExpanded ? collapseAllFamilies : expandAllFamilies}
                className="ml-1 px-2.5 py-1 rounded-md border border-sky-500/60 bg-sky-950/50 hover:bg-sky-900/60 font-display text-[10px] font-bold tracking-wider text-sky-200 inline-flex items-center gap-1 cursor-pointer"
                title={allExpanded ? 'Fold all Lv1–Lv6 sets' : 'Unfold all Lv1–Lv6 sets'}
              >
                {allExpanded ? (
                  <>
                    <ChevronsDownUp className="w-3.5 h-3.5" />
                    FOLD ALL LV1–6
                  </>
                ) : (
                  <>
                    <ChevronsUpDown className="w-3.5 h-3.5" />
                    EXPAND ALL LV1–6
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Organized Collapsible Directory */}
          <div className="lg:col-span-8 min-h-0 overflow-y-scroll forge-gallery-scroll p-4 sm:p-5 space-y-4">
            {/* 1. Saved Forge Presets (if any) */}
            {filteredSaved.length > 0 && (
              <section className="rounded-xl border border-emerald-700/50 bg-[#0d1410]/90 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSectionOpen((s) => ({ ...s, saved: !s.saved }));
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[#111c15] border-b border-emerald-800/40 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    {sectionOpen.saved ? (
                      <ChevronDown className="w-4 h-4 text-emerald-300" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-emerald-300" />
                    )}
                    <Bookmark className="w-4 h-4 text-emerald-300" />
                    <span className="font-display text-xs font-extrabold tracking-wider text-emerald-200">
                      MY SAVED FORGE PRESETS ({filteredSaved.length})
                    </span>
                  </div>
                  <span className="text-[10px] text-emerald-300/75">
                    {sectionOpen.saved ? 'Click to collapse' : 'Click to expand'}
                  </span>
                </button>

                {sectionOpen.saved && (
                  <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredSaved.map((preset) => {
                      const isActive = selectedPresetId === preset.id;
                      const isPreviewed = previewTargetId === preset.id;
                      return (
                        <div
                          key={preset.id}
                          onClick={() => {
                            soundEngine.playClick();
                            setPreviewTargetId(preset.id);
                          }}
                          className={`rounded-lg border p-2 flex items-center gap-2.5 cursor-pointer transition-all ${
                            isActive || isPreviewed
                              ? 'border-emerald-400 bg-[#15281c] shadow-[0_0_12px_rgba(52,211,153,0.25)]'
                              : 'border-[#274432] bg-[#0b110d] hover:border-emerald-500/70'
                          }`}
                        >
                          <div className="w-11 h-14 rounded overflow-hidden border border-emerald-500/40 bg-[#080a09] shrink-0">
                            <FantasyArt
                              artKey={preset.artKey ?? 'terrabane-lvl1'}
                              customArtUrl={preset.customArtUrl}
                              cachedArtMap={cachedArtMap}
                              alt={preset.name}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display text-xs font-bold text-emerald-100 truncate">
                                {preset.name}
                              </span>
                              {isActive && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-[#09180f] text-[8px] font-black tracking-wider">
                                  LOADED
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono-nums text-emerald-200/80">
                              PWR {formatStatDisplay(preset.power)} · ATK {formatStatDisplay(preset.attack)} · HP {formatStatDisplay(preset.health)}
                            </div>
                            <div className="text-[9.5px] text-[#8fa898] truncate">
                              {preset.cardWidth}×{preset.cardHeight}% · {getCardFrameSpec(preset.cardFrame).label}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLoadAndClose(preset.id);
                              }}
                              className="px-2.5 py-1 rounded border border-emerald-400/70 bg-emerald-900/70 hover:bg-emerald-700 text-[10px] font-display font-bold tracking-wider text-emerald-100 cursor-pointer"
                            >
                              LOAD
                            </button>
                            {onDeleteSavedPreset && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onDeleteSavedPreset(preset.id);
                                }}
                                title="Move preset to Deleted Stuff"
                                aria-label={`Delete preset ${preset.name}`}
                                className="p-1.5 rounded border border-rose-500/50 bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 2. Custom Forged Characters */}
            {filteredCustom.length > 0 && (
              <section className="rounded-xl border border-amber-600/50 bg-[#14100b]/95 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSectionOpen((s) => ({ ...s, custom: !s.custom }));
                  }}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 bg-[#1c160e] border-b border-amber-700/40 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    {sectionOpen.custom ? (
                      <ChevronDown className="w-4 h-4 text-amber-300" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-amber-300" />
                    )}
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span className="font-display text-xs font-extrabold tracking-wider text-amber-200">
                      CUSTOM FORGED CHARACTERS ({filteredCustom.length})
                    </span>
                  </div>
                  <span className="text-[10px] text-amber-200/70">
                    {sectionOpen.custom ? 'Click to collapse' : 'Click to expand'}
                  </span>
                </button>

                {sectionOpen.custom && (
                  <div className="p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredCustom.map((card) => {
                      const cid = `card:${card.id}`;
                      const isActive = selectedPresetId === cid;
                      const isPreviewed = previewTargetId === cid;
                      return (
                        <div
                          key={card.id}
                          onClick={() => {
                            soundEngine.playClick();
                            setPreviewTargetId(cid);
                          }}
                          className={`rounded-lg border p-2 flex items-center gap-2.5 cursor-pointer transition-all ${
                            isActive || isPreviewed
                              ? 'border-amber-400 bg-[#2a2013] shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                              : 'border-[#4a3a25] bg-[#100d0a] hover:border-amber-400/70'
                          }`}
                        >
                          <div className="w-11 h-14 rounded overflow-hidden border border-amber-400/50 bg-[#08090c] shrink-0">
                            <FantasyArt
                              artKey={card.artKey}
                              customArtUrl={card.customArtUrl}
                              cachedArtMap={cachedArtMap}
                              alt={card.name}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-display text-xs font-bold text-amber-100 truncate">
                                ★ {card.name}
                              </span>
                              {isActive && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#241a0c] text-[8px] font-black tracking-wider">
                                  LOADED
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-mono-nums text-amber-200/85">
                              PWR {formatStatDisplay(card.power)} · ATK {formatStatDisplay(card.attack)} · HP {formatStatDisplay(card.health)}
                            </div>
                            <div className="text-[9.5px] text-[#9b8c76] truncate">
                              {card.element} · {card.rarity}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleLoadAndClose(cid);
                            }}
                            className="px-2.5 py-1 rounded border border-amber-400/70 bg-amber-900/60 hover:bg-amber-700 text-[10px] font-display font-bold tracking-wider text-amber-100 cursor-pointer shrink-0"
                          >
                            LOAD
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* 3. Evolution Character Families (Folded / Collapsed Lv 1 – Lv 6 by default) */}
            {filteredFamilies.length > 0 && (
              <section className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSectionOpen((s) => ({ ...s, evolution: !s.evolution }));
                    }}
                    className="inline-flex items-center gap-1.5 font-display text-xs font-extrabold tracking-wider text-[#f3cf88] cursor-pointer"
                  >
                    {sectionOpen.evolution ? (
                      <ChevronDown className="w-4 h-4 text-amber-300" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-amber-300" />
                    )}
                    FORGED EVOLUTION CHARACTERS · LV 1 – LV 6 ({filteredFamilies.length} CHARACTERS)
                  </button>
                  <span className="text-[10px] text-[#9c8c75]">
                    Folded by default · click any character to unfold Lv 1–6
                  </span>
                </div>

                {sectionOpen.evolution && (
                  <div className="space-y-2">
                    {filteredFamilies.map((fam) => {
                      const isExpanded = Boolean(expandedFamilies[fam.id]) || Boolean(query);
                      const minCard = fam.cards[0];
                      const maxCard = fam.cards[fam.cards.length - 1] ?? minCard;
                      const containsActive = fam.cards.some(
                        (c) => selectedPresetId === `card:${c.id}`
                      );

                      return (
                        <div
                          key={fam.id}
                          className={`rounded-xl border overflow-hidden transition-colors ${
                            containsActive
                              ? 'border-amber-400 bg-[#1a150f]'
                              : fam.accentClass
                          }`}
                        >
                          {/* Folded Character Row Header */}
                          <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                            <button
                              type="button"
                              onClick={() => toggleFamily(fam.id)}
                              aria-expanded={isExpanded}
                              className="flex items-center gap-3 min-w-0 flex-1 text-left cursor-pointer group"
                            >
                              <span className="w-6 h-6 rounded-md border border-white/15 bg-black/40 flex items-center justify-center shrink-0 text-amber-200 group-hover:border-amber-400/70">
                                {isExpanded ? (
                                  <ChevronDown className="w-4 h-4" />
                                ) : (
                                  <ChevronRight className="w-4 h-4" />
                                )}
                              </span>

                              {/* Mini dual thumbnail (Lv1 -> Lv6) */}
                              <div className="flex items-center -space-x-2 shrink-0">
                                {minCard && (
                                  <div className="w-9 h-11 rounded border border-white/25 overflow-hidden bg-[#090b10] shadow">
                                    <FantasyArt
                                      artKey={minCard.artKey}
                                      customArtUrl={minCard.customArtUrl}
                                      cachedArtMap={cachedArtMap}
                                      alt={minCard.name}
                                    />
                                  </div>
                                )}
                                {maxCard && maxCard.id !== minCard?.id && (
                                  <div className="w-9 h-11 rounded border border-amber-300/60 overflow-hidden bg-[#090b10] shadow">
                                    <FantasyArt
                                      artKey={maxCard.artKey}
                                      customArtUrl={maxCard.customArtUrl}
                                      cachedArtMap={cachedArtMap}
                                      alt={maxCard.name}
                                    />
                                  </div>
                                )}
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-display text-sm font-extrabold tracking-wider text-[#f5ebd6] group-hover:text-amber-200">
                                    {fam.label}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full border text-[9px] font-display font-bold tracking-wider ${fam.badgeClass}`}
                                  >
                                    LV 1 – LV 6 ({fam.visibleCards.length})
                                  </span>
                                  <span className="text-[10px] font-semibold text-[#b8a78f]">
                                    {fam.primaryElement} · {fam.classification}
                                  </span>
                                  {containsActive && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#241a0c] text-[8.5px] font-black tracking-wider">
                                      ACTIVE
                                    </span>
                                  )}
                                </div>
                                {minCard && maxCard && (
                                  <div className="text-[10.5px] font-mono-nums text-[#9f8f79] mt-0.5">
                                    PWR {formatStatDisplay(minCard.power)}→{formatStatDisplay(maxCard.power)} · ATK {formatStatDisplay(minCard.attack)}→{formatStatDisplay(maxCard.attack)} · HP {formatStatDisplay(minCard.health)}→{formatStatDisplay(maxCard.health)}
                                  </div>
                                )}
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {minCard && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    soundEngine.playClick();
                                    setPreviewTargetId(`card:${minCard.id}`);
                                  }}
                                  title={`Preview ${fam.label} Lv 1`}
                                  className="px-2 py-1 rounded border border-[#54422c] bg-[#16120e] hover:border-amber-400 text-[10px] font-display font-bold tracking-wider text-[#d8c7ab] inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Eye className="w-3 h-3 text-amber-300" />
                                  PREVIEW
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => toggleFamily(fam.id)}
                                className="px-2.5 py-1 rounded border border-amber-500/50 bg-[#2a2013] hover:border-amber-300 text-[10px] font-display font-bold tracking-wider text-amber-100 cursor-pointer"
                              >
                                {isExpanded ? 'FOLD' : 'LV 1–6'}
                              </button>
                            </div>
                          </div>

                          {/* Expanded Lv 1 – Lv 6 Grid */}
                          {isExpanded && (
                            <div className="border-t border-white/10 bg-black/35 p-2.5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
                              {fam.visibleCards.map((card, idx) => {
                                const cid = `card:${card.id}`;
                                const isActive = selectedPresetId === cid;
                                const isPreviewed = previewTargetId === cid;
                                const lvlLabel = extractLevelBadge(card, idx);
                                const shortSubtitle = card.subtitle
                                  ? card.subtitle.replace(/^Level \d+:\s*/i, '')
                                  : '';

                                return (
                                  <div
                                    key={card.id}
                                    onClick={() => {
                                      soundEngine.playClick();
                                      setPreviewTargetId(cid);
                                    }}
                                    onDoubleClick={() => handleLoadAndClose(cid)}
                                    className={`rounded-lg border p-2 flex items-center gap-2.5 cursor-pointer transition-all ${
                                      isActive
                                        ? 'border-amber-400 bg-[#2e2314] shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                                        : isPreviewed
                                        ? 'border-sky-400/80 bg-[#17202e]'
                                        : 'border-white/12 bg-[#12100e]/90 hover:border-amber-400/60'
                                    }`}
                                  >
                                    <div className="relative w-12 h-14 rounded overflow-hidden border border-white/20 bg-[#080a0e] shrink-0">
                                      <FantasyArt
                                        artKey={card.artKey}
                                        customArtUrl={card.customArtUrl}
                                        cachedArtMap={cachedArtMap}
                                        alt={card.name}
                                      />
                                      <span className="absolute top-0.5 left-0.5 px-1 rounded bg-black/85 border border-amber-400/50 text-[8px] font-display font-extrabold text-amber-200">
                                        {lvlLabel}
                                      </span>
                                    </div>

                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center gap-1">
                                        <span className="font-display text-[11px] font-bold text-[#f5ebd6] truncate">
                                          {card.name}
                                        </span>
                                        {isActive && (
                                          <Check className="w-3 h-3 text-amber-300 shrink-0" strokeWidth={3} />
                                        )}
                                      </div>
                                      {shortSubtitle && (
                                        <div className="text-[9.5px] text-amber-200/80 truncate">
                                          {shortSubtitle}
                                        </div>
                                      )}
                                      <div className="text-[9.5px] font-mono-nums text-[#b8a78f] mt-0.5">
                                        P{formatStatDisplay(card.power)} · {formatStatDisplay(card.attack)}/{formatStatDisplay(card.health)}
                                      </div>
                                    </div>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleLoadAndClose(cid);
                                      }}
                                      className="px-2 py-1 rounded border border-amber-500/60 bg-gradient-to-b from-[#453118] to-[#261a0c] hover:border-amber-300 text-[9.5px] font-display font-bold tracking-wider text-amber-100 cursor-pointer shrink-0"
                                    >
                                      LOAD
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {filteredFamilies.length === 0 &&
              filteredCustom.length === 0 &&
              filteredSaved.length === 0 && (
                <div className="rounded-xl border border-[#433322] bg-[#110e0b] py-14 text-center text-sm text-[#a89882]">
                  No forged characters or presets match your filter. Clear search or switch category.
                </div>
              )}
          </div>

          {/* Right: Live Character Card Preview & Quick Actions */}
          <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-[#433322] bg-[#110e0b] p-4 sm:p-5 flex flex-col items-center justify-between gap-4 overflow-y-auto forge-gallery-scroll">
            {activePreview ? (
              <>
                <div className="w-full space-y-1 text-center">
                  <div className="text-[10px] font-display font-bold tracking-[0.16em] text-amber-300/90">
                    LIVE CHARACTER PRESET PREVIEW
                  </div>
                  <h3 className="font-display text-base font-extrabold tracking-wider text-[#f5ebd6] truncate">
                    {activePreview.label}
                  </h3>
                  {activePreview.card.subtitle && (
                    <p className="text-[11px] text-[#baa98f] truncate">
                      {activePreview.card.subtitle}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-center py-2">
                  <GameCard
                    card={activePreview.card}
                    cachedArtMap={cachedArtMap}
                    socketLayout="none"
                    compact
                    previewHalo
                    showPowerLabel={
                      getCardStyleSpec(activePreview.card.cardStyle).layout === 'crest-bar'
                    }
                  />
                </div>

                <div className="w-full rounded-xl border border-[#3f3121] bg-[#16120e] p-3 space-y-2 text-[11px]">
                  <div className="grid grid-cols-3 gap-2 text-center font-mono-nums">
                    <div className="rounded border border-sky-500/30 bg-[#0d141d] py-1.5">
                      <div className="text-[9px] text-sky-300 font-display font-bold">POWER</div>
                      <div className="text-sm font-bold text-white">
                        {formatStatDisplay(activePreview.card.power)}
                      </div>
                    </div>
                    <div className="rounded border border-rose-500/30 bg-[#1a0e10] py-1.5">
                      <div className="text-[9px] text-rose-300 font-display font-bold">ATTACK</div>
                      <div className="text-sm font-bold text-white">
                        {formatStatDisplay(activePreview.card.attack)}
                      </div>
                    </div>
                    <div className="rounded border border-emerald-500/30 bg-[#0c1911] py-1.5">
                      <div className="text-[9px] text-emerald-300 font-display font-bold">HEALTH</div>
                      <div className="text-sm font-bold text-white">
                        {formatStatDisplay(activePreview.card.health)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#cbb89a] pt-1 border-t border-[#2e2418]">
                    <span>
                      Element:{' '}
                      <strong className="text-amber-200">
                        {activePreview.card.element}
                        {activePreview.card.secondaryElement
                          ? ` / ${activePreview.card.secondaryElement}`
                          : ''}
                      </strong>
                    </span>
                    <span>
                      Rarity: <strong className="text-amber-200">{activePreview.card.rarity}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#b4a287]">
                    <span>
                      Frame:{' '}
                      <strong className="text-[#f3ead8]">
                        {getCardFrameSpec(activePreview.card.cardFrame).label}
                      </strong>
                    </span>
                    <span>
                      Size:{' '}
                      <strong className="text-[#f3ead8]">
                        {activePreview.card.cardWidth ?? 100}×{activePreview.card.cardHeight ?? 100}%
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="w-full space-y-2">
                  <button
                    type="button"
                    onClick={() => handleLoadAndClose(activePreview.presetId)}
                    className="btn-bronze-gold w-full py-2.5 px-4 rounded-lg font-display text-xs font-extrabold tracking-wider text-amber-50 flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_18px_rgba(245,158,11,0.3)]"
                  >
                    <Check className="w-4 h-4 text-amber-200" />
                    LOAD INTO CARD FORGE
                  </button>

                  {activePreview.isSavedPreset && onDeleteSavedPreset && (
                    <button
                      type="button"
                      onClick={() => onDeleteSavedPreset(activePreview.presetId)}
                      className="btn-bronze-crimson w-full py-2 px-4 rounded-lg font-display text-[11px] font-bold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      DELETE SAVED PRESET
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-center text-xs text-[#9b8c76]">
                Click any character or preset on the left to inspect its live forged card.
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
};
