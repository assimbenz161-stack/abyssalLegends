import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Layers, Package, Plus, Sparkles } from 'lucide-react';
import type { CampaignPack, CardData, RarityTier } from '../types/game';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { GameCard } from './GameCard';
import { TargetImpactOverlay } from './TargetImpactOverlay';
import { getCardStyleSpec } from '../game/cardForgeStyles';
import { CAMPAIGN_MAX_DECK_SIZE } from '../game/campaignLogic';

interface CampaignPackOpeningViewProps {
  unopenedPacks: CampaignPack[];
  unlockedCardIds: string[];
  deckCardIds?: string[];
  pendingRewardCardIds?: string[];
  allCards: CardData[];
  cachedArtMap: Record<string, string>;
  onOpenPack: (packId: string) => CardData[] | null;
  onClaimRewardCard?: (cardId: string, addToDeck: boolean) => void;
  onAddCardsToDeck?: (cardIds: string[]) => void;
  onOpenDeckEdit?: () => void;
  onReturnToCampaign: () => void;
}

const RARITY_GLOW: Record<
  RarityTier,
  { border: string; glow: string; badge: string; label: string }
> = {
  COMMON: {
    border: 'border-slate-400/70',
    glow: 'shadow-[0_0_24px_rgba(148,163,184,0.35)]',
    badge: 'text-slate-200 bg-slate-800/90 border-slate-500/60',
    label: 'COMMON',
  },
  UNCOMMON: {
    border: 'border-emerald-400/80',
    glow: 'shadow-[0_0_28px_rgba(52,211,153,0.45)]',
    badge: 'text-emerald-200 bg-emerald-950/90 border-emerald-500/60',
    label: 'UNCOMMON',
  },
  RARE: {
    border: 'border-sky-400/85',
    glow: 'shadow-[0_0_30px_rgba(56,189,248,0.5)]',
    badge: 'text-sky-200 bg-sky-950/90 border-sky-400/60',
    label: 'RARE',
  },
  EPIC: {
    border: 'border-purple-400/90',
    glow: 'shadow-[0_0_36px_rgba(192,132,252,0.65)]',
    badge: 'text-purple-200 bg-purple-950/90 border-purple-400/70',
    label: 'EPIC',
  },
  LEGENDARY: {
    border: 'border-amber-300',
    glow: 'shadow-[0_0_44px_rgba(251,191,36,0.75)]',
    badge: 'text-amber-200 bg-amber-950/90 border-amber-400/80',
    label: 'LEGENDARY',
  },
};

function cardHasAcidicCorrosion(card: CardData): boolean {
  return Boolean(
    card.effectSlots?.some((slot) => slot.enabled && slot.effectId === 'acidic-corrosion')
  );
}

