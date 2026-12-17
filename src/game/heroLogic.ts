import type {
  CardData,
  CardWheelSlot,
  FieldDividerStyle,
  HeroCircleFrameStyle,
  HeroFieldConfig,
  HeroRoleProfile,
  HeroSummonMode,
} from '../types/game';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { getCardWheelSlots } from './effectVisuals';

/**
 * Curated default Hero roster: ONLY these few character families start as designated Heroes.
 * Every other character family in the game is treated as a Non-Hero unit unless toggled on
 * inside Libraries -> General Archives -> Heroes.
 */
export const DEFAULT_HERO_NAMES: readonly string[] = [
  'TERRABANE',
  'MALAKOR',
  'DAWNBLADE',
  'BLIGHTFANG',
  'FROSTVEIL',
  'EMBERFANG',
] as const;

export const DEFAULT_HERO_CONFIG: HeroFieldConfig = {
  heroNames: [...DEFAULT_HERO_NAMES],
  heroOverridesEnabled: true,
  heroCardIds: undefined,
  heroProfilesByCardId: {},
  heroSummonMode: 'fade',
  circleShapeEnabled: true,
  playerFrameStyle: 'gilded-bronze',
  enemyFrameStyle: 'spiked-iron',
  playerRingColor: '#d99b38',
  enemyRingColor: '#7c8ba1',
  ringThickness: 4,
  glowIntensity: 80,
  circleScale: 1.0,
  fieldDividerStyle: 'sleek-plus',
  stonePedestalSlots: true,
  heroScale: 1.0,
  heroWidthScale: 100,
  heroHeightScale: 100,
  heroOffsetX: 0,
  heroOffsetY: 0,
  typeSize: 100,
  typeAutoMagnet: true,
  typeOffsetX: 0,
  typeOffsetY: 0,
  powerSize: 100,
  powerAutoMagnet: true,
  powerOffsetX: 0,
  powerOffsetY: 0,
  statAutoMagnet: true,
  statSize: 100,
  atkOffsetX: 0,
  atkOffsetY: 0,
  hpOffsetX: 0,
  hpOffsetY: 0,
  claspOffsetY: 0,
  heroNoAttack: false,
};

export interface HeroCircleFramePresetMeta {
  id: HeroCircleFrameStyle;
  label: string;
  description: string;
  defaultRingColor: string;
  bezelGradient: string;
  innerRingColor: string;
  glowRgba: string;
  hasSpikes: boolean;
  hasRunes: boolean;
  overlayImageUrl?: string;
  apertureInsetsPct?: { left: number; top: number; width: number; height: number };
}

export const PLAYER_HERO_CIRCLE_FRAME_URL = '/assets/aistudio/player_hero_circle_frame_clean.png';
export const ENEMY_HERO_CIRCLE_FRAME_URL = '/assets/aistudio/enemy_hero_circle_frame_clean.png';

