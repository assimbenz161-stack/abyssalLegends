import type {
  ActiveBoardTargetImpact,
  EffectModeId,
  SkillVfxType,
  TargetImpactArtworkId,
  TargetImpactConfig,
  TargetImpactEffectId,
  TargetImpactTiming,
  TargetImpactsMap,
  WheelEffectId,
} from '../types/game';

export const TARGET_IMPACTS_STORAGE_KEY = 'abyssal_target_impacts_v2';
const LEGACY_TARGET_IMPACTS_STORAGE_KEY = 'abyssal_target_impacts_v1';

export interface TargetImpactEffectMeta {
  id: TargetImpactEffectId;
  title: string;
  subtitle: string;
  badgeLabel: string;
  accentColor: string;
  secondaryColor: string;
  vfxType: SkillVfxType;
  wheelEffectId: WheelEffectId;
  defaultTickDamage: number;
  defaultTickHeal: number;
  defaultTurns: number;
  beneficial: boolean;
}

export const TARGET_IMPACT_EFFECTS: TargetImpactEffectMeta[] = [
  {
    id: 'strike',
    title: 'STRIKE MODE',
    subtitle: 'Default Attack · Impact effect',
    badgeLabel: 'STRIKE MODE',
    accentColor: '#f59e0b',
    secondaryColor: '#fde68a',
    vfxType: 'slash',
    wheelEffectId: 'strike',
    defaultTickDamage: 25,
    defaultTickHeal: 0,
    defaultTurns: 1,
    beneficial: false,
  },
  {
    id: 'heal',
    title: 'HEAL UNIT',
    subtitle: '+200 HP',
    badgeLabel: 'HEAL UNIT',
    accentColor: '#22c55e',
    secondaryColor: '#bbf7d0',
    vfxType: 'shield',
    wheelEffectId: 'heal',
    defaultTickDamage: 0,
    defaultTickHeal: 65,
    defaultTurns: 3,
    beneficial: true,
  },
  {
    id: 'shield',
    title: 'GAIN SHIELD',
    subtitle: '+180 Shield',
    badgeLabel: 'GAIN SHIELD',
    accentColor: '#3b82f6',
    secondaryColor: '#bfdbfe',
    vfxType: 'shield',
    wheelEffectId: 'shield',
    defaultTickDamage: 0,
    defaultTickHeal: 35,
    defaultTurns: 3,
    beneficial: true,
  },
  {
    id: 'burn',
    title: 'BURN TARGET',
    subtitle: '+45 Burn · Continuous burning visual & tick',
    badgeLabel: 'BURN TARGET',
    accentColor: '#f97316',
    secondaryColor: '#fef08a',
    vfxType: 'flame',
    wheelEffectId: 'burn',
    defaultTickDamage: 45,
    defaultTickHeal: 0,
    defaultTurns: 3,
    beneficial: false,
  },
  {
    id: 'curse',
    title: 'CURSE ENEMY',
    subtitle: 'Hex -25% ATK',
    badgeLabel: 'CURSE ENEMY',
    accentColor: '#a855f7',
    secondaryColor: '#e9d5ff',
    vfxType: 'skull',
    wheelEffectId: 'curse',
    defaultTickDamage: 30,
    defaultTickHeal: 0,
    defaultTurns: 3,
    beneficial: false,
  },
  {
    id: 'overcharge',
    title: 'OVERCHARGE',
    subtitle: '+35% ATK Surge',
    badgeLabel: 'OVERCHARGE',
    accentColor: '#0891b2',
    secondaryColor: '#a5f3fc',
    vfxType: 'lightning',
    wheelEffectId: 'overcharge',
    defaultTickDamage: 35,
    defaultTickHeal: 0,
    defaultTurns: 2,
    beneficial: false,
  },
  {
    id: 'poison',
    title: 'VENOM FANG',
    subtitle: '+35 Poison',
    badgeLabel: 'VENOM FANG',
    accentColor: '#16a34a',
    secondaryColor: '#bbf7d0',
    vfxType: 'poison',
    wheelEffectId: 'poison',
    defaultTickDamage: 35,
    defaultTickHeal: 0,
    defaultTurns: 3,
    beneficial: false,
  },
  {
    id: 'acidic-corrosion',
    title: 'ACIDIC CORROSION',
    subtitle: 'General Layer · Target loses tweaked HP at End of Turn',
    badgeLabel: 'ACIDIC CORROSION',
    accentColor: '#84cc16',
    secondaryColor: '#d9f99d',
    vfxType: 'poison',
    wheelEffectId: 'acidic-corrosion',
    defaultTickDamage: 15,
    defaultTickHeal: 0,
    defaultTurns: 3,
    beneficial: false,
  },
  {
    id: 'drain',
    title: 'VOID DRAIN',
    subtitle: '90 Void + Heal',
    badgeLabel: 'VOID DRAIN',
    accentColor: '#7c3aed',
    secondaryColor: '#e9d5ff',
    vfxType: 'void',
    wheelEffectId: 'drain',
    defaultTickDamage: 35,
    defaultTickHeal: 0,
    defaultTurns: 3,
    beneficial: false,
  },
];

