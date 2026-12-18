import type {
  CardData,
  CardWheelSlot,
  EffectArtByMode,
  EffectModeId,
  VisualArtId,
  WheelEffectId,
} from '../types/game';
import { EXTRACT_AUTO_LVL3_STRIKES } from './extractAutoLvl3Registry';

/** Match an Extract Auto LVL 3 card (id `card-<family>-lvl3`, artKey `<family>-lvl3`, or name `<FAMILY> LVL 3`). */
function extractAutoLvl3FamilyFromCard(card: {
  id?: string;
  artKey?: string;
  name?: string;
}): string | null {
  const idMatch = card.id?.match(/^card-([a-z0-9]+)-lvl3$/i);
  if (idMatch) return idMatch[1].toLowerCase();
  const artMatch = card.artKey?.match(/^([a-z0-9]+)-lvl3$/i);
  if (artMatch) return artMatch[1].toLowerCase();
  const nameMatch = card.name?.trim().match(/^([a-z0-9]+)\s+lvl\s*3$/i);
  if (nameMatch) return nameMatch[1].toLowerCase();
  return null;
}

/** Aura painted over a card that wears one of the visual artworks. */
export interface VisualArtAura {
  /** The exact artwork gradient selected in Cards Libraries → Effect Triggers. */
  art: string;
  /** Colour of the outer ring around the card. */
  ring: string;
  /** Outer glow, as a box-shadow shorthand. */
  glow: string;
  /** Screen-blended wash painted inside the card frame. */
  wash: string;
}

/** One swatch in Effect Triggers step 3: its thumbnail gradient plus the aura it paints. */
export interface VisualArtOption {
  id: VisualArtId;
  label: string;
  /** Thumbnail gradient drawn on the swatch button. */
  gradient: string;
  /**
   * Aura painted over the card preview — absent for the bare "none" swatch.
   * `art` is filled from this option's own gradient when the aura is read.
   */
  aura?: Omit<VisualArtAura, 'art'>;
}

export interface WheelEffectTweakSpec {
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  presets: number[];
}

export interface WheelEffectMeta {
  id: WheelEffectId;
  label: string;
  modeTitle: string;
  shortDetail: string;
  bannerText: string;
  color: string;
  secondary: string;
  glow: string;
  aura: VisualArtAura;
  /** 'general' = reusable overlay layer usable on any card; 'creature' = unique per-creature art. */
  artScope?: 'general' | 'creature';
  tweak?: WheelEffectTweakSpec;
  formatShortDetail: (value: number) => string;
  formatBannerText: (value: number) => string;
  formatEffectTextLine: (value: number) => string;
}

export const DEFAULT_SLOT_DURATION_MS = 1500;
export const MIN_SLOT_DURATION_MS = 500;
export const MAX_SLOT_DURATION_MS = 3000;
export const MAX_SUPER_POWER_DURATION_MS = 6000;

export function maxSlotDurationMsForEffect(effectId?: WheelEffectId | null): number {
  return effectId === 'super-power' ? MAX_SUPER_POWER_DURATION_MS : MAX_SLOT_DURATION_MS;
}

