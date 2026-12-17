import type {
  CardAbilitySequenceId,
  CardAttackSequenceId,
  CardData,
  CardSummonSequenceId,
  ExtractYPreset,
} from '../types/game';
import type { SheetSliceParams } from './spriteSheetToGif';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import {
  EXTRACT_AUTO_LVL3_STRIKES,
  type ExtractAutoLvl3StrikeAsset,
} from './extractAutoLvl3Registry';

export const TERRABANE_ATTACK_GIF_URL =
  '/assets/aistudio/terrabane_field_attack_clean.webp';

export const TERRABANE_ATTACK_RGBA_SHEET_URL =
  '/assets/aistudio/terrabane_field_attack_rgba_sheet.webp';

export const TERRABANE_ATTACK_SHEET_URL =
  '/assets/aistudio/terrabane_field_attack_sheet.jpg';

/** Sheet XXV breakout strike (Terrabane LVL 1): frame-preserved character-exit animation. */
export const TERRABANE_XXV_BREAKOUT_ID = 'terrabane-lvl1-xxv-breakout-strike' as const;
export const TERRABANE_XXV_BREAKOUT_GIF_URL = '/assets/aistudio/terrabane_xxv_breakout_clean.webp';
export const TERRABANE_XXV_BREAKOUT_RGBA_SHEET_URL = '/assets/aistudio/terrabane_xxv_breakout_rgba_sheet.webp';
export const TERRABANE_XXV_BREAKOUT_SHEET_URL = '/assets/aistudio/terrabane_xxv_breakout_sheet.jpg';

/** Extract Z1 breakout strike (Terrabane LVL 3): static card frame, character-only extended 3D leap & cleave. */
export const TERRABANE_EXTRACT_Z1_ID = 'terrabane-extract-z1-strike' as const;
export const TERRABANE_EXTRACT_Z1_GIF_URL = '/assets/aistudio/terrabane_extract_z1_clean.webp';
export const TERRABANE_EXTRACT_Z1_RGBA_SHEET_URL = '/assets/aistudio/terrabane_extract_z1_rgba_sheet.webp';
export const TERRABANE_EXTRACT_Z1_SHEET_URL = '/assets/aistudio/terrabane_extract_z1_sheet.jpg';

/** Extract Z2 breakout strike (Terrabane LVL 4): static card + toggleable location scene & extended character breakout. */
export const TERRABANE_EXTRACT_Z2_ID = 'terrabane-extract-z2-strike' as const;
export const TERRABANE_EXTRACT_Z2_GIF_URL = '/assets/aistudio/terrabane_extract_z2_clean.webp';
export const TERRABANE_EXTRACT_Z2_RGBA_SHEET_URL = '/assets/aistudio/terrabane_extract_z2_rgba_sheet.webp';
export const TERRABANE_EXTRACT_Z2_SHEET_URL = '/assets/aistudio/terrabane_extract_z2_sheet.jpg';

export const TERRABANE_LVL3_LOCATION_BG_URL = '/assets/aistudio/terrabane_lvl3_location_bg.jpg';
export const TERRABANE_LVL4_LOCATION_BG_URL = '/assets/aistudio/terrabane_lvl4_location_bg.jpg';

export const MALAKOR_ATTACK_GIF_URL =
  '/assets/aistudio/malakor_field_attack_clean.webp';

export const MALAKOR_ATTACK_RGBA_SHEET_URL =
  '/assets/aistudio/malakor_field_attack_rgba_sheet.webp';

export const MALAKOR_ATTACK_SHEET_URL =
  '/assets/aistudio/malakor_field_attack_sheet.jpg';

export const TERRABANE_SUMMON_GIF_URL =
  '/assets/aistudio/terrabane_field_summon_clean.webp';

export const TERRABANE_SUMMON_RGBA_SHEET_URL =
  '/assets/aistudio/terrabane_field_summon_rgba_sheet.webp';

export const TERRABANE_SUMMON_SHEET_URL =
  '/assets/aistudio/terrabane_field_summon_sheet.jpg';

export const MALAKOR_SUMMON_GIF_URL =
  '/assets/aistudio/malakor_field_summon_clean.webp';

export const MALAKOR_SUMMON_RGBA_SHEET_URL =
  '/assets/aistudio/malakor_field_summon_rgba_sheet.webp';

export const MALAKOR_SUMMON_SHEET_URL =
  '/assets/aistudio/malakor_field_summon_sheet.jpg';

export const TERRABANE_ABILITY_DRAW_GIF_URL =
  '/assets/aistudio/terrabane_ability_draw_clean.webp';

export const TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL =
  '/assets/aistudio/terrabane_ability_draw_rgba_sheet.webp';

export const TERRABANE_ABILITY_DRAW_SHEET_URL =
  '/assets/aistudio/terrabane_ability_draw_sheet.jpg';

/** Legacy LVL 2 composite attack IDs (kept as deprecated constants; all resolve to Extract Z). */
export const TERRABANE_LVL2_MONOLITH_QUAKE_ID = 'terrabane-lvl2-monolith-quake' as const;
export const TERRABANE_LVL2_BASALT_CLEAVE_ID = 'terrabane-lvl2-basalt-cleave' as const;

export function isTerrabaneLvl2AttackId(
  id: CardAttackSequenceId | undefined | null
): boolean {
  return id === TERRABANE_LVL2_MONOLITH_QUAKE_ID || id === TERRABANE_LVL2_BASALT_CLEAVE_ID;
}

export const DEFAULT_CARD_ATTACK_SPEED = 1.0;
export const DEFAULT_CARD_ATTACK_SMOOTHNESS = 70;
export const DEFAULT_CARD_SUMMON_SMOOTHNESS = 88;
export const DEFAULT_CARD_ABILITY_SMOOTHNESS = 85;
export const MIN_CARD_ATTACK_SPEED = 0.25;
export const MAX_CARD_ATTACK_SPEED = 3.0;

export function clampAttackSpeed(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_CARD_ATTACK_SPEED;
  }
  return Math.round(Math.max(MIN_CARD_ATTACK_SPEED, Math.min(MAX_CARD_ATTACK_SPEED, value)) * 100) / 100;
}

export function clampAttackSmoothness(value: number | undefined | null): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_CARD_ATTACK_SMOOTHNESS;
  }
  return Math.round(Math.max(0, Math.min(100, value)));
}

export interface CardAttackStageMeta {
  stageNumber: 1 | 2 | 3 | 4 | 5 | 6;
  frameLabel: string;
  stageTitle: string;
  description: string;
  /** CSS background-size to isolate this frame from the 6-panel sheet. */
  bgSize: string;
  /** CSS background-position to center this frame from the 6-panel sheet. */
  bgPosition: string;
  /** CSS background-position in the clean 6x1 RGBA sprite strip (backgroundSize: 600% 100%). */
  rgbaStripPosition: string;
}

export interface CardAttackSequenceMeta {
  id: CardAttackSequenceId;
  label: string;
  subtitle: string;
  gifUrl: string | null;
  rgbaStripUrl: string | null;
  sheetUrl: string | null;
  durationMs: number;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: string;
  centerTopPct: string;
  stages: CardAttackStageMeta[];
}

export interface MalakorAttackExamplePreset {
  id: 'malakor-twin-maul' | 'malakor-hellfire-cleave' | 'malakor-forge-eruption';
  exampleNumber: 1 | 2 | 3;
  title: string;
  subtitle: string;
  badge: string;
  gifUrl: string;
  rgbaStripUrl: string;
  sheetUrl: string;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: number;
  centerTopPct: number;
  recommendedSpeed: number;
  recommendedSmoothness: number;
  slicerPreset: SheetSliceParams;
  stageTitles: [string, string, string, string, string, string];
}

export const MALAKOR_ATTACK_EXAMPLES: MalakorAttackExamplePreset[] = [
  {
    id: 'malakor-twin-maul',
    exampleNumber: 1,
    title: 'EXTRACT Z TWIN-MAUL CALDERA SLAM',
    subtitle: 'Extract Z: Malakor surges past the compact field frame with dual fiery mauls and shatters the terrain.',
    badge: 'EXTRACT Z · FIELD FRAME STRIKE',
    gifUrl: MALAKOR_ATTACK_GIF_URL,
    rgbaStripUrl: MALAKOR_ATTACK_RGBA_SHEET_URL,
    sheetUrl: MALAKOR_ATTACK_SHEET_URL,
    boxWidthPct: 161,
    boxHeightPct: 118,
    centerLeftPct: 50.0,
    centerTopPct: 50.5,
    recommendedSpeed: 1.0,
    recommendedSmoothness: 80,
    slicerPreset: {
      cols: 2,
      rows: 3,
      sheetTopPct: 0,
      sheetBottomPct: 0,
      sheetLeftPct: 0,
      sheetRightPct: 0,
      topTrimPct: 0,
      bottomTrimPct: 0,
      sideTrimPct: 2,
      autoCropBounds: true,
      cutout: {
        cutBlack: true,
        cutWhite: false,
        tolerance: 6,
        feather: 30,
        cleanupSpeckles: true,
      },
    },
    stageTitles: [
      'FORGE GUARD',
      'TWIN MAUL HOIST',
      'BLAZING ARC SWEEP',
      'CRACKED CALDERA IMPACT',
      'VOLCANIC GROUND SHATTER',
      'EMBER RECOVERY',
    ],
  },
  {
    id: 'malakor-hellfire-cleave',
    exampleNumber: 2,
    title: 'HELLFIRE METEOR CLEAVE',
    subtitle: 'Malakor leaps clear out of the frame wielding a blazing meteor orb hammer, cleaving downward in a fiery vortex.',
    badge: 'LEAPING METEOR ARC',
    gifUrl: '/assets/aistudio/malakor_hellfire_cleave_clean.webp',
    rgbaStripUrl: '/assets/aistudio/malakor_hellfire_cleave_rgba_sheet.webp',
    sheetUrl: '/assets/aistudio/malakor_hellfire_cleave_sheet.jpg',
    boxWidthPct: 205,
    boxHeightPct: 129,
    centerLeftPct: 52.7,
    centerTopPct: 35.8,
    recommendedSpeed: 1.05,
    recommendedSmoothness: 75,
    slicerPreset: {
      cols: 2,
      rows: 3,
      sheetTopPct: 4,
      sheetBottomPct: 4,
      sheetLeftPct: 2,
      sheetRightPct: 2,
      topTrimPct: 2,
      bottomTrimPct: 8,
      sideTrimPct: 2,
      autoCropBounds: true,
      cutout: {
        cutBlack: true,
        cutWhite: false,
        tolerance: 8,
        feather: 30,
        cleanupSpeckles: true,
      },
    },
    stageTitles: [
      'CALDERA READY',
      'LEAPING METEOR COIL',
      'FIERY CRESCENT CLEAVE',
      'MAGMA IMPACT BURST',
      'HELLFIRE SLASH VORTEX',
      'EMBER SPARK RECOVERY',
    ],
  },
  {
    id: 'malakor-forge-eruption',
    exampleNumber: 3,
    title: 'ABYSSAL FORGE ERUPTION',
    subtitle: 'Molten fractures split the border as twin magma pillars erupt around the kneeling forge juggernaut.',
    badge: 'LAVA PILLAR ERUPTION',
    gifUrl: '/assets/aistudio/malakor_forge_eruption_clean.webp',
    rgbaStripUrl: '/assets/aistudio/malakor_forge_eruption_rgba_sheet.webp',
    sheetUrl: '/assets/aistudio/malakor_forge_eruption_sheet.jpg',
    boxWidthPct: 170,
    boxHeightPct: 114,
    centerLeftPct: 53.1,
    centerTopPct: 43.3,
    recommendedSpeed: 0.95,
    recommendedSmoothness: 80,
    slicerPreset: {
      cols: 2,
      rows: 3,
      sheetTopPct: 8,
      sheetBottomPct: 4,
      sheetLeftPct: 2,
      sheetRightPct: 2,
      topTrimPct: 9,
      bottomTrimPct: 9,
      sideTrimPct: 4,
      autoCropBounds: true,
      cutout: {
        cutBlack: true,
        cutWhite: false,
        tolerance: 10,
        feather: 30,
        cleanupSpeckles: true,
      },
    },
    stageTitles: [
      'FORGE STANCE',
      'BORDER FRACTURE',
      'MOLTEN SWING BURST',
      'ANVIL HEAVY STRIKE',
      'LAVA PILLAR ERUPTION',
      'COOLING GUARD',
    ],
  },
];