export interface TargetImpactArtworkOption {
  id: TargetImpactArtworkId;
  title: string;
  shortName: string;
  description: string;
  footerNote: string;
  effects: TargetImpactEffectId[];
  primaryColor: string;
  secondaryColor: string;
  emberColor: string;
  smokeColor: string;
  /** True when this artwork is a general reusable overlay layer usable on any card. */
  isGeneralLayer?: boolean;
  styleKind: 'flame' | 'hellfire' | 'smoke' | 'volcanic' | 'slash' | 'radiance' | 'aegis' | 'hex' | 'lightning' | 'venom' | 'acid-corrosion' | 'void' | 'none';
}

export const TARGET_IMPACT_ARTWORKS: TargetImpactArtworkOption[] = [
  {
    id: 'fire-burning',
    title: 'FIRE BURNING ART',
    shortName: 'Fire Burning',
    description: 'Roaring fire, embers and burning ash',
    footerNote: '(Roaring flames, embers & smoke)',
    effects: ['burn', 'strike', 'overcharge'],
    primaryColor: '#f97316',
    secondaryColor: '#fde047',
    emberColor: '#fb923c',
    smokeColor: 'rgba(120, 53, 15, 0.42)',
    styleKind: 'flame',
  },
  {
    id: 'hellfire-conflagration',
    title: 'HELLFIRE CONFLAGRATION',
    shortName: 'Hellfire Conflagration',
    description: 'Heavy demonic fire storm with smoke',
    footerNote: '(Heavy demonic fire storm & dark soot)',
    effects: ['burn', 'curse', 'drain'],
    primaryColor: '#ea580c',
    secondaryColor: '#fca5a5',
    emberColor: '#ef4444',
    smokeColor: 'rgba(68, 22, 18, 0.56)',
    styleKind: 'hellfire',
  },
  {
    id: 'ember-smoke',
    title: 'EMBER SMOKE',
    shortName: 'Ember Smoke',
    description: 'Smoldering ember ash and trail',
    footerNote: '(Smoldering ash, cinders & rising smoke)',
    effects: ['burn', 'poison', 'curse'],
    primaryColor: '#fb923c',
    secondaryColor: '#fed7aa',
    emberColor: '#f59e0b',
    smokeColor: 'rgba(82, 82, 91, 0.55)',
    styleKind: 'smoke',
  },
  {
    id: 'volcanic-rupture',
    title: 'VOLCANIC RUPTURE',
    shortName: 'Volcanic Rupture',
    description: 'Cracking molten magma ground bursts',
    footerNote: '(Molten magma cracks & ember eruptions)',
    effects: ['burn', 'strike', 'overcharge'],
    primaryColor: '#dc2626',
    secondaryColor: '#facc15',
    emberColor: '#f97316',
    smokeColor: 'rgba(69, 10, 10, 0.48)',
    styleKind: 'volcanic',
  },
  {
    id: 'crimson-slash-impact',
    title: 'CRIMSON SLASH BURN',
    shortName: 'Crimson Slash Burn',
    description: 'Razor crimson arcs & scorched edge sparks',
    footerNote: '(Blazing sword trails & impact sparks)',
    effects: ['strike', 'overcharge'],
    primaryColor: '#ef4444',
    secondaryColor: '#fde047',
    emberColor: '#f87171',
    smokeColor: 'rgba(80, 16, 22, 0.35)',
    styleKind: 'slash',
  },
  {
    id: 'divine-radiance',
    title: 'DIVINE RADIANCE',
    shortName: 'Divine Radiance',
    description: 'Emerald & golden restoration motes rising',
    footerNote: '(Luminous mending runes & soft glow)',
    effects: ['heal'],
    primaryColor: '#22c55e',
    secondaryColor: '#fef08a',
    emberColor: '#4ade80',
    smokeColor: 'rgba(20, 83, 45, 0.34)',
    styleKind: 'radiance',
  },
  {
    id: 'aegis-barrier',
    title: 'AEGIS BARRIER WARD',
    shortName: 'Aegis Barrier Ward',
    description: 'Hexagonal runic sapphire armor shell',
    footerNote: '(Shimmering barrier crest &warding light)',
    effects: ['shield', 'heal'],
    primaryColor: '#3b82f6',
    secondaryColor: '#bae6fd',
    emberColor: '#60a5fa',
    smokeColor: 'rgba(30, 58, 138, 0.38)',
    styleKind: 'aegis',
  },
  {
    id: 'soul-hex-miasma',
    title: 'SOUL HEX MIASMA',
    shortName: 'Soul Hex Miasma',
    description: 'Orbiting spectral flames & abyssal curse mist',
    footerNote: '(Haunting violet flames & hex runes)',
    effects: ['curse', 'drain'],
    primaryColor: '#a855f7',
    secondaryColor: '#f0abfc',
    emberColor: '#c084fc',
    smokeColor: 'rgba(59, 7, 100, 0.5)',
    styleKind: 'hex',
  },
  {
    id: 'storm-surge-arc',
    title: 'STORM SURGE ARC',
    shortName: 'Storm Surge Arc',
    description: 'Crackling amber-cyan lightning arcs & static',
    footerNote: '(High-voltage surge bolts & sparks)',
    effects: ['overcharge', 'strike'],
    primaryColor: '#eab308',
    secondaryColor: '#7dd3fc',
    emberColor: '#facc15',
    smokeColor: 'rgba(14, 116, 144, 0.35)',
    styleKind: 'lightning',
  },
  {
    id: 'venom-cloud',
    title: 'VENOM TOXIN CLOUD',
    shortName: 'Venom Toxin Cloud',
    description: 'Bubbling corrosive emerald poison haze',
    footerNote: '(Corrosive droplets & toxic vapor)',
    effects: ['poison'],
    primaryColor: '#10b981',
    secondaryColor: '#bef264',
    emberColor: '#34d399',
    smokeColor: 'rgba(6, 78, 59, 0.5)',
    styleKind: 'venom',
  },
  {
    id: 'acidic-corrosion-layer',
    title: 'ACIDIC CORROSION (GENERAL LAYER)',
    shortName: 'Acidic Corrosion',
    description: 'Reusable toxic-lime corroding border layer for any card',
    footerNote: '(General Layer — works on any card border)',
    effects: ['acidic-corrosion', 'poison', 'curse', 'burn', 'strike'],
    primaryColor: '#84cc16',
    secondaryColor: '#d9f99d',
    emberColor: '#a3e635',
    smokeColor: 'rgba(20, 83, 45, 0.48)',
    isGeneralLayer: true,
    styleKind: 'acid-corrosion',
  },
  {
    id: 'void-corruption',
    title: 'VOID CORRUPTION',
    shortName: 'Void Corruption',
    description: 'Siphoning shadow tendrils & violet embers',
    footerNote: '(Draining void tendrils & dark embers)',
    effects: ['drain', 'curse'],
    primaryColor: '#9333ea',
    secondaryColor: '#f5d0fe',
    emberColor: '#d946ef',
    smokeColor: 'rgba(46, 16, 101, 0.55)',
    styleKind: 'void',
  },
  {
    id: 'none',
    title: 'NO CONTINUOUS ART',
    shortName: 'None',
    description: 'Disable continuous overlay visual on target',
    footerNote: '(Visual overlay disabled)',
    effects: ['strike', 'heal', 'shield', 'burn', 'curse', 'overcharge', 'poison', 'acidic-corrosion', 'drain'],
    primaryColor: '#78716c',
    secondaryColor: '#d6d3d1',
    emberColor: '#a8a29e',
    smokeColor: 'rgba(28, 25, 23, 0.25)',
    styleKind: 'none',
  },
];

