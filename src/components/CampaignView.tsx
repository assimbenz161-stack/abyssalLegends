import React, { useMemo, useState } from 'react';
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
  Shield,
  Skull,
  Swords,
  Users,
} from 'lucide-react';
import type {
  CampaignDeck,
  CampaignStageDefinition,
  CampaignState,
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
  getStageDefinition,
  getStagesInRange,
} from '../game/campaignLogic';
import { CampaignDeckEditPanel } from './CampaignDeckEditPanel';
import { CampaignPackOpeningView } from './CampaignPackOpeningView';
import { BUNDLED_ART_URLS } from '../data/artRegistry';

export type CampaignSidebarTab =
  | 'map'
  | 'deck-edit'
  | 'rewards'
  | 'enemy-preview';

interface CampaignViewProps {
  campaignState: CampaignState;
  allCards: CardData[];
  cachedArtMap: Record<string, string>;
  heroConfig?: HeroFieldConfig;
  initialTab?: CampaignSidebarTab;
  onSelectStage: (stageNumber: number) => void;
  onUpdateCampaignDeck: (nextDeck: CampaignDeck) => void;
  onOpenPack: (packId: string) => CardData[] | null;
  onStartStageBattle: (stage: CampaignStageDefinition) => void;
  onReturnToMenu: () => void;
}

/** Coordinates (%) along the winding fantasy path for the 10 nodes in any 10-stage tier. */
const NODE_POSITIONS: { x: number; y: number }[] = [
  { x: 14, y: 76 }, // Node 1 (bottom-left hero mission card)
  { x: 19, y: 47 }, // Node 2
  { x: 27, y: 26 }, // Node 3
  { x: 40, y: 34 }, // Node 4
  { x: 29, y: 73 }, // Node 5
  { x: 42, y: 69 }, // Node 6
  { x: 51, y: 44 }, // Node 7
  { x: 63, y: 30 }, // Node 8
  { x: 61, y: 55 }, // Node 9
  { x: 65, y: 78 }, // Node 10 (Tier Boss Skull)
];