export const TERRABANE_ATTACK_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'FRAME 1',
    stageTitle: 'INITIAL STANCE',
    description: 'Terrabane holds the basalt hammer in battle-ready guard inside the compact field frame.',
    bgSize: '200% 300%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'FRAME 2',
    stageTitle: 'HAMMER RAISE',
    description: 'He hoists the massive stone warhammer overhead as golden runes swirl.',
    bgSize: '200% 300%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'FRAME 3',
    stageTitle: 'POWERFUL SWING',
    description: 'A luminous golden arc sweeps forward breaking outside the card border in 3D.',
    bgSize: '200% 300%',
    bgPosition: '0% 50%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'FRAME 4',
    stageTitle: 'HEAVY STRIKE',
    description: 'The hammer slams into the ground beneath the card, shattering deep earth fissures.',
    bgSize: '200% 300%',
    bgPosition: '100% 50%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'FRAME 5',
    stageTitle: 'STONE SHOCKWAVE',
    description: 'Volcanic amber light and flying basalt shards erupt outward in an explosive radial shockwave.',
    bgSize: '200% 300%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'FRAME 6',
    stageTitle: 'RECOVERY STANCE',
    description: 'Dust settles as Terrabane returns cleanly locked inside the crisp compact field frame.',
    bgSize: '200% 300%',
    bgPosition: '100% 100%',
    rgbaStripPosition: '100% 0%',
  },
];

export const MALAKOR_ATTACK_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'FRAME 1',
    stageTitle: 'FORGE GUARD',
    description: 'Malakor holds both glowing heated magma mauls ready inside the crimson field frame.',
    bgSize: '200% 300%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'FRAME 2',
    stageTitle: 'TWIN MAUL HOIST',
    description: 'Both blazing forge hammers lift high overhead with showering embers.',
    bgSize: '200% 300%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'FRAME 3',
    stageTitle: 'BLAZING ARC SWEEP',
    description: 'A fiery crescent arc sweeps outside the card border as Malakor lunges in 3D.',
    bgSize: '200% 300%',
    bgPosition: '0% 50%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'FRAME 4',
    stageTitle: 'CRACKED CALDERA IMPACT',
    description: 'Dual blazing mauls slam into the volcanic floor, detonating glowing lava fissures.',
    bgSize: '200% 300%',
    bgPosition: '100% 50%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'FRAME 5',
    stageTitle: 'VOLCANIC GROUND SHATTER',
    description: 'Molten magma blast and fiery obsidian rock fragments erupt outward across the slot.',
    bgSize: '200% 300%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'FRAME 6',
    stageTitle: 'EMBER RECOVERY',
    description: 'Flames subside smoothly as Malakor settles back into his compact field guard.',
    bgSize: '200% 300%',
    bgPosition: '100% 100%',
    rgbaStripPosition: '100% 0%',
  },
];

export const TERRABANE_EXTRACT_Z1_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'FRAME 1',
    stageTitle: 'RUNIC STANCE',
    description: 'Terrabane holds his runic greataxe poised inside the static card frame.',
    bgSize: '200% 300%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'FRAME 2',
    stageTitle: 'ASCENDING LEAP',
    description: 'He springs far out of the static card as glowing amber runes orbit the blade.',
    bgSize: '200% 300%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'FRAME 3',
    stageTitle: 'EXTENDED CLEAVE',
    description: 'Mid-air lunge projects a luminous golden crescent arc well beyond the card border.',
    bgSize: '200% 300%',
    bgPosition: '0% 50%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'FRAME 4',
    stageTitle: 'OBSIDIAN SMASH',
    description: 'Overhead downward strike detonates an intense golden shockwave in front of the static card.',
    bgSize: '200% 300%',
    bgPosition: '100% 50%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'FRAME 5',
    stageTitle: 'SHATTER ERUPTION',
    description: 'Basalt fragments and fiery amber energy burst outward while the card stays anchored.',
    bgSize: '200% 300%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'FRAME 6',
    stageTitle: 'GUARD RETURN',
    description: 'Terrabane lands cleanly back into the unmoved static card frame.',
    bgSize: '200% 300%',
    bgPosition: '100% 100%',
    rgbaStripPosition: '100% 0%',
  },
];

export const TERRABANE_EXTRACT_Z2_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'FRAME 1',
    stageTitle: 'CRAG STANCE',
    description: 'Crag Titan Terrabane holds his molten greataxe ready inside the static card scene.',
    bgSize: '200% 300%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'FRAME 2',
    stageTitle: 'VOLCANIC LEAP',
    description: 'He vaults clean out of the static card location while magma runes swirl around the blade.',
    bgSize: '200% 300%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'FRAME 3',
    stageTitle: 'MOLTEN GREATAXE ARC',
    description: 'An overhead fiery crescent sweeps far past the card border in 3D space.',
    bgSize: '200% 300%',
    bgPosition: '0% 50%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'FRAME 4',
    stageTitle: 'CALDERA SMASH',
    description: 'Downward molten strike detonates a blazing impact in front of the static card frame.',
    bgSize: '200% 300%',
    bgPosition: '100% 50%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'FRAME 5',
    stageTitle: 'MAGMA SHOCKWAVE',
    description: 'Molten embers and volcanic basalt shards erupt outward while the background scene stays steady.',
    bgSize: '200% 300%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'FRAME 6',
    stageTitle: 'STILL GUARD RETURN',
    description: 'Terrabane drops cleanly back into the unmoved static card frame and location.',
    bgSize: '200% 300%',
    bgPosition: '100% 100%',
    rgbaStripPosition: '100% 0%',
  },
];

export const CARD_ATTACK_SEQUENCE_OPTIONS: CardAttackSequenceMeta[] = [
  {
    id: 'none',
    label: 'STANDARD LUNGE',
    subtitle: 'Uses the default card lunge & beam VFX only',
    gifUrl: null,
    rgbaStripUrl: null,
    sheetUrl: null,
    durationMs: 360,
    boxWidthPct: 100,
    boxHeightPct: 100,
    centerLeftPct: '50%',
    centerTopPct: '50%',
    stages: [],
  },
  {
    // LVL 1 Sheet XXV breakout (default for Terrabane LVL 1): character cutouts over the live card —
    // the frame never changes, the character exits in 3D and returns. Pure-black sheet +
    // transparent-trick extraction, lossless RGBA strip (60fps canvas) + animated WebP.
    id: TERRABANE_XXV_BREAKOUT_ID,
    label: 'TERRABANE LVL 1 · SHEET XXV BREAKOUT',
    subtitle: 'Default Sheet — Frame-Preserving 3D Character Exit & Return (Sheet XXV WebP)',
    gifUrl: TERRABANE_XXV_BREAKOUT_GIF_URL,
    rgbaStripUrl: TERRABANE_XXV_BREAKOUT_RGBA_SHEET_URL,
    sheetUrl: TERRABANE_XXV_BREAKOUT_SHEET_URL,
    durationMs: 1560,
    boxWidthPct: 215,
    boxHeightPct: 150,
    centerLeftPct: '50%',
    centerTopPct: '47%',
    stages: TERRABANE_ATTACK_STAGES,
  },
  {
    id: TERRABANE_EXTRACT_Z1_ID,
    label: 'EXTRACT Z1 · TERRABANE BREAKOUT STRIKE',
    subtitle: 'Extract Z1: Static Card (No Card Animation) · Extended Character Breakout (LVL 3)',
    gifUrl: TERRABANE_EXTRACT_Z1_GIF_URL,
    rgbaStripUrl: TERRABANE_EXTRACT_Z1_RGBA_SHEET_URL,
    sheetUrl: TERRABANE_EXTRACT_Z1_SHEET_URL,
    durationMs: 1560,
    boxWidthPct: 244,
    boxHeightPct: 178,
    centerLeftPct: '50%',
    centerTopPct: '40%',
    stages: TERRABANE_EXTRACT_Z1_STAGES,
  },
  {
    id: TERRABANE_EXTRACT_Z2_ID,
    label: 'EXTRACT Z2 · CHARACTER + LOCATION',
    subtitle: 'Extract Z2: Static Card + Toggleable Location Scene & Extended Character Breakout (LVL 4)',
    gifUrl: TERRABANE_EXTRACT_Z2_GIF_URL,
    rgbaStripUrl: TERRABANE_EXTRACT_Z2_RGBA_SHEET_URL,
    sheetUrl: TERRABANE_EXTRACT_Z2_SHEET_URL,
    durationMs: 1560,
    boxWidthPct: 246,
    boxHeightPct: 180,
    centerLeftPct: '50%',
    centerTopPct: '40%',
    stages: TERRABANE_EXTRACT_Z2_STAGES,
  },
  {
    id: 'terrabane-hammer-strike',
    label: 'EXTRACT Z TERRABANE HAMMER STRIKE',
    subtitle: 'Extract Z: 6-Stage 3D Frame-Breakout Stone Hammer Slam (LVL 1–6)',
    gifUrl: TERRABANE_ATTACK_GIF_URL,
    rgbaStripUrl: TERRABANE_ATTACK_RGBA_SHEET_URL,
    sheetUrl: TERRABANE_ATTACK_SHEET_URL,
    durationMs: 1520,
    boxWidthPct: 154,
    boxHeightPct: 114,
    centerLeftPct: '48.5%',
    centerTopPct: '51.5%',
    stages: TERRABANE_ATTACK_STAGES,
  },
  {
    id: 'malakor-caldera-strike',
    label: 'EXTRACT Z MALAKOR CALDERA STRIKE',
    subtitle: 'Extract Z: 6-Stage 3D Frame-Breakout Twin-Maul Volcanic Slam for Malakor LVL 1',
    gifUrl: MALAKOR_ATTACK_GIF_URL,
    rgbaStripUrl: MALAKOR_ATTACK_RGBA_SHEET_URL,
    sheetUrl: MALAKOR_ATTACK_SHEET_URL,
    durationMs: 1480,
    boxWidthPct: 161,
    boxHeightPct: 118,
    centerLeftPct: '50%',
    centerTopPct: '50.5%',
    stages: MALAKOR_ATTACK_STAGES,
  },
  {
    id: 'custom-movie-gif',
    label: 'CUSTOM EXTRACT Y WEBP',
    subtitle: 'Custom sheet-to-WebP 60fps animation built in Movie Studio',
    gifUrl: null,
    rgbaStripUrl: null,
    sheetUrl: null,
    durationMs: 1400,
    boxWidthPct: 145,
    boxHeightPct: 145,
    centerLeftPct: '50%',
    centerTopPct: '50%',
    stages: [],
  },
];