export const WHEEL_EFFECT_META: Record<WheelEffectId, WheelEffectMeta> = {
  strike: {
    id: 'strike',
    label: 'STRIKE MODE',
    modeTitle: 'STRIKE MODE',
    shortDetail: 'Default Attack',
    bannerText: 'STRIKE ATTACK',
    color: '#d97706',
    secondary: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.92)',
    aura: {
      art: 'linear-gradient(152deg, #ffd8a8 0%, #f0663a 36%, #8a1c12 70%, #2b0d0a 100%)',
      ring: 'rgba(251,191,36,0.9)',
      glow: '0 0 26px rgba(251,191,36,0.88), 0 0 60px rgba(217,119,6,0.5)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(251,191,36,0.58) 0%, rgba(245,158,11,0.22) 48%, rgba(245,158,11,0) 76%)',
    },
    formatShortDetail: () => 'Default Attack',
    formatBannerText: () => 'STRIKE ATTACK',
    formatEffectTextLine: () => '',
  },
  draw: {
    id: 'draw',
    label: 'DRAW CARDS',
    modeTitle: 'DRAW CARDS MODE',
    shortDetail: '3 Cards',
    bannerText: '+3 CARDS',
    color: '#d97706',
    secondary: '#fde68a',
    glow: 'rgba(251, 191, 36, 0.95)',
    aura: {
      art: 'radial-gradient(circle at 50% 50%, rgba(253,230,138,0.85) 0%, rgba(56,189,248,0.35) 58%, rgba(12,10,18,0) 100%)',
      ring: 'rgba(253,224,71,0.94)',
      glow: '0 0 28px rgba(253,224,71,0.95), 0 0 68px rgba(56,189,248,0.55)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(253,224,71,0.62) 0%, rgba(56,189,248,0.25) 50%, rgba(56,189,248,0) 78%)',
    },
    tweak: {
      label: 'CARDS TO DRAW',
      unit: 'Cards',
      min: 1,
      max: 5,
      step: 1,
      defaultValue: 3,
      presets: [1, 2, 3, 4, 5],
    },
    formatShortDetail: (v) => `${v} ${v === 1 ? 'Card' : 'Cards'}`,
    formatBannerText: (v) => `+${v} ${v === 1 ? 'CARD' : 'CARDS'}`,
    formatEffectTextLine: (v) => `Draw : ${v} ${v === 1 ? 'Card' : 'Cards'}`,
  },
  drag: {
    id: 'drag',
    label: 'FIELD DRAG',
    modeTitle: 'FIELD DRAG MODE',
    shortDetail: '1 Drag / Turn',
    bannerText: 'FIELD DRAG ×1',
    color: '#0d9488',
    secondary: '#5eead4',
    glow: 'rgba(45, 212, 191, 0.95)',
    aura: {
      art: 'radial-gradient(circle at 50% 34%, #ccfbf1 0%, #14b8a6 40%, #115e59 74%, #042f2e 100%)',
      ring: 'rgba(94,234,212,0.92)',
      glow: '0 0 28px rgba(20,184,166,0.95), 0 0 64px rgba(45,212,191,0.52)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(45,212,191,0.6) 0%, rgba(20,184,166,0.25) 48%, rgba(20,184,166,0) 76%)',
    },
    tweak: {
      label: 'DRAGS PER TURN',
      unit: 'Drags',
      min: 1,
      max: 9,
      step: 1,
      defaultValue: 1,
      presets: [1, 2, 3, 4, 5],
    },
    formatShortDetail: (v) => `${v} ${v === 1 ? 'Drag' : 'Drags'} / Turn`,
    formatBannerText: (v) => `FIELD DRAG ×${v}`,
    formatEffectTextLine: (v) => `Field Drag : ${v} ${v === 1 ? 'Drag' : 'Drags'} / Turn`,
  },
  heal: {
    id: 'heal',
    label: 'HEAL UNIT',
    modeTitle: 'HEAL UNIT MODE',
    shortDetail: '+200 HP',
    bannerText: '+200 HEAL',
    color: '#16a34a',
    secondary: '#86efac',
    glow: 'rgba(34, 197, 94, 0.95)',
    aura: {
      art: 'radial-gradient(ellipse at 50% 24%, #dcfce7 0%, #4ade80 34%, #15803d 70%, #052e16 100%)',
      ring: 'rgba(74,222,128,0.92)',
      glow: '0 0 28px rgba(34,197,94,0.95), 0 0 66px rgba(16,185,129,0.55)',
      wash: 'radial-gradient(ellipse at 50% 116%, rgba(74,222,128,0.62) 0%, rgba(34,197,94,0.25) 48%, rgba(34,197,94,0) 76%)',
    },
    tweak: {
      label: 'HEAL AMOUNT',
      unit: 'HP',
      min: 50,
      max: 500,
      step: 25,
      defaultValue: 200,
      presets: [100, 200, 300, 400, 500],
    },
    formatShortDetail: (v) => `+${v} HP`,
    formatBannerText: (v) => `+${v} HEAL`,
    formatEffectTextLine: (v) => `Heal : +${v} HP`,
  },
  shield: {
    id: 'shield',
    label: 'GAIN SHIELD',
    modeTitle: 'GAIN SHIELD MODE',
    shortDetail: '+180 Shield',
    bannerText: '+180 SHIELD',
    color: '#2563eb',
    secondary: '#93c5fd',
    glow: 'rgba(59, 130, 246, 0.95)',
    aura: {
      art: 'linear-gradient(180deg, #0b1b2b 0%, #1d4ed8 60%, #e0f2fe 100%)',
      ring: 'rgba(147,197,253,0.92)',
      glow: '0 0 28px rgba(59,130,246,0.95), 0 0 66px rgba(125,211,252,0.55)',
      wash: 'radial-gradient(ellipse at 50% 118%, rgba(191,219,254,0.68) 0%, rgba(59,130,246,0.28) 46%, rgba(59,130,246,0) 78%)',
    },
    tweak: {
      label: 'SHIELD AMOUNT',
      unit: 'Shield',
      min: 60,
      max: 400,
      step: 20,
      defaultValue: 180,
      presets: [100, 180, 240, 320, 400],
    },
    formatShortDetail: (v) => `+${v} Shield`,
    formatBannerText: (v) => `+${v} SHIELD`,
    formatEffectTextLine: (v) => `Shield : +${v} Shield`,
  },
  burn: {
    id: 'burn',
    label: 'BURN TARGET',
    modeTitle: 'BURN TARGET MODE',
    shortDetail: '+45 Burn',
    bannerText: 'BURN +45',
    color: '#ea580c',
    secondary: '#fdba74',
    glow: 'rgba(249, 115, 22, 0.95)',
    aura: {
      art: 'linear-gradient(152deg, #fef08a 0%, #f97316 40%, #991b1b 75%, #240906 100%)',
      ring: 'rgba(251,146,60,0.94)',
      glow: '0 0 28px rgba(249,115,22,0.96), 0 0 66px rgba(220,38,38,0.58)',
      wash: 'radial-gradient(ellipse at 50% 116%, rgba(251,146,60,0.65) 0%, rgba(239,68,68,0.28) 48%, rgba(239,68,68,0) 76%)',
    },
    tweak: {
      label: 'BURN BONUS DMG',
      unit: 'Burn',
      min: 20,
      max: 150,
      step: 5,
      defaultValue: 45,
      presets: [25, 45, 75, 100, 150],
    },
    formatShortDetail: (v) => `+${v} Burn`,
    formatBannerText: (v) => `BURN +${v}`,
    formatEffectTextLine: (v) => `Burn : +${v} Burn DMG`,
  },
  curse: {
    id: 'curse',
    label: 'CURSE ENEMY',
    modeTitle: 'CURSE ENEMY MODE',
    shortDetail: 'Hex -25% ATK',
    bannerText: 'HEX -25% ATK',
    color: '#9333ea',
    secondary: '#e9d5ff',
    glow: 'rgba(192, 132, 252, 0.96)',
    aura: {
      art: 'radial-gradient(ellipse at 50% 16%, #d8b4fe 0%, #a855f7 34%, #581c87 70%, #1b0b28 100%)',
      ring: 'rgba(192,132,252,0.94)',
      glow: '0 0 28px rgba(168,85,247,0.95), 0 0 66px rgba(134,239,172,0.45)',
      wash: 'radial-gradient(ellipse at 50% 116%, rgba(168,85,247,0.62) 0%, rgba(134,239,172,0.26) 46%, rgba(134,239,172,0) 76%)',
    },
    tweak: {
      label: 'ATK REDUCTION',
      unit: '%',
      min: 10,
      max: 50,
      step: 5,
      defaultValue: 25,
      presets: [15, 25, 35, 45, 50],
    },
    formatShortDetail: (v) => `Hex -${v}% ATK`,
    formatBannerText: (v) => `HEX -${v}% ATK`,
    formatEffectTextLine: (v) => `Curse : -${v}% Enemy ATK`,
  },
  overcharge: {
    id: 'overcharge',
    label: 'OVERCHARGE',
    modeTitle: 'OVERCHARGE MODE',
    shortDetail: '+35% ATK Surge',
    bannerText: 'OVERCHARGE +35%',
    color: '#0891b2',
    secondary: '#a5f3fc',
    glow: 'rgba(34, 211, 238, 0.96)',
    aura: {
      art: 'radial-gradient(circle at 50% 22%, #ecfeff 0%, #22d3ee 28%, #0284c7 66%, #082f49 100%)',
      ring: 'rgba(103,232,249,0.95)',
      glow: '0 0 28px rgba(34,211,238,0.96), 0 0 68px rgba(14,165,233,0.58)',
      wash: 'radial-gradient(ellipse at 50% 112%, rgba(103,232,249,0.64) 0%, rgba(14,165,233,0.28) 48%, rgba(14,165,233,0) 76%)',
    },
    tweak: {
      label: 'ATK SURGE',
      unit: '%',
      min: 15,
      max: 75,
      step: 5,
      defaultValue: 35,
      presets: [20, 35, 50, 65, 75],
    },
    formatShortDetail: (v) => `+${v}% ATK Surge`,
    formatBannerText: (v) => `OVERCHARGE +${v}%`,
    formatEffectTextLine: (v) => `Overcharge : +${v}% ATK Surge`,
  },
  poison: {
    id: 'poison',
    label: 'VENOM FANG',
    modeTitle: 'VENOM FANG MODE',
    shortDetail: '+35 Poison',
    bannerText: 'POISON +35',
    color: '#16a34a',
    secondary: '#bbf7d0',
    glow: 'rgba(74, 222, 128, 0.94)',
    aura: {
      art: 'radial-gradient(ellipse at 50% 20%, #bbf7d0 0%, #22c55e 38%, #14532d 75%, #05160c 100%)',
      ring: 'rgba(74,222,128,0.92)',
      glow: '0 0 28px rgba(34,197,94,0.92), 0 0 64px rgba(168,85,247,0.42)',
      wash: 'radial-gradient(ellipse at 50% 116%, rgba(34,197,94,0.6) 0%, rgba(168,85,247,0.22) 48%, rgba(34,197,94,0) 76%)',
    },
    tweak: {
      label: 'POISON DMG',
      unit: 'Poison',
      min: 20,
      max: 140,
      step: 5,
      defaultValue: 35,
      presets: [25, 35, 60, 90, 120],
    },
    formatShortDetail: (v) => `+${v} Poison`,
    formatBannerText: (v) => `POISON +${v}`,
    formatEffectTextLine: (v) => `Poison : +${v} Poison DMG`,
  },
  drain: {
    id: 'drain',
    label: 'VOID DRAIN',
    modeTitle: 'VOID DRAIN MODE',
    shortDetail: '90 Void + Heal',
    bannerText: 'VOID DRAIN 90',
    color: '#7c3aed',
    secondary: '#e9d5ff',
    glow: 'rgba(167, 139, 250, 0.95)',
    aura: {
      art: 'radial-gradient(circle at 50% 34%, #f3e8ff 0%, #9333ea 40%, #3b0764 78%, #0f041c 100%)',
      ring: 'rgba(192,132,252,0.92)',
      glow: '0 0 28px rgba(147,51,234,0.95), 0 0 66px rgba(192,132,252,0.5)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(168,85,247,0.6) 0%, rgba(147,51,234,0.24) 48%, rgba(147,51,234,0) 76%)',
    },
    tweak: {
      label: 'VOID DRAIN HP',
      unit: 'Void',
      min: 40,
      max: 240,
      step: 10,
      defaultValue: 90,
      presets: [60, 90, 130, 180, 240],
    },
    formatShortDetail: (v) => `${v} Void + Heal`,
    formatBannerText: (v) => `VOID DRAIN ${v}`,
    formatEffectTextLine: (v) => `Void Drain : ${v} Void DMG (+50 Heal)`,
  },
  blood: {
    id: 'blood',
    label: 'BLOOD LEECH',
    modeTitle: 'BLOOD LEECH MODE',
    shortDetail: '+75 HP Siphon',
    bannerText: 'SIPHON +75 HP',
    color: '#dc2626',
    secondary: '#fecaca',
    glow: 'rgba(239, 68, 68, 0.95)',
    aura: {
      art: 'linear-gradient(155deg, #fecaca 0%, #dc2626 38%, #7f1d1d 72%, #240507 100%)',
      ring: 'rgba(248,113,113,0.94)',
      glow: '0 0 28px rgba(220,38,38,0.96), 0 0 64px rgba(185,28,28,0.58)',
      wash: 'radial-gradient(ellipse at 50% 116%, rgba(239,68,68,0.62) 0%, rgba(185,28,28,0.28) 48%, rgba(185,28,28,0) 76%)',
    },
    tweak: {
      label: 'HP SIPHON',
      unit: 'HP',
      min: 40,
      max: 240,
      step: 10,
      defaultValue: 75,
      presets: [50, 75, 110, 160, 220],
    },
    formatShortDetail: (v) => `+${v} HP Siphon`,
    formatBannerText: (v) => `SIPHON +${v} HP`,
    formatEffectTextLine: (v) => `Blood Leech : +${v} HP Siphon`,
  },
  fury: {
    id: 'fury',
    label: 'TITAN FURY',
    modeTitle: 'TITAN FURY MODE',
    shortDetail: '+20% Fury',
    bannerText: 'FURY +20% ATK',
    color: '#ea580c',
    secondary: '#fed7aa',
    glow: 'rgba(251, 146, 60, 0.95)',
    aura: {
      art: 'linear-gradient(155deg, #fed7aa 0%, #ea580c 42%, #7c2d12 75%, #240c04 100%)',
      ring: 'rgba(251,146,60,0.94)',
      glow: '0 0 28px rgba(234,88,12,0.95), 0 0 64px rgba(249,115,22,0.55)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(251,146,60,0.62) 0%, rgba(234,88,12,0.25) 48%, rgba(234,88,12,0) 76%)',
    },
    tweak: {
      label: 'FURY BONUS',
      unit: '%',
      min: 5,
      max: 80,
      step: 5,
      defaultValue: 20,
      presets: [10, 20, 35, 50, 65],
    },
    formatShortDetail: (v) => `+${v}% Fury`,
    formatBannerText: (v) => `FURY +${v}% ATK`,
    formatEffectTextLine: (v) => `Fury : +${v}% Attack Surge`,
  },
  thorns: {
    id: 'thorns',
    label: 'THORN GUARD',
    modeTitle: 'THORN GUARD MODE',
    shortDetail: '130 Guard + Reflect',
    bannerText: 'THORNS +130',
    color: '#d97706',
    secondary: '#fde68a',
    glow: 'rgba(245, 158, 11, 0.94)',
    aura: {
      art: 'linear-gradient(160deg, #fef3c7 0%, #d97706 42%, #78350f 75%, #1f1105 100%)',
      ring: 'rgba(251,191,36,0.92)',
      glow: '0 0 28px rgba(245,158,11,0.92), 0 0 62px rgba(217,119,6,0.52)',
      wash: 'radial-gradient(ellipse at 50% 116%, rgba(251,191,36,0.58) 0%, rgba(217,119,6,0.24) 48%, rgba(217,119,6,0) 76%)',
    },
    tweak: {
      label: 'SHIELD GUARD',
      unit: 'Guard',
      min: 60,
      max: 300,
      step: 10,
      defaultValue: 130,
      presets: [80, 130, 180, 240, 300],
    },
    formatShortDetail: (v) => `+${v} Guard + Thorns`,
    formatBannerText: (v) => `THORNS +${v}`,
    formatEffectTextLine: (v) => `Thorn Guard : +${v} Shield & Reflect`,
  },
  crit: {
    id: 'crit',
    label: 'EXECUTE CRIT',
    modeTitle: 'EXECUTE CRIT MODE',
    shortDetail: '130 DMG (2x Crit)',
    bannerText: 'EXECUTE 2× CRIT',
    color: '#b91c1c',
    secondary: '#fca5a5',
    glow: 'rgba(248, 113, 113, 0.96)',
    aura: {
      art: 'linear-gradient(155deg, #fee2e2 0%, #ef4444 38%, #7f1d1d 74%, #1f0506 100%)',
      ring: 'rgba(248,113,113,0.95)',
      glow: '0 0 28px rgba(239,68,68,0.95), 0 0 66px rgba(185,28,28,0.58)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(248,113,113,0.62) 0%, rgba(220,38,38,0.26) 48%, rgba(220,38,38,0) 76%)',
    },
    tweak: {
      label: 'EXECUTE BONUS',
      unit: 'DMG',
      min: 60,
      max: 300,
      step: 15,
      defaultValue: 130,
      presets: [75, 130, 180, 240, 300],
    },
    formatShortDetail: (v) => `+${v} Execute (2x Crit)`,
    formatBannerText: (v) => `EXECUTE +${v} (2×)`,
    formatEffectTextLine: (v) => `Execute : +${v} DMG (2x Crit)`,
  },
  'summon-burst': {
    id: 'summon-burst',
    label: 'SUMMON BLAST',
    modeTitle: 'SUMMON BLAST MODE',
    shortDetail: '150 On-Summon DMG',
    bannerText: 'SUMMON BLAST 150',
    color: '#9333ea',
    secondary: '#f3e8ff',
    glow: 'rgba(192, 132, 252, 0.95)',
    aura: {
      art: 'radial-gradient(circle at 50% 35%, #f5d0fe 0%, #a855f7 36%, #581c87 72%, #190729 100%)',
      ring: 'rgba(216,180,254,0.92)',
      glow: '0 0 28px rgba(168,85,247,0.95), 0 0 64px rgba(192,132,252,0.55)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(192,132,252,0.6) 0%, rgba(147,51,234,0.26) 48%, rgba(147,51,234,0) 76%)',
    },
    tweak: {
      label: 'ON-SUMMON DMG',
      unit: 'DMG',
      min: 50,
      max: 300,
      step: 25,
      defaultValue: 150,
      presets: [75, 120, 150, 225, 300],
    },
    formatShortDetail: (v) => `${v} Summon DMG`,
    formatBannerText: (v) => `SUMMON BLAST ${v}`,
    formatEffectTextLine: (v) => `Summon Blast : ${v} DMG on Summon`,
  },
  'summon-bless': {
    id: 'summon-bless',
    label: 'SUMMON BLESSING',
    modeTitle: 'SUMMON BLESSING MODE',
    shortDetail: '+110 Ally Summon Heal',
    bannerText: 'BLESSING +110 HP',
    color: '#eab308',
    secondary: '#fef9c3',
    glow: 'rgba(250, 204, 21, 0.95)',
    aura: {
      art: 'radial-gradient(circle at 50% 25%, #fef9c3 0%, #eab308 38%, #854d0e 72%, #1c1404 100%)',
      ring: 'rgba(253,224,71,0.94)',
      glow: '0 0 28px rgba(234,179,8,0.94), 0 0 64px rgba(250,204,21,0.52)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(253,224,71,0.6) 0%, rgba(234,179,8,0.24) 48%, rgba(234,179,8,0) 76%)',
    },
    tweak: {
      label: 'ALLY SUMMON HEAL',
      unit: 'HP',
      min: 50,
      max: 250,
      step: 25,
      defaultValue: 110,
      presets: [50, 100, 110, 175, 250],
    },
    formatShortDetail: (v) => `+${v} Summon Heal`,
    formatBannerText: (v) => `BLESSING +${v} HP`,
    formatEffectTextLine: (v) => `Summon Blessing : +${v} Ally Heal on Summon`,
  },
  transform: {
    id: 'transform',
    label: 'TRANSFORMATION',
    modeTitle: 'TRANSFORMATION MODE',
    shortDetail: 'Survive 2 Turns',
    bannerText: 'EVOLVE +LVL',
    color: '#f59e0b',
    secondary: '#38bdf8',
    glow: 'rgba(245, 158, 11, 0.96)',
    aura: {
      art: 'radial-gradient(circle at 50% 35%, #fef3c7 0%, #f59e0b 38%, #0284c7 75%, #0c1220 100%)',
      ring: 'rgba(251,191,36,0.95)',
      glow: '0 0 28px rgba(245,158,11,0.95), 0 0 68px rgba(56,189,248,0.58)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(251,191,36,0.62) 0%, rgba(56,189,248,0.28) 48%, rgba(56,189,248,0) 76%)',
    },
    tweak: {
      label: 'TURNS TO UNLOCK',
      unit: 'Turns',
      min: 0,
      max: 6,
      step: 1,
      defaultValue: 2,
      presets: [1, 2, 3, 4],
    },
    formatShortDetail: (v) => (v <= 0 ? 'Ready Instantly' : `Survive ${v} ${v === 1 ? 'Turn' : 'Turns'}`),
    formatBannerText: (v) => (v <= 0 ? 'TRANSFORM READY' : `TRANSFORM (${v}T)`),
    formatEffectTextLine: (v) =>
      v <= 0 ? 'Transform : Evolve Instantly' : `Transform : Survive ${v} ${v === 1 ? 'Turn' : 'Turns'}`,
  },
  'super-power': {
    id: 'super-power',
    label: 'SUPER POWER',
    modeTitle: 'EXTRACT Z3 · SUPER POWER',
    shortDetail: '85 DMG (Hold up to 6s)',
    bannerText: 'SUPER POWER LAUNCHED',
    color: '#ea580c',
    secondary: '#fef08a',
    glow: 'rgba(249, 115, 22, 0.98)',
    artScope: 'creature',
    aura: {
      art: 'radial-gradient(circle at 50% 34%, #fef08a 0%, #f97316 36%, #991b1b 72%, #1c0503 100%)',
      ring: 'rgba(253,224,71,0.96)',
      glow: '0 0 32px rgba(249,115,22,0.98), 0 0 76px rgba(220,38,38,0.68)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(251,146,60,0.72) 0%, rgba(220,38,38,0.34) 48%, rgba(220,38,38,0) 78%)',
    },
    tweak: {
      label: 'BASE SUPER POWER DMG',
      unit: 'DMG',
      min: 40,
      max: 200,
      step: 5,
      defaultValue: 85,
      presets: [50, 85, 115, 150, 200],
    },
    formatShortDetail: (v) => `${v} Base DMG (Hold 2s–6s)`,
    formatBannerText: (v) => `SUPER POWER ${v}`,
    formatEffectTextLine: (v) => `Super Power : ${v} Base DMG (Hold up to 6s)`,
  },
  'acidic-corrosion': {
    id: 'acidic-corrosion',
    label: 'ACIDIC CORROSION',
    modeTitle: 'ACIDIC CORROSION · GENERAL LAYER',
    shortDetail: '-15 HP End of Turn',
    bannerText: 'ACIDIC CORROSION',
    color: '#84cc16',
    secondary: '#d9f99d',
    glow: 'rgba(132, 204, 22, 0.96)',
    artScope: 'general',
    aura: {
      art: 'radial-gradient(circle at 50% 35%, #d9f99d 0%, #84cc16 32%, #15803d 68%, #052e16 100%)',
      ring: 'rgba(163,230,53,0.95)',
      glow: '0 0 24px rgba(132,204,22,0.95), 0 0 58px rgba(34,197,94,0.58)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(163,230,53,0.62) 0%, rgba(22,163,74,0.28) 48%, rgba(5,46,22,0) 76%)',
    },
    tweak: {
      label: 'END-OF-TURN ACID DMG',
      unit: 'DMG',
      min: 1,
      max: 200,
      step: 1,
      defaultValue: 15,
      presets: [5, 10, 15, 25, 40],
    },
    formatShortDetail: (v) => `-${v} HP End of Turn`,
    formatBannerText: (v) => `ACIDIC CORROSION · -${v}/TURN`,
    formatEffectTextLine: (v) =>
      `Acidic Corrosion (General Layer) : Target loses ${v} HP at end of each turn`,
  },
  'upgrade-super-power': {
    id: 'upgrade-super-power',
    label: 'UPGRADE SUPER POWER',
    modeTitle: 'UPGRADE SUPER POWER',
    shortDetail: '+2s Hold Cap (Max 6s)',
    bannerText: 'SUPER POWER +2s',
    color: '#f59e0b',
    secondary: '#fde68a',
    glow: 'rgba(251, 191, 36, 0.96)',
    aura: {
      art: 'radial-gradient(circle at 50% 30%, #fef9c3 0%, #f59e0b 40%, #b45309 74%, #261204 100%)',
      ring: 'rgba(253,224,71,0.95)',
      glow: '0 0 28px rgba(245,158,11,0.95), 0 0 68px rgba(249,115,22,0.58)',
      wash: 'radial-gradient(ellipse at 50% 114%, rgba(253,224,71,0.64) 0%, rgba(245,158,11,0.28) 48%, rgba(245,158,11,0) 76%)',
    },
    tweak: {
      label: 'HOLD CAP BOOST',
      unit: 's',
      min: 1,
      max: 4,
      step: 1,
      defaultValue: 2,
      presets: [1, 2, 3, 4],
    },
    formatShortDetail: (v) => `+${v}s Hold Cap (Max 6s)`,
    formatBannerText: (v) => `SUPER CAP +${v}s`,
    formatEffectTextLine: (v) => `Upgrade Super Power : +${v}s Hold Cap (Max 6s)`,
  },
};