export const TARGET_IMPACT_TIMING_LABELS: Record<TargetImpactTiming, string> = {
  'start-of-turn': 'Start of Turn',
  'end-of-turn': 'End of Turn',
  always: 'Always Animated',
};

export const DEFAULT_TARGET_IMPACTS: TargetImpactsMap = {
  strike: {
    effectId: 'strike',
    artworkId: 'crimson-slash-impact',
    timing: 'end-of-turn',
    speed: 1.25,
    transparency: 85,
  },
  heal: {
    effectId: 'heal',
    artworkId: 'divine-radiance',
    timing: 'start-of-turn',
    speed: 1.0,
    transparency: 85,
  },
  shield: {
    effectId: 'shield',
    artworkId: 'aegis-barrier',
    timing: 'always',
    speed: 1.0,
    transparency: 85,
  },
  burn: {
    effectId: 'burn',
    artworkId: 'fire-burning',
    timing: 'start-of-turn',
    speed: 1.25,
    transparency: 85,
  },
  curse: {
    effectId: 'curse',
    artworkId: 'soul-hex-miasma',
    timing: 'start-of-turn',
    speed: 1.0,
    transparency: 85,
  },
  overcharge: {
    effectId: 'overcharge',
    artworkId: 'storm-surge-arc',
    timing: 'always',
    speed: 1.25,
    transparency: 85,
  },
  poison: {
    effectId: 'poison',
    artworkId: 'acidic-corrosion-layer',
    timing: 'start-of-turn',
    speed: 1.0,
    transparency: 92,
  },
  'acidic-corrosion': {
    effectId: 'acidic-corrosion',
    artworkId: 'acidic-corrosion-layer',
    timing: 'end-of-turn',
    speed: 1.0,
    transparency: 92,
  },
  drain: {
    effectId: 'drain',
    artworkId: 'void-corruption',
    timing: 'end-of-turn',
    speed: 1.25,
    transparency: 85,
  },
};