type ExtractAutoCardIdentity = {
  id?: string;
  artKey?: string;
  name?: string;
};

/**
 * Returns the character family when the card is an LVL 3 card (e.g. card id `card-ironclad-lvl3`,
 * artKey `ironclad-lvl3`, or name `IRONCLAD LVL 3`), otherwise null.
 */
export function extractAutoLvl3FamilyForCard(
  card: ExtractAutoCardIdentity | null | undefined
): string | null {
  if (!card) return null;
  const idMatch = card.id?.match(/^card-([a-z0-9]+)-lvl3$/i);
  if (idMatch) return idMatch[1].toLowerCase();
  const artMatch = card.artKey?.match(/^([a-z0-9]+)-lvl3$/i);
  if (artMatch) return artMatch[1].toLowerCase();
  const nameMatch = card.name?.trim().match(/^([a-z0-9]+)\s+lvl\s*3$/i);
  if (nameMatch) return nameMatch[1].toLowerCase();
  return null;
}

/** Generated Extract Auto LVL 3 strike assets for this card's family, if installed. */
export function resolveExtractAutoLvl3StrikeForCard(
  card: ExtractAutoCardIdentity | null | undefined
): ExtractAutoLvl3StrikeAsset | null {
  const family = extractAutoLvl3FamilyForCard(card);
  if (!family) return null;
  return EXTRACT_AUTO_LVL3_STRIKES[family] ?? null;
}

export interface ExtractAutoLvl3Z3HeroOverride {
  url: string;
  centerXPct: number;
  handXPct: number;
  handYPct: number;
}

/**
 * Per-family Extract Z3 full-body hero sprite for this LVL 3 card, if generated.
 * Returns null for cards outside the Extract Auto LVL3 registry (Terrabane falls back to
 * the global official hero sprite in extractZ3SuperSheet).
 */
export function resolveExtractAutoLvl3Z3HeroForCard(
  card: ExtractAutoCardIdentity | null | undefined
): ExtractAutoLvl3Z3HeroOverride | null {
  const asset = resolveExtractAutoLvl3StrikeForCard(card);
  if (!asset?.z3HeroUrl) return null;
  const centerXPct = asset.z3HeroCenterXPct;
  const handXPct = asset.z3HeroHandXPct;
  const handYPct = asset.z3HeroHandYPct;
  return {
    url: asset.z3HeroUrl,
    centerXPct:
      typeof centerXPct === 'number' && Number.isFinite(centerXPct) ? centerXPct : 0.5,
    handXPct: typeof handXPct === 'number' && Number.isFinite(handXPct) ? handXPct : 0.807,
    handYPct: typeof handYPct === 'number' && Number.isFinite(handYPct) ? handYPct : 0.386,
  };
}

export function defaultAttackSequenceForCard(
  card: (Pick<CardData, 'id'> & Partial<Pick<CardData, 'artKey' | 'name'>>) | null | undefined
): CardAttackSequenceId {
  if (!card) return 'none';
  if (
    card.id.startsWith('card-terrabane-') ||
    card.artKey?.startsWith('terrabane-') ||
    card.name?.toUpperCase().startsWith('TERRABANE')
  ) {
    if (card.id === 'card-terrabane-lvl1' || card.artKey === 'terrabane-lvl1') {
      return TERRABANE_XXV_BREAKOUT_ID;
    }
    if (
      card.id === 'card-terrabane-lvl3' ||
      card.artKey === 'terrabane-lvl3' ||
      card.name?.toUpperCase() === 'TERRABANE LVL 3'
    ) {
      return TERRABANE_EXTRACT_Z1_ID;
    }
    if (
      card.id === 'card-terrabane-lvl4' ||
      card.artKey === 'terrabane-lvl4' ||
      card.name?.toUpperCase() === 'TERRABANE LVL 4' ||
      card.id === 'card-terrabane-lvl6' ||
      card.artKey === 'terrabane-lvl6' ||
      card.name?.toUpperCase() === 'TERRABANE LVL 6'
    ) {
      return TERRABANE_EXTRACT_Z2_ID;
    }
    return 'terrabane-hammer-strike';
  }
  if (
    card.id === 'card-malakor-lvl1' ||
    card.artKey === 'malakor-lvl1' ||
    card.name?.toUpperCase() === 'MALAKOR LVL 1'
  ) {
    return 'malakor-caldera-strike';
  }
  if (resolveExtractAutoLvl3StrikeForCard(card)) {
    return TERRABANE_EXTRACT_Z1_ID;
  }
  return 'none';
}

export function resolveCardAttackSequenceId(
  card:
    | (Pick<CardData, 'id'> &
        Partial<
          Pick<CardData, 'artKey' | 'name' | 'attackSequence' | 'customAttackGifUrl' | 'customAttackStripUrl'>
        >)
    | null
    | undefined
): CardAttackSequenceId {
  if (!card) return 'none';
  if (card.attackSequence === 'custom-movie-gif') {
    return 'custom-movie-gif';
  }
  if (
    card.attackSequence === TERRABANE_LVL2_MONOLITH_QUAKE_ID ||
    card.attackSequence === TERRABANE_LVL2_BASALT_CLEAVE_ID ||
    card.attackSequence === 'terrabane-lvl2-fury-strike'
  ) {
    // Legacy non-Extract-Z LVL 2 composites resolve cleanly to Extract Z Hammer Strike.
    return 'terrabane-hammer-strike';
  }
  if (
    card.attackSequence === 'none' ||
    card.attackSequence === 'terrabane-hammer-strike' ||
    card.attackSequence === TERRABANE_EXTRACT_Z1_ID ||
    card.attackSequence === TERRABANE_EXTRACT_Z2_ID ||
    card.attackSequence === TERRABANE_XXV_BREAKOUT_ID ||
    card.attackSequence === 'malakor-caldera-strike'
  ) {
    return card.attackSequence;
  }
  if (card.customAttackGifUrl || card.customAttackStripUrl) {
    return 'custom-movie-gif';
  }
  return defaultAttackSequenceForCard(card);
}

type SequenceCardLike =
  | (Pick<CardData, 'id'> &
      Partial<
        Pick<
          CardData,
          | 'artKey'
          | 'name'
          | 'attackSequence'
          | 'summonSequence'
          | 'abilitySequence'
          | 'customAttackGifUrl'
          | 'customAttackStripUrl'
          | 'customSummonGifUrl'
          | 'customSummonStripUrl'
          | 'customAbilityGifUrl'
          | 'customAbilityStripUrl'
        >
      >)
  | null
  | undefined;