/** All non-strike effects in the game, collected in the Effect Gallery. */
export const EFFECT_GALLERY_IDS: WheelEffectId[] = [
  'acidic-corrosion',
  'draw',
  'drag',
  'super-power',
  'upgrade-super-power',
  'heal',
  'shield',
  'burn',
  'curse',
  'overcharge',
  'poison',
  'drain',
  'blood',
  'fury',
  'thorns',
  'crit',
  'summon-burst',
  'summon-bless',
  'transform',
];

export const EFFECT_GALLERY_ITEMS: WheelEffectMeta[] = EFFECT_GALLERY_IDS.map(
  (id) => WHEEL_EFFECT_META[id]
);

/** Clamp a slot trigger duration in ms into the slot's allowed slider window (up to 6.0s for Super Power, 3.0s otherwise). */
export function clampSlotDurationMs(
  ms: number | null | undefined,
  effectId?: WheelEffectId | null
): number {
  const maxMs = maxSlotDurationMsForEffect(effectId);
  if (typeof ms !== 'number' || !Number.isFinite(ms)) {
    return effectId === 'super-power' ? MAX_SUPER_POWER_DURATION_MS : DEFAULT_SLOT_DURATION_MS;
  }
  return Math.max(MIN_SLOT_DURATION_MS, Math.min(maxMs, Math.round(ms)));
}

