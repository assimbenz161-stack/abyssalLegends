import type {
  BattlefieldVfxCategoryId,
  BattlefieldVfxConfigMap,
  BattlefieldVfxSlotConfig,
} from '../types/game';

export const EXTRACT_Y_PRESET_SHEET_URL = '/assets/aistudio/image_bf724064.png';
export const BATTLEFIELD_VFX_STORAGE_KEY = 'abyssal_battlefield_vfx_extract_y_v1';
export const BATTLEFIELD_VFX_EVENT = 'abyssal-battlefield-vfx-updated';

export const EXTRACT_Y_TEXTURE_URLS = {
  summoningFloorCircle: '/assets/vfx/extract_y/1_summoning_floor_circle.webp',
  summoningVortexPillar: '/assets/vfx/extract_y/1_summoning_vortex_pillar.webp',
  abilityBannerCrest: '/assets/vfx/extract_y/2_ability_banner_crest.webp',
  abilityLightningBurst: '/assets/vfx/extract_y/2_ability_lightning_burst.webp',
  deathShatterEmbers: '/assets/vfx/extract_y/3_death_shatter_embers.webp',
  deathSkullSpirit: '/assets/vfx/extract_y/3_death_skull_spirit.webp',
  touchedHexSphere: '/assets/vfx/extract_y/4_touched_hex_sphere.webp',
  touchedFrontRibbons: '/assets/vfx/extract_y/4_touched_front_ribbons.webp',
  scrollRuneRing: '/assets/vfx/extract_y/5_scroll_rune_ring.webp',
  scrollVioletTendrils: '/assets/vfx/extract_y/5_scroll_violet_tendrils.webp',
  impactSparksRim: '/assets/vfx/extract_y/6_impact_sparks_rim.webp',
  impactPlasmaSlash: '/assets/vfx/extract_y/6_impact_plasma_slash.webp',
} as const;

let extractYPreloaded = false;

export function preloadExtractYVfxTextures(): void {
  if (extractYPreloaded || typeof window === 'undefined' || typeof Image === 'undefined') {
    return;
  }
  extractYPreloaded = true;
  for (const url of Object.values(EXTRACT_Y_TEXTURE_URLS)) {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
  }
}

export interface BattlefieldVfxPresetOption {
  id: string;
  label: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
}

export interface BattlefieldVfxCategoryMeta {
  id: BattlefieldVfxCategoryId;
  panelNumber: number;
  title: string;
  badgeLabel: string;
  summary: string;
  extractedComponents: string[];
  presets: BattlefieldVfxPresetOption[];
}