function sequenceCardLevel(card: NonNullable<SequenceCardLike>): number {
  const fromId = card.id.match(/lvl(\d+)/i)?.[1] ?? card.artKey?.match(/lvl(\d+)/i)?.[1];
  const fromName = card.name?.match(/LVL\s*(\d+)/i)?.[1];
  const parsed = Number(fromId ?? fromName ?? 1);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

function sequenceCardIs(card: NonNullable<SequenceCardLike>, base: string): boolean {
  return Boolean(
    card.id.startsWith(`card-${base}-`) ||
      card.artKey?.startsWith(`${base}-`) ||
      card.name?.toUpperCase().startsWith(base.toUpperCase())
  );
}

/**
 * Per-character Extract Z sequences: Terrabane LVL 1-6 get Extract Z Hammer Strike +
 * Sheet XXV Breakout; Malakor LVL 1 gets Caldera Strike. Legacy non-Extract-Z IDs
 * are excluded from the picker.
 */
export function attackSequenceIdsForCard(card: SequenceCardLike): CardAttackSequenceId[] {
  if (!card) return ['none'];
  const ids: CardAttackSequenceId[] = ['none'];
  if (sequenceCardIs(card, 'terrabane')) {
    ids.push(
      'terrabane-hammer-strike',
      TERRABANE_EXTRACT_Z1_ID,
      TERRABANE_EXTRACT_Z2_ID,
      TERRABANE_XXV_BREAKOUT_ID
    );
  }
  if (sequenceCardIs(card, 'malakor') && sequenceCardLevel(card) <= 1) {
    ids.push('malakor-caldera-strike');
  }
  if (
    resolveExtractAutoLvl3StrikeForCard(card) &&
    !ids.includes(TERRABANE_EXTRACT_Z1_ID)
  ) {
    ids.push(TERRABANE_EXTRACT_Z1_ID);
  }
  if (
    (card.customAttackGifUrl || card.customAttackStripUrl || card.attackSequence === 'custom-movie-gif') &&
    !ids.includes('custom-movie-gif')
  ) {
    ids.push('custom-movie-gif');
  }
  if (
    card.attackSequence &&
    !isTerrabaneLvl2AttackId(card.attackSequence) &&
    card.attackSequence !== 'terrabane-lvl2-fury-strike' &&
    !ids.includes(card.attackSequence)
  ) {
    ids.push(card.attackSequence);
  }
  return ids;
}

export function summonSequenceIdsForCard(card: SequenceCardLike): CardSummonSequenceId[] {
  if (!card) return ['none'];
  const ids: CardSummonSequenceId[] = ['none'];
  if (sequenceCardIs(card, 'terrabane')) ids.push('terrabane-summon-rise');
  if (sequenceCardIs(card, 'malakor') && sequenceCardLevel(card) <= 1) ids.push('malakor-summon-erupt');
  if (
    (card.customSummonGifUrl || card.customSummonStripUrl || card.summonSequence === 'custom-movie-summon') &&
    !ids.includes('custom-movie-summon')
  ) {
    ids.push('custom-movie-summon');
  }
  if (card.summonSequence && !ids.includes(card.summonSequence)) ids.push(card.summonSequence);
  return ids;
}

export function abilitySequenceIdsForCard(card: SequenceCardLike): CardAbilitySequenceId[] {
  if (!card) return ['none'];
  if ((card as Partial<CardData>).cardType === 'spell') {
    const spellIds: CardAbilitySequenceId[] = ['spell-scroll-unroll', 'none'];
    if (
      card.customAbilityGifUrl ||
      card.customAbilityStripUrl ||
      card.abilitySequence === 'custom-movie-ability'
    ) {
      spellIds.push('custom-movie-ability');
    }
    if (card.abilitySequence && !spellIds.includes(card.abilitySequence)) {
      spellIds.push(card.abilitySequence);
    }
    return spellIds;
  }
  const ids: CardAbilitySequenceId[] = ['none'];
  if (sequenceCardIs(card, 'terrabane')) ids.push('terrabane-ability-draw');
  if (
    (card.customAbilityGifUrl || card.customAbilityStripUrl || card.abilitySequence === 'custom-movie-ability') &&
    !ids.includes('custom-movie-ability')
  ) {
    ids.push('custom-movie-ability');
  }
  if (card.abilitySequence && !ids.includes(card.abilitySequence)) ids.push(card.abilitySequence);
  return ids;
}

export function attackSequenceOptionsForCard(card: SequenceCardLike): CardAttackSequenceMeta[] {
  const allowed = new Set<CardAttackSequenceId>(attackSequenceIdsForCard(card));
  const autoStrike = card ? resolveExtractAutoLvl3StrikeForCard(card) : null;
  return CARD_ATTACK_SEQUENCE_OPTIONS.filter((opt) => allowed.has(opt.id)).map((opt) =>
    autoStrike && card && opt.id === TERRABANE_EXTRACT_Z1_ID && !sequenceCardIs(card, 'terrabane')
      ? {
          ...opt,
          label: `EXTRACT Z1 · ${autoStrike.name.toUpperCase()} BREAKOUT STRIKE`,
        }
      : opt
  );
}

export function summonSequenceOptionsForCard(card: SequenceCardLike): CardSummonSequenceMeta[] {
  const allowed = new Set<CardSummonSequenceId>(summonSequenceIdsForCard(card));
  return CARD_SUMMON_SEQUENCE_OPTIONS.filter((opt) => allowed.has(opt.id));
}

export function abilitySequenceOptionsForCard(card: SequenceCardLike): CardAbilitySequenceMeta[] {
  const allowed = new Set<CardAbilitySequenceId>(abilitySequenceIdsForCard(card));
  return CARD_ABILITY_SEQUENCE_OPTIONS.filter((opt) => allowed.has(opt.id));
}

export function cardAttackSequenceSpec(
  sequenceId: CardAttackSequenceId | undefined
): CardAttackSequenceMeta {
  // Legacy non-Extract-Z LVL 2 attack IDs alias to Extract Z Hammer Strike so saved cards/presets keep rendering.
  const aliasedId =
    sequenceId === TERRABANE_LVL2_MONOLITH_QUAKE_ID ||
    sequenceId === TERRABANE_LVL2_BASALT_CLEAVE_ID ||
    sequenceId === 'terrabane-lvl2-fury-strike'
      ? 'terrabane-hammer-strike'
      : sequenceId;
  return (
    CARD_ATTACK_SEQUENCE_OPTIONS.find((opt) => opt.id === aliasedId) ??
    CARD_ATTACK_SEQUENCE_OPTIONS[0]
  );
}

export interface CardAttackPlaybackSpec {
  sequenceId: CardAttackSequenceId;
  speed: number;
  smoothness: number;
  durationMs: number;
  lungeDurationMs: number;
  lungeEasing: string;
  stripUrl: string | null;
  frameCount: number;
  gifUrl: string | null;
  replacesStaticCard: boolean;
  /** When true, the static card container stays completely still (no lunge/tilt/scale) while only the character animates out. */
  keepCardStatic: boolean;
  /** When true, hide only the inner static portrait inside the card frame so the character overlay exits cleanly without duplication. */
  hideArtworkOnBreakout: boolean;
  /** When true alongside hideArtworkOnBreakout, shows the character-removed empty location backdrop inside the static card frame. */
  showBreakoutLocation: boolean;
  /** Character-removed scene location backdrop URL for Extract Z1 / Z2. */
  locationBgUrl: string | null;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: string;
  centerTopPct: string;
}

export function resolveBreakoutLocationBgUrl(
  card:
    | (Pick<CardData, 'id'> &
        Partial<Pick<CardData, 'artKey' | 'name' | 'attackBreakoutShowLocation'>>)
    | null
    | undefined,
  sequenceId: CardAttackSequenceId
): string | null {
  const isExtendedStatic =
    sequenceId === TERRABANE_EXTRACT_Z1_ID || sequenceId === TERRABANE_EXTRACT_Z2_ID;
  if (!isExtendedStatic && card?.attackBreakoutShowLocation !== true) {
    return null;
  }
  if (
    card?.artKey === 'terrabane-lvl4' ||
    card?.id === 'card-terrabane-lvl4' ||
    card?.name?.toUpperCase() === 'TERRABANE LVL 4'
  ) {
    return TERRABANE_LVL4_LOCATION_BG_URL;
  }
  if (
    card?.artKey === 'terrabane-lvl3' ||
    card?.id === 'card-terrabane-lvl3' ||
    card?.name?.toUpperCase() === 'TERRABANE LVL 3'
  ) {
    return TERRABANE_LVL3_LOCATION_BG_URL;
  }
  if (
    card?.id?.startsWith('card-terrabane-') ||
    card?.artKey?.startsWith('terrabane-') ||
    card?.name?.toUpperCase().startsWith('TERRABANE')
  ) {
    return sequenceId === TERRABANE_EXTRACT_Z1_ID
      ? TERRABANE_LVL3_LOCATION_BG_URL
      : TERRABANE_LVL4_LOCATION_BG_URL;
  }
  // Per-family Extract Z2 empty location scene generated for this LVL 3 character.
  const autoLvl3Location = resolveExtractAutoLvl3StrikeForCard(card)?.locationBgUrl;
  if (autoLvl3Location) {
    return autoLvl3Location;
  }
  return isExtendedStatic ? TERRABANE_LVL4_LOCATION_BG_URL : BUNDLED_ART_URLS.arenaBg;
}

export function resolveCardAttackPlayback(
  card:
    | (Pick<CardData, 'id'> &
        Partial<
          Pick<
            CardData,
            | 'artKey'
            | 'name'
            | 'attackSequence'
            | 'attackSpeed'
            | 'attackSmoothness'
            | 'attackBreakoutShowLocation'
            | 'customAttackGifUrl'
            | 'customAttackStripUrl'
            | 'customAttackFrameCount'
            | 'customAttackReplacesCard'
            | 'customAttackBoxWidthPct'
            | 'customAttackBoxHeightPct'
            | 'customAttackCenterLeftPct'
            | 'customAttackCenterTopPct'
          >
        >)
    | null
    | undefined
): CardAttackPlaybackSpec {
  const sequenceId = resolveCardAttackSequenceId(card);
  const speed = clampAttackSpeed(card?.attackSpeed);
  const smoothness = clampAttackSmoothness(card?.attackSmoothness);

  // Smoothness adjusts CSS lunge easing from snappy linear-out (0%) to buttery ease-in-out (100%)
  const lungeEasing =
    smoothness >= 75
      ? 'cubic-bezier(0.22, 1, 0.36, 1)'
      : smoothness >= 35
        ? 'cubic-bezier(0.16, 1, 0.3, 1)'
        : 'steps(6, end)';

  const lungeDurationMs = Math.max(120, Math.round(360 / speed));

  if (
    sequenceId === 'terrabane-hammer-strike' ||
    sequenceId === TERRABANE_EXTRACT_Z1_ID ||
    sequenceId === TERRABANE_EXTRACT_Z2_ID ||
    sequenceId === TERRABANE_XXV_BREAKOUT_ID ||
    sequenceId === 'malakor-caldera-strike'
  ) {
    const seqSpec = cardAttackSequenceSpec(sequenceId);
    const durationMs = Math.max(420, Math.round(seqSpec.durationMs / speed));
    const autoLvl3Asset =
      sequenceId === TERRABANE_EXTRACT_Z1_ID
        ? resolveExtractAutoLvl3StrikeForCard(card)
        : null;
    const isExtendedStaticBreakout =
      sequenceId === TERRABANE_EXTRACT_Z1_ID || sequenceId === TERRABANE_EXTRACT_Z2_ID;
    const isBreakoutOverlay =
      sequenceId === TERRABANE_XXV_BREAKOUT_ID || isExtendedStaticBreakout;
    // LVL 3 Extract Auto characters default their Z2 location backdrop ON once the
    // per-family empty location scene exists (Terrabane LVL 3 stays opt-in).
    const defaultShowLocation =
      sequenceId === TERRABANE_EXTRACT_Z2_ID || Boolean(autoLvl3Asset?.locationBgUrl);
    const showBreakoutLocation = isExtendedStaticBreakout
      ? typeof card?.attackBreakoutShowLocation === 'boolean'
        ? card.attackBreakoutShowLocation
        : defaultShowLocation
      : card?.attackBreakoutShowLocation === true;
    return {
      sequenceId,
      speed,
      smoothness,
      durationMs,
      lungeDurationMs: durationMs,
      lungeEasing,
      stripUrl: autoLvl3Asset?.stripUrl ?? seqSpec.rgbaStripUrl,
      frameCount: autoLvl3Asset ? 6 : Math.max(1, seqSpec.stages.length || 6),
      gifUrl: autoLvl3Asset?.gifUrl ?? seqSpec.gifUrl,
      // Sheet XXV, Extract Z1, & Extract Z2 keep the live static card frame visible and animate only the character cutout.
      replacesStaticCard: !isBreakoutOverlay,
      // Extract Z1 & Z2 always keep the static card completely un-animated (no lunge/tilt) while the character leaps far out.
      keepCardStatic: isExtendedStaticBreakout,
      hideArtworkOnBreakout: isBreakoutOverlay,
      showBreakoutLocation,
      locationBgUrl:
        isExtendedStaticBreakout || showBreakoutLocation
          ? resolveBreakoutLocationBgUrl(card, sequenceId)
          : null,
      boxWidthPct: seqSpec.boxWidthPct,
      boxHeightPct: seqSpec.boxHeightPct,
      centerLeftPct: seqSpec.centerLeftPct,
      centerTopPct: seqSpec.centerTopPct,
    };
  }

  if (sequenceId === 'custom-movie-gif' && (card?.customAttackStripUrl || card?.customAttackGifUrl)) {
    const frameCount = Math.max(1, Math.min(32, Math.round(card?.customAttackFrameCount ?? 6)));
    const baseMs = Math.max(600, frameCount * 220);
    const durationMs = Math.max(360, Math.round(baseMs / speed));
    const showBreakoutLocation = card?.attackBreakoutShowLocation === true;
    return {
      sequenceId,
      speed,
      smoothness,
      durationMs,
      lungeDurationMs: durationMs,
      lungeEasing,
      stripUrl: card?.customAttackStripUrl ?? null,
      frameCount,
      gifUrl: card?.customAttackGifUrl ?? null,
      replacesStaticCard: Boolean(card?.customAttackReplacesCard),
      keepCardStatic: false,
      hideArtworkOnBreakout: false,
      showBreakoutLocation,
      locationBgUrl: showBreakoutLocation ? resolveBreakoutLocationBgUrl(card, sequenceId) : null,
      boxWidthPct: Math.round(card?.customAttackBoxWidthPct ?? 145),
      boxHeightPct: Math.round(card?.customAttackBoxHeightPct ?? 145),
      centerLeftPct: `${card?.customAttackCenterLeftPct ?? 50}%`,
      centerTopPct: `${card?.customAttackCenterTopPct ?? 50}%`,
    };
  }

  const showBreakoutLocation = card?.attackBreakoutShowLocation === true;
  return {
    sequenceId: 'none',
    speed,
    smoothness,
    durationMs: lungeDurationMs,
    lungeDurationMs,
    lungeEasing,
    stripUrl: null,
    frameCount: 0,
    gifUrl: null,
    replacesStaticCard: false,
    keepCardStatic: false,
    hideArtworkOnBreakout: false,
    showBreakoutLocation,
    locationBgUrl: showBreakoutLocation ? resolveBreakoutLocationBgUrl(card, 'none') : null,
    boxWidthPct: 100,
    boxHeightPct: 100,
    centerLeftPct: '50%',
    centerTopPct: '50%',
  };
}

// ================= EXTRACT Y SUMMONING-INTO-THE-FIELD SEQUENCES =================

export interface CardSummonSequenceMeta {
  id: CardSummonSequenceId;
  label: string;
  subtitle: string;
  gifUrl: string | null;
  rgbaStripUrl: string | null;
  sheetUrl: string | null;
  durationMs: number;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: string;
  centerTopPct: string;
  stages: CardAttackStageMeta[];
}

export interface ExtractYSummonExamplePreset {
  id: 'terrabane-summon-rise' | 'malakor-summon-erupt';
  characterKey: 'terrabane' | 'malakor';
  title: string;
  subtitle: string;
  badge: string;
  gifUrl: string;
  rgbaStripUrl: string;
  sheetUrl: string;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: number;
  centerTopPct: number;
  recommendedSpeed: number;
  recommendedSmoothness: number;
  slicerPreset: SheetSliceParams;
  stageTitles: [string, string, string, string, string, string];
}

export const TERRABANE_SUMMON_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'STAGE 1',
    stageTitle: 'RUNIC EARTH VORTEX',
    description: 'An amber runic vortex fissures open directly on the battlefield slot.',
    bgSize: '200% 300%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'STAGE 2',
    stageTitle: 'MONOLITH RUNE PILLAR',
    description: 'Golden runes and levitating basalt shards rise to outline the stone card frame.',
    bgSize: '200% 300%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'STAGE 3',
    stageTitle: 'AMBER DUST MATERIALIZATION',
    description: 'Terrabane and his mossy plate armor condense inside the swirling dust cyclone.',
    bgSize: '200% 300%',
    bgPosition: '0% 50%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'STAGE 4',
    stageTitle: 'RUNIC RIBBON SURGE',
    description: 'Radiant runic ribbons and basalt splinters burst past the border as he arrives.',
    bgSize: '200% 300%',
    bgPosition: '100% 50%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'STAGE 5',
    stageTitle: 'STONE SLAM SHOCKWAVE',
    description: 'A radial golden earth shockwave locks the full card cleanly onto the battlefield.',
    bgSize: '200% 300%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'STAGE 6',
    stageTitle: 'SETTLED BATTLE STANCE',
    description: 'Dust clears cleanly as Terrabane stands ready in crisp HD card alignment.',
    bgSize: '200% 300%',
    bgPosition: '100% 100%',
    rgbaStripPosition: '100% 0%',
  },
];

