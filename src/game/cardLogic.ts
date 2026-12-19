import { POWER_SOCKETS } from '../data/powerSockets';
import { DEFAULT_CHOSEN_HERO_IDS, SEED_CARDS } from '../data/seedCards';
import { buildEffectTextFromSlots, getCardWheelSlots } from './effectVisuals';
import { DEFAULT_HERO_CONFIG, sanitizeHeroConfig } from './heroLogic';
import type {
  BattleDecksState,
  CardData,
  CardType,
  CharacterAbilityPreset,
  CombatantState,
  DeletedArchiveItem,
  ElementType,
  ForgePreset,
  FullGameBackupFile,
  GameSettings,
  PowerSocketId,
  RarityTier,
  SpellEffectConfig,
  SpellTargetMode,
  StatusState,
} from '../types/game';

export const STORAGE_KEYS = {
  CARDS: 'abyssal_legends_cards_v1',
  DECK: 'abyssal_legends_deck_v1',
  SETTINGS: 'abyssal_legends_settings_v1',
  BATTLE_DECKS: 'abyssal_legends_battle_decks_v1',
  EFFECTS_RESET_V2: 'abyssal_legends_effects_reset_v2',
  FORGE_PRESETS: 'abyssal_legends_forge_presets_v1',
  ABILITY_PRESETS: 'abyssal_legends_ability_presets_v1',
  DELETED_ITEMS: 'abyssal_legends_deleted_items_v1',
  DELETED_SEED_IDS: 'abyssal_legends_deleted_seed_ids_v1',
  EMBERFANG_SCALING_V1: 'abyssal_legends_emberfang_scaling_v1',
  MONSTER_AVG_REBALANCE_V1: 'abyssal_legends_monster_avg_rebalance_v1',
  NEW5_EVOLVE_REFRESH_V1: 'abyssal_legends_new5_evolve_refresh_v1',
  PORTRAITS_SYNC_V1: 'abyssal_legends_portraits_sync_v1',
  CRIMSONHORN_EXTRACT_Y_FRESH_V1: 'abyssal_legends_crimsonhorn_extract_y_fresh_v1',
  TERRABANE_DRAW_SLOT2_V1: 'abyssal_legends_terrabane_draw_slot2_v1',
  TERRABANE_TRANSFORM_SLOT3_V1: 'abyssal_legends_terrabane_transform_slot3_v1',
  TERRABANE_LVL2_ATK_SLOT3_V1: 'abyssal_legends_terrabane_lvl2_atk_slot3_v1',
  TERRABANE_POWERS_SYNC_V2: 'abyssal_legends_terrabane_powers_sync_v2',
  TERRABANE_LVL2_ATTACKS_V1: 'abyssal_legends_terrabane_lvl2_attacks_v1',
  TERRABANE_LVL2_EXTRACT_Z_V1: 'abyssal_legends_terrabane_lvl2_extract_z_v1',
  TERRABANE_LVL3_EXTRACT_Z1_V1: 'abyssal_legends_terrabane_lvl3_extract_z1_v1',
  TERRABANE_LVL4_EXTRACT_Z2_V1: 'abyssal_legends_terrabane_lvl4_extract_z2_v1',
  TERRABANE_LVL6_EXTRACT_Z3_V1: 'abyssal_legends_terrabane_lvl6_extract_z3_v1',
  LEGACY_VISUAL_ART_STRIP_V1: 'abyssal_legends_legacy_art_strip_v1',
  CORE_CARDS_AND_XXV_CLEANUP_V1: 'abyssal_legends_core_cleanup_xxv_v1',
  MALAKOR_DRAG_ABILITY_V1: 'abyssal_legends_malakor_drag_ability_v1',
  MEDUSARA_ACIDIC_CORROSION_V1: 'abyssal_legends_medusara_acid_v1',
  OPTIONS_SECTIONS_OPEN_V3: 'abyssal_legends_options_open_v3',
  GLOBAL_DEFAULT_SETTINGS: 'abyssal_legends_global_default_settings_v1',
  GLOBAL_DEFAULT_GAME: 'abyssal_legends_global_default_game_v1',
};

export const LEGACY_CORE_CARD_IDS = new Set<string>([
  'card-shadow-fiend',
  'card-abyssal-titan',
  'card-ember-drake',
  'card-solar-valkyrie',
  'card-venom-hydra',
  'card-storm-archon',
  'card-void-reaper',
  'card-iron-colossus',
  'card-frost-wraith',
  'card-blood-knight',
  'card-oracle-wyrm',
  'card-abyssal-oracle',
]);

export function isLegacySoulReaperCard(
  item: Pick<CardData, 'id' | 'name' | 'artKey'> | { id?: string; name?: string; cardName?: string; artKey?: string } | null | undefined
): boolean {
  if (!item) return false;
  if (item.id && LEGACY_CORE_CARD_IDS.has(item.id)) return true;
  const hay = `${item.id ?? ''} ${item.name ?? ''} ${'cardName' in item ? (item.cardName ?? '') : ''} ${item.artKey ?? ''}`;
  return /\bsoul\s*reaper\b/i.test(hay) || /soul[-_]?reaper/i.test(hay);
}

/** Strip retired legacy cards from any card pool (saved, cloud, or backup). */
export function stripLegacyCoreCards(cards: CardData[]): CardData[] {
  return cards.filter((c) => c && !isLegacySoulReaperCard(c));
}

/**
 * Purge legacy Soul Reaper cards, repair untouched seed spells whose effectText
 * was wiped to empty string, and deduplicate cards by ID and normalized (cardType + name).
 */
export function deduplicateAndSanitizeCards(cards: CardData[]): CardData[] {
  const seedById = new Map(SEED_CARDS.map((s) => [s.id, s]));
  const seenIds = new Set<string>();
  const seenTypeAndName = new Set<string>();

  // Process canonical SEED_CARDS IDs first if present in array so seed IDs always win over stale duplicates of the same name.
  const ordered = [
    ...cards.filter((c) => c && seedById.has(c.id)),
    ...cards.filter((c) => c && !seedById.has(c.id)),
  ];

  const dedupedByKey: CardData[] = [];
  for (const raw of ordered) {
    if (!raw || typeof raw.id !== 'string' || typeof raw.name !== 'string') continue;
    if (isLegacySoulReaperCard(raw)) continue;
    if (seenIds.has(raw.id)) continue;

    const normalizedName = raw.name.trim().toUpperCase();
    const typeAndNameKey = `${raw.cardType === 'spell' ? 'spell' : 'unit'}::${normalizedName}`;
    if (normalizedName && seenTypeAndName.has(typeAndNameKey)) continue;

    let card = raw;
    const seed = seedById.get(card.id);
    if (seed && seed.cardType === 'spell' && card.cardType === 'spell') {
      const hasEffect = Boolean(card.effectText && card.effectText.trim().length > 0);
      const isLegacySoulReaping =
        card.id === 'card-spell-soul-reaping' &&
        card.spellEffect?.kind === 'slay-below-hp' &&
        (card.spellEffect.thresholdHp === undefined || card.spellEffect.thresholdHp === 200);
      card = {
        ...card,
        effectText: isLegacySoulReaping
          ? seed.effectText
          : hasEffect
            ? card.effectText
            : seed.effectText,
        subtitle: card.subtitle?.trim() ? card.subtitle : seed.subtitle,
        classification: card.classification?.trim() ? card.classification : seed.classification,
        spellSchool: card.spellSchool ?? seed.spellSchool,
        spellTarget: card.spellTarget ?? seed.spellTarget,
        spellEffect: isLegacySoulReaping
          ? {
              kind: 'slay-below-power',
              thresholdPower: 10,
              bonusPower: card.spellEffect?.bonusPower ?? 2,
            }
          : card.spellEffect ?? seed.spellEffect,
        abilitySequence:
          isLegacySoulReaping || !card.abilitySequence
            ? seed.abilitySequence ?? card.abilitySequence
            : card.abilitySequence,
        artKey: card.artKey || seed.artKey,
      };
    } else if (seed && seed.cardType !== 'spell') {
      // Ensure cards that have Super Power (or apex Super Power seeds) ALWAYS carry ALL Super Power slots
      // ('super-power' + 'upgrade-super-power') even if hydrated from an older saved snapshot.
      const seedHasSuperPower = Boolean(
        seed.effectSlots?.some((s) => s.effectId === 'super-power' || s.effectId === 'upgrade-super-power')
      );
      const cardHasSuperPower = Boolean(
        card.effectSlots?.some((s) => s.effectId === 'super-power' || s.effectId === 'upgrade-super-power')
      );
      if (seedHasSuperPower || cardHasSuperPower) {
        const baseSlots: import('../types/game').CardWheelSlot[] = Array.isArray(card.effectSlots) && card.effectSlots.length > 0
          ? card.effectSlots.map((s, idx) => ({ ...s, slotNumber: (idx + 1) as 1 | 2 | 3 | 4 | 5 }))
          : (seed.effectSlots ?? []).map((s, idx) => ({ ...s, slotNumber: (idx + 1) as 1 | 2 | 3 | 4 | 5 }));
        while (baseSlots.length < 5) {
          baseSlots.push({
            slotNumber: (baseSlots.length + 1) as 1 | 2 | 3 | 4 | 5,
            effectId: null,
            enabled: false,
            durationMs: 1500,
          });
        }
        let changedSlots = false;
        const hasSp = baseSlots.some((s) => s.effectId === 'super-power');
        const hasUpSp = baseSlots.some((s) => s.effectId === 'upgrade-super-power');
        if (!hasSp) {
          const seedSp = seed.effectSlots?.find((s) => s.effectId === 'super-power');
          const emptyIdx = baseSlots.findIndex((s, i) => i > 0 && !s.effectId);
          const targetIdx = emptyIdx >= 0 ? emptyIdx : 2;
          baseSlots[targetIdx] = seedSp
            ? { ...seedSp, slotNumber: (targetIdx + 1) as 1 | 2 | 3 | 4 | 5 }
            : {
                slotNumber: (targetIdx + 1) as 1 | 2 | 3 | 4 | 5,
                effectId: 'super-power',
                enabled: true,
                durationMs: 6000,
                value: Math.max(85, Math.min(120, seed.power || 85)),
              };
          changedSlots = true;
        }
        if (!hasUpSp) {
          const seedUp = seed.effectSlots?.find((s) => s.effectId === 'upgrade-super-power');
          const emptyIdx = baseSlots.findIndex((s, i) => i > 0 && !s.effectId);
          const targetIdx = emptyIdx >= 0 ? emptyIdx : 3;
          baseSlots[targetIdx] = seedUp
            ? { ...seedUp, slotNumber: (targetIdx + 1) as 1 | 2 | 3 | 4 | 5 }
            : {
                slotNumber: (targetIdx + 1) as 1 | 2 | 3 | 4 | 5,
                effectId: 'upgrade-super-power',
                enabled: true,
                durationMs: 1600,
                value: 2,
              };
          changedSlots = true;
        }
        if (changedSlots) {
          card = {
            ...card,
            effectSlots: baseSlots,
            effectText: card.effectText?.trim() ? card.effectText : seed.effectText,
          };
        }
      }
      // Keep canonical attackSequence wired on Glaciermaw LVL 6 & Kitsara LVL 1 when old snapshots lack it
      if (
        (card.id === 'card-glaciermaw-lvl6' || card.id === 'card-kitsara-lvl1') &&
        seed.attackSequence &&
        (!card.attackSequence || card.attackSequence === 'basic')
      ) {
        card = {
          ...card,
          attackSequence: seed.attackSequence,
          attackBreakoutShowLocation: seed.attackBreakoutShowLocation ?? true,
        };
      }
    }

    seenIds.add(card.id);
    if (normalizedName) seenTypeAndName.add(typeAndNameKey);
    dedupedByKey.push(card);
  }

  // Restore original relative ordering for surviving IDs while keeping canonical cards intact.
  const survivingById = new Map(dedupedByKey.map((c) => [c.id, c]));
  const result: CardData[] = [];
  const emitted = new Set<string>();
  for (const raw of cards) {
    if (!raw || typeof raw.id !== 'string') continue;
    const clean = survivingById.get(raw.id);
    if (clean && !emitted.has(clean.id)) {
      result.push(clean);
      emitted.add(clean.id);
    }
  }
  return result;
}

export function deduplicateForgePresets(presets: ForgePreset[]): ForgePreset[] {
  const seenIds = new Set<string>();
  const seenNames = new Set<string>();
  const result: ForgePreset[] = [];
  for (const p of presets) {
    if (!p || typeof p.id !== 'string' || typeof p.name !== 'string') continue;
    if (isLegacySoulReaperCard(p)) continue;
    if (seenIds.has(p.id)) continue;
    const normKey = `${p.cardType === 'spell' ? 'spell' : 'unit'}::${p.name.trim().toUpperCase()}::${(p.cardName ?? '').trim().toUpperCase()}`;
    if (seenNames.has(normKey)) continue;
    seenIds.add(p.id);
    seenNames.add(normKey);
    result.push(p);
  }
  return result;
}

/** Battle Deck Builder limits (see BattleDeckBuilderView). */
export const MAX_BATTLE_DECK_SIZE = 50;
export const MIN_EQUIPPABLE_BATTLE_DECK = 10;
export const MAX_BATTLE_DECK_COPIES = 20;

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function roundStat(value: number, maxDecimals = 2): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** maxDecimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function clampStatValue(
  value: number,
  min: number,
  max: number,
  maxDecimals = 2
): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, roundStat(value, maxDecimals)));
}

export function formatStatDisplay(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return String(Math.round(value));
}

export const EVOLUTION_MAX_LEVEL = 6;
export const EVOLUTION_GAIN_MULTIPLIER = 1.35;
export const EMBERFANG_STAT_BASE = {
  attack: 13,
  health: 65,
  power: 8,
  attackStepGain: 5,
  healthStepGain: 25,
  powerStepGain: 3,
  growthFactor: EVOLUTION_GAIN_MULTIPLIER,
} as const;

export interface CardEvolutionInfo {
  familyId: string;
  level: number;
  isBaseTier: boolean;
  isEvolutionTier: boolean;
}

/**
 * Inspect whether a card belongs to an evolution line (`card-<family>-lvl<N>`).
 * LVL 2–6 tiers are evolution-locked: they cannot be added directly to decks
 * and arrive in battle as linked evolution packs unlocked by transforming LVL 1.
 */
export function getCardEvolutionInfo(
  card: Pick<CardData, 'id' | 'name'> | null | undefined
): CardEvolutionInfo | null {
  if (!card) return null;
  const idMatch = card.id.match(/^(.+)-lvl(\d+)$/i);
  if (idMatch) {
    const level = Number(idMatch[2]);
    return {
      familyId: idMatch[1].toLowerCase(),
      level,
      isBaseTier: level === 1,
      isEvolutionTier: level >= 2,
    };
  }
  return null;
}

export function isEvolutionLockedTier(
  card: Pick<CardData, 'id' | 'name'> | null | undefined
): boolean {
  const info = getCardEvolutionInfo(card);
  return Boolean(info && info.isEvolutionTier);
}

/**
 * Collect the full LVL 1 -> LVL 6 evolution pack associated with a card (sorted by level).
 * Returns an empty array if the card does not belong to a multi-tier evolution family.
 */
export function getEvolutionPackCards(
  card: Pick<CardData, 'id' | 'name'> | null | undefined,
  allCards: CardData[]
): CardData[] {
  const info = getCardEvolutionInfo(card);
  if (!info) return [];
  const members: Array<{ card: CardData; level: number }> = [];
  for (const candidate of allCards) {
    const cInfo = getCardEvolutionInfo(candidate);
    if (cInfo && cInfo.familyId === info.familyId) {
      members.push({ card: candidate, level: cInfo.level });
    }
  }
  members.sort((a, b) => a.level - b.level);
  return members.map((m) => m.card);
}

/** Resolve the default next evolution card (`LVL N+1`) in the same family, if present. */
export function getDefaultNextEvolutionCard(
  card: Pick<CardData, 'id' | 'name'> | null | undefined,
  allCards: CardData[]
): CardData | null {
  const info = getCardEvolutionInfo(card);
  if (!info) return null;
  const pack = getEvolutionPackCards(card, allCards);
  return (
    pack.find((c) => {
      const cInfo = getCardEvolutionInfo(c);
      return cInfo && cInfo.level === info.level + 1;
    }) ?? null
  );
}

export interface EvolutionLevelRow {
  level: number;
  attack: number;
  health: number;
  power: number;
  attackGain: number;
  healthGain: number;
  powerGain: number;
}

/**
 * Computes a 6-level stat progression where Lv 2 adds the initial step gains
 * (+5 ATK / +25 HP / +3 PWR by default) and each subsequent level multiplies
 * the previous level's gain by 1.35x. Defaults to whole-integer benchmark rows;
 * pass `{ includeDecimals: true }` to inspect the dormant fractional values.
 */