export const HERO_CIRCLE_FRAME_PRESETS: HeroCircleFramePresetMeta[] = [
  {
    id: 'gilded-bronze',
    label: 'Player Antique Bronze',
    description: 'Sculpted hammered bronze ring with runes, cardinal diamonds & bottom stat wings.',
    defaultRingColor: '#d99b38',
    bezelGradient: 'linear-gradient(155deg, #f3cd7a 0%, #9b6a27 45%, #472e11 100%)',
    innerRingColor: '#f6d58e',
    glowRgba: 'rgba(245, 179, 66, 0.52)',
    hasSpikes: false,
    hasRunes: true,
    overlayImageUrl: PLAYER_HERO_CIRCLE_FRAME_URL,
    apertureInsetsPct: { left: 14, top: 14, width: 72, height: 69 },
  },
  {
    id: 'spiked-iron',
    label: 'Enemy Spiked Iron',
    description: 'Boss-forged spiked gunmetal ring with twin horns, hex clasp & slate wing plaques.',
    defaultRingColor: '#7c8ba1',
    bezelGradient: 'linear-gradient(155deg, #b8c4d4 0%, #4b5565 45%, #181c23 100%)',
    innerRingColor: '#9fb0c7',
    glowRgba: 'rgba(94, 234, 212, 0.45)',
    hasSpikes: true,
    hasRunes: false,
    overlayImageUrl: ENEMY_HERO_CIRCLE_FRAME_URL,
    apertureInsetsPct: { left: 16.5, top: 16.5, width: 67, height: 59 },
  },
  {
    id: 'runic-obsidian',
    label: 'Runic Obsidian',
    description: 'Deep volcanic basalt ring etched with arcane violet runes.',
    defaultRingColor: '#a78bfa',
    bezelGradient: 'linear-gradient(155deg, #6d598a 0%, #2b2238 50%, #100c17 100%)',
    innerRingColor: '#c4b5fd',
    glowRgba: 'rgba(139, 92, 246, 0.52)',
    hasSpikes: false,
    hasRunes: true,
  },
  {
    id: 'emerald-grove',
    label: 'Emerald Grove',
    description: 'Living jade & ironwood warder halo for verdant commanders.',
    defaultRingColor: '#34d399',
    bezelGradient: 'linear-gradient(155deg, #6ee7b7 0%, #15664b 48%, #0a291f 100%)',
    innerRingColor: '#a7f3d0',
    glowRgba: 'rgba(16, 185, 129, 0.5)',
    hasSpikes: false,
    hasRunes: true,
  },
  {
    id: 'solar-crown',
    label: 'Solar Crown',
    description: 'Radiant high-paladin sunburst bezel with flared metallic points.',
    defaultRingColor: '#fbbf24',
    bezelGradient: 'linear-gradient(155deg, #fef08a 0%, #d97706 48%, #632f07 100%)',
    innerRingColor: '#fef3c7',
    glowRgba: 'rgba(251, 191, 36, 0.6)',
    hasSpikes: true,
    hasRunes: true,
  },
];

export const VALID_HERO_FRAME_STYLES: readonly HeroCircleFrameStyle[] = [
  'gilded-bronze',
  'spiked-iron',
  'runic-obsidian',
  'emerald-grove',
  'solar-crown',
];

export function getHeroCircleFrameMeta(style?: HeroCircleFrameStyle): HeroCircleFramePresetMeta {
  return (
    HERO_CIRCLE_FRAME_PRESETS.find((p) => p.id === style) ?? HERO_CIRCLE_FRAME_PRESETS[0]
  );
}

/** Normalize a card or family name to its canonical uppercase base character name (strips `LVL N`). */
export function normalizeCharacterName(rawName: string): string {
  return rawName
    .trim()
    .replace(/\s+LV\.?\s*\d+$/i, '')
    .replace(/\s+LVL\s*\d+$/i, '')
    .replace(/\s+LEVEL\s*\d+$/i, '')
    .trim()
    .toUpperCase();
}

export function getCardCharacterBaseName(
  card: Pick<CardData, 'name'> | null | undefined
): string {
  if (!card?.name) return '';
  return normalizeCharacterName(card.name);
}

export interface CharacterFamilySummary {
  baseName: string;
  sampleCard: CardData;
  cards: CardData[];
  /** True when at least one card level in this character family is designated as Hero. */
  isHero: boolean;
  /** Exact card IDs in this character family that currently qualify as Heroes. */
  heroCardIds: string[];
}

export function buildCharacterFamilySummaries(
  cards: CardData[],
  heroConfig?: HeroFieldConfig
): CharacterFamilySummary[] {
  const byName = new Map<string, CardData[]>();
  for (const card of cards) {
    if (card.cardType === 'spell') continue;
    const baseName = getCardCharacterBaseName(card);
    if (!baseName) continue;
    const list = byName.get(baseName);
    if (list) {
      list.push(card);
    } else {
      byName.set(baseName, [card]);
    }
  }
  return Array.from(byName.entries()).map(([baseName, groupCards]) => {
    const assignedIds = groupCards
      .filter((card) => isCardHero(card, heroConfig))
      .map((card) => card.id);
    return {
      baseName,
      sampleCard: groupCards[0],
      cards: groupCards,
      isHero: assignedIds.length > 0,
      heroCardIds: assignedIds,
    };
  });
}