export const MALAKOR_SUMMON_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'STAGE 1',
    stageTitle: 'CALDERA RIFT OPENING',
    description: 'A glowing volcanic magma vortex cracks open beneath the summoning slot.',
    bgSize: '200% 300%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'STAGE 2',
    stageTitle: 'HELLFIRE PILLAR FORGE',
    description: 'Blazing magma fire and obsidian chunks erupt upward to forge the crimson frame.',
    bgSize: '200% 300%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'STAGE 3',
    stageTitle: 'MAGMA RING CRYSTALLIZATION',
    description: 'Malakor LVL 1 emerges inside an orbiting ring of molten caldera fire.',
    bgSize: '200% 300%',
    bgPosition: '0% 50%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'STAGE 4',
    stageTitle: 'TWIN-MAUL EMERGENCE',
    description: 'The iron-helmed juggernaut breaks out of the card border wielding twin hammers.',
    bgSize: '200% 300%',
    bgPosition: '100% 50%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'STAGE 5',
    stageTitle: 'VOLCANIC LANDING BLAST',
    description: 'Twin mauls slam the battlefield floor, blasting molten rock shards outward.',
    bgSize: '200% 300%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'STAGE 6',
    stageTitle: 'FORGE GUARD LOCKED',
    description: 'Embers settle cleanly into the crisp static Malakor LVL 1 card frame.',
    bgSize: '200% 300%',
    bgPosition: '100% 100%',
    rgbaStripPosition: '100% 0%',
  },
];

export const CARD_SUMMON_SEQUENCE_OPTIONS: CardSummonSequenceMeta[] = [
  {
    id: 'none',
    label: 'STANDARD PORTAL',
    subtitle: 'Uses the default battlefield portal beams & slam',
    gifUrl: null,
    rgbaStripUrl: null,
    sheetUrl: null,
    durationMs: 700,
    boxWidthPct: 100,
    boxHeightPct: 100,
    centerLeftPct: '50%',
    centerTopPct: '50%',
    stages: [],
  },
  {
    id: 'terrabane-summon-rise',
    label: 'TERRABANE EARTH VORTEX',
    subtitle: 'HD 60fps 6-Stage Extract Y Earth Vortex & Monolith Summon',
    gifUrl: TERRABANE_SUMMON_GIF_URL,
    rgbaStripUrl: TERRABANE_SUMMON_RGBA_SHEET_URL,
    sheetUrl: TERRABANE_SUMMON_SHEET_URL,
    durationMs: 1620,
    boxWidthPct: 154,
    boxHeightPct: 114,
    centerLeftPct: '45.9%',
    centerTopPct: '52.1%',
    stages: TERRABANE_SUMMON_STAGES,
  },
  {
    id: 'malakor-summon-erupt',
    label: 'MALAKOR CALDERA ERUPTION',
    subtitle: 'HD 60fps 6-Stage Extract Y Molten Caldera Portal Summon',
    gifUrl: MALAKOR_SUMMON_GIF_URL,
    rgbaStripUrl: MALAKOR_SUMMON_RGBA_SHEET_URL,
    sheetUrl: MALAKOR_SUMMON_SHEET_URL,
    durationMs: 1620,
    boxWidthPct: 161,
    boxHeightPct: 118,
    centerLeftPct: '47.8%',
    centerTopPct: '51.2%',
    stages: MALAKOR_SUMMON_STAGES,
  },
  {
    id: 'custom-movie-summon',
    label: 'CUSTOM EXTRACT Y SUMMON WEBP',
    subtitle: 'Custom HD sheet-to-WebP summon built in Movie Studio',
    gifUrl: null,
    rgbaStripUrl: null,
    sheetUrl: null,
    durationMs: 1560,
    boxWidthPct: 190,
    boxHeightPct: 145,
    centerLeftPct: '50%',
    centerTopPct: '48%',
    stages: [],
  },
];