export const CampaignView: React.FC<CampaignViewProps> = ({
  campaignState,
  allCards,
  cachedArtMap,
  heroConfig,
  initialTab = 'map',
  onSelectStage,
  onUpdateCampaignDeck,
  onOpenPack,
  onStartStageBattle,
  onReturnToMenu,
}) => {
  const [activeTab, setActiveTab] = useState<CampaignSidebarTab>(initialTab);
  const selectedStageDef = useMemo(
    () => getStageDefinition(campaignState.selectedStage),
    [campaignState.selectedStage]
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
    () => getStagesInRange(subTierStart, subTierEnd),
    [subTierStart, subTierEnd]
  );

  const defeatedSet = useMemo(
    () => new Set(campaignState.defeatedStages),
    [campaignState.defeatedStages]
  );

  const isSelectedStageUnlocked =
    selectedStageDef.stageNumber <= campaignState.highestUnlockedStage;
  const isSelectedStageDefeated = defeatedSet.has(selectedStageDef.stageNumber);

  const leadHero = campaignState.campaignDeck.leadHeroId
    ? allCards.find((c) => c.id === campaignState.campaignDeck.leadHeroId) ?? null
    : null;

  const isScorchedTheme = viewedAct.actNumber >= 2;
  const mapBackdropUrl = isScorchedTheme
    ? '/assets/aistudio/terrabane_lvl4_location_bg.jpg'
    : '/assets/aistudio/terrabane_lvl3_location_bg.jpg';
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

  const handleInlineFightClick = (
    e: React.MouseEvent,
    stage: CampaignStageDefinition
  ) => {
    e.stopPropagation();
    if (stage.stageNumber > campaignState.highestUnlockedStage) return;
    if (!leadHero) {
      onSelectStage(stage.stageNumber);
      setActiveTab('deck-edit');
      return;
    }
    onStartStageBattle(stage);
  };

  const pathPointsSvg = NODE_POSITIONS.map(
    (p) => `${(p.x / 100) * 1000},${(p.y / 100) * 560}`
  ).join(' L ');

  return (
    <div className="min-h-[100dvh] w-full bg-[#080a0f] text-[#f3ead8] flex flex-col overflow-x-hidden">
      {/* TOP ATMOSPHERIC HEADER BANNER (Matches Reference) */}
      <header className="relative border-b-2 border-[#6e5332] bg-[#0e0c0b] overflow-hidden">
        {/* Dual-tone Atmospheric Landscape Glow Strip behind Header */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none opacity-45"
          style={{
            background:
              'radial-gradient(ellipse 35% 95% at 12% 30%, rgba(16, 185, 129, 0.32), transparent 72%), radial-gradient(ellipse 38% 95% at 88% 35%, rgba(234, 88, 12, 0.34), transparent 72%), linear-gradient(180deg, rgba(16,14,12,0.45) 0%, rgba(11,10,9,0.96) 100%)',
          }}
        />

        <div className="relative z-10 max-w-[1460px] mx-auto px-3 sm:px-6 pt-3 pb-3.5">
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
            className={`flex-1 lg:flex-none px-4 py-3.5 rounded-lg border-2 font-display text-xs font-extrabold tracking-wider flex items-center justify-between gap-2 cursor-pointer transition-all whitespace-nowrap shadow-[0_8px_18px_rgba(0,0,0,0.65)] ${
              activeTab === 'deck-edit'
                ? 'bg-gradient-to-b from-[#4d341a] via-[#342211] to-[#21150a] border-amber-400 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.32)]'
                : 'bg-gradient-to-b from-[#231d17] to-[#15110e] border-[#6a5234] text-[#dfd1ba] hover:border-amber-400/80'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-amber-300 shrink-0" />
              DECK EDIT
            </span>
            <span className="font-mono-nums text-[11px] text-amber-300">
              {campaignState.campaignDeck.cardIds.length}/{CAMPAIGN_MAX_DECK_SIZE}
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
                  {/* Subtle Painted Location Backdrop blended into Map Terrain */}
                  <img
                    src={mapBackdropUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity pointer-events-none"
                  />

                  {/* Scenic Illustrated Terrain SVG (Verdant Wilds vs Scorched Chasm) */}
                  <svg
                    viewBox="0 0 1000 560"
                    preserveAspectRatio="none"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="mapSkyGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop
                          offset="0%"
                          stopColor={isScorchedTheme ? '#241413' : '#1b2e21'}
                        />
                        <stop
                          offset="55%"
                          stopColor={isScorchedTheme ? '#201313' : '#263827'}
                        />
                        <stop
                          offset="100%"
                          stopColor={isScorchedTheme ? '#180e0e' : '#1d1614'}
                        />
                      </linearGradient>
                      <linearGradient id="mapRiverGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor={isScorchedTheme ? '#fb923c' : '#7dd3fc'}
                          stopOpacity="0.65"
                        />
                        <stop
                          offset="100%"
                          stopColor={isScorchedTheme ? '#dc2626' : '#0284c7'}
                          stopOpacity="0.45"
                        />
                      </linearGradient>
                      <filter id="glowTrail" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    <rect width="1000" height="560" fill="url(#mapSkyGrad)" opacity="0.88" />

                    {/* Distant Mountain Ridge Horizon */}
                    <path
                      d="M0 115 L95 70 L205 110 L330 62 L465 102 L610 58 L750 108 L885 52 L1000 95 L1000 0 L0 0 Z"
                      fill={isScorchedTheme ? '#180f10' : '#16221c'}
                      opacity="0.85"
                    />

                    {/* Forest Canopy / Crag Plateaus on Left & Center */}
                    <ellipse
                      cx="145"
                      cy="245"
                      rx="160"
                      ry="135"
                      fill={isScorchedTheme ? '#2d1916' : '#1e3522'}
                      opacity="0.65"
                    />
                    <ellipse
                      cx="350"
                      cy="380"
                      rx="185"
                      ry="120"
                      fill={isScorchedTheme ? '#291614' : '#263d25'}
                      opacity="0.55"
                    />

                    {/* Winding Central River or Magma Chasm */}
                    <path
                      d="M 485 35 C 540 165, 425 300, 515 560 L 570 560 C 480 300, 580 165, 520 35 Z"
                      fill="url(#mapRiverGrad)"
                    />
                    {/* Ancient Stone Bridge crossing the River */}
                    <rect
                      x="475"
                      y="246"
                      width="72"
                      height="24"
                      rx="4"
                      transform="rotate(-14 510 258)"
                      fill="#5a5247"
                      stroke="#91836e"
                      strokeWidth="2"
                    />

                    {/* Stone Ruins & Forgotten Outpost Silhouettes */}
                    <g opacity="0.72" fill="#3a3834" stroke="#686054" strokeWidth="1.5">
                      <rect x="255" y="102" width="38" height="44" rx="2" />
                      <rect x="300" y="114" width="22" height="32" rx="2" />
                      <rect x="385" y="155" width="46" height="36" rx="2" />
                    </g>

                    {/* Hunter Palisade & Tents (Upper Mid-Right) */}
                    <g opacity="0.75">
                      <ellipse
                        cx="640"
                        cy="132"
                        rx="68"
                        ry="34"
                        fill="#352a1e"
                        stroke="#73583a"
                        strokeWidth="3"
                      />
                      <polygon points="622,125 640,98 658,125" fill="#8b6944" />
                      <polygon points="655,132 670,108 685,132" fill="#775838" />
                    </g>

                    {/* Eastern Volcanic Scorched Border & Chained Citadel Zone */}
                    <path
                      d="M 745 0 L 1000 0 L 1000 560 L 705 560 C 745 410, 720 215, 745 0 Z"
                      fill={isScorchedTheme ? '#24100f' : '#251513'}
                      opacity="0.76"
                    />
                    {/* Lava fissure glow on lower right */}
                    <path
                      d="M 795 560 C 835 470, 865 420, 910 345 L 938 355 C 895 435, 865 480, 835 560 Z"
                      fill="#ea580c"
                      opacity="0.45"
                    />

                    {/* Boss Citadel Silhouette (Top Right) */}
                    <g opacity="0.82">
                      <polygon points="845,195 865,118 885,195" fill="#1e1b20" />
                      <polygon points="880,202 910,85 940,202" fill="#272228" />
                      <polygon points="930,195 950,125 970,195" fill="#1e1b20" />
                      <rect
                        x="835"
                        y="190"
                        width="138"
                        height="58"
                        rx="4"
                        fill="#171418"
                        stroke="#5b472f"
                        strokeWidth="2"
                      />
                    </g>

                    {/* Heavy Iron Chains leading to Citadel & Next Act */}
                    <path
                      d="M 650 436 L 875 245 M 650 436 L 895 445 M 875 245 L 895 445"
                      stroke="#6d6862"
                      strokeWidth="5"
                      strokeDasharray="12 7"
                      opacity="0.8"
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
                      opacity="0.88"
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
                    const isBoss =
                      stage.stageType === 'boss' || stage.stageType === 'final-boss';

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
                            className="relative w-[178px] sm:w-[196px] rounded-lg border-2 border-amber-300 bg-gradient-to-b from-[#163638]/95 via-[#0f2326]/95 to-[#0a1417]/95 px-3 pt-4 pb-2.5 text-center shadow-[0_0_28px_rgba(34,211,238,0.52)] cursor-pointer"
                          >
                            {/* Top Glowing Node Crest */}
                            <div
                              className={`absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full border-2 flex items-center justify-center shadow-lg ${
                                isDefeated
                                  ? 'bg-[#173624] border-emerald-400 text-emerald-200'
                                  : 'bg-gradient-to-b from-cyan-400 to-teal-600 border-amber-300 text-[#05181c] shadow-[0_0_14px_rgba(34,211,238,0.85)]'
                              }`}
                            >
                              {isDefeated ? (
                                <Check className="w-4 h-4" />
                              ) : (
                                <span className="font-mono-nums text-xs font-black">
                                  {stage.stageNumber}
                                </span>
                              )}
                            </div>

                            <div className="font-display text-[11px] font-extrabold tracking-wider text-[#f3cf88] leading-tight">
                              STAGE {stage.stageNumber}:
                            </div>
                            <div className="font-display text-[11px] font-bold tracking-wide text-white truncate">
                              {stage.title}
                            </div>
                            <div className="text-[9.5px] text-[#c7d3cc] mt-0.5 font-mono-nums">
                              ENEMY LVL {stage.enemyLevel} · REWARD: CARD PACK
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
                          {/* Node Medallion (Boss Skull or Stage Orb) */}
                          <div
                            className={`${
                              isBoss
                                ? 'w-12 h-12 sm:w-14 sm:h-14'
                                : 'w-9 h-9 sm:w-10 sm:h-10'
                            } rounded-full border-2 flex items-center justify-center shadow-xl transition-colors ${
                              isBoss
                                ? isDefeated
                                  ? 'bg-[#1a3324] border-emerald-400 text-emerald-200'
                                  : isUnlocked
                                    ? 'bg-gradient-to-b from-[#4a1914] to-[#230c0b] border-amber-300 text-amber-200 shadow-[0_0_24px_rgba(245,158,11,0.65)]'
                                    : 'bg-gradient-to-b from-[#2b1a16] to-[#171112] border-[#8b6b42] text-[#d6a968]'
                                : isCurrentFrontier
                                  ? 'bg-[#14353d] border-cyan-300 text-cyan-100 shadow-[0_0_20px_rgba(34,211,238,0.6)]'
                                  : isDefeated
                                    ? 'bg-[#173222] border-emerald-400 text-emerald-200'
                                    : isUnlocked
                                      ? 'bg-[#2a2117] border-amber-400 text-amber-100'
                                      : 'bg-[#171d18]/90 border-[#5e6e58] text-[#b4c7af]'
                            } ${
                              isSelected
                                ? 'ring-2 ring-amber-300 ring-offset-2 ring-offset-[#121614]'
                                : ''
                            }`}
                          >
                            {isDefeated ? (
                              <Check className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300" />
                            ) : isBoss ? (
                              <Skull className="w-6 h-6 sm:w-7 sm:h-7 text-amber-300" />
                            ) : !isUnlocked ? (
                              <span className="font-mono-nums text-[11px] font-bold opacity-80">
                                {stage.stageNumber}
                              </span>
                            ) : stage.stageType === 'ally' ? (
                              <Users className="w-4 h-4 text-amber-200" />
                            ) : (
                              <span className="font-mono-nums text-xs font-extrabold">
                                {stage.stageNumber}
                              </span>
                            )}
                          </div>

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

                  {/* Enemy / Boss Portrait Slot (Empty until user assigns!) */}
                  <div className="relative rounded-lg border-2 border-[#6e5536] bg-[#0a0d12] overflow-hidden shadow-inner">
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
                    {selectedStageDef.enemyAssigned && selectedStageDef.enemyHeroId ? (
                      <div className="relative z-10 py-10 px-4 text-center text-sm font-bold text-amber-200">
                        Assigned Boss:{' '}
                        {allCards.find((c) => c.id === selectedStageDef.enemyHeroId)?.name ??
                          selectedStageDef.enemyHeroId}
                      </div>
                    ) : (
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
                    )}
                  </div>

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
                  <div className="fantasy-inset rounded-lg p-3 text-center space-y-1">
                    <div className="font-display text-xs font-bold tracking-[0.16em] text-[#d9c5a0]">
                      DECK REQUIREMENT:
                    </div>
                    <div className="text-sm font-bold text-[#f3ead8]">
                      {CAMPAIGN_MAX_DECK_SIZE} Cards Max
                    </div>
                    <div className="text-xs text-[#b8aa93]">
                      {leadHero
                        ? `Hero: ${leadHero.name} · ${campaignState.campaignDeck.cardIds.length}/${CAMPAIGN_MAX_DECK_SIZE} Cards`
                        : '(Empty / Choose Hero)'}
                    </div>
                  </div>
                </div>

                {/* MISSION ACTIONS */}
                <div className="space-y-2 pt-1">
                  {!leadHero ? (
                    <button
                      type="button"
                      onClick={() => setActiveTab('deck-edit')}
                      className="w-full btn-bronze-orange py-3.5 px-4 rounded-lg font-display text-xs sm:text-sm font-extrabold tracking-wider text-white cursor-pointer"
                    >
                      CHOOSE HERO &amp; ENTER (DECK EDIT)
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={!isSelectedStageUnlocked}
                        onClick={() => onStartStageBattle(selectedStageDef)}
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
                    Rules: {CAMPAIGN_MAX_DECK_SIZE} Cards Limit
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'deck-edit' && (
            <CampaignDeckEditPanel
              campaignDeck={campaignState.campaignDeck}
              unlockedCardIds={campaignState.unlockedCardIds}
              allCards={allCards}
              cachedArtMap={cachedArtMap}
              heroConfig={heroConfig}
              onUpdateDeck={onUpdateCampaignDeck}
              selectedStageNumber={selectedStageDef.stageNumber}
              onBackToMap={() => setActiveTab('map')}
              onStartMissionBattle={
                isSelectedStageUnlocked
                  ? () => onStartStageBattle(selectedStageDef)
                  : undefined
              }
            />
          )}

          {activeTab === 'rewards' && (
            <CampaignPackOpeningView
              unopenedPacks={campaignState.unopenedPacks}
              unlockedCardIds={campaignState.unlockedCardIds}
              allCards={allCards}
              cachedArtMap={cachedArtMap}
              onOpenPack={onOpenPack}
              onReturnToCampaign={() => setActiveTab('map')}
            />
          )}

          {activeTab === 'enemy-preview' && (
            <div className="fantasy-panel rounded-xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#5b472f]/70 pb-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f3cf88]">
                    ENEMY DECK PREVIEW · STAGE {selectedStageDef.stageNumber} (
                    {selectedStageDef.title})
                  </h2>
                  <p className="text-xs sm:text-sm text-[#c8b99f] mt-0.5">
                    Boss commanders and enemy squads are intentionally left empty until you specify which boss and cards appear on each stage.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className="btn-bronze-gold px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer"
                >
                  Back to Map
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                <div className="md:col-span-4 fantasy-inset rounded-xl p-5 flex flex-col items-center justify-center text-center gap-3 min-h-[220px]">
                  <Crown className="w-8 h-8 text-[#8f7a5b]" />
                  <div className="font-display text-sm font-bold text-[#e5cfa0]">
                    ENEMY BOSS / HERO SLOT
                  </div>
                  <div className="text-xs text-[#9b8b73]">
                    {selectedStageDef.enemyAssigned && selectedStageDef.enemyHeroId
                      ? allCards.find((c) => c.id === selectedStageDef.enemyHeroId)?.name
                      : 'Empty · Awaiting Boss Assignment'}
                  </div>
                </div>

                <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {Array.from({ length: CAMPAIGN_MAX_DECK_SIZE }, (_, idx) => {
                    const cardId = selectedStageDef.enemyCardIds[idx];
                    const card = cardId
                      ? allCards.find((c) => c.id === cardId) ?? null
                      : null;
                    return (
                      <div
                        key={`enemy-preview-slot-${idx}`}
                        className="rounded-lg border border-dashed border-[#4e3d29] bg-[#0b0d12]/80 p-3 flex flex-col items-center justify-center text-center min-h-[104px] gap-1"
                      >
                        <Shield className="w-4 h-4 text-[#6d5c46]" />
                        <div className="text-[10px] font-display font-bold text-[#9c8c74]">
                          ENEMY SLOT {idx + 1}
                        </div>
                        <div className="text-[11px] text-[#7a6b56]">
                          {card ? card.name : 'Empty / TBD'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