export function computeEvolutionStatProgression(options?: {
  baseAttack?: number;
  baseHealth?: number;
  basePower?: number;
  attackStepGain?: number;
  healthStepGain?: number;
  powerStepGain?: number;
  growthFactor?: number;
  maxLevel?: number;
  includeDecimals?: boolean;
}): EvolutionLevelRow[] {
  const baseAttack = options?.baseAttack ?? EMBERFANG_STAT_BASE.attack;
  const baseHealth = options?.baseHealth ?? EMBERFANG_STAT_BASE.health;
  const basePower = options?.basePower ?? EMBERFANG_STAT_BASE.power;
  const attackStepGain = options?.attackStepGain ?? EMBERFANG_STAT_BASE.attackStepGain;
  const healthStepGain = options?.healthStepGain ?? EMBERFANG_STAT_BASE.healthStepGain;
  const powerStepGain = options?.powerStepGain ?? EMBERFANG_STAT_BASE.powerStepGain;
  const growthFactor = options?.growthFactor ?? EVOLUTION_GAIN_MULTIPLIER;
  const maxLevel = Math.max(1, Math.floor(options?.maxLevel ?? EVOLUTION_MAX_LEVEL));
  const decimals = options?.includeDecimals ? 2 : 0;

  const rows: EvolutionLevelRow[] = [
    {
      level: 1,
      attack: clampStatValue(baseAttack, 0, 1000, decimals),
      health: clampStatValue(baseHealth, 1, 1000, decimals),
      power: clampStatValue(basePower, 0, 100, decimals),
      attackGain: 0,
      healthGain: 0,
      powerGain: 0,
    },
  ];

  let rawAtk = baseAttack;
  let rawHp = baseHealth;
  let rawPwr = basePower;
  let curAtkGain = attackStepGain;
  let curHpGain = healthStepGain;
  let curPwrGain = powerStepGain;

  for (let lvl = 2; lvl <= maxLevel; lvl++) {
    if (lvl > 2) {
      curAtkGain *= growthFactor;
      curHpGain *= growthFactor;
      curPwrGain *= growthFactor;
    }
    rawAtk += curAtkGain;
    rawHp += curHpGain;
    rawPwr += curPwrGain;
    rows.push({
      level: lvl,
      attack: clampStatValue(rawAtk, 0, 1000, decimals),
      health: clampStatValue(rawHp, 1, 1000, decimals),
      power: clampStatValue(rawPwr, 0, 100, decimals),
      attackGain: roundStat(curAtkGain, decimals),
      healthGain: roundStat(curHpGain, decimals),
      powerGain: roundStat(curPwrGain, decimals),
    });
  }

  return rows;
}

export interface CardValidationResult {
  valid: boolean;
  errors: string[];
  sanitized?: CardData;
}