export const SUMMON_EXTRACT_Y_PRESETS: ExtractYSummonExamplePreset[] = [
  {
    id: 'malakor-summon-erupt',
    characterKey: 'malakor',
    title: 'MALAKOR CALDERA PORTAL SUMMON',
    subtitle:
      'HD 60fps volcanic rift opening, hellfire frame forging, molten ring materialization & twin-maul arrival onto the board.',
    badge: 'HD VIDEO SUMMON · MALAKOR V1',
    gifUrl: MALAKOR_SUMMON_GIF_URL,
    rgbaStripUrl: MALAKOR_SUMMON_RGBA_SHEET_URL,
    sheetUrl: MALAKOR_SUMMON_SHEET_URL,
    boxWidthPct: 161,
    boxHeightPct: 118,
    centerLeftPct: 47.8,
    centerTopPct: 51.2,
    recommendedSpeed: 1.0,
    recommendedSmoothness: 88,
    slicerPreset: {
      cols: 2,
      rows: 3,
      maxFrameDim: 480,
      sheetTopPct: 0,
      sheetBottomPct: 0,
      sheetLeftPct: 0,
      sheetRightPct: 0,
      topTrimPct: 0,
      bottomTrimPct: 0,
      sideTrimPct: 0,
      autoCropBounds: true,
      cutout: {
        cutBlack: true,
        cutWhite: false,
        tolerance: 18,
        feather: 55,
        cleanupSpeckles: true,
      },
    },
    stageTitles: [
      'CALDERA RIFT OPENING',
      'HELLFIRE PILLAR FORGE',
      'MAGMA RING CRYSTALLIZATION',
      'TWIN-MAUL EMERGENCE',
      'VOLCANIC LANDING BLAST',
      'FORGE GUARD LOCKED',
    ],
  },
  {
    id: 'terrabane-summon-rise',
    characterKey: 'terrabane',
    title: 'TERRABANE EARTH VORTEX SUMMON',
    subtitle:
      'HD 60fps golden runic earth fissure, rising basalt monolith pillar, sandstorm condensation & shockwave arrival.',
    badge: 'HD VIDEO SUMMON · TERRABANE',
    gifUrl: TERRABANE_SUMMON_GIF_URL,
    rgbaStripUrl: TERRABANE_SUMMON_RGBA_SHEET_URL,
    sheetUrl: TERRABANE_SUMMON_SHEET_URL,
    boxWidthPct: 154,
    boxHeightPct: 114,
    centerLeftPct: 45.9,
    centerTopPct: 52.1,
    recommendedSpeed: 1.0,
    recommendedSmoothness: 88,
    slicerPreset: {
      cols: 2,
      rows: 3,
      maxFrameDim: 480,
      sheetTopPct: 0,
      sheetBottomPct: 0,
      sheetLeftPct: 0,
      sheetRightPct: 0,
      topTrimPct: 0,
      bottomTrimPct: 0,
      sideTrimPct: 0,
      autoCropBounds: true,
      cutout: {
        cutBlack: true,
        cutWhite: false,
        tolerance: 18,
        feather: 55,
        cleanupSpeckles: true,
      },
    },
    stageTitles: [
      'RUNIC EARTH VORTEX',
      'MONOLITH RUNE PILLAR',
      'AMBER DUST MATERIALIZATION',
      'RUNIC RIBBON SURGE',
      'STONE SLAM SHOCKWAVE',
      'SETTLED BATTLE STANCE',
    ],
  },
];

export function defaultSummonSequenceForCard(
  card: (Pick<CardData, 'id'> & Partial<Pick<CardData, 'artKey' | 'name'>>) | null | undefined
): CardSummonSequenceId {
  if (!card) return 'none';
  if (
    card.id.startsWith('card-terrabane-') ||
    card.artKey?.startsWith('terrabane-') ||
    card.name?.toUpperCase().startsWith('TERRABANE')
  ) {
    return 'terrabane-summon-rise';
  }
  if (
    card.id === 'card-malakor-lvl1' ||
    card.artKey === 'malakor-lvl1' ||
    card.name?.toUpperCase() === 'MALAKOR LVL 1'
  ) {
    return 'malakor-summon-erupt';
  }
  return 'none';
}

export function resolveCardSummonSequenceId(
  card:
    | (Pick<CardData, 'id'> &
        Partial<
          Pick<CardData, 'artKey' | 'name' | 'summonSequence' | 'customSummonGifUrl' | 'customSummonStripUrl'>
        >)
    | null
    | undefined
): CardSummonSequenceId {
  if (!card) return 'none';
  if (card.summonSequence === 'custom-movie-summon') {
    return 'custom-movie-summon';
  }
  if (
    card.summonSequence === 'none' ||
    card.summonSequence === 'terrabane-summon-rise' ||
    card.summonSequence === 'malakor-summon-erupt'
  ) {
    return card.summonSequence;
  }
  if (card.customSummonGifUrl || card.customSummonStripUrl) {
    return 'custom-movie-summon';
  }
  return defaultSummonSequenceForCard(card);
}

export function cardSummonSequenceSpec(
  sequenceId: CardSummonSequenceId | undefined
): CardSummonSequenceMeta {
  return (
    CARD_SUMMON_SEQUENCE_OPTIONS.find((opt) => opt.id === sequenceId) ??
    CARD_SUMMON_SEQUENCE_OPTIONS[0]
  );
}

export interface CardSummonPlaybackSpec {
  sequenceId: CardSummonSequenceId;
  speed: number;
  smoothness: number;
  durationMs: number;
  stripUrl: string | null;
  frameCount: number;
  gifUrl: string | null;
  replacesStaticCard: boolean;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: string;
  centerTopPct: string;
}

export function resolveCardSummonPlayback(
  card:
    | (Pick<CardData, 'id'> &
        Partial<
          Pick<
            CardData,
            | 'artKey'
            | 'name'
            | 'summonSequence'
            | 'summonSpeed'
            | 'summonSmoothness'
            | 'customSummonGifUrl'
            | 'customSummonStripUrl'
            | 'customSummonFrameCount'
            | 'customSummonReplacesCard'
            | 'customSummonBoxWidthPct'
            | 'customSummonBoxHeightPct'
            | 'customSummonCenterLeftPct'
            | 'customSummonCenterTopPct'
          >
        >)
    | null
    | undefined
): CardSummonPlaybackSpec {
  const sequenceId = resolveCardSummonSequenceId(card);
  const speed = clampAttackSpeed(card?.summonSpeed);
  const smoothness = clampAttackSmoothness(
    card?.summonSmoothness ?? DEFAULT_CARD_SUMMON_SMOOTHNESS
  );

  if (sequenceId === 'terrabane-summon-rise' || sequenceId === 'malakor-summon-erupt') {
    const seqSpec = cardSummonSequenceSpec(sequenceId);
    const durationMs = Math.max(480, Math.round(seqSpec.durationMs / speed));
    return {
      sequenceId,
      speed,
      smoothness,
      durationMs,
      stripUrl: seqSpec.rgbaStripUrl,
      frameCount: Math.max(1, seqSpec.stages.length || 6),
      gifUrl: seqSpec.gifUrl,
      replacesStaticCard: true,
      boxWidthPct: seqSpec.boxWidthPct,
      boxHeightPct: seqSpec.boxHeightPct,
      centerLeftPct: seqSpec.centerLeftPct,
      centerTopPct: seqSpec.centerTopPct,
    };
  }

  if (sequenceId === 'custom-movie-summon' && (card?.customSummonStripUrl || card?.customSummonGifUrl)) {
    const frameCount = Math.max(1, Math.min(32, Math.round(card?.customSummonFrameCount ?? 6)));
    const baseMs = Math.max(700, frameCount * 240);
    const durationMs = Math.max(420, Math.round(baseMs / speed));
    return {
      sequenceId,
      speed,
      smoothness,
      durationMs,
      stripUrl: card?.customSummonStripUrl ?? null,
      frameCount,
      gifUrl: card?.customSummonGifUrl ?? null,
      replacesStaticCard: card?.customSummonReplacesCard ?? true,
      boxWidthPct: Math.round(card?.customSummonBoxWidthPct ?? 219),
      boxHeightPct: Math.round(card?.customSummonBoxHeightPct ?? 146),
      centerLeftPct: `${card?.customSummonCenterLeftPct ?? 57.5}%`,
      centerTopPct: `${card?.customSummonCenterTopPct ?? 43.6}%`,
    };
  }

  return {
    sequenceId: 'none',
    speed,
    smoothness,
    durationMs: 700,
    stripUrl: null,
    frameCount: 0,
    gifUrl: null,
    replacesStaticCard: false,
    boxWidthPct: 100,
    boxHeightPct: 100,
    centerLeftPct: '50%',
    centerTopPct: '50%',
  };
}

// ================= EXTRACT Y ABILITY ACTIVATION SEQUENCES =================

export interface CardAbilitySequenceMeta {
  id: CardAbilitySequenceId;
  label: string;
  subtitle: string;
  gifUrl: string | null;
  rgbaStripUrl: string | null;
  sheetUrl: string | null;
  durationMs: number;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: string;
  centerTopPct: string;
  stages: CardAttackStageMeta[];
}

export interface ExtractYAbilityExamplePreset {
  id: 'terrabane-ability-draw';
  characterKey: 'terrabane';
  title: string;
  subtitle: string;
  badge: string;
  gifUrl: string;
  rgbaStripUrl: string;
  sheetUrl: string;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: number;
  centerTopPct: number;
  recommendedSpeed: number;
  recommendedSmoothness: number;
  slicerPreset: SheetSliceParams;
  stageTitles: [string, string, string, string, string, string];
}

export const TERRABANE_ABILITY_DRAW_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'STAGE 1',
    stageTitle: 'ARCHIVE GUARD',
    description: 'Terrabane holds his basalt hammer steady as golden draw energy wakes.',
    bgSize: '200% 300%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'STAGE 2',
    stageTitle: 'RUNIC ARCHIVE CHANNEL',
    description: 'Amber and cyan conjuration runes ignite in front of the card frame.',
    bgSize: '200% 300%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'STAGE 3',
    stageTitle: 'FLOATING CARD MANIFEST',
    description: 'A glowing golden card materializes beside Terrabane outside the border.',
    bgSize: '200% 300%',
    bgPosition: '0% 50%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'STAGE 4',
    stageTitle: 'ARCANE HAND DRAW',
    description: 'Radiant ribbons arc upward as Terrabane pulls the drawn card into hand.',
    bgSize: '200% 300%',
    bgPosition: '100% 50%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'STAGE 5',
    stageTitle: 'ASTRAL CONJURE SURGE',
    description: 'Runic sparks burst around the frame while locking the drawn card.',
    bgSize: '200% 300%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'STAGE 6',
    stageTitle: 'GUARD RECOVERY',
    description: 'Sparks subside cleanly back into Terrabane’s resting battle frame.',
    bgSize: '200% 300%',
    bgPosition: '100% 100%',
    rgbaStripPosition: '100% 0%',
  },
];