export function isCardHero(
  card: (Pick<CardData, 'name'> & Partial<Pick<CardData, 'id' | 'cardType'>>) | null | undefined,
  heroConfig?: HeroFieldConfig
): boolean {
  if (!card || card.cardType === 'spell') return false;
  if (Array.isArray(heroConfig?.heroCardIds) && card.id) {
    return heroConfig.heroCardIds.includes(card.id);
  }
  const baseName = getCardCharacterBaseName(card);
  if (!baseName) return false;
  const heroNames = heroConfig?.heroNames ?? DEFAULT_HERO_NAMES;
  return heroNames.some((name) => normalizeCharacterName(name) === baseName);
}

/**
 * Materializes the exact `heroCardIds` list from either an existing explicit `heroCardIds` array
 * or fallback `heroNames` across the provided card catalog.
 */
export function materializeHeroCardIds(
  cards: CardData[],
  heroConfig?: HeroFieldConfig
): string[] {
  if (Array.isArray(heroConfig?.heroCardIds)) {
    return Array.from(new Set(heroConfig.heroCardIds));
  }
  return cards
    .filter((card) => card.cardType !== 'spell' && isCardHero(card, heroConfig))
    .map((card) => card.id);
}

export interface ResolvedHeroCommanderProfile {
  /** Commander max & starting HP when placed in Slot 5. */
  health: number;
  /** Commander base attack when placed in Slot 5 (0 when unarmed / !canAttack). */
  attack: number;
  /** Whether this Hero can perform basic Strike attacks. */
  canAttack: boolean;
  /** Whether this Hero is allowed to transform in Slot 5. */
  allowTransform: boolean;
  /** Optional custom Hero ability wheel slots overriding deck-unit wheel slots. */
  heroEffectSlots?: CardWheelSlot[];
  /** True when global Hero overrides were active for this Commander. */
  overridesApplied: boolean;
}

const clampHeroStat = (val: number, min: number, max: number): number => {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, Math.round(val)));
};

/**
 * Resolves a card's stats and rules exclusively when deployed in the **Hero Commander role (Slot 5)**.
 * When `heroConfig.heroOverridesEnabled` is false, raw card stats and transform rules pass through
 * cleanly (except global `heroNoAttack` if enabled).
 * Normal unit copies in the deck/hand NEVER invoke this resolver and always retain base card stats.
 */
export function resolveHeroCommanderProfile(
  card: Pick<CardData, 'id' | 'health' | 'attack' | 'effectSlots'>,
  heroConfig?: HeroFieldConfig | null,
  weaponAttackBonus = 0
): ResolvedHeroCommanderProfile {
  const safeBaseHp = clampHeroStat(card.health, 1, 9999);
  const safeBaseAtk = clampHeroStat(card.attack, 0, 9999);
  const safeWeaponBonus = clampHeroStat(weaponAttackBonus, 0, 9999);
  const overridesEnabled = heroConfig?.heroOverridesEnabled ?? true;
  const profile = heroConfig?.heroProfilesByCardId?.[card.id];

  if (!overridesEnabled) {
    const canAttack = !heroConfig?.heroNoAttack;
    return {
      health: safeBaseHp,
      attack: canAttack ? safeBaseAtk + safeWeaponBonus : safeWeaponBonus,
      canAttack,
      allowTransform: true,
      heroEffectSlots: undefined,
      overridesApplied: false,
    };
  }

  const health =
    typeof profile?.customHealth === 'number' && Number.isFinite(profile.customHealth)
      ? clampHeroStat(profile.customHealth, 1, 9999)
      : safeBaseHp;

  const canAttack =
    typeof profile?.canAttack === 'boolean'
      ? profile.canAttack
      : !heroConfig?.heroNoAttack;

  const rawHeroAtk =
    typeof profile?.customAttack === 'number' && Number.isFinite(profile.customAttack)
      ? clampHeroStat(profile.customAttack, 0, 9999)
      : safeBaseAtk;

  const attack = canAttack ? rawHeroAtk + safeWeaponBonus : safeWeaponBonus;
  const allowTransform = typeof profile?.allowTransform === 'boolean' ? profile.allowTransform : false;

  const heroEffectSlots =
    Array.isArray(profile?.heroEffectSlots) && profile.heroEffectSlots.length > 0
      ? getCardWheelSlots({ effectSlots: profile.heroEffectSlots })
      : undefined;

  return {
    health,
    attack,
    canAttack,
    allowTransform,
    heroEffectSlots,
    overridesApplied: Boolean(profile || !allowTransform),
  };
}