export function validateAndBuildCustomCard(input: {
  id?: string;
  name: string;
  cardType?: CardType;
  spellSchool?: string;
  spellTarget?: SpellTargetMode;
  spellEffect?: SpellEffectConfig;
  spellScrollConfig?: CardData['spellScrollConfig'];
  spellImpactEffect?: CardData['spellImpactEffect'];
  spellCastTrigger?: CardData['spellCastTrigger'];
  element: ElementType;
  secondaryElement?: ElementType;
  power: number;
  attack: number;
  health: number;
  rarity: RarityTier;
  effectText: string;
  allowEmptyEffect?: boolean;
  artKey: CardData['artKey'];
  customArtUrl?: string;
  sockets: PowerSocketId[];
  subtitle?: string;
  nameColor?: string;
  classification?: string;
  classificationColor?: string;
  attackRange?: CardData['attackRange'];
  cardFrame?: CardData['cardFrame'];
  cardStyle?: CardData['cardStyle'];
  crestButton?: CardData['crestButton'];
  powerStyle?: CardData['powerStyle'];
  typeShape?: CardData['typeShape'];
  typeScale?: number;
  typeWidth?: number;
  typeHeight?: number;
  typeOffsetX?: number;
  typeOffsetY?: number;
  cardScale?: number;
  cardWidth?: number;
  cardHeight?: number;
  artScale?: number;
  artPanX?: number;
  artPanY?: number;
  attackIcon?: CardData['attackIcon'];
  attackColor?: string;
  attackIconColor?: string;
  attackSize?: number;
  attackOffsetX?: number;
  attackOffsetY?: number;
  healthIcon?: CardData['healthIcon'];
  healthColor?: string;
  healthIconColor?: string;
  healthSize?: number;
  healthOffsetX?: number;
  healthOffsetY?: number;
  attackSequence?: CardData['attackSequence'];
  attackSpeed?: number;
  attackSmoothness?: number;
  customAttackGifUrl?: string;
  customAttackStripUrl?: string;
  customAttackFrameCount?: number;
  customAttackReplacesCard?: boolean;
  customAttackBoxWidthPct?: number;
  customAttackBoxHeightPct?: number;
  customAttackCenterLeftPct?: number;
  customAttackCenterTopPct?: number;
  summonSequence?: CardData['summonSequence'];
  summonSpeed?: number;
  summonSmoothness?: number;
  customSummonGifUrl?: string;
  customSummonStripUrl?: string;
  customSummonFrameCount?: number;
  customSummonReplacesCard?: boolean;
  customSummonBoxWidthPct?: number;
  customSummonBoxHeightPct?: number;
  customSummonCenterLeftPct?: number;
  customSummonCenterTopPct?: number;
  abilitySequence?: CardData['abilitySequence'];
  abilitySpeed?: number;
  abilitySmoothness?: number;
  customAbilityGifUrl?: string;
  customAbilityStripUrl?: string;
  customAbilityFrameCount?: number;
  customAbilityReplacesCard?: boolean;
  customAbilityBoxWidthPct?: number;
  customAbilityBoxHeightPct?: number;
  customAbilityCenterLeftPct?: number;
  customAbilityCenterTopPct?: number;
}): CardValidationResult {
  const errors: string[] = [];
  const trimmedName = input.name.trim().toUpperCase();
  const trimmedEffect = input.effectText.trim();

  if (trimmedName.length < 2) {
    errors.push('Card name must be at least 2 characters.');
  }
  if (!input.allowEmptyEffect && trimmedEffect.length < 6) {
    errors.push('Card effect description must be at least 6 characters.');
  }
  if (input.allowEmptyEffect && trimmedEffect.length > 0 && trimmedEffect.length < 6) {
    errors.push('Card effect description must be at least 6 characters.');
  }
  if (input.cardType !== 'spell' && (input.sockets.length === 0 || input.sockets.length > 5)) {
    errors.push('Assign between 1 and 5 power-up sockets.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  const trimmedSubtitle = input.subtitle?.trim();
  const trimmedClass = input.classification?.trim();
  const rawTypeW = input.typeWidth ?? input.typeScale;
  const rawTypeH = input.typeHeight ?? input.typeScale;
  const clampedTypeWidth = typeof rawTypeW === 'number' ? clampNumber(rawTypeW, 25, 300) : 100;
  const clampedTypeHeight = typeof rawTypeH === 'number' ? clampNumber(rawTypeH, 25, 300) : 100;
  const clampedTypeOffsetX =
    typeof input.typeOffsetX === 'number' ? clampNumber(input.typeOffsetX, -40, 40) : 0;
  const clampedTypeOffsetY =
    typeof input.typeOffsetY === 'number' ? clampNumber(input.typeOffsetY, -40, 40) : 0;

  const rawCardW = input.cardWidth ?? input.cardScale;
  const rawCardH = input.cardHeight ?? input.cardScale;
  const clampedCardWidth = typeof rawCardW === 'number' ? clampNumber(rawCardW, 50, 200) : 100;
  const clampedCardHeight = typeof rawCardH === 'number' ? clampNumber(rawCardH, 50, 200) : 100;

  const hexColorRegex = /^#[0-9a-fA-F]{6}$/;
  const sanitizeHex = (val?: string) =>
    typeof val === 'string' && hexColorRegex.test(val.trim())
      ? val.trim().toLowerCase()
      : undefined;

  const sanitizedNameColor = sanitizeHex(input.nameColor);
  const sanitizedClassColor = sanitizeHex(input.classificationColor);
  const sanitizedAttackColor = sanitizeHex(input.attackColor);
  const sanitizedAttackIconColor = sanitizeHex(input.attackIconColor);
  const sanitizedHealthColor = sanitizeHex(input.healthColor);
  const sanitizedHealthIconColor = sanitizeHex(input.healthIconColor);

  const clampedAttackSize =
    typeof input.attackSize === 'number' ? clampNumber(input.attackSize, 60, 160) : 100;
  const clampedAttackOffsetX =
    typeof input.attackOffsetX === 'number' ? clampNumber(input.attackOffsetX, -24, 24) : 0;
  const clampedAttackOffsetY =
    typeof input.attackOffsetY === 'number' ? clampNumber(input.attackOffsetY, -24, 24) : 0;

  const clampedHealthSize =
    typeof input.healthSize === 'number' ? clampNumber(input.healthSize, 60, 160) : 100;
  const clampedHealthOffsetX =
    typeof input.healthOffsetX === 'number' ? clampNumber(input.healthOffsetX, -24, 24) : 0;
  const clampedHealthOffsetY =
    typeof input.healthOffsetY === 'number' ? clampNumber(input.healthOffsetY, -24, 24) : 0;

  const isSpell = input.cardType === 'spell';
  const trimmedSpellSchool = input.spellSchool?.trim().toUpperCase();
  const sanitized: CardData = {
    id: input.id || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmedName.slice(0, 26),
    ...(isSpell ? { cardType: 'spell' as const } : {}),
    ...(isSpell && trimmedSpellSchool ? { spellSchool: trimmedSpellSchool.slice(0, 22) } : {}),
    ...(isSpell && input.spellTarget ? { spellTarget: input.spellTarget } : {}),
    ...(isSpell && input.spellEffect ? { spellEffect: input.spellEffect } : {}),
    ...(isSpell && input.spellScrollConfig ? { spellScrollConfig: input.spellScrollConfig } : {}),
    ...(isSpell && input.spellImpactEffect ? { spellImpactEffect: input.spellImpactEffect } : {}),
    ...(isSpell && input.spellCastTrigger ? { spellCastTrigger: input.spellCastTrigger } : {}),
    element: input.element,
    ...(input.secondaryElement && input.secondaryElement !== input.element
      ? { secondaryElement: input.secondaryElement }
      : {}),
    power: clampStatValue(input.power, 0, 100, 0),
    attack: isSpell ? 0 : clampStatValue(input.attack, 0, 1000, 0),
    health: isSpell ? 0 : clampStatValue(input.health, 1, 1000, 0),
    rarity: input.rarity,
    effectText: trimmedEffect.slice(0, 220),
    artKey: input.artKey,
    customArtUrl: input.customArtUrl || undefined,
    sockets: input.sockets.slice(0, 5),
    ...(trimmedSubtitle ? { subtitle: trimmedSubtitle.slice(0, 48) } : {}),
    ...(sanitizedNameColor ? { nameColor: sanitizedNameColor } : {}),
    ...(trimmedClass
      ? { classification: trimmedClass.slice(0, 32) }
      : isSpell && trimmedSpellSchool
      ? { classification: `SPELL · ${trimmedSpellSchool.slice(0, 22)}` }
      : {}),
    ...(sanitizedClassColor ? { classificationColor: sanitizedClassColor } : {}),
    ...(input.attackRange ? { attackRange: input.attackRange } : {}),
    ...(input.cardFrame && input.cardFrame !== 'default' ? { cardFrame: input.cardFrame } : {}),
    ...(input.cardStyle && input.cardStyle !== 'classic' ? { cardStyle: input.cardStyle } : {}),
    ...(input.crestButton && input.crestButton !== 'default'
      ? { crestButton: input.crestButton }
      : {}),
    ...(input.powerStyle && input.powerStyle !== 'default' ? { powerStyle: input.powerStyle } : {}),
    ...(input.typeShape && input.typeShape !== 'default' ? { typeShape: input.typeShape } : {}),
    ...(clampedTypeWidth !== 100 ? { typeWidth: clampedTypeWidth } : {}),
    ...(clampedTypeHeight !== 100 ? { typeHeight: clampedTypeHeight } : {}),
    ...(clampedTypeOffsetX !== 0 ? { typeOffsetX: clampedTypeOffsetX } : {}),
    ...(clampedTypeOffsetY !== 0 ? { typeOffsetY: clampedTypeOffsetY } : {}),
    ...(clampedTypeWidth === clampedTypeHeight && clampedTypeWidth !== 100
      ? { typeScale: clampedTypeWidth }
      : {}),
    ...(clampedCardWidth !== 100 ? { cardWidth: clampedCardWidth } : {}),
    ...(clampedCardHeight !== 100 ? { cardHeight: clampedCardHeight } : {}),
    ...(clampedCardWidth === clampedCardHeight && clampedCardWidth !== 100
      ? { cardScale: clampedCardWidth }
      : {}),
    ...(typeof input.artScale === 'number' && input.artScale !== 100
      ? { artScale: clampNumber(input.artScale, 80, 160) }
      : {}),
    ...(typeof input.artPanX === 'number' && input.artPanX !== 0
      ? { artPanX: clampNumber(input.artPanX, -50, 50) }
      : {}),
    ...(typeof input.artPanY === 'number' && input.artPanY !== 0
      ? { artPanY: clampNumber(input.artPanY, -50, 50) }
      : {}),
    ...(input.attackIcon && input.attackIcon !== 'sword' ? { attackIcon: input.attackIcon } : {}),
    ...(sanitizedAttackColor ? { attackColor: sanitizedAttackColor } : {}),
    ...(sanitizedAttackIconColor ? { attackIconColor: sanitizedAttackIconColor } : {}),
    ...(clampedAttackSize !== 100 ? { attackSize: clampedAttackSize } : {}),
    ...(clampedAttackOffsetX !== 0 ? { attackOffsetX: clampedAttackOffsetX } : {}),
    ...(clampedAttackOffsetY !== 0 ? { attackOffsetY: clampedAttackOffsetY } : {}),
    ...(input.healthIcon && input.healthIcon !== 'heart' ? { healthIcon: input.healthIcon } : {}),
    ...(sanitizedHealthColor ? { healthColor: sanitizedHealthColor } : {}),
    ...(sanitizedHealthIconColor ? { healthIconColor: sanitizedHealthIconColor } : {}),
    ...(clampedHealthSize !== 100 ? { healthSize: clampedHealthSize } : {}),
    ...(clampedHealthOffsetX !== 0 ? { healthOffsetX: clampedHealthOffsetX } : {}),
    ...(clampedHealthOffsetY !== 0 ? { healthOffsetY: clampedHealthOffsetY } : {}),
    ...(input.attackSequence ? { attackSequence: input.attackSequence } : {}),
    ...(typeof input.attackSpeed === 'number'
      ? { attackSpeed: clampNumber(Math.round(input.attackSpeed * 100) / 100, 0.25, 3.0) }
      : {}),
    ...(typeof input.attackSmoothness === 'number'
      ? { attackSmoothness: clampNumber(Math.round(input.attackSmoothness), 0, 100) }
      : {}),
    ...(input.customAttackGifUrl ? { customAttackGifUrl: input.customAttackGifUrl } : {}),
    ...(input.customAttackStripUrl ? { customAttackStripUrl: input.customAttackStripUrl } : {}),
    ...(typeof input.customAttackFrameCount === 'number'
      ? { customAttackFrameCount: clampNumber(Math.round(input.customAttackFrameCount), 1, 32) }
      : {}),
    ...(input.customAttackReplacesCard ? { customAttackReplacesCard: true } : {}),
    ...(typeof input.customAttackBoxWidthPct === 'number'
      ? { customAttackBoxWidthPct: clampNumber(Math.round(input.customAttackBoxWidthPct), 80, 320) }
      : {}),
    ...(typeof input.customAttackBoxHeightPct === 'number'
      ? { customAttackBoxHeightPct: clampNumber(Math.round(input.customAttackBoxHeightPct), 80, 320) }
      : {}),
    ...(typeof input.customAttackCenterLeftPct === 'number'
      ? { customAttackCenterLeftPct: Math.round(clampNumber(input.customAttackCenterLeftPct, 10, 90) * 10) / 10 }
      : {}),
    ...(typeof input.customAttackCenterTopPct === 'number'
      ? { customAttackCenterTopPct: Math.round(clampNumber(input.customAttackCenterTopPct, 10, 90) * 10) / 10 }
      : {}),
    ...(input.summonSequence ? { summonSequence: input.summonSequence } : {}),
    ...(typeof input.summonSpeed === 'number'
      ? { summonSpeed: clampNumber(Math.round(input.summonSpeed * 100) / 100, 0.25, 3.0) }
      : {}),
    ...(typeof input.summonSmoothness === 'number'
      ? { summonSmoothness: clampNumber(Math.round(input.summonSmoothness), 0, 100) }
      : {}),
    ...(input.customSummonGifUrl ? { customSummonGifUrl: input.customSummonGifUrl } : {}),
    ...(input.customSummonStripUrl ? { customSummonStripUrl: input.customSummonStripUrl } : {}),
    ...(typeof input.customSummonFrameCount === 'number'
      ? { customSummonFrameCount: clampNumber(Math.round(input.customSummonFrameCount), 1, 32) }
      : {}),
    ...(input.customSummonReplacesCard ? { customSummonReplacesCard: true } : {}),
    ...(typeof input.customSummonBoxWidthPct === 'number'
      ? { customSummonBoxWidthPct: clampNumber(Math.round(input.customSummonBoxWidthPct), 80, 320) }
      : {}),
    ...(typeof input.customSummonBoxHeightPct === 'number'
      ? { customSummonBoxHeightPct: clampNumber(Math.round(input.customSummonBoxHeightPct), 80, 320) }
      : {}),
    ...(typeof input.customSummonCenterLeftPct === 'number'
      ? { customSummonCenterLeftPct: Math.round(clampNumber(input.customSummonCenterLeftPct, 10, 90) * 10) / 10 }
      : {}),
    ...(typeof input.customSummonCenterTopPct === 'number'
      ? { customSummonCenterTopPct: Math.round(clampNumber(input.customSummonCenterTopPct, 10, 90) * 10) / 10 }
      : {}),
    ...(input.abilitySequence ? { abilitySequence: input.abilitySequence } : {}),
    ...(typeof input.abilitySpeed === 'number'
      ? { abilitySpeed: Math.max(0.25, Math.min(3.0, Math.round(input.abilitySpeed * 100) / 100)) }
      : {}),
    ...(typeof input.abilitySmoothness === 'number'
      ? { abilitySmoothness: clampNumber(Math.round(input.abilitySmoothness), 0, 100) }
      : {}),
    ...(input.customAbilityGifUrl ? { customAbilityGifUrl: input.customAbilityGifUrl } : {}),
    ...(input.customAbilityStripUrl ? { customAbilityStripUrl: input.customAbilityStripUrl } : {}),
    ...(typeof input.customAbilityFrameCount === 'number'
      ? { customAbilityFrameCount: clampNumber(Math.round(input.customAbilityFrameCount), 1, 32) }
      : {}),
    ...(input.customAbilityReplacesCard ? { customAbilityReplacesCard: true } : {}),
    ...(typeof input.customAbilityBoxWidthPct === 'number'
      ? { customAbilityBoxWidthPct: clampNumber(Math.round(input.customAbilityBoxWidthPct), 80, 320) }
      : {}),
    ...(typeof input.customAbilityBoxHeightPct === 'number'
      ? { customAbilityBoxHeightPct: clampNumber(Math.round(input.customAbilityBoxHeightPct), 80, 320) }
      : {}),
    ...(typeof input.customAbilityCenterLeftPct === 'number'
      ? { customAbilityCenterLeftPct: Math.round(clampNumber(input.customAbilityCenterLeftPct, 10, 90) * 10) / 10 }
      : {}),
    ...(typeof input.customAbilityCenterTopPct === 'number'
      ? { customAbilityCenterTopPct: Math.round(clampNumber(input.customAbilityCenterTopPct, 10, 90) * 10) / 10 }
      : {}),
    isCustom: true,
    createdAt: Date.now(),
  };

  return { valid: true, errors: [], sanitized };
}

const FORGE_CONTROLLED_OPTIONAL_KEYS: (keyof CardData)[] = [
  'cardType',
  'spellSchool',
  'spellTarget',
  'spellEffect',
  'spellScrollConfig',
  'spellImpactEffect',
  'spellCastTrigger',
  'secondaryElement',
  'customArtUrl',
  'subtitle',
  'nameColor',
  'classification',
  'classificationColor',
  'attackRange',
  'cardFrame',
  'cardStyle',
  'crestButton',
  'powerStyle',
  'typeShape',
  'typeScale',
  'typeWidth',
  'typeHeight',
  'typeOffsetX',
  'typeOffsetY',
  'cardScale',
  'cardWidth',
  'cardHeight',
  'artScale',
  'artPanX',
  'artPanY',
  'attackIcon',
  'attackColor',
  'attackIconColor',
  'attackSize',
  'attackOffsetX',
  'attackOffsetY',
  'healthIcon',
  'healthColor',
  'healthIconColor',
  'healthSize',
  'healthOffsetX',
  'healthOffsetY',
  'attackSequence',
  'attackSpeed',
  'attackSmoothness',
];

/**
 * Merges newly forged card data onto an existing original card while preserving
 * the original card's identity (`id`, `isCustom`, `createdAt`) and any non-forge
 * metadata (summon/ability animations, effect wheel slots, super power caps, etc.).
 * Clears forge-controlled optional fields that were reset to default or emptied.
 */
export function mergeForgedCardWithOriginal(
  forged: CardData,
  original: CardData,
  overrides?: Partial<CardData>
): CardData {
  const base: CardData = { ...original };
  for (const key of FORGE_CONTROLLED_OPTIONAL_KEYS) {
    delete base[key];
  }
  const merged: CardData = {
    ...base,
    ...forged,
    id: original.id,
    isCustom: original.isCustom,
    createdAt: original.createdAt,
    ...(overrides ?? {}),
  };
  return merged;
}

export function createEmptyStatuses(): StatusState {
  return {
    burn: 0,
    burnTurns: 0,
    curse: 0,
    poison: 0,
    poisonTurns: 0,
    armor: 0,
    reflectRatio: 0,
    haste: 0,
  };
}

export function createCombatant(card: CardData): CombatantState {
  return {
    card: { ...card, sockets: [...card.sockets] },
    currentHealth: clampStatValue(card.health, 1, 1000),
    maxHealth: clampStatValue(card.health, 1, 1000),
    usedSocketIndices: [],
    socketCooldowns: {},
    statuses: createEmptyStatuses(),
  };
}

export function syncUsedSocketIndices(cooldowns: Record<number, number>): number[] {
  return Object.entries(cooldowns)
    .filter(([, cd]) => cd > 0)
    .map(([idx]) => Number(idx))
    .sort((a, b) => a - b);
}

export function tickSocketCooldowns(combatant: CombatantState): CombatantState {
  const nextCooldowns: Record<number, number> = {};
  for (const [idxStr, cd] of Object.entries(combatant.socketCooldowns)) {
    const nextVal = Math.max(0, cd - 1);
    if (nextVal > 0) {
      nextCooldowns[Number(idxStr)] = nextVal;
    }
  }
  return {
    ...combatant,
    socketCooldowns: nextCooldowns,
    usedSocketIndices: syncUsedSocketIndices(nextCooldowns),
  };
}

export function getElementalMultiplier(
  attacker: ElementType,
  defender: ElementType
): number {
  if (attacker === 'FIRE' && (defender === 'FROST' || defender === 'POISON / DARK')) {
    return 1.15;
  }
  if (attacker === 'LIGHT' && (defender === 'DARK' || defender === 'POISON / DARK')) {
    return 1.2;
  }
  if (attacker === 'DARK' && defender === 'LIGHT') {
    return 1.15;
  }
  if (attacker === 'LIGHTNING' && (defender === 'FROST' || defender === 'EARTH')) {
    return 1.15;
  }
  if (attacker === 'POISON / DARK' && defender === 'EARTH') {
    return 1.15;
  }
  return 1.0;
}

export interface AbilityContext {
  allyEchoCount?: number; // fallen + waiting heroes in 3-hero roster for Graveyard Echo
}

export interface AbilityResolution {
  updatedAttacker: CombatantState;
  updatedDefender: CombatantState;
  finalDamage: number;
  healAmount: number;
  armorGained: number;
  reflectedDamage: number;
  soulHexLeech: number;
  overcharged: boolean;
  bonusStrikeDamage: number;
  abilityName: string;
  statusLabel?: string;
  isCrit: boolean;
}

export function resolveSocketAbility(
  attacker: CombatantState,
  defender: CombatantState,
  socketIndex: number,
  context?: AbilityContext
): AbilityResolution {
  const socketId = attacker.card.sockets[socketIndex];
  const def = POWER_SOCKETS[socketId];
  if (!def) {
    return resolveBasicStrike(attacker, defender);
  }

  const hasteBonus = 1 + attacker.statuses.haste / 100;
  // Skull Curse reduces cursed attacker's damage by 25%
  const curseWeakness = attacker.statuses.curse > 0 ? 0.75 : 1.0;
  const elemMult = getElementalMultiplier(attacker.card.element, defender.card.element);

  let rawBase = def.baseDamage + (def.attackScaling ? Math.round(attacker.card.attack * def.attackScaling) : 0);

  // Graveyard Echo (drain): 90 void damage per fallen or waiting hero in 3-hero roster
  if (socketId === 'drain') {
    const echoCount = Math.max(1, context?.allyEchoCount ?? 2);
    rawBase = 90 * echoCount;
  }

  // Executioner's Rend (crit): 2x CRITICAL EXECUTION if target HP < 40% OR afflicted by Skull Curse / Burn
  const targetLowHp = defender.currentHealth < defender.maxHealth * 0.4;
  const targetAfflicted = defender.statuses.curse > 0 || defender.statuses.burn > 0;
  const isExecuteCrit = socketId === 'crit' && (targetLowHp || targetAfflicted);
  const isFuryCrit = socketId === 'fury' && attacker.statuses.haste >= 20;
  const isCrit = isExecuteCrit || isFuryCrit;

  let rawDamage = Math.round(rawBase * hasteBonus * curseWeakness * elemMult);
  if (isExecuteCrit) {
    rawDamage = Math.round(rawDamage * 2);
  } else if (isFuryCrit) {
    rawDamage = Math.round(rawDamage * 1.25);
  }

  // Storm Surge (haste): Overcharge if defender's Power stat is lower than attacker's
  const overcharged = socketId === 'haste' && defender.card.power < attacker.card.power;
  let bonusStrikeDamage = 0;
  if (overcharged) {
    bonusStrikeDamage = Math.max(
      25,
      Math.round((attacker.card.attack * 0.14 + attacker.card.power * 0.35) * curseWeakness * elemMult)
    );
  }

  const totalIncoming = rawDamage + bonusStrikeDamage;
  const absorbed = Math.min(defender.statuses.armor, totalIncoming);
  const finalDamage = Math.max(8, totalIncoming - absorbed);
  const remainingArmor = Math.max(0, defender.statuses.armor - absorbed);

  // Aegis / Spike Carapace reflection: 30% of raw incoming damage reflected back while defender shield was active
  const reflectedDamage =
    defender.statuses.armor > 0 && defender.statuses.reflectRatio > 0
      ? Math.round(totalIncoming * defender.statuses.reflectRatio)
      : 0;

  // Skull Curse Soul Hex: if attacker was cursed, casting an ability steals 60 HP back to the defender
  const soulHexLeech = attacker.statuses.curse > 0 ? 60 : 0;

  const healAmount = def.healAmount ?? 0;
  const armorGained = def.armorGain ?? 0;

  // Update cooldowns; if Overcharged by Storm Surge, refresh all OTHER socket cooldowns
  const nextCooldowns: Record<number, number> = overcharged
    ? {}
    : { ...attacker.socketCooldowns };
  nextCooldowns[socketIndex] = def.cooldownTurns;

  const nextAttackerStatuses: StatusState = {
    ...attacker.statuses,
    armor: attacker.statuses.armor + armorGained,
    reflectRatio:
      armorGained > 0
        ? Math.max(attacker.statuses.reflectRatio, def.reflectRatio ?? 0)
        : attacker.statuses.reflectRatio,
    haste:
      def.statusApplied?.kind === 'haste'
        ? Math.min(60, attacker.statuses.haste + def.statusApplied.stacks)
        : Math.max(0, attacker.statuses.haste - 5),
  };

  const nextDefenderStatuses: StatusState = {
    ...defender.statuses,
    armor: remainingArmor,
    reflectRatio: remainingArmor > 0 ? defender.statuses.reflectRatio : 0,
    burn: def.statusApplied?.kind === 'burn' ? def.statusApplied.stacks : defender.statuses.burn,
    burnTurns:
      def.statusApplied?.kind === 'burn'
        ? def.statusApplied.turns ?? 2
        : defender.statuses.burnTurns,
    poison:
      def.statusApplied?.kind === 'poison'
        ? def.statusApplied.stacks
        : defender.statuses.poison,
    poisonTurns:
      def.statusApplied?.kind === 'poison'
        ? def.statusApplied.turns ?? 2
        : defender.statuses.poisonTurns,
    curse:
      def.statusApplied?.kind === 'curse'
        ? Math.min(2, Math.max(defender.statuses.curse, def.statusApplied.stacks))
        : defender.statuses.curse,
  };

  // Apply self-heal minus reflect/soul-hex backlash to attacker
  const attackerHpAfterHeal = Math.min(attacker.maxHealth, attacker.currentHealth + healAmount);
  const attackerBacklash = reflectedDamage + soulHexLeech;
  const attackerFinalHp = Math.max(0, attackerHpAfterHeal - attackerBacklash);

  // Apply damage minus soul-hex leech to defender
  const defenderHpAfterHit = Math.max(0, defender.currentHealth - finalDamage);
  const defenderFinalHp =
    defenderHpAfterHit > 0 && soulHexLeech > 0
      ? Math.min(defender.maxHealth, defenderHpAfterHit + soulHexLeech)
      : defenderHpAfterHit;

  const updatedAttacker: CombatantState = {
    ...attacker,
    currentHealth: attackerFinalHp,
    socketCooldowns: nextCooldowns,
    usedSocketIndices: syncUsedSocketIndices(nextCooldowns),
    statuses: nextAttackerStatuses,
  };

  const updatedDefender: CombatantState = {
    ...defender,
    currentHealth: defenderFinalHp,
    statuses: nextDefenderStatuses,
  };

  let statusLabel = def.statusApplied?.label;
  if (overcharged) {
    statusLabel = `OVERCHARGE! COOLDOWNS REFRESHED (+${bonusStrikeDamage})`;
  } else if (isExecuteCrit) {
    statusLabel = 'CRITICAL EXECUTION (2× DMG)!';
  }

  return {
    updatedAttacker,
    updatedDefender,
    finalDamage,
    healAmount,
    armorGained,
    reflectedDamage,
    soulHexLeech,
    overcharged,
    bonusStrikeDamage,
    abilityName: def.triggerTitle,
    statusLabel,
    isCrit,
  };
}

export function resolveBasicStrike(
  attacker: CombatantState,
  defender: CombatantState
): AbilityResolution {
  const elemMult = getElementalMultiplier(attacker.card.element, defender.card.element);
  const curseWeakness = attacker.statuses.curse > 0 ? 0.75 : 1.0;
  const hasteBonus = 1 + attacker.statuses.haste / 100;
  const rawDamage = Math.round(
    (attacker.card.attack * 0.16 + attacker.card.power * 0.4) *
      elemMult *
      curseWeakness *
      hasteBonus
  );

  const absorbed = Math.min(defender.statuses.armor, rawDamage);
  const finalDamage = Math.max(15, rawDamage - absorbed);
  const remainingArmor = Math.max(0, defender.statuses.armor - absorbed);
  const reflectedDamage =
    defender.statuses.armor > 0 && defender.statuses.reflectRatio > 0
      ? Math.round(rawDamage * defender.statuses.reflectRatio)
      : 0;

  return {
    updatedAttacker: {
      ...attacker,
      currentHealth: Math.max(0, attacker.currentHealth - reflectedDamage),
    },
    updatedDefender: {
      ...defender,
      currentHealth: Math.max(0, defender.currentHealth - finalDamage),
      statuses: {
        ...defender.statuses,
        armor: remainingArmor,
        reflectRatio: remainingArmor > 0 ? defender.statuses.reflectRatio : 0,
      },
    },
    finalDamage,
    healAmount: 0,
    armorGained: 0,
    reflectedDamage,
    soulHexLeech: 0,
    overcharged: false,
    bonusStrikeDamage: 0,
    abilityName: `${attacker.card.name} STRIKE!`,
    isCrit: false,
  };
}

export function applyTurnStartStatusTicks(combatant: CombatantState): {
  updated: CombatantState;
  tickDamage: number;
  tickLabels: string[];
} {
  const burnDmg = combatant.statuses.burnTurns > 0 ? combatant.statuses.burn : 0;
  const poisonDmg = combatant.statuses.poisonTurns > 0 ? combatant.statuses.poison : 0;
  const tickDamage = burnDmg + poisonDmg;

  const tickLabels: string[] = [];
  if (burnDmg > 0) tickLabels.push(`Burn -${burnDmg}`);
  if (poisonDmg > 0) tickLabels.push(`Poison -${poisonDmg}`);

  const nextBurnTurns = Math.max(0, combatant.statuses.burnTurns - 1);
  const nextPoisonTurns = Math.max(0, combatant.statuses.poisonTurns - 1);

  const updated: CombatantState = {
    ...combatant,
    currentHealth: Math.max(0, combatant.currentHealth - tickDamage),
    statuses: {
      ...combatant.statuses,
      burnTurns: nextBurnTurns,
      burn: nextBurnTurns > 0 ? combatant.statuses.burn : 0,
      poisonTurns: nextPoisonTurns,
      poison: nextPoisonTurns > 0 ? combatant.statuses.poison : 0,
    },
  };

  return { updated, tickDamage, tickLabels };
}

export function chooseEnemyAction(
  enemy: CombatantState,
  player: CombatantState
): { type: 'socket'; socketIndex: number } | { type: 'strike' } {
  const available = enemy.card.sockets
    .map((_, idx) => idx)
    .filter((idx) => (enemy.socketCooldowns[idx] ?? 0) === 0);

  if (available.length === 0) {
    return { type: 'strike' };
  }

  const lowHp = enemy.currentHealth < enemy.maxHealth * 0.45;
  const playerLowOrAfflicted =
    player.currentHealth < player.maxHealth * 0.4 ||
    player.statuses.burn > 0 ||
    player.statuses.curse > 0;

  let bestIdx = available[0];
  let bestScore = -1;

  for (const idx of available) {
    const def = POWER_SOCKETS[enemy.card.sockets[idx]];
    if (!def) continue;
    let score = def.powerValue;
    if (lowHp && (def.healAmount || def.armorGain)) {
      score += 95;
    }
    if (def.id === 'crit' && playerLowOrAfflicted) {
      score += 110;
    }
    if (def.id === 'curse' && player.statuses.curse === 0) {
      score += 55;
    }
    if (def.id === 'haste' && player.card.power < enemy.card.power) {
      score += 60;
    }
    if (score > bestScore) {
      bestScore = score;
      bestIdx = idx;
    }
  }

  return { type: 'socket', socketIndex: bestIdx };
}

export function toggleHeroInDeck(currentIds: string[], cardId: string): string[] {
  if (currentIds.includes(cardId)) {
    return currentIds.filter((id) => id !== cardId);
  }
  if (currentIds.length >= 3) {
    return [...currentIds.slice(0, 2), cardId];
  }
  return [...currentIds, cardId];
}

export function buildEnemyEncounterSquad(
  allCards: CardData[],
  playerHeroIds: string[]
): CardData[] {
  const nonPlayer = allCards.filter((c) => !playerHeroIds.includes(c.id));
  const pool = nonPlayer.length >= 2 ? nonPlayer : allCards;
  const commander =
    pool.find((c) => c.id === 'card-malakor-lvl1') ??
    pool.find((c) => c.id === 'card-crimsonhorn-lvl1');
  const others = pool.filter((c) => c.id !== commander?.id);
  const squad: CardData[] = [];
  if (commander) squad.push(commander);
  for (const c of others) {
    if (squad.length >= 3) break;
    squad.push(c);
  }
  while (squad.length < 3 && allCards.length > 0) {
    squad.push(allCards[squad.length % allCards.length]);
  }
  return squad;
}

export function loadPersistedDeletedSeedIds(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_KEYS.DELETED_SEED_IDS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && id.length > 0);
  } catch {
    return [];
  }
}

