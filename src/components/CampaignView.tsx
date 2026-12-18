import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Crown,
  Eye,
  Layers,
  Lock,
  Map as MapIcon,
  Package,
  Palette,
  Play,
  Plus,
  Shield,
  Skull,
  Swords,
  Users,
  X,
} from 'lucide-react';
import type {
  BattleDeckEntry,
  CampaignStageDefinition,
  CampaignStageOverrideStore,
  CampaignState,
  CampaignUnlockedEffectStyle,
  CardData,
  HeroFieldConfig,
} from '../types/game';
import {
  CAMPAIGN_ACTS,
  CAMPAIGN_MAX_DECK_SIZE,
  CAMPAIGN_STAGES_PER_ACT,
  CAMPAIGN_SUBTIER_SIZE,
  CAMPAIGN_TOTAL_STAGES,
  getActForStage,
  getCampaignDeckPoolCardIds,
  pruneCampaignStateToStageAndRewards,
  getCampaignDecksForEditor,
  getCampaignReadyDecks,
  getStageDefinition,
  getStagesInRange,
  resolveCampaignAllyDeckForStage,
} from '../game/campaignLogic';
import { BattleDeckBuilderView } from './BattleDeckBuilderView';
import { CampaignPackOpeningView } from './CampaignPackOpeningView';
import { CampaignStageDecksPanel } from './CampaignStageDecksPanel';
import { FantasyArt } from './FantasyArt';
import { ElementEmblem } from './PowerSocketIcon';
import { BUNDLED_ART_URLS } from '../data/artRegistry';

export type CampaignSidebarTab =
  | 'map'
  | 'deck-edit'
  | 'rewards'
  | 'enemy-preview'
  | 'stage-editor';

interface CampaignViewProps {
  campaignState: CampaignState;
  stageOverrides?: CampaignStageOverrideStore;
  recentlyUnlockedStage?: number | null;
  allCards: CardData[];
  cachedArtMap: Record<string, string>;
  heroConfig?: HeroFieldConfig;
  initialTab?: CampaignSidebarTab;
  initialStageEditorStage?: number;
  initialPickerCardId?: string | null;
  initialPickerCardKey?: number;
  onLoadCardIntoForge?: (cardId: string) => void;
  onSelectStage: (stageNumber: number) => void;
  onUpdateCampaignDecks: (decks: BattleDeckEntry[], equippedIndex: number) => void;
  onSelectCampaignDeckIndex: (deckIndex: number) => void;
  onUpdateStageOverrides?: (next: CampaignStageOverrideStore, savedStageNumber?: number) => void;
  onClaimRewardCard?: (cardId: string, addToDeck: boolean) => void;
  onClaimAllRewards?: (addToDeck: boolean) => void;
  onAddRewardCardsToDeck?: (cardIds: string[]) => void;
  onRemoveCardFromPool?: (cardId: string) => void;
  onResetPoolFresh?: (stageNumber: number) => void;
  onOpenPack: (packId: string) => CardData[] | null;
  onStartStageBattle: (stage: CampaignStageDefinition, chosenDeckIndex?: number) => void;
  onReturnToMenu: () => void;
  onOpenLibraryCampaignArt?: () => void;
}

/** Coordinates (%) along the winding fantasy path for the 10 nodes in any 10-stage tier. */
const NODE_POSITIONS: { x: number; y: number }[] = [
  { x: 14, y: 77 }, // Node 1 (bottom-left hero mission card)
  { x: 19, y: 47 }, // Node 2
  { x: 27, y: 26 }, // Node 3
  { x: 40, y: 34 }, // Node 4
  { x: 35, y: 72 }, // Node 5
  { x: 47, y: 69 }, // Node 6
  { x: 52, y: 44 }, // Node 7
  { x: 63, y: 30 }, // Node 8
  { x: 61, y: 55 }, // Node 9
  { x: 65, y: 78 }, // Node 10 (Tier Boss Skull)
];