export const SPELL_SCROLL_UNROLL_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'STAGE 1',
    stageTitle: 'SEALED SCROLL',
    description: 'Chained scroll sealed shut, revealing full spell artwork.',
    bgSize: '300% 200%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'STAGE 2',
    stageTitle: 'UNROLL 35%',
    description: 'Aged parchment unrolls smoothly from the top bronze cylinder.',
    bgSize: '300% 200%',
    bgPosition: '50% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'STAGE 3',
    stageTitle: 'UNROLL 65%',
    description: 'Incantation copy emerges cleanly down the parchment face.',
    bgSize: '300% 200%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'STAGE 4',
    stageTitle: 'FULL PARCHMENT',
    description: 'Parchment locks completely open against the lower rod to unleash the spell.',
    bgSize: '300% 200%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'STAGE 5',
    stageTitle: 'ROLLBACK RECOVERY',
    description: 'Bottom roller ascends smoothly as arcane energy channels to targets.',
    bgSize: '300% 200%',
    bgPosition: '50% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'STAGE 6',
    stageTitle: 'CAST DISSIPATE',
    description: 'Scroll seals shut as spell impact erupts across the arena.',
    bgSize: '300% 200%',
    bgPosition: '100% 100%',
    rgbaStripPosition: '100% 0%',
  },
];

export const CARD_ABILITY_SEQUENCE_OPTIONS: CardAbilitySequenceMeta[] = [
  {
    id: 'none',
    label: 'STANDARD CAST (VFX ONLY)',
    subtitle: 'Triggers the spell or ability directly with battlefield impact VFX',
    gifUrl: null,
    rgbaStripUrl: null,
    sheetUrl: null,
    durationMs: 650,
    boxWidthPct: 100,
    boxHeightPct: 100,
    centerLeftPct: '50%',
    centerTopPct: '50%',
    stages: [],
  },
  {
    id: 'spell-scroll-unroll',
    label: 'CHAINED SCROLL UNROLL (6-FRAME SHEET)',
    subtitle: 'Cloned 6-Frame Chained Scroll Unroll & Cast Sequence (60fps RGBA Strip)',
    gifUrl: null,
    rgbaStripUrl: BUNDLED_ART_URLS.spellScrollUnrollStrip,
    sheetUrl: BUNDLED_ART_URLS.soulReapingSheet,
    durationMs: 1380,
    boxWidthPct: 108,
    boxHeightPct: 108,
    centerLeftPct: '50%',
    centerTopPct: '50%',
    stages: SPELL_SCROLL_UNROLL_STAGES,
  },
  {
    id: 'terrabane-ability-draw',
    label: 'EXTRACT Z TERRABANE DRAW CARD',
    subtitle: 'Extract Z: HD 60fps 6-Stage Runic Draw Card Conjuration (LVL 1–6)',
    gifUrl: TERRABANE_ABILITY_DRAW_GIF_URL,
    rgbaStripUrl: TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
    sheetUrl: TERRABANE_ABILITY_DRAW_SHEET_URL,
    durationMs: 1580,
    boxWidthPct: 138,
    boxHeightPct: 111,
    centerLeftPct: '50.8%',
    centerTopPct: '49.2%',
    stages: TERRABANE_ABILITY_DRAW_STAGES,
  },
  {
    id: 'custom-movie-ability',
    label: 'CUSTOM ANIMATION SHEET / WEBP',
    subtitle: 'Custom uploaded or Movie Studio 6-frame cast animation sheet',
    gifUrl: null,
    rgbaStripUrl: null,
    sheetUrl: null,
    durationMs: 1520,
    boxWidthPct: 145,
    boxHeightPct: 120,
    centerLeftPct: '50%',
    centerTopPct: '50%',
    stages: [],
  },
];

export const ABILITY_EXTRACT_Y_PRESETS: ExtractYAbilityExamplePreset[] = [
  {
    id: 'terrabane-ability-draw',
    characterKey: 'terrabane',
    title: 'EXTRACT Z · TERRABANE DRAW 1 CARD',
    subtitle:
      'Extract Z HD 60fps ability conjuration: select Wheel Slot 2, click to channel amber runes, pull a floating card out of the frame & draw into hand.',
    badge: 'EXTRACT Z · WHEEL SLOT 2 · DRAW 1 CARD',
    gifUrl: TERRABANE_ABILITY_DRAW_GIF_URL,
    rgbaStripUrl: TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
    sheetUrl: TERRABANE_ABILITY_DRAW_SHEET_URL,
    boxWidthPct: 138,
    boxHeightPct: 111,
    centerLeftPct: 50.8,
    centerTopPct: 49.2,
    recommendedSpeed: 1.0,
    recommendedSmoothness: DEFAULT_CARD_ABILITY_SMOOTHNESS,
    slicerPreset: {
      cols: 2,
      rows: 3,
      maxFrameDim: 448,
      sheetTopPct: 0,
      sheetBottomPct: 0,
      sheetLeftPct: 0,
      sheetRightPct: 0,
      topTrimPct: 0,
      bottomTrimPct: 0,
      sideTrimPct: 0,
      autoCropBounds: true,
      cutout: {
        cutBlack: true,
        cutWhite: false,
        tolerance: 5,
        feather: 45,
        cleanupSpeckles: true,
      },
    },
    stageTitles: [
      'ARCHIVE GUARD',
      'RUNIC ARCHIVE CHANNEL',
      'FLOATING CARD MANIFEST',
      'ARCANE HAND DRAW',
      'ASTRAL CONJURE SURGE',
      'GUARD RECOVERY',
    ],
  },
];

export function defaultAbilitySequenceForCard(
  card: (Pick<CardData, 'id'> & Partial<Pick<CardData, 'artKey' | 'name' | 'cardType'>>) | null | undefined
): CardAbilitySequenceId {
  if (!card) return 'none';
  if (card.cardType === 'spell') {
    return 'spell-scroll-unroll';
  }
  if (
    card.id.startsWith('card-terrabane-') ||
    card.artKey?.startsWith('terrabane-') ||
    card.name?.toUpperCase().startsWith('TERRABANE')
  ) {
    return 'terrabane-ability-draw';
  }
  return 'none';
}

export function resolveCardAbilitySequenceId(
  card:
    | (Pick<CardData, 'id'> &
        Partial<
          Pick<
            CardData,
            'artKey' | 'name' | 'cardType' | 'abilitySequence' | 'customAbilityGifUrl' | 'customAbilityStripUrl'
          >
        >)
    | null
    | undefined
): CardAbilitySequenceId {
  if (!card) return 'none';
  if (card.abilitySequence === 'custom-movie-ability') {
    return 'custom-movie-ability';
  }
  if (
    card.abilitySequence === 'none' ||
    card.abilitySequence === 'terrabane-ability-draw' ||
    card.abilitySequence === 'spell-scroll-unroll'
  ) {
    return card.abilitySequence;
  }
  if (card.customAbilityGifUrl || card.customAbilityStripUrl) {
    return 'custom-movie-ability';
  }
  return defaultAbilitySequenceForCard(card);
}

export function cardAbilitySequenceSpec(
  sequenceId: CardAbilitySequenceId | undefined
): CardAbilitySequenceMeta {
  return (
    CARD_ABILITY_SEQUENCE_OPTIONS.find((opt) => opt.id === sequenceId) ??
    CARD_ABILITY_SEQUENCE_OPTIONS[0]
  );
}

export interface CardAbilityPlaybackSpec {
  sequenceId: CardAbilitySequenceId;
  speed: number;
  smoothness: number;
  durationMs: number;
  stripUrl: string | null;
  frameCount: number;
  gifUrl: string | null;
  replacesStaticCard: boolean;
  boxWidthPct: number;
  boxHeightPct: number;
  centerLeftPct: string;
  centerTopPct: string;
}

export function resolveCardAbilityPlayback(
  card:
    | (Pick<CardData, 'id'> &
        Partial<
          Pick<
            CardData,
            | 'artKey'
            | 'name'
            | 'cardType'
            | 'abilitySequence'
            | 'abilitySpeed'
            | 'abilitySmoothness'
            | 'customAbilityGifUrl'
            | 'customAbilityStripUrl'
            | 'customAbilityFrameCount'
            | 'customAbilityReplacesCard'
            | 'customAbilityBoxWidthPct'
            | 'customAbilityBoxHeightPct'
            | 'customAbilityCenterLeftPct'
            | 'customAbilityCenterTopPct'
          >
        >)
    | null
    | undefined
): CardAbilityPlaybackSpec {
  const sequenceId = resolveCardAbilitySequenceId(card);
  const speed = clampAttackSpeed(card?.abilitySpeed);
  const smoothness = clampAttackSmoothness(
    card?.abilitySmoothness ?? DEFAULT_CARD_ABILITY_SMOOTHNESS
  );

  if (sequenceId === 'terrabane-ability-draw' || sequenceId === 'spell-scroll-unroll') {
    const seqSpec = cardAbilitySequenceSpec(sequenceId);
    const durationMs = Math.max(460, Math.round(seqSpec.durationMs / speed));
    return {
      sequenceId,
      speed,
      smoothness,
      durationMs,
      stripUrl: seqSpec.rgbaStripUrl,
      frameCount: Math.max(1, seqSpec.stages.length || 6),
      gifUrl: seqSpec.gifUrl,
      replacesStaticCard: true,
      boxWidthPct: Math.round(card?.customAbilityBoxWidthPct ?? seqSpec.boxWidthPct),
      boxHeightPct: Math.round(card?.customAbilityBoxHeightPct ?? seqSpec.boxHeightPct),
      centerLeftPct: card?.customAbilityCenterLeftPct != null ? `${card.customAbilityCenterLeftPct}%` : seqSpec.centerLeftPct,
      centerTopPct: card?.customAbilityCenterTopPct != null ? `${card.customAbilityCenterTopPct}%` : seqSpec.centerTopPct,
    };
  }

  if (sequenceId === 'custom-movie-ability' && (card?.customAbilityStripUrl || card?.customAbilityGifUrl)) {
    const frameCount = Math.max(1, Math.min(32, Math.round(card?.customAbilityFrameCount ?? 6)));
    const baseMs = Math.max(660, frameCount * 240);
    const durationMs = Math.max(400, Math.round(baseMs / speed));
    return {
      sequenceId,
      speed,
      smoothness,
      durationMs,
      stripUrl: card?.customAbilityStripUrl ?? null,
      frameCount,
      gifUrl: card?.customAbilityGifUrl ?? null,
      replacesStaticCard: card?.customAbilityReplacesCard ?? true,
      boxWidthPct: Math.round(card?.customAbilityBoxWidthPct ?? 145),
      boxHeightPct: Math.round(card?.customAbilityBoxHeightPct ?? 120),
      centerLeftPct: `${card?.customAbilityCenterLeftPct ?? 50}%`,
      centerTopPct: `${card?.customAbilityCenterTopPct ?? 50}%`,
    };
  }

  return {
    sequenceId: 'none',
    speed,
    smoothness,
    durationMs: 650,
    stripUrl: null,
    frameCount: 0,
    gifUrl: null,
    replacesStaticCard: false,
    boxWidthPct: 100,
    boxHeightPct: 100,
    centerLeftPct: '50%',
    centerTopPct: '50%',
  };
}

