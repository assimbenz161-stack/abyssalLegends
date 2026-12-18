import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Crown,
  Edit3,
  Film,
  Grid,
  Hammer,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Palette,
  RotateCcw,
  Monitor,
  Scroll,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  Zap,
} from 'lucide-react';
import type {
  CampaignDialogueStore,
  CampaignStageOverrideStore,
  CardData,
  CardType,
  DeletedArchiveItem,
  ElementType,
  ForgePreset,
  GameSettings,
  RarityTier,
  TargetImpactsMap,
} from '../types/game';
import { GameCard } from './GameCard';
import { WheelEffectBadge } from './CardScrollWheel';
import { LibraryCardForgePanel } from './LibraryCardForgePanel';
import { LibraryAbilitiesAnimationsStudio } from './LibraryAbilitiesAnimationsStudio';
import { LibraryMovieStudio } from './LibraryMovieStudio';
import { TutorialExtractYShowcase } from './TutorialExtractYShowcase';
import { StoryAndExtractZCodex } from './StoryAndExtractZCodex';
import { CampaignModeGuidePanel } from './CampaignModeGuidePanel';
import { LibraryHeroesPanel } from './LibraryHeroesPanel';
import { AI_ART_PROMPTS, BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import { getCardStyleSpec } from '../game/cardForgeStyles';
import {
  DEFAULT_SETTINGS,
  computeEvolutionStatProgression,
  formatStatDisplay,
} from '../game/cardLogic';
import { ARENA_FIELD_AND_PILE_PRESETS } from '../game/heroLogic';
import { extractAutoSolidBackdropFromImageUrl } from '../game/heroFrameExtractor';
import {
  loadPersistedLibrariesTabs,
  savePersistedLibrariesTabs,
} from '../game/uiStatePersistence';
import {
  WHEEL_EFFECT_META,
  getCardWheelSlots,
  isWheelSlotActive,
  resolveSlotValue,
} from '../game/effectVisuals';

interface CardsLibraryViewProps {
  cards: CardData[];
  cachedArtMap: Record<string, string>;
  onRegenerateArt: (key: string, prompt: string) => Promise<void>;
  onUploadArtKey?: (key: string, dataUrl: string) => Promise<void>;
  onResetArtKey?: (key: string) => Promise<void>;
  onAssignArtKey?: (targetKey: string, url: string) => Promise<void>;
  onBack: () => void;
  onDeleteCustomCard?: (cardId: string) => void;
  /** Archived items deleted from across the game (cards, forge presets, effects). */
  deletedItems?: DeletedArchiveItem[];
  onArchiveDeletedPreset?: (preset: ForgePreset) => void;
  onArchiveDeletedEffects?: (
    entry: Omit<Extract<DeletedArchiveItem, { kind: 'effect' }>, 'id' | 'deletedAt' | 'kind'>
  ) => void;
  onRestoreDeletedItem?: (deletedItemId: string) => void;
  externalPresetsSyncKey?: number;
  onPresetsChanged?: () => void;
  /** Persists an edited card (used by APPLY EFFECT TO CARD & Card Forge Modify). */
  onUpdateCard?: (card: CardData) => void;
  /** Replaces the entire card list (used by Fresh Reset in Card Effects Studio). */
  onReplaceAllCards?: (cards: CardData[]) => void;
  /** Persists a newly forged custom card into the library. */
  onSaveCard?: (card: CardData) => void;
  /** Adds a card to the equipped battle deck. */
  onAddToBattleDeck?: (cardId: string) => boolean;
  /** Saves card settings, adds #1 first x4 to equipped battle deck, and starts Battle. */
  onPlayWithCard?: (card: CardData) => void;
  equippedBattleDeckName?: string;
  equippedBattleDeckCount?: number;
  /** Optional external navigation trigger (e.g. opening directly to Card Forge or Tutorial Guide). */
  initialNavigation?: {
    mainCategory: MainCategory;
    artForgeSubTab?: ArtForgeSubTab;
    generalSubTab?: GeneralSubTab;
    arenaSlotKey?: string;
    editCardId?: string;
    key: number;
  };
  /** Moves the active Card Forge card into the Campaign Stage Decks editor. */
  onMoveToStage?: (card: CardData) => void;
  /** Persisted continuous Target Impact visual/timing map. */
  targetImpacts?: TargetImpactsMap;
  onUpdateTargetImpacts?: (next: TargetImpactsMap) => void;
  /** Opens Campaign Mode map from General Archives -> Campaign Mode. */
  onOpenCampaign?: () => void;
  /** Game settings & updater (used by General Archives -> Heroes upgrade studio). */
  settings?: GameSettings;
  onUpdateSettings?: (next: GameSettings) => void;
  /** Persisted Campaign stage dialogue kits edited inside General Archives -> Campaign Mode. */
  campaignDialogues?: CampaignDialogueStore;
  onUpdateCampaignDialogues?: (next: CampaignDialogueStore) => void;
  /** Persisted per-stage Enemy/Ally deck, mode, and map unlock overrides edited inside Campaign Editor. */
  campaignStageOverrides?: CampaignStageOverrideStore;
  onUpdateCampaignStageOverrides?: (next: CampaignStageOverrideStore, savedStageNumber?: number) => void;
}

export type MainCategory = 'art-forge' | 'general';
export type GeneralSubTab =
  | 'tutorial'
  | 'all'
  | 'heroes'
  | 'arena-art'
  | 'deleted'
  | 'story-codex'
  | 'campaign-mode';
export type ArtForgeSubTab = 'abilities-animations' | 'card-forge' | 'movie' | 'combat-rules';

const ARENA_ART_ASSETS = [
  {
    key: 'bg-arena',
    title: 'Field Photo (Battlefield Backdrop)',
    shortLabel: 'Field Photo',
    subtitle: 'Dark underground arena stone floor & rim-lit cavern',
    fallbackUrl: BUNDLED_ART_URLS.arenaBg,
    frameAspect: 'aspect-video w-full',
  },
  {
    key: 'deck-player',
    title: 'Player Deck Art',
    shortLabel: 'Player Deck Art',
    subtitle: 'Weathered bronze & luminous sapphire rune deck crest',
    fallbackUrl: BUNDLED_ART_URLS.deckPlayer,
    frameAspect: 'aspect-[3/4] max-w-[170px]',
  },
  {
    key: 'deck-enemy',
    title: 'Enemy Deck Art',
    shortLabel: 'Enemy Deck Art',
    subtitle: 'Charred ironwood & fiery amber opponent deck crest',
    fallbackUrl: BUNDLED_ART_URLS.deckEnemy,
    frameAspect: 'aspect-[3/4] max-w-[170px]',
  },
  {
    key: 'card-back',
    title: 'Player Card Back',
    shortLabel: 'Player Card Back',
    subtitle: 'Face-down dragon crest card back for Player hand & deck',
    fallbackUrl: BUNDLED_ART_URLS.cardBack,
    frameAspect: 'aspect-[3/4] max-w-[170px]',
  },
  {
    key: 'card-back-enemy',
    title: 'Enemy Card Back',
    shortLabel: 'Enemy Card Back',
    subtitle: 'Opponent hand & face-down card back artwork',
    fallbackUrl: BUNDLED_ART_URLS.cardBack,
    frameAspect: 'aspect-[3/4] max-w-[170px]',
  },
  {
    key: 'graveyard-pile',
    title: 'Graveyard Tomb',
    shortLabel: 'Graveyard Pile',
    subtitle: 'Gothic carved skull stone slab with dark violet mist',
    fallbackUrl: BUNDLED_ART_URLS.graveyardPile,
    frameAspect: 'aspect-[3/4] max-w-[170px]',
  },
  {
    key: 'bg-menu',
    title: 'Main Menu Dragon Backdrop',
    shortLabel: 'Menu Backdrop',
    subtitle: 'Title screen crystal-horned shadow beast artwork',
    fallbackUrl: BUNDLED_ART_URLS.menuBg,
    frameAspect: 'aspect-video w-full',
  },
  {
    key: 'campaign-top-banner',
    title: 'Campaign Top Banner',
    shortLabel: 'Campaign Top',
    subtitle: 'Panoramic landscape behind Campaign Mode header & Act bar',
    fallbackUrl: BUNDLED_ART_URLS.campaignTopBanner,
    frameAspect: 'aspect-video w-full',
  },
  {
    key: 'campaign-map-bg',
    title: 'Campaign World Map',
    shortLabel: 'Campaign Map',
    subtitle: 'World map terrain behind stage nodes & winding golden path',
    fallbackUrl: BUNDLED_ART_URLS.campaignMapVerdant,
    frameAspect: 'aspect-video w-full',
  },
  {
    key: 'campaign-stage1-portrait',
    title: 'Campaign Stage 1 Portrait',
    shortLabel: 'Stage 1 Monster',
    subtitle: 'Forest Crossing creature illustration in Current Mission drawer',
    fallbackUrl: BUNDLED_ART_URLS.campaignStage1Portrait,
    frameAspect: 'aspect-video w-full',
  },
  {
    key: 'campaign-boss-skull',
    title: 'Boss Skull Medallion (Extracted)',
    shortLabel: 'Boss Skull',
    subtitle: 'Extract Auto transparent horned boss skull map marker',
    fallbackUrl: BUNDLED_ART_URLS.campaignBossSkullClean,
    frameAspect: 'aspect-square max-w-[170px]',
    autoExtractDefault: true,
  },
  {
    key: 'campaign-stage-orb',
    title: 'Stage Emerald Orb (Extracted)',
    shortLabel: 'Stage Orb',
    subtitle: 'Extract Auto transparent emerald crystal rune map node',
    fallbackUrl: BUNDLED_ART_URLS.campaignStageOrbClean,
    frameAspect: 'aspect-square max-w-[170px]',
    autoExtractDefault: true,
  },
] as const;

type ArenaSlotKey = (typeof ARENA_ART_ASSETS)[number]['key'];

export const CardsLibraryView: React.FC<CardsLibraryViewProps> = ({
  cards,
  cachedArtMap,
  onRegenerateArt,
  onUploadArtKey,
  onResetArtKey,
  onAssignArtKey,
  onBack,
  onDeleteCustomCard,
  deletedItems = [],
  onArchiveDeletedPreset,
  onArchiveDeletedEffects,
  onRestoreDeletedItem,
  externalPresetsSyncKey = 0,
  onPresetsChanged,
  onUpdateCard,
  onReplaceAllCards,
  onSaveCard,
  onAddToBattleDeck,
  onPlayWithCard,
  equippedBattleDeckName,
  equippedBattleDeckCount,
  initialNavigation,
  onMoveToStage,
  targetImpacts: targetImpactsProp,
  onUpdateTargetImpacts,
  onOpenCampaign,
  settings = DEFAULT_SETTINGS,
  onUpdateSettings,
  campaignDialogues,
  onUpdateCampaignDialogues,
  campaignStageOverrides,
  onUpdateCampaignStageOverrides,
}) => {
  const [mainCategory, setMainCategory] = useState<MainCategory>(
    () => initialNavigation?.mainCategory ?? loadPersistedLibrariesTabs().mainCategory
  );
  const [generalSubTab, setGeneralSubTab] = useState<GeneralSubTab>(
    () => initialNavigation?.generalSubTab ?? loadPersistedLibrariesTabs().generalSubTab
  );
  const [artForgeSubTab, setArtForgeSubTab] = useState<ArtForgeSubTab>(
    () => initialNavigation?.artForgeSubTab ?? loadPersistedLibrariesTabs().artForgeSubTab
  );

  useEffect(() => {
    if (!initialNavigation) return;
    setMainCategory(initialNavigation.mainCategory);
    if (initialNavigation.artForgeSubTab) {
      setArtForgeSubTab(initialNavigation.artForgeSubTab);
    }
    if (initialNavigation.generalSubTab) {
      setGeneralSubTab(initialNavigation.generalSubTab);
    }
    if (
      initialNavigation.arenaSlotKey &&
      ARENA_ART_ASSETS.some((a) => a.key === initialNavigation.arenaSlotKey)
    ) {
      setSelectedArenaSlot(initialNavigation.arenaSlotKey as ArenaSlotKey);
    }
    if (initialNavigation.editCardId) {
      setEditingForgeCardId(initialNavigation.editCardId);
    }
  }, [initialNavigation]);

  // Persist the last Libraries tabs so a reload reopens on the same tab.
  useEffect(() => {
    savePersistedLibrariesTabs({ mainCategory, generalSubTab, artForgeSubTab });
  }, [mainCategory, generalSubTab, artForgeSubTab]);

  // Guide-only showcase card: fixed reference example (Terrabane LVL 1), not a picker.
  const tutorialCardId = 'card-terrabane-lvl1';
  const [regenBusyKey, setRegenBusyKey] = useState<string | null>(null);
  const [regenError, setRegenError] = useState<string | null>(null);
  const [extractingAutoKey, setExtractingAutoKey] = useState<string | null>(null);
  const [extractAutoNotice, setExtractAutoNotice] = useState<string | null>(null);
  const [autoExtractOnStyleApply, setAutoExtractOnStyleApply] = useState<boolean>(false);
  const [selectedArenaSlot, setSelectedArenaSlot] = useState<ArenaSlotKey>('bg-arena');
  const [modifyingAsset, setModifyingAsset] = useState<{
    key: string;
    title: string;
    prompt: string;
  } | null>(null);

  const [customCardBackKeys, setCustomCardBackKeys] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('saved_custom_card_back_keys');
      if (raw) return JSON.parse(raw);
    } catch {}
    return [];
  });

  useEffect(() => {
    if (externalPresetsSyncKey === 0) return;
    try {
      const raw = localStorage.getItem('saved_custom_card_back_keys');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCustomCardBackKeys(
            parsed.filter((k): k is string => typeof k === 'string' && k.length > 0)
          );
        }
      }
    } catch {}
  }, [externalPresetsSyncKey]);

  const [assigningCardBack, setAssigningCardBack] = useState<{
    key: string;
    title: string;
    src: string;
  } | null>(null);

  const handleAddNewCardBack = () => {
    soundEngine.playClick();
    const newKey = `card-back-custom-${Date.now()}`;
    setModifyingAsset({
      key: newKey,
      title: 'New Custom Card Back',
      prompt: 'Dark fantasy ornate trading card back featuring dragon crest and golden runic filigree',
    });
  };

  // Filters for Show All Cards
  const [searchQuery, setSearchQuery] = useState('');
  const [cardTypeFilter, setCardTypeFilter] = useState<'ALL' | CardType>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | RarityTier>('ALL');
  const [elementFilter, setElementFilter] = useState<'ALL' | ElementType>('ALL');
  const [editingForgeCardId, setEditingForgeCardId] = useState<string | null>(null);

  const editingForgeCard = useMemo(
    () => (editingForgeCardId ? cards.find((c) => c.id === editingForgeCardId) ?? null : null),
    [cards, editingForgeCardId]
  );

  const tutorialCard =
    cards.find((c) => c.id === tutorialCardId) || cards[0];
  const tutorialWheelSlots = useMemo(
    () => getCardWheelSlots(tutorialCard ?? null),
    [tutorialCard]
  );

  const filteredCards = useMemo(() => {
    return cards.filter((c) => {
      const cardKind: CardType = c.cardType === 'spell' ? 'spell' : 'unit';
      if (cardTypeFilter !== 'ALL' && cardKind !== cardTypeFilter) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (elementFilter !== 'ALL' && c.element !== elementFilter) return false;
      if (
        searchQuery.trim() &&
        !`${c.name} ${c.effectText} ${c.spellSchool ?? ''}`.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [cards, cardTypeFilter, rarityFilter, elementFilter, searchQuery]);

{}

  const handleRegenCardArt = async (card: CardData) => {
    soundEngine.playClick();
    setRegenError(null);
    setRegenBusyKey(card.artKey);
    try {
      await onRegenerateArt(
        card.artKey,
        `Dark fantasy trading card portrait of ${card.name} (${card.element}), ${card.effectText}`
      );
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : 'Failed to regenerate art.');
    } finally {
      setRegenBusyKey(null);
    }
  };

  const handleRegenAssetArt = async (key: string, title: string) => {
    soundEngine.playClick();
    setRegenError(null);
    setRegenBusyKey(key);
    try {
      const prompt = AI_ART_PROMPTS[key]?.prompt || title;
      await onRegenerateArt(key, prompt);
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : `Failed to paint ${title}.`);
    } finally {
      setRegenBusyKey(null);
    }
  };

  const handleRegenAssetArtWithPrompt = async (key: string, prompt: string) => {
    soundEngine.playClick();
    setRegenError(null);
    setRegenBusyKey(key);
    try {
      await onRegenerateArt(key, prompt);
      if (key.startsWith('card-back-custom-') && !customCardBackKeys.includes(key)) {
        const updated = [...customCardBackKeys, key];
        setCustomCardBackKeys(updated);
        localStorage.setItem('saved_custom_card_back_keys', JSON.stringify(updated));
      }
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : 'Failed to paint asset art.');
    } finally {
      setRegenBusyKey(null);
    }
  };

  const handleApplyExtractAutoToSlot = async (
    slotKey: string,
    sourceUrl: string,
    label?: string
  ) => {
    if (!onUploadArtKey) return;
    soundEngine.playClick();
    setRegenError(null);
    setExtractAutoNotice(null);
    setExtractingAutoKey(slotKey);
    try {
      const extracted = await extractAutoSolidBackdropFromImageUrl(sourceUrl, {
        exteriorTolerance: 36,
        decontaminateEdges: true,
        maxDimension: 768,
      });
      await onUploadArtKey(slotKey, extracted.dataUrl);
      soundEngine.playCardOverlay();
      setExtractAutoNotice(
        `Extract Auto applied cleanly to ${label ?? slotKey} (${extracted.exteriorClearedPixels.toLocaleString()} bg px removed).`
      );
    } catch (err) {
      setRegenError(
        err instanceof Error ? err.message : 'Extract Auto failed on this image.'
      );
    } finally {
      setExtractingAutoKey(null);
    }
  };

  const handleExtractAutoAllStyles = async () => {
    if (!onUploadArtKey) return;
    soundEngine.playClick();
    setRegenError(null);
    setExtractAutoNotice(null);
    setExtractingAutoKey('all');
    try {
      setAutoExtractOnStyleApply(true);
      const cutoutTargets: Array<{ key: ArenaSlotKey; label: string }> = [
        { key: 'campaign-boss-skull', label: 'Boss Skull Medallion' },
        { key: 'campaign-stage-orb', label: 'Stage Emerald Orb' },
      ];
      if (
        selectedArenaSlot !== 'campaign-boss-skull' &&
        selectedArenaSlot !== 'campaign-stage-orb'
      ) {
        const activeMeta = ARENA_ART_ASSETS.find((a) => a.key === selectedArenaSlot);
        if (activeMeta) {
          cutoutTargets.push({ key: activeMeta.key, label: activeMeta.shortLabel });
        }
      }
      let totalCleared = 0;
      for (const item of cutoutTargets) {
        const assetMeta = ARENA_ART_ASSETS.find((a) => a.key === item.key);
        if (!assetMeta) continue;
        const src = cachedArtMap[item.key] || assetMeta.fallbackUrl;
        const extracted = await extractAutoSolidBackdropFromImageUrl(src, {
          exteriorTolerance: 36,
          decontaminateEdges: true,
          maxDimension: 768,
        });
        await onUploadArtKey(item.key, extracted.dataUrl);
        totalCleared += extracted.exteriorClearedPixels;
      }
      soundEngine.playCardOverlay();
      setExtractAutoNotice(
        `Extract Auto enabled across all styles & refreshed ${cutoutTargets.length} slots (${totalCleared.toLocaleString()} bg px stripped).`
      );
    } catch (err) {
      setRegenError(
        err instanceof Error ? err.message : 'Could not run Extract Auto All Styles.'
      );
    } finally {
      setExtractingAutoKey(null);
    }
  };

  const handleFileUpload = (key: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !onUploadArtKey) return;
    setRegenError(null);
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        try {
          const shouldAutoExtract =
            autoExtractOnStyleApply ||
            key === 'campaign-boss-skull' ||
            key === 'campaign-stage-orb';
          if (shouldAutoExtract) {
            const extracted = await extractAutoSolidBackdropFromImageUrl(reader.result, {
              exteriorTolerance: 36,
              decontaminateEdges: true,
              maxDimension: 768,
            });
            await onUploadArtKey(key, extracted.dataUrl);
            setExtractAutoNotice(`Uploaded & Extract Auto applied to ${key}.`);
          } else {
            await onUploadArtKey(key, reader.result);
          }
          soundEngine.playCardOverlay();
        } catch {
          setRegenError('Failed to save uploaded artwork.');
        }
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[#0d1016] text-[#f3ead8] flex flex-col">
      {/* Top Header Bar — sticky so Return button is always visible */}
      <div className="sticky top-0 z-40 border-b border-[#5b472f] bg-[#171311] px-4 sm:px-6 py-3 sm:py-4 flex flex-wrap items-center justify-between gap-3 sm:gap-4 shadow-[0_6px_20px_rgba(0,0,0,0.85)]">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onBack();
            }}
            className="btn-bronze-stone px-3.5 sm:px-4 py-2 rounded-md flex items-center gap-2 text-xs sm:text-sm font-display font-bold tracking-wider cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300" />
            RETURN
          </button>
          <div className="min-w-0">
            <h1 className="font-display text-lg sm:text-2xl font-bold tracking-wider text-[#f3cf88] truncate">
              CARDS LIBRARIES
            </h1>
            <p className="text-[11px] sm:text-xs text-[#b5a58d]">
              {cards.length} Total Cards ·{' '}
              {mainCategory === 'art-forge' && artForgeSubTab === 'card-forge'
                ? editingForgeCard
                  ? `Modifying ${editingForgeCard.name}`
                  : 'Card Forge & Creation Studio'
                : mainCategory === 'art-forge' && artForgeSubTab === 'abilities-animations'
                ? 'Action Studio — WebP & WebGL2 Transformation'
                : mainCategory === 'art-forge' && artForgeSubTab === 'movie'
                ? 'Movie Sheet-to-WebP Studio & 60fps Animation Tuning'
                : mainCategory === 'art-forge' && artForgeSubTab === 'combat-rules'
                ? 'Combat Rules & Turn Phases'
                : mainCategory === 'general' && generalSubTab === 'tutorial'
                ? 'Extract Z Masterclass, Card Anatomy & Battle VFX Tutorial Guide'
                : mainCategory === 'general' && generalSubTab === 'story-codex'
                ? 'Story & Extract Z Codex'
                : mainCategory === 'general' && generalSubTab === 'campaign-mode'
                ? 'Campaign Mode — Rules, Rewards, Actions & Upgrade Steps'
                : mainCategory === 'general' && generalSubTab === 'heroes'
                ? 'Heroes Upgrade — Circular Battlefield Frame & Hero Roster'
                : mainCategory === 'general' && generalSubTab === 'arena-art'
                ? 'Arena & Pile Artwork — Select Field Photo, Deck Art & Card Backs'
                : mainCategory === 'general' && generalSubTab === 'deleted'
                ? `Deleted Stuff Archive (${deletedItems.length})`
                : 'Battle Mode Archive & Collection'}
            </p>
          </div>
        </div>

        {/* Top 2 Main Category Tabs — Art & Arena Forge + General Archives */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setMainCategory('art-forge');
            }}
            className={`px-4 py-2 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all border ${
              mainCategory === 'art-forge'
                ? 'bg-gradient-to-b from-[#4a3620] to-[#241a10] border-amber-400 text-amber-200 shadow-[0_0_15px_rgba(251,191,36,0.4)]'
                : 'bg-[#181310] border-[#5a442e] text-[#a99a82] hover:border-[#8f6e43] hover:text-[#d6c4a8]'
            }`}
          >
            <Palette className="w-4 h-4 text-amber-300" />
            ART &amp; ARENA FORGE
          </button>

          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setMainCategory('general');
            }}
            className={`px-4 py-2 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all border ${
              mainCategory === 'general'
                ? 'bg-gradient-to-b from-[#4a3620] to-[#241a10] border-amber-400 text-amber-200 shadow-[0_0_15px_rgba(251,191,36,0.4)]'
                : 'bg-[#181310] border-[#5a442e] text-[#a99a82] hover:border-[#8f6e43] hover:text-[#d6c4a8]'
            }`}
          >
            <BookOpen className="w-4 h-4 text-amber-300" />
            GENERAL ARCHIVES
          </button>
        </div>
      </div>

      {/* Sub-Navigation Bar */}
      <div className="bg-[#120f0d] border-b border-[#433120] px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-2">
        {mainCategory === 'general' && (
          <>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGeneralSubTab('all');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                generalSubTab === 'all'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              ALL CARDS ({cards.length})
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGeneralSubTab('story-codex');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                generalSubTab === 'story-codex'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Scroll className="w-3.5 h-3.5 text-amber-300" />
              STORY &amp; EXTRACT Z CODEX
            </button>
            <button
              type="button"
              onClick={() => setGeneralSubTab('campaign-mode')}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                generalSubTab === 'campaign-mode'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-amber-300" />
              CAMPAIGN MODE
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGeneralSubTab('tutorial');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                generalSubTab === 'tutorial'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              TUTORIAL GUIDE
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGeneralSubTab('heroes');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                generalSubTab === 'heroes'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Crown className="w-3.5 h-3.5 text-amber-300" />
              HEROES
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGeneralSubTab('arena-art');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                generalSubTab === 'arena-art'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              ARENA &amp; PILE ARTWORK
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setGeneralSubTab('deleted');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                generalSubTab === 'deleted'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-300" />
              DELETED STUFF ({deletedItems.length})
            </button>
          </>
        )}

        {mainCategory === 'art-forge' && (
          <>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setArtForgeSubTab('abilities-animations');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                artForgeSubTab === 'abilities-animations'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              ACTION
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setArtForgeSubTab('card-forge');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                artForgeSubTab === 'card-forge'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Hammer className="w-3.5 h-3.5" />
              CARD FORGE
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setArtForgeSubTab('movie');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                artForgeSubTab === 'movie'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Film className="w-3.5 h-3.5 text-amber-300" />
              MOVIE
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setArtForgeSubTab('combat-rules');
              }}
              className={`px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all ${
                artForgeSubTab === 'combat-rules'
                  ? 'btn-bronze-gold text-amber-100 shadow'
                  : 'btn-bronze-stone text-[#cfc2ab]'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-emerald-300" />
              COMBAT RULES
            </button>
          </>
        )}
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* ================= GENERAL ARCHIVES → STORY & EXTRACT Z CODEX ================= */}
        {mainCategory === 'general' && generalSubTab === 'story-codex' && (
          <StoryAndExtractZCodex
            onNavigateToArtForge={(subTab) => {
              setMainCategory('art-forge');
              setArtForgeSubTab(subTab);
            }}
          />
        )}

        {/* ================= GENERAL ARCHIVES → CAMPAIGN MODE ================= */}
        {mainCategory === 'general' && generalSubTab === 'campaign-mode' && (
          <CampaignModeGuidePanel
            cards={cards}
            cachedArtMap={cachedArtMap}
            dialogueStore={campaignDialogues}
            onUpdateDialogueStore={onUpdateCampaignDialogues}
            stageOverrides={campaignStageOverrides}
            onUpdateStageOverrides={onUpdateCampaignStageOverrides}
            settings={settings}
            onUpdateSettings={onUpdateSettings}
            onOpenCampaign={onOpenCampaign}
            onOpenCampaignArt={() => {
              soundEngine.playClick();
              setGeneralSubTab('arena-art');
              setSelectedArenaSlot('campaign-top-banner');
            }}
          />
        )}

        {/* ================= GENERAL ARCHIVES → HEROES UPGRADE ================= */}
        {mainCategory === 'general' && generalSubTab === 'heroes' && (
          <LibraryHeroesPanel
            cards={cards}
            cachedArtMap={cachedArtMap}
            settings={settings}
            onUpdateSettings={(next) => onUpdateSettings?.(next)}
          />
        )}

        {/* ================= GENERAL ARCHIVES → TUTORIAL GUIDE ================= */}
        {mainCategory === 'general' && generalSubTab === 'tutorial' && tutorialCard && (
          <div className="space-y-8">
            {/* ================= EXTRACT Z INTERACTIVE MASTERCLASS ================= */}
            <TutorialExtractYShowcase
              cards={cards}
              cachedArtMap={cachedArtMap}
              onUpdateCard={onUpdateCard}
              onNavigateToArtForge={(subTab) => {
                setMainCategory('art-forge');
                setArtForgeSubTab(subTab);
              }}
            />

            <div className="fantasy-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <HelpCircle className="w-6 h-6 text-amber-300 shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-bold tracking-wider text-[#f5d28c]">
                    CARD ANATOMY &amp; STATS BENCHMARK REFERENCE
                  </h2>
                  <p className="text-sm text-[#c8b99f]">
                    Read-only guide: the Rarity gem at the bottom-center opens the effect readout,
                    and scrolling over field cards in Battle Mode switches ability slots. To
                    choose effects, use the <strong>ACTION</strong> tab; to build WebP, use{' '}
                    <strong>Movie Studio</strong>.
                  </p>
                </div>
              </div>

              <span className="px-3 py-1.5 rounded-md bg-[#181412] border border-[#7c613d] text-[11px] font-display font-bold tracking-wider text-amber-200 whitespace-nowrap">
                GUIDE ONLY · NO EDITING HERE
              </span>
            </div>

            <div className="fantasy-panel rounded-xl px-5 py-3.5 border border-sky-500/40 flex items-start gap-3">
              <Monitor className="w-5 h-5 text-sky-300 shrink-0 mt-0.5" />
              <p className="text-xs sm:text-sm text-[#d6e6f5] leading-relaxed">
                <strong>Built for computer — a big screen gives the best result.</strong> Use a
                laptop or desktop at full width: the ACTION and Movie Studio builders sit side
                by side and need the room. On a small/narrow window, panels stack and previews
                shrink, so maximize the window (or use fullscreen) before tuning effects.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-6">
                <div className="mb-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-md bg-[#181412] border border-[#7c613d] text-xs font-display font-bold tracking-wider text-amber-200">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  REFERENCE CARD · EFFECT OVERLAY SHOWN
                </div>

                <GameCard
                  card={tutorialCard}
                  cachedArtMap={cachedArtMap}
                  socketLayout="none"
                  showPowerLabel={getCardStyleSpec(tutorialCard.cardStyle).layout === 'crest-bar'}
                  effectOpen
                />

                <p className="mt-3 text-[11px] text-[#b8aa93] text-center max-w-xs leading-relaxed">
                  Fixed anatomy example (Terrabane LVL 1). Edit this card's abilities in the
                  ACTION tab — nothing here changes your cards.
                </p>
              </div>

              <div className="lg:col-span-7 space-y-6">
                <div className="fantasy-panel rounded-xl p-6">
                  <h3 className="font-display text-lg font-bold tracking-wider text-[#f5d28c] mb-4">
                    CARD ANATOMY BREAKDOWN
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-amber-300 mb-1">
                        1. TOP-LEFT · NAME &amp; TYPE
                      </div>
                      <p className="text-[#d6c9b2]">
                        Displays the Element Emblem, Card Name (<strong>{tutorialCard.name}</strong>), and Element/Type (<strong>{tutorialCard.element}</strong>).
                      </p>
                    </div>
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-sky-300 mb-1">
                        2. TOP-RIGHT · POWER (0–100)
                      </div>
                      <p className="text-[#d6c9b2]">
                        Overall power rating from 0 to 100 (currently <strong className="tabular-nums">{formatStatDisplay(tutorialCard.power)}</strong>), scaling ability potency across all 9 battlefield slots.
                      </p>
                    </div>
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-rose-300 mb-1">
                        3. BOTTOM · ATTACK &amp; HEALTH (0–1000)
                      </div>
                      <p className="text-[#d6c9b2]">
                        Attack (<strong className="tabular-nums">{formatStatDisplay(tutorialCard.attack)}</strong>) and Health (<strong className="tabular-nums">{formatStatDisplay(tutorialCard.health)}</strong>) determine combat trades and commander damage in Battle Mode.
                      </p>
                    </div>
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-purple-300 mb-1">
                        4. BATTLE WHEEL · RARITY GEM
                      </div>
                      <p className="text-[#d6c9b2]">
                        Hover field cards and scroll to rotate through up to 5 active Battle Wheel abilities, or click the Rarity gem to read the card effect overlay. Don’t want that button? Options → search “rarity” → <strong>Disable Rarity Effect Button</strong> turns it inert in hand, field, and every preview.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="fantasy-panel rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-lg font-bold tracking-wider text-[#f5d28c]">
                      BATTLE ABILITY WHEEL (5 SLOTS)
                    </h3>
                    <span className="font-mono-nums text-xs font-bold text-amber-200">
                      ACTIVE SLOTS ({tutorialWheelSlots.filter((s) => isWheelSlotActive(s)).length}/5)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    {tutorialWheelSlots.map((slot, idx) => {
                      const effectId = slot.effectId;
                      const active = isWheelSlotActive(slot) && effectId !== null;
                      const meta = active && effectId ? WHEEL_EFFECT_META[effectId] : null;
                      const resolvedValue =
                        active && effectId ? resolveSlotValue(slot, effectId) : 0;
                      return (
                        <div
                          key={`tutorial-slot-${idx}`}
                          className={`fantasy-inset rounded-lg p-3 flex flex-col items-center text-center gap-2 ${
                            active ? '' : 'opacity-50'
                          }`}
                        >
                          <div className="text-[10px] font-display font-bold tracking-wider text-[#9f8f76]">
                            SLOT {idx + 1}
                          </div>
                          {meta && effectId ? (
                            <>
                              <WheelEffectBadge effectId={effectId} size="sm" />
                              <div className="font-display text-xs font-bold text-[#f3ead8]">
                                {meta.label}
                              </div>
                              <div className="text-[11px] font-semibold text-amber-300">
                                {meta.formatShortDetail(resolvedValue)}
                              </div>
                              <p className="text-[11px] text-[#b8aa93] leading-snug">
                                {meta.formatEffectTextLine(resolvedValue) ||
                                  'Standard combat strike using the unit’s Attack rating.'}
                              </p>
                            </>
                          ) : (
                            <div className="py-4 text-[11px] text-[#8a7d6a]">
                              Empty Slot — skipped when scrolling in Battle Mode
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Preview sizes + display options (guide only — set them in Options) */}
                <div className="fantasy-panel rounded-xl p-6">
                  <h3 className="font-display text-lg font-bold tracking-wider text-[#f5d28c] mb-1">
                    PREVIEW SIZES &amp; DISPLAY OPTIONS
                  </h3>
                  <p className="text-xs text-[#c8b99f] mb-4">
                    The same card shows at three preview sizes. All timings/scales below live in{' '}
                    <strong>Options</strong> — use the new Options search (try “preview”, “hover”,
                    “subtitle”, “rarity”) to jump straight to them. Creating a new Extract Y
                    ability? Check it first in <strong>Card Forge → FIELD preview</strong> (frame
                    must stay identical — only the character moves) and in{' '}
                    <strong>ACTION Step 6</strong> on the field.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-sky-300 mb-1">
                        SMALL PREVIEW · HOVER SCALE
                      </div>
                      <p className="text-[#d6c9b2] text-xs leading-relaxed">
                        Simply <strong>hover</strong> a card and it scales up slightly in place
                        (Options: Small Hover Scale / Delay / Duration).
                      </p>
                    </div>
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-amber-300 mb-1">
                        NORMAL PREVIEW · LONG HOVER
                      </div>
                      <p className="text-[#d6c9b2] text-xs leading-relaxed">
                        Keep hovering <strong>longer</strong> (Hand/Field Preview Appear timers)
                        and the enlarged preview card appears beside the card.
                      </p>
                    </div>
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-rose-300 mb-1">
                        BIG PREVIEW · RIGHT-CLICK
                      </div>
                      <p className="text-[#d6c9b2] text-xs leading-relaxed">
                        <strong>Right-click</strong> any card for the biggest inspect view (Right-Click
                        Preview Scale; in battle it also shows the POWER label). Click/Esc closes it.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mt-3">
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-emerald-300 mb-1">
                        DISABLE SUBTITLE (HAND / FIELD)
                      </div>
                      <p className="text-[#d6c9b2] text-xs leading-relaxed">
                        Options → <strong>Card Text &amp; Effect Button</strong>: hide the subtitle text
                        (classification line + italic pill) on <strong>hand cards only</strong>,{' '}
                        <strong>field cards only</strong>, or both. Previews follow the hand/field
                        origin they came from — field cards never look identical to hand cards, and
                        neither is replaced by the animated WebP strike.
                      </p>
                    </div>
                    <div className="fantasy-inset rounded-lg p-3.5">
                      <div className="font-display text-xs font-bold text-purple-300 mb-1">
                        DISABLE RARITY EFFECT BUTTON
                      </div>
                      <p className="text-[#d6c9b2] text-xs leading-relaxed">
                        Options → <strong>Disable Rarity Effect Button</strong>: the rarity gem/crest
                        becomes inert and the effect overlay stays closed in <strong>all cases</strong> —
                        hand, field, small hover preview, normal long-hover preview, and big
                        right-click preview.
                      </p>
                    </div>
                  </div>
                </div>

                {/* ================= EXTRACT X, EXTRACT Y & APP INSTRUCTIONS ================= */}
                <div className="fantasy-panel rounded-xl p-6 space-y-6">
                  <div className="flex items-center gap-3 border-b border-[#5b472f]/50 pb-4">
                    <Sparkles className="w-6 h-6 text-amber-300 shrink-0" />
                    <div>
                      <h3 className="font-display text-lg font-bold tracking-wider text-[#f5d28c]">
                        APP INSTRUCTIONS, EXTRACT X &amp; EXTRACT Y PROTOCOLS
                      </h3>
                      <p className="text-xs text-[#c8b99f]">
                        Comprehensive operational guide for card forging, battle mechanics, character extraction (Extract X), and battlefield VFX extraction (Extract Y).
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="fantasy-inset rounded-lg p-4 space-y-3">
                      <h4 className="font-display text-sm font-bold text-amber-300 flex items-center gap-2">
                        <Hammer className="w-4 h-4" />
                        1. The Extract X Protocol &amp; New Character Creation
                      </h4>
                      <div className="rounded-md border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-xs text-amber-100 leading-relaxed">
                        <strong>Strict Rule:</strong> Never do Extract X without following every instruction below — <strong>always generate dedicated Lv 1–6 portraits immediately</strong> during the same build and never defer portraits to a later turn or substitute filtered clones.
                      </div>
                      <p className="text-xs text-[#d6c9b2] leading-relaxed">
                        <strong>Extract X means create a brand-new character:</strong> add one new character with 6 levels (Lv 1 through Lv 6), and every level gets everything — its own portrait, frame, crest button, power seal, stats, and sockets. Each Extract X update adds a batch of <strong>new characters</strong> (15 in the latest update). When an image attachment or character batch is provided under the name <strong>&quot;Extract X&quot;</strong> (or when requested to forge new evolution characters), the workflow executes every mandatory step in full:
                      </p>
                      <ul className="text-xs text-[#c8b99f] space-y-1.5 list-disc list-inside">
                        <li><strong>Always Generate Unique Lv 1–6 Portraits Immediately:</strong> Every character MUST receive dedicated, distinct artwork for EVERY level from Lv 1 through Lv 6 showing clear visual progression (apprentice/hatchling at Lv 1 &rarr; seasoned vanguard &rarr; champion &rarr; mythic sovereign apex at Lv 6). Always generate a 3&times;2 evolution sheet per character, slice all 6 cells cleanly into square Lv 1–6 portraits, register distinct portrait files in the art registry, and never reuse or tint-clone one base image across levels.</li>
                        <li><strong>Creative Varied Starting Power:</strong> Characters must NOT all start at the same flat Power. Each character receives a unique, lore-fitting starting Power and whole-integer stat curve based on archetype (e.g. 4 for rapid void reapers, 5 for agile hunters, 6 for shadow beasts, 7 for sirens, 9 for magma drakes, 10 for solar phoenixes, 11 for seraphs, 14 for fortress golems) with zero UI decimals.</li>
                        <li><strong>Complete 6-Tier Component Suite:</strong> Forges all 6 evolved frames (Lv 1–6) with distinct geometry and metallic gunmetal finishes, 6 center crest buttons with custom SVG emblems, 6 sculpted power seals, 1 custom card style, and 1 bespoke element medallion.</li>
                        <li><strong>Clean Seed Cards &amp; Full Presets:</strong> Creates all 6 progression seed cards with whole-integer stats and empty default effect descriptions (secondary elements unlock at Lv 5–6), wired into Load Forge Preset and Full Character Presets.</li>
                        <li><strong>Extract X Batch Standard:</strong> Every Extract X update adds a batch of new characters, each fully equipped with a custom 3&times;2 evolution sheet sliced into 6 unique level portraits. Latest batch (15 characters, 90 portraits): Bristleback (Ironhide War Boar), Noctua (Moonmoth Matriarch), Lokomar (Ironbound Steam Golem), Aerissa (Storm Harpy), Petriss (Stone Basilisk), Medusara (Petrifying Gorgon), Khimara (Triad Chimera), Alarion (Storm Pegasus), Vektis (Void Mantis), Prismal (Living Prism), Nix (Void Panther), Borin (Emberforge Dwarf), Aeliana (Thornwood Elf Ranger), Malachar (Hexblood Warlock), and Ignissa (Magma Elemental) — following the previous Nerion-to-Elkarion batch, the Kitsara-to-Gorokan batch, the Thalassor-to-Chelonar batch, the Morgatha/Kenjira batch, and the earlier 5-character batch (Tidemir, Zephyra, Gravehowl, Ironvow, Pyresoul), all under the same Extract X name.</li>
                      </ul>
                    </div>

                    <div className="fantasy-inset rounded-lg p-4 space-y-3 border border-amber-500/35">
                      <h4 className="font-display text-sm font-bold text-orange-300 flex items-center gap-2">
                        <Zap className="w-4 h-4" />
                        2. The Extract Y, Z, Z1 &amp; Z2 Protocol: 60fps WebP &amp; Breakout Studio
                      </h4>
                      <div className="rounded-md border border-orange-500/40 bg-orange-950/30 px-3 py-2 text-xs text-orange-100 leading-relaxed">
                        <strong>The Extract Z / Z1 / Z2 Standard:</strong> Builds on Extract Y&apos;s{' '}
                        <strong>60fps 24-bit Animated WebP, 6×1 RGBA Strips &amp; WebGL2 compositor</strong>{' '}
                        with static-frame extended breakouts, toggleable card scene locations, and Extract Z3 hold-to-charge Super Power.
                      </div>
                      <div className="space-y-2 text-xs text-[#d6c9b2] leading-relaxed">
                        <div className="font-display text-xs font-bold text-amber-200">
                          PERMANENT EXTRACT Z / Z1 / Z2 / Z3 RULES (SAVED IN APP GUIDE):
                        </div>
                        <ul className="text-xs text-[#c8b99f] space-y-2 list-none">
                          <li className="p-2 rounded bg-[#15110d] border border-[#4a3723]">
                            <strong className="text-amber-300 font-display">Step 1 — Speed-Accurate Action Channels &amp; Terrabane Progression:</strong>
                            <p className="mt-0.5 text-[#d6c9b2]">
                              Every card supports 3 independent channels with real click-triggered speed scaling:
                              <strong> (1) Summoning-to-Field</strong> (Terrabane Earth Vortex &amp; Malakor Caldera Eruption),
                              <strong> (2) Ability Activation</strong> (Draw 1 Card, Super Power, Upgrade Super Power), and
                              <strong> (3) Combat Strike</strong> across Terrabane&apos;s progression:
                              <strong> LVL 1 Sheet XXV</strong>, <strong>LVL 2 Extract Z Hammer Strike</strong>,{' '}
                              <strong>LVL 3 Extract Z1</strong>, <strong>LVL 4 Extract Z2</strong>, and{' '}
                              <strong>LVL 6 Extract Z2 + Extract Z3 Super Power</strong>.
                            </p>
                          </li>

                          <li className="p-2 rounded bg-[#15110d] border border-[#4a3723]">
                            <strong className="text-cyan-300 font-display">Step 2 — Extract Z1 Standard (Terrabane LVL 3 · Static Card):</strong>
                            <p className="mt-0.5 text-[#d6c9b2]">
                              <strong>Extract Z1 always keeps the card 100% static</strong> — zero card lunge,
                              zero tilt, and zero hover scale during the strike. Inside the stationary border, the
                              static portrait hides so <strong>only the character leaps far outside the frame</strong>{' '}
                              in 3D and drops cleanly back inside.
                            </p>
                          </li>

                          <li className="p-2 rounded bg-[#15110d] border border-[#4a3723]">
                            <strong className="text-orange-300 font-display">Step 3 — Extract Z2 &amp; Card Location ON / OFF (Terrabane LVL 4 &amp; LVL 6):</strong>
                            <p className="mt-0.5 text-[#d6c9b2]">
                              <strong>Extract Z2</strong> keeps the exact Z1 static-card extended character breakout
                              and adds a <strong>Card Location ON / OFF</strong> switch in{' '}
                              <strong>Action Studio (Step 4 &amp; Step 5)</strong>: turn Location{' '}
                              <strong>OFF</strong> for <strong>Character Only</strong>, or <strong>ON</strong>{' '}
                              to keep the character-removed volcanic/temple scene visible inside the
                              static card while the warrior leaps out.
                            </p>
                          </li>

                          <li className="p-2 rounded bg-[#15110d] border border-[#4a3723]">
                            <strong className="text-yellow-300 font-display">Step 4 — Extract Z3 Hold-to-Charge Super Power &amp; Upgrade +2s (Terrabane LVL 6):</strong>
                            <p className="mt-0.5 text-[#d6c9b2]">
                              <strong>Extract Z3</strong> pairs Extract Z2 with two special wheel abilities:{' '}
                              <strong>Super Power</strong> (hold Left-Click to channel transparent fiery boulders out of Terrabane&apos;s hand) and{' '}
                              <strong>Upgrade Super Power</strong> (+2s per cast). Start with a <strong>2s</strong> base hold cap (Tier 1 Small Rock Spread), upgrade to <strong>4s</strong> (Tier 2 Upgraded Rock Fire + Adjacent Splash), and upgrade again to <strong>6s</strong> (Tier 3 Full Super Power hitting All Enemies).
                            </p>
                          </li>

                          <li className="p-2 rounded bg-[#15110d] border border-[#4a3723]">
                            <strong className="text-amber-300 font-display">Step 5 — Lossless WebP Extract Engine, Movie Studio &amp; Deck Enable Test:</strong>
                            <p className="mt-0.5 text-[#d6c9b2]">
                              All built-in strips and loops run in native <strong>24-bit Lossless RGBA WebP</strong>.
                              In <strong>Action Studio</strong>, tune durations and presets; in <strong>Deck Edit</strong>, switch on{' '}
                              <strong>Enable Test</strong> to add any LVL 1–6 card directly to a deck before testing Extract Z, Z1, Z2, or Z3 in Battle Mode.
                            </p>
                          </li>
                        </ul>
                      </div>
                    </div>

                    <div className="fantasy-inset rounded-lg p-4 space-y-3 border border-emerald-500/35">
                      <h4 className="font-display text-sm font-bold text-emerald-300 flex items-center gap-2">
                        <Film className="w-4 h-4" />
                        3. Dark Fantasy Rules, Evolution Packs &amp; Smooth Graphics Format Standard
                      </h4>
                      <ul className="text-xs text-[#c8b99f] space-y-1.5 list-disc list-inside">
                        <li><strong>Realistic Dark Fantasy Only:</strong> Forged obsidian, bronze, and ember realism across every aura and rim highlight—never cartoon yellow circles, orbital rings, or old gradient templates.</li>
                        <li><strong>Top Banner Owns All Field Text:</strong> Never place text labels, evolution badges, or scrolled mode names on/under battlefield cards; the top battle banner displays all combat &amp; ability text cleanly.</li>
                        <li><strong>Calm At Rest · Subtle Prepare On Scroll:</strong> Cards never pulse continuously at rest; subtle rim glow appears only while actively scrolling the wheel. Rotating the wheel in studio previews locks outer page scrolling cleanly.</li>
                        <li><strong>In-Slot Transformation &amp; Evolution Packs:</strong> Adding LVL 1 to a deck packs LVL 2–6 automatically in the Evolution Reserve (enable <strong>Test Mode</strong> in Deck Edit whenever you want to place LVL 2–6 standalone for strike testing).</li>
                      </ul>

                      <div className="rounded-lg border border-[#4b3a25] bg-[#120e0b] overflow-x-auto">
                        <table className="w-full text-left text-[11px] text-[#d6c9b2]">
                          <thead className="bg-[#1b1510] text-amber-200 font-display">
                            <tr>
                              <th className="px-3 py-2 border-b border-[#3a2c1d]">Goal / Asset Type</th>
                              <th className="px-3 py-2 border-b border-[#3a2c1d]">Best Format</th>
                              <th className="px-3 py-2 border-b border-[#3a2c1d]">Why It Runs Smooth (Zero Lag)</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#2d2217]">
                            <tr>
                              <td className="px-3 py-2 font-semibold text-[#efe2ca]">Heavy monster &amp; attack scenes</td>
                              <td className="px-3 py-2 text-sky-300 font-semibold">Canvas / WebGL or short WebM/MP4</td>
                              <td className="px-3 py-2 text-[#b9a78e]">GPU/canvas compositing &amp; compact video compression avoid huge image sequences.</td>
                            </tr>
                            <tr>
                              <td className="px-3 py-2 font-semibold text-[#efe2ca]">2D poses, slashes &amp; spell loops</td>
                              <td className="px-3 py-2 text-emerald-300 font-semibold">Sprite Sheets (WebP/PNG) + Canvas</td>
                              <td className="px-3 py-2 text-[#b9a78e]">Packs all frames into one texture strip for instant 60fps variable-speed switching.</td>
                            </tr>
                            <tr>
                              <td className="px-3 py-2 font-semibold text-[#efe2ca]">Card frames, glow &amp; attack lunges</td>
                              <td className="px-3 py-2 text-amber-200 font-semibold">Static WebP/PNG + CSS 3D Transforms</td>
                              <td className="px-3 py-2 text-[#b9a78e]">Moves crisp high-res cards at 60fps without decoding animated bitmaps per card.</td>
                            </tr>
                            <tr>
                              <td className="px-3 py-2 font-semibold text-[#efe2ca]">Looping card VFX &amp; exports</td>
                              <td className="px-3 py-2 text-purple-300 font-semibold">Animated WebP (24-bit RGBA)</td>
                              <td className="px-3 py-2 text-[#b9a78e]">Full 24-bit color + smooth 8-bit alpha edges in compact files—zero dithering or palette banding.</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="fantasy-inset rounded-lg p-4 space-y-3">
                      <h4 className="font-display text-sm font-bold text-sky-300 flex items-center gap-2">
                        <Layers className="w-4 h-4" />
                        4. Card Forge &amp; ACTION Studio
                      </h4>
                      <p className="text-xs text-[#d6c9b2] leading-relaxed">
                        Customize 3D visual styles, scroll wheel rules, and Extract Z / Z1 / Z2 strikes inside <em>Art &amp; Arena Forge &rarr; ACTION</em>:
                      </p>
                      <ul className="text-xs text-[#c8b99f] space-y-1.5 list-disc list-inside">
                        <li><strong>Numbered 1–6 Flow (use a big computer screen):</strong> Step 1 choose character (remembered on restart) → Step 2 choose level → Step 3 choose wheel ability → Step 4 choose attack mode &amp; optional Card Location ON/OFF → Step 5 tune speed, smoothness, and Location scene → Step 6 play on the field preview.</li>
                        <li><strong>Movie Studio WebP Builder (always available):</strong> Slice any sheet → preview/export Animated WebP, WebP Strip or WebM → install on a card. Includes one-click presets for Extract Z, Z1, and Z2.</li>
                        <li><strong>5-Socket Scroll Wheel:</strong> Configure Slot 1 physical strikes and Slots 2–5 abilities (such as Terrabane Slot 2 Draw 1 Card and Slot 3 Transformation) with calibrated speed playback.</li>
                        <li><strong>Full Character Presets &amp; Card Forge:</strong> Craft or modify cards, browse portraits cleanly, and load or export Full Character Presets Lv 1–6.</li>
                      </ul>
                    </div>

                    <div className="fantasy-inset rounded-lg p-4 space-y-3">
                      <h4 className="font-display text-sm font-bold text-emerald-300 flex items-center gap-2">
                        <Shield className="w-4 h-4" />
                        5. Tactical Battle, Deck Edit Test Mode &amp; Cloud Save Sync
                      </h4>
                      <p className="text-xs text-[#d6c9b2] leading-relaxed">
                        Turn-based combat, multi-level deck tools, opponent customization, and cross-PC cloud saves:
                      </p>
                      <ul className="text-xs text-[#c8b99f] space-y-1.5 list-disc list-inside">
                        <li><strong>Player &amp; Enemy Armies + Enable Test:</strong> Switch between <em>Player Army</em> and <em>Enemy Army</em> inside Deck Edit, preview every LVL 1–6 card tier side by side, hide or enable specific levels, and toggle <strong>Enable Test</strong> to drop any level directly into your deck for immediate battle testing.</li>
                        <li><strong>Auto Cloud Save Sync (No More Manual Exports):</strong> Sign in with Google inside Options (or on the Main Menu) to automatically sync your cards, decks, settings, and presets across PCs.</li>
                        <li><strong>3-Tier Card Previews &amp; Full Stage Auto-Fit:</strong> Hover or right-click cards to inspect, and play in Fullscreen or Full Stage with automatic viewport scaling and expanded Options panels.</li>
                      </ul>
                    </div>
                  </div>

                  {/* Monster Leveling & Average Card Power Benchmark Table (Lv 1–6) */}
                  <div className="fantasy-inset rounded-lg p-4 space-y-3 border border-[#5b472f]/60">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-display text-sm font-bold text-amber-200 tracking-wider">
                          5. MONSTER LEVELING &amp; AVERAGE POWER BENCHMARK (LV 1–6)
                        </h4>
                        <p className="text-xs text-[#c8b99f] mt-0.5">
                          Example of how a monster levels up from Lv 1 to Lv 6 and the average card Attack, Health, and Power curve across all monsters in Abyssal Legends.
                        </p>
                      </div>
                      <span className="text-[10px] font-display font-bold tracking-wider px-2.5 py-1 rounded border border-amber-500/40 bg-[#1c1610] text-amber-200">
                        AVERAGE MONSTER CURVE
                      </span>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-[#3e3123] bg-[#0e0c0a]">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-[#34291d] text-[#a9987e] font-display tracking-wider text-[11px]">
                            <th className="py-2.5 px-3">Level</th>
                            <th className="py-2.5 px-3">Attack (Gain)</th>
                            <th className="py-2.5 px-3">Health (Gain)</th>
                            <th className="py-2.5 px-3">Power (Gain)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#241c14] font-mono-nums">
                          {computeEvolutionStatProgression().map((row) => (
                            <tr
                              key={`tutorial-benchmark-lv${row.level}`}
                              className="hover:bg-[#19140f] transition-colors text-[#f3ead8]"
                            >
                              <td className="py-2 px-3 font-display font-bold text-amber-200">
                                Lv {row.level}
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span className="font-bold">{formatStatDisplay(row.attack)}</span>{' '}
                                <span className="italic text-[#a69882]">
                                  ({row.level === 1 ? 'base' : `+${formatStatDisplay(row.attackGain)}`})
                                </span>
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span className="font-bold">{formatStatDisplay(row.health)}</span>{' '}
                                <span className="italic text-[#a69882]">
                                  ({row.level === 1 ? 'base' : `+${formatStatDisplay(row.healthGain)}`})
                                </span>
                              </td>
                              <td className="py-2 px-3 whitespace-nowrap">
                                <span className="font-bold">{formatStatDisplay(row.power)}</span>{' '}
                                <span className="italic text-[#a69882]">
                                  ({row.level === 1 ? 'base' : `+${formatStatDisplay(row.powerGain)}`})
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {mainCategory === 'general' && generalSubTab === 'all' && (
          <div className="space-y-6">
            <div className="fantasy-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="relative flex-1 min-w-[240px]">
                <Search className="w-4 h-4 text-[#a9987e] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search cards by name or effect..."
                  aria-label="Search cards"
                  className="w-full fantasy-inset rounded-lg pl-9 pr-3 py-2 text-sm text-[#f3ead8] placeholder-[#827460] focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div
                  role="group"
                  aria-label="Filter by card type"
                  className="inline-flex rounded-lg overflow-hidden border border-[#5b472f] bg-[#120f0d]"
                >
                  {(
                    [
                      ['ALL', 'ALL'],
                      ['unit', 'UNITS'],
                      ['spell', 'SPELLS'],
                    ] as const
                  ).map(([val, label], i) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCardTypeFilter(val);
                      }}
                      className={`px-3 py-2 text-xs font-display font-bold tracking-wider cursor-pointer transition-colors ${
                        i > 0 ? 'border-l border-[#5b472f]' : ''
                      } ${
                        cardTypeFilter === val
                          ? val === 'spell'
                            ? 'bg-emerald-500/85 text-[#061812]'
                            : 'bg-amber-400 text-[#1d1408]'
                          : 'text-[#cbb89a] hover:text-amber-200'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <select
                  value={rarityFilter}
                  onChange={(e) => setRarityFilter(e.target.value as 'ALL' | RarityTier)}
                  aria-label="Filter by rarity"
                  className="fantasy-inset rounded-lg px-3 py-2 text-sm text-[#f3ead8]"
                >
                  <option value="ALL" className="bg-[#181412]">All Rarities</option>
                  <option value="COMMON" className="bg-[#181412]">Common</option>
                  <option value="UNCOMMON" className="bg-[#181412]">Uncommon</option>
                  <option value="RARE" className="bg-[#181412]">Rare</option>
                  <option value="EPIC" className="bg-[#181412]">Epic</option>
                  <option value="LEGENDARY" className="bg-[#181412]">Legendary</option>
                </select>

                <select
                  value={elementFilter}
                  onChange={(e) => setElementFilter(e.target.value as 'ALL' | ElementType)}
                  aria-label="Filter by element"
                  className="fantasy-inset rounded-lg px-3 py-2 text-sm text-[#f3ead8]"
                >
                  <option value="ALL" className="bg-[#181412]">All Elements</option>
                  <option value="DARK" className="bg-[#181412]">Dark</option>
                  <option value="POISON / DARK" className="bg-[#181412]">Poison / Dark</option>
                  <option value="FIRE" className="bg-[#181412]">Fire</option>
                  <option value="LIGHT" className="bg-[#181412]">Light</option>
                  <option value="LIGHTNING" className="bg-[#181412]">Lightning</option>
                  <option value="FROST" className="bg-[#181412]">Frost</option>
                  <option value="EARTH" className="bg-[#181412]">Earth</option>
                </select>
              </div>
            </div>

            {filteredCards.length === 0 ? (
              <div className="fantasy-panel rounded-xl p-12 text-center">
                <p className="font-display text-lg text-[#d8c8ae]">
                  No cards match your current filters.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 justify-items-center">
                {filteredCards.map((card) => (
                  <div key={card.id} className="flex flex-col items-center gap-2.5">
                    <GameCard
                      card={card}
                      cachedArtMap={cachedArtMap}
                      compact
                      socketLayout="none"
                      showPowerLabel={getCardStyleSpec(card.cardStyle).layout === 'crest-bar'}
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setEditingForgeCardId(card.id);
                          setMainCategory('art-forge');
                          setArtForgeSubTab('card-forge');
                        }}
                        className="btn-bronze-stone px-3 py-1 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5 text-amber-300" />
                        Modify
                      </button>
                      {onDeleteCustomCard && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            if (editingForgeCardId === card.id) {
                              setEditingForgeCardId(null);
                            }
                            onDeleteCustomCard(card.id);
                          }}
                          aria-label={`Delete card ${card.name}`}
                          className="btn-bronze-crimson px-2.5 py-1 rounded text-xs flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================= GENERAL ARCHIVES → DELETED STUFF ================= */}
        {mainCategory === 'general' && generalSubTab === 'deleted' && (
          <div className="space-y-6">
            <div className="fantasy-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Trash2 className="w-6 h-6 text-rose-300 shrink-0" />
                <div>
                  <h2 className="font-display text-lg font-bold tracking-wider text-[#f5d28c]">
                    DELETED STUFF ARCHIVE
                  </h2>
                  <p className="text-sm text-[#c8b99f]">
                    Everything deleted via a Delete button across the game is preserved here. Click Restore on any item to bring it back.
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded border border-[#5b472f] bg-[#16120f] font-display text-xs font-bold tracking-wider text-amber-200">
                {deletedItems.length} {deletedItems.length === 1 ? 'ITEM' : 'ITEMS'}
              </span>
            </div>

            {deletedItems.length === 0 ? (
              <div className="fantasy-panel rounded-xl p-12 text-center space-y-2">
                <p className="font-display text-lg text-[#d8c8ae]">
                  No deleted items in the archive.
                </p>
                <p className="text-xs text-[#9b8c76]">
                  Deleted forged cards, forge presets, and removed card or battlefield effects will appear here with a Restore button.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 justify-items-center">
                {deletedItems.map((item) => {
                  const deletedLabel = new Date(item.deletedAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  });

                  if (item.kind === 'card') {
                    return (
                      <div key={item.id} className="flex flex-col items-center gap-2.5">
                        <GameCard
                          card={item.card}
                          cachedArtMap={cachedArtMap}
                          compact
                          socketLayout="none"
                          showPowerLabel={
                            getCardStyleSpec(item.card.cardStyle).layout === 'crest-bar'
                          }
                        />
                        <div className="text-[10.5px] font-display tracking-wider text-[#b5a58d] text-center">
                          CARD · Deleted {deletedLabel}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playCardOverlay();
                            onRestoreDeletedItem?.(item.id);
                          }}
                          className="btn-bronze-gold px-4 py-1.5 rounded text-xs font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Restore
                        </button>
                      </div>
                    );
                  }

                  if (item.kind === 'effect') {
                    const cardCount = item.cardSnapshots?.length ?? 0;
                    const vfxCount = item.battlefieldVfxSnapshot
                      ? Object.values(item.battlefieldVfxSnapshot).filter((s) => s.enabled).length
                      : 0;
                    const scopeLabel =
                      item.scope === 'all-effects'
                        ? 'ALL EFFECTS'
                        : item.scope === 'wheel-slot'
                          ? 'WHEEL EFFECT'
                          : 'CARD EFFECTS';
                    return (
                      <div
                        key={item.id}
                        className="fantasy-panel rounded-xl p-4 w-full max-w-[270px] flex flex-col justify-between gap-3 border border-rose-500/40"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded border border-rose-500/40 bg-rose-950/60 text-[10px] font-display font-bold tracking-wider text-rose-200">
                              {scopeLabel}
                            </span>
                            <span className="text-[10px] text-[#9b8c76]">{deletedLabel}</span>
                          </div>
                          <h3 className="font-display text-base font-bold tracking-wider text-[#f3cf88] truncate">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[#cbb89a] leading-relaxed">
                            {item.summary}
                          </p>
                          <div className="fantasy-inset rounded-lg p-2.5 text-xs text-[#cbb89a] space-y-1">
                            <div className="flex justify-between">
                              <span>Card Snapshots</span>
                              <span className="font-mono-nums text-amber-200 font-bold">
                                {cardCount}
                              </span>
                            </div>
                            <div className="flex justify-between">
                              <span>Battlefield VFX</span>
                              <span className="font-mono-nums text-[#efe2c8]">
                                {item.battlefieldVfxSnapshot ? `${vfxCount}/6 active` : 'Unchanged'}
                              </span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playCardOverlay();
                            onRestoreDeletedItem?.(item.id);
                          }}
                          className="w-full btn-bronze-gold px-4 py-2 rounded text-xs font-display font-bold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Restore
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={item.id}
                      className="fantasy-panel rounded-xl p-4 w-full max-w-[270px] flex flex-col justify-between gap-3 border border-[#6e5635]"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded border border-amber-500/40 bg-amber-950/50 text-[10px] font-display font-bold tracking-wider text-amber-200">
                            FORGE PRESET
                          </span>
                          <span className="text-[10px] text-[#9b8c76]">{deletedLabel}</span>
                        </div>
                        <h3 className="font-display text-base font-bold tracking-wider text-[#f3cf88] truncate">
                          {item.preset.name}
                        </h3>
                        <div className="fantasy-inset rounded-lg p-2.5 text-xs text-[#cbb89a] space-y-1">
                          <div className="flex justify-between">
                            <span>Power / ATK / HP</span>
                            <span className="font-mono-nums text-amber-200 font-bold">
                              P{item.preset.power} · {item.preset.attack}/{item.preset.health}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Card Size</span>
                            <span className="font-mono-nums text-[#efe2c8]">
                              {item.preset.cardWidth}×{item.preset.cardHeight}%
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Style / Frame</span>
                            <span className="text-[#efe2c8] uppercase">
                              {item.preset.cardFrame}
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playCardOverlay();
                          onRestoreDeletedItem?.(item.id);
                        }}
                        className="w-full btn-bronze-gold px-4 py-2 rounded text-xs font-display font-bold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Restore
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= GENERAL ARCHIVES → ARENA & PILE ARTWORK ================= */}
        {mainCategory === 'general' && generalSubTab === 'arena-art' && (() => {
          const activeSlotAsset =
            ARENA_ART_ASSETS.find((a) => a.key === selectedArenaSlot) ?? ARENA_ART_ASSETS[0];
          const activeResolvedSrc =
            cachedArtMap[activeSlotAsset.key] || activeSlotAsset.fallbackUrl;
          const activeIsCustom = Boolean(cachedArtMap[activeSlotAsset.key]);
          const matchingPresets = ARENA_FIELD_AND_PILE_PRESETS.filter((preset) =>
            preset.targetKeys.includes(activeSlotAsset.key)
          );

          return (
            <div className="space-y-6">
              <div className="fantasy-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg font-bold tracking-wider text-[#f5d28c]">
                    ARENA, CAMPAIGN MAP, TOP BANNER &amp; PILE CUSTOMIZER
                  </h2>
                  <p className="text-sm text-[#c8b99f]">
                    Modify Campaign Top Banner, Campaign World Map, Stage 1 Creature, Boss Medallion, Stage Orb, Field Photo, Deck Art, or Card Backs — with Extract Auto across all styles.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#5f492e] bg-[#120e0b] text-xs font-semibold text-[#e6d7bd] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={autoExtractOnStyleApply}
                      onChange={(e) => setAutoExtractOnStyleApply(e.target.checked)}
                      className="accent-amber-400 w-3.5 h-3.5"
                    />
                    Auto-Extract All Styles on Apply
                  </label>
                  {onUploadArtKey && (
                    <button
                      type="button"
                      disabled={extractingAutoKey !== null}
                      onClick={() => void handleExtractAutoAllStyles()}
                      className="btn-bronze-gold px-3.5 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      {extractingAutoKey === 'all'
                        ? 'Extracting All...'
                        : 'Extract Auto All Styles'}
                    </button>
                  )}
                </div>
                {(regenError || extractAutoNotice) && (
                  <p
                    className={`w-full text-xs font-semibold ${
                      regenError ? 'text-rose-300' : 'text-emerald-300'
                    }`}
                  >
                    {regenError || extractAutoNotice}
                  </p>
                )}
              </div>

              {/* Interactive Target Selector + Active Swatch Editor */}
              <div className="fantasy-panel rounded-xl p-5 space-y-5 border border-amber-500/35">
                <div className="space-y-2">
                  <div className="font-display text-xs font-bold tracking-wider text-[#cbb89a]">
                    1. SELECT WHAT TO CHANGE (CAMPAIGN BANNER / MAP / ARENA / DECKS)
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {ARENA_ART_ASSETS.map((asset) => {
                      const isSelected = asset.key === selectedArenaSlot;
                      return (
                        <button
                          key={`selector-${asset.key}`}
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setSelectedArenaSlot(asset.key);
                          }}
                          className={`px-3.5 py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer border transition-all ${
                            isSelected
                              ? 'bg-[#362614] border-amber-400 text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                              : 'bg-[#120f0c] border-[#4b3a26] text-[#bfb097] hover:border-amber-500/60 hover:text-amber-100'
                          }`}
                        >
                          {asset.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pt-2 border-t border-[#4a3926]/60">
                  {/* Left: Active Preview */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display text-sm font-bold text-[#f5cf87]">
                          {activeSlotAsset.title}
                        </div>
                        <div className="text-xs text-[#b5a58d]">
                          {activeSlotAsset.subtitle}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold border ${
                          activeIsCustom
                            ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                            : 'bg-[#1a1612] text-[#b9a78e] border-[#5f4a2e]'
                        }`}
                      >
                        {activeIsCustom ? 'Custom Active' : 'Bundled Default'}
                      </span>
                    </div>

                    <div className="flex items-center justify-center rounded-xl bg-[#090b10] border border-[#4a3a26] p-4 min-h-[210px]">
                      <div
                        className={`relative overflow-hidden rounded-lg border-2 border-amber-400/70 shadow-[0_12px_28px_rgba(0,0,0,0.85)] ${activeSlotAsset.frameAspect}`}
                      >
                        <img
                          src={activeResolvedSrc}
                          alt={activeSlotAsset.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={regenBusyKey === activeSlotAsset.key}
                        onClick={() => {
                          soundEngine.playClick();
                          setModifyingAsset({
                            key: activeSlotAsset.key,
                            title: activeSlotAsset.title,
                            prompt:
                              AI_ART_PROMPTS[activeSlotAsset.key]?.prompt ||
                              activeSlotAsset.subtitle,
                          });
                        }}
                        className="flex-1 btn-bronze-gold px-3 py-2 rounded font-display text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {regenBusyKey === activeSlotAsset.key ? 'Painting AI...' : 'AI Paint Custom'}
                      </button>

                      {onUploadArtKey && (
                        <button
                          type="button"
                          disabled={extractingAutoKey !== null}
                          onClick={() =>
                            void handleApplyExtractAutoToSlot(
                              activeSlotAsset.key,
                              activeResolvedSrc,
                              activeSlotAsset.shortLabel
                            )
                          }
                          className="btn-bronze-stone px-3 py-2 rounded font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Wand2 className="w-3.5 h-3.5 text-cyan-300" />
                          {extractingAutoKey === activeSlotAsset.key
                            ? 'Extracting...'
                            : 'Extract Auto'}
                        </button>
                      )}

                      {onUploadArtKey && (
                        <label className="btn-bronze-stone px-3 py-2 rounded font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-amber-300" />
                          Upload Photo
                          <input
                            type="file"
                            accept="image/*"
                            aria-label={`Upload photo for ${activeSlotAsset.title}`}
                            onChange={(e) => handleFileUpload(activeSlotAsset.key, e)}
                            className="sr-only"
                          />
                        </label>
                      )}

                      {activeIsCustom && onResetArtKey && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            void onResetArtKey(activeSlotAsset.key);
                          }}
                          className="btn-bronze-crimson px-3 py-2 rounded text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Reset
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right: Selectable Artwork Swatches for This Slot */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="font-display text-xs font-bold tracking-wider text-[#cbb89a]">
                        2. PICK A PRESET ARTWORK FOR {activeSlotAsset.shortLabel.toUpperCase()}
                      </div>
                      <span className="text-[11px] text-[#9b8d77]">
                        Click a card to equip, or click Extract Auto to strip solid background
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {matchingPresets.map((preset) => {
                        const isCurrentlyEquipped = activeResolvedSrc === preset.url;
                        const shouldAutoExtractThis =
                          autoExtractOnStyleApply ||
                          Boolean(preset.extractAutoCutout && !preset.url.includes('_clean.png'));
                        return (
                          <div
                            key={`${activeSlotAsset.key}-${preset.id}`}
                            className={`rounded-xl border p-2.5 flex flex-col gap-2 transition-all ${
                              isCurrentlyEquipped
                                ? 'bg-[#2a2013] border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.22)]'
                                : 'bg-[#110e0c] border-[#4b3a26] hover:border-amber-500/70'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={async () => {
                                soundEngine.playClick();
                                if (shouldAutoExtractThis && onUploadArtKey) {
                                  await handleApplyExtractAutoToSlot(
                                    activeSlotAsset.key,
                                    preset.url,
                                    `${activeSlotAsset.shortLabel} (${preset.label})`
                                  );
                                } else if (
                                  preset.url === activeSlotAsset.fallbackUrl &&
                                  onResetArtKey
                                ) {
                                  await onResetArtKey(activeSlotAsset.key);
                                } else {
                                  await onAssignArtKey?.(activeSlotAsset.key, preset.url);
                                }
                              }}
                              className="w-full text-left flex items-center gap-3 cursor-pointer"
                            >
                              <div className="w-16 h-16 rounded-lg overflow-hidden border border-[#6e5332] bg-[#090b10] shrink-0">
                                <img
                                  src={preset.url}
                                  alt={preset.label}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-display text-xs font-bold text-[#f3ead8] truncate">
                                    {preset.label}
                                  </span>
                                  {isCurrentlyEquipped && (
                                    <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                                  )}
                                </div>
                                <p className="text-[11px] text-[#b5a58d] line-clamp-2 mt-0.5">
                                  {preset.description}
                                </p>
                              </div>
                            </button>

                            {onUploadArtKey && (
                              <div className="flex items-center justify-end gap-2 pt-1 border-t border-[#3b2d1d]/60">
                                <button
                                  type="button"
                                  disabled={extractingAutoKey !== null}
                                  onClick={() =>
                                    void handleApplyExtractAutoToSlot(
                                      activeSlotAsset.key,
                                      preset.url,
                                      `${activeSlotAsset.shortLabel} (${preset.label})`
                                    )
                                  }
                                  className="px-2.5 py-1 rounded bg-[#152126] hover:bg-[#1d323a] border border-cyan-500/45 text-[10px] font-display font-bold tracking-wider text-cyan-200 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  <Wand2 className="w-3 h-3" />
                                  Extract Auto &amp; Apply
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* All Arena & Pile Slots Overview Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {ARENA_ART_ASSETS.map((asset) => {
                  const isCustomCached = Boolean(cachedArtMap[asset.key]);
                  const resolvedSrc = cachedArtMap[asset.key] || asset.fallbackUrl;
                  const isBusy = regenBusyKey === asset.key;
                  const isFocused = selectedArenaSlot === asset.key;

                  return (
                    <div
                      key={asset.key}
                      onClick={() => setSelectedArenaSlot(asset.key)}
                      className={`fantasy-panel rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all ${
                        isFocused ? 'ring-2 ring-amber-400/75' : 'hover:border-amber-500/60'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-display text-base font-bold tracking-wider text-[#f3cf88]">
                              {asset.title}
                            </h3>
                            <p className="text-xs text-[#b5a58d]">{asset.subtitle}</p>
                          </div>
                          <span
                            className={`shrink-0 px-2 py-0.5 rounded text-[10px] font-bold border ${
                              isCustomCached
                                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40'
                                : 'bg-[#1a1612] text-[#b9a78e] border-[#5f4a2e]'
                            }`}
                          >
                            {isCustomCached ? 'Cached Custom' : 'Bundled'}
                          </span>
                        </div>

                        <div className="flex items-center justify-center rounded-lg bg-[#090b10] border border-[#4a3a26] p-3 min-h-[190px]">
                          <div
                            className={`relative overflow-hidden rounded-lg border-2 border-[#7b603b] shadow-[0_12px_26px_rgba(0,0,0,0.8)] ${asset.frameAspect}`}
                          >
                            <img
                              src={resolvedSrc}
                              alt={asset.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={(e) => {
                            e.stopPropagation();
                            soundEngine.playClick();
                            if (asset.key === 'card-back' || asset.key === 'card-back-enemy') {
                              setAssigningCardBack({
                                key: asset.key,
                                title: asset.title,
                                src: resolvedSrc,
                              });
                            } else {
                              setModifyingAsset({
                                key: asset.key,
                                title: asset.title,
                                prompt: AI_ART_PROMPTS[asset.key]?.prompt || asset.subtitle,
                              });
                            }
                          }}
                          className="flex-1 min-w-[130px] btn-bronze-gold px-3 py-2 rounded font-display text-xs font-bold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          {isBusy
                            ? 'Painting AI...'
                            : asset.key === 'card-back' || asset.key === 'card-back-enemy'
                            ? 'Assign / Modify'
                            : 'Modify Artwork'}
                        </button>

                        {onUploadArtKey && (
                          <label
                            onClick={(e) => e.stopPropagation()}
                            className="btn-bronze-stone px-3 py-2 rounded font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
                          >
                            <Upload className="w-3.5 h-3.5 text-amber-300" />
                            Upload
                            <input
                              type="file"
                              accept="image/*"
                              aria-label={`Upload custom art for ${asset.title}`}
                              onChange={(e) => handleFileUpload(asset.key, e)}
                              className="sr-only"
                            />
                          </label>
                        )}

                        {isCustomCached && onResetArtKey && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              soundEngine.playClick();
                              void onResetArtKey(asset.key);
                            }}
                            aria-label={`Reset ${asset.title} art to default`}
                            className="btn-bronze-crimson px-2.5 py-2 rounded text-xs font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Reset
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ================= ART & ARENA FORGE -> UNIFIED ABILITIES & ANIMATIONS STUDIO ================= */}
        {mainCategory === 'art-forge' && artForgeSubTab === 'abilities-animations' && (
          <LibraryAbilitiesAnimationsStudio
            cards={cards}
            cachedArtMap={cachedArtMap}
            onUpdateCard={onUpdateCard}
            onReplaceAllCards={onReplaceAllCards}
            onArchiveDeletedEffects={onArchiveDeletedEffects}
            targetImpacts={targetImpactsProp}
            onUpdateTargetImpacts={onUpdateTargetImpacts}
            externalPresetsSyncKey={externalPresetsSyncKey}
            onPresetsChanged={onPresetsChanged}
            onPlayWithCard={onPlayWithCard}
          />
        )}

        {mainCategory === 'art-forge' && artForgeSubTab === 'card-forge' && (
          <LibraryCardForgePanel
            allCards={cards}
            cachedArtMap={cachedArtMap}
            editingCard={editingForgeCard}
            onSaveCard={onSaveCard}
            onUpdateCard={onUpdateCard}
            onDeleteCard={onDeleteCustomCard}
            onEditCardById={(cardId) => setEditingForgeCardId(cardId)}
            onCancelEdit={() => setEditingForgeCardId(null)}
            onDeletePresetToArchive={onArchiveDeletedPreset}
            onDeleteEffectsToArchive={onArchiveDeletedEffects}
            presetsSyncKey={deletedItems.length + externalPresetsSyncKey}
            onAddToBattleDeck={onAddToBattleDeck}
            onMoveToStage={onMoveToStage}
            equippedBattleDeckName={equippedBattleDeckName}
            equippedBattleDeckCount={equippedBattleDeckCount}
            onViewAllCards={() => {
              setMainCategory('general');
              setGeneralSubTab('all');
            }}
          />
        )}

        {mainCategory === 'art-forge' && artForgeSubTab === 'movie' && (
          <LibraryMovieStudio
            cards={cards}
            cachedArtMap={cachedArtMap}
            onUpdateCard={onUpdateCard}
          />
        )}

        {mainCategory === 'art-forge' && artForgeSubTab === 'combat-rules' && (
          <div className="space-y-6">
            <div className="fantasy-panel rounded-xl p-6 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold tracking-wider text-[#f5d28c] mb-1.5">
                  COMBAT RULES &amp; TURN PHASES
                </h2>
                <p className="text-sm text-[#c8b99f]">
                  Master magnetic summoning, 5-slot scroll-wheel casting, and evolution transformations to outmaneuver the AI opponent.
                </p>
              </div>
              <div className="fantasy-inset rounded-lg p-5 space-y-2 border border-amber-400/50 bg-amber-950/20">
                <div className="font-display text-xs font-bold tracking-wider text-amber-300">
                  HERO GUARD RULE (MONSTERS FIRST)
                </div>
                <p className="text-xs text-[#efe3c8] leading-relaxed">
                  <strong>You cannot attack the opposing Hero until you destroy all monsters on the opposing side&apos;s field.</strong>{' '}
                  This rule applies equally to both sides — your Hero is guarded while any monster on your field is alive, and the opponent&apos;s Hero is guarded while any monster on the opponent&apos;s field is alive. The Enemy AI strictly targets your monsters until your field is cleared of monsters.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="fantasy-inset rounded-lg p-5 space-y-3">
                  <div className="font-display text-xs font-bold tracking-wider text-amber-300">
                    TURN FLOW &amp; COMBAT PHASES
                  </div>
                  <ol className="list-decimal list-inside text-xs text-[#d6c9b2] space-y-2">
                    <li><strong>Turn Start &amp; Draw:</strong> Draw cards from your deck, refresh unit turn-survival counters, and resolve status ticks.</li>
                    <li><strong>Fast Magnetic Summon:</strong> Drag any hand card over your side of the board — the nearest open slot illuminates and locks cleanly without pixel-hunting.</li>
                    <li><strong>Scroll &rarr; Click Combat &amp; Abilities:</strong> Scroll over deployed cards to choose Slot 1 Strike or Slots 2–5 abilities (Draw, +20% ATK Fury, Burn, Shield, or Transform), then click to cast.</li>
                    <li><strong>End Turn &amp; AI Response:</strong> Pass the turn to the Enemy Army commander, who executes summons, abilities, and strikes automatically.</li>
                  </ol>
                </div>
                <div className="fantasy-inset rounded-lg p-5 space-y-3">
                  <div className="font-display text-xs font-bold tracking-wider text-sky-300">
                    EVOLUTION TRANSFORMATIONS &amp; PRESETS
                  </div>
                  <ul className="list-disc list-inside text-xs text-[#d6c9b2] space-y-2">
                    <li><strong>Linked Evolution Packs:</strong> Equipping any LVL 1 hero automatically reserves its LVL 2–6 tiers for mid-battle transformation (e.g. Terrabane LVL 1 &rarr; LVL 2 after surviving 2 turns).</li>
                    <li><strong>Hollow WebGL2 + WebP Transform:</strong> Units evolve directly inside their slot with perimeter ember plasma and clear center art.</li>
                    <li><strong>Auto-Saved Presets:</strong> Modifications to card abilities or Extract Y channels are auto-saved as recallable Character Ability Presets and synced to Cloud.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {modifyingAsset && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-[560px] fantasy-panel rounded-xl p-6 text-[#f3ead8]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[#f5cf87] flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-amber-400" />
                MODIFY ARTWORK: {modifyingAsset.title}
              </h3>
              <button
                type="button"
                onClick={() => setModifyingAsset(null)}
                className="w-7 h-7 rounded bg-[#99382f] text-white flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
            <p className="text-xs text-[#cbb89a] mb-4">
              Edit the AI generation prompt/description for this asset below. When you click Regenerate with AI, it will paint a new dark-fantasy illustration and auto-update across the battlefield.
            </p>
            <div className="space-y-3 mb-5">
              <label className="block text-xs font-display font-bold text-amber-200 uppercase tracking-wider">
                AI Illustration Prompt
              </label>
              <textarea
                value={modifyingAsset.prompt}
                onChange={(e) =>
                  setModifyingAsset({ ...modifyingAsset, prompt: e.target.value })
                }
                rows={4}
                className="w-full bg-[#0a080d] border border-[#715635] rounded-lg p-3 text-sm text-[#f3ead8] focus:outline-none focus:border-amber-400"
              />
            </div>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setModifyingAsset(null)}
                className="btn-bronze-stone px-4 py-2 rounded text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={regenBusyKey === modifyingAsset.key}
                onClick={async () => {
                  const key = modifyingAsset.key;
                  const prompt = modifyingAsset.prompt;
                  setModifyingAsset(null);
                  await handleRegenAssetArtWithPrompt(key, prompt);
                }}
                className="btn-bronze-gold px-5 py-2 rounded font-display text-xs font-bold tracking-wider cursor-pointer disabled:opacity-50 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                {regenBusyKey === modifyingAsset?.key ? 'Painting AI...' : 'Regenerate with AI'}
              </button>
            </div>
          </div>
        </div>
      )}
      {assigningCardBack && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
          role="dialog"
          aria-modal="true"
        >
          <div className="relative w-full max-w-[440px] fantasy-panel rounded-xl p-6 text-[#f3ead8] text-center">
            <h3 className="font-display text-lg font-bold text-[#f5cf87] mb-2">
              ASSIGN CARD BACK
            </h3>
            <p className="text-xs text-[#cbb89a] mb-4">
              Choose whether to equip this card back for yourself (Player) or for the Enemy.
            </p>
            <div className="flex justify-center mb-5">
              <div className="w-[120px] aspect-[3/4] rounded-lg overflow-hidden border-2 border-amber-400 shadow-xl">
                <img src={assigningCardBack.src} alt="Card Back Preview" className="w-full h-full object-cover" />
              </div>
            </div>
            <div className="space-y-3">
              <button
                type="button"
                onClick={async () => {
                  soundEngine.playClick();
                  await onAssignArtKey?.('card-back', assigningCardBack.src);
                  setAssigningCardBack(null);
                }}
                className="w-full btn-bronze-gold py-2.5 rounded font-display text-xs font-bold tracking-wider cursor-pointer"
              >
                Assign to Player (Me)
              </button>
              <button
                type="button"
                onClick={async () => {
                  soundEngine.playClick();
                  await onAssignArtKey?.('card-back-enemy', assigningCardBack.src);
                  setAssigningCardBack(null);
                }}
                className="w-full btn-bronze-purple py-2.5 rounded font-display text-xs font-bold tracking-wider cursor-pointer"
              >
                Assign to Enemy
              </button>
              <button
                type="button"
                onClick={() => {
                  const key = assigningCardBack.key;
                  const src = assigningCardBack.src;
                  setAssigningCardBack(null);
                  setModifyingAsset({
                    key,
                    title: 'Modify Card Back Prompt',
                    prompt: AI_ART_PROMPTS[key]?.prompt || 'Dark fantasy ornate trading card back',
                  });
                }}
                className="w-full btn-bronze-stone py-2 rounded text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Modify Artwork Prompt
              </button>
              <button
                type="button"
                onClick={() => setAssigningCardBack(null)}
                className="w-full py-1.5 text-xs text-[#b5a58d] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
