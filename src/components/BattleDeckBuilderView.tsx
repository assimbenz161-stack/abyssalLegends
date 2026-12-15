import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Crown,
  Layers,
  Lock,
  Play,
  RotateCcw,
  Save,
  Search,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import type { BattleDeckEntry, BattleDecksState, CardData, ElementType, RarityTier } from '../types/game';
import {
  MAX_BATTLE_DECK_COPIES,
  MAX_BATTLE_DECK_SIZE,
  MIN_EQUIPPABLE_BATTLE_DECK,
  createDefaultEnemyBattleDecks,
  getEvolutionPackCards,
  isEvolutionLockedTier,
} from '../game/cardLogic';
import { FantasyArt } from './FantasyArt';
import { BattleCardTile } from './BattleCardTile';
import { GameCard } from './GameCard';
import { ElementEmblem } from './PowerSocketIcon';
import { soundEngine } from '../audio/soundEngine';
import { enterFullscreenOnPlay } from '../utils/fullscreen';
import { getCardStyleSpec } from '../game/cardForgeStyles';
import {
  loadPersistedDeckBuilderTab,
  savePersistedDeckBuilderTab,
} from '../game/uiStatePersistence';

interface BattleDeckBuilderViewProps {
  cards: CardData[];
  cachedArtMap: Record<string, string>;
  battleDecks: BattleDecksState;
  onPersist: (state: BattleDecksState) => void;
  onBack: () => void;
  onEnterBattle: (state: BattleDecksState) => void;
}

const RARITY_OPTIONS: ('ALL' | RarityTier)[] = ['ALL', 'COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'];
const MAX_SAVED_DECKS = 12;
type DeckSortBy = 'default' | 'power-asc' | 'attack-desc' | 'health-desc';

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

