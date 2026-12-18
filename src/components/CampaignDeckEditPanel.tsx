import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Lock,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import type { CampaignDeck, CardData, HeroFieldConfig } from '../types/game';
import {
  CAMPAIGN_MAX_DECK_SIZE,
  CAMPAIGN_TEST_HERO_ID,
  addCardToCampaignDeck,
  removeCardFromCampaignDeck,
  setCampaignLeadHero,
} from '../game/campaignLogic';
import { DEFAULT_HERO_CONFIG, isCardHero } from '../game/heroLogic';
import { GameCard } from './GameCard';
import { getCardStyleSpec } from '../game/cardForgeStyles';
import { useDragToSlide } from '../utils/useDragToSlide';

interface CampaignDeckEditPanelProps {
  campaignDeck: CampaignDeck;
  unlockedCardIds: string[];
  allCards: CardData[];
  cachedArtMap: Record<string, string>;
  heroConfig?: HeroFieldConfig;
  onUpdateDeck: (nextDeck: CampaignDeck) => void;
  onStartMissionBattle?: () => void;
  onBackToMap: () => void;
  selectedStageNumber: number;
}

export const CampaignDeckEditPanel: React.FC<CampaignDeckEditPanelProps> = ({
  campaignDeck,
  unlockedCardIds,
  allCards,
  cachedArtMap,
  heroConfig = DEFAULT_HERO_CONFIG,
  onUpdateDeck,
  onStartMissionBattle,
  onBackToMap,
  selectedStageNumber,
}) => {
  const unlockedSet = new Set(unlockedCardIds);

  // Test hero: the test hero card, or any designated hero from the unlocked set,
  // or the first available unlocked card.
  const testHeroCard =
    allCards.find((c) => c.id === CAMPAIGN_TEST_HERO_ID) ??
    allCards.find((c) => isCardHero(c, heroConfig) && unlockedSet.has(c.id)) ??
    allCards[0] ??
    null;

  const leadHero = campaignDeck.leadHeroId
    ? allCards.find((c) => c.id === campaignDeck.leadHeroId) ?? null
    : null;

  // Heroes available right now: only characters designated as Heroes (Libraries -> Heroes)
  // that are either the Test Hero or unlocked from Campaign Packs.
  const selectableHeroes = allCards.filter(
    (card) =>
      isCardHero(card, heroConfig) &&
      (card.id === testHeroCard?.id || unlockedSet.has(card.id))
  );

  // All unlocked cards from campaign packs.
  const allUnlockedCards = allCards.filter((c) => unlockedSet.has(c.id));

  const deckSlide = useDragToSlide({ enabled: true });
  const poolSlide = useDragToSlide({ enabled: true });

  const deckSlotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const poolCardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const lastDeckSlotRef = useRef<{ cardId: string; slotIdx: number } | null>(null);

  const [highlightedSlotIdx, setHighlightedSlotIdx] = useState<number | null>(null);
  const [highlightedPoolCardId, setHighlightedPoolCardId] = useState<string | null>(null);
  const [locatorNotice, setLocatorNotice] = useState<string | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      deckSlide.refreshScrollBounds();
      poolSlide.refreshScrollBounds();
    });
    return () => window.cancelAnimationFrame(id);
  }, [
    campaignDeck.cardIds.length,
    allUnlockedCards.length,
    deckSlide.refreshScrollBounds,
    poolSlide.refreshScrollBounds,
  ]);

  const scrollHorizontallyToEl = (
    container: HTMLDivElement | null,
    target: HTMLElement | null
  ) => {
    if (!container || !target) return;
    const cRect = container.getBoundingClientRect();
    const tRect = target.getBoundingClientRect();
    const nextLeft =
      container.scrollLeft + (tRect.left - cRect.left) - (cRect.width - tRect.width) / 2;
    container.scrollTo({ left: Math.max(0, nextLeft), behavior: 'smooth' });
  };

  const locateInDeck = useCallback(
    (card: CardData) => {
      const matches: number[] = [];
      for (let i = 0; i < campaignDeck.cardIds.length; i++) {
        if (campaignDeck.cardIds[i] === card.id) matches.push(i);
      }
      if (matches.length === 0) {
        setLocatorNotice(`${card.name} is not in your active deck yet.`);
        return;
      }
      const prev = lastDeckSlotRef.current;
      let pick = matches[0];
      if (prev && prev.cardId === card.id) {
        const nextMatch = matches.find((idx) => idx > prev.slotIdx);
        pick = nextMatch !== undefined ? nextMatch : matches[0];
      }
      lastDeckSlotRef.current = { cardId: card.id, slotIdx: pick };
      scrollHorizontallyToEl(deckSlide.containerRef.current, deckSlotRefs.current[pick]);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
      setHighlightedPoolCardId(null);
      setHighlightedSlotIdx(pick);
      setLocatorNotice(`Located ${card.name} in Slot ${pick + 1}.`);
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedSlotIdx(null);
        highlightTimerRef.current = null;
      }, 2200);
    },
    [campaignDeck.cardIds, deckSlide.containerRef]
  );

  const locateInPool = useCallback(
    (card: CardData) => {
      const el = poolCardRefs.current.get(card.id) ?? null;
      if (!el) {
        setLocatorNotice(`${card.name} is not in the unlocked campaign pool.`);
        return;
      }
      scrollHorizontallyToEl(poolSlide.containerRef.current, el);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
      setHighlightedSlotIdx(null);
      setHighlightedPoolCardId(card.id);
      setLocatorNotice(`Located ${card.name} in Campaign Pool.`);
      highlightTimerRef.current = window.setTimeout(() => {
        setHighlightedPoolCardId(null);
        highlightTimerRef.current = null;
      }, 2200);
    },
    [poolSlide.containerRef]
  );

  const handleSelectHero = (heroId: string | null) => {
    onUpdateDeck(setCampaignLeadHero(campaignDeck, heroId));
  };

  const handleAddCard = (cardId: string) => {
    onUpdateDeck(addCardToCampaignDeck(campaignDeck, cardId));
  };

  const handleRemoveSlot = (slotIdx: number) => {
    onUpdateDeck(removeCardFromCampaignDeck(campaignDeck, slotIdx));
  };

  const handleClearDeck = () => {
    onUpdateDeck({ leadHeroId: null, cardIds: [] });
  };

  const deckCount = campaignDeck.cardIds.length;

  return (
    <div className="space-y-6">
      {/* Top Rules & Actions Strip */}
      <div className="fantasy-panel rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f3cf88]">
              CAMPAIGN DECK EDIT · {CAMPAIGN_MAX_DECK_SIZE}-CARD MAX RULE
            </h2>
            <span className="text-xs font-mono-nums font-bold text-amber-300">
              {deckCount} / {CAMPAIGN_MAX_DECK_SIZE} Cards
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#c8b99f]">
            Starts with Terrabane&apos;s 8-card squad. Equip your Lead Hero and expand up to{' '}
            <strong>{CAMPAIGN_MAX_DECK_SIZE} cards max</strong> from your unlocked campaign pool.
          </p>
          {locatorNotice && (
            <p className="text-xs text-amber-300 font-semibold">{locatorNotice}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleClearDeck}
            className="btn-bronze-stone px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset to Empty
          </button>
          <button
            type="button"
            onClick={onBackToMap}
            className="btn-bronze-gold px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer"
          >
            Save &amp; Back to Map
          </button>
          {onStartMissionBattle && (
            <button
              type="button"
              disabled={!leadHero}
              onClick={onStartMissionBattle}
              className="btn-bronze-orange px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider text-white flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Swords className="w-3.5 h-3.5" />
              Fight Stage {selectedStageNumber}
            </button>
          )}
        </div>
      </div>

      {/* Lead Hero + Active Deck Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lead Hero Slot */}
        <div className="lg:col-span-4 fantasy-panel rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[#5b472f]/60 pb-2.5">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-amber-300" />
              <span className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
                LEAD HERO SLOT
              </span>
            </div>
            {leadHero && (
              <button
                type="button"
                onClick={() => handleSelectHero(null)}
                className="text-[11px] text-rose-300 hover:text-rose-200 cursor-pointer flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>

          {leadHero ? (
            <div
              className="flex flex-col items-center gap-2 cursor-pointer"
              onMouseDown={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  e.stopPropagation();
                  locateInPool(leadHero);
                }
              }}
              onAuxClick={(e) => {
                if (e.button === 1) {
                  e.preventDefault();
                  e.stopPropagation();
                }
              }}
              title="Middle-click to locate Lead Hero in Campaign Pool"
            >
              <div className="scale-[0.86] origin-top -mb-10">
                <GameCard
                  card={leadHero}
                  cachedArtMap={cachedArtMap}
                  socketLayout="none"
                  showPowerLabel={
                    getCardStyleSpec(leadHero.cardStyle).layout === 'crest-bar'
                  }
                />
              </div>
              <div className="text-xs text-emerald-300 font-semibold pt-2">
                Hero Ready · {leadHero.name}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border-2 border-dashed border-[#695236] bg-[#0a0d12]/85 py-10 px-4 text-center space-y-2">
              <Shield className="w-9 h-9 text-[#8b7658] mx-auto" />
              <div className="font-display text-sm font-bold text-[#e5cfa0]">
                Empty / Choose Hero
              </div>
              <p className="text-xs text-[#9c8c74]">
                Select a Hero below before entering battle. Field hero upgrades will plug into this slot in the next campaign phase.
              </p>
            </div>
          )}

          {/* Selectable Heroes */}
          <div className="space-y-2 pt-2 border-t border-[#4a3926]/60">
            <div className="text-[11px] font-display font-bold tracking-wider text-[#b8aa93]">
              DESIGNATED HEROES ONLY (LIBRARIES → HEROES)
            </div>
            <div className="grid grid-cols-1 gap-2">
              {selectableHeroes.map((hero) => {
                const isSelected = hero.id === campaignDeck.leadHeroId;
                const isTest = hero.id === testHeroCard?.id && !unlockedSet.has(hero.id);
                return (
                  <button
                    key={hero.id}
                    type="button"
                    onClick={() => handleSelectHero(hero.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-[#342616] border-amber-400 text-amber-100'
                        : 'bg-[#120f0c] border-[#4f3d28] text-[#dfd1ba] hover:border-amber-500/70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-display text-xs font-bold truncate">
                        {hero.name}
                      </div>
                      <div className="text-[11px] text-[#a5957d]">
                        {isTest ? 'Test Hero Card' : 'Unlocked Campaign Hero'} · PWR {hero.power}
                      </div>
                    </div>
                    <span className="text-[11px] font-display font-bold text-amber-300 shrink-0">
                      {isSelected ? 'EQUIPPED' : 'CHOOSE'}
                    </span>
                  </button>
                );
              })}

              {/* Empty Hero Placeholders awaiting user specification */}
              <div className="px-3 py-2.5 rounded-lg border border-dashed border-[#463623] bg-[#0b0d11]/70 text-[11px] text-[#85755f] flex items-center justify-between">
                <span>Future Campaign Heroes</span>
                <span>Empty · Pending Assignment</span>
              </div>
            </div>
          </div>
        </div>

        {/* Active Deck Slots + Campaign Pool */}
        <div className="lg:col-span-8 space-y-6">
          <div className="fantasy-panel rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5b472f]/60 pb-2.5">
              <div>
                <div className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
                  ACTIVE CAMPAIGN DECK ({CAMPAIGN_MAX_DECK_SIZE} SLOTS MAX)
                </div>
                <div className="text-[11px] text-[#9c8c74]">
                  Drag to slide · Middle-click a card to locate it in Campaign Pool
                </div>
              </div>
              <span className="text-xs font-mono-nums text-[#cfc0a7]">
                {deckCount} / {CAMPAIGN_MAX_DECK_SIZE} Filled
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Slide active deck left"
                disabled={!deckSlide.canScrollLeft}
                onClick={() => deckSlide.slideBy(-300)}
                className="hidden sm:flex w-7 h-24 rounded-md border border-[#5b472f] bg-[#16120f]/95 hover:border-amber-400 text-amber-200 items-center justify-center shrink-0 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <div
                ref={deckSlide.setContainerRef}
                {...deckSlide.containerProps}
                className={`flex-1 flex gap-3 overflow-x-auto forge-gallery-scroll py-2 px-1 select-none ${
                  deckSlide.isSliding ? 'cursor-grabbing' : 'cursor-grab'
                }`}
              >
                {Array.from({ length: Math.max(8, Math.min(CAMPAIGN_MAX_DECK_SIZE, deckCount + 1)) }, (_, slotIdx) => {
                  const cardId = campaignDeck.cardIds[slotIdx];
                  const card = cardId ? allCards.find((c) => c.id === cardId) ?? null : null;
                  const isHighlighted = highlightedSlotIdx === slotIdx;
                  return (
                    <div
                      key={`campaign-deck-slot-${slotIdx}`}
                      ref={(el) => {
                        deckSlotRefs.current[slotIdx] = el;
                      }}
                      onMouseDown={(e) => {
                        if (card && e.button === 1) {
                          e.preventDefault();
                          e.stopPropagation();
                          locateInPool(card);
                        }
                      }}
                      onAuxClick={(e) => {
                        if (e.button === 1) {
                          e.preventDefault();
                          e.stopPropagation();
                        }
                      }}
                      className={`shrink-0 w-[142px] rounded-lg border p-2.5 flex flex-col justify-between min-h-[124px] transition-all ${
                        isHighlighted
                          ? 'ring-4 ring-amber-300 border-amber-200 bg-amber-500/15 shadow-[0_0_24px_rgba(251,191,36,0.9)] animate-pulse'
                          : card
                            ? 'bg-[#19140f] border-amber-500/60'
                            : 'bg-[#0b0e13]/75 border-dashed border-[#4a3926]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-display font-bold text-[#9c8c74]">
                        <span>SLOT {slotIdx + 1}</span>
                        {card && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(slotIdx)}
                            className="text-rose-300 hover:text-rose-200 cursor-pointer"
                            title="Remove from Campaign Deck"
                          >
                            Remove
                          </button>
                        )}
                      </div>

                      {card ? (
                        <div className="mt-2 space-y-1">
                          <div className="font-display text-xs font-bold text-[#f4dfba] leading-tight">
                            {card.name}
                          </div>
                          <div className="text-[11px] text-[#b8aa93] tabular-nums">
                            PWR {card.power} · ATK {card.attack} · HP {card.health}
                          </div>
                          <div className="text-[10px] text-amber-300">{card.rarity}</div>
                        </div>
                      ) : (
                        <div className="my-auto text-center text-[11px] text-[#766753]">
                          Empty Slot
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <button
                type="button"
                aria-label="Slide active deck right"
                disabled={!deckSlide.canScrollRight}
                onClick={() => deckSlide.slideBy(300)}
                className="hidden sm:flex w-7 h-24 rounded-md border border-[#5b472f] bg-[#16120f]/95 hover:border-amber-400 text-amber-200 items-center justify-center shrink-0 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Campaign Collection Pool */}
          <div className="fantasy-panel rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#5b472f]/60 pb-2.5">
              <div>
                <div className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
                  CAMPAIGN POOL · ALL UNLOCKED CARDS (+ REWARD CARDS)
                </div>
                <p className="text-xs text-[#b8aa93]">
                  Drag to slide · Middle-click any card to locate and highlight it in Active Deck.
                </p>
              </div>
              <span className="text-xs font-mono-nums text-amber-300">
                {allUnlockedCards.length} Unlocked
              </span>
            </div>

            {allUnlockedCards.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#4d3c28] bg-[#0a0d12]/80 p-6 text-center space-y-2">
                <Sparkles className="w-7 h-7 text-amber-300/70 mx-auto" />
                <div className="font-display text-sm font-bold text-[#ead7b4]">
                  Campaign Card Pool Is Empty
                </div>
                <p className="text-xs text-[#a5967e] max-w-lg mx-auto">
                  Choose a Hero on the left and defeat missions on the Campaign Map to earn 3-card reward packs. Opened cards unlock here so you can build your deck.
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Slide campaign pool left"
                  disabled={!poolSlide.canScrollLeft}
                  onClick={() => poolSlide.slideBy(-300)}
                  className="hidden sm:flex w-7 h-24 rounded-md border border-[#5b472f] bg-[#16120f]/95 hover:border-amber-400 text-amber-200 items-center justify-center shrink-0 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div
                  ref={poolSlide.setContainerRef}
                  {...poolSlide.containerProps}
                  className={`flex-1 flex gap-3 overflow-x-auto forge-gallery-scroll py-2 px-1 select-none ${
                    poolSlide.isSliding ? 'cursor-grabbing' : 'cursor-grab'
                  }`}
                >
                  {allUnlockedCards.map((card, idx) => {
                    const isUnlocked = unlockedSet.has(card.id);
                    const isLead = card.id === campaignDeck.leadHeroId;
                    const canAdd =
                      isUnlocked && !isLead && deckCount < CAMPAIGN_MAX_DECK_SIZE;
                    const isHighlighted = highlightedPoolCardId === card.id;
                    return (
                      <div
                        key={`pool-slot-${card.id}`}
                        ref={(el) => {
                          if (el) poolCardRefs.current.set(card.id, el);
                          else poolCardRefs.current.delete(card.id);
                        }}
                        onMouseDown={(e) => {
                          if (e.button === 1) {
                            e.preventDefault();
                            e.stopPropagation();
                            locateInDeck(card);
                          }
                        }}
                        onAuxClick={(e) => {
                          if (e.button === 1) {
                            e.preventDefault();
                            e.stopPropagation();
                          }
                        }}
                        className={`shrink-0 w-[156px] rounded-lg border p-3 flex flex-col justify-between gap-2 transition-all ${
                          isHighlighted
                            ? 'ring-4 ring-amber-300 border-amber-200 bg-amber-500/15 shadow-[0_0_24px_rgba(251,191,36,0.9)] animate-pulse'
                            : isUnlocked
                              ? 'bg-[#17130f] border-[#6d5434]'
                              : 'bg-[#0b0d12]/70 border-dashed border-[#3b2f21] opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] font-display font-bold text-[#9c8c74]">
                          <span>CARD #{idx + 1}</span>
                          <div className="flex items-center gap-1">
                            {isCardHero(card, heroConfig) && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[8px] text-amber-200">
                                HERO
                              </span>
                            )}
                            {!isUnlocked && <Lock className="w-3 h-3 text-[#7a6952]" />}
                          </div>
                        </div>

                        {isUnlocked ? (
                          <>
                            <div>
                              <div className="font-display text-xs font-bold text-[#f3ead8] truncate">
                                {card.name}
                              </div>
                              <div className="text-[11px] text-[#b8aa93] tabular-nums">
                                PWR {card.power} · {card.rarity}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!canAdd}
                              onClick={() => handleAddCard(card.id)}
                              className="w-full btn-bronze-gold py-1.5 rounded text-[11px] font-display font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <Plus className="w-3 h-3" />
                              {isLead
                                ? 'Lead Hero'
                                : deckCount >= CAMPAIGN_MAX_DECK_SIZE
                                  ? `${CAMPAIGN_MAX_DECK_SIZE}/${CAMPAIGN_MAX_DECK_SIZE} Full`
                                  : 'Add to Deck'}
                            </button>
                          </>
                        ) : (
                          <div className="py-3 text-center text-[11px] text-[#7a6b56]">
                            Empty / Locked
                            <div className="text-[10px] text-[#665947] mt-0.5">
                              Earn via Pack
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  aria-label="Slide campaign pool right"
                  disabled={!poolSlide.canScrollRight}
                  onClick={() => poolSlide.slideBy(300)}
                  className="hidden sm:flex w-7 h-24 rounded-md border border-[#5b472f] bg-[#16120f]/95 hover:border-amber-400 text-amber-200 items-center justify-center shrink-0 cursor-pointer disabled:opacity-25 disabled:cursor-not-allowed"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