export function savePersistedDeletedSeedIds(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DELETED_SEED_IDS, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}

/** Strip every effect, slot customization, aura, beam, and summon art from a monster card (spells preserve their effect text). */
export function stripEffectsFromCard(card: CardData): CardData {
  if (card.cardType === 'spell') {
    return card;
  }
  return {
    ...card,
    effectText: '',
    drawOnSummon: undefined,
    effectTrigger: undefined,
    effectArtByMode: undefined,
    effectDurationByMode: undefined,
    attackMode: 'strike',
    attackArt: undefined,
    attackArtByMode: undefined,
    summonArt: undefined,
    effectSlots: undefined,
    effectArtByWheel: undefined,
    effectDurationByWheel: undefined,
    attackArtByWheel: undefined,
    wheelShape: undefined,
    effectRuleMeta: undefined,
  };
}

/** Check whether a card currently carries any configured effect, wheel slot customization, aura, beam, or summon art. */
export function cardHasAnyEffects(card: CardData): boolean {
  const hasSlotEffects = Boolean(
    card.effectSlots?.some(
      (s) => s.slotNumber !== 1 && (Boolean(s.effectId) || s.enabled)
    ) ||
      card.effectSlots?.some(
        (s) =>
          s.slotNumber === 1 &&
          (s.effectId !== 'strike' || s.enabled === false || typeof s.value === 'number')
      )
  );
  return Boolean(
    hasSlotEffects ||
      (card.effectText && card.effectText.trim().length > 0) ||
      card.drawOnSummon ||
      card.effectTrigger ||
      (card.effectArtByMode && Object.keys(card.effectArtByMode).length > 0) ||
      (card.effectDurationByMode && Object.keys(card.effectDurationByMode).length > 0) ||
      (card.attackMode && card.attackMode !== 'strike') ||
      card.attackArt ||
      (card.attackArtByMode && Object.keys(card.attackArtByMode).length > 0) ||
      (card.summonArt && card.summonArt !== 'element') ||
      (card.effectArtByWheel && Object.keys(card.effectArtByWheel).length > 0) ||
      (card.effectDurationByWheel && Object.keys(card.effectDurationByWheel).length > 0) ||
      (card.attackArtByWheel && Object.keys(card.attackArtByWheel).length > 0) ||
      card.wheelShape ||
      card.effectRuleMeta
  );
}

/**
 * Configure CRIMSONHORN LVL 5 as the signature Extract Y Fire & Burn showcase:
 * Inferno Summon Portal, Hellfire Burn & Molten Fury 5-slot Octagon Wheel,
 * Scorching Flame Slash beams, and 2.6s Infernal Skull Death VFX.
 */