/**
 * Resolves the active 4-slot Scroll Wheel for a Commander unit in Slot 5.
 * Respects dedicated `heroEffectSlots` when configured and strips `'transform'`
 * slots whenever Hero transformation is disallowed (`allowTransform === false`).
 */
export function resolveCommanderWheelSlots(
  card: Pick<CardData, 'id' | 'health' | 'attack' | 'effectSlots'>,
  heroConfig?: HeroFieldConfig | null,
  explicitUnitSlots?: CardWheelSlot[],
  explicitAllowTransform?: boolean
): CardWheelSlot[] {
  const resolved = resolveHeroCommanderProfile(card, heroConfig);
  const allowTransform =
    typeof explicitAllowTransform === 'boolean' ? explicitAllowTransform : resolved.allowTransform;
  const baseSlots =
    explicitUnitSlots && explicitUnitSlots.length > 0
      ? getCardWheelSlots({ effectSlots: explicitUnitSlots })
      : resolved.heroEffectSlots ?? getCardWheelSlots(card);

  if (allowTransform) {
    return baseSlots;
  }

  return baseSlots.map((slot, idx) =>
    idx > 0 && slot.effectId === 'transform'
      ? {
          ...slot,
          effectId: null,
          enabled: false,
          targetCardId: undefined,
        }
      : slot
  );
}

/**
 * Resolves a Hero's effective attack value. When `heroConfig.heroNoAttack` is enabled,
 * the Hero starts unarmed (0 attack) and only gains attack from future equipped weapons
 * (`weaponAttackBonus > 0`).
 */
export function resolveHeroEffectiveAttack(
  baseAttack: number,
  heroConfig?: Pick<HeroFieldConfig, 'heroNoAttack'> | null,
  weaponAttackBonus = 0
): number {
  const safeBase = Number.isFinite(baseAttack) ? Math.max(0, baseAttack) : 0;
  const safeBonus = Number.isFinite(weaponAttackBonus) ? Math.max(0, weaponAttackBonus) : 0;
  if (heroConfig?.heroNoAttack) {
    return safeBonus;
  }
  return safeBase + safeBonus;
}

/**
 * Returns false when a Hero has 0 attack so the Attack icon & stat disappear cleanly
 * until a weapon upgrade grants attack > 0.
 */
export function shouldDisplayHeroAttack(
  effectiveAttack: number,
  isHero = true
): boolean {
  if (!isHero) return true;
  return Number.isFinite(effectiveAttack) && effectiveAttack > 0;
}

export function sanitizeHeroRoleProfile(raw: unknown): HeroRoleProfile {
  const parsed = raw && typeof raw === 'object' ? (raw as Partial<HeroRoleProfile>) : {};
  const next: HeroRoleProfile = {};
  if (typeof parsed.customHealth === 'number' && Number.isFinite(parsed.customHealth)) {
    next.customHealth = clampHeroStat(parsed.customHealth, 1, 9999);
  }
  if (typeof parsed.customAttack === 'number' && Number.isFinite(parsed.customAttack)) {
    next.customAttack = clampHeroStat(parsed.customAttack, 0, 9999);
  }
  if (typeof parsed.canAttack === 'boolean') {
    next.canAttack = parsed.canAttack;
  }
  if (typeof parsed.allowTransform === 'boolean') {
    next.allowTransform = parsed.allowTransform;
  }
  if (typeof parsed.startingSlot === 'number' && Number.isFinite(parsed.startingSlot)) {
    next.startingSlot = Math.max(1, Math.min(9, Math.round(parsed.startingSlot)));
  }
  if (parsed.heroSummonMode === 'fade' || parsed.heroSummonMode === 'sheet') {
    next.heroSummonMode = parsed.heroSummonMode;
  }
  if (Array.isArray(parsed.heroEffectSlots) && parsed.heroEffectSlots.length > 0) {
    next.heroEffectSlots = getCardWheelSlots({ effectSlots: parsed.heroEffectSlots });
  }
  return next;
}

