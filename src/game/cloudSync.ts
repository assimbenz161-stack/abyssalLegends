import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BattleDecksState,
  CardData,
  CharacterAbilityPreset,
  DeletedArchiveItem,
  ExtractYPreset,
  ForgePreset,
  GameSettings,
  TargetImpactsMap,
} from '../types/game';
import { SEED_CARDS } from '../data/seedCards';
import {
  sanitizeBattleDecksState,
  sanitizeCharacterAbilityPresets,
  sanitizeDeletedItems,
  sanitizeSettings,
  stripLegacyCoreCards,
} from './cardLogic';
import { sanitizeTargetImpacts } from './targetImpactVisuals';

export type CloudSlotCategory =
  | 'settings'
  | 'decks'
  | 'cards'
  | 'presets'
  | 'impacts'
  | 'archive';

export interface CloudHydratedSnapshot {
  settings?: GameSettings;
  cards?: CardData[];
  deletedSeedIds?: string[];
  chosenHeroIds?: string[];
  battleDecks?: BattleDecksState;
  forgePresets?: ForgePreset[];
  extractYPresets?: ExtractYPreset[];
  abilityPresets?: CharacterAbilityPreset[];
  targetImpacts?: TargetImpactsMap;
  deletedItems?: DeletedArchiveItem[];
  syncedCategories: CloudSlotCategory[];
}

export const CLOUD_SYNC_SCHEMA_VERSION = 1;
const MAX_CLOUD_DATA_URL_CHARS = 12_000;

/**
 * Recursively converts JS objects into Firestore-safe maps/arrays:
 * - Strips `undefined` fields (Firestore rejects `undefined`)
 * - Drops oversized `data:` base64 blobs (>12 KB) so documents remain well under 1 MB
 */
export function sanitizeValueForFirestore<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (typeof value === 'string') {
    if (value.startsWith('data:') && value.length > MAX_CLOUD_DATA_URL_CHARS) {
      return '' as unknown as T;
    }
    return value;
  }
  if (typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => sanitizeValueForFirestore(item)) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (v === undefined) continue;
    const cleaned = sanitizeValueForFirestore(v);
    if (typeof cleaned === 'string' && cleaned === '' && typeof v === 'string' && v.startsWith('data:') && v.length > MAX_CLOUD_DATA_URL_CHARS) {
      continue;
    }
    out[k] = cleaned;
  }
  return out as T;
}

const SEED_CARD_CANONICAL_JSON = new Map<string, string>(
  SEED_CARDS.map((card) => [card.id, JSON.stringify(sanitizeValueForFirestore(card))])
);

/**
 * Extracts only custom forged cards + modified seed cards to keep Firestore
 * payloads tiny (<30 KB instead of >300 KB) and future-proof against new seeds.
 */
export function compactCardsForCloud(cards: CardData[]): CardData[] {
  const result: CardData[] = [];
  for (const card of cards) {
    const sanitized = sanitizeValueForFirestore(card);
    const seedJson = SEED_CARD_CANONICAL_JSON.get(card.id);
    if (!seedJson || JSON.stringify(sanitized) !== seedJson) {
      result.push(sanitized);
    }
  }
  return result;
}

/**
 * Merges cloud-persisted custom/modified cards and deleted seed IDs back with
 * bundled `SEED_CARDS`, preserving order and any oversized local data URIs if present.
 */
export function hydrateCardsFromCloud(
  deltaCards: CardData[],
  deletedSeedIds: string[],
  localCardsFallback: CardData[] = []
): CardData[] {
  const deletedSet = new Set(deletedSeedIds);
  const deltaById = new Map<string, CardData>();
  const localById = new Map<string, CardData>(localCardsFallback.map((c) => [c.id, c]));
  const cleanDeltaCards = stripLegacyCoreCards(deltaCards);

  for (const card of cleanDeltaCards) {
    const localMatch = localById.get(card.id);
    const mergedCard: CardData = { ...card };
    if (localMatch) {
      if (!mergedCard.customArtUrl && localMatch.customArtUrl) {
        mergedCard.customArtUrl = localMatch.customArtUrl;
      }
      if (!mergedCard.customAttackStripUrl && localMatch.customAttackStripUrl) {
        mergedCard.customAttackStripUrl = localMatch.customAttackStripUrl;
      }
      if (!mergedCard.customAttackGifUrl && localMatch.customAttackGifUrl) {
        mergedCard.customAttackGifUrl = localMatch.customAttackGifUrl;
      }
      if (!mergedCard.customSummonStripUrl && localMatch.customSummonStripUrl) {
        mergedCard.customSummonStripUrl = localMatch.customSummonStripUrl;
      }
      if (!mergedCard.customAbilityStripUrl && localMatch.customAbilityStripUrl) {
        mergedCard.customAbilityStripUrl = localMatch.customAbilityStripUrl;
      }
    }
    deltaById.set(mergedCard.id, mergedCard);
  }

  const seedIdSet = new Set(SEED_CARDS.map((c) => c.id));
  const customOnly = cleanDeltaCards
    .filter((c) => !seedIdSet.has(c.id))
    .map((c) => deltaById.get(c.id) ?? c);

  const mergedSeeds: CardData[] = [];
  for (const seed of SEED_CARDS) {
    if (deletedSet.has(seed.id)) continue;
    mergedSeeds.push(deltaById.get(seed.id) ?? seed);
  }

  return [...customOnly, ...mergedSeeds];
}