export function targetImpactEffectMeta(id: TargetImpactEffectId): TargetImpactEffectMeta {
  return (
    TARGET_IMPACT_EFFECTS.find((e) => e.id === id) ?? TARGET_IMPACT_EFFECTS[3] // burn fallback
  );
}

export function targetImpactArtworkById(id: TargetImpactArtworkId): TargetImpactArtworkOption {
  return (
    TARGET_IMPACT_ARTWORKS.find((a) => a.id === id) ?? TARGET_IMPACT_ARTWORKS[0]
  );
}

export function artworksForImpactEffect(effectId: TargetImpactEffectId): TargetImpactArtworkOption[] {
  const matching = TARGET_IMPACT_ARTWORKS.filter(
    (a) => a.id !== 'none' && a.effects.includes(effectId)
  );
  const noneOpt = TARGET_IMPACT_ARTWORKS.find((a) => a.id === 'none');
  return noneOpt ? [...matching, noneOpt] : matching;
}

export function clampImpactSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1.25;
  return Math.round(Math.min(2.0, Math.max(0.5, speed)) * 100) / 100;
}

export function clampImpactTransparency(val: number): number {
  if (!Number.isFinite(val)) return 85;
  return Math.round(Math.min(100, Math.max(20, val)));
}

export function sanitizeTargetImpacts(raw: unknown): TargetImpactsMap {
  const base: TargetImpactsMap = { ...DEFAULT_TARGET_IMPACTS };
  if (!raw || typeof raw !== 'object') return base;
  const parsed = raw as Partial<Record<TargetImpactEffectId, Partial<TargetImpactConfig>>>;
  for (const eff of TARGET_IMPACT_EFFECTS) {
    const saved = parsed?.[eff.id];
    if (!saved) continue;
    const validArtwork = TARGET_IMPACT_ARTWORKS.some((a) => a.id === saved.artworkId)
      ? (saved.artworkId as TargetImpactArtworkId)
      : base[eff.id].artworkId;
    const validTiming: TargetImpactTiming =
      saved.timing === 'start-of-turn' ||
      saved.timing === 'end-of-turn' ||
      saved.timing === 'always'
        ? saved.timing
        : base[eff.id].timing;
    base[eff.id] = {
      effectId: eff.id,
      artworkId: validArtwork,
      timing: validTiming,
      speed: clampImpactSpeed(saved.speed ?? base[eff.id].speed),
      transparency: clampImpactTransparency(saved.transparency ?? base[eff.id].transparency),
    };
  }
  return base;
}