// ================= EXTRACT Y DEFAULT RESET & PRESET STORAGE =================

export function buildMalakorDefaultExtractYCard(card: CardData): CardData {
  const isLvl1 = card.id === 'card-malakor-lvl1' || card.artKey === 'malakor-lvl1';
  const isLvl2 = card.id === 'card-malakor-lvl2' || card.artKey === 'malakor-lvl2';
  const isLvl3 = card.id === 'card-malakor-lvl3' || card.artKey === 'malakor-lvl3';
  const dragCount = isLvl3 ? 3 : isLvl2 ? 2 : isLvl1 ? 1 : 0;
  const effectSlots =
    dragCount > 0
      ? [
          { slotNumber: 1 as const, effectId: 'strike' as const, enabled: true, durationMs: 1500 },
          { slotNumber: 2 as const, effectId: 'drag' as const, enabled: true, durationMs: 1500, value: dragCount },
          { slotNumber: 3 as const, effectId: null, enabled: false, durationMs: 1500 },
          { slotNumber: 4 as const, effectId: null, enabled: false, durationMs: 1500 },
          { slotNumber: 5 as const, effectId: null, enabled: false, durationMs: 1500 },
        ]
      : card.effectSlots;
  return {
    ...card,
    ...(dragCount > 0
      ? {
          effectSlots,
          effectText: `Field Drag : ${dragCount} ${dragCount === 1 ? 'Drag' : 'Drags'} / Turn`,
        }
      : {}),
    ...(isLvl1
      ? {
          attackSequence: 'malakor-caldera-strike' as const,
          attackSpeed: 1.0,
          attackSmoothness: 75,
          customAttackGifUrl: undefined,
          customAttackStripUrl: undefined,
          customAttackFrameCount: undefined,
          customAttackReplacesCard: undefined,
          customAttackBoxWidthPct: undefined,
          customAttackBoxHeightPct: undefined,
          customAttackCenterLeftPct: undefined,
          customAttackCenterTopPct: undefined,
          summonSequence: 'malakor-summon-erupt' as const,
          summonSpeed: 1.0,
          summonSmoothness: DEFAULT_CARD_SUMMON_SMOOTHNESS,
          customSummonGifUrl: undefined,
          customSummonStripUrl: undefined,
          customSummonFrameCount: undefined,
          customSummonReplacesCard: undefined,
          customSummonBoxWidthPct: undefined,
          customSummonBoxHeightPct: undefined,
          customSummonCenterLeftPct: undefined,
          customSummonCenterTopPct: undefined,
        }
      : {}),
  };
}

export function buildTerrabaneDefaultExtractYCard(card: CardData): CardData {
  const isLvl1 = card.id === 'card-terrabane-lvl1';
  const isLvl2 = card.id === 'card-terrabane-lvl2';
  const isLvl3 = card.id === 'card-terrabane-lvl3' || card.artKey === 'terrabane-lvl3';
  const isLvl4 = card.id === 'card-terrabane-lvl4' || card.artKey === 'terrabane-lvl4';
  return {
    ...card,
    effectText: isLvl1
      ? 'Draw : 1 Card\nTransform : LVL 2 (Survive 2 Turns)'
      : isLvl2
        ? 'Draw : 1 Card\nFury : +20% Attack Surge'
        : 'Draw : 1 Card',
    effectSlots: [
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
          : { slotNumber: 3, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 4, effectId: null, enabled: false, durationMs: 1500 },
      { slotNumber: 5, effectId: null, enabled: false, durationMs: 1500 },
    ],
    // LVL 1 defaults to Sheet XXV Breakout; LVL 3 defaults to Extract Z1 Breakout; LVL 4 defaults to Extract Z2 Breakout; LVL 2/5-6 default to Extract Z Stone Hammer Slam.
    attackSequence: isLvl1
      ? TERRABANE_XXV_BREAKOUT_ID
      : isLvl3
        ? TERRABANE_EXTRACT_Z1_ID
        : isLvl4
          ? TERRABANE_EXTRACT_Z2_ID
          : 'terrabane-hammer-strike',
    attackSpeed: 1.0,
    attackSmoothness: 75,
    attackBreakoutShowLocation: isLvl4 ? true : isLvl3 ? false : undefined,
    customAttackGifUrl: undefined,
    customAttackStripUrl: undefined,
    customAttackFrameCount: undefined,
    customAttackReplacesCard: undefined,
    customAttackBoxWidthPct: undefined,
    customAttackBoxHeightPct: undefined,
    customAttackCenterLeftPct: undefined,
    customAttackCenterTopPct: undefined,
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.0,
    summonSmoothness: DEFAULT_CARD_SUMMON_SMOOTHNESS,
    customSummonGifUrl: undefined,
    customSummonStripUrl: undefined,
    customSummonFrameCount: undefined,
    customSummonReplacesCard: undefined,
    customSummonBoxWidthPct: undefined,
    customSummonBoxHeightPct: undefined,
    customSummonCenterLeftPct: undefined,
    customSummonCenterTopPct: undefined,
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: DEFAULT_CARD_ABILITY_SMOOTHNESS,
    customAbilityGifUrl: undefined,
    customAbilityStripUrl: undefined,
    customAbilityFrameCount: undefined,
    customAbilityReplacesCard: undefined,
    customAbilityBoxWidthPct: undefined,
    customAbilityBoxHeightPct: undefined,
    customAbilityCenterLeftPct: undefined,
    customAbilityCenterTopPct: undefined,
  };
}

export const EXTRACT_Y_PRESETS_STORAGE_KEY = 'abyssal_extract_y_presets_v1';

export const BUILTIN_EXTRACT_Y_PRESETS: ExtractYPreset[] = [
  {
    id: 'builtin-malakor-default',
    name: 'Malakor LVL 1 (Default Extract Y)',
    characterKey: 'malakor',
    mode: 'summon',
    vfxCategory: 'summoning-effect',
    vfxIntensity: 1.0,
    vfxSpeed: 1.0,
    vfxColorPreset: 'magma',
    attackSequence: 'malakor-caldera-strike',
    attackSpeed: 1.0,
    attackSmoothness: 75,
    summonSequence: 'malakor-summon-erupt',
    summonSpeed: 1.0,
    summonSmoothness: DEFAULT_CARD_SUMMON_SMOOTHNESS,
    updatedAt: 0,
    isBuiltIn: true,
  },
  {
    id: 'builtin-terrabane-default',
    name: 'Terrabane LVL 1 (Default Extract Y)',
    characterKey: 'terrabane',
    mode: 'summon',
    vfxCategory: 'summoning-effect',
    vfxIntensity: 1.0,
    vfxSpeed: 1.0,
    vfxColorPreset: 'magma',
    attackSequence: TERRABANE_XXV_BREAKOUT_ID,
    attackSpeed: 1.0,
    attackSmoothness: 75,
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.0,
    summonSmoothness: DEFAULT_CARD_SUMMON_SMOOTHNESS,
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: DEFAULT_CARD_ABILITY_SMOOTHNESS,
    updatedAt: 0,
    isBuiltIn: true,
  },
  {
    id: 'builtin-terrabane-draw-ability',
    name: 'Terrabane Draw 1 Card (Slot 2 Extract Y)',
    characterKey: 'terrabane',
    mode: 'ability',
    vfxCategory: 'ability-trigger-effect',
    vfxIntensity: 1.0,
    vfxSpeed: 1.0,
    vfxColorPreset: 'magma',
    attackSequence: TERRABANE_XXV_BREAKOUT_ID,
    attackSpeed: 1.0,
    attackSmoothness: 75,
    summonSequence: 'terrabane-summon-rise',
    summonSpeed: 1.0,
    summonSmoothness: DEFAULT_CARD_SUMMON_SMOOTHNESS,
    abilitySequence: 'terrabane-ability-draw',
    abilitySpeed: 1.0,
    abilitySmoothness: DEFAULT_CARD_ABILITY_SMOOTHNESS,
    updatedAt: 0,
    isBuiltIn: true,
  },
];

export function loadExtractYPresets(): ExtractYPreset[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [...BUILTIN_EXTRACT_Y_PRESETS];
  }
  try {
    const raw = window.localStorage.getItem(EXTRACT_Y_PRESETS_STORAGE_KEY);
    if (!raw) return [...BUILTIN_EXTRACT_Y_PRESETS];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...BUILTIN_EXTRACT_Y_PRESETS];
    const userPresets = parsed.filter(
      (p): p is ExtractYPreset =>
        Boolean(p && typeof p.id === 'string' && typeof p.name === 'string' && !p.isBuiltIn)
    );
    return [...BUILTIN_EXTRACT_Y_PRESETS, ...userPresets];
  } catch {
    return [...BUILTIN_EXTRACT_Y_PRESETS];
  }
}

export function saveExtractYPreset(
  preset: Omit<ExtractYPreset, 'id' | 'updatedAt' | 'isBuiltIn'> & { id?: string }
): ExtractYPreset[] {
  const existing = loadExtractYPresets().filter((p) => !p.isBuiltIn);
  const cleanName = preset.name.trim().slice(0, 48) || 'Custom Extract Y Preset';
  const entry: ExtractYPreset = {
    ...preset,
    name: cleanName,
    id:
      preset.id && !preset.id.startsWith('builtin-')
        ? preset.id
        : `eyp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    updatedAt: Date.now(),
    isBuiltIn: false,
  };
  const nextUser = [entry, ...existing.filter((p) => p.id !== entry.id)].slice(0, 24);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(EXTRACT_Y_PRESETS_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage quota errors
    }
  }
  return [...BUILTIN_EXTRACT_Y_PRESETS, ...nextUser];
}

export function deleteExtractYPreset(id: string): ExtractYPreset[] {
  if (id.startsWith('builtin-')) return loadExtractYPresets();
  const nextUser = loadExtractYPresets().filter((p) => !p.isBuiltIn && p.id !== id);
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(EXTRACT_Y_PRESETS_STORAGE_KEY, JSON.stringify(nextUser));
    } catch {
      // Ignore storage errors
    }
  }
  return [...BUILTIN_EXTRACT_Y_PRESETS, ...nextUser];
}