export async function ensureUserProfileDoc(user: User): Promise<void> {
  if (!user.uid || !user.emailVerified) return;
  const profilePath = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  let existsDoc = false;
  try {
    const snap = await getDoc(ref);
    existsDoc = snap.exists();
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, profilePath);
  }

  const displayName = (user.displayName || user.email?.split('@')[0] || 'Commander').slice(0, 120);
  const baseFields: Record<string, unknown> = {
    uid: user.uid,
    displayName,
    updatedAt: serverTimestamp(),
  };
  if (user.email) baseFields.email = user.email.slice(0, 256);
  if (user.photoURL) baseFields.photoURL = user.photoURL.slice(0, 512);

  try {
    if (!existsDoc) {
      await setDoc(ref, {
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, baseFields, { merge: true });
    }
  } catch (err) {
    handleFirestoreError(err, existsDoc ? OperationType.UPDATE : OperationType.CREATE, profilePath);
  }
}

export async function saveCloudSlot(
  uid: string,
  category: CloudSlotCategory,
  payload: Record<string, unknown>,
  knownCreated?: boolean
): Promise<void> {
  const path = `users/${uid}/saveSlots/${category}`;
  const ref = doc(db, 'users', uid, 'saveSlots', category);
  const safePayload = sanitizeValueForFirestore(payload);

  let alreadyExists = knownCreated ?? false;
  if (!alreadyExists) {
    try {
      const snap = await getDoc(ref);
      alreadyExists = snap.exists();
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  }

  try {
    if (!alreadyExists) {
      await setDoc(ref, {
        uid,
        category,
        schemaVersion: CLOUD_SYNC_SCHEMA_VERSION,
        payload: safePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(
        ref,
        {
          schemaVersion: CLOUD_SYNC_SCHEMA_VERSION,
          payload: safePayload,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
  } catch (err) {
    handleFirestoreError(
      err,
      alreadyExists ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function loadAllCloudSaveSlots(
  uid: string,
  localCardsFallback: CardData[]
): Promise<CloudHydratedSnapshot> {
  const categories: CloudSlotCategory[] = [
    'cards',
    'decks',
    'settings',
    'presets',
    'impacts',
    'archive',
  ];

  const slotDocs = new Map<CloudSlotCategory, Record<string, unknown>>();
  await Promise.all(
    categories.map(async (category) => {
      const path = `users/${uid}/saveSlots/${category}`;
      try {
        const snap = await getDoc(doc(db, 'users', uid, 'saveSlots', category));
        if (snap.exists()) {
          const data = snap.data() as { payload?: unknown };
          if (data?.payload && typeof data.payload === 'object' && !Array.isArray(data.payload)) {
            slotDocs.set(category, data.payload as Record<string, unknown>);
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, path);
      }
    })
  );

  const syncedCategories = Array.from(slotDocs.keys());
  const out: CloudHydratedSnapshot = { syncedCategories };

  let activeCardsPool = localCardsFallback;
  const cardsPayload = slotDocs.get('cards');
  if (cardsPayload) {
    const rawDelta = Array.isArray(cardsPayload.deltaCards)
      ? (cardsPayload.deltaCards as CardData[])
      : [];
    const rawDeletedSeedIds = Array.isArray(cardsPayload.deletedSeedIds)
      ? (cardsPayload.deletedSeedIds.filter((id): id is string => typeof id === 'string'))
      : [];
    const hydratedCards = hydrateCardsFromCloud(rawDelta, rawDeletedSeedIds, localCardsFallback);
    out.cards = hydratedCards;
    out.deletedSeedIds = rawDeletedSeedIds;
    activeCardsPool = hydratedCards;
  }

  const decksPayload = slotDocs.get('decks');
  if (decksPayload) {
    if (decksPayload.battleDecks) {
      const sanitizedDecks = sanitizeBattleDecksState(decksPayload.battleDecks, activeCardsPool);
      if (sanitizedDecks) out.battleDecks = sanitizedDecks;
    }
    if (Array.isArray(decksPayload.chosenHeroIds)) {
      const validIds = decksPayload.chosenHeroIds
        .filter(
          (id): id is string =>
            typeof id === 'string' && activeCardsPool.some((c) => c.id === id)
        )
        .slice(0, 3);
      if (validIds.length > 0) out.chosenHeroIds = validIds;
    }
  }

  const settingsPayload = slotDocs.get('settings');
  if (settingsPayload && settingsPayload.settings) {
    out.settings = sanitizeSettings(settingsPayload.settings);
  }

  const presetsPayload = slotDocs.get('presets');
  if (presetsPayload) {
    if (Array.isArray(presetsPayload.forgePresets)) {
      out.forgePresets = presetsPayload.forgePresets as ForgePreset[];
    }
    if (Array.isArray(presetsPayload.extractYPresets)) {
      out.extractYPresets = presetsPayload.extractYPresets as ExtractYPreset[];
    }
    if (Array.isArray(presetsPayload.abilityPresets)) {
      out.abilityPresets = sanitizeCharacterAbilityPresets(presetsPayload.abilityPresets);
    }
  }

  const impactsPayload = slotDocs.get('impacts');
  if (impactsPayload && impactsPayload.targetImpacts) {
    out.targetImpacts = sanitizeTargetImpacts(impactsPayload.targetImpacts);
  }

  const archivePayload = slotDocs.get('archive');
  if (archivePayload && Array.isArray(archivePayload.deletedItems)) {
    out.deletedItems = sanitizeDeletedItems(archivePayload.deletedItems);
  }

  return out;
}