export function applyCrimsonhornLv5ExtractYExample(card: CardData): CardData {
  const slots: import('../types/game').CardWheelSlot[] = [
    { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
    { slotNumber: 2, effectId: 'burn', enabled: true, durationMs: 2400, value: 85 },
    { slotNumber: 3, effectId: 'fury', enabled: true, durationMs: 2000, value: 45 },
    { slotNumber: 4, effectId: 'crit', enabled: true, durationMs: 1800, value: 200 },
    { slotNumber: 5, effectId: 'curse', enabled: true, durationMs: 2600, value: 75 },
  ];
  return {
    ...stripEffectsFromCard(card),
    wheelShape: 'octagon',
    summonArt: 'crimson-forge',
    attackMode: 'strike',
    attackArt: 'flame-slash',
    effectSlots: slots,
    effectText: buildEffectTextFromSlots(slots),
    attackArtByWheel: {
      strike: 'flame-slash',
      burn: 'flame-slash',
      fury: 'crimson-slash',
      crit: 'crimson-slash',
      curse: 'skull-curse',
    },
    effectDurationByWheel: {
      strike: 1500,
      burn: 2500,
      fury: 2000,
      crit: 1800,
      curse: 2600,
    },
    effectDurationByMode: {
      strike: 2500,
      lightning: 1800,
      curse: 2600,
    },
    attackArtByMode: {
      strike: 'flame-slash',
      lightning: 'crimson-slash',
      curse: 'skull-curse',
    },
    effectRuleMeta: {
      triggerCondition: 'manual',
      targeting: 'neighbors-aoe',
      statusDurationTurns: 3,
      maxStacks: 3,
      onTurnStart: 'burn-tick',
      environmental: 'ignites-terrain',
      triggerTiming: 'delay-3s',
      durationOnEnemy: 'end-of-turn',
      screenShake: 'medium',
    },
  };
}

/** Delete all effects from every character, then configure Crimsonhorn Lv5 as the Extract Y example. */
export function resetAllCharactersAndApplyCrimsonhornExample(cards: CardData[]): CardData[] {
  return cards.map((c) => {
    const clean = stripEffectsFromCard(c);
    if (c.id === 'card-crimsonhorn-lvl5') {
      return applyCrimsonhornLv5ExtractYExample(clean);
    }
    return clean;
  });
}

/** Configure Terrabane with Slot 2 Draw 1 Card, LVL 1 Slot 3 Transform -> LVL 2, LVL 2 Slot 3 Fury +20% ATK, and LVL 6 Extract Z2 + Extract Z3 Super Power & Upgrade. */
export function applyTerrabaneDrawAbilityExample(card: CardData): CardData {
  const isLvl1 = card.id === 'card-terrabane-lvl1';
  const isLvl2 = card.id === 'card-terrabane-lvl2';
  const isLvl6 = card.id === 'card-terrabane-lvl6';
  const slots: import('../types/game').CardWheelSlot[] = [
    { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
    { slotNumber: 2, effectId: 'draw', enabled: true, durationMs: 1600, value: 1 },
    isLvl1
      ? {
          slotNumber: 3,
          effectId: 'transform',
          enabled: true,
          durationMs: 2200,
          value: 2,
          requiredTurns: 2,
          targetCardId: 'card-terrabane-lvl2',
        }
      : isLvl2
        ? {
            slotNumber: 3,
            effectId: 'fury',
            enabled: true,
            durationMs: 1600,
            value: 20,
          }
        : isLvl6
          ? {
              slotNumber: 3,
              effectId: 'super-power',
              enabled: true,
              durationMs: 6000,
              value: 85,
            }
          : { slotNumber: 3, effectId: null, enabled: false, durationMs: 1500 },
    isLvl6
      ? {
          slotNumber: 4,
          effectId: 'upgrade-super-power',
          enabled: true,
          durationMs: 1600,
          value: 2,
        }
      : { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
    { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
  ];
  return {
    ...card,
    effectSlots: slots,
    effectText: buildEffectTextFromSlots(slots),
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: card.abilitySpeed ?? 1.0,
    abilitySmoothness: card.abilitySmoothness ?? 85,
    ...(isLvl6
      ? {
          attackSequence: 'terrabane-extract-z2-strike' as const,
          attackBreakoutShowLocation:
            typeof card.attackBreakoutShowLocation === 'boolean'
              ? card.attackBreakoutShowLocation
              : true,
        }
      : {}),
  };
}

/** Configure Malakor LVL 1, LVL 2, and LVL 3 with adjustable Slot 2 Field Drag (1, 2, 3 drags/turn). */
export function applyMalakorDragAbilityExample(card: CardData): CardData {
  const dragCount =
    card.id === 'card-malakor-lvl3'
      ? 3
      : card.id === 'card-malakor-lvl2'
        ? 2
        : card.id === 'card-malakor-lvl1'
          ? 1
          : 0;
  if (dragCount <= 0) return card;
  const baseSlots = getCardWheelSlots(card);
  const alreadyHasDrag = baseSlots.some((s) => s.enabled && s.effectId === 'drag');
  if (alreadyHasDrag) return card;
  const targetIdx = baseSlots.findIndex((s, i) => i > 0 && !s.effectId);
  const slotIdx = targetIdx >= 0 ? targetIdx : 1;
  const nextSlots = baseSlots.map((slot, idx) =>
    idx === slotIdx
      ? {
          slotNumber: slot.slotNumber,
          effectId: 'drag' as const,
          enabled: true,
          durationMs: 1500,
          value: dragCount,
        }
      : slot
  );
  return {
    ...card,
    effectSlots: nextSlots,
    effectText: buildEffectTextFromSlots(nextSlots),
  };
}

/** Configure Medusara LVL 1-6 with Slot 2 Acidic Corrosion (General green border layer + End-of-Turn damage). */
export function applyMedusaraAcidicCorrosionExample(card: CardData): CardData {
  const defaultValues: Record<string, number> = {
    'card-medusara-lvl1': 35,
    'card-medusara-lvl2': 45,
    'card-medusara-lvl3': 58,
    'card-medusara-lvl4': 72,
    'card-medusara-lvl5': 90,
    'card-medusara-lvl6': 110,
  };
  const baseVal = defaultValues[card.id];
  if (!baseVal) return card;
  const baseSlots = getCardWheelSlots(card);
  if (baseSlots.some((s) => s.enabled && s.effectId === 'acidic-corrosion')) return card;
  const targetIdx = baseSlots.findIndex((s, i) => i > 0 && !s.effectId);
  const slotIdx = targetIdx >= 0 ? targetIdx : 1;
  const nextSlots = baseSlots.map((slot, idx) =>
    idx === slotIdx
      ? {
          slotNumber: slot.slotNumber,
          effectId: 'acidic-corrosion' as const,
          enabled: true,
          durationMs: 1500,
          value: baseVal,
        }
      : slot
  );
  return {
    ...card,
    effectSlots: nextSlots,
    effectText: buildEffectTextFromSlots(nextSlots),
  };
}

export function loadPersistedCards(): CardData[] {
  try {
    if (typeof localStorage === 'undefined') return SEED_CARDS;
    const raw = localStorage.getItem(STORAGE_KEYS.CARDS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.EFFECTS_RESET_V2, '1');
      localStorage.setItem(STORAGE_KEYS.EMBERFANG_SCALING_V1, '1');
      localStorage.setItem(STORAGE_KEYS.MONSTER_AVG_REBALANCE_V1, '1');
      localStorage.setItem(STORAGE_KEYS.NEW5_EVOLVE_REFRESH_V1, '1');
      localStorage.setItem(STORAGE_KEYS.PORTRAITS_SYNC_V1, '1');
      localStorage.setItem(STORAGE_KEYS.CRIMSONHORN_EXTRACT_Y_FRESH_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_DRAW_SLOT2_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_TRANSFORM_SLOT3_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL2_ATK_SLOT3_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_POWERS_SYNC_V2, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL2_ATTACKS_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL2_EXTRACT_Z_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL3_EXTRACT_Z1_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL4_EXTRACT_Z2_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL6_EXTRACT_Z3_V1, '1');
      localStorage.setItem(STORAGE_KEYS.LEGACY_VISUAL_ART_STRIP_V1, '1');
      localStorage.setItem(STORAGE_KEYS.MALAKOR_DRAG_ABILITY_V1, '1');
      const seededFresh = resetAllCharactersAndApplyCrimsonhornExample(SEED_CARDS).map((c) => {
        if (c.id.startsWith('card-terrabane-lvl')) return applyTerrabaneDrawAbilityExample(c);
        if (
          c.id === 'card-malakor-lvl1' ||
          c.id === 'card-malakor-lvl2' ||
          c.id === 'card-malakor-lvl3'
        ) {
          return applyMalakorDragAbilityExample(c);
        }
        if (c.id.startsWith('card-medusara-lvl')) {
          return applyMedusaraAcidicCorrosionExample(c);
        }
        return c;
      });
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(seededFresh));
      return seededFresh;
    }
    const parsed = JSON.parse(raw) as CardData[];
    if (!Array.isArray(parsed)) return SEED_CARDS;
    const deletedSeedIds = new Set(loadPersistedDeletedSeedIds());
    if (parsed.length === 0 && deletedSeedIds.size === 0) return SEED_CARDS;
    // Merge seed cards added after the save was written (skipping explicitly deleted seeds).
    const savedIds = new Set(parsed.map((c) => c?.id).filter(Boolean));
    const missingSeeds = SEED_CARDS.filter(
      (c) => !savedIds.has(c.id) && !deletedSeedIds.has(c.id)
    );
    let merged = missingSeeds.length > 0 ? [...parsed, ...missingSeeds] : parsed;
    let changed = missingSeeds.length > 0;

    // Always strip retired legacy cards so old local/cloud saves cannot restore them.
    const withoutLegacy = stripLegacyCoreCards(merged);
    if (withoutLegacy.length !== merged.length) {
      merged = withoutLegacy;
      changed = true;
    }

    // One-time migration: strip all legacy default effects & recompute effectText strictly from assigned wheel slots.
    if (!localStorage.getItem(STORAGE_KEYS.EFFECTS_RESET_V2)) {
      merged = merged.map((c) => {
        if (c.cardType === 'spell') return c;
        const cleanSlots = c.effectSlots ? getCardWheelSlots(c) : undefined;
        return {
          ...c,
          drawOnSummon: undefined,
          effectTrigger: undefined,
          attackMode: 'strike',
          effectSlots: cleanSlots,
          effectText: cleanSlots ? buildEffectTextFromSlots(cleanSlots) : '',
        };
      });
      changed = true;
      localStorage.setItem(STORAGE_KEYS.EFFECTS_RESET_V2, '1');
    }

    // One-time migration: apply Lv 2-6 1.35x stat progression to untouched flat Emberfang seeds (8/13/65).
    if (!localStorage.getItem(STORAGE_KEYS.EMBERFANG_SCALING_V1)) {
      const seedById = new Map(SEED_CARDS.map((s) => [s.id, s]));
      merged = merged.map((c) => {
        if (
          c.id.startsWith('card-emberfang-lvl') &&
          c.id !== 'card-emberfang-lvl1' &&
          c.power === 8 &&
          c.attack === 13 &&
          c.health === 65
        ) {
          const updatedSeed = seedById.get(c.id);
          if (updatedSeed) {
            changed = true;
            return {
              ...c,
              power: updatedSeed.power,
              attack: updatedSeed.attack,
              health: updatedSeed.health,
            };
          }
        }
        return c;
      });
      localStorage.setItem(STORAGE_KEYS.EMBERFANG_SCALING_V1, '1');
    }

    // One-time migration: align all seed monsters with the Lv 1-6 whole-integer average benchmark (Power 8-38, ATK 13-63, HP 65-314).
    if (!localStorage.getItem(STORAGE_KEYS.MONSTER_AVG_REBALANCE_V1)) {
      const seedById = new Map(SEED_CARDS.map((s) => [s.id, s]));
      merged = merged.map((c) => {
        const updatedSeed = seedById.get(c.id);
        if (!updatedSeed || c.isCustom) return c;
        const hasDecimals =
          !Number.isInteger(c.power) ||
          !Number.isInteger(c.attack) ||
          !Number.isInteger(c.health);
        const isLegacyHighSeed = c.power > 40 || c.attack > 70 || c.health > 340;
        const isLegacyFlatIronclad =
          c.id.startsWith('card-ironclad-lvl') &&
          c.id !== 'card-ironclad-lvl1' &&
          c.power === 9 &&
          c.attack === 14 &&
          c.health === 68;
        if (hasDecimals || isLegacyHighSeed || isLegacyFlatIronclad) {
          changed = true;
          return {
            ...c,
            power: updatedSeed.power,
            attack: updatedSeed.attack,
            health: updatedSeed.health,
          };
        }
        return c;
      });
      localStorage.setItem(STORAGE_KEYS.MONSTER_AVG_REBALANCE_V1, '1');
    }

    // One-time migration: equip unique Lv 1-6 portraits and creative varied starting powers (4/5/6/9/12) on the 5 new Extract X characters.
    if (!localStorage.getItem(STORAGE_KEYS.NEW5_EVOLVE_REFRESH_V1)) {
      const new5Prefixes = [
        'card-terrabane-lvl',
        'card-blightfang-lvl',
        'card-dawnblade-lvl',
        'card-duskweaver-lvl',
        'card-crimsonhorn-lvl',
      ];
      const seedById = new Map(SEED_CARDS.map((s) => [s.id, s]));
      merged = merged.map((c) => {
        if (c.isCustom || !new5Prefixes.some((p) => c.id.startsWith(p))) return c;
        const updatedSeed = seedById.get(c.id);
        if (!updatedSeed) return c;
        changed = true;
        return {
          ...c,
          artKey: updatedSeed.artKey,
          subtitle: updatedSeed.subtitle,
          power: updatedSeed.power,
          attack: updatedSeed.attack,
          health: updatedSeed.health,
        };
      });
      localStorage.setItem(STORAGE_KEYS.NEW5_EVOLVE_REFRESH_V1, '1');
    }

    // One-time migration: sync portrait keys & canonical forge kit IDs for Tidemir, Zephyra, Gravehowl, Ironvow, and Pyresoul.
    if (!localStorage.getItem(STORAGE_KEYS.PORTRAITS_SYNC_V1)) {
      const rosterPrefixes = [
        'card-tidemir-lvl',
        'card-zephyra-lvl',
        'card-gravehowl-lvl',
        'card-ironvow-lvl',
        'card-pyresoul-lvl',
      ];
      const seedById = new Map(SEED_CARDS.map((s) => [s.id, s]));
      merged = merged.map((c) => {
        if (c.isCustom || !rosterPrefixes.some((p) => c.id.startsWith(p))) return c;
        const updatedSeed = seedById.get(c.id);
        if (!updatedSeed) return c;
        changed = true;
        return {
          ...c,
          artKey: updatedSeed.artKey,
          cardFrame: updatedSeed.cardFrame,
          crestButton: updatedSeed.crestButton,
          powerStyle: updatedSeed.powerStyle,
          attackIcon: updatedSeed.attackIcon,
        };
      });
      localStorage.setItem(STORAGE_KEYS.PORTRAITS_SYNC_V1, '1');
    }

    // One-time migration: fresh-reset all character effects and install Extract Y Fire/Burn example on Crimsonhorn Lv5.
    if (!localStorage.getItem(STORAGE_KEYS.CRIMSONHORN_EXTRACT_Y_FRESH_V1)) {
      merged = resetAllCharactersAndApplyCrimsonhornExample(merged);
      changed = true;
      localStorage.setItem(STORAGE_KEYS.CRIMSONHORN_EXTRACT_Y_FRESH_V1, '1');
    }

    // One-time migration: equip Terrabane Lv 1-6 with Slot 2 Draw 1 Card and Extract Y Draw sequence.
    if (!localStorage.getItem(STORAGE_KEYS.TERRABANE_DRAW_SLOT2_V1)) {
      merged = merged.map((c) =>
        !c.isCustom && c.id.startsWith('card-terrabane-lvl')
          ? applyTerrabaneDrawAbilityExample(c)
          : c
      );
      changed = true;
      localStorage.setItem(STORAGE_KEYS.TERRABANE_DRAW_SLOT2_V1, '1');
    }

    // One-time migration: equip Terrabane LVL 1 with Slot 3 Transformation -> LVL 2 (Survive 2 Turns).
    if (!localStorage.getItem(STORAGE_KEYS.TERRABANE_TRANSFORM_SLOT3_V1)) {
      merged = merged.map((c) => {
        if (c.id === 'card-terrabane-lvl1') {
          const baseSlots = getCardWheelSlots(c);
          const nextSlots = baseSlots.map((slot) =>
            slot.slotNumber === 3 && !slot.effectId
              ? {
                  slotNumber: 3 as const,
                  effectId: 'transform' as const,
                  enabled: true,
                  durationMs: 2200,
                  value: 2,
                  requiredTurns: 2,
                  targetCardId: 'card-terrabane-lvl2',
                }
              : slot
          );
          return {
            ...c,
            effectSlots: nextSlots,
            effectText: buildEffectTextFromSlots(nextSlots),
          };
        }
        return c;
      });
      changed = true;
      localStorage.setItem(STORAGE_KEYS.TERRABANE_TRANSFORM_SLOT3_V1, '1');
    }

    // One-time migration: strip all legacy CSS gradient template arts & safeguard Terrabane Slot 2 Draw + Slot 3 Transform.
    if (!localStorage.getItem(STORAGE_KEYS.LEGACY_VISUAL_ART_STRIP_V1)) {
      merged = merged.map((c) => {
        const next: CardData = {
          ...c,
          effectArtByWheel: undefined,
          effectArtByMode: undefined,
          effectTrigger: undefined,
        };
        if (next.id === 'card-terrabane-lvl1') {
          const baseSlots = getCardWheelSlots(next);
          const repaired = baseSlots.map((slot) => {
            if (slot.slotNumber === 2 && !slot.effectId) {
              return {
                slotNumber: 2 as const,
                effectId: 'draw' as const,
                enabled: true,
                durationMs: 1600,
                value: 1,
              };
            }
            if (slot.slotNumber === 3 && !slot.effectId) {
              return {
                slotNumber: 3 as const,
                effectId: 'transform' as const,
                enabled: true,
                durationMs: 2200,
                value: 2,
                requiredTurns: 2,
                targetCardId: 'card-terrabane-lvl2',
              };
            }
            return slot;
          });
          next.effectSlots = repaired;
          next.effectText = buildEffectTextFromSlots(repaired);
          next.abilitySequence = next.abilitySequence ?? 'terrabane-ability-draw';
        }
        return next;
      });
      changed = true;
      localStorage.setItem(STORAGE_KEYS.LEGACY_VISUAL_ART_STRIP_V1, '1');
    }

    // One-time migration: equip Terrabane LVL 2 with adjustable Slot 3 Fury (+20% ATK surge).
    if (!localStorage.getItem(STORAGE_KEYS.TERRABANE_LVL2_ATK_SLOT3_V1)) {
      merged = merged.map((c) => {
        if (c.id === 'card-terrabane-lvl2') {
          const baseSlots = getCardWheelSlots(c);
          const nextSlots = baseSlots.map((slot) =>
            slot.slotNumber === 3 && !slot.effectId
              ? {
                  slotNumber: 3 as const,
                  effectId: 'fury' as const,
                  enabled: true,
                  durationMs: 1600,
                  value: 20,
                }
              : slot
          );
          return {
            ...c,
            effectSlots: nextSlots,
            effectText: buildEffectTextFromSlots(nextSlots),
          };
        }
        return c;
      });
      changed = true;
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL2_ATK_SLOT3_V1, '1');
    }

    // One-time migration: safeguard Terrabane LVL 1 (Draw + Transform -> LVL 2) & LVL 2 (Draw + Fury +20% ATK) original powers.
    if (!localStorage.getItem(STORAGE_KEYS.TERRABANE_POWERS_SYNC_V2)) {
      merged = merged.map((c) => {
        if (c.isCustom || (c.id !== 'card-terrabane-lvl1' && c.id !== 'card-terrabane-lvl2')) {
          return c;
        }
        const baseSlots = getCardWheelSlots(c);
        const isLvl1 = c.id === 'card-terrabane-lvl1';
        let slotMutated = false;
        const repairedSlots = baseSlots.map((slot) => {
          if (slot.slotNumber === 2 && !slot.effectId) {
            slotMutated = true;
            return {
              slotNumber: 2 as const,
              effectId: 'draw' as const,
              enabled: true,
              durationMs: 1600,
              value: 1,
            };
          }
          if (slot.slotNumber === 3 && !slot.effectId) {
            slotMutated = true;
            return isLvl1
              ? {
                  slotNumber: 3 as const,
                  effectId: 'transform' as const,
                  enabled: true,
                  durationMs: 2200,
                  value: 2,
                  requiredTurns: 2,
                  targetCardId: 'card-terrabane-lvl2',
                }
              : {
                  slotNumber: 3 as const,
                  effectId: 'fury' as const,
                  enabled: true,
                  durationMs: 1600,
                  value: 20,
                };
          }
          return slot;
        });
        if (
          slotMutated ||
          !c.abilitySequence ||
          !c.summonSequence ||
          !c.attackSequence
        ) {
          changed = true;
          return {
            ...c,
            effectSlots: repairedSlots,
            effectText: buildEffectTextFromSlots(repairedSlots),
            abilitySequence: c.abilitySequence ?? 'terrabane-ability-draw',
            attackSequence:
              c.attackSequence ??
              (isLvl1 ? 'terrabane-lvl1-xxv-breakout-strike' : 'terrabane-hammer-strike'),
            summonSequence: c.summonSequence ?? 'terrabane-summon-rise',
          };
        }
        return c;
      });
      localStorage.setItem(STORAGE_KEYS.TERRABANE_POWERS_SYNC_V2, '1');
    }

    // One-time migration: remove legacy LVL 2 composite attacks and equip Extract Z Strike + Draw Card on Terrabane LVL 2-6.
    if (!localStorage.getItem(STORAGE_KEYS.TERRABANE_LVL2_EXTRACT_Z_V1)) {
      merged = merged.map((c) => {
        if (c.isCustom || !c.id.startsWith('card-terrabane-lvl') || c.id === 'card-terrabane-lvl1') {
          return c;
        }
        const needsStrikeUpgrade =
          !c.attackSequence ||
          c.attackSequence === 'terrabane-lvl2-fury-strike' ||
          c.attackSequence === 'terrabane-lvl2-monolith-quake' ||
          c.attackSequence === 'terrabane-lvl2-basalt-cleave';
        const needsAbilityUpgrade = !c.abilitySequence || c.abilitySequence === 'none';
        if (needsStrikeUpgrade || needsAbilityUpgrade) {
          changed = true;
          return {
            ...c,
            attackSequence: needsStrikeUpgrade ? ('terrabane-hammer-strike' as const) : c.attackSequence,
            abilitySequence: needsAbilityUpgrade ? ('terrabane-ability-draw' as const) : c.abilitySequence,
          };
        }
        return c;
      });
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL2_EXTRACT_Z_V1, '1');
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL2_ATTACKS_V1, '1');
    }

    // One-time migration: equip Extract Z1 (static card, extended character-only breakout) on Terrabane LVL 3.
    if (!localStorage.getItem(STORAGE_KEYS.TERRABANE_LVL3_EXTRACT_Z1_V1)) {
      merged = merged.map((c) => {
        if (c.isCustom || c.id !== 'card-terrabane-lvl3') {
          return c;
        }
        if (!c.attackSequence || c.attackSequence === 'terrabane-hammer-strike') {
          changed = true;
          return {
            ...c,
            attackSequence: 'terrabane-extract-z1-strike' as const,
          };
        }
        return c;
      });
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL3_EXTRACT_Z1_V1, '1');
    }

    // One-time migration: equip Extract Z2 (static card, extended character breakout + toggleable Location ON) on Terrabane LVL 4.
    if (!localStorage.getItem(STORAGE_KEYS.TERRABANE_LVL4_EXTRACT_Z2_V1)) {
      merged = merged.map((c) => {
        if (c.isCustom || c.id !== 'card-terrabane-lvl4') {
          return c;
        }
        if (!c.attackSequence || c.attackSequence === 'terrabane-hammer-strike') {
          changed = true;
          return {
            ...c,
            attackSequence: 'terrabane-extract-z2-strike' as const,
            attackBreakoutShowLocation:
              typeof c.attackBreakoutShowLocation === 'boolean'
                ? c.attackBreakoutShowLocation
                : true,
          };
        }
        return c;
      });
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL4_EXTRACT_Z2_V1, '1');
    }

    // One-time migration: equip Terrabane LVL 6 with Extract Z2 (Character + Location) + Extract Z3 Super Power & Upgrade Super Power.
    if (!localStorage.getItem(STORAGE_KEYS.TERRABANE_LVL6_EXTRACT_Z3_V1)) {
      merged = merged.map((c) => {
        if (c.isCustom || c.id !== 'card-terrabane-lvl6') {
          return c;
        }
        changed = true;
        return applyTerrabaneDrawAbilityExample({
          ...c,
          attackSequence:
            !c.attackSequence || c.attackSequence === 'terrabane-hammer-strike'
              ? ('terrabane-extract-z2-strike' as const)
              : c.attackSequence,
          attackBreakoutShowLocation:
            typeof c.attackBreakoutShowLocation === 'boolean'
              ? c.attackBreakoutShowLocation
              : true,
        });
      });
      localStorage.setItem(STORAGE_KEYS.TERRABANE_LVL6_EXTRACT_Z3_V1, '1');
    }

    // One-time migration: remove legacy standalone core cards, clear old effect fields, and make Sheet XXV default for Terrabane LVL 1.
    if (!localStorage.getItem(STORAGE_KEYS.CORE_CARDS_AND_XXV_CLEANUP_V1)) {
      merged = merged
        .filter((c) => !LEGACY_CORE_CARD_IDS.has(c.id))
        .map((c) => {
          const cleaned: CardData = {
            ...c,
            effectTrigger: undefined,
            effectArtByMode: undefined,
            effectArtByWheel: undefined,
          };
          if (
            cleaned.id === 'card-terrabane-lvl1' &&
            (!cleaned.attackSequence || cleaned.attackSequence === 'terrabane-hammer-strike')
          ) {
            cleaned.attackSequence = 'terrabane-lvl1-xxv-breakout-strike';
          }
          return cleaned;
        });
      changed = true;
      localStorage.setItem(STORAGE_KEYS.CORE_CARDS_AND_XXV_CLEANUP_V1, '1');
    }

    // One-time migration: equip Malakor LVL 1, LVL 2, and LVL 3 with adjustable Field Drag ability.
    if (!localStorage.getItem(STORAGE_KEYS.MALAKOR_DRAG_ABILITY_V1)) {
      merged = merged.map((c) => {
        if (
          c.isCustom ||
          (c.id !== 'card-malakor-lvl1' &&
            c.id !== 'card-malakor-lvl2' &&
            c.id !== 'card-malakor-lvl3')
        ) {
          return c;
        }
        const updated = applyMalakorDragAbilityExample(c);
        if (updated !== c) changed = true;
        return updated;
      });
      localStorage.setItem(STORAGE_KEYS.MALAKOR_DRAG_ABILITY_V1, '1');
    }

    // One-time migration: equip Medusara LVL 1-6 with Slot 2 Acidic Corrosion (General green border layer).
    if (!localStorage.getItem(STORAGE_KEYS.MEDUSARA_ACIDIC_CORROSION_V1)) {
      merged = merged.map((c) => {
        if (c.isCustom || !c.id.startsWith('card-medusara-lvl')) return c;
        const updated = applyMedusaraAcidicCorrosionExample(c);
        if (updated !== c) changed = true;
        return updated;
      });
      localStorage.setItem(STORAGE_KEYS.MEDUSARA_ACIDIC_CORROSION_V1, '1');
    }

    const cleanedAndDeduped = deduplicateAndSanitizeCards(merged);
    if (
      cleanedAndDeduped.length !== merged.length ||
      cleanedAndDeduped.some((c, i) => c !== merged[i])
    ) {
      merged = cleanedAndDeduped;
      changed = true;
    }

    if (changed) {
      localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(merged));
    }

    return merged;
  } catch {
    return SEED_CARDS;
  }
}