/** Clamp a per-slot tweaked value into the effect's configured bounds. */
export function clampSlotValue(
  effectId: WheelEffectId | null | undefined,
  value: number | undefined
): number | undefined {
  if (!effectId) return undefined;
  const spec = WHEEL_EFFECT_META[effectId]?.tweak;
  if (!spec) return undefined;
  if (typeof value !== 'number' || !Number.isFinite(value)) return spec.defaultValue;
  return Math.max(spec.min, Math.min(spec.max, Math.round(value)));
}

/** Resolve the active numeric value for a wheel slot (falling back to effect default). */
export function resolveSlotValue(
  slot: Pick<CardWheelSlot, 'effectId' | 'value'> | null | undefined,
  fallbackEffectId?: WheelEffectId
): number {
  const eff = slot?.effectId ?? fallbackEffectId ?? 'strike';
  const spec = WHEEL_EFFECT_META[eff]?.tweak;
  if (!spec) return 0;
  return clampSlotValue(eff, slot?.value) ?? spec.defaultValue;
}

/** Resolve required survival turns for a transform slot. */
export function getSlotRequiredTurns(
  slot: Pick<CardWheelSlot, 'effectId' | 'requiredTurns' | 'value'> | null | undefined
): number {
  if (!slot || slot.effectId !== 'transform') return 0;
  const raw = slot.requiredTurns ?? slot.value ?? 2;
  return clampSlotValue('transform', raw) ?? 2;
}