export const CampaignView: React.FC<CampaignViewProps> = ({
  campaignState,
  stageOverrides,
  recentlyUnlockedStage = null,
  allCards,
  cachedArtMap,
  heroConfig,
  initialTab = 'map',
  initialStageEditorStage,
  initialPickerCardId = null,
  initialPickerCardKey = 0,
  onLoadCardIntoForge,
  onSelectStage,
  onUpdateCampaignDecks,
  onSelectCampaignDeckIndex,
  onUpdateStageOverrides,
  onClaimRewardCard,
  onClaimAllRewards,
  onAddRewardCardsToDeck,
  onRemoveCardFromPool,
  onResetPoolFresh,
  onOpenPack,
  onStartStageBattle,
  onReturnToMenu,
  onOpenLibraryCampaignArt,
}) => {
  const [activeTab, setActiveTab] = useState<CampaignSidebarTab>(initialTab);
  const [missionDeckPickerStage, setMissionDeckPickerStage] =
    useState<CampaignStageDefinition | null>(null);
  const [pickedDeckIndex, setPickedDeckIndex] = useState<number>(
    campaignState.campaignEquippedDeckIndex ?? 0
  );
  const selectedStageDef = useMemo(
    () => getStageDefinition(campaignState.selectedStage, stageOverrides),
    [campaignState.selectedStage, stageOverrides]
  );
  const [viewedActNumber, setViewedActNumber] = useState<number>(
    selectedStageDef.actNumber
  );
  const [viewedSubTierIdx, setViewedSubTierIdx] = useState<number>(() =>
    Math.floor(
      ((selectedStageDef.stageNumber - 1) % CAMPAIGN_STAGES_PER_ACT) /
        CAMPAIGN_SUBTIER_SIZE
    )
  );

  const viewedAct =
    CAMPAIGN_ACTS.find((a) => a.actNumber === viewedActNumber) ?? CAMPAIGN_ACTS[0];

  const subTierStart =
    viewedAct.startStage + viewedSubTierIdx * CAMPAIGN_SUBTIER_SIZE;
  const subTierEnd = Math.min(
    viewedAct.endStage,
    subTierStart + CAMPAIGN_SUBTIER_SIZE - 1
  );
  const tierStages = useMemo(
    () => getStagesInRange(subTierStart, subTierEnd, stageOverrides),
    [subTierStart, subTierEnd, stageOverrides]
  );

  const selectedStageAllyResolution = useMemo(
    () =>
      resolveCampaignAllyDeckForStage(
        campaignState,
        selectedStageDef.stageNumber,
        stageOverrides,
        allCards
      ),
    [campaignState, selectedStageDef.stageNumber, stageOverrides, allCards]
  );

  const defeatedSet = useMemo(
    () => new Set(campaignState.defeatedStages),
    [campaignState.defeatedStages]
  );

  const isSelectedStageUnlocked =
    selectedStageDef.stageNumber <= campaignState.highestUnlockedStage;
  const isSelectedStageDefeated = defeatedSet.has(selectedStageDef.stageNumber);

  const readyDecks = useMemo(
    () => getCampaignReadyDecks(campaignState, allCards, heroConfig),
    [campaignState, allCards, heroConfig]
  );

  const cardById = useMemo(
    () => new Map(allCards.map((c) => [c.id, c])),
    [allCards]
  );

  const leadHero = campaignState.campaignDeck.leadHeroId
    ? cardById.get(campaignState.campaignDeck.leadHeroId) ?? null
    : null;

  useEffect(() => {
    if (!missionDeckPickerStage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMissionDeckPickerStage(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [missionDeckPickerStage]);

  const isScorchedTheme = viewedAct.actNumber >= 2;
  const topBannerUrl =
    cachedArtMap['campaign-top-banner'] || BUNDLED_ART_URLS.campaignTopBanner;
  const mapBackdropUrl =
    cachedArtMap['campaign-map-bg'] ||
    (isScorchedTheme
      ? BUNDLED_ART_URLS.campaignMapScorched
      : BUNDLED_ART_URLS.campaignMapVerdant);
  const stage1PortraitUrl =
    cachedArtMap['campaign-stage1-portrait'] ||
    BUNDLED_ART_URLS.campaignStage1Portrait;
  const bossSkullUrl =
    cachedArtMap['campaign-boss-skull'] || BUNDLED_ART_URLS.campaignBossSkullClean;
  const stageOrbUrl =
    cachedArtMap['campaign-stage-orb'] || BUNDLED_ART_URLS.campaignStageOrbClean;
  const packArtUrl = cachedArtMap['card-back'] || BUNDLED_ART_URLS.cardBack;

  const handleSelectAct = (actNum: number) => {
    setViewedActNumber(actNum);
    setViewedSubTierIdx(0);
    const act = CAMPAIGN_ACTS.find((a) => a.actNumber === actNum);
    if (act) {
      onSelectStage(act.startStage);
    }
  };

  const handleSelectSubTier = (tierIdx: number) => {
    setViewedSubTierIdx(tierIdx);
    const start = viewedAct.startStage + tierIdx * CAMPAIGN_SUBTIER_SIZE;
    onSelectStage(start);
  };

  const handleNodeClick = (stage: CampaignStageDefinition) => {
    onSelectStage(stage.stageNumber);
    const act = getActForStage(stage.stageNumber);
    setViewedActNumber(act.actNumber);
    setViewedSubTierIdx(
      Math.floor(
        ((stage.stageNumber - 1) % CAMPAIGN_STAGES_PER_ACT) / CAMPAIGN_SUBTIER_SIZE
      )
    );
  };

  const openMissionDeckChooser = (stage: CampaignStageDefinition) => {
    if (stage.stageNumber > campaignState.highestUnlockedStage) return;
    onSelectStage(stage.stageNumber);
    const equippedOption =
      readyDecks.find((opt) => opt.isEquipped) ?? readyDecks[0];
    setPickedDeckIndex(
      equippedOption?.index ?? campaignState.campaignEquippedDeckIndex ?? 0
    );
    setMissionDeckPickerStage(stage);
  };

  const handleInlineFightClick = (
    e: React.MouseEvent,
    stage: CampaignStageDefinition
  ) => {
    e.stopPropagation();
    openMissionDeckChooser(stage);
  };

  // Campaign Deck Edit renders full-screen Global BattleDeckBuilderView (without Campaign sidebar buttons)
  if (activeTab === 'deck-edit') {
    const prunedCampaignState = pruneCampaignStateToStageAndRewards(
      campaignState,
      stageOverrides,
      allCards,
      selectedStageDef.stageNumber
    );
    const editorDecks = getCampaignDecksForEditor(prunedCampaignState);
    const stageOverrideCfg = stageOverrides?.[selectedStageDef.stageNumber];
    const stageHasCustomAlly = stageOverrideCfg?.allyMode === 'custom';
    const visiblePoolCardIds = getCampaignDeckPoolCardIds(
      prunedCampaignState,
      selectedStageDef.stageNumber,
      stageOverrides,
      allCards
    );
    return (
      <BattleDeckBuilderView
        key={`campaign-deck-s${selectedStageDef.stageNumber}-e${editorDecks.equippedIndex}`}
        cards={allCards}
        cachedArtMap={cachedArtMap}
        battleDecks={{
          decks: editorDecks.decks,
          equippedIndex: editorDecks.equippedIndex,
        }}
        heroConfig={heroConfig}
        campaignMode={{
          maxDeckSize: CAMPAIGN_MAX_DECK_SIZE,
          minDeckSize: 0,
          unlockedCardIds: visiblePoolCardIds,
          pendingRewardCardIds: campaignState.pendingRewardCardIds ?? [],
          stageNumber: selectedStageDef.stageNumber,
          stageTitle: selectedStageDef.title,
          stageConfiguredHeroId: stageHasCustomAlly
            ? (stageOverrideCfg?.allyHeroIds?.[0] ?? stageOverrideCfg?.allyHeroId ?? null)
            : null,
          stageConfiguredCards: stageHasCustomAlly ? stageOverrideCfg?.allyCardIds ?? [] : undefined,
          onClaimRewardCard,
          onClaimAllRewards,
          onRemoveCardFromPool,
          onResetPoolFresh: onResetPoolFresh
            ? () => onResetPoolFresh(selectedStageDef.stageNumber)
            : undefined,
          onEnterCampaignMission: (nextState) => {
            onUpdateCampaignDecks(nextState.decks, nextState.equippedIndex);
            setActiveTab('map');
            if (isSelectedStageUnlocked) {
              setPickedDeckIndex(nextState.equippedIndex);
              setMissionDeckPickerStage(selectedStageDef);
            }
          },
        }}
        onPersist={(nextState) => {
          onUpdateCampaignDecks(nextState.decks, nextState.equippedIndex);
        }}
        onBack={() => setActiveTab('map')}
        onEnterBattle={(nextState) => {
          onUpdateCampaignDecks(nextState.decks, nextState.equippedIndex);
          setActiveTab('map');
          if (isSelectedStageUnlocked) {
            setPickedDeckIndex(nextState.equippedIndex);
            setMissionDeckPickerStage(selectedStageDef);
          }
        }}
      />
    );
  }

  const pathPointsSvg = NODE_POSITIONS.map(
    (p) => `${(p.x / 100) * 1000},${(p.y / 100) * 560}`
  ).join(' L ');

  return (
    <div className="min-h-[100dvh] w-full bg-[#080a0f] text-[#f3ead8] flex flex-col overflow-x-hidden">
      {/* Pinned Always-Visible Return Button at top-left across all Campaign tabs */}
      <button
        type="button"
        data-testid="campaign-pinned-return-btn"
        onClick={onReturnToMenu}
        className="fixed top-3 left-3 z-50 btn-bronze-stone px-3.5 py-2 rounded-md flex items-center gap-1.5 text-xs font-display font-extrabold tracking-wider cursor-pointer whitespace-nowrap shadow-[0_6px_22px_rgba(0,0,0,0.92)] border border-amber-400/50"
      >
        <ArrowLeft className="w-4 h-4 text-amber-300" />
        RETURN
      </button>

      {/* TOP ATMOSPHERIC HEADER BANNER (Extract Auto Top Banner Artwork) */}
      <header className="relative border-b-2 border-[#6e5332] bg-[#0e0c0b] overflow-hidden">
        <img
          src={topBannerUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-75 pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,12,15,0.42) 0%, rgba(10,11,13,0.72) 55%, rgba(9,10,13,0.95) 100%), radial-gradient(ellipse 65% 85% at 50% 25%, rgba(8,10,14,0.35), rgba(8,10,14,0.72))',
          }}
        />

        <div className="relative z-10 max-w-[1460px] mx-auto px-3 sm:px-6 pt-12 sm:pt-5 pb-3.5">
          {/* Ornate Diamond-Tipped Title Plaque */}
          <div className="flex flex-col items-center text-center">
            <div className="relative inline-flex items-center justify-center px-6 sm:px-14 py-1.5 sm:py-2 bg-gradient-to-b from-[#1a1f28]/95 to-[#0b0e14]/95 border-2 border-[#9f7b45] rounded-md shadow-[0_8px_28px_rgba(0,0,0,0.9)]">
              <span
                aria-hidden="true"
                className="hidden sm:block absolute -left-2 w-3 h-3 rotate-45 bg-[#12161e] border-b-2 border-l-2 border-[#9f7b45]"
              />
              <span
                aria-hidden="true"
                className="hidden sm:block absolute -right-2 w-3 h-3 rotate-45 bg-[#12161e] border-t-2 border-r-2 border-[#9f7b45]"
              />
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rotate-45 bg-cyan-400 border border-amber-200 mr-3 shadow-[0_0_8px_rgba(34,211,238,0.85)]"
              />
              <h1 className="font-display text-base sm:text-2xl font-extrabold tracking-[0.16em] text-transparent bg-clip-text bg-gradient-to-b from-[#fef08a] via-[#e2a94b] to-[#a96b20]">
                ABYSSAL LEGENDS — CAMPAIGN MODE
              </h1>
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rotate-45 bg-cyan-400 border border-amber-200 ml-3 shadow-[0_0_8px_rgba(34,211,238,0.85)]"
              />
            </div>

            <div className="mt-2 font-display text-xs sm:text-sm font-bold tracking-[0.2em] text-[#e7d6b5]">
              WORLD MAP &amp; BOSS MISSIONS
            </div>
            <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] sm:text-xs text-[#c5b69d] font-mono-nums">
              <span>MAP STAGES: 1 - {CAMPAIGN_TOTAL_STAGES}</span>
              <span aria-hidden="true">|</span>
              <span>
                BOSSES DEFEATED:{' '}
                <strong className="text-amber-300">
                  {campaignState.defeatedStages.length} / {CAMPAIGN_TOTAL_STAGES}
                </strong>
              </span>
              <span aria-hidden="true">|</span>
              <span>
                REWARDS EARNED:{' '}
                <strong className="text-sky-300">
                  {campaignState.totalPacksEarned} PACKS
                </strong>
              </span>
              <span aria-hidden="true">|</span>
              <span>
                GOLD: <strong className="text-amber-200">{campaignState.gold}</strong>
              </span>
            </div>
          </div>

          {/* 10 ACTS BAR WITH IRON CHAIN CONNECTORS */}
          <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2 relative">
            {CAMPAIGN_ACTS.map((act, idx) => {
              const isActive = act.actNumber === viewedActNumber;
              const isActUnlocked = campaignState.highestUnlockedStage >= act.startStage;
              const isActCompleted = defeatedSet.has(act.endStage);
              return (
                <div key={`act-tab-${act.actNumber}`} className="relative flex items-stretch">
                  {/* Top glowing aura flame on the active Act */}
                  {isActive && (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-14 h-4 rounded-full blur-md ${
                        act.actNumber >= 2 ? 'bg-amber-400/70' : 'bg-cyan-400/75'
                      }`}
                    />
                  )}

                  {/* Iron Chain Link connecting consecutive Acts on desktop */}
                  {idx < CAMPAIGN_ACTS.length - 1 && (
                    <div
                      aria-hidden="true"
                      className="hidden lg:flex items-center absolute -right-2.5 top-1/2 -translate-y-1/2 z-20 pointer-events-none"
                    >
                      <span className="w-2.5 h-1.5 rounded-full border border-[#6c675f] bg-[#1a1b1f]" />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => handleSelectAct(act.actNumber)}
                    className={`relative w-full px-2 py-2 rounded-md border-2 text-center transition-all cursor-pointer flex flex-col justify-center ${
                      isActive
                        ? 'bg-gradient-to-b from-[#2f3c2d] via-[#1c231c] to-[#121613] border-amber-300 text-amber-50 shadow-[0_0_18px_rgba(34,211,238,0.38)]'
                        : isActUnlocked
                          ? 'bg-gradient-to-b from-[#221c16] to-[#13100d] border-[#785e3c] text-[#e7d6b8] hover:border-amber-400/80'
                          : 'bg-gradient-to-b from-[#17191f] to-[#0f1116] border-[#3d424d] text-[#8f96a3] hover:border-[#626b7d]'
                    }`}
                  >
                    <div className="flex items-center justify-center gap-1 font-display text-[11px] font-extrabold tracking-wider">
                      <span>{act.title}</span>
                      {isActCompleted ? (
                        <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                      ) : !isActUnlocked ? (
                        <Lock className="w-3 h-3 text-[#828996] shrink-0" />
                      ) : null}
                    </div>
                    <div className="text-[9.5px] leading-tight truncate mt-0.5 text-[#d1c1a3] font-semibold">
                      {act.subtitle}
                    </div>
                    <div className="text-[9px] font-mono-nums text-[#a69880]">
                      {act.actNumber === 10
                        ? `(${act.startStage}-${act.endStage}: FINAL BOSS)`
                        : `(STAGES ${act.startStage}-${act.endStage})`}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>

          {/* SUB-STAGE TIER PROGRESS RAIL (STAGES 1-10 .. 41-50) */}
          <div className="max-w-3xl mx-auto mt-3 flex items-center justify-between gap-1.5 px-2">
            {[0, 1, 2, 3, 4].map((tierIdx) => {
              const s = viewedAct.startStage + tierIdx * CAMPAIGN_SUBTIER_SIZE;
              const e = Math.min(viewedAct.endStage, s + CAMPAIGN_SUBTIER_SIZE - 1);
              const active = tierIdx === viewedSubTierIdx;
              const unlocked = campaignState.highestUnlockedStage >= s;
              const cleared = defeatedSet.has(e);
              return (
                <React.Fragment key={`tier-pill-${tierIdx}`}>
                  <button
                    type="button"
                    onClick={() => handleSelectSubTier(tierIdx)}
                    className={`group flex flex-col items-center gap-1 cursor-pointer focus-visible:outline-none`}
                  >
                    {/* Glowing Rune Orb or Iron Padlock Socket */}
                    <span
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all ${
                        active
                          ? 'bg-gradient-to-b from-cyan-300 to-teal-500 border-amber-300 text-[#071519] shadow-[0_0_16px_rgba(34,211,238,0.85)]'
                          : cleared
                            ? 'bg-[#173323] border-emerald-400 text-emerald-300'
                            : unlocked
                              ? 'bg-[#2a2117] border-amber-400/80 text-amber-200'
                              : 'bg-[#171a22] border-[#4b515e] text-[#8d94a1] group-hover:border-amber-400/60'
                      }`}
                    >
                      {cleared ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : active ? (
                        <span className="w-2.5 h-2.5 rounded-full bg-white/90 shadow-[0_0_6px_#fff]" />
                      ) : !unlocked ? (
                        <Lock className="w-3 h-3" />
                      ) : (
                        <span className="w-2 h-2 rounded-full bg-amber-300" />
                      )}
                    </span>
                    <span
                      className={`text-[10px] font-display font-bold tracking-wider whitespace-nowrap ${
                        active
                          ? 'text-cyan-200'
                          : unlocked
                            ? 'text-[#dfd0b4]'
                            : 'text-[#89919f]'
                      }`}
                    >
                      {tierIdx === 0 ? `STAGES ${s}-${e}` : `${s}-${e}`}
                    </span>
                  </button>
                  {tierIdx < 4 && (
                    <div
                      className="flex-1 h-[3px] -mt-4 bg-gradient-to-r from-[#5a4933] via-[#7c6546] to-[#5a4933] rounded-full"
                      aria-hidden="true"
                    />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      </header>

      {/* BODY: LEFT WOOD/IRON SIDEBAR + PARCHMENT MAP + MISSION DRAWER */}
      <div className="flex-1 max-w-[1460px] w-full mx-auto px-3 sm:px-5 py-4 flex flex-col lg:flex-row gap-3.5 items-stretch">
        {/* LEFT NAVIGATION SIDEBAR */}
        <aside className="lg:w-[210px] shrink-0 flex flex-row lg:flex-col flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('map')}
            className={`flex-1 lg:flex-none px-4 py-3.5 rounded-lg border-2 font-display text-xs font-extrabold tracking-wider flex items-center gap-2.5 cursor-pointer transition-all whitespace-nowrap shadow-[0_8px_18px_rgba(0,0,0,0.65)] ${
              activeTab === 'map'
                ? 'bg-gradient-to-b from-[#2f5b38] via-[#1f3d26] to-[#142919] border-emerald-400 text-[#eefef2] shadow-[0_0_18px_rgba(52,211,153,0.35)]'
                : 'bg-gradient-to-b from-[#231d17] to-[#15110e] border-[#6a5234] text-[#dfd1ba] hover:border-amber-400/80'
            }`}
          >
            <MapIcon className="w-4 h-4 text-amber-300 shrink-0" />
            MAP MISSIONS
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('deck-edit')}
            className="flex-1 lg:flex-none px-4 py-3.5 rounded-lg border-2 font-display text-xs font-extrabold tracking-wider flex items-center justify-between gap-2 cursor-pointer transition-all whitespace-nowrap shadow-[0_8px_18px_rgba(0,0,0,0.65)] bg-gradient-to-b from-[#231d17] to-[#15110e] border-[#6a5234] text-[#dfd1ba] hover:border-amber-400/80"
          >
            <span className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-amber-300 shrink-0" />
              DECK EDIT
            </span>
            <span className="flex items-center gap-1.5">
              {(campaignState.pendingRewardCardIds?.length ?? 0) > 0 && (
                <span className="px-1.5 py-0.5 rounded bg-amber-400 text-[#221606] text-[9px] font-display font-black tracking-wider animate-pulse">
                  +{campaignState.pendingRewardCardIds!.length} NEW
                </span>
              )}
              <span className="font-mono-nums text-[11px] text-amber-300">
                {campaignState.campaignDeck.cardIds.length}/{CAMPAIGN_MAX_DECK_SIZE}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('rewards')}
            className={`flex-1 lg:flex-none px-4 py-3.5 rounded-lg border-2 font-display text-xs font-extrabold tracking-wider flex items-center justify-between gap-2 cursor-pointer transition-all whitespace-nowrap shadow-[0_8px_18px_rgba(0,0,0,0.65)] ${
              activeTab === 'rewards'
                ? 'bg-gradient-to-b from-[#4d341a] via-[#342211] to-[#21150a] border-amber-400 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.32)]'
                : 'bg-gradient-to-b from-[#231d17] to-[#15110e] border-[#6a5234] text-[#dfd1ba] hover:border-amber-400/80'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Package className="w-4 h-4 text-sky-300 shrink-0" />
              REWARD &amp; PACKS
            </span>
            {campaignState.unopenedPacks.length > 0 && (
              <span className="font-mono-nums text-[11px] font-extrabold text-amber-300">
                {campaignState.unopenedPacks.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('enemy-preview')}
            className={`flex-1 lg:flex-none px-4 py-3.5 rounded-lg border-2 font-display text-xs font-extrabold tracking-wider flex items-center gap-2.5 cursor-pointer transition-all whitespace-nowrap shadow-[0_8px_18px_rgba(0,0,0,0.65)] ${
              activeTab === 'enemy-preview'
                ? 'bg-gradient-to-b from-[#4d341a] via-[#342211] to-[#21150a] border-amber-400 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.32)]'
                : 'bg-gradient-to-b from-[#231d17] to-[#15110e] border-[#6a5234] text-[#dfd1ba] hover:border-amber-400/80'
            }`}
          >
            <Eye className="w-4 h-4 text-rose-300 shrink-0" />
            ENEMY DECK PREVIEW
          </button>

          {onUpdateStageOverrides && (
            <button
              type="button"
              data-testid="campaign-sidebar-stage-editor-btn"
              onClick={() => setActiveTab('stage-editor')}
              className={`flex-1 lg:flex-none px-4 py-3.5 rounded-lg border-2 font-display text-xs font-extrabold tracking-wider flex items-center gap-2.5 cursor-pointer transition-all whitespace-nowrap shadow-[0_8px_18px_rgba(0,0,0,0.65)] ${
                activeTab === 'stage-editor'
                  ? 'bg-gradient-to-b from-[#4a1d24] via-[#311318] to-[#1e0b0f] border-rose-400 text-rose-100 shadow-[0_0_18px_rgba(244,63,94,0.32)]'
                  : 'bg-gradient-to-b from-[#231d17] to-[#15110e] border-[#6a5234] text-[#dfd1ba] hover:border-rose-400/80'
              }`}
            >
              <Swords className="w-4 h-4 text-rose-300 shrink-0" />
              EDIT STAGE ENEMY
            </button>
          )}

          {onOpenLibraryCampaignArt && (
            <button
              type="button"
              onClick={onOpenLibraryCampaignArt}
              className="flex-1 lg:flex-none px-4 py-3 rounded-lg border-2 border-[#6a5234] bg-gradient-to-b from-[#231d17] to-[#15110e] hover:border-amber-400/80 text-[#dfd1ba] font-display text-xs font-extrabold tracking-wider flex items-center gap-2.5 cursor-pointer whitespace-nowrap shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
            >
              <Palette className="w-4 h-4 text-amber-300 shrink-0" />
              MAP &amp; BANNER ART
            </button>
          )}

          <button
            type="button"
            onClick={onReturnToMenu}
            className="flex-1 lg:flex-none lg:mt-auto px-4 py-3.5 rounded-lg border-2 border-[#6a5234] bg-gradient-to-b from-[#231d17] to-[#15110e] hover:border-amber-400/80 text-[#dfd1ba] font-display text-xs font-extrabold tracking-wider flex items-center gap-2.5 cursor-pointer whitespace-nowrap shadow-[0_8px_18px_rgba(0,0,0,0.65)]"
          >
            <ArrowLeft className="w-4 h-4 text-amber-300 shrink-0" />
            RETURN
          </button>
        </aside>

        {/* MAIN CONTENT */}
        <main className="flex-1 min-w-0 flex flex-col">
          {activeTab === 'map' && (
            <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-stretch">
              {/* CENTER PARCHMENT-BORDERED WORLD MAP */}
              <div className="xl:col-span-8 rounded-xl border-[3px] border-[#5f4729] bg-gradient-to-br from-[#a98e64] via-[#8b6f47] to-[#634c2f] p-2.5 sm:p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.88)] flex flex-col">
                <div className="relative flex-1 min-h-[500px] sm:min-h-[560px] rounded-md overflow-hidden border-2 border-[#3c2d1b] bg-[#121614] shadow-[inset_0_0_32px_rgba(0,0,0,0.85)]">
                  {/* Extracted Painted World Map Terrain Backdrop */}
                  <img
                    src={mapBackdropUrl}
                    alt={`${viewedAct.subtitle} campaign map`}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-95 pointer-events-none"
                  />
                  {/* Subtle atmospheric depth vignette so labels & path pop cleanly */}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_48%,rgba(8,10,12,0.52)_100%)]"
                  />

                  {/* Route Trail & Iron Chain Overlay SVG */}
                  <svg
                    viewBox="0 0 1000 560"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <defs>
                      <filter id="glowTrail" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {/* Heavy Iron Chains leading to Citadel & Next Act */}
                    <path
                      d="M 650 436 L 875 245 M 650 436 L 895 445 M 875 245 L 895 445"
                      stroke="#78716a"
                      strokeWidth="5"
                      strokeDasharray="12 7"
                      opacity="0.85"
                    />

                    {/* Glowing Golden Winding Trail connecting Nodes 1..10 */}
                    <path
                      d={`M ${pathPointsSvg}`}
                      fill="none"
                      stroke={isScorchedTheme ? '#fb923c' : '#fde68a'}
                      strokeWidth="4"
                      strokeDasharray="9 8"
                      strokeLinecap="round"
                      filter="url(#glowTrail)"
                      opacity="0.92"
                    />
                  </svg>

                  {/* Interactive Stage Nodes 1..10 */}
                  {tierStages.map((stage, idx) => {
                    const pos = NODE_POSITIONS[idx] ?? { x: 50, y: 50 };
                    const isSelected = stage.stageNumber === campaignState.selectedStage;
                    const isDefeated = defeatedSet.has(stage.stageNumber);
                    const isUnlocked =
                      stage.stageNumber <= campaignState.highestUnlockedStage;
                    const isCurrentFrontier =
                      stage.stageNumber === campaignState.highestUnlockedStage;
                    const isRecentlyUnlocked = recentlyUnlockedStage === stage.stageNumber;
                    const isBoss =
                      stage.stageType === 'boss' || stage.stageType === 'final-boss';
                    const rawStyle = stage.unlockedEffectStyle ?? 'auto';
                    const resolvedEffectStyle: Exclude<CampaignUnlockedEffectStyle, 'auto'> =
                      rawStyle === 'auto'
                        ? isBoss || isRecentlyUnlocked
                          ? 'golden-burst'
                          : 'emerald-pulse'
                        : rawStyle;
                    const auraClass =
                      !isUnlocked || resolvedEffectStyle === 'none'
                        ? ''
                        : resolvedEffectStyle === 'golden-burst'
                          ? 'animate-campaign-unlock-gold border-amber-300/85 bg-amber-400/15'
                          : resolvedEffectStyle === 'arcane-flame'
                            ? 'animate-campaign-unlock-arcane border-purple-400/85 bg-fuchsia-500/15'
                            : 'animate-campaign-unlock-emerald border-emerald-300/85 bg-emerald-400/15';

                    // Render the Active Frontier or Selected Unlocked non-boss Stage as an Ornate Mission Card with inline FIGHT button (like Stage 1 / Stage 51 in reference)
                    const showExpandedMissionCard =
                      !isBoss &&
                      isUnlocked &&
                      (isSelected || (isCurrentFrontier && campaignState.selectedStage === stage.stageNumber));

                    if (showExpandedMissionCard) {
                      return (
                        <div
                          key={`map-node-${stage.stageNumber}`}
                          style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                          className="absolute -translate-x-1/2 -translate-y-1/2 z-20"
                        >
                          {auraClass && (
                            <div
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-1/2 top-1/2 w-[212px] h-[132px] rounded-xl border ${auraClass}`}
                            />
                          )}
                          <div
                            onClick={() => handleNodeClick(stage)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleNodeClick(stage);
                              }
                            }}
                            className={`relative w-[178px] sm:w-[196px] rounded-lg border-2 ${
                              isRecentlyUnlocked ? 'border-amber-300 ring-2 ring-amber-300/75' : 'border-amber-300'
                            } bg-gradient-to-b from-[#163638]/95 via-[#0f2326]/95 to-[#0a1417]/95 px-3 pt-4 pb-2.5 text-center shadow-[0_0_28px_rgba(34,211,238,0.52)] cursor-pointer`}
                          >
                            {isRecentlyUnlocked && (
                              <span
                                data-testid={`stage-unlocked-badge-${stage.stageNumber}`}
                                className="absolute -top-9 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-[#1b1104] text-[8.5px] font-display font-black tracking-[0.14em] whitespace-nowrap shadow-[0_0_16px_rgba(251,191,36,0.95)]"
                              >
                                STAGE UNLOCKED!
                              </span>
                            )}
                            {/* Top Extracted Rune Orb Crest */}
                            <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-10 h-10 flex items-center justify-center">
                              <img
                                src={stageOrbUrl}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain drop-shadow-[0_0_10px_rgba(34,211,238,0.8)]"
                              />
                              <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                {isDefeated ? (
                                  <Check className="w-4 h-4 text-emerald-100 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]" />
                                ) : (
                                  <span className="font-mono-nums text-[11px] font-black text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                                    {stage.stageNumber}
                                  </span>
                                )}
                              </span>
                            </div>

                            <div className="font-display text-[11px] font-extrabold tracking-wider text-[#f3cf88] leading-tight">
                              STAGE {stage.stageNumber}:
                            </div>
                            <div className="font-display text-[11px] font-bold tracking-wide text-white truncate">
                              {stage.title}
                            </div>
                            <div className="text-[9.5px] text-[#c7d3cc] mt-0.5 font-mono-nums">
                              ENEMY LVL {stage.enemyLevel} · +{stage.rewardGold} GOLD
                            </div>

                            <button
                              type="button"
                              onClick={(e) => handleInlineFightClick(e, stage)}
                              className="mt-2 w-full btn-bronze-orange py-1 px-3 rounded font-display text-xs font-extrabold tracking-[0.14em] text-white cursor-pointer shadow-md"
                            >
                              {leadHero
                                ? isDefeated
                                  ? 'REPLAY'
                                  : 'FIGHT'
                                : 'FIGHT'}
                            </button>
                          </div>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={`map-node-${stage.stageNumber}`}
                        style={{
                          left: `${pos.x}%`,
                          top: `${pos.y}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center"
                      >
                        <button
                          type="button"
                          onClick={() => handleNodeClick(stage)}
                          className={`group relative flex flex-col items-center cursor-pointer focus-visible:outline-none ${
                            isSelected ? 'scale-105' : 'hover:scale-105'
                          } transition-transform duration-150`}
                        >
                          {auraClass && (
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none absolute left-1/2 top-6 w-14 h-14 rounded-full border ${auraClass}`}
                            />
                          )}
                          {isRecentlyUnlocked && (
                            <span
                              data-testid={`stage-unlocked-badge-${stage.stageNumber}`}
                              className="mb-1 px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-amber-400 text-[#1b1104] text-[8px] font-display font-black tracking-[0.14em] whitespace-nowrap shadow-[0_0_14px_rgba(251,191,36,0.9)]"
                            >
                              UNLOCKED!
                            </span>
                          )}
                          {/* Extracted Auto Medallion (Horns & Orbs float cleanly without square clipping) */}
                          {isBoss && !isDefeated ? (
                            <div
                              className={`relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center transition-transform ${
                                isSelected
                                  ? 'drop-shadow-[0_0_16px_rgba(251,191,36,0.92)] scale-110'
                                  : isUnlocked
                                    ? 'drop-shadow-[0_0_12px_rgba(245,158,11,0.75)]'
                                    : 'opacity-90 drop-shadow-[0_6px_12px_rgba(0,0,0,0.9)]'
                              }`}
                            >
                              <img
                                src={bossSkullUrl}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain pointer-events-none"
                              />
                            </div>
                          ) : !isDefeated && !isBoss ? (
                            <div
                              className={`relative w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center transition-transform ${
                                isSelected
                                  ? 'drop-shadow-[0_0_14px_rgba(251,191,36,0.9)] scale-110'
                                  : isCurrentFrontier
                                    ? 'drop-shadow-[0_0_14px_rgba(52,211,153,0.85)]'
                                    : !isUnlocked
                                      ? 'opacity-85 drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]'
                                      : 'drop-shadow-[0_0_10px_rgba(52,211,153,0.6)]'
                              }`}
                            >
                              <img
                                src={stageOrbUrl}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-contain pointer-events-none"
                              />
                              <span className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                {stage.stageType === 'ally' && isUnlocked ? (
                                  <Users className="w-4 h-4 text-amber-100 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]" />
                                ) : (
                                  <span className="font-mono-nums text-[11px] font-black text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.98)]">
                                    {stage.stageNumber}
                                  </span>
                                )}
                              </span>
                            </div>
                          ) : (
                            <div
                              className={`relative ${
                                isBoss
                                  ? 'w-12 h-12 sm:w-14 sm:h-14'
                                  : 'w-9 h-9 sm:w-10 sm:h-10'
                              } rounded-full border-2 flex items-center justify-center shadow-xl bg-[#173222] border-emerald-400 text-emerald-200 ${
                                isSelected
                                  ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-[#121614]'
                                  : ''
                              }`}
                            >
                              <Check className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />
                            </div>
                          )}

                          {/* Crisp Plaque Label under Node */}
                          <div
                            className={`mt-1 px-2 py-0.5 rounded border text-center max-w-[138px] shadow-md ${
                              isSelected || isCurrentFrontier
                                ? 'bg-[#0e1d22]/95 border-amber-400/90 text-[#fff3d6]'
                                : 'bg-[#12100d]/88 border-[#5c4830]/80 text-[#dfd0b6]'
                            }`}
                          >
                            <div className="font-display text-[9.5px] font-bold tracking-wider leading-tight truncate">
                              {isBoss
                                ? `BOSS · STAGE ${stage.stageNumber}`
                                : `STAGE ${stage.stageNumber}:`}
                            </div>
                            <div className="text-[8.5px] text-[#c7b79c] leading-tight truncate">
                              {stage.title}
                            </div>
                          </div>
                        </button>
                      </div>
                    );
                  })}

                  {/* Locked Boss Citadel & Next Act Gate on Right Side */}
                  <div className="hidden sm:flex absolute right-5 top-[34%] -translate-y-1/2 z-10 pointer-events-none flex-col items-center text-center">
                    <div className="w-10 h-10 rounded-full border-2 border-[#78654e] bg-[#161414]/90 flex items-center justify-center shadow-lg">
                      <Lock className="w-4 h-4 text-[#c2b298]" />
                    </div>
                    <div className="mt-1 px-2 py-0.5 rounded bg-[#12100e]/90 border border-[#524230] text-[9.5px] font-display font-bold tracking-wider text-[#d4c5ab]">
                      STAGE {viewedAct.endStage}
                      <div className="text-[8.5px] font-normal text-[#9b8d77]">
                        BOSS CITADEL (LOCKED)
                      </div>
                    </div>
                  </div>

                  <div className="hidden sm:flex absolute right-5 bottom-[15%] z-10 pointer-events-none flex-col items-center text-center">
                    <div className="w-10 h-10 rounded-full border-2 border-[#8c5a37] bg-[#1b1210]/90 flex items-center justify-center shadow-lg">
                      <Lock className="w-4 h-4 text-amber-300/80" />
                    </div>
                    <div className="mt-1 px-2.5 py-0.5 rounded bg-[#140e0d]/92 border border-[#5c432d] text-[9.5px] font-display font-bold tracking-wider text-[#dfc9a6]">
                      {viewedAct.actNumber < 10
                        ? `TO ACT ${viewedAct.actNumber + 1}`
                        : 'FINAL THRONE'}
                      <div className="text-[8.5px] font-normal text-[#a58e72]">
                        {viewedAct.actNumber < 10
                          ? `(LOCKED — CLEAR STAGE ${viewedAct.endStage})`
                          : '(STAGE 500)'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT CURRENT MISSION DRAWER (Matches Reference) */}
              <div className="xl:col-span-4 fantasy-panel rounded-xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 border-2 border-[#7a5d39]">
                <div className="space-y-3.5">
                  {/* Drawer Title */}
                  <div className="border-b border-[#5b472f]/75 pb-2.5 text-center">
                    <div className="text-[11px] font-display font-bold tracking-[0.18em] text-[#d9c5a0]">
                      CURRENT MISSION:
                    </div>
                    <h2 className="font-display text-base sm:text-lg font-extrabold tracking-wider text-[#f3cf88] mt-0.5">
                      STAGE {selectedStageDef.stageNumber} — {selectedStageDef.title}
                    </h2>
                  </div>

                  {/* Enemy / Boss Portrait Slot */}
                  <div className="relative rounded-lg border-2 border-[#6e5536] bg-[#0a0d12] overflow-hidden shadow-inner">
                    {selectedStageDef.enemyAssigned && selectedStageDef.enemyHeroId ? (() => {
                      const enemyHeroCard = cardById.get(selectedStageDef.enemyHeroId) ?? null;
                      return (
                        <div className="relative py-5 px-4 flex flex-col items-center justify-center text-center gap-2">
                          <img
                            src={mapBackdropUrl}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#080a0f] via-[#080a0f]/60 to-transparent pointer-events-none"
                          />
                          <div className="relative z-10 flex items-center gap-3.5 w-full">
                            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-amber-400/85 bg-[#0e1416] shadow-[0_0_18px_rgba(245,158,11,0.35)] shrink-0">
                              {enemyHeroCard ? (
                                <FantasyArt
                                  artKey={enemyHeroCard.artKey}
                                  customArtUrl={enemyHeroCard.customArtUrl}
                                  cachedArtMap={cachedArtMap}
                                  alt={enemyHeroCard.name}
                                  className="object-top"
                                />
                              ) : (
                                <Skull className="w-7 h-7 text-amber-200 m-auto" />
                              )}
                            </div>
                            <div className="min-w-0 text-left flex-1">
                              <div className="text-[10px] font-display font-bold tracking-[0.16em] text-rose-300">
                                ENEMY HERO · LV. {selectedStageDef.enemyLevel}
                              </div>
                              <div className="font-display text-base font-extrabold tracking-wide text-[#f3cf88] truncate">
                                {enemyHeroCard?.name ?? selectedStageDef.enemyHeroId}
                              </div>
                              <div className="text-[11px] text-[#cbbba0] font-mono-nums">
                                {enemyHeroCard
                                  ? `ATK ${enemyHeroCard.attack} · HP ${enemyHeroCard.health} · ${selectedStageDef.enemyCardIds.length} Allies`
                                  : `${selectedStageDef.enemyCardIds.length} Enemy Cards`}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })() : selectedStageDef.stageNumber === 1 ? (
                      <div className="relative h-36 sm:h-40 w-full">
                        <img
                          src={stage1PortraitUrl}
                          alt={`Stage 1 ${selectedStageDef.title} guardian`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover object-center"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#080a0f]/80 via-transparent to-transparent pointer-events-none"
                        />
                      </div>
                    ) : (
                      <>
                        <img
                          src={mapBackdropUrl}
                          alt=""
                          aria-hidden="true"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-gradient-to-t from-[#080a0f] via-[#080a0f]/55 to-transparent pointer-events-none"
                        />
                        <div className="relative z-10 py-7 px-4 flex flex-col items-center justify-center text-center gap-1.5">
                          <div className="w-14 h-14 rounded-full border-2 border-dashed border-[#8a6d45] bg-[#10141c]/90 flex items-center justify-center shadow-lg">
                            <Skull className="w-7 h-7 text-[#bfa376]" />
                          </div>
                          <div className="font-display text-xs font-extrabold tracking-wider text-[#efe0c4]">
                            BOSS / CHARACTER SLOT EMPTY
                          </div>
                          <p className="text-[11px] text-[#c2b298] max-w-[260px]">
                            Kept unassigned until you specify which boss and enemy cards belong to Stage {selectedStageDef.stageNumber}.
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  {selectedStageDef.missionObjective && (
                    <div className="text-center text-[11px] font-display font-bold tracking-[0.12em] text-amber-300">
                      MISSION: {selectedStageDef.missionObjective.toUpperCase()}
                    </div>
                  )}

                  <p className="text-xs sm:text-sm text-[#d8cab2] leading-relaxed text-center">
                    {selectedStageDef.description}
                  </p>

                  {/* REWARDS */}
                  <div className="fantasy-inset rounded-lg p-3 space-y-1.5">
                    <div className="font-display text-xs font-bold tracking-[0.16em] text-amber-300 text-center">
                      REWARDS:
                    </div>
                    <div className="space-y-1.5 text-xs text-[#e9dac0]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <img
                            src={packArtUrl}
                            alt=""
                            aria-hidden="true"
                            referrerPolicy="no-referrer"
                            className="w-4 h-5 rounded-sm object-cover border border-amber-400/60"
                          />
                          {selectedStageDef.rewardPacks}x Card Pack (3 Cards)
                        </span>
                        <strong className="font-mono-nums text-sky-300">
                          +{selectedStageDef.rewardPacks} Pack
                          {selectedStageDef.rewardPacks > 1 ? 's' : ''}
                        </strong>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <Coins className="w-3.5 h-3.5 text-amber-300" />
                          +{selectedStageDef.rewardGold} Gold
                        </span>
                        <span className="text-emerald-300 font-semibold">
                          {isSelectedStageDefeated
                            ? 'Stage Cleared'
                            : selectedStageDef.stageNumber < CAMPAIGN_TOTAL_STAGES
                              ? `Unlock Stage ${selectedStageDef.stageNumber + 1}`
                              : 'Complete Campaign'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* DECK REQUIREMENT */}
                  <div className="fantasy-inset rounded-lg p-3 text-center space-y-1.5">
                    <div className="font-display text-xs font-bold tracking-[0.16em] text-[#d9c5a0]">
                      DECK REQUIREMENT:
                    </div>
                    <div className="text-sm font-bold text-[#f3ead8]">
                      {CAMPAIGN_MAX_DECK_SIZE} Cards Max
                    </div>
                    {leadHero ? (
                      <div className="flex items-center justify-center gap-2 pt-0.5">
                        <div className="w-7 h-7 rounded-full overflow-hidden border border-amber-300/80 shrink-0 bg-[#0b0d12]">
                          <FantasyArt
                            artKey={leadHero.artKey}
                            customArtUrl={leadHero.customArtUrl}
                            cachedArtMap={cachedArtMap}
                            alt={leadHero.name}
                          />
                        </div>
                        <div className="text-xs text-[#d6c6ac] text-left">
                          <div className="font-bold text-amber-200 leading-tight">{leadHero.name}</div>
                          <div className="text-[10.5px] text-[#b8aa93]">
                            {campaignState.campaignDeck.cardIds.length}/{CAMPAIGN_MAX_DECK_SIZE} Cards · {readyDecks.length} Deck{readyDecks.length === 1 ? '' : 's'} Ready
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-[#b8aa93]">(Empty / Choose Hero)</div>
                    )}
                    {selectedStageAllyResolution.mode !== 'inherit' && (
                      <div className="mt-1.5 rounded border border-rose-400/50 bg-rose-950/35 px-2.5 py-1 text-[10px] text-rose-200">
                        {selectedStageAllyResolution.allySummary} ({selectedStageAllyResolution.cardIds.length} Allies Deployed)
                      </div>
                    )}
                  </div>
                </div>

                {/* MISSION ACTIONS */}
                <div className="space-y-2 pt-1">
                  {readyDecks.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('deck-edit')}
                      className="w-full btn-bronze-orange py-3.5 px-4 rounded-lg font-display text-xs sm:text-sm font-extrabold tracking-wider text-white cursor-pointer"
                    >
                      CHOOSE HERO &amp; CREATE DECK
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!isSelectedStageUnlocked}
                        onClick={() => openMissionDeckChooser(selectedStageDef)}
                        className="w-full btn-bronze-orange py-3.5 px-4 rounded-lg font-display text-sm font-extrabold tracking-wider text-white flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {isSelectedStageUnlocked ? (
                          <>
                            <Swords className="w-4 h-4" />
                            {isSelectedStageDefeated
                              ? `REPLAY STAGE ${selectedStageDef.stageNumber}`
                              : `FIGHT STAGE ${selectedStageDef.stageNumber}`}
                          </>
                        ) : (
                          <>
                            <Lock className="w-4 h-4" />
                            LOCKED · CLEAR STAGE {selectedStageDef.stageNumber - 1} FIRST
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('deck-edit')}
                        className="w-full btn-bronze-stone py-2.5 px-4 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer"
                      >
                        EDIT CAMPAIGN DECK ({campaignState.campaignDeck.cardIds.length}/
                        {CAMPAIGN_MAX_DECK_SIZE})
                      </button>
                    </>
                  )}
                  <div className="text-center text-[11px] text-[#a5967d]">
                    Rules: {CAMPAIGN_MAX_DECK_SIZE} Cards Limit · Lead Hero from Libraries
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'rewards' && (
            <CampaignPackOpeningView
              unopenedPacks={campaignState.unopenedPacks}
              unlockedCardIds={campaignState.unlockedCardIds}
              deckCardIds={campaignState.campaignDeck.cardIds}
              pendingRewardCardIds={campaignState.pendingRewardCardIds ?? []}
              allCards={allCards}
              cachedArtMap={cachedArtMap}
              onOpenPack={onOpenPack}
              onClaimRewardCard={onClaimRewardCard}
              onAddCardsToDeck={onAddRewardCardsToDeck}
              onOpenDeckEdit={() => setActiveTab('deck-edit')}
              onReturnToCampaign={() => setActiveTab('map')}
            />
          )}

          {activeTab === 'enemy-preview' && (() => {
            const enemyHeroCard = selectedStageDef.enemyHeroId
              ? cardById.get(selectedStageDef.enemyHeroId) ?? null
              : null;
            const slotCount = selectedStageDef.enemyAssigned
              ? Math.max(1, selectedStageDef.enemyCardIds.length)
              : 10;
            return (
              <div className="fantasy-panel rounded-xl p-6 space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#5b472f]/70 pb-4">
                  <div>
                    <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f3cf88]">
                      ENEMY DECK PREVIEW · STAGE {selectedStageDef.stageNumber} (
                      {selectedStageDef.title})
                    </h2>
                    <p className="text-xs sm:text-sm text-[#c8b99f] mt-0.5">
                      {selectedStageDef.enemyAssigned
                        ? `Mission: ${selectedStageDef.missionObjective ?? 'Defeat the enemy hero'} · ${selectedStageDef.enemyCardIds.length} Enemy Squad Cards.`
                        : 'Boss commanders and enemy squads are intentionally left empty until you specify which boss and cards appear on each stage.'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {onUpdateStageOverrides && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('stage-editor')}
                        className="btn-bronze-stone px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer border border-rose-400/60 text-rose-100"
                      >
                        <Swords className="w-3.5 h-3.5 text-rose-300" />
                        Edit &amp; Sort Enemy Deck
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('map')}
                      className="btn-bronze-gold px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer"
                    >
                      Back to Map
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                  <div className="md:col-span-4 fantasy-inset rounded-xl p-5 flex flex-col items-center justify-center text-center gap-3 min-h-[220px]">
                    {selectedStageDef.enemyAssigned && enemyHeroCard ? (
                      <>
                        <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-amber-400 bg-[#0b0d12] shadow-[0_0_24px_rgba(245,158,11,0.35)]">
                          <FantasyArt
                            artKey={enemyHeroCard.artKey}
                            customArtUrl={enemyHeroCard.customArtUrl}
                            cachedArtMap={cachedArtMap}
                            alt={enemyHeroCard.name}
                            className="object-top"
                          />
                        </div>
                        <div className="space-y-1">
                          <div className="text-[10px] font-display font-bold tracking-[0.16em] text-rose-300">
                            ENEMY HERO · LV. {selectedStageDef.enemyLevel}
                          </div>
                          <div className="font-display text-base font-extrabold text-[#f3cf88]">
                            {enemyHeroCard.name}
                          </div>
                          <div className="text-xs font-mono-nums text-[#cbbba0]">
                            ATK {enemyHeroCard.attack} · HP {enemyHeroCard.health} · PWR {enemyHeroCard.power}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <Crown className="w-8 h-8 text-[#8f7a5b]" />
                        <div className="font-display text-sm font-bold text-[#e5cfa0]">
                          ENEMY BOSS / HERO SLOT
                        </div>
                        <div className="text-xs text-[#9b8b73]">
                          Empty · Awaiting Boss Assignment
                        </div>
                      </>
                    )}
                  </div>

                  <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {Array.from({ length: slotCount }, (_, idx) => {
                      const cardId = selectedStageDef.enemyCardIds[idx];
                      const card = cardId ? cardById.get(cardId) ?? null : null;
                      return (
                        <div
                          key={`enemy-preview-slot-${idx}`}
                          className={`rounded-lg p-3 flex flex-col items-center justify-center text-center min-h-[118px] gap-1.5 ${
                            card
                              ? 'border border-[#6a5234] bg-[#16120e]'
                              : 'border border-dashed border-[#4e3d29] bg-[#0b0d12]/80'
                          }`}
                        >
                          {card ? (
                            <>
                              <div className="w-11 h-11 rounded-md overflow-hidden border border-amber-500/50 bg-[#0b0d12]">
                                <FantasyArt
                                  artKey={card.artKey}
                                  customArtUrl={card.customArtUrl}
                                  cachedArtMap={cachedArtMap}
                                  alt={card.name}
                                  className="object-top"
                                />
                              </div>
                              <div className="text-[11px] font-display font-bold text-[#f3ead8] leading-tight">
                                {card.name}
                              </div>
                              <div className="text-[10px] font-mono-nums text-[#b8aa93]">
                                ATK {card.attack} · HP {card.health}
                              </div>
                            </>
                          ) : (
                            <>
                              <Shield className="w-4 h-4 text-[#6d5c46]" />
                              <div className="text-[10px] font-display font-bold text-[#9c8c74]">
                                ENEMY SLOT {idx + 1}
                              </div>
                              <div className="text-[11px] text-[#7a6b56]">
                                Empty / TBD
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })()}

          {activeTab === 'stage-editor' && onUpdateStageOverrides && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs text-[#d6c5a8]">
                  Editing opponent deck &amp; draw order for <strong>Stage {selectedStageDef.stageNumber}</strong>. Changes save straight to your Campaign.
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="btn-bronze-gold px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer shrink-0"
                >
                  Back to Map
                </button>
              </div>
              <CampaignStageDecksPanel
                cards={allCards}
                cachedArtMap={cachedArtMap}
                stageOverrides={stageOverrides ?? {}}
                onUpdateStageOverrides={onUpdateStageOverrides}
                initialStage={initialStageEditorStage ?? selectedStageDef.stageNumber}
                initialPickerCardId={initialPickerCardId}
                initialPickerCardKey={initialPickerCardKey}
                onLoadCardIntoForge={onLoadCardIntoForge}
              />
            </div>
          )}
        </main>
      </div>

      {/* MISSION DOOR — DECK CHOOSER MODAL (shows Lead Hero photo as deck cover) */}
      {missionDeckPickerStage && (
        <div
          data-testid="campaign-mission-deck-chooser"
          onClick={() => setMissionDeckPickerStage(null)}
          className="fixed inset-0 z-[70] bg-black/82 flex items-center justify-center p-3 sm:p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90dvh] rounded-2xl border-2 border-[#8c6b3f] bg-[#120f0d] shadow-[0_28px_90px_rgba(0,0,0,0.96)] flex flex-col overflow-hidden"
          >
            <header className="px-5 py-3.5 border-b border-[#4c3a25] bg-gradient-to-r from-[#1a1410] via-[#211912] to-[#1a1410] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] font-display font-bold tracking-[0.2em] text-amber-300">
                  DOOR TO MISSION · STAGE {missionDeckPickerStage.stageNumber}
                </div>
                <h2 className="font-display text-base sm:text-xl font-extrabold tracking-wider text-[#f3cf88] truncate">
                  {missionDeckPickerStage.title} — CHOOSE YOUR DECK
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setMissionDeckPickerStage(null)}
                aria-label="Close mission deck chooser"
                className="w-8 h-8 rounded-lg border border-[#5b472f] bg-[#1b1511] hover:border-amber-300 text-[#e5d6bd] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </header>

            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              {readyDecks.length === 0 ? (
                <div className="fantasy-inset rounded-xl p-8 text-center space-y-4">
                  <Crown className="w-10 h-10 text-amber-300 mx-auto" />
                  <div className="font-display text-base font-extrabold tracking-wider text-[#f3cf88]">
                    CHOOSE A HERO &amp; CREATE YOUR DECK FIRST
                  </div>
                  <p className="text-xs sm:text-sm text-[#c8b99f] max-w-md mx-auto">
                    Select one of your designated Heroes from <strong>Libraries → Heroes</strong> and build your {CAMPAIGN_MAX_DECK_SIZE}-card Campaign Deck. Your chosen Hero&apos;s portrait becomes the Deck&apos;s cover to open the door to Stage {missionDeckPickerStage.stageNumber}!
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setMissionDeckPickerStage(null);
                      setActiveTab('deck-edit');
                    }}
                    className="btn-bronze-orange px-6 py-3 rounded-lg font-display text-xs sm:text-sm font-extrabold tracking-wider text-white inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    OPEN CAMPAIGN DECK BUILDER
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#c8b99f]">
                    <span>
                      Select which Campaign Deck carries you into Stage {missionDeckPickerStage.stageNumber} (Deck cover displays your Lead Hero):
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setMissionDeckPickerStage(null);
                        setActiveTab('deck-edit');
                      }}
                      className="px-3 py-1.5 rounded-md border border-[#5b472f] bg-[#1b1612] hover:border-amber-300 text-[10.5px] font-display font-bold tracking-wider text-amber-200 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      EDIT / CREATE DECK
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {readyDecks.map((opt) => {
                      const isPicked = opt.index === pickedDeckIndex;
                      const previewThumbs = opt.deck.cardIds
                        .slice(0, 5)
                        .map((id) => cardById.get(id))
                        .filter((c): c is CardData => Boolean(c));

                      return (
                        <button
                          key={`mission-deck-option-${opt.index}`}
                          type="button"
                          data-testid={`mission-deck-option-${opt.index}`}
                          onClick={() => {
                            setPickedDeckIndex(opt.index);
                            onSelectCampaignDeckIndex(opt.index);
                          }}
                          className={`group rounded-xl border-2 overflow-hidden text-left transition-all cursor-pointer flex flex-col bg-[#16120f] ${
                            isPicked
                              ? 'border-amber-300 ring-2 ring-amber-400/70 shadow-[0_0_26px_rgba(251,191,36,0.38)]'
                              : 'border-[#54412b] hover:border-amber-400/80'
                          }`}
                        >
                          {/* HERO COVER PHOTO BANNER */}
                          <div className="relative h-40 w-full bg-[#090b10] overflow-hidden">
                            <FantasyArt
                              artKey={opt.leadHero.artKey}
                              customArtUrl={opt.leadHero.customArtUrl}
                              cachedArtMap={cachedArtMap}
                              alt={opt.leadHero.name}
                              artScale={opt.leadHero.artScale}
                              artPanX={opt.leadHero.artPanX}
                              artPanY={opt.leadHero.artPanY}
                            />
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 bg-gradient-to-t from-[#120f0d] via-[#120f0d]/20 to-black/40 pointer-events-none"
                            />

                            {/* Top Badges */}
                            <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5">
                              <span className="px-2 py-0.5 rounded-full bg-[#15110d]/92 border border-amber-400/70 text-[9px] font-display font-extrabold tracking-wider text-amber-200 inline-flex items-center gap-1 shadow">
                                <Crown className="w-2.5 h-2.5 fill-current text-amber-300" />
                                HERO DECK COVER
                              </span>
                              {isPicked && (
                                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-[#221606] text-[9px] font-display font-black tracking-wider inline-flex items-center gap-0.5 shadow">
                                  <Check className="w-3 h-3" /> SELECTED
                                </span>
                              )}
                            </div>

                            {/* Hero Identity Overlay */}
                            <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <ElementEmblem element={opt.leadHero.element} className="w-4 h-4 shrink-0" />
                                  <span className="font-display text-sm font-extrabold text-[#f7e5bc] truncate drop-shadow">
                                    {opt.leadHero.name}
                                  </span>
                                </div>
                                <div className="text-[10px] font-mono-nums text-[#d6c8b0]">
                                  ATK {opt.leadHero.attack} · HP {opt.leadHero.health} · PWR {opt.leadHero.power}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Deck Meta & Opening Cards Preview */}
                          <div className="p-3 space-y-2 flex-1 flex flex-col justify-between">
                            <div className="flex items-center justify-between gap-2">
                              <div className="font-display text-xs font-extrabold tracking-wider text-[#f3cf88] truncate">
                                {opt.deck.name}
                              </div>
                              <span className="text-[10px] font-mono-nums font-bold px-2 py-0.5 rounded bg-[#211a13] border border-[#5b472f] text-amber-200 shrink-0">
                                {opt.deck.cardIds.length}/{CAMPAIGN_MAX_DECK_SIZE} Cards
                              </span>
                            </div>

                            {previewThumbs.length > 0 ? (
                              <div className="flex items-center gap-1 pt-0.5">
                                {previewThumbs.map((c, idx) => (
                                  <div
                                    key={`thumb-${opt.index}-${idx}`}
                                    className="w-8 h-10 rounded overflow-hidden border border-[#5a452d] bg-[#0b0d12] shrink-0"
                                    title={c.name}
                                  >
                                    <FantasyArt
                                      artKey={c.artKey}
                                      customArtUrl={c.customArtUrl}
                                      cachedArtMap={cachedArtMap}
                                      alt={c.name}
                                    />
                                  </div>
                                ))}
                                {opt.deck.cardIds.length > 5 && (
                                  <span className="text-[10px] font-mono-nums text-[#b8aa93] pl-1">
                                    +{opt.deck.cardIds.length - 5}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className="text-[10.5px] text-[#9b8c74]">
                                Hero Solo Formation (0 deck cards)
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <footer className="px-5 py-3.5 border-t border-[#4c3a25] bg-[#16110d] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setMissionDeckPickerStage(null)}
                className="btn-bronze-stone px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                RETURN
              </button>

              {readyDecks.length > 0 && (() => {
                const chosen =
                  readyDecks.find((opt) => opt.index === pickedDeckIndex) ??
                  readyDecks[0];
                return (
                  <button
                    type="button"
                    data-testid="campaign-open-mission-door-btn"
                    onClick={() => {
                      const stageToStart = missionDeckPickerStage;
                      onSelectCampaignDeckIndex(chosen.index);
                      setMissionDeckPickerStage(null);
                      onStartStageBattle(stageToStart, chosen.index);
                    }}
                    className="btn-bronze-orange px-6 py-2.5 rounded-lg font-display text-xs sm:text-sm font-extrabold tracking-wider text-white inline-flex items-center gap-2 cursor-pointer shadow-[0_0_24px_rgba(245,158,11,0.45)]"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    OPEN DOOR &amp; FIGHT STAGE {missionDeckPickerStage.stageNumber}
                  </button>
                );
              })()}
            </footer>
          </div>
        </div>
      )}
    </div>
  );
};