export function savePersistedCards(cards: CardData[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CARDS, JSON.stringify(cards));
  } catch {
    // Ignore quota errors
  }
}

export function loadPersistedDeck(allCards: CardData[]): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DECK);
    if (!raw) return DEFAULT_CHOSEN_HERO_IDS;
    const parsed = JSON.parse(raw) as string[];
    const validIds = parsed.filter((id) => allCards.some((c) => c.id === id)).slice(0, 3);
    return validIds.length > 0 ? validIds : DEFAULT_CHOSEN_HERO_IDS;
  } catch {
    return DEFAULT_CHOSEN_HERO_IDS;
  }
}

export function savePersistedDeck(ids: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DECK, JSON.stringify(ids.slice(0, 3)));
  } catch {
    // Ignore
  }
}

export function createDefaultEnemyBattleDecks(
  allCards: CardData[],
  excludeLeadHeroId?: string
): { enemyDecks: BattleDecksState['decks']; enemyEquippedIndex: number } {
  const playablePool = allCards.filter((c) => !isEvolutionLockedTier(c));
  const poolToUse = playablePool.length > 0 ? playablePool : allCards;
  const preferredEnemyLead =
    poolToUse.find((c) => c.id === 'card-malakor-lvl1' && c.id !== excludeLeadHeroId) ??
    poolToUse.find((c) => c.id === 'card-crimsonhorn-lvl1' && c.id !== excludeLeadHeroId) ??
    poolToUse.find((c) => c.id !== excludeLeadHeroId) ??
    poolToUse[0];

  const others = poolToUse.filter((c) => c.id !== preferredEnemyLead?.id);
  const cardIds: string[] = [];
  if (others.length > 0 && preferredEnemyLead) {
    for (let round = 0; round < 3 && cardIds.length < MAX_BATTLE_DECK_SIZE; round++) {
      for (const c of others) {
        if (cardIds.length >= MAX_BATTLE_DECK_SIZE) break;
        cardIds.push(c.id);
      }
    }
  }

  return {
    enemyDecks: [
      {
        name: 'OBSIDIAN LEGION',
        leadHeroId: preferredEnemyLead?.id ?? '',
        cardIds,
      },
    ],
    enemyEquippedIndex: 0,
  };
}

export function sanitizeBattleDecksState(raw: unknown, allCards: CardData[]): BattleDecksState | null {
  if (!raw || typeof raw !== 'object') return null;
  const parsed = raw as Partial<BattleDecksState>;
  if (!Array.isArray(parsed.decks) || parsed.decks.length === 0) return null;

  const byId = new Map(allCards.map((c) => [c.id, c]));
  const isPlayableDeckCardId = (id: unknown, allowAnyLevel: boolean): id is string => {
    if (typeof id !== 'string') return false;
    const card = byId.get(id);
    if (!card) return false;
    return allowAnyLevel || !isEvolutionLockedTier(card);
  };
  const fallbackPlayableLead =
    allCards.find((c) => !isEvolutionLockedTier(c))?.id ?? allCards[0]?.id ?? '';

  const sanitizeDeckArray = (
    sourceDecks: unknown[],
    prefix: string
  ): BattleDecksState['decks'] =>
    sourceDecks.slice(0, 12).map((deck, idx) => {
      const entry = (deck ?? {}) as Partial<BattleDecksState['decks'][number]>;
      const testMode = entry.testMode === true;
      let leadHeroId = fallbackPlayableLead;
      if (typeof entry.leadHeroId === 'string') {
        const card = byId.get(entry.leadHeroId);
        if (card) {
          if (testMode || !isEvolutionLockedTier(card)) {
            leadHeroId = card.id;
          } else {
            // Migrate standalone LVL 2-6 hero back to its LVL 1 base card if available
            const info = getCardEvolutionInfo(card);
            const lvl1 = info
              ? allCards.find((c) => {
                  const cInfo = getCardEvolutionInfo(c);
                  return cInfo && cInfo.familyId === info.familyId && cInfo.level === 1;
                })
              : undefined;
            leadHeroId = lvl1?.id ?? fallbackPlayableLead;
          }
        }
      }
      const cardIds = Array.isArray(entry.cardIds)
        ? entry.cardIds
            .filter((id): id is string => isPlayableDeckCardId(id, testMode))
            .slice(0, MAX_BATTLE_DECK_SIZE)
        : [];
      const name =
        typeof entry.name === 'string' && entry.name.trim()
          ? entry.name.trim().toUpperCase().slice(0, 24)
          : `${prefix} ${idx + 1}`;
      return testMode ? { name, leadHeroId, cardIds, testMode: true } : { name, leadHeroId, cardIds };
    });

  const decks = sanitizeDeckArray(parsed.decks, 'DECK');

  const equippedIndex =
    typeof parsed.equippedIndex === 'number' &&
    Number.isFinite(parsed.equippedIndex) &&
    parsed.equippedIndex >= 0 &&
    parsed.equippedIndex < decks.length
      ? Math.floor(parsed.equippedIndex)
      : 0;

  const result: BattleDecksState = { decks, equippedIndex };

  if (Array.isArray(parsed.enemyDecks) && parsed.enemyDecks.length > 0) {
    const enemyDecks = sanitizeDeckArray(parsed.enemyDecks, 'ENEMY DECK');
    const enemyEquippedIndex =
      typeof parsed.enemyEquippedIndex === 'number' &&
      Number.isFinite(parsed.enemyEquippedIndex) &&
      parsed.enemyEquippedIndex >= 0 &&
      parsed.enemyEquippedIndex < enemyDecks.length
        ? Math.floor(parsed.enemyEquippedIndex)
        : 0;
    result.enemyDecks = enemyDecks;
    result.enemyEquippedIndex = enemyEquippedIndex;
  }

  return result;
}

export function loadPersistedBattleDecks(
  allCards: CardData[],
  defaultLeadHeroId?: string
): BattleDecksState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.BATTLE_DECKS);
    if (raw) {
      const sanitized = sanitizeBattleDecksState(JSON.parse(raw), allCards);
      if (sanitized) {
        if (sanitized.enemyDecks && sanitized.enemyDecks.length > 0) {
          return sanitized;
        }
        const playerLead = sanitized.decks[sanitized.equippedIndex]?.leadHeroId;
        const defaults = createDefaultEnemyBattleDecks(allCards, playerLead);
        return {
          ...sanitized,
          ...defaults,
        };
      }
    }
  } catch {
    // Fall through to the default deck below
  }

  const playablePool = allCards.filter((c) => !isEvolutionLockedTier(c));
  const poolToUse = playablePool.length > 0 ? playablePool : allCards;
  const lead =
    poolToUse.find((c) => c.id === defaultLeadHeroId) ??
    allCards.find((c) => c.id === defaultLeadHeroId && !isEvolutionLockedTier(c)) ??
    poolToUse[0];
  const others = poolToUse.filter((c) => c.id !== lead?.id);
  const cardIds: string[] = [];
  if (others.length > 0 && lead) {
    // Starter army: include LVL 1 base heroes + non-evolution units (never standalone LVL 2-6)
    for (let round = 0; round < 3 && cardIds.length < MAX_BATTLE_DECK_SIZE; round++) {
      for (const c of others) {
        if (cardIds.length >= MAX_BATTLE_DECK_SIZE) break;
        cardIds.push(c.id);
      }
    }
  }

  const defaults = createDefaultEnemyBattleDecks(allCards, lead?.id);
  return {
    decks: [{ name: 'ABYSSAL HORDE', leadHeroId: lead?.id ?? '', cardIds }],
    equippedIndex: 0,
    ...defaults,
  };
}

export function savePersistedBattleDecks(state: BattleDecksState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.BATTLE_DECKS, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export interface DeckCardStackSummary {
  id: string;
  count: number;
  firstIndex: number;
}

/** Group deck card IDs in order of first appearance while tracking copy counts & first draw index. */
export function getDeckCardStacks(cardIds: string[]): DeckCardStackSummary[] {
  const stacks: DeckCardStackSummary[] = [];
  const byId = new Map<string, DeckCardStackSummary>();
  for (let i = 0; i < cardIds.length; i++) {
    const id = cardIds[i];
    const existing = byId.get(id);
    if (existing) {
      existing.count += 1;
    } else {
      const entry: DeckCardStackSummary = { id, count: 1, firstIndex: i };
      byId.set(id, entry);
      stacks.push(entry);
    }
  }
  return stacks;
}

/**
 * Reorder an individual card slot from `fromIndex` to visual gap `insertIndex` (`0..cardIds.length`).
 * Preserves exact draw order (`[0..4]` = Opening Hand, `[5..]` = Reserve Draw Pile).
 */
export function reorderDeckCardIds(
  cardIds: string[],
  fromIndex: number,
  insertIndex: number
): string[] {
  if (
    fromIndex < 0 ||
    fromIndex >= cardIds.length ||
    !Number.isInteger(fromIndex) ||
    !Number.isInteger(insertIndex)
  ) {
    return cardIds;
  }
  const clampedInsert = Math.max(0, Math.min(cardIds.length, insertIndex));
  if (clampedInsert === fromIndex || clampedInsert === fromIndex + 1) {
    return cardIds;
  }
  const next = [...cardIds];
  const [moved] = next.splice(fromIndex, 1);
  const targetIdx = clampedInsert > fromIndex ? clampedInsert - 1 : clampedInsert;
  next.splice(targetIdx, 0, moved);
  return next;
}

/**
 * Reorder an entire grouped card stack from `fromGroupIndex` to visual gap `insertGroupIndex`.
 * Rebuilds the flat draw list with each stack's copies kept together in the new order.
 */
export function reorderDeckCardGroup(
  cardIds: string[],
  fromGroupIndex: number,
  insertGroupIndex: number
): string[] {
  const stacks = getDeckCardStacks(cardIds);
  if (
    fromGroupIndex < 0 ||
    fromGroupIndex >= stacks.length ||
    !Number.isInteger(fromGroupIndex) ||
    !Number.isInteger(insertGroupIndex)
  ) {
    return cardIds;
  }
  const clampedInsert = Math.max(0, Math.min(stacks.length, insertGroupIndex));
  if (clampedInsert === fromGroupIndex || clampedInsert === fromGroupIndex + 1) {
    return cardIds;
  }
  const nextStacks = [...stacks];
  const [moved] = nextStacks.splice(fromGroupIndex, 1);
  const targetIdx = clampedInsert > fromGroupIndex ? clampedInsert - 1 : clampedInsert;
  nextStacks.splice(targetIdx, 0, moved);
  return nextStacks.flatMap((stack) => Array.from({ length: stack.count }, () => stack.id));
}

/** Which Options blocks start open (all collapsed by default). Saved per block id in settings. */
export const DEFAULT_OPTIONS_SECTIONS_OPEN: Record<string, boolean> = {
  'store-all-data': false,
  'cloud-sync': false,
  sound: false,
  'hand-card-hover': false,
  'battle-field-sizes': false,
  'hero-adjust': false,
  'card-preview-timing': false,
  'fade-options': false,
  'speed-draw-card': false,
  'ai-control-speed': false,
  'battle-start-intro': false,
  'summon-grow': false,
  'explain-banner': false,
  'card-display': false,
  'scroll-wheel': false,
  testing: false,
  admin: false,
};

/** Default values for every option. RESET ALL writes these back. */
export const DEFAULT_SETTINGS: GameSettings = {
  soundVolume: 70,
  ambientEnabled: true,
  adminActivated: true,
  handPreviewMode: 'preview',
  handEnlargeScale: 1.3,
  handPreviewFadeInMs: 400,
  handPreviewFadeOutMs: 400,
  fieldPreviewFadeInMs: 1000,
  fieldPreviewFadeOutMs: 500,
  handPreviewAppearMs: 1000,
  handPreviewDisappearMs: 300,
  fieldPreviewAppearMs: 2000,
  fieldPreviewDisappearMs: 500,
  cardDrawSpeedMs: 2800,
  handSpreadSpeedMs: 2600,
  monsterSlotScale: 1.0,
  heroSlotScale: 1.0,
  handCardScale: 1.0,
  spellHandWidthScale: 1.0,
  spellHandHeightScale: 1.0,
  spellHighlightThickness: 1.5,
  enemyHandCardScale: 1.0,
  deckScale: 1.0,
  graveyardScale: 1.0,
  slotGapScale: 1.0,
  smallHoverScale: 1.15,
  smallHoverDelayMs: 0,
  smallHoverDurationMs: 150,
  rightClickPreviewScale: 1.0,
  hoverPreviewScale: 1.0,
  powerBadgeScale: 1.0,
  powerBadgeOffsetX: 0,
  powerBadgeOffsetY: 0,
  previewPositionMode: 'center',
  aiControlSpeedMs: 520,
  aiSummonDelayMs: 520,
  aiAttackDelayMs: 560,
  aiTransitionDelayMs: 420,
  cardDragSpeedMs: 450,
  drawMultipleSpeed: 2,
  heroStartSpeedMs: 900,
  startAlertSpeedMs: 2200,
  startAlertSize: 1.0,
  playBattleIntro: true,
  summonEnlargeDelayMs: 150,
  introFadeInMs: 1000,
  heroPortraitShowMs: 3000,
  heroCardTransformMs: 700,
  heroSummonTransitionMs: 1200,
  dialogueSpeed: 'normal',
  dialogueBackdropOpacity: 0.35,
  introTextOffsetX: 0,
  introTextOffsetY: 0,
  introTextDepth: 0,
  introTextRotateX: 0,
  introTextRotateY: 0,
  introTextRotateZ: 0,
  scrollWheelDurationMs: 2000,
  scrollWheelScale: 1.0,
  scrollWheelOpacity: 1.0,
  scrollWheelSideBySlot: ['auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'],
  scrollWheelShape: 'octagon',
  explainTextStyle: 'hover-nameplate',
  explainTextFont: 'display',
  explainTextHoverEnabled: true,
  showCardHoverNameplates: false,
  allCardsCostOnePower: false,
  powerPerTurnGrowth: 2,
  heroesNeverDie: false,
  heroesNeverDieScope: 'player',
  disableSubtitleInHand: false,
  disableNameInHand: false,
  disableSubtitleInField: false,
  disableFieldCardHoverScale: false,
  disableRarityEffectInField: true,
  disableRarityEffectButton: false,
  heroConfig: { ...DEFAULT_HERO_CONFIG, heroNames: [...DEFAULT_HERO_CONFIG.heroNames] },
  optionsSectionsOpen: { ...DEFAULT_OPTIONS_SECTIONS_OPEN },
};

function loadOptionsSectionsOpen(saved: unknown): Record<string, boolean> {
  const sectionsOpen: Record<string, boolean> = { ...DEFAULT_OPTIONS_SECTIONS_OPEN };
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    for (const [id, value] of Object.entries(saved as Record<string, unknown>)) {
      if (typeof value === 'boolean') sectionsOpen[id] = value;
    }
  }
  return sectionsOpen;
}

export function loadLocalGlobalDefaultSettings(): GameSettings | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.GLOBAL_DEFAULT_SETTINGS);
    if (!raw) return null;
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveLocalGlobalDefaultSettings(settings: GameSettings): GameSettings {
  const clean = sanitizeSettings({
    ...settings,
    optionsSectionsOpen: { ...DEFAULT_OPTIONS_SECTIONS_OPEN },
  });
  try {
    localStorage.setItem(STORAGE_KEYS.GLOBAL_DEFAULT_SETTINGS, JSON.stringify(clean));
  } catch {
    // Ignore quota errors
  }
  return clean;
}

export function saveLocalGlobalDefaultGame(backup: FullGameBackupFile): void {
  try {
    localStorage.setItem(STORAGE_KEYS.GLOBAL_DEFAULT_GAME, JSON.stringify(backup));
  } catch {
    // Ignore quota errors
  }
}

export function loadLocalGlobalDefaultGame(): FullGameBackupFile | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEYS.GLOBAL_DEFAULT_GAME);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.format === 'abyssal-legends-full-backup') {
      return parsed as FullGameBackupFile;
    }
    return null;
  } catch {
    return null;
  }
}