/**
 * Resolves the 1-based starting battlefield slot (1..9, default 5) for a Hero Commander.
 * If assigned to e.g. Slot 2, Slot 2 becomes the Hero Commander space while Slot 5 stays a normal unit slot.
 */
export function getHeroStartingSlotNumber(
  cardId: string | null | undefined,
  heroConfig?: HeroFieldConfig | null,
  fallbackSlotNumber = 5
): number {
  const safeFallback = Math.max(1, Math.min(9, Math.round(fallbackSlotNumber)));
  if (!cardId || !heroConfig?.heroProfilesByCardId) return safeFallback;
  const rawSlot = heroConfig.heroProfilesByCardId[cardId]?.startingSlot;
  if (typeof rawSlot === 'number' && Number.isFinite(rawSlot)) {
    return Math.max(1, Math.min(9, Math.round(rawSlot)));
  }
  return safeFallback;
}

/**
 * Resolves the 0-based starting battlefield slot index (0..8, default 4) for a Hero Commander.
 */
export function getHeroStartingSlotIndex(
  cardId: string | null | undefined,
  heroConfig?: HeroFieldConfig | null,
  fallbackSlotIndex = 4
): number {
  return getHeroStartingSlotNumber(cardId, heroConfig, fallbackSlotIndex + 1) - 1;
}

/**
 * Resolves whether a Hero enters the battlefield with a clean fade-in ('fade', no sprite sheet)
 * or a full sprite sheet summon ('sheet'). Defaults to 'fade'.
 */
export function resolveHeroSummonMode(
  cardId: string | null | undefined,
  heroConfig?: HeroFieldConfig | null
): HeroSummonMode {
  if (cardId && heroConfig?.heroProfilesByCardId?.[cardId]?.heroSummonMode) {
    return heroConfig.heroProfilesByCardId[cardId].heroSummonMode!;
  }
  return heroConfig?.heroSummonMode === 'sheet' ? 'sheet' : 'fade';
}