export const CampaignPackOpeningView: React.FC<CampaignPackOpeningViewProps> = ({
  unopenedPacks,
  unlockedCardIds,
  deckCardIds = [],
  pendingRewardCardIds = [],
  allCards,
  cachedArtMap,
  onOpenPack,
  onClaimRewardCard,
  onAddCardsToDeck,
  onOpenDeckEdit,
  onReturnToCampaign,
}) => {
  const [revealedCards, setRevealedCards] = useState<CardData[] | null>(null);
  const [openedPackLabel, setOpenedPackLabel] = useState<string | null>(null);
  const [revealStage, setRevealStage] = useState<'idle' | 'bursting' | 'revealed'>('idle');
  const [addedSlots, setAddedSlots] = useState<Record<number, boolean>>({});
  const [deckToast, setDeckToast] = useState<string | null>(null);

  useEffect(() => {
    if (revealStage !== 'bursting') return;
    const timer = window.setTimeout(() => {
      setRevealStage('revealed');
    }, 220);
    return () => window.clearTimeout(timer);
  }, [revealStage]);

  useEffect(() => {
    if (!deckToast) return;
    const timer = window.setTimeout(() => setDeckToast(null), 2400);
    return () => window.clearTimeout(timer);
  }, [deckToast]);

  const cardBackSrc = cachedArtMap['card-back'] || BUNDLED_ART_URLS.cardBack;
  const deckCountMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const id of deckCardIds) {
      map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [deckCardIds]);

  const remainingDeckSpace = Math.max(0, CAMPAIGN_MAX_DECK_SIZE - deckCardIds.length);
  const deckIsFull = remainingDeckSpace === 0;

  const handleTriggerOpen = (packId: string, label: string) => {
    const cards = onOpenPack(packId);
    if (!cards || cards.length === 0) return;
    setOpenedPackLabel(label);
    setRevealedCards(cards);
    setAddedSlots({});
    setRevealStage('bursting');
  };

  const handleAddSingleToDeck = (slotIdx: number, card: CardData) => {
    if (!onAddCardsToDeck || deckIsFull) return;
    onAddCardsToDeck([card.id]);
    setAddedSlots((prev) => ({ ...prev, [slotIdx]: true }));
    setDeckToast(`Added ${card.name} to your Campaign Deck!`);
  };

  const handleAddAllRevealedToDeck = () => {
    if (!onAddCardsToDeck || !revealedCards || deckIsFull) return;
    const unadded = revealedCards
      .map((card, idx) => ({ card, idx }))
      .filter(({ idx }) => !addedSlots[idx]);
    const targetList = unadded.length > 0 ? unadded : revealedCards.map((card, idx) => ({ card, idx }));
    const toAdd = targetList.slice(0, remainingDeckSpace);
    if (toAdd.length === 0) return;

    onAddCardsToDeck(toAdd.map(({ card }) => card.id));
    setAddedSlots((prev) => {
      const next = { ...prev };
      for (const { idx } of toAdd) next[idx] = true;
      return next;
    });
    const firstName = toAdd[0].card.name;
    const allSame = toAdd.every(({ card }) => card.id === toAdd[0].card.id);
    setDeckToast(
      allSame
        ? `Added ${toAdd.length}× ${firstName} to your Campaign Deck!`
        : `Added ${toAdd.length} reward cards to your Campaign Deck!`
    );
  };

  return (
    <div className="relative rounded-xl border border-[#5b472f] bg-[#0d1117] overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
      {/* Subtle Dungeon Chamber Stone Backdrop */}
      <div
        className="absolute inset-0 opacity-25 bg-cover bg-center pointer-events-none"
        style={{ backgroundImage: `url(${cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b0e13]/85 via-[#0f141c]/80 to-[#090b10]/95 pointer-events-none" />

      <div className="relative z-10 p-5 sm:p-7 space-y-6">
        {/* Top Banner */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#5b472f]/70 pb-4">
          <div>
            <div className="font-display text-lg sm:text-2xl font-bold tracking-[0.14em] text-[#f3cf88]">
              ABYSSAL LEGENDS — PACK OPENING
            </div>
            <p className="text-xs sm:text-sm text-[#c8b99f] mt-0.5">
              {revealStage === 'revealed' && revealedCards
                ? `PACK REVEALED · ${revealedCards.length} CARDS ACQUIRED (${openedPackLabel ?? 'Campaign Pack'})`
                : unopenedPacks.length > 0
                  ? 'Select a reserve pack on the shelf or click Open Next Pack to reveal your reward cards.'
                  : 'Defeat campaign stages to earn new 3-card reward packs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenDeckEdit && (
              <button
                type="button"
                onClick={onOpenDeckEdit}
                className="px-4 py-2.5 rounded-lg border border-emerald-400/70 bg-emerald-950/75 hover:bg-emerald-900/80 font-display text-xs font-bold tracking-wider text-emerald-100 flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Layers className="w-4 h-4 text-emerald-300" />
                DECK ({deckCardIds.length}/{CAMPAIGN_MAX_DECK_SIZE})
              </button>
            )}
            <button
              type="button"
              onClick={onReturnToCampaign}
              className="btn-bronze-gold px-5 py-2.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider text-amber-100 flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" />
              RETURN TO CAMPAIGN
            </button>
          </div>
        </div>

        {/* Deck Toast Confirmation */}
        {deckToast && (
          <div className="rounded-lg border border-emerald-400/80 bg-emerald-950/90 px-4 py-2.5 flex items-center gap-2 text-xs sm:text-sm font-display font-bold tracking-wide text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.28)]">
            <Check className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{deckToast}</span>
          </div>
        )}

        {/* Unclaimed Stage Victory Reward Cards (shows actual card art + Acidic Corrosion aura) */}
        {pendingRewardCardIds.length > 0 && (
          <div className="rounded-xl border-2 border-amber-400/75 bg-gradient-to-r from-[#26190c] via-[#32200e] to-[#26190c] p-4 space-y-3 shadow-[0_0_24px_rgba(245,158,11,0.22)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span className="font-display text-xs sm:text-sm font-extrabold tracking-wider text-amber-200">
                  STAGE REWARD CARDS READY TO CLAIM ({pendingRewardCardIds.length})
                </span>
              </div>
              {onOpenDeckEdit && (
                <button
                  type="button"
                  onClick={onOpenDeckEdit}
                  className="btn-bronze-gold px-3 py-1.5 rounded-lg font-display text-[10.5px] font-bold tracking-wider cursor-pointer"
                >
                  Open Campaign Deck Edit
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-4">
              {pendingRewardCardIds.map((cardId, idx) => {
                const card = allCards.find((c) => c.id === cardId);
                if (!card) return null;
                const hasAcid = cardHasAcidicCorrosion(card);
                return (
                  <div
                    key={`rewards-tab-pending-${cardId}-${idx}`}
                    className="flex items-center gap-3.5 rounded-xl border border-amber-400/70 bg-[#120d08]/95 p-3"
                  >
                    <div className="relative w-[84px] shrink-0">
                      <div className="scale-[0.42] origin-top-left -mb-[148px] -mr-[112px]">
                        <div className="relative">
                          <GameCard
                            card={card}
                            cachedArtMap={cachedArtMap}
                            socketLayout="none"
                            showPowerLabel={
                              getCardStyleSpec(card.cardStyle).layout === 'crest-bar'
                            }
                          />
                          {hasAcid && (
                            <TargetImpactOverlay
                              artworkId="acidic-corrosion-layer"
                              variant="board"
                              speed={1.0}
                              transparency={90}
                            />
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-left space-y-1.5">
                      <div className="font-display text-xs font-extrabold text-amber-100">
                        {card.name}
                      </div>
                      <div className="text-[10px] font-mono-nums text-[#cbbba0]">
                        PWR {card.power} · ATK {card.attack} · HP {card.health}
                      </div>
                      {hasAcid && (
                        <div className="text-[9.5px] font-display font-bold tracking-wider text-lime-300">
                          ACIDIC CORROSION · GENERAL LAYER
                        </div>
                      )}
                      {onClaimRewardCard && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onClaimRewardCard(cardId, false)}
                            className="px-2.5 py-1 rounded border border-amber-400/60 bg-[#21180f] hover:border-amber-300 text-[10px] font-display font-bold text-amber-200 cursor-pointer"
                          >
                            Claim to Pool
                          </button>
                          <button
                            type="button"
                            onClick={() => onClaimRewardCard(cardId, true)}
                            disabled={deckIsFull}
                            className="px-2.5 py-1 rounded border border-emerald-400/75 bg-emerald-900/75 hover:bg-emerald-800/85 disabled:opacity-45 text-[10px] font-display font-bold text-emerald-100 cursor-pointer"
                          >
                            + Add to Deck
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left Column: Reserve Packs Shelf + Talking Skull Pedestal */}
          <div className="lg:col-span-4 flex flex-col justify-between gap-5">
            <div className="fantasy-panel rounded-xl p-4 sm:p-5 space-y-4">
              <div className="text-center border-b border-[#5b472f]/60 pb-2.5">
                <div className="font-display text-sm font-bold tracking-wider text-[#f3cf88]">
                  RESERVE PACKS
                </div>
                <div className="text-[11px] text-[#b8aa93]">(3 CARDS EACH)</div>
              </div>

              {unopenedPacks.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#4d3c28] bg-[#0a0d12]/80 py-8 px-4 text-center space-y-2">
                  <Package className="w-8 h-8 text-[#7a6850] mx-auto" />
                  <div className="text-xs font-semibold text-[#c8b99f]">
                    No Reserve Packs Remaining
                  </div>
                  <p className="text-[11px] text-[#8f806b]">
                    Win a battle on the Campaign Map to earn your next 3-card pack.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-2 p-2.5 rounded-lg bg-[#16120e] border border-[#6c5334] shadow-inner">
                    {unopenedPacks.slice(0, 8).map((pack) => (
                      <button
                        key={pack.id}
                        type="button"
                        onClick={() => handleTriggerOpen(pack.id, pack.label)}
                        title={`Open ${pack.label}`}
                        className="group relative aspect-[3/4] rounded-md overflow-hidden border border-amber-400/60 hover:border-amber-300 transition-transform duration-150 hover:-translate-y-1 cursor-pointer shadow-lg"
                      >
                        <img
                          src={cardBackSrc}
                          alt={pack.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-amber-400/0 group-hover:bg-amber-400/15 transition-colors" />
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleTriggerOpen(unopenedPacks[0].id, unopenedPacks[0].label)
                    }
                    className="w-full btn-bronze-orange py-3 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider text-white flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-amber-200" />
                    OPEN NEXT PACK ({unopenedPacks[0].label})
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between text-xs pt-1 border-t border-[#4b3a27]/60 text-[#d8c8ae]">
                <span className="font-display tracking-wider">PACKS REMAINING:</span>
                <span className="font-mono-nums font-bold text-amber-300 text-sm">
                  {unopenedPacks.length}
                </span>
              </div>
            </div>

            {/* Skull Companion + Speech Bubble matching Pack Opening Art */}
            <div className="fantasy-panel rounded-xl p-4 flex items-center gap-4">
              <div className="relative w-20 h-20 shrink-0 rounded-xl bg-[#12161f] border border-[#5b472f] flex items-center justify-center overflow-hidden">
                <svg viewBox="0 0 80 80" className="w-16 h-16" aria-hidden="true">
                  <ellipse cx="40" cy="70" rx="24" ry="5" fill="#090b10" opacity="0.7" />
                  <path
                    d="M22 36 C22 18, 58 18, 58 36 C58 46, 52 50, 50 56 L50 63 L30 63 L30 56 C28 50, 22 46, 22 36 Z"
                    fill="#d8ccb4"
                    stroke="#6b5c46"
                    strokeWidth="2"
                  />
                  <circle cx="32" cy="37" r="6" fill="#181512" />
                  <circle cx="48" cy="37" r="6" fill="#181512" />
                  <circle cx="32" cy="37" r="2.6" fill="#facc15" />
                  <circle cx="48" cy="37" r="2.6" fill="#facc15" />
                  <path d="M38 45 L40 41 L42 45 Z" fill="#181512" />
                  <path
                    d="M33 56 L33 62 M37.5 56 L37.5 62 M42.5 56 L42.5 62 M47 56 L47 62"
                    stroke="#5a4d3c"
                    strokeWidth="1.6"
                  />
                </svg>
              </div>
              <div className="flex-1 rounded-lg bg-[#e9dec6] text-[#241a10] px-4 py-2.5 border border-[#8e6e43] shadow-md">
                <div className="font-display text-sm font-bold">
                  {revealStage === 'revealed'
                    ? 'Reward unlocked! Add it to your deck!'
                    : unopenedPacks.length > 0
                      ? 'Hi! Good luck!'
                      : 'Win a stage for more packs!'}
                </div>
                <div className="text-[11px] text-[#5c462e] mt-0.5">
                  Unlocked Pool: <strong className="tabular-nums">{unlockedCardIds.length}</strong> cards · Deck:{' '}
                  <strong className="tabular-nums">
                    {deckCardIds.length}/{CAMPAIGN_MAX_DECK_SIZE}
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* Right/Center Column: 3-Slot Rune Altar */}
          <div className="lg:col-span-8 fantasy-panel rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-6">
            <div className="text-center">
              <div className="font-display text-base sm:text-lg font-bold tracking-[0.18em] text-[#f3cf88]">
                {revealStage === 'revealed'
                  ? `PACK REVEALED · ${revealedCards?.length ?? 3} REWARD CARDS`
                  : 'RUNE SUMMONING ALTAR'}
              </div>
              <p className="text-xs text-[#b8aa93] mt-1">
                Every opened pack unlocks its reward cards in your Campaign Pool — click <strong className="text-emerald-300">+ Add to Deck</strong> on any revealed card to equip it right away.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 items-end justify-items-center py-2">
              {[0, 1, 2].map((slotIdx) => {
                const card = revealedCards?.[slotIdx] ?? null;
                const style = card ? RARITY_GLOW[card.rarity] : null;
                const isCenter = slotIdx === 1;
                const hasAcid = card ? cardHasAcidicCorrosion(card) : false;
                const wasAdded = Boolean(addedSlots[slotIdx]);
                const copiesInDeck = card ? deckCountMap.get(card.id) ?? 0 : 0;

                return (
                  <div
                    key={`pack-slot-${slotIdx}`}
                    className={`w-full max-w-[238px] flex flex-col items-center gap-3 transition-all duration-200 ${
                      revealStage === 'bursting'
                        ? 'scale-95 opacity-70'
                        : 'scale-100 opacity-100'
                    } ${isCenter ? 'sm:-translate-y-2' : ''}`}
                  >
                    {card && style ? (
                      <div
                        className={`w-full rounded-xl p-2 border-2 ${
                          hasAcid
                            ? 'border-lime-400/90 shadow-[0_0_32px_rgba(132,204,22,0.55)]'
                            : `${style.border} ${style.glow}`
                        } bg-[#11151d] transition-transform duration-200 space-y-2`}
                      >
                        <div className="flex justify-center">
                          <div className="relative scale-[0.84] origin-top -mb-11">
                            <GameCard
                              card={card}
                              cachedArtMap={cachedArtMap}
                              socketLayout="none"
                              showPowerLabel={
                                getCardStyleSpec(card.cardStyle).layout === 'crest-bar'
                              }
                            />
                            {hasAcid && (
                              <TargetImpactOverlay
                                artworkId="acidic-corrosion-layer"
                                variant="board"
                                speed={1.0}
                                transparency={92}
                              />
                            )}
                          </div>
                        </div>

                        <div className="pt-1 text-center space-y-1">
                          <div className="font-display text-xs font-extrabold tracking-wide text-amber-100 truncate">
                            {card.name}
                          </div>
                          <div className="flex flex-wrap items-center justify-center gap-1.5">
                            <span
                              className={`inline-block px-2 py-0.5 rounded border text-[9px] font-display font-bold tracking-widest ${style.badge}`}
                            >
                              {style.label}
                            </span>
                            {hasAcid && (
                              <span className="inline-block px-2 py-0.5 rounded border border-lime-400/70 bg-lime-950/90 text-[9px] font-display font-bold tracking-wider text-lime-200">
                                ACIDIC CORROSION
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono-nums text-[#cbbba0]">
                            PWR {card.power} · ATK {card.attack} · HP {card.health}
                          </div>
                        </div>

                        {onAddCardsToDeck && (
                          <button
                            type="button"
                            onClick={() => handleAddSingleToDeck(slotIdx, card)}
                            disabled={deckIsFull}
                            className={`w-full py-2 px-3 rounded-lg border font-display text-[11px] font-bold tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all disabled:opacity-45 disabled:cursor-not-allowed ${
                              wasAdded
                                ? 'border-emerald-300 bg-emerald-800/85 hover:bg-emerald-700/90 text-emerald-50 shadow-[0_0_16px_rgba(52,211,153,0.45)]'
                                : 'border-emerald-400/80 bg-emerald-950/90 hover:bg-emerald-800/85 text-emerald-100'
                            }`}
                          >
                            {wasAdded ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-200" />
                                Added to Deck{copiesInDeck > 0 ? ` (×${copiesInDeck})` : ''}
                              </>
                            ) : (
                              <>
                                <Plus className="w-3.5 h-3.5 text-emerald-300" />
                                {deckIsFull
                                  ? 'Deck Full'
                                  : copiesInDeck > 0
                                    ? `Add Copy (×${copiesInDeck})`
                                    : 'Add to Deck'}
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="w-full aspect-[3/4] max-w-[190px] rounded-xl border-2 border-dashed border-[#5c4830] bg-[#0b0e14]/80 flex flex-col items-center justify-center p-4 text-center gap-2">
                        <img
                          src={cardBackSrc}
                          alt={`Slot ${slotIdx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-20 aspect-[3/4] rounded-md object-cover opacity-35 border border-[#7c613d]"
                        />
                        <span className="text-[11px] text-[#9b8b73]">
                          Awaiting Pack Unseal
                        </span>
                      </div>
                    )}

                    {/* Stone Pedestal Label */}
                    <div className="w-full rounded-lg border border-[#7a5d38] bg-gradient-to-b from-[#2b2218] to-[#17120c] py-2 px-3 text-center shadow-inner">
                      <span className="font-display text-xs font-bold tracking-[0.18em] text-[#e7c47a]">
                        SLOT {slotIdx + 1}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Revealed Actions & Pool Summary Strip */}
            <div className="border-t border-[#4b3a27]/70 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#c8b99f]">
                Campaign Collection Unlocked:{' '}
                <strong className="text-amber-200 tabular-nums">
                  {unlockedCardIds.length}
                </strong>{' '}
                cards
                {unlockedCardIds.length > 0 && (
                  <span className="text-[#96866f]">
                    {' '}
                    (
                    {unlockedCardIds
                      .slice(0, 4)
                      .map((id) => allCards.find((c) => c.id === id)?.name ?? id)
                      .join(', ')}
                    {unlockedCardIds.length > 4 ? ` +${unlockedCardIds.length - 4} more` : ''})
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {revealStage === 'revealed' && revealedCards && onAddCardsToDeck && (
                  <button
                    type="button"
                    onClick={handleAddAllRevealedToDeck}
                    disabled={deckIsFull}
                    className="px-4 py-2 rounded-lg border border-emerald-400/80 bg-emerald-900/80 hover:bg-emerald-800/90 disabled:opacity-45 font-display text-xs font-bold tracking-wider text-emerald-50 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add All {revealedCards.length} to Deck
                  </button>
                )}
                {revealStage === 'revealed' && onOpenDeckEdit && (
                  <button
                    type="button"
                    onClick={onOpenDeckEdit}
                    className="btn-bronze-gold px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider cursor-pointer"
                  >
                    Edit Campaign Deck
                  </button>
                )}
                {unopenedPacks.length > 0 && revealStage === 'revealed' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleTriggerOpen(unopenedPacks[0].id, unopenedPacks[0].label)
                    }
                    className="btn-bronze-orange px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider text-white cursor-pointer"
                  >
                    Open Another Pack ({unopenedPacks.length} Left)
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