export function getEffectiveDefaultSettings(): GameSettings {
  const savedGlobal = loadLocalGlobalDefaultSettings();
  if (savedGlobal) {
    return {
      ...savedGlobal,
      optionsSectionsOpen: { ...DEFAULT_OPTIONS_SECTIONS_OPEN },
    };
  }
  return {
    ...DEFAULT_SETTINGS,
    optionsSectionsOpen: { ...DEFAULT_OPTIONS_SECTIONS_OPEN },
  };
}

export function loadPersistedSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) return getEffectiveDefaultSettings();
    const hydrated = sanitizeSettings(JSON.parse(raw));
    if (localStorage.getItem(STORAGE_KEYS.OPTIONS_SECTIONS_OPEN_V3) !== '1') {
      hydrated.optionsSectionsOpen = { ...DEFAULT_OPTIONS_SECTIONS_OPEN };
      localStorage.setItem(STORAGE_KEYS.OPTIONS_SECTIONS_OPEN_V3, '1');
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(hydrated));
    }
    return hydrated;
  } catch {
    return getEffectiveDefaultSettings();
  }
}

/** Validate and fill missing settings from defaults for local or imported data. */
export function sanitizeSettings(input: unknown): GameSettings {
  const parsed = input && typeof input === 'object' ? (input as Partial<GameSettings>) : {};
  return {
      soundVolume: clampNumber(parsed.soundVolume ?? 70, 0, 100),
      ambientEnabled: parsed.ambientEnabled !== undefined ? Boolean(parsed.ambientEnabled) : true,
      adminActivated: parsed.adminActivated !== undefined ? Boolean(parsed.adminActivated) : true,
      handPreviewMode: parsed.handPreviewMode === 'enlarge' ? 'enlarge' : 'preview',
      handEnlargeScale: Math.max(1.0, Math.min(2.0, parsed.handEnlargeScale ?? 1.3)),
      handPreviewFadeInMs: clampNumber(parsed.handPreviewFadeInMs ?? 400, 0, 2000),
      handPreviewFadeOutMs: clampNumber(parsed.handPreviewFadeOutMs ?? 400, 0, 2000),
      fieldPreviewFadeInMs: clampNumber(parsed.fieldPreviewFadeInMs ?? 1000, 0, 2000),
      fieldPreviewFadeOutMs: clampNumber(parsed.fieldPreviewFadeOutMs ?? 500, 0, 2000),
      handPreviewAppearMs: clampNumber(parsed.handPreviewAppearMs ?? 1000, 0, 6000),
      handPreviewDisappearMs: clampNumber(parsed.handPreviewDisappearMs ?? 300, 0, 2000),
      fieldPreviewAppearMs: clampNumber(parsed.fieldPreviewAppearMs ?? 2000, 0, 6000),
      fieldPreviewDisappearMs: clampNumber(parsed.fieldPreviewDisappearMs ?? 500, 0, 2000),
      cardDrawSpeedMs: clampNumber(parsed.cardDrawSpeedMs ?? 2800, 600, 6000),
      handSpreadSpeedMs: clampNumber(parsed.handSpreadSpeedMs ?? 2600, 400, 4000),
      monsterSlotScale: Math.max(0.6, Math.min(1.5, parsed.monsterSlotScale ?? 1.0)),
      heroSlotScale: Math.max(0.6, Math.min(1.5, parsed.heroSlotScale ?? 1.0)),
      handCardScale: Math.max(0.6, Math.min(1.5, parsed.handCardScale ?? 1.0)),
      spellHandWidthScale: Math.max(0.7, Math.min(1.5, parsed.spellHandWidthScale ?? 1.0)),
      spellHandHeightScale: Math.max(0.7, Math.min(1.5, parsed.spellHandHeightScale ?? 1.0)),
      spellHighlightThickness: Math.max(0, Math.min(6, parsed.spellHighlightThickness ?? 1.5)),
      enemyHandCardScale: Math.max(0.6, Math.min(1.5, parsed.enemyHandCardScale ?? 1.0)),
      deckScale: Math.max(0.6, Math.min(1.5, parsed.deckScale ?? 1.0)),
      graveyardScale: Math.max(0.6, Math.min(1.5, parsed.graveyardScale ?? 1.0)),
      slotGapScale: Math.max(0.5, Math.min(2.0, parsed.slotGapScale ?? 1.0)),
      smallHoverScale: Math.max(1.0, Math.min(1.5, parsed.smallHoverScale ?? 1.15)),
      smallHoverDelayMs: clampNumber(parsed.smallHoverDelayMs ?? 0, 0, 2000),
      smallHoverDurationMs: clampNumber(parsed.smallHoverDurationMs ?? 150, 50, 1000),
      rightClickPreviewScale: Math.max(0.5, Math.min(2.0, parsed.rightClickPreviewScale ?? 1.0)),
      hoverPreviewScale: Math.max(0.5, Math.min(2.0, parsed.hoverPreviewScale ?? 1.0)),
      powerBadgeScale: Math.max(0.6, Math.min(1.6, parsed.powerBadgeScale ?? 1.0)),
      powerBadgeOffsetX: clampNumber(parsed.powerBadgeOffsetX ?? 0, -60, 60),
      powerBadgeOffsetY: clampNumber(parsed.powerBadgeOffsetY ?? 0, -60, 60),
      previewPositionMode: parsed.previewPositionMode === 'follow-card' ? 'follow-card' : 'center',
      aiControlSpeedMs: clampNumber(parsed.aiControlSpeedMs ?? 520, 200, 2000),
      aiSummonDelayMs: clampNumber(parsed.aiSummonDelayMs ?? 520, 100, 3000),
      aiAttackDelayMs: clampNumber(parsed.aiAttackDelayMs ?? 560, 100, 3000),
      aiTransitionDelayMs: clampNumber(parsed.aiTransitionDelayMs ?? 420, 100, 3000),
      cardDragSpeedMs: clampNumber(parsed.cardDragSpeedMs ?? 450, 100, 1500),
      drawMultipleSpeed: clampNumber(parsed.drawMultipleSpeed ?? 2, 1, 20),
      heroStartSpeedMs: clampNumber(parsed.heroStartSpeedMs ?? 900, 300, 3000),
      startAlertSpeedMs: clampNumber(parsed.startAlertSpeedMs ?? 2200, 1000, 6000),
      startAlertSize: Math.max(0.6, Math.min(1.6, parsed.startAlertSize ?? 1.0)),
      playBattleIntro: parsed.playBattleIntro !== false,
      summonEnlargeDelayMs: clampNumber(parsed.summonEnlargeDelayMs ?? 150, 0, 2000),
      introFadeInMs: clampNumber(parsed.introFadeInMs ?? 1000, 300, 3000),
      heroPortraitShowMs: clampNumber(parsed.heroPortraitShowMs ?? 3000, 1000, 8000),
      heroCardTransformMs: clampNumber(parsed.heroCardTransformMs ?? 700, 300, 3000),
      heroSummonTransitionMs: clampNumber(parsed.heroSummonTransitionMs ?? 1200, 300, 4000),
      dialogueSpeed:
        parsed.dialogueSpeed === 'slow' ||
        parsed.dialogueSpeed === 'fast' ||
        parsed.dialogueSpeed === 'instant' ||
        parsed.dialogueSpeed === 'normal'
          ? parsed.dialogueSpeed
          : 'normal',
      dialogueBackdropOpacity: roundStat(
        Math.max(
          0,
          Math.min(
            0.95,
            typeof parsed.dialogueBackdropOpacity === 'number' &&
              Number.isFinite(parsed.dialogueBackdropOpacity)
              ? parsed.dialogueBackdropOpacity
              : 0.35
          )
        ),
        2
      ),
      introTextOffsetX: clampNumber(parsed.introTextOffsetX ?? 0, -400, 400),
      introTextOffsetY: clampNumber(parsed.introTextOffsetY ?? 0, -300, 300),
      introTextDepth: clampNumber(parsed.introTextDepth ?? 0, -600, 600),
      introTextRotateX: clampNumber(parsed.introTextRotateX ?? 0, -90, 90),
      introTextRotateY: clampNumber(parsed.introTextRotateY ?? 0, -90, 90),
      introTextRotateZ: clampNumber(parsed.introTextRotateZ ?? 0, -180, 180),
      scrollWheelDurationMs: clampNumber(parsed.scrollWheelDurationMs ?? 2000, 500, 10000),
      scrollWheelScale: Math.max(0.6, Math.min(1.8, parsed.scrollWheelScale ?? 1.0)),
      scrollWheelOpacity: Math.max(0.2, Math.min(1.0, parsed.scrollWheelOpacity ?? 1.0)),
      scrollWheelSideBySlot: Array.from({ length: 9 }, (_, i) => {
        const rawSide = Array.isArray(parsed.scrollWheelSideBySlot)
          ? parsed.scrollWheelSideBySlot[i]
          : undefined;
        return rawSide === 'left' || rawSide === 'right' ? rawSide : 'auto';
      }),
      scrollWheelShape:
        parsed.scrollWheelShape === 'hexagon' ||
        parsed.scrollWheelShape === 'octagon' ||
        parsed.scrollWheelShape === 'circle' ||
        parsed.scrollWheelShape === 'diamond' ||
        parsed.scrollWheelShape === 'shield'
          ? parsed.scrollWheelShape
          : 'octagon',
      explainTextStyle:
        parsed.explainTextStyle === 'classic-bronze' ||
        parsed.explainTextStyle === 'runic-stone' ||
        parsed.explainTextStyle === 'minimal-onyx' ||
        parsed.explainTextStyle === 'hover-nameplate'
          ? parsed.explainTextStyle
          : 'hover-nameplate',
      explainTextFont:
        parsed.explainTextFont === 'serif' ||
        parsed.explainTextFont === 'gothic' ||
        parsed.explainTextFont === 'sans' ||
        parsed.explainTextFont === 'display'
          ? parsed.explainTextFont
          : 'display',
      explainTextHoverEnabled:
        typeof parsed.explainTextHoverEnabled === 'boolean'
          ? parsed.explainTextHoverEnabled
          : true,
      showCardHoverNameplates:
        typeof parsed.showCardHoverNameplates === 'boolean'
          ? parsed.showCardHoverNameplates
          : false,
      allCardsCostOnePower:
        typeof parsed.allCardsCostOnePower === 'boolean'
          ? parsed.allCardsCostOnePower
          : false,
      powerPerTurnGrowth: clampNumber(parsed.powerPerTurnGrowth ?? 2, 1, 20),
      heroesNeverDie:
        typeof parsed.heroesNeverDie === 'boolean'
          ? parsed.heroesNeverDie
          : false,
      heroesNeverDieScope:
        parsed.heroesNeverDieScope === 'both' ? 'both' : 'player',
      disableSubtitleInHand: Boolean(parsed.disableSubtitleInHand),
      disableNameInHand: Boolean(parsed.disableNameInHand),
      disableSubtitleInField: Boolean(parsed.disableSubtitleInField),
      disableFieldCardHoverScale: Boolean(parsed.disableFieldCardHoverScale),
      disableRarityEffectInField:
        typeof parsed.disableRarityEffectInField === 'boolean'
          ? parsed.disableRarityEffectInField
          : true,
      disableRarityEffectButton: Boolean(parsed.disableRarityEffectButton),
      heroConfig: sanitizeHeroConfig(parsed.heroConfig),
      optionsSectionsOpen: loadOptionsSectionsOpen(parsed.optionsSectionsOpen),
  };
}

export function stepScrollWheelIndex(current: number, direction: 1 | -1, count: number): number {
  if (count <= 0) return 0;
  return ((current + direction) % count + count) % count;
}

export function getExplainBannerText(params: {
  turnNumber: number;
  activeModeTitle?: string | null;
  triggeredActionText?: string | null;
  hoverCardText?: string | null;
  hoverEnabled?: boolean;
}): string {
  if (params.activeModeTitle) {
    return params.activeModeTitle;
  }
  if (params.triggeredActionText) {
    return params.triggeredActionText;
  }
  if (params.hoverEnabled !== false && params.hoverCardText) {
    return params.hoverCardText;
  }
  return `TURN ${params.turnNumber} - BATTLE MODE`;
}