export const BattleDeckBuilderView: React.FC<BattleDeckBuilderViewProps> = ({
  cards,
  cachedArtMap,
  battleDecks,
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

  const [teamMode, setTeamMode] = useState<'player' | 'enemy'>(() =>
    loadPersistedDeckBuilderTab()
  );
  // Remember the army tab so a reload reopens Deck Builder on the same side.
  useEffect(() => {
    savePersistedDeckBuilderTab(teamMode);
  }, [teamMode]);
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

  const decks = teamMode === 'player' ? playerDecks : enemyDecks;
  const equippedIndex = teamMode === 'player' ? playerEquippedIdx : enemyEquippedIdx;
  const activeIdx = teamMode === 'player' ? playerActiveIdx : enemyActiveIdx;

  const firstActive = battleDecks.decks[battleDecks.equippedIndex] ?? battleDecks.decks[0];
  // Initial draft follows the restored army tab (enemy tab shows the enemy equipped deck).
  const initialDraft =
    teamMode === 'enemy'
      ? (initialEnemyFallback.enemyDecks[initialEnemyFallback.enemyEquippedIndex] ??
        initialEnemyFallback.enemyDecks[0])
      : firstActive;
  const [draftName, setDraftName] = useState(initialDraft?.name ?? 'NEW DECK');
  const [leadHeroId, setLeadHeroId] =
    useState(initialDraft?.leadHeroId ?? cards[0]?.id ?? '');
  const [deckIds, setDeckIds] = useState<string[]>(initialDraft?.cardIds ?? []);
  const [notice, setNotice] = useState<string | null>(null);

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [elementFilter, setElementFilter] = useState<'ALL' | ElementType>('ALL');
  const [rarityFilter, setRarityFilter] = useState<'ALL' | RarityTier>('ALL');
  const [sortBy, setSortBy] = useState<DeckSortBy>('default');
  const [powerMin, setPowerMin] = useState('0');
  const [powerMax, setPowerMax] = useState('100');
  const [attackMin, setAttackMin] = useState('0');
  const [attackMax, setAttackMax] = useState('1000');
  const [showEffectText, setShowEffectText] = useState(true);
  // Hover inspect: the hovered card plus the anchor rect of the grid tile.
  const [inspect, setInspect] = useState<{ card: CardData; rect: DOMRect } | null>(null);

  const elements = useMemo(() => {
    const seen: ElementType[] = [];
    for (const c of cards) if (!seen.includes(c.element)) seen.push(c.element);
    return seen;
  }, [cards]);

  const deckCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const id of deckIds) map.set(id, (map.get(id) ?? 0) + 1);
    return map;
  }, [deckIds]);

  const deckCards = useMemo(
    () =>
      Array.from(deckCounts.entries())
        .map(([id, count]) => ({ card: cards.find((c) => c.id === id), count, id }))
        .filter((row): row is { card: CardData; count: number; id: string } => Boolean(row.card)),
    [deckCounts, cards]
  );

  const leadCard = cards.find((c) => c.id === leadHeroId);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    const pMin = Number(powerMin) || 0;
    const pMax = powerMax === '' ? 100 : Number(powerMax) || 100;
    const aMin = Number(attackMin) || 0;
    const aMax = attackMax === '' ? 1000 : Number(attackMax) || 1000;
    const list = cards.filter((c) => {
      if (elementFilter !== 'ALL' && c.element !== elementFilter) return false;
      if (rarityFilter !== 'ALL' && c.rarity !== rarityFilter) return false;
      if (c.power < pMin || c.power > pMax) return false;
      if (c.attack < aMin || c.attack > aMax) return false;
      if (
        q &&
        !`${c.name} ${c.effectText} ${c.element} ${c.rarity}`.toLowerCase().includes(q)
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
    return list;
  }, [cards, search, elementFilter, rarityFilter, sortBy, powerMin, powerMax, attackMin, attackMax]);

  const hasActiveFilters =
    search.trim() !== '' ||
    elementFilter !== 'ALL' ||
    rarityFilter !== 'ALL' ||
    sortBy !== 'default' ||
    powerMin !== '0' ||
    powerMax !== '100' ||
    attackMin !== '0' ||
    attackMax !== '1000';

  const clearFilters = () => {
    soundEngine.playClick();
    setSearch('');
    setElementFilter('ALL');
    setRarityFilter('ALL');
    setSortBy('default');
    setPowerMin('0');
    setPowerMax('100');
    setAttackMin('0');
    setAttackMax('1000');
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

  const handleSwitchTeamMode = (nextMode: 'player' | 'enemy') => {
    if (nextMode === teamMode) return;
    soundEngine.playClick();
    // Stash active draft edits onto the outgoing side before switching
    const cleanName =
      draftName.trim().toUpperCase().slice(0, 24) ||
      (teamMode === 'player' ? `DECK ${activeIdx + 1}` : `ENEMY DECK ${activeIdx + 1}`);
    const updatedOutgoing = decks.map((d, i) =>
      i === activeIdx ? { ...d, name: cleanName, leadHeroId, cardIds: deckIds } : d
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
    setNotice(
      nextMode === 'enemy'
        ? `Switched to Enemy Army Editor — customize the opponent's Lead Hero & Battle Deck.`
        : `Switched to Player Army Editor.`
    );
  };

  const commitDraft = (equip: boolean, enterBattle: boolean): BattleDecksState | null => {
    const prefix = teamMode === 'player' ? 'DECK' : 'ENEMY DECK';
    const name = draftName.trim().toUpperCase().slice(0, 24) || `${prefix} ${activeIdx + 1}`;
    if ((equip || enterBattle) && !leadHeroId) {
      setNotice('Choose a Lead Hero before equipping this deck.');
      return null;
    }
    if ((equip || enterBattle) && deckIds.length < MIN_EQUIPPABLE_BATTLE_DECK) {
      setNotice(
        `Battle decks need at least ${MIN_EQUIPPABLE_BATTLE_DECK} cards to equip (now ${deckIds.length}/${MAX_BATTLE_DECK_SIZE}).`
      );
      return null;
    }
    const nextSideDecks = decks.map((d, i) =>
      i === activeIdx ? { ...d, name, leadHeroId, cardIds: deckIds } : d
    );
    const nextEquipped = equip || enterBattle ? activeIdx : equippedIndex;
    const next: BattleDecksState =
      teamMode === 'player'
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
      setNotice(`Equipped ${teamMode === 'enemy' ? 'Enemy ' : ''}"${name}" — entering battle!`);
      onEnterBattle(next);
    } else if (equip) {
      soundEngine.playVictory();
      setNotice(
        `Saved & equipped ${teamMode === 'enemy' ? 'Enemy ' : ''}"${name}" (${deckIds.length} cards).`
      );
    } else {
      soundEngine.playClick();
      setNotice(`Saved "${name}" (${deckIds.length} cards).`);
    }
    return next;
  };

  const loadDeck = (idx: number) => {
    const deck = decks[idx];
    if (!deck) return;
    soundEngine.playClick();
    if (teamMode === 'player') setPlayerActiveIdx(idx);
    else setEnemyActiveIdx(idx);
    setDraftName(deck.name);
    setLeadHeroId(deck.leadHeroId);
    setDeckIds(deck.cardIds);
    setNotice(`Loaded ${teamMode === 'enemy' ? 'Enemy ' : ''}deck "${deck.name}".`);
  };

  const createNewDeck = () => {
    if (decks.length >= MAX_SAVED_DECKS) {
      setNotice(`Deck vault is full (${MAX_SAVED_DECKS} decks max).`);
      return;
    }
    soundEngine.playClick();
    const fallbackLead =
      teamMode === 'enemy'
        ? cards.find((c) => c.id === 'card-malakor-lvl1' || c.id === 'card-crimsonhorn-lvl1')?.id ??
          cards[0]?.id ??
          ''
        : cards.find((c) => c.id === 'card-terrabane-lvl1')?.id ?? cards[0]?.id ?? '';
    const entry: BattleDeckEntry = {
      name: `${teamMode === 'enemy' ? 'ENEMY LEGION' : 'NEW DECK'} ${decks.length + 1}`,
      leadHeroId: fallbackLead,
      cardIds: [],
    };
    const nextSideDecks = [...decks, entry];
    const nextState =
      teamMode === 'player'
        ? buildCombinedState({ nextPlayerDecks: nextSideDecks })
        : buildCombinedState({ nextEnemyDecks: nextSideDecks });
    persistCurrentState(nextState);
    const newIdx = nextSideDecks.length - 1;
    if (teamMode === 'player') setPlayerActiveIdx(newIdx);
    else setEnemyActiveIdx(newIdx);
    setDraftName(entry.name);
    setLeadHeroId(entry.leadHeroId);
    setDeckIds([]);
    setNotice(`New empty ${teamMode === 'enemy' ? 'enemy ' : ''}deck created — add cards, then Save Deck.`);
  };

  const duplicateCurrentDeck = () => {
    if (decks.length >= MAX_SAVED_DECKS) {
      setNotice(`Deck vault is full (${MAX_SAVED_DECKS} decks max).`);
      return;
    }
    soundEngine.playClick();
    const copyName = `${draftName.trim().toUpperCase().slice(0, 18) || 'DECK'} COPY`;
    const entry: BattleDeckEntry = {
      name: copyName,
      leadHeroId,
      cardIds: [...deckIds],
    };
    const nextSideDecks = [...decks, entry];
    const nextState =
      teamMode === 'player'
        ? buildCombinedState({ nextPlayerDecks: nextSideDecks })
        : buildCombinedState({ nextEnemyDecks: nextSideDecks });
    persistCurrentState(nextState);
    const newIdx = nextSideDecks.length - 1;
    if (teamMode === 'player') setPlayerActiveIdx(newIdx);
    else setEnemyActiveIdx(newIdx);
    setDraftName(entry.name);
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
      teamMode === 'player'
        ? buildCombinedState({
            nextPlayerDecks: nextSideDecks,
            nextPlayerEquippedIdx: nextEquipped,
          })
        : buildCombinedState({
            nextEnemyDecks: nextSideDecks,
            nextEnemyEquippedIdx: nextEquipped,
          });
    persistCurrentState(nextState);
    if (teamMode === 'player') setPlayerActiveIdx(nextActive);
    else setEnemyActiveIdx(nextActive);
    const loaded = nextSideDecks[nextActive];
    setDraftName(loaded.name);
    setLeadHeroId(loaded.leadHeroId);
    setDeckIds(loaded.cardIds);
    setNotice(`Deleted "${removedName}".`);
  };

  const autoFillDeck = () => {
    const targetSize = Math.min(MAX_BATTLE_DECK_SIZE, Math.max(25, deckIds.length + 10));
    if (deckIds.length >= MAX_BATTLE_DECK_SIZE) {
      setNotice(`Deck is already at full capacity (${MAX_BATTLE_DECK_SIZE} cards).`);
      return;
    }
    const candidatePool = (filteredCards.length > 0 ? filteredCards : cards).filter(
      (c) => !isEvolutionLockedTier(c) && c.id !== leadHeroId
    );
    if (candidatePool.length === 0) return;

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
        ? `Auto-filled +${added} balanced cards (${nextIds.length}/${MAX_BATTLE_DECK_SIZE}).`
        : 'All matching cards are already at max copies (4×).'
    );
  };

  const addCopy = (card: CardData) => {
    if (isEvolutionLockedTier(card)) {
      soundEngine.playClick();
      setNotice(
        `${card.name} is an Evolution Tier (LVL 2–6) and cannot be added standalone — add its LVL 1 card to include the full Evolution Pack!`
      );
      return;
    }
    const count = deckCounts.get(card.id) ?? 0;
    if (count >= MAX_BATTLE_DECK_COPIES) {
      setNotice(`${card.name} is already at max copies (${MAX_BATTLE_DECK_COPIES}).`);
      return;
    }
    if (deckIds.length >= MAX_BATTLE_DECK_SIZE) {
      setNotice(`Deck is full (${MAX_BATTLE_DECK_SIZE} cards max).`);
      return;
    }
    soundEngine.playClick();
    const pack = getEvolutionPackCards(card, cards);
    setNotice(
      pack.length > 1
        ? `Added ${card.name} + linked Evolution Pack (LVL 1 → LVL ${pack.length}) to deck.`
        : null
    );
    setDeckIds((prev) => [...prev, card.id]);
  };

  const removeCopy = (cardId: string) => {
    soundEngine.playClick();
    setDeckIds((prev) => {
      const idx = prev.lastIndexOf(cardId);
      if (idx === -1) return prev;
      const next = [...prev];
      next.splice(idx, 1);
      return next;
    });
  };

  const setLead = (card: CardData) => {
    if (isEvolutionLockedTier(card)) {
      soundEngine.playClick();
      setNotice(
        `${card.name} is an Evolution Tier (LVL 2–6) — choose its LVL 1 card or a base hero as Lead Hero.`
      );
      return;
    }
    soundEngine.playClick();
    setLeadHeroId(card.id);
    setNotice(
      `${card.name} set as ${teamMode === 'enemy' ? 'Enemy ' : ''}Lead Hero (center Slot 5).`
    );
  };

  // Keep the inspect card fully on screen: prefer the tile's right side,
  // flip to the left near the edge, and clamp vertically.
  // For bottom deck tray cards, float the preview cleanly above the thumbnail.
  const inspectStyle = (rect: DOMRect) => {
    const popW = 240;
    const popH = 340;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

    const isNearBottom = rect.bottom > vh - 130;

    let left: number;
    let top: number;

    if (isNearBottom) {
      // Float directly above the bottom card thumbnail, centered if possible
      left = Math.max(12, Math.min(vw - popW - 12, rect.left + rect.width / 2 - popW / 2));
      top = Math.max(10, rect.top - popH - 12);
    } else {
      left = rect.right + 14;
      if (left + popW > vw - 10) left = rect.left - popW - 14;
      if (left < 10) left = Math.max(10, Math.min(vw - popW - 10, rect.left));
      top = Math.max(10, Math.min(rect.top - 16, vh - popH - 10));
    }

    return { left, top };
  };

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="min-h-[100dvh] w-full bg-[#0d1016] text-[#f3ead8] flex flex-col"
    >
      {/* Header */}
      <header
        className={`relative border-b px-4 sm:px-6 py-3 flex flex-wrap items-center gap-3 ${
          teamMode === 'enemy'
            ? 'border-rose-500/50 bg-gradient-to-r from-[#1d1012] via-[#171112] to-[#1d1012]'
            : 'border-[#5b472f] bg-[#171311]'
        }`}
      >
        <button
          type="button"
          onClick={() => { soundEngine.playClick(); onBack(); }}
          className="btn-bronze-stone px-3 py-1.5 rounded-md flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        {/* Player Army vs Enemy Army Mode Switcher */}
        <div
          role="group"
          aria-label="Army editor mode"
          className="inline-flex rounded-lg p-0.5 bg-[#0e0b0a] border border-[#5b472f] shrink-0"
        >
          <button
            type="button"
            data-testid="deck-mode-player"
            onClick={() => handleSwitchTeamMode('player')}
            className={`px-3 py-1.5 rounded-md font-display text-[11px] font-bold tracking-wider flex items-center gap-1.5 cursor-pointer transition-all ${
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
            className={`px-3 py-1.5 rounded-md font-display text-[11px] font-bold tracking-wider flex items-center gap-1.5 cursor-pointer transition-all ${
              teamMode === 'enemy'
                ? 'bg-gradient-to-b from-rose-600 to-rose-900 text-rose-50 shadow-[0_0_12px_rgba(244,63,94,0.45)]'
                : 'text-[#b8aa93] hover:text-rose-200'
            }`}
          >
            <Skull className="w-3.5 h-3.5" />
            ENEMY ARMY
          </button>
        </div>

        <h1
          className={`flex-1 text-center font-display text-sm sm:text-lg font-extrabold tracking-[0.14em] truncate ${
            teamMode === 'enemy' ? 'text-rose-300' : 'text-[#f3cf88]'
          }`}
        >
          {teamMode === 'enemy'
            ? 'ENEMY ARMY BUILDER - CUSTOMIZE AI OPPONENT'
            : 'BATTLE DECK BUILDER - FORGE YOUR ARMY'}
        </h1>

        <div className="hidden xl:flex items-center gap-2 text-[10px] font-display tracking-wider">
          <span className="px-2 py-1 rounded bg-[#110e0c] border border-emerald-500/40 text-emerald-200">
            MAGNETIC SUMMON READY · LVL 1 PACKS LVL 2–6
          </span>
          <span className="px-2 py-1 rounded bg-[#110e0c] border border-amber-500/40 text-amber-200">
            YOURS: {playerDecks[playerEquippedIdx]?.name ?? 'DEFAULT'}
          </span>
          <span className="px-2 py-1 rounded bg-[#180d10] border border-rose-500/40 text-rose-200">
            ENEMY: {enemyDecks[enemyEquippedIdx]?.name ?? 'DEFAULT'}
          </span>
        </div>
      </header>

      {/* Toolbar: deck identity + saved decks + filters */}
      <section className="border-b border-[#403222] bg-[#141110] px-4 sm:px-6 py-3 space-y-2.5">
        <div className="max-w-[1420px] mx-auto space-y-2.5">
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
                title="Fill deck using current filters up to 25+ cards"
                className="px-2.5 py-1.5 rounded border border-emerald-500/50 bg-emerald-950/40 hover:bg-emerald-900/50 font-display text-[10px] font-bold tracking-wider text-emerald-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3 h-3" />
                AUTO-FILL
              </button>
            </div>

            <div className="flex flex-wrap items-end gap-2 lg:justify-end">
              <div>
                <label className={labelClass} htmlFor="battle-saved-decks">
                  {teamMode === 'enemy'
                    ? `ENEMY DECKS (${decks.length}):`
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
                      {teamMode === 'enemy' ? 'FOE' : 'DECK'} {i + 1}: {deck.name}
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
            <div className="min-w-[200px] flex-1 max-w-[280px]">
              <label className={labelClass} htmlFor="battle-deck-search">ADVANCED FILTER &amp; SEARCH:</label>
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#8a7d6a] pointer-events-none" />
                <input
                  id="battle-deck-search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className={`${inputClass} w-full pl-7`}
                  placeholder="Search Name, Effect, Stats..."
                />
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

            <div className="flex items-end gap-2 ml-auto">
              <span className="text-[8.5px] font-display font-bold tracking-[0.14em] text-[#b8aa93] pb-2 hidden xl:inline">
                EFFECT TEXT:
              </span>
              <div className="flex rounded-full overflow-hidden border border-[#5b472f] shrink-0">
                <button
                  type="button"
                  onClick={() => setShowEffectText(true)}
                  aria-pressed={showEffectText}
                  className={`px-2.5 py-1 text-[10px] font-bold tracking-wider cursor-pointer ${showEffectText ? 'bg-amber-400 text-[#241a0c]' : 'bg-[#1d1813] text-[#8a7d6a]'}`}
                >
                  ON
                </button>
                <button
                  type="button"
                  onClick={() => setShowEffectText(false)}
                  aria-pressed={!showEffectText}
                  className={`px-2.5 py-1 text-[10px] font-bold tracking-wider cursor-pointer ${!showEffectText ? 'bg-amber-400 text-[#241a0c]' : 'bg-[#1d1813] text-[#8a7d6a]'}`}
                >
                  OFF
                </button>
              </div>
            </div>
          </div>

          {notice && (
            <p className="text-[11px] font-semibold text-emerald-300 max-w-[780px]">{notice}</p>
          )}
        </div>
      </section>

      {/* Card vault grid — the same in-game battle cards */}
      <main className="flex-1 w-full max-w-[1420px] mx-auto px-4 sm:px-6 py-4 relative isolate z-10">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xs font-bold tracking-[0.16em] text-[#f3cf88]">
            CARD VAULT ({filteredCards.length} SHOWN)
          </h2>
          <span className="text-[10px] text-[#8a7d6a] hidden sm:inline">
            Click a card to add a copy · crown sets Lead Hero · right-click removes a copy
          </span>
        </div>

        {filteredCards.length === 0 ? (
          <div className="fantasy-inset rounded-xl py-14 text-center text-sm text-[#b8aa93]">
            No cards match those filters. Widen the Power / Attack ranges or clear the search.
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 2xl:grid-cols-8 justify-items-center items-center gap-x-2 gap-y-4">
            {filteredCards.map((card) => {
              const count = deckCounts.get(card.id) ?? 0;
              const isLead = leadHeroId === card.id;
              const evoLocked = isEvolutionLockedTier(card);
              const evoPack = !evoLocked ? getEvolutionPackCards(card, cards) : [];
              const hasEvoPack = evoPack.length > 1;
              return (
                <div
                  key={card.id}
                  className={`relative flex justify-center rounded-[11px] transition-all ${
                    isLead
                      ? 'ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.55)]'
                      : evoLocked
                      ? 'opacity-65 saturate-[0.7]'
                      : ''
                  }`}
                >
                  <BattleCardTile
                    card={card}
                    cachedArtMap={cachedArtMap}
                    variant="hand"
                    isSelected={false}
                    ariaLabel={
                      evoLocked
                        ? `${card.name} — Evolution Tier locked (add LVL 1 to unlock pack)`
                        : `Add ${card.name} to battle deck (${card.power} power, ${card.attack} attack, ${card.health} health)`
                    }
                    onClick={() => addCopy(card)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      removeCopy(card.id);
                    }}
                    onHoverStart={(el) => setInspect({ card, rect: el.getBoundingClientRect() })}
                    onHoverEnd={() => setInspect(null)}
                  />
                  {/* Lead Hero indicator badge */}
                  {isLead && (
                    <span className="pointer-events-none absolute -top-1.5 -left-1.5 z-10 px-1.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-300 text-[#241a0c] font-display text-[8.5px] font-black flex items-center gap-0.5 border border-amber-100 shadow-[0_2px_8px_rgba(0,0,0,0.8)] tracking-wider">
                      <Crown className="w-2.5 h-2.5 fill-current" /> LEAD
                    </span>
                  )}
                  {/* Evolution Pack / Evolution Lock badge */}
                  {evoLocked ? (
                    <span className="pointer-events-none absolute -top-1.5 -left-1.5 z-10 px-1.5 py-0.5 rounded-full bg-[#17131a]/95 border border-slate-400/70 text-slate-200 font-display text-[7.5px] font-extrabold flex items-center gap-0.5 shadow-md tracking-wider">
                      <Lock className="w-2.5 h-2.5 text-amber-300" /> EVO TIER
                    </span>
                  ) : hasEvoPack ? (
                    <span className="pointer-events-none absolute -bottom-1.5 -left-1.5 z-10 px-1.5 py-0.5 rounded-full bg-[#102133]/95 border border-sky-400/80 text-sky-200 font-display text-[7.5px] font-extrabold flex items-center gap-0.5 shadow-md tracking-wider">
                      <Layers className="w-2.5 h-2.5 text-sky-300" /> PACK 1→{evoPack.length}
                    </span>
                  ) : null}
                  {/* In-deck count badge */}
                  {count > 0 && (
                    <span className="pointer-events-none absolute -top-1.5 -right-1.5 z-10 min-w-5 h-5 px-1 rounded-full bg-amber-400 text-[#241a0c] font-display text-[10px] font-extrabold flex items-center justify-center border border-amber-200 shadow tabular-nums">
                      ×{count}
                    </span>
                  )}
                  {/* Set Lead Hero */}
                  <button
                    type="button"
                    disabled={evoLocked}
                    onClick={(e) => { e.stopPropagation(); setLead(card); }}
                    aria-label={`Set ${card.name} as Lead Hero`}
                    title={
                      evoLocked
                        ? 'Evolution tiers (LVL 2–6) unlock via LVL 1 Transform'
                        : isLead
                        ? 'Current Lead Hero'
                        : 'Set as Lead Hero'
                    }
                    className={`absolute -bottom-1.5 -right-1.5 z-10 w-6 h-6 rounded-full flex items-center justify-center border shadow transition-colors ${
                      evoLocked
                        ? 'bg-black/65 border-slate-600/60 text-slate-500 cursor-not-allowed'
                        : isLead
                        ? 'bg-amber-400 border-amber-200 text-[#241a0c] ring-2 ring-amber-300/80 shadow-[0_0_12px_rgba(251,191,36,0.8)] cursor-pointer'
                        : 'bg-black/75 border-amber-400/60 text-amber-300 hover:bg-amber-400 hover:text-[#241a0c] cursor-pointer'
                    }`}
                  >
                    <Crown className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Hover inspect — the game's big card with effect text + Evolution Pack strip */}
      {inspect && (
        <div
          data-testid="deck-card-inspect"
          className="fixed z-[60] pointer-events-none drop-shadow-[0_18px_40px_rgba(0,0,0,0.95)] flex flex-col items-center gap-1.5"
          style={inspectStyle(inspect.rect)}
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
          {(() => {
            const pack = getEvolutionPackCards(inspect.card, cards);
            if (pack.length <= 1) return null;
            return (
              <div className="w-[240px] rounded-lg border border-sky-400/60 bg-[#0d141e]/95 px-2 py-1.5 shadow-xl">
                <div className="font-display text-[8px] font-bold tracking-widest text-sky-300 mb-1 flex items-center justify-between">
                  <span>EVOLUTION PACK (LVL 1→{pack.length})</span>
                  {isEvolutionLockedTier(inspect.card) && (
                    <span className="text-amber-300">ADD LVL 1 TO UNLOCK</span>
                  )}
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {pack.map((tier, idx) => (
                    <div
                      key={tier.id}
                      className={`rounded overflow-hidden border text-center ${
                        tier.id === inspect.card.id
                          ? 'border-amber-300 ring-1 ring-amber-300'
                          : 'border-[#4a3926] opacity-85'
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
            );
          })()}
        </div>
      )}

      {/* Bottom bar: Lead Hero | deck contents strip | save actions */}
      <footer className="sticky bottom-0 z-40 border-t border-[#5b472f] bg-[#141110]/98 backdrop-blur-md px-4 sm:px-6 py-2.5 shadow-[0_-8px_24px_rgba(0,0,0,0.85)]">
        <div className="max-w-[1420px] mx-auto flex flex-col lg:flex-row items-stretch gap-2.5">
          {/* Lead Hero Slot */}
          <section
            className={`fantasy-panel rounded-lg px-3 py-2 w-full lg:w-[195px] shrink-0 ${
              teamMode === 'enemy' ? 'border-rose-500/45' : ''
            }`}
          >
            <h3
              className={`font-display text-[10px] font-extrabold tracking-[0.16em] text-center ${
                teamMode === 'enemy' ? 'text-rose-300' : 'text-[#f3cf88]'
              }`}
            >
              {teamMode === 'enemy' ? 'ENEMY COMMANDER' : 'LEAD HERO SLOT'}
            </h3>
            {leadCard ? (
              <div
                className="mt-1.5 flex items-center gap-2 min-w-0 cursor-pointer group"
                onMouseEnter={(e) => setInspect({ card: leadCard, rect: e.currentTarget.getBoundingClientRect() })}
                onMouseLeave={() => setInspect(null)}
              >
                <div className="relative w-[46px] h-[62px] rounded-md overflow-hidden border-2 border-amber-400/80 group-hover:border-amber-300 shrink-0 transition-colors shadow-md">
                  <FantasyArt artKey={leadCard.artKey} customArtUrl={leadCard.customArtUrl} cachedArtMap={cachedArtMap} alt={leadCard.name} />
                  <span
                    className="absolute top-0.5 right-0.5 min-w-4 h-4 px-0.5 rounded-full flex items-center justify-center border border-amber-300 font-display text-[8px] font-extrabold text-white tabular-nums"
                    style={{ background: 'radial-gradient(circle at 35% 30%, #60a5fa 0%, #1d4ed8 58%, #0f172a 100%)' }}
                  >
                    {leadCard.power}
                  </span>
                </div>
                <div className="min-w-0">
                  <div className="font-display text-[11px] font-bold text-[#f3ead8] group-hover:text-amber-200 truncate transition-colors">{leadCard.name}</div>
                  <div className="text-[9px] font-mono-nums text-[#b8aa93]">
                    ATK {leadCard.attack} · HP {leadCard.health}
                  </div>
                  <div className="text-[8px] text-[#8a7d6a] truncate">{leadCard.element}</div>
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
                </div>
              </div>
            ) : (
              <div className="mt-1.5 rounded-md border border-dashed border-[#6e5638] py-3 px-2 text-center text-[9px] font-display tracking-wider text-[#8a7d6a] leading-relaxed">
                NO LEAD HERO
                <span className="block text-[8px] font-sans tracking-normal">Click a crown on any card</span>
              </div>
            )}
          </section>

          {/* Deck contents strip — card pictures at the bottom */}
          <section className="fantasy-panel rounded-lg px-3 py-2 flex-1 min-w-0">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h3
                  className={`font-display text-[11px] font-extrabold tracking-[0.16em] tabular-nums ${
                    teamMode === 'enemy' ? 'text-rose-300' : 'text-[#f3cf88]'
                  }`}
                >
                  {teamMode === 'enemy' ? 'ENEMY CARDS' : 'DECK CARDS'} ({deckIds.length} / {MAX_BATTLE_DECK_SIZE})
                </h3>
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
            <div className="mt-1.5 flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5 items-center min-h-[64px]">
              {deckCards.length === 0 ? (
                <p className="text-[10.5px] text-[#8a7d6a] px-1">
                  No cards yet — click cards in the vault above to add copies.
                </p>
              ) : (
                deckCards.map(({ card, count }) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      removeCopy(card.id);
                      if (count <= 1) {
                        setInspect(null);
                      }
                    }}
                    onMouseEnter={(e) => setInspect({ card, rect: e.currentTarget.getBoundingClientRect() })}
                    onMouseLeave={() => setInspect(null)}
                    title={`${card.name} — click to remove one copy`}
                    aria-label={`Remove one copy of ${card.name}`}
                    className="relative shrink-0 w-[46px] h-[62px] rounded-[5px] overflow-hidden border border-[#8b8f96] hover:border-amber-300 hover:scale-105 bg-[#0b0d12] cursor-pointer transition-all shadow-[0_2px_8px_rgba(0,0,0,0.7)] group"
                  >
                    <FantasyArt artKey={card.artKey} customArtUrl={card.customArtUrl} cachedArtMap={cachedArtMap} alt={card.name} />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/80 text-[7.5px] font-bold text-amber-200 text-center truncate px-0.5 py-px tabular-nums">
                      {card.power}
                    </span>
                    {count > 1 && (
                      <span className="pointer-events-none absolute top-0 right-0 px-1 rounded-bl bg-amber-400 text-[#241a0c] text-[8px] font-extrabold leading-3.5">
                        ×{count}
                      </span>
                    )}
                  </button>
                ))
              )}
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
              ENTER BATTLE
            </button>
            <p className="text-center text-[8.5px] text-[#8a7d6a] leading-tight inline-flex items-center justify-center gap-1">
              <Swords className="w-2.5 h-2.5 shrink-0" />
              MIN {MIN_EQUIPPABLE_BATTLE_DECK} · MAX {MAX_BATTLE_DECK_SIZE} · equipped deck powers Battle Mode
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
