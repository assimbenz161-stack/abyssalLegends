import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppScreen,
  BackupCategoryId,
  BattleDeckEntry,
  BattleDecksState,
  CampaignDialogueStore,
  CampaignStageDefinition,
  CampaignState,
  CardData,
  DeletedArchiveItem,
  ExtractYPreset,
  ForgePreset,
  FullGameBackupFile,
  GameSettings,
  TargetImpactsMap,
} from './types/game';
import {
  DEFAULT_OPTIONS_SECTIONS_OPEN,
  MAX_BATTLE_DECK_COPIES,
  MAX_BATTLE_DECK_SIZE,
  STORAGE_KEYS,
  deduplicateAndSanitizeCards,
  deduplicateForgePresets,
  loadPersistedBattleDecks,
  loadCharacterAbilityPresets,
  loadPersistedCards,
  loadPersistedDeck,
  loadPersistedDeletedItems,
  loadPersistedDeletedSeedIds,
  loadPersistedForgePresets,
  loadPersistedSettings,
  prepareBattleDeckWithCard,
  sanitizeBattleDecksState,
  sanitizeCharacterAbilityPresets,
  sanitizeDeletedItems,
  sanitizeSettings,
  saveCharacterAbilityPresets,
  saveLocalGlobalDefaultGame,
  saveLocalGlobalDefaultSettings,
  savePersistedBattleDecks,
  savePersistedCards,
  savePersistedDeck,
  savePersistedDeletedItems,
  savePersistedDeletedSeedIds,
  savePersistedForgePresets,
  savePersistedSettings,
  loadLocalGlobalDefaultGame,
  stripLegacyCoreCards,
} from './game/cardLogic';
import { enterFullscreenOnPlay } from './utils/fullscreen';
import {
  loadPersistedTargetImpacts,
  sanitizeTargetImpacts,
  savePersistedTargetImpacts,
} from './game/targetImpactVisuals';
import {
  loadPersistedBattlefieldVfx,
  savePersistedBattlefieldVfx,
} from './game/battlefieldVfxExtractY';
import {
  loadPersistedAppScreen,
  loadPersistedLibrariesTabs,
  savePersistedAppScreen,
} from './game/uiStatePersistence';
import {
  EXTRACT_Y_PRESETS_STORAGE_KEY,
  loadExtractYPresets,
} from './game/attackSequences';
import {
  auth,
  onAuthStateChanged,
  signInWithGooglePopup,
  signOutAccount,
} from './firebase';
import {
  compactCardsForCloud,
  ensureUserProfileDoc,
  loadAllCloudSaveSlots,
  saveCloudSlot,
} from './game/cloudSync';
import { AI_ART_PROMPTS } from './data/artRegistry';
import { SEED_CARDS } from './data/seedCards';
import {
  getAllCachedArt,
  removeCachedArt,
  requestGeneratedArt,
  setCachedArt,
} from './utils/imageCache';
import { soundEngine } from './audio/soundEngine';
import { MainMenu } from './components/MainMenu';
import { OptionsModal, type CloudUserSummary } from './components/OptionsModal';
import { CardDisplaySettingsProvider } from './components/CardDisplaySettingsContext';
import {
  CardsLibraryView,
  type ArtForgeSubTab,
  type GeneralSubTab,
  type MainCategory,
} from './components/CardsLibraryView';
import { BattleDeckBuilderView } from './components/BattleDeckBuilderView';
import { TacticalBattleView } from './components/TacticalBattleView';
import { CampaignView, type CampaignSidebarTab } from './components/CampaignView';
import {
  completeCampaignStage,
  getCampaignDecksForEditor,
  loadPersistedCampaignState,
  openCampaignPack,
  resolveCampaignEnemyDeckInput,
  savePersistedCampaignState,
  syncCampaignDecksIntoState,
} from './game/campaignLogic';
import {
  getStageDialogueKit,
  loadPersistedCampaignDialogues,
  savePersistedCampaignDialogues,
} from './game/campaignDialogue';