/** Generate clean Card Effect description lines from a card's configured slots (empty if none). */
export function buildEffectTextFromSlots(slots: CardWheelSlot[]): string {
  const lines: string[] = [];
  for (const slot of slots) {
    if (!slot || !slot.enabled || !slot.effectId || slot.effectId === 'strike') continue;
    const meta = WHEEL_EFFECT_META[slot.effectId];
    if (!meta) continue;
    if (slot.effectId === 'transform') {
      const reqTurns = getSlotRequiredTurns(slot);
      const targetLvlMatch = slot.targetCardId?.match(/lvl(\d+)/i);
      const targetTag = targetLvlMatch ? `LVL ${targetLvlMatch[1]}` : 'Next LVL';
      lines.push(
        reqTurns <= 0
          ? `Transform : Evolve -> ${targetTag}`
          : `Transform : ${targetTag} (Survive ${reqTurns} ${reqTurns === 1 ? 'Turn' : 'Turns'})`
      );
      continue;
    }
    const val = resolveSlotValue(slot);
    const line = meta.formatEffectTextLine(val);
    if (line) lines.push(line);
  }
  return lines.join('\n');
}

/** Map legacy EffectModeId to the new WheelEffectId. */
export function modeIdToWheelEffect(mode: EffectModeId | null | undefined): WheelEffectId {
  switch (mode) {
    case 'heal':
      return 'heal';
    case 'shield':
      return 'shield';
    case 'lightning':
      return 'overcharge';
    case 'curse':
      return 'curse';
    case 'strike':
    default:
      return 'strike';
  }
}