export function formatWheelAbilityBanner(params: {
  effectId: import('../types/game').WheelEffectId;
  amount: number;
  damage?: number;
  heal?: number;
  selfHeal?: number;
  shieldAmount?: number;
  intendedDraw?: number;
  ko?: boolean;
}): { text: string; tone: 'damage' | 'heal' | 'shield' | 'draw' | 'buff' } {
  const {
    effectId,
    amount,
    damage = 0,
    heal = 0,
    selfHeal = 0,
    shieldAmount = 0,
    intendedDraw = 0,
    ko = false,
  } = params;
  const koSuffix = ko ? ' (KO!)' : '';

  switch (effectId) {
    case 'draw':
      return {
        text:
          intendedDraw > 0
            ? `DRAW: ${intendedDraw} ${intendedDraw === 1 ? 'CARD' : 'CARDS'}`
            : 'DRAW: HAND FULL',
        tone: 'draw',
      };
    case 'drag':
      return {
        text: `FIELD DRAG · ${amount} ${amount === 1 ? 'DRAG' : 'DRAGS'} / TURN`,
        tone: 'buff',
      };
    case 'heal':
      return { text: `HEAL: +${heal || amount} HP`, tone: 'heal' };
    case 'summon-bless':
      return { text: `SUMMON BLESSING · HEAL: +${heal || amount} HP`, tone: 'heal' };
    case 'shield':
      return { text: `SHIELD: +${shieldAmount || amount}`, tone: 'shield' };
    case 'thorns':
      return { text: `THORN GUARD · SHIELD: +${shieldAmount || amount}`, tone: 'shield' };
    case 'burn':
      return { text: `BURN · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
    case 'poison':
      return { text: `POISON · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
    case 'acidic-corrosion':
      return {
        text:
          damage > 0
            ? `ACIDIC CORROSION · DAMAGE: ${damage}${koSuffix}`
            : `ACIDIC CORROSION · -${amount} HP AT END OF TURN`,
        tone: 'damage',
      };
    case 'curse':
      return { text: `CURSE (-${amount}% ATK) · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
    case 'overcharge':
      return { text: `OVERCHARGE (+${amount}%) · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
    case 'fury':
      return { text: `FURY (+${amount}%) · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
    case 'drain':
      return {
        text: `VOID DRAIN · DAMAGE: ${damage}${selfHeal > 0 ? ` (+${selfHeal} HP)` : ''}${koSuffix}`,
        tone: 'damage',
      };
    case 'blood':
      return {
        text: `BLOOD LEECH · DAMAGE: ${damage}${selfHeal > 0 ? ` (+${selfHeal} HP)` : ''}${koSuffix}`,
        tone: 'damage',
      };
    case 'crit':
      return { text: `EXECUTE · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
    case 'summon-burst':
      return { text: `SUMMON BLAST · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
    case 'transform':
      return { text: `TRANSFORMATION · EVOLVED!`, tone: 'buff' };
    case 'super-power':
      return { text: `SUPER POWER · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
    case 'upgrade-super-power':
      return { text: `SUPER POWER UPGRADED (+${amount}s MAX HOLD)`, tone: 'buff' };
    case 'strike':
    default:
      return { text: `DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
  }
}

export function formatCombatAttackBanner(params: {
  damage: number;
  mode?: import('../types/game').EffectModeId;
  selfHeal?: number;
  shieldAmount?: number;
  ko?: boolean;
}): { text: string; tone: 'damage' | 'heal' | 'shield' } {
  const { damage, mode, selfHeal = 0, shieldAmount = 0, ko = false } = params;
  const koSuffix = ko ? ' (KO!)' : '';

  if (mode === 'heal') {
    return {
      text: `LIFE DRAIN · DAMAGE: ${damage}${selfHeal > 0 ? ` (+${selfHeal} HP)` : ''}${koSuffix}`,
      tone: 'damage',
    };
  }
  if (mode === 'shield') {
    return {
      text: `SHIELD BASH · DAMAGE: ${damage}${shieldAmount > 0 ? ` (+${shieldAmount} SHIELD)` : ''}${koSuffix}`,
      tone: 'damage',
    };
  }
  if (mode === 'lightning') {
    return { text: `STORM BOLT · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
  }
  if (mode === 'curse') {
    return { text: `HEX CURSE · DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
  }
  return { text: `DAMAGE: ${damage}${koSuffix}`, tone: 'damage' };
}

export function savePersistedSettings(settings: GameSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore
  }
}

export function loadPersistedForgePresets(): ForgePreset[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.FORGE_PRESETS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const filtered = parsed.filter(
      (p): p is ForgePreset =>
        Boolean(p && typeof p.id === 'string' && typeof p.name === 'string')
    );
    const deduped = deduplicateForgePresets(filtered);
    if (deduped.length !== filtered.length) {
      localStorage.setItem(STORAGE_KEYS.FORGE_PRESETS, JSON.stringify(deduped));
    }
    return deduped;
  } catch {
    return [];
  }
}

export function savePersistedForgePresets(presets: ForgePreset[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FORGE_PRESETS, JSON.stringify(deduplicateForgePresets(presets)));
  } catch {
    // Ignore
  }
}

export function sanitizeDeletedItems(raw: unknown): DeletedArchiveItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is DeletedArchiveItem => {
    if (!item || typeof item.id !== 'string' || typeof item.deletedAt !== 'number') {
      return false;
    }
    if (item.kind === 'card') {
      return Boolean(item.card && typeof item.card.id === 'string' && typeof item.card.name === 'string');
    }
    if (item.kind === 'forge-preset') {
      return Boolean(item.preset && typeof item.preset.id === 'string' && typeof item.preset.name === 'string');
    }
    if (item.kind === 'effect') {
      return Boolean(
        typeof item.title === 'string' &&
          typeof item.summary === 'string' &&
          (item.scope === 'all-effects' ||
            item.scope === 'card-effects' ||
            item.scope === 'wheel-slot')
      );
    }
    return false;
  });
}

export function loadPersistedDeletedItems(): DeletedArchiveItem[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_KEYS.DELETED_ITEMS);
    if (!raw) return [];
    return sanitizeDeletedItems(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function savePersistedDeletedItems(items: DeletedArchiveItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DELETED_ITEMS, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

export const BUILTIN_CHARACTER_ABILITY_PRESETS: CharacterAbilityPreset[] = [
  {
    id: 'preset-builtin-terrabane-lvl1',
    name: 'Terrabane LVL 1 · Draw & Transform',
    cardId: 'card-terrabane-lvl1',
    cardName: 'TERRABANE LVL 1',
    wheelShape: 'octagon',
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: 'draw', enabled: true, durationMs: 1600, value: 1 },
      {
        slotNumber: 3,
        effectId: 'transform',
        enabled: true,
        durationMs: 2200,
        value: 2,
        requiredTurns: 2,
        targetCardId: 'card-terrabane-lvl2',
      },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: 85,
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.0,
    summonSmoothness: 85,
    attackSequence: 'terrabane-lvl1-xxv-breakout-strike',
    attackSpeed: 1.0,
    attackSmoothness: 85,
    updatedAt: 0,
    isBuiltIn: true,
  },
  {
    id: 'preset-builtin-terrabane-lvl2',
    name: 'Terrabane LVL 2 · Extract Z Strike & Draw',
    cardId: 'card-terrabane-lvl2',
    cardName: 'TERRABANE LVL 2',
    wheelShape: 'octagon',
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: 'draw', enabled: true, durationMs: 1600, value: 1 },
      { slotNumber: 3, effectId: 'fury', enabled: true, durationMs: 1600, value: 20 },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: 85,
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.0,
    summonSmoothness: 85,
    attackSequence: 'terrabane-hammer-strike',
    attackSpeed: 1.0,
    attackSmoothness: 85,
    updatedAt: 0,
    isBuiltIn: true,
  },
  {
    id: 'preset-builtin-terrabane-lvl3',
    name: 'Terrabane LVL 3 · Extract Z1 Strike & Draw',
    cardId: 'card-terrabane-lvl3',
    cardName: 'TERRABANE LVL 3',
    wheelShape: 'octagon',
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: 'draw', enabled: true, durationMs: 1600, value: 1 },
      { slotNumber: 3, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: 85,
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.0,
    summonSmoothness: 85,
    attackSequence: 'terrabane-extract-z1-strike',
    attackSpeed: 1.0,
    attackSmoothness: 85,
    attackBreakoutShowLocation: false,
    updatedAt: 0,
    isBuiltIn: true,
  },
  {
    id: 'preset-builtin-terrabane-lvl4',
    name: 'Terrabane LVL 4 · Extract Z2 Strike & Location',
    cardId: 'card-terrabane-lvl4',
    cardName: 'TERRABANE LVL 4',
    wheelShape: 'octagon',
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: 'draw', enabled: true, durationMs: 1600, value: 1 },
      { slotNumber: 3, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: 85,
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.0,
    summonSmoothness: 85,
    attackSequence: 'terrabane-extract-z2-strike',
    attackSpeed: 1.0,
    attackSmoothness: 85,
    attackBreakoutShowLocation: true,
    updatedAt: 0,
    isBuiltIn: true,
  },
  {
    id: 'preset-builtin-terrabane-lvl6',
    name: 'Terrabane LVL 6 · Extract Z2 & Z3 Super Power',
    cardId: 'card-terrabane-lvl6',
    cardName: 'TERRABANE LVL 6',
    wheelShape: 'octagon',
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: 'draw', enabled: true, durationMs: 1600, value: 1 },
      { slotNumber: 3, effectId: 'super-power', enabled: true, durationMs: 6000, value: 85 },
      { slotNumber: 4, effectId: 'upgrade-super-power', enabled: true, durationMs: 1600, value: 2 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: 85,
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.0,
    summonSmoothness: 85,
    attackSequence: 'terrabane-extract-z2-strike',
    attackSpeed: 1.0,
    attackSmoothness: 85,
    attackBreakoutShowLocation: true,
    updatedAt: 0,
    isBuiltIn: true,
  },
  {
    id: 'preset-builtin-malakor-lvl1',
    name: 'Malakor LVL 1 · Twin Maul & Caldera',
    cardId: 'card-malakor-lvl1',
    cardName: 'MALAKOR LVL 1',
    wheelShape: 'octagon',
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: 'drag', enabled: true, durationMs: 1500, value: 1 },
      { slotNumber: 3, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
    summonSequence: 'malakor-summon-erupt',
    summonSpeed: 1.0,
    summonSmoothness: 85,
    attackSequence: 'malakor-caldera-strike',
    attackSpeed: 1.0,
    attackSmoothness: 85,
    updatedAt: 0,
    isBuiltIn: true,
  },
  {
    id: 'preset-builtin-crimsonhorn-lvl5',
    name: 'Crimsonhorn LVL 5 · Extract Y Burn',
    cardId: 'card-crimsonhorn-lvl5',
    cardName: 'CRIMSONHORN LVL 5',
    wheelShape: 'octagon',
    effectSlots: [
      { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: 1500 },
      { slotNumber: 2, effectId: 'burn', enabled: true, durationMs: 3000, value: 85 },
      { slotNumber: 3, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
    effectRuleMeta: {
      triggerCondition: 'manual',
      targeting: 'neighbors-aoe',
      statusDurationTurns: 3,
      maxStacks: 2,
      onTurnStart: 'burn-tick',
      environmental: 'ignites-terrain',
      triggerTiming: 'delay-3s',
      durationOnEnemy: 'end-of-turn',
      screenShake: 'medium',
    },
    updatedAt: 0,
    isBuiltIn: true,
  },
];

export function buildCharacterAbilityPresetFromCard(
  card: CardData,
  options?: { id?: string; name?: string; isAutoSaved?: boolean }
): CharacterAbilityPreset {
  const slots = getCardWheelSlots(card).map((s) => ({ ...s }));
  const isAuto = Boolean(options?.isAutoSaved);
  return {
    id: options?.id ?? (isAuto ? `preset-auto-${card.id}` : `preset-ability-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
    name:
      options?.name?.trim() ||
      (isAuto ? `${card.name} · Latest Saved` : `${card.name} · Custom Setup`),
    cardId: card.id,
    cardName: card.name,
    wheelShape: card.wheelShape ?? 'octagon',
    effectSlots: slots,
    effectRuleMeta: card.effectRuleMeta ? { ...card.effectRuleMeta } : undefined,
    abilitySequence: card.abilitySequence,
    abilitySpeed: card.abilitySpeed,
    abilitySmoothness: card.abilitySmoothness,
    summonSequence: card.summonSequence,
    summonSpeed: card.summonSpeed,
    summonSmoothness: card.summonSmoothness,
    attackSequence: card.attackSequence,
    attackSpeed: card.attackSpeed,
    attackSmoothness: card.attackSmoothness,
    attackBreakoutShowLocation: card.attackBreakoutShowLocation,
    updatedAt: Date.now(),
    isAutoSaved: isAuto,
    isBuiltIn: false,
  };
}

export function applyCharacterAbilityPresetToCard(
  card: CardData,
  preset: CharacterAbilityPreset
): CardData {
  const clonedSlots = preset.effectSlots.map((slot) => ({ ...slot }));
  return {
    ...card,
    wheelShape: preset.wheelShape,
    effectSlots: clonedSlots,
    effectRuleMeta: preset.effectRuleMeta ? { ...preset.effectRuleMeta } : undefined,
    effectText: buildEffectTextFromSlots(clonedSlots),
    drawOnSummon: undefined,
    abilitySequence: preset.abilitySequence ?? card.abilitySequence,
    abilitySpeed: preset.abilitySpeed ?? card.abilitySpeed,
    abilitySmoothness: preset.abilitySmoothness ?? card.abilitySmoothness,
    summonSequence: preset.summonSequence ?? card.summonSequence,
    summonSpeed: preset.summonSpeed ?? card.summonSpeed,
    summonSmoothness: preset.summonSmoothness ?? card.summonSmoothness,
    attackSequence: preset.attackSequence ?? card.attackSequence,
    attackSpeed: preset.attackSpeed ?? card.attackSpeed,
    attackSmoothness: preset.attackSmoothness ?? card.attackSmoothness,
    attackBreakoutShowLocation:
      typeof preset.attackBreakoutShowLocation === 'boolean'
        ? preset.attackBreakoutShowLocation
        : card.attackBreakoutShowLocation,
  };
}

export function sanitizeCharacterAbilityPresets(raw: unknown): CharacterAbilityPreset[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const valid: CharacterAbilityPreset[] = [];
  for (const p of raw) {
    if (!p || typeof p !== 'object') continue;
    const obj = p as Partial<CharacterAbilityPreset>;
    if (
      typeof obj.id !== 'string' ||
      obj.id.length === 0 ||
      typeof obj.name !== 'string' ||
      obj.name.length === 0 ||
      typeof obj.cardId !== 'string' ||
      !Array.isArray(obj.effectSlots) ||
      obj.isBuiltIn ||
      seenIds.has(obj.id) ||
      isLegacySoulReaperCard({ id: obj.cardId, name: obj.name, cardName: obj.cardName })
    ) {
      continue;
    }
    seenIds.add(obj.id);
    valid.push({
      ...(p as CharacterAbilityPreset),
      isBuiltIn: false,
      effectSlots: obj.effectSlots.slice(0, 5).map((s) => ({ ...s })),
    });
  }
  return valid;
}

export function loadCharacterAbilityPresets(): CharacterAbilityPreset[] {
  let userPresets: CharacterAbilityPreset[] = [];
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEYS.ABILITY_PRESETS);
      if (raw) {
        userPresets = sanitizeCharacterAbilityPresets(JSON.parse(raw));
      }
    }
  } catch {
    userPresets = [];
  }
  const sortedUser = [...userPresets].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  return [...sortedUser, ...BUILTIN_CHARACTER_ABILITY_PRESETS];
}

export function saveCharacterAbilityPresets(presets: CharacterAbilityPreset[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const userOnly = presets.filter((p) => !p.isBuiltIn);
    localStorage.setItem(STORAGE_KEYS.ABILITY_PRESETS, JSON.stringify(userOnly));
  } catch {
    // Ignore
  }
}

export function upsertAutoSavedCharacterPreset(card: CardData): CharacterAbilityPreset[] {
  const existing = loadCharacterAbilityPresets().filter((p) => !p.isBuiltIn);
  const autoPreset = buildCharacterAbilityPresetFromCard(card, {
    id: `preset-auto-${card.id}`,
    name: `${card.name} · Latest Saved`,
    isAutoSaved: true,
  });
  const withoutOld = existing.filter((p) => p.id !== autoPreset.id);
  const nextUser = [autoPreset, ...withoutOld].slice(0, 48);
  saveCharacterAbilityPresets(nextUser);
  return [...nextUser, ...BUILTIN_CHARACTER_ABILITY_PRESETS];
}

export function saveNamedCharacterAbilityPreset(
  name: string,
  card: CardData
): CharacterAbilityPreset[] {
  const trimmed = name.trim();
  if (!trimmed) return loadCharacterAbilityPresets();
  const existing = loadCharacterAbilityPresets().filter((p) => !p.isBuiltIn);
  const existingSame = existing.find(
    (p) => !p.isAutoSaved && p.name.toLowerCase() === trimmed.toLowerCase()
  );
  const nextPreset = buildCharacterAbilityPresetFromCard(card, {
    id: existingSame?.id,
    name: trimmed,
    isAutoSaved: false,
  });
  const nextUser = [
    nextPreset,
    ...existing.filter((p) => p.id !== nextPreset.id),
  ].slice(0, 48);
  saveCharacterAbilityPresets(nextUser);
  return [...nextUser, ...BUILTIN_CHARACTER_ABILITY_PRESETS];
}

export function deleteCharacterAbilityPreset(id: string): CharacterAbilityPreset[] {
  const current = loadCharacterAbilityPresets();
  const target = current.find((p) => p.id === id);
  if (!target || target.isBuiltIn) return current;
  const nextUser = current.filter((p) => !p.isBuiltIn && p.id !== id);
  saveCharacterAbilityPresets(nextUser);
  return [...nextUser, ...BUILTIN_CHARACTER_ABILITY_PRESETS];
}

/**
 * Places 4 opening-hand copies of `card` at position #1 (start of the
 * equipped player battle deck), shifts remaining deck cards after it up to `MAX_BATTLE_DECK_SIZE`,
 * and automatically enables `testMode` when `card` is an evolution-locked tier (LVL 2-6).
 */
export function prepareBattleDeckWithCard(
  battleDecks: BattleDecksState,
  card: CardData,
  allCards: CardData[]
): BattleDecksState {
  const decks: BattleDecksState['decks'] =
    battleDecks.decks.length > 0
      ? battleDecks.decks
      : [{ name: 'ABYSSAL HORDE', leadHeroId: '', cardIds: [] }];
  const eqIdx = Math.min(Math.max(0, battleDecks.equippedIndex), decks.length - 1);
  const currentDeck = decks[eqIdx];
  const needsTestMode = Boolean(currentDeck.testMode) || isEvolutionLockedTier(card);

  const otherIds = currentDeck.cardIds.filter((id) => id !== card.id);
  const openingCopyCount = Math.min(4, MAX_BATTLE_DECK_COPIES);
  const copiesToPrepend = Array<string>(openingCopyCount).fill(card.id);
  const merged = [...copiesToPrepend, ...otherIds].slice(0, MAX_BATTLE_DECK_SIZE);

  // Ensure playable deck minimum (25) if user hasn't populated the deck yet
  if (merged.length < MIN_EQUIPPABLE_BATTLE_DECK) {
    const counts = new Map<string, number>();
    for (const id of merged) counts.set(id, (counts.get(id) ?? 0) + 1);
    const pool = allCards.filter(
      (c) => c.id !== card.id && (needsTestMode || !isEvolutionLockedTier(c))
    );
    let safety = 0;
    while (merged.length < MIN_EQUIPPABLE_BATTLE_DECK && pool.length > 0 && safety < 200) {
      const candidate = pool[safety % pool.length];
      safety++;
      const cur = counts.get(candidate.id) ?? 0;
      if (cur >= MAX_BATTLE_DECK_COPIES) continue;
      merged.push(candidate.id);
      counts.set(candidate.id, cur + 1);
    }
  }

  // If current leadHeroId equals this card, pick another hero commander when available
  // so all 4 copies placed at #1..#4 are immediately drawn into the opening hand;
  // otherwise keep the existing leadHeroId (or fallback to this card).
  let nextLeadHeroId = currentDeck.leadHeroId;
  if (!nextLeadHeroId || !allCards.some((c) => c.id === nextLeadHeroId)) {
    const otherHero =
      allCards.find((c) => c.id !== card.id && !isEvolutionLockedTier(c)) ??
      allCards.find((c) => c.id !== card.id) ??
      card;
    nextLeadHeroId = otherHero.id;
  } else if (nextLeadHeroId === card.id) {
    const altHero = allCards.find((c) => c.id !== card.id && !isEvolutionLockedTier(c));
    if (altHero) {
      nextLeadHeroId = altHero.id;
    }
  }

  const updatedDeck = {
    ...currentDeck,
    leadHeroId: nextLeadHeroId,
    cardIds: merged,
    ...(needsTestMode ? { testMode: true } : {}),
  };

  return {
    ...battleDecks,
    decks: decks.map((d, i) => (i === eqIdx ? updatedDeck : d)),
    equippedIndex: eqIdx,
  };
}

