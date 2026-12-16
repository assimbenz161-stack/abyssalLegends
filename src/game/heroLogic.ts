import type {
  CardData,
  FieldDividerStyle,
  HeroCircleFrameStyle,
  HeroFieldConfig,
} from '../types/game';
import { BUNDLED_ART_URLS } from '../data/artRegistry';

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
  isHero: boolean;
}

export function buildCharacterFamilySummaries(
  cards: CardData[],
  heroConfig?: HeroFieldConfig
): CharacterFamilySummary[] {
  const heroSet = new Set(
    (heroConfig?.heroNames ?? DEFAULT_HERO_NAMES).map((n) => normalizeCharacterName(n))
  );
  const byName = new Map<string, CardData[]>();
  for (const card of cards) {
    const baseName = getCardCharacterBaseName(card);
    if (!baseName) continue;
    const list = byName.get(baseName);
    if (list) {
      list.push(card);
    } else {
      byName.set(baseName, [card]);
    }
  }
  return Array.from(byName.entries()).map(([baseName, groupCards]) => ({
    baseName,
    sampleCard: groupCards[0],
    cards: groupCards,
    isHero: heroSet.has(baseName),
  }));
}

export function isCardHero(
  card: Pick<CardData, 'name'> | null | undefined,
  heroConfig?: HeroFieldConfig
): boolean {
  if (!card) return false;
  const baseName = getCardCharacterBaseName(card);
  if (!baseName) return false;
  const heroNames = heroConfig?.heroNames ?? DEFAULT_HERO_NAMES;
  return heroNames.some((name) => normalizeCharacterName(name) === baseName);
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
  };
}

export interface ArenaArtPresetOption {
  id: string;
  label: string;
  description: string;
  url: string;
  targetKeys: Array<'bg-arena' | 'bg-menu' | 'deck-player' | 'deck-enemy' | 'card-back' | 'card-back-enemy' | 'graveyard-pile'>;
}

export const ARENA_FIELD_AND_PILE_PRESETS: ArenaArtPresetOption[] = [
  {
    id: 'cavern-arena',
    label: 'Obsidian Cavern Arena',
    description: 'Default dark stone battlefield with rim-lit torches.',
    url: BUNDLED_ART_URLS.arenaBg,
    targetKeys: ['bg-arena', 'bg-menu'],
  },
  {
    id: 'volcanic-caldera',
    label: 'Volcanic Caldera Sanctuary',
    description: 'Molten basalt temple floor from Terrabane LVL 4.',
    url: '/assets/aistudio/terrabane_lvl4_location_bg.jpg',
    targetKeys: ['bg-arena', 'bg-menu'],
  },
  {
    id: 'ancient-monolith-ruins',
    label: 'Ancient Monolith Ruins',
    description: 'Weathered carved sanctuary grounds from Terrabane LVL 3.',
    url: '/assets/aistudio/terrabane_lvl3_location_bg.jpg',
    targetKeys: ['bg-arena', 'bg-menu'],
  },
  {
    id: 'dragon-backdrop',
    label: 'Crystal-Horned Dragon',
    description: 'Main menu obsidian dragon artwork.',
    url: BUNDLED_ART_URLS.menuBg,
    targetKeys: ['bg-menu', 'bg-arena'],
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
    targetKeys: ['graveyard-pile', 'deck-enemy', 'card-back-enemy'],
  },
];