export const EXTRACT_Y_CATEGORIES: BattlefieldVfxCategoryMeta[] = [
  {
    id: 'summoning-effect',
    panelNumber: 1,
    title: 'SUMMONING EFFECT',
    badgeLabel: 'RUNIC PORTAL & VORTEX',
    summary:
      'Perspective glowing runic magic circle on the battlefield floor, vertical golden light pillar behind the card, and a swirling flame vortex with rising embers.',
    extractedComponents: [
      'Perspective Runic Magic Circle (Hexagram + Glyph Rings)',
      'Vertical Radiant Light Pillar',
      'Swirling Flame Vortex & Rising Embers',
    ],
    presets: [
      {
        id: 'magma-ritual',
        label: 'Magma Ritual (Extract Y)',
        description: 'Signature fiery gold runic circle, amber light pillar, and blazing vortex.',
        primaryColor: '#f97316',
        secondaryColor: '#fde047',
      },
      {
        id: 'abyssal-rift',
        label: 'Abyssal Void Rift',
        description: 'Deep violet runic sigil, amethyst beam pillar, and shadow vortex.',
        primaryColor: '#a855f7',
        secondaryColor: '#e9d5ff',
      },
      {
        id: 'frost-glacier',
        label: 'Frostveil Conjuration',
        description: 'Icy sapphire runic floor circle, crystal spire beam, and frost swirl.',
        primaryColor: '#38bdf8',
        secondaryColor: '#e0f2fe',
      },
      {
        id: 'solar-ascension',
        label: 'Solar Ascension',
        description: 'Radiant celestial gold sigils with blinding sanctuary pillar.',
        primaryColor: '#eab308',
        secondaryColor: '#fef9c3',
      },
    ],
  },
  {
    id: 'ability-trigger-effect',
    panelNumber: 2,
    title: 'ABILITY TRIGGER EFFECT',
    badgeLabel: 'GLOW ACTIVATION BANNER',
    summary:
      'Floating glow activation banner with star crest above the card, radiating jagged elemental lightning arcs behind the card, and synchronized 5-slot wheel glow.',
    extractedComponents: [
      'Glow Activation Title Banner + Crest Medallion',
      'Radiating Jagged Elemental Lightning Bolts',
      'Synchronized 5-Slot Scroll Wheel Pulse',
    ],
    presets: [
      {
        id: 'magma-burst',
        label: 'Magma Burst Banner (Extract Y)',
        description: 'Fiery gold activation banner with branching ember-orange lightning arcs.',
        primaryColor: '#f97316',
        secondaryColor: '#fde047',
      },
      {
        id: 'storm-overcharge',
        label: 'Storm Overcharge',
        description: 'Electric cyan-white activation banner with high-voltage arc discharge.',
        primaryColor: '#38bdf8',
        secondaryColor: '#bae6fd',
      },
      {
        id: 'void-curse-flare',
        label: 'Void Curse Flare',
        description: 'Arcane purple activation banner with dark eldritch lightning.',
        primaryColor: '#c084fc',
        secondaryColor: '#f3e8ff',
      },
    ],
  },
  {
    id: 'death-effect',
    panelNumber: 3,
    title: 'DEATH EFFECT',
    badgeLabel: 'SHATTER & SOUL SPIRIT',
    summary:
      'Card shattering and dissolving into glowing embers and ash fragments while a blazing demonic skull and dark flame spirit ascend out of the frame.',
    extractedComponents: [
      'Dissolving Card Edge & Ash Shard Particles',
      'Rising Flame Trail & Ember Sparks',
      'Ascending Blazing Skull Spirit',
    ],
    presets: [
      {
        id: 'infernal-dissolve',
        label: 'Infernal Skull Dissolve (Extract Y)',
        description: 'Blazing magma skull spirit rising through glowing embers and dark ash.',
        primaryColor: '#ea580c',
        secondaryColor: '#fde047',
      },
      {
        id: 'spectral-reaper',
        label: 'Spectral Void Wraith',
        description: 'Violet necromantic skull spirit with ghostly shadow embers.',
        primaryColor: '#9333ea',
        secondaryColor: '#e9d5ff',
      },
      {
        id: 'crimson-soulburn',
        label: 'Crimson Soulburn',
        description: 'Blood-red cinder shatter with fierce scarlet phantom wisps.',
        primaryColor: '#dc2626',
        secondaryColor: '#fecaca',
      },
    ],
  },
  {
    id: 'touched-by-effect',
    panelNumber: 4,
    title: 'TOUCHED BY EFFECT',
    badgeLabel: 'HEX BARRIER & ORBITALS',
    summary:
      'Translucent golden hexagonal geodesic magic barrier sphere wrapping the card, paired with dual-tone swirling orbital energy ribbons and sparkles.',
    extractedComponents: [
      'Golden Hexagonal Geodesic Barrier Sphere',
      'Dual-Tone Swirling Orbital Energy Ribbons',
      'Orbiting Shimmer Sparkles',
    ],
    presets: [
      {
        id: 'emerald-aegis',
        label: 'Emerald & Gold Aegis (Extract Y)',
        description: 'Golden hex dome sphere with emerald and solar orbital ribbons.',
        primaryColor: '#eab308',
        secondaryColor: '#4ade80',
      },
      {
        id: 'arcane-sapphire',
        label: 'Arcane Sapphire Ward',
        description: 'Crystalline cyan hex dome with luminous azure energy ribbons.',
        primaryColor: '#38bdf8',
        secondaryColor: '#a5f3fc',
      },
      {
        id: 'crimson-hex-seal',
        label: 'Crimson Hex Seal',
        description: 'Fiery amber hex dome with ember-rose enchantment ribbons.',
        primaryColor: '#f97316',
        secondaryColor: '#fb7185',
      },
    ],
  },
  {
    id: 'scroll-wheel-interaction',
    panelNumber: 5,
    title: 'SCROLL WHEEL INTERACTION',
    badgeLabel: 'RUNE HALO & SOCKET BOLT',
    summary:
      'Floating circular ring of arcane glyphs encircling the card while violet lightning tendrils arc from the card center straight into the active scroll wheel hex socket.',
    extractedComponents: [
      'Rotating Circular Arcane Rune Glyph Ring',
      'Center-to-Socket Violet Lightning Tendrils',
      'Active Hex Socket Resonance Halo',
    ],
    presets: [
      {
        id: 'arcane-violet',
        label: 'Arcane Violet Tendrils (Extract Y)',
        description: 'Electric purple rune ring and jagged lightning arcing to the active hex.',
        primaryColor: '#a855f7',
        secondaryColor: '#f0abfc',
      },
      {
        id: 'solar-runic',
        label: 'Solar Runic Link',
        description: 'Radiant gold glyphs with amber-white socket lightning arcs.',
        primaryColor: '#f59e0b',
        secondaryColor: '#fef08a',
      },
      {
        id: 'storm-conduit',
        label: 'Storm Conduit Link',
        description: 'Sapphire rune circle with cyan plasma tendrils locking onto the socket.',
        primaryColor: '#0ea5e9',
        secondaryColor: '#bae6fd',
      },
    ],
  },
  {
    id: 'effect-impact',
    panelNumber: 6,
    title: 'EFFECT IMPACT',
    badgeLabel: 'PLASMA SLASH & FLASH',
    summary:
      'Diagonal blazing plasma slash energy ring cutting across the card face, accented by a crisp neon frame flash and radial spark burst.',
    extractedComponents: [
      'Diagonal Blazing Plasma Slash Orbit Ring',
      'Neon Glowing Card Border Impact Flash',
      'Radial Impact Flare & Flying Sparks',
    ],
    presets: [
      {
        id: 'plasma-slash',
        label: 'Blazing Plasma Slash (Extract Y)',
        description: 'High-contrast orange-gold diagonal energy ring with crimson neon flash.',
        primaryColor: '#f97316',
        secondaryColor: '#fef08a',
      },
      {
        id: 'lightning-cleave',
        label: 'Lightning Cleave Impact',
        description: 'Electric cyan-white plasma slash ring with storm border flash.',
        primaryColor: '#06b6d4',
        secondaryColor: '#ecfeff',
      },
      {
        id: 'abyssal-rend',
        label: 'Abyssal Void Rend',
        description: 'Violent magenta-violet slash ring with shadow-burst embers.',
        primaryColor: '#c026d3',
        secondaryColor: '#f5d0fe',
      },
    ],
  },
];