/** Map WheelEffectId back to legacy EffectModeId for attackVisuals/tests. */
export function wheelEffectToModeId(effectId: WheelEffectId | null | undefined): EffectModeId {
  switch (effectId) {
    case 'heal':
    case 'blood':
    case 'summon-bless':
      return 'heal';
    case 'shield':
    case 'thorns':
      return 'shield';
    case 'curse':
    case 'drain':
    case 'poison':
    case 'acidic-corrosion':
    case 'summon-burst':
      return 'curse';
    case 'overcharge':
    case 'draw':
    case 'transform':
    case 'upgrade-super-power':
      return 'lightning';
    case 'burn':
    case 'fury':
    case 'crit':
    case 'drag':
    case 'super-power':
    case 'strike':
    default:
      return 'strike';
  }
}

/** Total battlefield drags allowed per turn for a card from enabled 'drag' wheel slots. */
export function getCardDragsPerTurn(
  card?: Pick<
    CardData,
    'effectSlots' | 'effectTrigger' | 'attackMode' | 'drawOnSummon'
  > | null
): number {
  if (!card) return 0;
  const slots = getCardWheelSlots(card);
  let total = 0;
  for (const slot of slots) {
    if (slot.enabled && slot.effectId === 'drag') {
      total += resolveSlotValue(slot, 'drag');
    }
  }
  return total;
}