export default function App() {
  const [cards, setCards] = useState<CardData[]>(() => loadPersistedCards());
  const [chosenHeroIds, setChosenHeroIds] = useState<string[]>(() =>
    loadPersistedDeck(loadPersistedCards())
  );
  const hadSavedSettingsOnBootRef = useRef<boolean>(
    typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEYS.SETTINGS) !== null
  );
  const [settings, setSettings] = useState<GameSettings>(() => loadPersistedSettings());
  const [battleDecks, setBattleDecks] = useState<BattleDecksState>(() =>
    loadPersistedBattleDecks(
      loadPersistedCards(),
      loadPersistedDeck(loadPersistedCards())[0]
    )
  );
  const [targetImpacts, setTargetImpacts] = useState<TargetImpactsMap>(() =>
    loadPersistedTargetImpacts()
  );
  const [deletedItems, setDeletedItems] = useState<DeletedArchiveItem[]>(() =>
    loadPersistedDeletedItems()
  );
  const [deletedSeedIds, setDeletedSeedIds] = useState<string[]>(() =>
    loadPersistedDeletedSeedIds()
  );
  const [backupSyncKey, setBackupSyncKey] = useState(0);
  const [presetsSyncNonce, setPresetsSyncNonce] = useState(0);
  const [cachedArtMap, setCachedArtMap] = useState<Record<string, string>>({});
  const [artCacheReady, setArtCacheReady] = useState(false);

  const [campaignState, setCampaignState] = useState<CampaignState>(() =>
    loadPersistedCampaignState(loadPersistedCards())
  );
  const [campaignDialogues, setCampaignDialogues] = useState<CampaignDialogueStore>(() =>
    loadPersistedCampaignDialogues(loadPersistedCards())
  );
  const [campaignInitialTab, setCampaignInitialTab] = useState<CampaignSidebarTab>('map');
  const [activeCampaignStage, setActiveCampaignStage] =
    useState<CampaignStageDefinition | null>(null);
  const [campaignVictorySummary, setCampaignVictorySummary] = useState<string | null>(null);

  // Firebase Cloud Save Sync state
  const [cloudUser, setCloudUser] = useState<CloudUserSummary | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'signed-out' | 'syncing' | 'synced' | 'error'
  >('signed-out');
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<number | null>(null);
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | null>(null);
  const cloudHydratingRef = useRef(false);
  const cloudKnownSlotsRef = useRef<Set<string>>(new Set());
  const cardsRef = useRef(cards);
  cardsRef.current = cards;
  const battleDecksRef = useRef(battleDecks);
  battleDecksRef.current = battleDecks;
  const chosenHeroIdsRef = useRef(chosenHeroIds);
  chosenHeroIdsRef.current = chosenHeroIds;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const targetImpactsRef = useRef(targetImpacts);
  targetImpactsRef.current = targetImpacts;
  const deletedItemsRef = useRef(deletedItems);
  deletedItemsRef.current = deletedItems;
  const deletedSeedIdsRef = useRef(deletedSeedIds);
  deletedSeedIdsRef.current = deletedSeedIds;
  const pushAllLocalSlotsToCloudRef = useRef<((uid: string) => Promise<void>) | null>(null);

  const [screen, setScreen] = useState<AppScreen>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const auto = params.get('autostart');
      if (auto === 'battle' || auto === '1' || auto === 'duel') return 'battle-grid';
    }
    // Restore the last screen the player was on (title / libraries / deck edit / battle).
    return loadPersistedAppScreen() ?? 'title';
  });
  // Remember every navigation so a reload reopens exactly where the player left off.
  useEffect(() => {
    savePersistedAppScreen(screen);
  }, [screen]);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [librariesNav, setLibrariesNav] = useState<{
    mainCategory: MainCategory;
    artForgeSubTab?: ArtForgeSubTab;
    generalSubTab?: GeneralSubTab;
    arenaSlotKey?: string;
    key: number;
  }>(() => {
    const tabs = loadPersistedLibrariesTabs();
    return {
      mainCategory: tabs.mainCategory,
      artForgeSubTab: tabs.artForgeSubTab,
      generalSubTab: tabs.generalSubTab,
      key: 0,
    };
  });

  // Keep the in-memory card list in sync with the bundled seed set, skipping
  // any seed cards the player explicitly deleted into the Deleted Stuff archive.
  useEffect(() => {
    const known = new Set(cards.map((c) => c.id));
    const deletedSeeds = new Set(deletedSeedIds);
    const missing = SEED_CARDS.filter((c) => !known.has(c.id) && !deletedSeeds.has(c.id));
    if (missing.length === 0) return;
    const merged = deduplicateAndSanitizeCards([...cards, ...missing]);
    setCards(merged);
    savePersistedCards(merged);
  }, [cards, deletedSeedIds]);

  // Hydrate IndexedDB artwork cache on startup
  useEffect(() => {
    let active = true;
    (async () => {
      const existing = await getAllCachedArt();
      if (!active) return;
      setCachedArtMap(existing);
      setArtCacheReady(true);
    })();

    return () => {
      active = false;
    };
  }, []);

  // Apply sound volume and ambient soundscape scene on mount and change
  useEffect(() => {
    soundEngine.setVolume(settings.soundVolume);
    soundEngine.setAmbientEnabled(settings.ambientEnabled);
  }, [settings.soundVolume, settings.ambientEnabled]);

  useEffect(() => {
    if (screen === 'battle' || screen === 'battle-grid') {
      soundEngine.setAmbientScene('battle');
    } else if (screen === 'title') {
      soundEngine.setAmbientScene('menu');
    } else {
      soundEngine.setAmbientScene('off');
    }
  }, [screen]);

  // Sync body state attribute
  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (screen !== 'battle' && screen !== 'battle-grid') {
      document.body.dataset.state = 'menu';
    }
  }, [screen]);

  const handleRegenerateArt = useCallback(async (key: string, prompt: string) => {
    const spec = AI_ART_PROMPTS[key];
    const ratio = spec?.aspectRatio ?? '1:1';
    const url = await requestGeneratedArt(prompt || spec?.prompt || key, ratio);
    await setCachedArt(key, url);
    setCachedArtMap((prev) => ({ ...prev, [key]: url }));
  }, []);

  const handleUploadArtKey = useCallback(async (key: string, dataUrl: string) => {
    await setCachedArt(key, dataUrl);
    setCachedArtMap((prev) => ({ ...prev, [key]: dataUrl }));
  }, []);

  const handleResetArtKey = useCallback(async (key: string) => {
    await removeCachedArt(key);
    setCachedArtMap((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  const handleAssignArtKey = useCallback(async (targetKey: string, url: string) => {
    await setCachedArt(targetKey, url);
    setCachedArtMap((prev) => ({ ...prev, [targetKey]: url }));
  }, []);

  const handleUpdateSettings = (next: GameSettings) => {
    setSettings(next);
  };

  const handleSaveAsGlobalDefault = useCallback(async (nextSettings: GameSettings) => {
    const clean = saveLocalGlobalDefaultSettings(nextSettings);
    savePersistedSettings(nextSettings);
    const res = await fetch('/api/global-default-settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings: clean }),
    });
    if (!res.ok) {
      throw new Error('Could not save global default settings.');
    }
  }, []);

  const handleSaveAllAsGlobalDefault = useCallback(async () => {
    const liveCards = cardsRef.current;
    const liveSettings = settingsRef.current;
    const liveDecks = battleDecksRef.current;
    const liveHeroes = chosenHeroIdsRef.current;
    const liveImpacts = targetImpactsRef.current;
    const liveDeleted = deletedItemsRef.current;
    const liveDeletedSeeds = deletedSeedIdsRef.current;
    const liveForgePresets = loadPersistedForgePresets();
    const liveAbilityPresets = loadCharacterAbilityPresets().filter((p) => !p.isBuiltIn);
    const liveVfx = loadPersistedBattlefieldVfx() as unknown as Record<string, unknown>;

    let customCardBackKeys: string[] = [];
    try {
      const rawKeys = localStorage.getItem('saved_custom_card_back_keys');
      if (rawKeys) {
        const parsed = JSON.parse(rawKeys);
        if (Array.isArray(parsed)) {
          customCardBackKeys = parsed.filter((k): k is string => typeof k === 'string' && k.length > 0);
        }
      }
    } catch {
      // Ignore
    }

    const fullSnapshot: FullGameBackupFile = {
      format: 'abyssal-legends-full-backup',
      version: 3,
      exportedAt: new Date().toISOString(),
      categories: [
        'settings',
        'decks',
        'cards',
        'targetImpacts',
        'battlefieldVfx',
        'deletedItems',
        'customArt',
        'campaign',
      ],
      settings: liveSettings,
      battleDecks: liveDecks,
      chosenHeroIds: liveHeroes,
      cards: liveCards,
      forgePresets: liveForgePresets,
      abilityPresets: liveAbilityPresets,
      deletedSeedIds: liveDeletedSeeds,
      targetImpacts: liveImpacts,
      battlefieldVfx: liveVfx,
      deletedItems: liveDeleted,
      customArt: cachedArtMap,
      customCardBackKeys,
      campaignState,
      campaignDialogues,
    };

    // 1. Save to local storage
    saveLocalGlobalDefaultGame(fullSnapshot);
    saveLocalGlobalDefaultSettings(liveSettings);
    savePersistedCards(liveCards);
    savePersistedBattleDecks(liveDecks);
    savePersistedDeck(liveHeroes);
    savePersistedSettings(liveSettings);
    savePersistedTargetImpacts(liveImpacts);
    savePersistedForgePresets(liveForgePresets);
    saveCharacterAbilityPresets(liveAbilityPresets);
    savePersistedCampaignState(campaignState);
    savePersistedCampaignDialogues(campaignDialogues);

    // 2. Persist to server endpoints
    const [gameRes, settingsRes] = await Promise.all([
      fetch('/api/global-default-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ game: fullSnapshot }),
      }),
      fetch('/api/global-default-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: liveSettings }),
      }),
    ]);

    if (!gameRes.ok || !settingsRes.ok) {
      throw new Error('Server could not persist global defaults.');
    }

    // 3. Sync to cloud slots if user is signed in
    if (cloudUser?.uid && pushAllLocalSlotsToCloudRef.current) {
      pushAllLocalSlotsToCloudRef.current(cloudUser.uid).catch(() => {});
    }

    return {
      cardsCount: liveCards.length,
      heroProfilesCount: Object.keys(liveSettings.heroConfig?.heroProfilesByCardId ?? {}).length,
      decksCount: liveDecks.decks.length,
      savedAt: Date.now(),
    };
  }, [cachedArtMap, campaignState, campaignDialogues, cloudUser]);

  // Hydrate server-side or local global default game on startup so fresh sessions inherit all custom cards, hero lab adjustments & decks automatically.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/global-default-game');
        const data = res.ok ? await res.json() : null;
        const candidate: FullGameBackupFile | null =
          data?.game && typeof data.game === 'object' && data.game.format === 'abyssal-legends-full-backup'
            ? (data.game as FullGameBackupFile)
            : loadLocalGlobalDefaultGame();

        if (!active || !candidate) {
          // If no full game default exists, check fallback visual settings
          if (!active) return;
          const settingsRes = await fetch('/api/global-default-settings').then((r) => r.ok ? r.json() : null).catch(() => null);
          if (settingsRes?.settings && typeof settingsRes.settings === 'object' && !hadSavedSettingsOnBootRef.current) {
            const normalized = saveLocalGlobalDefaultSettings(sanitizeSettings(settingsRes.settings));
            setSettings({
              ...normalized,
              optionsSectionsOpen: { ...DEFAULT_OPTIONS_SECTIONS_OPEN },
            });
          }
          return;
        }

        // 1. Hydrate settings (including Heroes Lab profiles & configs)
        if (candidate.settings && typeof candidate.settings === 'object') {
          const restoredSettings = sanitizeSettings(candidate.settings);
          saveLocalGlobalDefaultSettings(restoredSettings);
          setSettings(restoredSettings);
        }

        // 2. Hydrate cards (preserving custom attack, health, and forged cards, while purging duplicates & legacy Soul Reaper)
        let hydratedCards = cardsRef.current;
        if (Array.isArray(candidate.cards) && candidate.cards.length > 0) {
          const validCards = deduplicateAndSanitizeCards(
            stripLegacyCoreCards(
              candidate.cards.filter(
                (c): c is CardData =>
                  Boolean(c && typeof c === 'object' && typeof c.id === 'string' && typeof c.name === 'string')
              )
            )
          );
          if (validCards.length > 0) {
            hydratedCards = validCards;
            setCards(validCards);
            savePersistedCards(validCards);
          }
        }

        // 3. Hydrate battle decks & chosen heroes
        if (candidate.battleDecks && typeof candidate.battleDecks === 'object') {
          const restoredDecks = sanitizeBattleDecksState(candidate.battleDecks, hydratedCards);
          if (restoredDecks) {
            setBattleDecks(restoredDecks);
            savePersistedBattleDecks(restoredDecks);
          }
        }
        if (Array.isArray(candidate.chosenHeroIds) && candidate.chosenHeroIds.length > 0) {
          setChosenHeroIds(candidate.chosenHeroIds);
          savePersistedDeck(candidate.chosenHeroIds);
        }

        // 4. Hydrate presets and impacts
        if (Array.isArray(candidate.forgePresets)) {
          savePersistedForgePresets(deduplicateForgePresets(candidate.forgePresets));
        }
        if (Array.isArray(candidate.abilityPresets)) {
          saveCharacterAbilityPresets(sanitizeCharacterAbilityPresets(candidate.abilityPresets));
        }
        if (candidate.targetImpacts) {
          const restoredImpacts = sanitizeTargetImpacts(candidate.targetImpacts);
          setTargetImpacts(restoredImpacts);
          savePersistedTargetImpacts(restoredImpacts);
        }
        if (candidate.battlefieldVfx) {
          savePersistedBattlefieldVfx(candidate.battlefieldVfx as any);
        }
      } catch {
        // Offline or unreachable: retain local defaults without erroring
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // Persist every settings change as it happens, so no change is lost.
  useEffect(() => {
    savePersistedSettings(settings);
  }, [settings]);

  // Expose the POWER badge tuning as CSS variables, so every big card follows it.
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--power-badge-scale', String(settings.powerBadgeScale));
    root.style.setProperty('--power-badge-offset-x', `${settings.powerBadgeOffsetX}px`);
    root.style.setProperty('--power-badge-offset-y', `${settings.powerBadgeOffsetY}px`);
    // The field scroll wheel follows its own size and opacity settings.
    root.style.setProperty('--scroll-wheel-scale', String(settings.scrollWheelScale ?? 1));
    root.style.setProperty('--scroll-wheel-opacity', String(settings.scrollWheelOpacity ?? 1));
    // How long a summoned monster waits before its grow pop starts.
    root.style.setProperty('--summon-enlarge-delay', `${settings.summonEnlargeDelayMs ?? 150}ms`);
  }, [
    settings.powerBadgeScale,
    settings.powerBadgeOffsetX,
    settings.powerBadgeOffsetY,
    settings.scrollWheelScale,
    settings.scrollWheelOpacity,
    settings.summonEnlargeDelayMs,
  ]);

  const handleSaveCustomCard = (newCard: CardData) => {
    setCards((prev) => {
      const normalizedNewName = newCard.name.trim().toUpperCase();
      const filtered = prev.filter(
        (c) =>
          c.id !== newCard.id &&
          !(
            (c.cardType === 'spell') === (newCard.cardType === 'spell') &&
            c.name.trim().toUpperCase() === normalizedNewName
          )
      );
      const updated = deduplicateAndSanitizeCards([newCard, ...filtered]);
      savePersistedCards(updated);
      return updated;
    });
  };

  const handleUpdateCustomCard = (updatedCard: CardData) => {
    setCards((prev) => {
      const updated = deduplicateAndSanitizeCards(
        prev.map((c) => (c.id === updatedCard.id ? updatedCard : c))
      );
      savePersistedCards(updated);
      return updated;
    });
  };

  const handleReplaceAllCards = useCallback((nextCards: CardData[]) => {
    const clean = deduplicateAndSanitizeCards(nextCards);
    setCards(clean);
    savePersistedCards(clean);
  }, []);

  const handleAddCardToBattleDeck = (cardId: string): boolean => {
    const deck = battleDecks.decks[battleDecks.equippedIndex];
    if (!deck) return false;
    const copies = deck.cardIds.filter((id) => id === cardId).length;
    if (copies >= MAX_BATTLE_DECK_COPIES || deck.cardIds.length >= MAX_BATTLE_DECK_SIZE) {
      return false;
    }
    const next: BattleDecksState = {
      ...battleDecks,
      decks: battleDecks.decks.map((d, i) =>
        i === battleDecks.equippedIndex ? { ...d, cardIds: [...d.cardIds, cardId] } : d
      ),
      equippedIndex: battleDecks.equippedIndex,
    };
    setBattleDecks(next);
    savePersistedBattleDecks(next);
    return true;
  };

  const handlePlayWithCard = (card: CardData) => {
    const exists = cards.some((c) => c.id === card.id);
    const nextCards = exists
      ? cards.map((c) => (c.id === card.id ? card : c))
      : [card, ...cards];
    setCards(nextCards);
    savePersistedCards(nextCards);

    const nextDecks = prepareBattleDeckWithCard(battleDecks, card, nextCards);
    setBattleDecks(nextDecks);
    savePersistedBattleDecks(nextDecks);

    soundEngine.playModalOpen();
    enterFullscreenOnPlay();
    setScreen('battle-grid');
  };

  const handleDeleteCustomCard = (cardId: string) => {
    const deletedCard = cards.find((c) => c.id === cardId);
    if (deletedCard) {
      const archived: DeletedArchiveItem = {
        id: `deleted-card-${deletedCard.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        deletedAt: Date.now(),
        kind: 'card',
        card: deletedCard,
      };
      setDeletedItems((prev) => {
        const next = [archived, ...prev];
        savePersistedDeletedItems(next);
        return next;
      });
    }

    if (SEED_CARDS.some((s) => s.id === cardId)) {
      setDeletedSeedIds((prev) => {
        if (prev.includes(cardId)) return prev;
        const next = [...prev, cardId];
        savePersistedDeletedSeedIds(next);
        return next;
      });
    }

    setCards((prev) => {
      const updated = prev.filter((c) => c.id !== cardId);
      savePersistedCards(updated);
      setChosenHeroIds((prevDeck) => {
        const filtered = prevDeck.filter((id) => id !== cardId);
        const fallback = filtered.length > 0 ? filtered : [updated[0]?.id].filter(Boolean);
        savePersistedDeck(fallback);
        return fallback;
      });
      setBattleDecks((prev) => {
        const filterDeckList = (list: BattleDecksState['decks']) =>
          list.map((deck) => ({
            ...deck,
            leadHeroId:
              deck.leadHeroId === cardId ? updated[0]?.id ?? '' : deck.leadHeroId,
            cardIds: deck.cardIds.filter((id) => id !== cardId),
          }));
        const next: BattleDecksState = {
          decks: filterDeckList(prev.decks),
          equippedIndex: Math.min(prev.equippedIndex, Math.max(0, prev.decks.length - 1)),
          ...(prev.enemyDecks && prev.enemyDecks.length > 0
            ? {
                enemyDecks: filterDeckList(prev.enemyDecks),
                enemyEquippedIndex: Math.min(
                  prev.enemyEquippedIndex ?? 0,
                  Math.max(0, prev.enemyDecks.length - 1)
                ),
              }
            : {}),
        };
        savePersistedBattleDecks(next);
        return next;
      });
      return updated;
    });
  };

  const handleArchiveDeletedPreset = useCallback((preset: ForgePreset) => {
    const archived: DeletedArchiveItem = {
      id: `deleted-preset-${preset.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      deletedAt: Date.now(),
      kind: 'forge-preset',
      preset,
    };
    setDeletedItems((prev) => {
      const next = [archived, ...prev];
      savePersistedDeletedItems(next);
      return next;
    });
  }, []);

  const handleArchiveDeletedEffects = useCallback(
    (
      entry: Omit<Extract<DeletedArchiveItem, { kind: 'effect' }>, 'id' | 'deletedAt' | 'kind'>
    ) => {
      const archived: DeletedArchiveItem = {
        id: `deleted-effect-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        deletedAt: Date.now(),
        kind: 'effect',
        ...entry,
      };
      setDeletedItems((prev) => {
        const next = [archived, ...prev];
        savePersistedDeletedItems(next);
        return next;
      });
    },
    []
  );

  const handleRestoreDeletedItem = useCallback(
    (deletedItemId: string) => {
      const target = deletedItems.find((item) => item.id === deletedItemId);
      if (!target) return;

      if (target.kind === 'card') {
        if (SEED_CARDS.some((s) => s.id === target.card.id)) {
          setDeletedSeedIds((prev) => {
            if (!prev.includes(target.card.id)) return prev;
            const next = prev.filter((id) => id !== target.card.id);
            savePersistedDeletedSeedIds(next);
            return next;
          });
        }
        setCards((prev) => {
          const exists = prev.some((c) => c.id === target.card.id);
          const updated = exists
            ? prev.map((c) => (c.id === target.card.id ? target.card : c))
            : [target.card, ...prev];
          savePersistedCards(updated);
          return updated;
        });
      } else if (target.kind === 'forge-preset') {
        const existingPresets = loadPersistedForgePresets();
        const exists = existingPresets.some((p) => p.id === target.preset.id);
        const nextPresets = exists
          ? existingPresets.map((p) => (p.id === target.preset.id ? target.preset : p))
          : [target.preset, ...existingPresets];
        savePersistedForgePresets(nextPresets);
      } else if (target.kind === 'effect') {
        if (target.cardSnapshots && target.cardSnapshots.length > 0) {
          const snapshotById = new Map(target.cardSnapshots.map((c) => [c.id, c]));
          setCards((prev) => {
            const updated = prev.map((c) => snapshotById.get(c.id) ?? c);
            savePersistedCards(updated);
            return updated;
          });
        }
        if (target.battlefieldVfxSnapshot) {
          savePersistedBattlefieldVfx(target.battlefieldVfxSnapshot);
        }
      }

      setDeletedItems((prev) => {
        const next = prev.filter((item) => item.id !== deletedItemId);
        savePersistedDeletedItems(next);
        return next;
      });
    },
    [deletedItems]
  );

  const handleExportBackup = useCallback(
    (selected: Record<BackupCategoryId, boolean>): FullGameBackupFile => {
      const allPossible: BackupCategoryId[] = [
        'settings',
        'decks',
        'cards',
        'targetImpacts',
        'battlefieldVfx',
        'deletedItems',
        'customArt',
        'campaign',
      ];
      const categories = allPossible.filter((cat) => selected[cat]);

      const backup: FullGameBackupFile = {
        format: 'abyssal-legends-full-backup',
        version: 3,
        exportedAt: new Date().toISOString(),
        categories,
      };

      if (selected.settings) {
        backup.settings = settings;
      }
      if (selected.decks) {
        backup.battleDecks = battleDecks;
        backup.chosenHeroIds = chosenHeroIds;
      }
      if (selected.cards) {
        backup.cards = cards;
        backup.forgePresets = loadPersistedForgePresets();
        backup.abilityPresets = loadCharacterAbilityPresets().filter((p) => !p.isBuiltIn);
        backup.deletedSeedIds = deletedSeedIds;
      }
      if (selected.targetImpacts) {
        backup.targetImpacts = targetImpacts;
      }
      if (selected.battlefieldVfx) {
        backup.battlefieldVfx = loadPersistedBattlefieldVfx() as unknown as Record<string, unknown>;
      }
      if (selected.deletedItems) {
        backup.deletedItems = deletedItems;
      }
      if (selected.customArt) {
        backup.customArt = cachedArtMap;
        try {
          const rawKeys = localStorage.getItem('saved_custom_card_back_keys');
          if (rawKeys) {
            const parsedKeys = JSON.parse(rawKeys);
            if (Array.isArray(parsedKeys)) {
              backup.customCardBackKeys = parsedKeys.filter(
                (k): k is string => typeof k === 'string' && k.length > 0
              );
            }
          }
        } catch {
          // Ignore malformed localStorage entry
        }
      }
      if (selected.campaign) {
        backup.campaignState = campaignState;
        backup.campaignDialogues = campaignDialogues;
      }

      return backup;
    },
    [
      settings,
      battleDecks,
      chosenHeroIds,
      cards,
      deletedSeedIds,
      targetImpacts,
      deletedItems,
      cachedArtMap,
      campaignState,
      campaignDialogues,
    ]
  );

  const handleImportBackup = useCallback(
    async (
      rawJson: unknown,
      selected: Record<BackupCategoryId, boolean>
    ): Promise<{
      importedCategories: BackupCategoryId[];
      availableCategories: BackupCategoryId[];
    }> => {
      if (!rawJson || typeof rawJson !== 'object') {
        throw new Error('Invalid backup format');
      }

      const obj = rawJson as Record<string, unknown>;

      // Legacy v1 settings-only JSON backup
      if (obj.format === 'abyssal-legends-settings' && obj.settings !== undefined) {
        const availableCategories: BackupCategoryId[] = ['settings'];
        if (!selected.settings) {
          return { importedCategories: [], availableCategories };
        }
        const restored = sanitizeSettings(obj.settings);
        soundEngine.setVolume(restored.soundVolume);
        setSettings(restored);
        return { importedCategories: ['settings'], availableCategories };
      }

      if (obj.format !== 'abyssal-legends-full-backup') {
        throw new Error('Invalid backup format');
      }

      const availableCategories: BackupCategoryId[] = [];
      if (obj.settings !== undefined) availableCategories.push('settings');
      if (obj.battleDecks !== undefined || obj.chosenHeroIds !== undefined) {
        availableCategories.push('decks');
      }
      if (Array.isArray(obj.cards) || Array.isArray(obj.forgePresets) || Array.isArray(obj.abilityPresets)) {
        availableCategories.push('cards');
      }
      if (obj.targetImpacts !== undefined) availableCategories.push('targetImpacts');
      if (obj.battlefieldVfx !== undefined) availableCategories.push('battlefieldVfx');
      if (Array.isArray(obj.deletedItems)) availableCategories.push('deletedItems');
      if (
        (obj.customArt && typeof obj.customArt === 'object' && !Array.isArray(obj.customArt)) ||
        Array.isArray(obj.customCardBackKeys)
      ) {
        availableCategories.push('customArt');
      }
      if (obj.campaignState !== undefined || obj.campaignDialogues !== undefined) {
        availableCategories.push('campaign');
      }

      if (availableCategories.length === 0) {
        throw new Error('Invalid backup format');
      }

      const importedCategories: BackupCategoryId[] = [];
      let activeCardsPool = cards;
      let shouldBumpSyncKey = false;

      // 1) Cards & Forged Cards must be restored first so deck validation uses the imported pool
      if (selected.cards && availableCategories.includes('cards')) {
        if (Array.isArray(obj.cards)) {
          const validCards = deduplicateAndSanitizeCards(
            stripLegacyCoreCards(
              obj.cards.filter(
                (c): c is CardData =>
                  Boolean(c && typeof c === 'object' && typeof (c as CardData).id === 'string' && typeof (c as CardData).name === 'string')
              )
            )
          );
          if (validCards.length > 0 || obj.cards.length === 0) {
            activeCardsPool = validCards;
            setCards(validCards);
            savePersistedCards(validCards);
          }
        }
        if (Array.isArray(obj.deletedSeedIds)) {
          const validSeedIds = obj.deletedSeedIds.filter(
            (id): id is string => typeof id === 'string' && id.length > 0
          );
          setDeletedSeedIds(validSeedIds);
          savePersistedDeletedSeedIds(validSeedIds);
        }
        if (Array.isArray(obj.forgePresets)) {
          const validPresets = deduplicateForgePresets(
            obj.forgePresets.filter(
              (p): p is ForgePreset =>
                Boolean(p && typeof p === 'object' && typeof (p as ForgePreset).id === 'string' && typeof (p as ForgePreset).name === 'string')
            )
          );
          savePersistedForgePresets(validPresets);
        }
        if (Array.isArray(obj.abilityPresets)) {
          saveCharacterAbilityPresets(sanitizeCharacterAbilityPresets(obj.abilityPresets));
        }
        importedCategories.push('cards');
        shouldBumpSyncKey = true;
      }

      // 2) Decks Backup
      if (selected.decks && availableCategories.includes('decks')) {
        if (obj.battleDecks !== undefined) {
          const restoredDecks = sanitizeBattleDecksState(obj.battleDecks, activeCardsPool);
          if (restoredDecks) {
            setBattleDecks(restoredDecks);
            savePersistedBattleDecks(restoredDecks);
          }
        }
        if (Array.isArray(obj.chosenHeroIds)) {
          const validHeroIds = obj.chosenHeroIds
            .filter(
              (id): id is string =>
                typeof id === 'string' && activeCardsPool.some((c) => c.id === id)
            )
            .slice(0, 3);
          const nextHeroes =
            validHeroIds.length > 0
              ? validHeroIds
              : activeCardsPool[0]?.id
                ? [activeCardsPool[0].id]
                : [];
          setChosenHeroIds(nextHeroes);
          savePersistedDeck(nextHeroes);
        }
        importedCategories.push('decks');
      }

      // 3) Settings Backup (including Heroes Lab profiles)
      if (selected.settings && obj.settings !== undefined) {
        const restored = sanitizeSettings(obj.settings);
        soundEngine.setVolume(restored.soundVolume);
        setSettings(restored);
        savePersistedSettings(restored);
        importedCategories.push('settings');
      }

      // 4) Target Impacts & Effects
      if (selected.targetImpacts && obj.targetImpacts !== undefined) {
        const restoredImpacts = sanitizeTargetImpacts(obj.targetImpacts);
        setTargetImpacts(restoredImpacts);
        savePersistedTargetImpacts(restoredImpacts);
        importedCategories.push('targetImpacts');
      }

      // 5) Battlefield VFX
      if (selected.battlefieldVfx && obj.battlefieldVfx !== undefined && typeof obj.battlefieldVfx === 'object') {
        savePersistedBattlefieldVfx(obj.battlefieldVfx as any);
        importedCategories.push('battlefieldVfx');
      }

      // 6) Deleted Stuff Archive
      if (selected.deletedItems && Array.isArray(obj.deletedItems)) {
        const restoredDeleted = sanitizeDeletedItems(obj.deletedItems);
        setDeletedItems(restoredDeleted);
        savePersistedDeletedItems(restoredDeleted);
        importedCategories.push('deletedItems');
      }

      // 7) Custom Artwork & Card Backs
      if (selected.customArt && availableCategories.includes('customArt')) {
        if (obj.customArt && typeof obj.customArt === 'object' && !Array.isArray(obj.customArt)) {
          const importedArt: Record<string, string> = {};
          for (const [key, value] of Object.entries(obj.customArt as Record<string, unknown>)) {
            if (typeof key === 'string' && key.length > 0 && typeof value === 'string' && value.length > 0) {
              importedArt[key] = value;
              await setCachedArt(key, value);
            }
          }
          if (Object.keys(importedArt).length > 0) {
            setCachedArtMap((prev) => ({ ...prev, ...importedArt }));
          }
        }
        if (Array.isArray(obj.customCardBackKeys)) {
          const validKeys = obj.customCardBackKeys.filter(
            (k): k is string => typeof k === 'string' && k.length > 0
          );
          try {
            localStorage.setItem('saved_custom_card_back_keys', JSON.stringify(validKeys));
          } catch {
            // Ignore
          }
        }
        importedCategories.push('customArt');
        shouldBumpSyncKey = true;
      }

      // 8) Campaign State & Dialogues
      if (selected.campaign && availableCategories.includes('campaign')) {
        if (obj.campaignState && typeof obj.campaignState === 'object') {
          setCampaignState(obj.campaignState as CampaignState);
          savePersistedCampaignState(obj.campaignState as CampaignState);
        }
        if (obj.campaignDialogues && typeof obj.campaignDialogues === 'object') {
          setCampaignDialogues(obj.campaignDialogues as CampaignDialogueStore);
          savePersistedCampaignDialogues(obj.campaignDialogues as CampaignDialogueStore);
        }
        importedCategories.push('campaign');
      }

      if (shouldBumpSyncKey) {
        setBackupSyncKey((k) => k + 1);
      }

      return { importedCategories, availableCategories };
    },
    [cards]
  );



  const pushAllLocalSlotsToCloud = useCallback(async (uid: string) => {
    const userExtractYPresets = loadExtractYPresets().filter((p) => !p.isBuiltIn);
    await Promise.all([
      saveCloudSlot(
        uid,
        'cards',
        {
          deltaCards: compactCardsForCloud(cardsRef.current),
          deletedSeedIds: deletedSeedIdsRef.current,
        },
        cloudKnownSlotsRef.current.has('cards')
      ),
      saveCloudSlot(
        uid,
        'decks',
        {
          battleDecks: battleDecksRef.current,
          chosenHeroIds: chosenHeroIdsRef.current,
        },
        cloudKnownSlotsRef.current.has('decks')
      ),
      saveCloudSlot(
        uid,
        'settings',
        { settings: settingsRef.current },
        cloudKnownSlotsRef.current.has('settings')
      ),
      saveCloudSlot(
        uid,
        'presets',
        {
          forgePresets: loadPersistedForgePresets(),
          extractYPresets: userExtractYPresets,
          abilityPresets: loadCharacterAbilityPresets().filter((p) => !p.isBuiltIn),
        },
        cloudKnownSlotsRef.current.has('presets')
      ),
      saveCloudSlot(
        uid,
        'impacts',
        { targetImpacts: targetImpactsRef.current },
        cloudKnownSlotsRef.current.has('impacts')
      ),
      saveCloudSlot(
        uid,
        'archive',
        { deletedItems: deletedItemsRef.current },
        cloudKnownSlotsRef.current.has('archive')
      ),
    ]);
    ['cards', 'decks', 'settings', 'presets', 'impacts', 'archive'].forEach((c) =>
      cloudKnownSlotsRef.current.add(c)
    );
  }, []);
  pushAllLocalSlotsToCloudRef.current = pushAllLocalSlotsToCloud;

  // Auth listener: hydrates from Firestore on login or seeds cloud for first-time account
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setCloudUser(null);
        setCloudSyncStatus('signed-out');
        setCloudSyncMessage(null);
        cloudKnownSlotsRef.current.clear();
        return;
      }

      const summary: CloudUserSummary = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        displayName: firebaseUser.displayName,
        photoURL: firebaseUser.photoURL,
      };
      setCloudUser(summary);
      setCloudSyncStatus('syncing');
      setCloudSyncMessage('Loading cloud save slots...');
      cloudHydratingRef.current = true;

      try {
        await ensureUserProfileDoc(firebaseUser);
        const snapshot = await loadAllCloudSaveSlots(firebaseUser.uid, cardsRef.current);
        cloudKnownSlotsRef.current = new Set(snapshot.syncedCategories);

        if (snapshot.syncedCategories.length === 0) {
          await pushAllLocalSlotsToCloud(firebaseUser.uid);
          setCloudSyncMessage('Initial local collection & decks backed up to cloud.');
        } else {
          let bumped = false;
          if (snapshot.cards) {
            const cleanCards = deduplicateAndSanitizeCards(snapshot.cards);
            setCards(cleanCards);
            savePersistedCards(cleanCards);
            bumped = true;
          }
          if (snapshot.deletedSeedIds) {
            setDeletedSeedIds(snapshot.deletedSeedIds);
            savePersistedDeletedSeedIds(snapshot.deletedSeedIds);
          }
          if (snapshot.battleDecks) {
            setBattleDecks(snapshot.battleDecks);
            savePersistedBattleDecks(snapshot.battleDecks);
          }
          if (snapshot.chosenHeroIds) {
            setChosenHeroIds(snapshot.chosenHeroIds);
            savePersistedDeck(snapshot.chosenHeroIds);
          }
          if (snapshot.settings) {
            soundEngine.setVolume(snapshot.settings.soundVolume);
            setSettings(snapshot.settings);
            savePersistedSettings(snapshot.settings);
          }
          if (snapshot.forgePresets) {
            savePersistedForgePresets(deduplicateForgePresets(snapshot.forgePresets));
            bumped = true;
          }
          if (snapshot.extractYPresets) {
            const userOnly = snapshot.extractYPresets.filter(
              (p): p is ExtractYPreset => Boolean(p && !p.isBuiltIn)
            );
            try {
              localStorage.setItem(EXTRACT_Y_PRESETS_STORAGE_KEY, JSON.stringify(userOnly));
            } catch {
              // Ignore quota errors
            }
          }
          if (snapshot.abilityPresets) {
            saveCharacterAbilityPresets(snapshot.abilityPresets);
            bumped = true;
          }
          if (snapshot.targetImpacts) {
            setTargetImpacts(snapshot.targetImpacts);
            savePersistedTargetImpacts(snapshot.targetImpacts);
          }
          if (snapshot.deletedItems) {
            setDeletedItems(snapshot.deletedItems);
            savePersistedDeletedItems(snapshot.deletedItems);
          }
          if (bumped) {
            setBackupSyncKey((k) => k + 1);
          }
          setCloudSyncMessage(
            `Restored ${snapshot.syncedCategories.length} cloud save slots automatically.`
          );
        }

        setCloudSyncStatus('synced');
        setCloudLastSyncedAt(Date.now());
      } catch (err) {
        setCloudSyncStatus('error');
        setCloudSyncMessage(
          err instanceof Error ? err.message : 'Cloud sync encountered a connection issue.'
        );
      } finally {
        window.setTimeout(() => {
          cloudHydratingRef.current = false;
        }, 300);
      }
    });
    return () => unsubscribe();
  }, [pushAllLocalSlotsToCloud]);

  // Debounced auto-save to Firestore whenever local state changes while signed in
  useEffect(() => {
    if (!cloudUser || cloudHydratingRef.current) return;
    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      if (cloudHydratingRef.current) return;
      setCloudSyncStatus('syncing');
      void saveCloudSlot(
        uid,
        'cards',
        { deltaCards: compactCardsForCloud(cards), deletedSeedIds },
        cloudKnownSlotsRef.current.has('cards')
      )
        .then(() => {
          cloudKnownSlotsRef.current.add('cards');
          setCloudSyncStatus('synced');
          setCloudLastSyncedAt(Date.now());
        })
        .catch(() => setCloudSyncStatus('error'));
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [cloudUser, cards, deletedSeedIds]);

  useEffect(() => {
    if (!cloudUser || cloudHydratingRef.current) return;
    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      if (cloudHydratingRef.current) return;
      setCloudSyncStatus('syncing');
      void saveCloudSlot(
        uid,
        'decks',
        { battleDecks, chosenHeroIds },
        cloudKnownSlotsRef.current.has('decks')
      )
        .then(() => {
          cloudKnownSlotsRef.current.add('decks');
          setCloudSyncStatus('synced');
          setCloudLastSyncedAt(Date.now());
        })
        .catch(() => setCloudSyncStatus('error'));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cloudUser, battleDecks, chosenHeroIds]);

  useEffect(() => {
    if (!cloudUser || cloudHydratingRef.current) return;
    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      if (cloudHydratingRef.current) return;
      setCloudSyncStatus('syncing');
      void saveCloudSlot(
        uid,
        'settings',
        { settings },
        cloudKnownSlotsRef.current.has('settings')
      )
        .then(() => {
          cloudKnownSlotsRef.current.add('settings');
          setCloudSyncStatus('synced');
          setCloudLastSyncedAt(Date.now());
        })
        .catch(() => setCloudSyncStatus('error'));
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [cloudUser, settings]);

  useEffect(() => {
    if (!cloudUser || cloudHydratingRef.current) return;
    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      if (cloudHydratingRef.current) return;
      setCloudSyncStatus('syncing');
      void saveCloudSlot(
        uid,
        'impacts',
        { targetImpacts },
        cloudKnownSlotsRef.current.has('impacts')
      )
        .then(() => {
          cloudKnownSlotsRef.current.add('impacts');
          setCloudSyncStatus('synced');
          setCloudLastSyncedAt(Date.now());
        })
        .catch(() => setCloudSyncStatus('error'));
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [cloudUser, targetImpacts]);

  useEffect(() => {
    if (!cloudUser || cloudHydratingRef.current) return;
    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      if (cloudHydratingRef.current) return;
      setCloudSyncStatus('syncing');
      void saveCloudSlot(
        uid,
        'archive',
        { deletedItems },
        cloudKnownSlotsRef.current.has('archive')
      )
        .then(() => {
          cloudKnownSlotsRef.current.add('archive');
          setCloudSyncStatus('synced');
          setCloudLastSyncedAt(Date.now());
        })
        .catch(() => setCloudSyncStatus('error'));
    }, 1400);
    return () => window.clearTimeout(timer);
  }, [cloudUser, deletedItems]);

  useEffect(() => {
    if (!cloudUser || cloudHydratingRef.current || presetsSyncNonce === 0) return;
    const uid = cloudUser.uid;
    const timer = window.setTimeout(() => {
      if (cloudHydratingRef.current) return;
      setCloudSyncStatus('syncing');
      const userExtractYPresets = loadExtractYPresets().filter((p) => !p.isBuiltIn);
      void saveCloudSlot(
        uid,
        'presets',
        {
          forgePresets: loadPersistedForgePresets(),
          extractYPresets: userExtractYPresets,
          abilityPresets: loadCharacterAbilityPresets().filter((p) => !p.isBuiltIn),
        },
        cloudKnownSlotsRef.current.has('presets')
      )
        .then(() => {
          cloudKnownSlotsRef.current.add('presets');
          setCloudSyncStatus('synced');
          setCloudLastSyncedAt(Date.now());
        })
        .catch(() => setCloudSyncStatus('error'));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [cloudUser, presetsSyncNonce]);

  const handleCloudSignIn = useCallback(async () => {
    setCloudSyncStatus('syncing');
    setCloudSyncMessage('Opening Google Sign-In...');
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudSyncMessage(err instanceof Error ? err.message : 'Sign-in cancelled or failed.');
    }
  }, []);

  const handleCloudSignOut = useCallback(async () => {
    try {
      await signOutAccount();
      setCloudSyncMessage(null);
    } catch {
      setCloudSyncStatus('error');
    }
  }, []);

  const handleCloudSyncNow = useCallback(async () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    setCloudSyncMessage('Syncing all local changes & presets to cloud...');
    try {
      await pushAllLocalSlotsToCloud(cloudUser.uid);
      setCloudSyncStatus('synced');
      setCloudLastSyncedAt(Date.now());
      setCloudSyncMessage('All cards, decks, settings & presets synced to cloud.');
    } catch (err) {
      setCloudSyncStatus('error');
      setCloudSyncMessage(err instanceof Error ? err.message : 'Manual sync failed.');
    }
  }, [cloudUser, pushAllLocalSlotsToCloud]);

  const handlePersistBattleDecks = (state: BattleDecksState) => {
    setBattleDecks(state);
    savePersistedBattleDecks(state);
  };

  const handleUpdateCampaignState = useCallback((next: CampaignState) => {
    setCampaignState(next);
    savePersistedCampaignState(next);
  }, []);

  const handleSelectCampaignStage = useCallback(
    (stageNumber: number) => {
      setCampaignState((prev) => {
        const next: CampaignState = { ...prev, selectedStage: stageNumber };
        savePersistedCampaignState(next);
        return next;
      });
    },
    []
  );

  const handleUpdateCampaignDecks = useCallback(
    (decks: BattleDeckEntry[], equippedIndex: number) => {
      setCampaignState((prev) => {
        const next = syncCampaignDecksIntoState(
          prev,
          decks,
          equippedIndex,
          cardsRef.current
        );
        savePersistedCampaignState(next);
        return next;
      });
    },
    []
  );

  const handleSelectCampaignDeckIndex = useCallback((deckIndex: number) => {
    setCampaignState((prev) => {
      const { decks } = getCampaignDecksForEditor(prev);
      const next = syncCampaignDecksIntoState(
        prev,
        decks,
        deckIndex,
        cardsRef.current
      );
      savePersistedCampaignState(next);
      return next;
    });
  }, []);

  const handleOpenCampaignPack = useCallback(
    (packId: string): CardData[] | null => {
      let revealed: CardData[] | null = null;
      setCampaignState((prev) => {
        const outcome = openCampaignPack(prev, packId, cardsRef.current);
        if (!outcome) return prev;
        revealed = outcome.revealedCards;
        savePersistedCampaignState(outcome.nextState);
        return outcome.nextState;
      });
      return revealed;
    },
    []
  );

  const equippedBattleDeck = battleDecks.decks[battleDecks.equippedIndex];
  const equippedEnemyDeck =
    battleDecks.enemyDecks?.[battleDecks.enemyEquippedIndex ?? 0];
  const campaignEnemyDeckInput = activeCampaignStage
    ? resolveCampaignEnemyDeckInput(
        activeCampaignStage,
        cards,
        campaignState.campaignDeck.leadHeroId
      )
    : null;
  // Keep linter aware of helper availability if needed
  void handleUpdateCampaignState;

  if (!artCacheReady) {
    return (
      <div className="min-h-screen w-full bg-[#090b10] flex flex-col items-center justify-center p-6 text-center">
        <div className="fantasy-panel rounded-xl px-8 py-6 space-y-2">
          <div className="font-display text-xl font-bold tracking-[0.18em] text-[#f3cf88]">
            ABYSSAL LEGENDS
          </div>
          <p className="text-xs text-[#b8aa93]">Awakening dark fantasy archives...</p>
        </div>
      </div>
    );
  }

  return (
    <CardDisplaySettingsProvider settings={settings}>
      {screen === 'title' && (
        <MainMenu
          adminActivated={settings.adminActivated}
          chosenHeroCount={chosenHeroIds.length}
          unopenedPacksCount={campaignState.unopenedPacks.length}
          menuBackgroundUrl={cachedArtMap['bg-menu']}
          cardBackUrl={cachedArtMap['card-back']}
          cloudUser={cloudUser}
          cloudSyncStatus={cloudSyncStatus}
          onCloudSignIn={() => void handleCloudSignIn()}
          onStartPlay={() => {
            setActiveCampaignStage(null);
            setCampaignVictorySummary(null);
            soundEngine.playModalOpen();
            enterFullscreenOnPlay();
            setScreen('battle-grid');
          }}
          onStartCampaign={() => {
            setCampaignInitialTab('map');
            setScreen('campaign');
          }}
          onOpenPacks={() => {
            setCampaignInitialTab('rewards');
            setScreen('campaign');
          }}
          onDeckEdit={() => setScreen('battle-deck-edit')}
          onOpenOptions={() => {
            soundEngine.playModalOpen();
            setOptionsOpen(true);
          }}
          onOpenLibraries={() => setScreen('libraries')}
          onOpenTutorial={() => {
            soundEngine.playModalOpen();
            setLibrariesNav({
              mainCategory: 'general',
              generalSubTab: 'tutorial',
              key: Date.now(),
            });
            setScreen('libraries');
          }}
        />
      )}

      {screen === 'campaign' && (
        <CampaignView
          key={`campaign-${campaignInitialTab}`}
          campaignState={campaignState}
          allCards={cards}
          cachedArtMap={cachedArtMap}
          heroConfig={settings.heroConfig}
          initialTab={campaignInitialTab}
          onSelectStage={handleSelectCampaignStage}
          onUpdateCampaignDecks={handleUpdateCampaignDecks}
          onSelectCampaignDeckIndex={handleSelectCampaignDeckIndex}
          onOpenPack={handleOpenCampaignPack}
          onStartStageBattle={(stage, chosenDeckIndex) => {
            if (typeof chosenDeckIndex === 'number') {
              handleSelectCampaignDeckIndex(chosenDeckIndex);
            }
            setActiveCampaignStage(stage);
            setCampaignVictorySummary(null);
            enterFullscreenOnPlay();
            setScreen('battle-grid');
          }}
          onReturnToMenu={() => {
            setActiveCampaignStage(null);
            setScreen('title');
          }}
          onOpenLibraryCampaignArt={() => {
            setLibrariesNav({
              mainCategory: 'general',
              generalSubTab: 'arena-art',
              arenaSlotKey: 'campaign-top-banner',
              key: Date.now(),
            });
            setScreen('libraries');
          }}
        />
      )}

      {screen === 'libraries' && (
        <CardsLibraryView
          cards={cards}
          cachedArtMap={cachedArtMap}
          onRegenerateArt={handleRegenerateArt}
          onUploadArtKey={handleUploadArtKey}
          onResetArtKey={handleResetArtKey}
          onAssignArtKey={handleAssignArtKey}
          onBack={() => setScreen('title')}
          onDeleteCustomCard={handleDeleteCustomCard}
          deletedItems={deletedItems}
          externalPresetsSyncKey={backupSyncKey}
          onPresetsChanged={() => setPresetsSyncNonce((n) => n + 1)}
          onArchiveDeletedPreset={handleArchiveDeletedPreset}
          onArchiveDeletedEffects={handleArchiveDeletedEffects}
          onRestoreDeletedItem={handleRestoreDeletedItem}
          onUpdateCard={handleUpdateCustomCard}
          onReplaceAllCards={handleReplaceAllCards}
          onSaveCard={handleSaveCustomCard}
          onAddToBattleDeck={handleAddCardToBattleDeck}
          onPlayWithCard={handlePlayWithCard}
          equippedBattleDeckName={equippedBattleDeck?.name}
          equippedBattleDeckCount={equippedBattleDeck?.cardIds.length ?? 0}
          initialNavigation={librariesNav}
          targetImpacts={targetImpacts}
          onUpdateTargetImpacts={(next) => {
            setTargetImpacts(next);
            savePersistedTargetImpacts(next);
          }}
          onOpenCampaign={() => {
            setCampaignInitialTab('map');
            setScreen('campaign');
          }}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          campaignDialogues={campaignDialogues}
          onUpdateCampaignDialogues={(next) => {
            setCampaignDialogues(next);
            savePersistedCampaignDialogues(next);
          }}
        />
      )}

      {screen === 'battle-deck-edit' && (
        <BattleDeckBuilderView
          cards={cards}
          cachedArtMap={cachedArtMap}
          battleDecks={battleDecks}
          heroConfig={settings.heroConfig}
          onPersist={handlePersistBattleDecks}
          onBack={() => setScreen('title')}
          onEnterBattle={(state) => {
            setActiveCampaignStage(null);
            setCampaignVictorySummary(null);
            enterFullscreenOnPlay();
            handlePersistBattleDecks(state);
            setScreen('battle-grid');
          }}
        />
      )}

      {screen === 'battle-grid' && (
        <TacticalBattleView
          key={[
            activeCampaignStage
              ? `campaign-s${activeCampaignStage.stageNumber}|${campaignState.campaignDeck.leadHeroId ?? 'none'}|${campaignState.campaignDeck.cardIds.join(',')}`
              : equippedBattleDeck
                ? `${equippedBattleDeck.leadHeroId}|${equippedBattleDeck.testMode ? 'test' : 'evo'}|${equippedBattleDeck.cardIds.join(',')}`
                : 'default-battle-deck',
            activeCampaignStage
              ? `campaign-enemy-${activeCampaignStage.stageNumber}`
              : equippedEnemyDeck
                ? `${equippedEnemyDeck.leadHeroId}|${equippedEnemyDeck.testMode ? 'test' : 'evo'}|${equippedEnemyDeck.cardIds.join(',')}`
                : 'default-enemy-deck',
          ].join('::')}
          allCards={cards}
          chosenHeroIds={chosenHeroIds}
          battleDeckCardIds={
            activeCampaignStage
              ? campaignState.campaignDeck.cardIds
              : equippedBattleDeck?.cardIds
          }
          battleLeadHeroId={
            activeCampaignStage
              ? campaignState.campaignDeck.leadHeroId
              : equippedBattleDeck?.leadHeroId
          }
          battleDeckTestMode={
            activeCampaignStage ? false : equippedBattleDeck?.testMode
          }
          exactDeckOnly={Boolean(activeCampaignStage)}
          enemyBattleDeckCardIds={
            activeCampaignStage
              ? campaignEnemyDeckInput?.cardIds
              : equippedEnemyDeck?.cardIds
          }
          enemyBattleLeadHeroId={
            activeCampaignStage
              ? campaignEnemyDeckInput?.leadHeroId
              : equippedEnemyDeck?.leadHeroId
          }
          enemyBattleDeckTestMode={
            activeCampaignStage ? false : equippedEnemyDeck?.testMode
          }
          enemyExactDeckOnly={Boolean(activeCampaignStage)}
          campaignStageLabel={
            activeCampaignStage
              ? `CAMPAIGN · STAGE ${activeCampaignStage.stageNumber}: ${activeCampaignStage.title}`
              : undefined
          }
          campaignDialogueKit={
            activeCampaignStage
              ? getStageDialogueKit(campaignDialogues, activeCampaignStage.stageNumber)
              : undefined
          }
          campaignRewardSummary={campaignVictorySummary}
          exitButtonLabel={activeCampaignStage ? 'Return to Campaign' : 'Main Menu'}
          onCampaignBattleComplete={(snap) => {
            if (!activeCampaignStage || !snap.victory) return;
            const outcome = completeCampaignStage(
              campaignState,
              activeCampaignStage.stageNumber
            );
            setCampaignState(outcome.nextState);
            savePersistedCampaignState(outcome.nextState);
            setCampaignVictorySummary(
              `+${outcome.packsAwarded.length} Card Pack${
                outcome.packsAwarded.length > 1 ? 's' : ''
              } · +${outcome.goldAwarded} Gold${
                outcome.unlockedNextStage
                  ? ` · Stage ${outcome.unlockedNextStage} Unlocked`
                  : ''
              }`
            );
          }}
          onOpenCampaignPacks={
            activeCampaignStage
              ? () => {
                  setActiveCampaignStage(null);
                  setCampaignInitialTab('rewards');
                  setScreen('campaign');
                }
              : undefined
          }
          cachedArtMap={cachedArtMap}
          settings={settings}
          targetImpacts={targetImpacts}
          onExitToMenu={() => {
            if (activeCampaignStage) {
              setActiveCampaignStage(null);
              setCampaignInitialTab('map');
              setScreen('campaign');
            } else {
              setScreen('title');
            }
          }}
          onOpenSettings={() => setOptionsOpen(true)}
          onGameStateChange={(state) => {
            document.body.dataset.state = state;
          }}
        />
      )}

      <OptionsModal
        isOpen={optionsOpen}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onSaveAsGlobalDefault={handleSaveAsGlobalDefault}
        onSaveAllAsGlobalDefault={handleSaveAllAsGlobalDefault}
        onClose={() => setOptionsOpen(false)}
        onOpenCardForge={() => {
          setOptionsOpen(false);
          setLibrariesNav({
            mainCategory: 'art-forge',
            artForgeSubTab: 'card-forge',
            key: Date.now(),
          });
          setScreen('libraries');
        }}
        onOpenLibraries={() => {
          setOptionsOpen(false);
          setScreen('libraries');
        }}
        battleMode={screen === 'battle-grid'}
        cachedArtMap={cachedArtMap}
        backupCounts={{
          decks: battleDecks.decks.length + (battleDecks.enemyDecks?.length ?? 0),
          cards: cards.length,
          forgedCards: cards.filter((c) => c.isCustom).length,
          forgePresets: optionsOpen ? loadPersistedForgePresets().length : 0,
          heroProfiles: Object.keys(settings.heroConfig?.heroProfilesByCardId ?? {}).length,
          deletedItems: deletedItems.length,
          customArt: Object.keys(cachedArtMap).length,
        }}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
        cloudUser={cloudUser}
        cloudSyncStatus={cloudSyncStatus}
        cloudLastSyncedAt={cloudLastSyncedAt}
        cloudSyncMessage={cloudSyncMessage}
        onCloudSignIn={handleCloudSignIn}
        onCloudSignOut={handleCloudSignOut}
        onCloudSyncNow={handleCloudSyncNow}
      />
    </CardDisplaySettingsProvider>
  );
}