export function sanitizeHeroConfig(raw: unknown): HeroFieldConfig {
  const parsed = raw && typeof raw === 'object' ? (raw as Partial<HeroFieldConfig>) : {};
  const rawNames = Array.isArray(parsed.heroNames)
    ? Array.from(
        new Set(
          parsed.heroNames
            .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
            .map((n) => normalizeCharacterName(n))
            .filter((n) => n.length > 0)
        )
      )
    : [...DEFAULT_HERO_NAMES];

  const rawCardIds = Array.isArray(parsed.heroCardIds)
    ? Array.from(
        new Set(
          parsed.heroCardIds
            .filter((id): id is string => typeof id === 'string' && id.trim().length > 0)
            .map((id) => id.trim())
        )
      )
    : undefined;

  const rawProfiles: Record<string, HeroRoleProfile> = {};
  if (parsed.heroProfilesByCardId && typeof parsed.heroProfilesByCardId === 'object') {
    for (const [cardId, profileVal] of Object.entries(parsed.heroProfilesByCardId)) {
      if (typeof cardId === 'string' && cardId.trim().length > 0 && profileVal && typeof profileVal === 'object') {
        rawProfiles[cardId.trim()] = sanitizeHeroRoleProfile(profileVal);
      }
    }
  }

  const isHex = (v: unknown): v is string =>
    typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v.trim());

  const playerFrameStyle = VALID_HERO_FRAME_STYLES.includes(
    parsed.playerFrameStyle as HeroCircleFrameStyle
  )
    ? (parsed.playerFrameStyle as HeroCircleFrameStyle)
    : DEFAULT_HERO_CONFIG.playerFrameStyle;

  const enemyFrameStyle = VALID_HERO_FRAME_STYLES.includes(
    parsed.enemyFrameStyle as HeroCircleFrameStyle
  )
    ? (parsed.enemyFrameStyle as HeroCircleFrameStyle)
    : DEFAULT_HERO_CONFIG.enemyFrameStyle;

  const fieldDividerStyle: FieldDividerStyle =
    parsed.fieldDividerStyle === 'carved-rune' ? 'carved-rune' : 'sleek-plus';

  const clamp = (val: unknown, fallback: number, min: number, max: number) =>
    typeof val === 'number' && Number.isFinite(val)
      ? Math.max(min, Math.min(max, val))
      : fallback;

  const isSafeFrameUrl = (v: unknown): v is string =>
    typeof v === 'string' &&
    (/^\//.test(v.trim()) || /^https?:\/\//i.test(v.trim()) || /^data:image\//i.test(v.trim()));

  return {
    heroNames: rawNames,
    heroOverridesEnabled:
      typeof parsed.heroOverridesEnabled === 'boolean'
        ? parsed.heroOverridesEnabled
        : DEFAULT_HERO_CONFIG.heroOverridesEnabled ?? true,
    ...(rawCardIds !== undefined ? { heroCardIds: rawCardIds } : {}),
    heroProfilesByCardId: rawProfiles,
    heroSummonMode: parsed.heroSummonMode === 'sheet' ? 'sheet' : 'fade',
    circleShapeEnabled:
      typeof parsed.circleShapeEnabled === 'boolean'
        ? parsed.circleShapeEnabled
        : DEFAULT_HERO_CONFIG.circleShapeEnabled,
    playerFrameStyle,
    enemyFrameStyle,
    playerRingColor: isHex(parsed.playerRingColor)
      ? parsed.playerRingColor.trim()
      : DEFAULT_HERO_CONFIG.playerRingColor,
    enemyRingColor: isHex(parsed.enemyRingColor)
      ? parsed.enemyRingColor.trim()
      : DEFAULT_HERO_CONFIG.enemyRingColor,
    ringThickness: Math.round(clamp(parsed.ringThickness, DEFAULT_HERO_CONFIG.ringThickness, 2, 8)),
    glowIntensity: Math.round(clamp(parsed.glowIntensity, DEFAULT_HERO_CONFIG.glowIntensity, 0, 100)),
    circleScale: Number(clamp(parsed.circleScale, DEFAULT_HERO_CONFIG.circleScale, 0.8, 1.35).toFixed(2)),
    fieldDividerStyle,
    stonePedestalSlots:
      typeof parsed.stonePedestalSlots === 'boolean'
        ? parsed.stonePedestalSlots
        : DEFAULT_HERO_CONFIG.stonePedestalSlots,
    customPlayerFrameUrl: isSafeFrameUrl(parsed.customPlayerFrameUrl)
      ? parsed.customPlayerFrameUrl.trim()
      : undefined,
    customEnemyFrameUrl: isSafeFrameUrl(parsed.customEnemyFrameUrl)
      ? parsed.customEnemyFrameUrl.trim()
      : undefined,
    heroScale: Number(clamp(parsed.heroScale, DEFAULT_HERO_CONFIG.heroScale ?? 1.0, 0.4, 5.0).toFixed(2)),
    heroWidthScale: Math.round(clamp(parsed.heroWidthScale, DEFAULT_HERO_CONFIG.heroWidthScale ?? 100, 40, 400)),
    heroHeightScale: Math.round(clamp(parsed.heroHeightScale, DEFAULT_HERO_CONFIG.heroHeightScale ?? 100, 40, 400)),
    heroOffsetX: Math.round(clamp(parsed.heroOffsetX, DEFAULT_HERO_CONFIG.heroOffsetX ?? 0, -300, 300)),
    heroOffsetY: Math.round(clamp(parsed.heroOffsetY, DEFAULT_HERO_CONFIG.heroOffsetY ?? 0, -300, 300)),
    typeSize: Math.round(clamp(parsed.typeSize, DEFAULT_HERO_CONFIG.typeSize ?? 100, 30, 300)),
    typeAutoMagnet:
      typeof parsed.typeAutoMagnet === 'boolean'
        ? parsed.typeAutoMagnet
        : DEFAULT_HERO_CONFIG.typeAutoMagnet ?? true,
    typeOffsetX: Math.round(clamp(parsed.typeOffsetX, DEFAULT_HERO_CONFIG.typeOffsetX ?? 0, -150, 150)),
    typeOffsetY: Math.round(clamp(parsed.typeOffsetY, DEFAULT_HERO_CONFIG.typeOffsetY ?? 0, -150, 150)),
    powerSize: Math.round(clamp(parsed.powerSize, DEFAULT_HERO_CONFIG.powerSize ?? 100, 30, 300)),
    powerAutoMagnet:
      typeof parsed.powerAutoMagnet === 'boolean'
        ? parsed.powerAutoMagnet
        : DEFAULT_HERO_CONFIG.powerAutoMagnet ?? true,
    powerOffsetX: Math.round(clamp(parsed.powerOffsetX, DEFAULT_HERO_CONFIG.powerOffsetX ?? 0, -150, 150)),
    powerOffsetY: Math.round(clamp(parsed.powerOffsetY, DEFAULT_HERO_CONFIG.powerOffsetY ?? 0, -150, 150)),
    statAutoMagnet:
      typeof parsed.statAutoMagnet === 'boolean'
        ? parsed.statAutoMagnet
        : DEFAULT_HERO_CONFIG.statAutoMagnet ?? true,
    statSize: Math.round(clamp(parsed.statSize, DEFAULT_HERO_CONFIG.statSize ?? 100, 50, 200)),
    atkOffsetX: Math.round(clamp(parsed.atkOffsetX, DEFAULT_HERO_CONFIG.atkOffsetX ?? 0, -120, 120)),
    atkOffsetY: Math.round(clamp(parsed.atkOffsetY, DEFAULT_HERO_CONFIG.atkOffsetY ?? 0, -120, 120)),
    hpOffsetX: Math.round(clamp(parsed.hpOffsetX, DEFAULT_HERO_CONFIG.hpOffsetX ?? 0, -120, 120)),
    hpOffsetY: Math.round(clamp(parsed.hpOffsetY, DEFAULT_HERO_CONFIG.hpOffsetY ?? 0, -120, 120)),
    claspOffsetY: Math.round(clamp(parsed.claspOffsetY, DEFAULT_HERO_CONFIG.claspOffsetY ?? 0, -60, 60)),
    heroNoAttack:
      typeof parsed.heroNoAttack === 'boolean'
        ? parsed.heroNoAttack
        : DEFAULT_HERO_CONFIG.heroNoAttack ?? false,
  };
}