export function battlefieldVfxCategoryMeta(
  categoryId: BattlefieldVfxCategoryId
): BattlefieldVfxCategoryMeta {
  return (
    EXTRACT_Y_CATEGORIES.find((c) => c.id === categoryId) ?? EXTRACT_Y_CATEGORIES[0]
  );
}

export function clampVfxIntensity(val: number): number {
  if (!Number.isFinite(val)) return 100;
  return Math.max(50, Math.min(150, Math.round(val)));
}

export function clampVfxSpeed(val: number): number {
  if (!Number.isFinite(val)) return 1;
  return Math.round(Math.max(0.5, Math.min(2.0, val)) * 100) / 100;
}

export function defaultBattlefieldVfxConfig(): BattlefieldVfxConfigMap {
  const result = {} as BattlefieldVfxConfigMap;
  for (const cat of EXTRACT_Y_CATEGORIES) {
    const firstPreset = cat.presets[0];
    result[cat.id] = {
      categoryId: cat.id,
      enabled: true,
      presetId: firstPreset.id,
      primaryColor: firstPreset.primaryColor,
      secondaryColor: firstPreset.secondaryColor,
      intensity: 100,
      speed: 1.0,
    };
  }
  return result;
}

export function sanitizeBattlefieldVfx(raw: unknown): BattlefieldVfxConfigMap {
  const defaults = defaultBattlefieldVfxConfig();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }
  const obj = raw as Record<string, unknown>;
  const next = { ...defaults };

  for (const cat of EXTRACT_Y_CATEGORIES) {
    const candidate = obj[cat.id];
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) continue;
    const item = candidate as Record<string, unknown>;
    const presetMatch = cat.presets.find((p) => p.id === item.presetId) ?? cat.presets[0];
    const primaryColor =
      typeof item.primaryColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(item.primaryColor)
        ? item.primaryColor
        : presetMatch.primaryColor;
    const secondaryColor =
      typeof item.secondaryColor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(item.secondaryColor)
        ? item.secondaryColor
        : presetMatch.secondaryColor;

    next[cat.id] = {
      categoryId: cat.id,
      enabled: typeof item.enabled === 'boolean' ? item.enabled : true,
      presetId: presetMatch.id,
      primaryColor,
      secondaryColor,
      intensity: clampVfxIntensity(
        typeof item.intensity === 'number' ? item.intensity : defaults[cat.id].intensity
      ),
      speed: clampVfxSpeed(
        typeof item.speed === 'number' ? item.speed : defaults[cat.id].speed
      ),
    } satisfies BattlefieldVfxSlotConfig;
  }

  return next;
}