/** Build the default 5 wheel slots for a card (Slot 1 = Strike enabled, Slots 2..5 empty or migrated). */
export function getCardWheelSlots(
  card?: (Pick<
    CardData,
    'effectSlots' | 'effectTrigger' | 'attackMode' | 'drawOnSummon'
  > &
    Partial<Pick<CardData, 'id' | 'artKey' | 'name'>>) | null
): CardWheelSlot[] {
  // Extract Auto LVL 3 characters with a generated Extract Z3 full-body hero sprite get the
  // Extract Z3 Super Power channel by default: Slot 2 Super Power (hold up to 6s) and
  // Slot 3 Upgrade Super Power (+2s cap per cast).
  const lvl3Family = card ? extractAutoLvl3FamilyFromCard(card) : null;
  const lvl3Asset = lvl3Family ? EXTRACT_AUTO_LVL3_STRIKES[lvl3Family] : undefined;
  const lvl3HasZ3Hero = Boolean(lvl3Asset?.z3HeroUrl);

  if (card?.effectSlots && Array.isArray(card.effectSlots) && card.effectSlots.length === 5) {
    const mapped: CardWheelSlot[] = card.effectSlots.map((slot, idx) => {
      const slotNumber = (idx + 1) as 1 | 2 | 3 | 4 | 5;
      if (slotNumber === 1) {
        return {
          slotNumber: 1,
          effectId: 'strike',
          enabled: typeof slot?.enabled === 'boolean' ? slot.enabled : true,
          durationMs: clampSlotDurationMs(slot?.durationMs),
        };
      }
      const effectId =
        slot?.effectId && slot.effectId in WHEEL_EFFECT_META ? slot.effectId : null;
      const clampedValue =
        effectId === 'transform'
          ? getSlotRequiredTurns({
              effectId: 'transform',
              requiredTurns: slot?.requiredTurns,
              value: slot?.value,
            })
          : clampSlotValue(effectId, slot?.value);
      return {
        slotNumber,
        effectId,
        enabled: effectId !== null && slot?.enabled !== false,
        durationMs: clampSlotDurationMs(slot?.durationMs, effectId),
        value: clampedValue,
        ...(effectId === 'transform'
          ? {
              requiredTurns: clampedValue,
              ...(slot?.targetCardId ? { targetCardId: slot.targetCardId } : {}),
            }
          : {}),
      };
    });
    // Uncustomized LVL 3 wheel shells inherit the Extract Z3 Super Power channels.
    if (
      lvl3HasZ3Hero &&
      mapped.slice(1).every((s) => !s.effectId || !s.enabled)
    ) {
      mapped[1] = {
        slotNumber: 2,
        effectId: 'super-power',
        enabled: true,
        durationMs: clampSlotDurationMs(6000, 'super-power'),
        value: clampSlotValue('super-power', 85),
      };
      mapped[2] = {
        slotNumber: 3,
        effectId: 'upgrade-super-power',
        enabled: true,
        durationMs: clampSlotDurationMs(1600, 'upgrade-super-power'),
        value: clampSlotValue('upgrade-super-power', 2),
      };
    }
    return mapped;
  }

  const base: CardWheelSlot[] = [
    { slotNumber: 1, effectId: 'strike', enabled: true, durationMs: DEFAULT_SLOT_DURATION_MS },
    lvl3HasZ3Hero
      ? { slotNumber: 2, effectId: 'super-power', enabled: true, durationMs: 6000, value: 85 }
      : { slotNumber: 2, effectId: null, enabled: false, durationMs: DEFAULT_SLOT_DURATION_MS },
    lvl3HasZ3Hero
      ? {
          slotNumber: 3,
          effectId: 'upgrade-super-power',
          enabled: true,
          durationMs: 1600,
          value: 2,
        }
      : { slotNumber: 3, effectId: null, enabled: false, durationMs: DEFAULT_SLOT_DURATION_MS },
    { slotNumber: 4, effectId: null, enabled: false, durationMs: DEFAULT_SLOT_DURATION_MS },
    { slotNumber: 5, effectId: null, enabled: false, durationMs: DEFAULT_SLOT_DURATION_MS },
  ];

  // If a card had a legacy non-strike Effect Trigger saved, preserve it into Slot 2 automatically.
  const legacyMode = card?.effectTrigger?.mode ?? card?.attackMode;
  if (legacyMode && legacyMode !== 'strike') {
    const mapped = modeIdToWheelEffect(legacyMode);
    base[1] = {
      slotNumber: 2,
      effectId: mapped,
      enabled: true,
      durationMs: clampSlotDurationMs(card?.effectTrigger?.durationMs),
      value: clampSlotValue(mapped, undefined),
    };
  }

  return base;
}