export type ArenaAndCampaignSlotKey =
  | 'bg-arena'
  | 'bg-menu'
  | 'deck-player'
  | 'deck-enemy'
  | 'card-back'
  | 'card-back-enemy'
  | 'graveyard-pile'
  | 'campaign-top-banner'
  | 'campaign-map-bg'
  | 'campaign-stage1-portrait'
  | 'campaign-boss-skull'
  | 'campaign-stage-orb';

export interface ArenaArtPresetOption {
  id: string;
  label: string;
  description: string;
  url: string;
  targetKeys: ArenaAndCampaignSlotKey[];
  /** True when the asset is an isolated emblem/orb suited for transparent Extract Auto cutouts. */
  extractAutoCutout?: boolean;
}

export const ARENA_FIELD_AND_PILE_PRESETS: ArenaArtPresetOption[] = [
  {
    id: 'campaign-forest-volcano-banner',
    label: 'Campaign Forest-to-Volcano Banner',
    description: 'Default wide emerald woodland to volcanic citadel top campaign banner.',
    url: BUNDLED_ART_URLS.campaignTopBanner,
    targetKeys: ['campaign-top-banner', 'bg-arena', 'bg-menu'],
  },
  {
    id: 'campaign-verdant-wilds-map',
    label: 'Act I: Verdant Wilds Map',
    description: 'Hand-painted forest ruins, stone bridge river & eastern magma rift world map.',
    url: BUNDLED_ART_URLS.campaignMapVerdant,
    targetKeys: ['campaign-map-bg', 'campaign-top-banner', 'bg-arena'],
  },
  {
    id: 'campaign-scorched-chasm-map',
    label: 'Act II: Scorched Chasm Map',
    description: 'Volcanic obsidian ridge, glowing lava river & chained fortress world map.',
    url: BUNDLED_ART_URLS.campaignMapScorched,
    targetKeys: ['campaign-map-bg', 'campaign-top-banner', 'bg-arena'],
  },
  {
    id: 'campaign-stage1-fiend',
    label: 'Stage 1: Forest Crossing Fiend',
    description: 'Extracted horned woodland guardian illustration for Stage 1 preview.',
    url: BUNDLED_ART_URLS.campaignStage1Portrait,
    targetKeys: ['campaign-stage1-portrait', 'bg-arena'],
  },
  {
    id: 'campaign-boss-skull-medallion',
    label: 'Boss Skull Medallion (Extracted)',
    description: 'Extract Auto transparent horned demon skull node emblem.',
    url: BUNDLED_ART_URLS.campaignBossSkullClean,
    targetKeys: ['campaign-boss-skull', 'graveyard-pile', 'campaign-stage-orb'],
    extractAutoCutout: true,
  },
  {
    id: 'campaign-stage-orb-medallion',
    label: 'Emerald Stage Orb (Extracted)',
    description: 'Extract Auto transparent bronze-ring emerald rune stage orb.',
    url: BUNDLED_ART_URLS.campaignStageOrbClean,
    targetKeys: ['campaign-stage-orb', 'campaign-boss-skull'],
    extractAutoCutout: true,
  },
  {
    id: 'cavern-arena',
    label: 'Obsidian Cavern Arena',
    description: 'Default dark stone battlefield with rim-lit torches.',
    url: BUNDLED_ART_URLS.arenaBg,
    targetKeys: ['bg-arena', 'bg-menu', 'campaign-top-banner', 'campaign-map-bg'],
  },
  {
    id: 'volcanic-caldera',
    label: 'Volcanic Caldera Sanctuary',
    description: 'Molten basalt temple floor from Terrabane LVL 4.',
    url: '/assets/aistudio/terrabane_lvl4_location_bg.jpg',
    targetKeys: ['bg-arena', 'bg-menu', 'campaign-top-banner', 'campaign-map-bg'],
  },
  {
    id: 'ancient-monolith-ruins',
    label: 'Ancient Monolith Ruins',
    description: 'Weathered carved sanctuary grounds from Terrabane LVL 3.',
    url: '/assets/aistudio/terrabane_lvl3_location_bg.jpg',
    targetKeys: ['bg-arena', 'bg-menu', 'campaign-top-banner', 'campaign-map-bg'],
  },
  {
    id: 'dragon-backdrop',
    label: 'Crystal-Horned Dragon',
    description: 'Main menu obsidian dragon artwork.',
    url: BUNDLED_ART_URLS.menuBg,
    targetKeys: ['bg-menu', 'bg-arena', 'campaign-top-banner', 'campaign-map-bg'],
  },
  {
    id: 'sapphire-deck',
    label: 'Sapphire Rune Deck',
    description: 'Luminous blue arcane deck crest.',
    url: BUNDLED_ART_URLS.deckPlayer,
    targetKeys: ['deck-player', 'deck-enemy', 'card-back', 'card-back-enemy'],
  },
  {
    id: 'amber-ember-deck',
    label: 'Infernal Amber Deck',
    description: 'Charred ironwood & fiery amber deck crest.',
    url: BUNDLED_ART_URLS.deckEnemy,
    targetKeys: ['deck-enemy', 'deck-player', 'card-back', 'card-back-enemy'],
  },
  {
    id: 'ornate-dragon-back',
    label: 'Ornate Dragon Card Back',
    description: 'Classic sculpted bronze dragon medallion card back.',
    url: BUNDLED_ART_URLS.cardBack,
    targetKeys: ['card-back', 'card-back-enemy', 'deck-player', 'deck-enemy'],
  },
  {
    id: 'skull-tomb-pile',
    label: 'Gothic Skull Tomb',
    description: 'Carved stone skull receptacle for Graveyard or dark decks.',
    url: BUNDLED_ART_URLS.graveyardPile,
    targetKeys: ['graveyard-pile', 'deck-enemy', 'card-back-enemy', 'campaign-boss-skull'],
    extractAutoCutout: true,
  },
];