export function loadPersistedBattlefieldVfx(): BattlefieldVfxConfigMap {
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaultBattlefieldVfxConfig();
  }
  try {
    const raw = window.localStorage.getItem(BATTLEFIELD_VFX_STORAGE_KEY);
    if (!raw) return defaultBattlefieldVfxConfig();
    return sanitizeBattlefieldVfx(JSON.parse(raw));
  } catch {
    return defaultBattlefieldVfxConfig();
  }
}

export function savePersistedBattlefieldVfx(config: BattlefieldVfxConfigMap): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const clean = sanitizeBattlefieldVfx(config);
    window.localStorage.setItem(BATTLEFIELD_VFX_STORAGE_KEY, JSON.stringify(clean));
    window.dispatchEvent(new CustomEvent(BATTLEFIELD_VFX_EVENT, { detail: clean }));
  } catch {
    // Ignore storage quota issues
  }
}

export function resetBattlefieldVfxDefaults(): BattlefieldVfxConfigMap {
  const defaults = defaultBattlefieldVfxConfig();
  savePersistedBattlefieldVfx(defaults);
  return defaults;
}

export function disableAllBattlefieldVfx(): BattlefieldVfxConfigMap {
  const current = loadPersistedBattlefieldVfx();
  const disabled = {} as BattlefieldVfxConfigMap;
  for (const cat of EXTRACT_Y_CATEGORIES) {
    disabled[cat.id] = {
      ...current[cat.id],
      enabled: false,
    };
  }
  savePersistedBattlefieldVfx(disabled);
  return disabled;
}

export function hasAnyBattlefieldVfxEnabled(config: BattlefieldVfxConfigMap): boolean {
  return EXTRACT_Y_CATEGORIES.some((cat) => Boolean(config[cat.id]?.enabled));
}