export function isWheelSlotActive(slot: CardWheelSlot | undefined | null): boolean {
  return Boolean(slot && slot.enabled && slot.effectId !== null);
}

/** Whether a wheel slot is unlocked for selection & activation given turns survived on the battlefield. */
export function isWheelSlotUnlocked(
  slot: CardWheelSlot | undefined | null,
  turnsSurvived?: number
): boolean {
  if (!isWheelSlotActive(slot) || !slot) return false;
  if (slot.effectId === 'transform') {
    if (turnsSurvived === undefined) return true;
    return turnsSurvived >= getSlotRequiredTurns(slot);
  }
  return true;
}

/**
 * Step to the next active (and unlocked, when turnsSurvived is supplied) slot in the 5-slot wheel,
 * skipping empty, disabled, or mission-locked slots cleanly.
 */
export function stepNonEmptyWheelSlot(
  slots: CardWheelSlot[],
  currentIndex: number,
  dir: 1 | -1,
  turnsSurvived?: number
): number {
  const count = slots.length || 5;
  for (let step = 1; step <= count; step++) {
    const candidate = (((currentIndex + dir * step) % count) + count) % count;
    if (isWheelSlotUnlocked(slots[candidate], turnsSurvived)) {
      return candidate;
    }
  }
  return ((currentIndex % count) + count) % count;
}

export function findFirstActiveWheelSlot(slots: CardWheelSlot[], turnsSurvived?: number): number {
  const idx = slots.findIndex((s) => isWheelSlotUnlocked(s, turnsSurvived));
  return idx >= 0 ? idx : 0;
}

export function auraForWheelEffect(effectId: WheelEffectId | null | undefined): VisualArtAura | null {
  if (!effectId) return null;
  return WHEEL_EFFECT_META[effectId]?.aura ?? null;
}

/** The five legacy effect modes, in scroll-wheel order. */
export const EFFECT_MODE_IDS: EffectModeId[] = ['strike', 'heal', 'shield', 'lightning', 'curse'];

/** Legacy CSS-gradient aura tables removed — Extract Y 6-layer VFX & 5-slot wheel handle all visuals. */
export const NO_VISUAL_ART: VisualArtOption = {
  id: 'none',
  label: 'NO VISUAL ARTWORK',
  gradient: 'linear-gradient(160deg, #17130f 0%, #0d0b09 100%)',
};

export const VISUAL_ART_OPTIONS_BY_MODE: Record<EffectModeId, VisualArtOption[]> = {
  strike: [],
  heal: [],
  shield: [],
  lightning: [],
  curse: [],
};

export const ALL_VISUAL_ART_OPTIONS: VisualArtOption[] = [NO_VISUAL_ART];

export function visualArtOptionById(_artId: VisualArtId | null | undefined): VisualArtOption | null {
  return null;
}

export function visualAuraForId(_artId: VisualArtId | null | undefined): VisualArtAura | null {
  return null;
}

export function visualArtOptionsFor(_mode: EffectModeId | null): VisualArtOption[] {
  return [];
}

export function isVisualArtForMode(_mode: EffectModeId | null, art: VisualArtId): boolean {
  return art === 'none';
}

export function sanitizeArtByMode(_raw: EffectArtByMode | undefined): EffectArtByMode {
  return {};
}

export function effectAuraForMode(
  _card: Pick<CardData, 'effectArtByMode' | 'effectTrigger'> | null | undefined,
  _mode: EffectModeId | null
): VisualArtAura | null {
  return null;
}

export function effectDurationForMode(
  card: Pick<CardData, 'effectDurationByMode' | 'effectTrigger'> | null | undefined,
  mode: EffectModeId | null
): number | null {
  if (!card || !mode) return null;
  const savedDuration = card.effectDurationByMode?.[mode];
  return savedDuration !== undefined ? savedDuration : null;
}

export function cardWheelAura(
  _card: Pick<CardData, 'effectArtByWheel' | 'effectArtByMode' | 'effectTrigger'> | null | undefined,
  _effectId: WheelEffectId | null | undefined
): VisualArtAura | null {
  return null;
}

/** Resolves trigger visual duration (ms or null for infinite) for a card's wheel ability. */
export function cardWheelDurationMs(
  card:
    | Pick<CardData, 'effectDurationByWheel' | 'effectDurationByMode' | 'effectTrigger'>
    | null
    | undefined,
  effectId: WheelEffectId | null | undefined,
  fallbackMs: number | null = DEFAULT_SLOT_DURATION_MS
): number | null {
  if (!card || !effectId) return fallbackMs;
  const wheelDur = card.effectDurationByWheel?.[effectId];
  if (wheelDur !== undefined) return wheelDur;
  const modeDur = effectDurationForMode(card, wheelEffectToModeId(effectId));
  if (modeDur !== null) return modeDur;
  return fallbackMs;
}