export function loadPersistedTargetImpacts(): TargetImpactsMap {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_TARGET_IMPACTS };
    const rawV2 = localStorage.getItem(TARGET_IMPACTS_STORAGE_KEY);
    if (rawV2) return sanitizeTargetImpacts(JSON.parse(rawV2));
    const rawLegacy = localStorage.getItem(LEGACY_TARGET_IMPACTS_STORAGE_KEY);
    if (!rawLegacy) return { ...DEFAULT_TARGET_IMPACTS };
    const migrated = sanitizeTargetImpacts(JSON.parse(rawLegacy));
    if (migrated.poison.artworkId === 'venom-cloud') {
      migrated.poison = {
        ...migrated.poison,
        artworkId: 'acidic-corrosion-layer',
        transparency: 92,
      };
    }
    if (migrated['acidic-corrosion'].timing === 'always') {
      migrated['acidic-corrosion'] = {
        ...migrated['acidic-corrosion'],
        timing: 'end-of-turn',
      };
    }
    localStorage.setItem(TARGET_IMPACTS_STORAGE_KEY, JSON.stringify(migrated));
    return migrated;
  } catch {
    return { ...DEFAULT_TARGET_IMPACTS };
  }
}

export function savePersistedTargetImpacts(map: TargetImpactsMap): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TARGET_IMPACTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota failures
  }
}

export function wheelEffectToTargetImpactId(effectId?: WheelEffectId | null): TargetImpactEffectId | null {
  switch (effectId) {
    case 'strike':
    case 'crit':
    case 'summon-burst':
      return 'strike';
    case 'heal':
    case 'summon-bless':
      return 'heal';
    case 'shield':
    case 'thorns':
      return 'shield';
    case 'burn':
      return 'burn';
    case 'curse':
      return 'curse';
    case 'overcharge':
    case 'fury':
      return 'overcharge';
    case 'poison':
      return 'poison';
    case 'acidic-corrosion':
      return 'acidic-corrosion';
    case 'drain':
    case 'blood':
      return 'drain';
    default:
      return null;
  }
}

export function effectModeToTargetImpactId(mode?: EffectModeId | null): TargetImpactEffectId | null {
  switch (mode) {
    case 'heal':
      return 'heal';
    case 'shield':
      return 'shield';
    case 'curse':
      return 'curse';
    case 'lightning':
      return 'overcharge';
    case 'strike':
    default:
      return null;
  }
}

export function createActiveBoardTargetImpact(
  effectId: TargetImpactEffectId,
  sourceCardName: string,
  map?: TargetImpactsMap,
  tickDamageOverride?: number
): ActiveBoardTargetImpact | null {
  const cfg = (map ?? DEFAULT_TARGET_IMPACTS)[effectId];
  if (!cfg || cfg.artworkId === 'none') return null;
  const meta = targetImpactEffectMeta(effectId);
  const resolvedTickDamage =
    typeof tickDamageOverride === 'number' && Number.isFinite(tickDamageOverride)
      ? Math.max(0, Math.round(tickDamageOverride))
      : meta.defaultTickDamage;
  return {
    effectId,
    artworkId: cfg.artworkId,
    timing: cfg.timing,
    speed: clampImpactSpeed(cfg.speed),
    transparency: clampImpactTransparency(cfg.transparency),
    turnsRemaining: meta.defaultTurns,
    tickDamage: resolvedTickDamage,
    tickHeal: meta.defaultTickHeal,
    sourceCardName,
  };
}

export function formatImpactSpeedLabel(speed: number): string {
  const rounded = Math.round(speed * 100) / 100;
  return `${Number.isInteger(rounded) ? `${rounded}.0` : String(rounded)}x`;
}
