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
import {
  getArchetypeStrikeStyle,
  inferCardStrikeArchetype,
  type CardStrikeArchetype,
} from './attackVisuals';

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

/** Level 1 Extract Auto pilot strike IDs — generated strictly from each card's EXACT Level 1 portrait (never reuses LVL 3 sheets!). */
export const IRONCLAD_LVL1_STRIKE_ID = 'ironclad_lvl1_strike' as const;
export const DRAKOS_LVL1_STRIKE_ID = 'drakos_lvl1_strike' as const;
export const DUSKWEAVER_LVL1_STRIKE_ID = 'duskweaver_lvl1_strike' as const;
export const BLIGHTFANG_LVL1_STRIKE_ID = 'blightfang_lvl1_strike' as const;
export const DAWNBLADE_LVL1_STRIKE_ID = 'dawnblade_lvl1_strike' as const;
export const FROSTVEIL_LVL1_STRIKE_ID = 'frostveil_lvl1_strike' as const;
export const VOLTREAVER_LVL1_STRIKE_ID = 'voltreaver_lvl1_strike' as const;
export const CRIMSONHORN_LVL1_STRIKE_ID = 'crimsonhorn_lvl1_strike' as const;
export const PYRESOUL_LVL1_STRIKE_ID = 'pyresoul_lvl1_strike' as const;
export const TIDEMIR_LVL1_STRIKE_ID = 'tidemir_lvl1_strike' as const;
export const EMBERFANG_LVL1_STRIKE_ID = 'emberfang_lvl1_strike' as const;
export const ZEPHYRA_LVL1_STRIKE_ID = 'zephyra_lvl1_strike' as const;
export const GRAVEHOWL_LVL1_STRIKE_ID = 'gravehowl_lvl1_strike' as const;
export const IRONVOW_LVL1_STRIKE_ID = 'ironvow_lvl1_strike' as const;
export const VALORIS_LVL1_STRIKE_ID = 'valoris_lvl1_strike' as const;
export const UMBRIS_LVL1_STRIKE_ID = 'umbris_lvl1_strike' as const;
export const SYLPHORA_LVL1_STRIKE_ID = 'sylphora_lvl1_strike' as const;
export const VORGRIM_LVL1_STRIKE_ID = 'vorgrim_lvl1_strike' as const;
export const ASTRALON_LVL1_STRIKE_ID = 'astralon_lvl1_strike' as const;
export const NYXARIS_LVL1_STRIKE_ID = 'nyxaris_lvl1_strike' as const;
export const THORNGUARD_LVL1_STRIKE_ID = 'thornguard_lvl1_strike' as const;
export const KRYOVEX_LVL1_STRIKE_ID = 'kryovex_lvl1_strike' as const;
export const TERRABANE_LVL1_STRIKE_ID = 'terrabane_lvl1_strike' as const;
export const AURELIUS_LVL1_STRIKE_ID = 'aurelius_lvl1_strike' as const;
export const VOLTCALIBER_LVL1_STRIKE_ID = 'voltcaliber_lvl1_strike' as const;
export const VEILWING_LVL1_STRIKE_ID = 'veilwing_lvl1_strike' as const;
export const CINDERMAW_LVL1_STRIKE_ID = 'cindermaw_lvl1_strike' as const;
export const BASALTION_LVL1_STRIKE_ID = 'basaltion_lvl1_strike' as const;
export const SOLARION_LVL1_STRIKE_ID = 'solarion_lvl1_strike' as const;
export const PLAGUEBORN_LVL1_STRIKE_ID = 'plagueborn_lvl1_strike' as const;
export const RIFTWARDEN_LVL1_STRIKE_ID = 'riftwarden_lvl1_strike' as const;
export const GLACIERMAW_LVL1_STRIKE_ID = 'glaciermaw_lvl1_strike' as const;
export const MORGATHA_LVL1_STRIKE_ID = 'morgatha_lvl1_strike' as const;
export const KENJIRA_LVL1_STRIKE_ID = 'kenjira_lvl1_strike' as const;
export const THALASSOR_LVL1_STRIKE_ID = 'thalassor_lvl1_strike' as const;
export const VESPERION_LVL1_STRIKE_ID = 'vesperion_lvl1_strike' as const;
export const KAIROZEN_LVL1_STRIKE_ID = 'kairozen_lvl1_strike' as const;
export const URSARION_LVL1_STRIKE_ID = 'ursarion_lvl1_strike' as const;
export const RAVENNA_LVL1_STRIKE_ID = 'ravenna_lvl1_strike' as const;
export const LUMINARA_LVL1_STRIKE_ID = 'luminara_lvl1_strike' as const;
export const KITSARA_LVL1_STRIKE_ID = 'kitsara_lvl1_strike' as const;
export const MALAKOR_LVL6_STRIKE_ID = 'malakor_lvl6_strike' as const;
export const BLIGHTFANG_LVL6_STRIKE_ID = 'blightfang_lvl6_strike' as const;
export const GLACIERMAW_LVL6_STRIKE_ID = 'glaciermaw_lvl6_strike' as const;
export const EXTRACT_AUTO_LVL1_PILOT_FAMILIES = new Set<string>([
  'ironclad',
  'drakos',
  'duskweaver',
  'blightfang',
  'dawnblade',
  'frostveil',
  'voltreaver',
  'crimsonhorn',
  'pyresoul',
  'tidemir',
  'emberfang',
  'zephyra',
  'gravehowl',
  'ironvow',
  'valoris',
  'umbris',
  'sylphora',
  'vorgrim',
  'astralon',
  'nyxaris',
  'thornguard',
  'kryovex',
  'terrabane',
  'aurelius',
  'voltcaliber',
  'veilwing',
  'cindermaw',
  'basaltion',
  'solarion',
  'plagueborn',
  'riftwarden',
  'glaciermaw',
  'morgatha',
  'kenjira',
  'thalassor',
  'vesperion',
  'kairozen',
  'ursarion',
  'ravenna',
  'luminara',
  'kitsara',
]);

export const IRONCLAD_LVL1_STRIP_URL = '/assets/aistudio/ironclad_lvl1_extract_z1_rgba_sheet.webp';
export const IRONCLAD_LVL1_GIF_URL = '/assets/aistudio/ironclad_lvl1_extract_z1_clean.webp';
export const IRONCLAD_LVL1_SHEET_URL = '/assets/aistudio/ironclad_lvl1_extract_z1_sheet.webp';

export const DRAKOS_LVL1_STRIP_URL = '/assets/aistudio/drakos_lvl1_extract_z1_rgba_sheet.webp';
export const DRAKOS_LVL1_GIF_URL = '/assets/aistudio/drakos_lvl1_extract_z1_clean.webp';
export const DRAKOS_LVL1_SHEET_URL = '/assets/aistudio/drakos_lvl1_extract_z1_sheet.webp';

export const DUSKWEAVER_LVL1_STRIP_URL = '/assets/aistudio/duskweaver_lvl1_extract_z1_rgba_sheet.webp';
export const DUSKWEAVER_LVL1_GIF_URL = '/assets/aistudio/duskweaver_lvl1_extract_z1_clean.webp';
export const DUSKWEAVER_LVL1_SHEET_URL = '/assets/aistudio/duskweaver_lvl1_extract_z1_sheet.webp';

export const BLIGHTFANG_LVL1_STRIP_URL = '/assets/aistudio/blightfang_lvl1_extract_z1_rgba_sheet.webp';
export const BLIGHTFANG_LVL1_GIF_URL = '/assets/aistudio/blightfang_lvl1_extract_z1_clean.webp';
export const BLIGHTFANG_LVL1_SHEET_URL = '/assets/aistudio/blightfang_lvl1_extract_z1_sheet.webp';

export const DAWNBLADE_LVL1_STRIP_URL = '/assets/aistudio/dawnblade_lvl1_extract_z1_rgba_sheet.webp';
export const DAWNBLADE_LVL1_GIF_URL = '/assets/aistudio/dawnblade_lvl1_extract_z1_clean.webp';
export const DAWNBLADE_LVL1_SHEET_URL = '/assets/aistudio/dawnblade_lvl1_extract_z1_sheet.webp';

export const FROSTVEIL_LVL1_STRIP_URL = '/assets/aistudio/frostveil_lvl1_extract_z1_rgba_sheet.webp';
export const FROSTVEIL_LVL1_GIF_URL = '/assets/aistudio/frostveil_lvl1_extract_z1_clean.webp';
export const FROSTVEIL_LVL1_SHEET_URL = '/assets/aistudio/frostveil_lvl1_extract_z1_sheet.webp';

export const VOLTREAVER_LVL1_STRIP_URL = '/assets/aistudio/voltreaver_lvl1_extract_z1_rgba_sheet.webp';
export const VOLTREAVER_LVL1_GIF_URL = '/assets/aistudio/voltreaver_lvl1_extract_z1_clean.webp';
export const VOLTREAVER_LVL1_SHEET_URL = '/assets/aistudio/voltreaver_lvl1_extract_z1_sheet.webp';

export const CRIMSONHORN_LVL1_STRIP_URL = '/assets/aistudio/crimsonhorn_lvl1_extract_z1_rgba_sheet.webp';
export const CRIMSONHORN_LVL1_GIF_URL = '/assets/aistudio/crimsonhorn_lvl1_extract_z1_clean.webp';
export const CRIMSONHORN_LVL1_SHEET_URL = '/assets/aistudio/crimsonhorn_lvl1_extract_z1_sheet.webp';

export const PYRESOUL_LVL1_STRIP_URL = '/assets/aistudio/pyresoul_lvl1_extract_z1_rgba_sheet.webp';
export const PYRESOUL_LVL1_GIF_URL = '/assets/aistudio/pyresoul_lvl1_extract_z1_clean.webp';
export const PYRESOUL_LVL1_SHEET_URL = '/assets/aistudio/pyresoul_lvl1_extract_z1_sheet.webp';

export const TIDEMIR_LVL1_STRIP_URL = '/assets/aistudio/tidemir_lvl1_extract_z1_rgba_sheet.webp';
export const TIDEMIR_LVL1_GIF_URL = '/assets/aistudio/tidemir_lvl1_extract_z1_clean.webp';
export const TIDEMIR_LVL1_SHEET_URL = '/assets/aistudio/tidemir_lvl1_extract_z1_sheet.webp';

export const EMBERFANG_LVL1_STRIP_URL = '/assets/aistudio/emberfang_lvl1_extract_z1_rgba_sheet.webp';
export const EMBERFANG_LVL1_GIF_URL = '/assets/aistudio/emberfang_lvl1_extract_z1_clean.webp';
export const EMBERFANG_LVL1_SHEET_URL = '/assets/aistudio/emberfang_lvl1_extract_z1_sheet.webp';

export const ZEPHYRA_LVL1_STRIP_URL = '/assets/aistudio/zephyra_lvl1_extract_z1_rgba_sheet.webp';
export const ZEPHYRA_LVL1_GIF_URL = '/assets/aistudio/zephyra_lvl1_extract_z1_clean.webp';
export const ZEPHYRA_LVL1_SHEET_URL = '/assets/aistudio/zephyra_lvl1_extract_z1_sheet.webp';

export const GRAVEHOWL_LVL1_STRIP_URL = '/assets/aistudio/gravehowl_lvl1_extract_z1_rgba_sheet.webp';
export const GRAVEHOWL_LVL1_GIF_URL = '/assets/aistudio/gravehowl_lvl1_extract_z1_clean.webp';
export const GRAVEHOWL_LVL1_SHEET_URL = '/assets/aistudio/gravehowl_lvl1_extract_z1_sheet.webp';

export const IRONVOW_LVL1_STRIP_URL = '/assets/aistudio/ironvow_lvl1_extract_z1_rgba_sheet.webp';
export const IRONVOW_LVL1_GIF_URL = '/assets/aistudio/ironvow_lvl1_extract_z1_clean.webp';
export const IRONVOW_LVL1_SHEET_URL = '/assets/aistudio/ironvow_lvl1_extract_z1_sheet.webp';

export const VALORIS_LVL1_STRIP_URL = '/assets/aistudio/valoris_lvl1_extract_z1_rgba_sheet.webp';
export const VALORIS_LVL1_GIF_URL = '/assets/aistudio/valoris_lvl1_extract_z1_clean.webp';
export const VALORIS_LVL1_SHEET_URL = '/assets/aistudio/valoris_lvl1_extract_z1_sheet.webp';

export const UMBRIS_LVL1_STRIP_URL = '/assets/aistudio/umbris_lvl1_extract_z1_rgba_sheet.webp';
export const UMBRIS_LVL1_GIF_URL = '/assets/aistudio/umbris_lvl1_extract_z1_clean.webp';
export const UMBRIS_LVL1_SHEET_URL = '/assets/aistudio/umbris_lvl1_extract_z1_sheet.webp';

export const SYLPHORA_LVL1_STRIP_URL = '/assets/aistudio/sylphora_lvl1_extract_z1_rgba_sheet.webp';
export const SYLPHORA_LVL1_GIF_URL = '/assets/aistudio/sylphora_lvl1_extract_z1_clean.webp';
export const SYLPHORA_LVL1_SHEET_URL = '/assets/aistudio/sylphora_lvl1_extract_z1_sheet.webp';

export const VORGRIM_LVL1_STRIP_URL = '/assets/aistudio/vorgrim_lvl1_extract_z1_rgba_sheet.webp';
export const VORGRIM_LVL1_GIF_URL = '/assets/aistudio/vorgrim_lvl1_extract_z1_clean.webp';
export const VORGRIM_LVL1_SHEET_URL = '/assets/aistudio/vorgrim_lvl1_extract_z1_sheet.webp';

export const ASTRALON_LVL1_STRIP_URL = '/assets/aistudio/astralon_lvl1_extract_z1_rgba_sheet.webp';
export const ASTRALON_LVL1_GIF_URL = '/assets/aistudio/astralon_lvl1_extract_z1_clean.webp';
export const ASTRALON_LVL1_SHEET_URL = '/assets/aistudio/astralon_lvl1_extract_z1_sheet.webp';

export const NYXARIS_LVL1_STRIP_URL = '/assets/aistudio/nyxaris_lvl1_extract_z1_rgba_sheet.webp';
export const NYXARIS_LVL1_GIF_URL = '/assets/aistudio/nyxaris_lvl1_extract_z1_clean.webp';
export const NYXARIS_LVL1_SHEET_URL = '/assets/aistudio/nyxaris_lvl1_extract_z1_sheet.webp';

export const THORNGUARD_LVL1_STRIP_URL = '/assets/aistudio/thornguard_lvl1_extract_z1_rgba_sheet.webp';
export const THORNGUARD_LVL1_GIF_URL = '/assets/aistudio/thornguard_lvl1_extract_z1_clean.webp';
export const THORNGUARD_LVL1_SHEET_URL = '/assets/aistudio/thornguard_lvl1_extract_z1_sheet.webp';

export const KRYOVEX_LVL1_STRIP_URL = '/assets/aistudio/kryovex_lvl1_extract_z1_rgba_sheet.webp';
export const KRYOVEX_LVL1_GIF_URL = '/assets/aistudio/kryovex_lvl1_extract_z1_clean.webp';
export const KRYOVEX_LVL1_SHEET_URL = '/assets/aistudio/kryovex_lvl1_extract_z1_sheet.webp';

export const TERRABANE_LVL1_STRIP_URL = '/assets/aistudio/terrabane_lvl1_extract_z1_rgba_sheet.webp';
export const TERRABANE_LVL1_GIF_URL = '/assets/aistudio/terrabane_lvl1_extract_z1_clean.webp';
export const TERRABANE_LVL1_SHEET_URL = '/assets/aistudio/terrabane_lvl1_extract_z1_sheet.webp';

export const AURELIUS_LVL1_STRIP_URL = '/assets/aistudio/aurelius_lvl1_extract_z1_rgba_sheet.webp';
export const AURELIUS_LVL1_GIF_URL = '/assets/aistudio/aurelius_lvl1_extract_z1_clean.webp';
export const AURELIUS_LVL1_SHEET_URL = '/assets/aistudio/aurelius_lvl1_extract_z1_sheet.webp';

export const VOLTCALIBER_LVL1_STRIP_URL = '/assets/aistudio/voltcaliber_lvl1_extract_z1_rgba_sheet.webp';
export const VOLTCALIBER_LVL1_GIF_URL = '/assets/aistudio/voltcaliber_lvl1_extract_z1_clean.webp';
export const VOLTCALIBER_LVL1_SHEET_URL = '/assets/aistudio/voltcaliber_lvl1_extract_z1_sheet.webp';

export const VEILWING_LVL1_STRIP_URL = '/assets/aistudio/veilwing_lvl1_extract_z1_rgba_sheet.webp';
export const VEILWING_LVL1_GIF_URL = '/assets/aistudio/veilwing_lvl1_extract_z1_clean.webp';
export const VEILWING_LVL1_SHEET_URL = '/assets/aistudio/veilwing_lvl1_extract_z1_sheet.webp';

export const CINDERMAW_LVL1_STRIP_URL = '/assets/aistudio/cindermaw_lvl1_extract_z1_rgba_sheet.webp';
export const CINDERMAW_LVL1_GIF_URL = '/assets/aistudio/cindermaw_lvl1_extract_z1_clean.webp';
export const CINDERMAW_LVL1_SHEET_URL = '/assets/aistudio/cindermaw_lvl1_extract_z1_sheet.webp';

export const BASALTION_LVL1_STRIP_URL = '/assets/aistudio/basaltion_lvl1_extract_z1_rgba_sheet.webp';
export const BASALTION_LVL1_GIF_URL = '/assets/aistudio/basaltion_lvl1_extract_z1_clean.webp';
export const BASALTION_LVL1_SHEET_URL = '/assets/aistudio/basaltion_lvl1_extract_z1_sheet.webp';

export const SOLARION_LVL1_STRIP_URL = '/assets/aistudio/solarion_lvl1_extract_z1_rgba_sheet.webp';
export const SOLARION_LVL1_GIF_URL = '/assets/aistudio/solarion_lvl1_extract_z1_clean.webp';
export const SOLARION_LVL1_SHEET_URL = '/assets/aistudio/solarion_lvl1_extract_z1_sheet.webp';

export const PLAGUEBORN_LVL1_STRIP_URL = '/assets/aistudio/plagueborn_lvl1_extract_z1_rgba_sheet.webp';
export const PLAGUEBORN_LVL1_GIF_URL = '/assets/aistudio/plagueborn_lvl1_extract_z1_clean.webp';
export const PLAGUEBORN_LVL1_SHEET_URL = '/assets/aistudio/plagueborn_lvl1_extract_z1_sheet.webp';

export const RIFTWARDEN_LVL1_STRIP_URL = '/assets/aistudio/riftwarden_lvl1_extract_z1_rgba_sheet.webp';
export const RIFTWARDEN_LVL1_GIF_URL = '/assets/aistudio/riftwarden_lvl1_extract_z1_clean.webp';
export const RIFTWARDEN_LVL1_SHEET_URL = '/assets/aistudio/riftwarden_lvl1_extract_z1_sheet.webp';

export const GLACIERMAW_LVL1_STRIP_URL = '/assets/aistudio/glaciermaw_lvl1_extract_z1_rgba_sheet.webp';
export const GLACIERMAW_LVL1_GIF_URL = '/assets/aistudio/glaciermaw_lvl1_extract_z1_clean.webp';
export const GLACIERMAW_LVL1_SHEET_URL = '/assets/aistudio/glaciermaw_lvl1_extract_z1_sheet.webp';

export const MORGATHA_LVL1_STRIP_URL = '/assets/aistudio/morgatha_lvl1_extract_z1_rgba_sheet.webp';
export const MORGATHA_LVL1_GIF_URL = '/assets/aistudio/morgatha_lvl1_extract_z1_clean.webp';
export const MORGATHA_LVL1_SHEET_URL = '/assets/aistudio/morgatha_lvl1_extract_z1_sheet.webp';

export const KENJIRA_LVL1_STRIP_URL = '/assets/aistudio/kenjira_lvl1_extract_z1_rgba_sheet.webp';
export const KENJIRA_LVL1_GIF_URL = '/assets/aistudio/kenjira_lvl1_extract_z1_clean.webp';
export const KENJIRA_LVL1_SHEET_URL = '/assets/aistudio/kenjira_lvl1_extract_z1_sheet.webp';

export const THALASSOR_LVL1_STRIP_URL = '/assets/aistudio/thalassor_lvl1_extract_z1_rgba_sheet.webp';
export const THALASSOR_LVL1_GIF_URL = '/assets/aistudio/thalassor_lvl1_extract_z1_clean.webp';
export const THALASSOR_LVL1_SHEET_URL = '/assets/aistudio/thalassor_lvl1_extract_z1_sheet.webp';

export const VESPERION_LVL1_STRIP_URL = '/assets/aistudio/vesperion_lvl1_extract_z1_rgba_sheet.webp';
export const VESPERION_LVL1_GIF_URL = '/assets/aistudio/vesperion_lvl1_extract_z1_clean.webp';
export const VESPERION_LVL1_SHEET_URL = '/assets/aistudio/vesperion_lvl1_extract_z1_sheet.webp';

export const KAIROZEN_LVL1_STRIP_URL = '/assets/aistudio/kairozen_lvl1_extract_z1_rgba_sheet.webp';
export const KAIROZEN_LVL1_GIF_URL = '/assets/aistudio/kairozen_lvl1_extract_z1_clean.webp';
export const KAIROZEN_LVL1_SHEET_URL = '/assets/aistudio/kairozen_lvl1_extract_z1_sheet.webp';

export const URSARION_LVL1_STRIP_URL = '/assets/aistudio/ursarion_lvl1_extract_z1_rgba_sheet.webp';
export const URSARION_LVL1_GIF_URL = '/assets/aistudio/ursarion_lvl1_extract_z1_clean.webp';
export const URSARION_LVL1_SHEET_URL = '/assets/aistudio/ursarion_lvl1_extract_z1_sheet.webp';

export const RAVENNA_LVL1_STRIP_URL = '/assets/aistudio/ravenna_lvl1_extract_z1_rgba_sheet.webp';
export const RAVENNA_LVL1_GIF_URL = '/assets/aistudio/ravenna_lvl1_extract_z1_clean.webp';
export const RAVENNA_LVL1_SHEET_URL = '/assets/aistudio/ravenna_lvl1_extract_z1_sheet.webp';

export const LUMINARA_LVL1_STRIP_URL = '/assets/aistudio/luminara_lvl1_extract_z1_rgba_sheet.webp';
export const LUMINARA_LVL1_GIF_URL = '/assets/aistudio/luminara_lvl1_extract_z1_clean.webp';
export const LUMINARA_LVL1_SHEET_URL = '/assets/aistudio/luminara_lvl1_extract_z1_sheet.webp';

export const MALAKOR_LVL6_STRIP_URL = '/assets/aistudio/malakor_lvl6_extract_z1_rgba_sheet_v2.webp';
export const MALAKOR_LVL6_GIF_URL = '/assets/aistudio/malakor_lvl6_extract_z1_clean_v2.webp';
export const MALAKOR_LVL6_SHEET_URL = '/assets/aistudio/malakor_lvl6_extract_z1_sheet_v2.webp';
export const MALAKOR_LVL6_LOCATION_BG_URL = '/assets/aistudio/malakor_lvl6_extract_z2_location.webp';
export const MALAKOR_LVL6_Z3_HERO_URL = '/assets/aistudio/malakor_lvl6_extract_z3_hero.webp';
export const MALAKOR_LVL6_Z3_ROCKS_URL = '/assets/aistudio/malakor_lvl6_extract_z3_rocks.webp';

export const BLIGHTFANG_LVL6_STRIP_URL = '/assets/aistudio/blightfang_lvl6_extract_z1_rgba_sheet.webp';
export const BLIGHTFANG_LVL6_GIF_URL = '/assets/aistudio/blightfang_lvl6_extract_z1_clean.webp';
export const BLIGHTFANG_LVL6_SHEET_URL = '/assets/aistudio/blightfang_lvl6_extract_z1_sheet.webp';
export const BLIGHTFANG_LVL6_LOCATION_BG_URL = '/assets/aistudio/blightfang_lvl6_extract_z2_location.webp';
export const BLIGHTFANG_LVL6_Z3_HERO_URL = '/assets/aistudio/blightfang_lvl6_extract_z3_hero.webp';

export const KITSARA_LVL1_STRIP_URL = '/assets/aistudio/kitsara_lvl1_extract_z1_rgba_sheet_v2.webp';
export const KITSARA_LVL1_GIF_URL = '/assets/aistudio/kitsara_lvl1_extract_z1_clean_v2.webp';
export const KITSARA_LVL1_SHEET_URL = '/assets/aistudio/kitsara_lvl1_extract_z1_sheet_v2.webp';

export const GLACIERMAW_LVL6_STRIP_URL = '/assets/aistudio/glaciermaw_lvl6_extract_z1_rgba_sheet_v3.webp';
export const GLACIERMAW_LVL6_GIF_URL = '/assets/aistudio/glaciermaw_lvl6_extract_z1_clean_v3.webp';
export const GLACIERMAW_LVL6_SHEET_URL = '/assets/aistudio/glaciermaw_lvl6_extract_z1_sheet_v3.webp';
export const GLACIERMAW_LVL6_LOCATION_BG_URL = '/assets/aistudio/glaciermaw_lvl6_extract_z2_location.webp';
export const GLACIERMAW_LVL6_Z3_HERO_URL = '/assets/aistudio/glaciermaw_lvl6_extract_z3_hero_v2.webp';
export const GLACIERMAW_LVL6_Z3_BLUEFIRE_URL = '/assets/aistudio/glaciermaw_lvl6_extract_z3_bluefire_v2.webp';

/** Extract Z2 empty character-removed Location scenes extracted directly from each card portrait. */
export const EMBERFANG_LVL1_LOCATION_BG_URL = '/assets/aistudio/emberfang_lvl1_extract_z2_location.webp';
export const ZEPHYRA_LVL1_LOCATION_BG_URL = '/assets/aistudio/zephyra_lvl1_extract_z2_location.webp';
export const GRAVEHOWL_LVL1_LOCATION_BG_URL = '/assets/aistudio/gravehowl_lvl1_extract_z2_location.webp';
export const IRONVOW_LVL1_LOCATION_BG_URL = '/assets/aistudio/ironvow_lvl1_extract_z2_location.webp';
export const VALORIS_LVL1_LOCATION_BG_URL = '/assets/aistudio/valoris_lvl1_extract_z2_location.webp';
export const UMBRIS_LVL1_LOCATION_BG_URL = '/assets/aistudio/umbris_lvl1_extract_z2_location.webp';
export const SYLPHORA_LVL1_LOCATION_BG_URL = '/assets/aistudio/sylphora_lvl1_extract_z2_location.webp';
export const VORGRIM_LVL1_LOCATION_BG_URL = '/assets/aistudio/vorgrim_lvl1_extract_z2_location.webp';
export const ASTRALON_LVL1_LOCATION_BG_URL = '/assets/aistudio/astralon_lvl1_extract_z2_location.webp';
export const NYXARIS_LVL1_LOCATION_BG_URL = '/assets/aistudio/nyxaris_lvl1_extract_z2_location.webp';
export const THORNGUARD_LVL1_LOCATION_BG_URL = '/assets/aistudio/thornguard_lvl1_extract_z2_location.webp';
export const KRYOVEX_LVL1_LOCATION_BG_URL = '/assets/aistudio/kryovex_lvl1_extract_z2_location.webp';
export const TERRABANE_LVL1_LOCATION_BG_URL = '/assets/aistudio/terrabane_lvl1_extract_z2_location.webp';
export const AURELIUS_LVL1_LOCATION_BG_URL = '/assets/aistudio/aurelius_lvl1_extract_z2_location.webp';
export const VOLTCALIBER_LVL1_LOCATION_BG_URL = '/assets/aistudio/voltcaliber_lvl1_extract_z2_location.webp';
export const VEILWING_LVL1_LOCATION_BG_URL = '/assets/aistudio/veilwing_lvl1_extract_z2_location.webp';
export const CINDERMAW_LVL1_LOCATION_BG_URL = '/assets/aistudio/cindermaw_lvl1_extract_z2_location.webp';
export const BASALTION_LVL1_LOCATION_BG_URL = '/assets/aistudio/basaltion_lvl1_extract_z2_location.webp';
export const SOLARION_LVL1_LOCATION_BG_URL = '/assets/aistudio/solarion_lvl1_extract_z2_location.webp';
export const PLAGUEBORN_LVL1_LOCATION_BG_URL = '/assets/aistudio/plagueborn_lvl1_extract_z2_location.webp';
export const RIFTWARDEN_LVL1_LOCATION_BG_URL = '/assets/aistudio/riftwarden_lvl1_extract_z2_location.webp';
export const GLACIERMAW_LVL1_LOCATION_BG_URL = '/assets/aistudio/glaciermaw_lvl1_extract_z2_location.webp';
export const MORGATHA_LVL1_LOCATION_BG_URL = '/assets/aistudio/morgatha_lvl1_extract_z2_location.webp';
export const KENJIRA_LVL1_LOCATION_BG_URL = '/assets/aistudio/kenjira_lvl1_extract_z2_location.webp';
export const THALASSOR_LVL1_LOCATION_BG_URL = '/assets/aistudio/thalassor_lvl1_extract_z2_location.webp';
export const VESPERION_LVL1_LOCATION_BG_URL = '/assets/aistudio/vesperion_lvl1_extract_z2_location.webp';
export const KAIROZEN_LVL1_LOCATION_BG_URL = '/assets/aistudio/kairozen_lvl1_extract_z2_location.webp';
export const URSARION_LVL1_LOCATION_BG_URL = '/assets/aistudio/ursarion_lvl1_extract_z2_location.webp';
export const RAVENNA_LVL1_LOCATION_BG_URL = '/assets/aistudio/ravenna_lvl1_extract_z2_location.webp';
export const LUMINARA_LVL1_LOCATION_BG_URL = '/assets/aistudio/luminara_lvl1_extract_z2_location.webp';
export const KITSARA_LVL1_LOCATION_BG_URL = '/assets/aistudio/kitsara_lvl1_extract_z2_location.webp';

export const EXTRACT_AUTO_LVL1_LOCATION_URLS: Record<string, string> = {
  emberfang: EMBERFANG_LVL1_LOCATION_BG_URL,
  zephyra: ZEPHYRA_LVL1_LOCATION_BG_URL,
  gravehowl: GRAVEHOWL_LVL1_LOCATION_BG_URL,
  ironvow: IRONVOW_LVL1_LOCATION_BG_URL,
  valoris: VALORIS_LVL1_LOCATION_BG_URL,
  umbris: UMBRIS_LVL1_LOCATION_BG_URL,
  sylphora: SYLPHORA_LVL1_LOCATION_BG_URL,
  vorgrim: VORGRIM_LVL1_LOCATION_BG_URL,
  astralon: ASTRALON_LVL1_LOCATION_BG_URL,
  nyxaris: NYXARIS_LVL1_LOCATION_BG_URL,
  thornguard: THORNGUARD_LVL1_LOCATION_BG_URL,
  kryovex: KRYOVEX_LVL1_LOCATION_BG_URL,
  terrabane: TERRABANE_LVL1_LOCATION_BG_URL,
  aurelius: AURELIUS_LVL1_LOCATION_BG_URL,
  voltcaliber: VOLTCALIBER_LVL1_LOCATION_BG_URL,
  veilwing: VEILWING_LVL1_LOCATION_BG_URL,
  cindermaw: CINDERMAW_LVL1_LOCATION_BG_URL,
  basaltion: BASALTION_LVL1_LOCATION_BG_URL,
  solarion: SOLARION_LVL1_LOCATION_BG_URL,
  plagueborn: PLAGUEBORN_LVL1_LOCATION_BG_URL,
  riftwarden: RIFTWARDEN_LVL1_LOCATION_BG_URL,
  glaciermaw: GLACIERMAW_LVL1_LOCATION_BG_URL,
  morgatha: MORGATHA_LVL1_LOCATION_BG_URL,
  kenjira: KENJIRA_LVL1_LOCATION_BG_URL,
  thalassor: THALASSOR_LVL1_LOCATION_BG_URL,
  vesperion: VESPERION_LVL1_LOCATION_BG_URL,
  kairozen: KAIROZEN_LVL1_LOCATION_BG_URL,
  ursarion: URSARION_LVL1_LOCATION_BG_URL,
  ravenna: RAVENNA_LVL1_LOCATION_BG_URL,
  luminara: LUMINARA_LVL1_LOCATION_BG_URL,
  kitsara: KITSARA_LVL1_LOCATION_BG_URL,
  ironclad: '/assets/aistudio/ironclad_lvl3_extract_z2_location.webp',
};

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

/** Soul Reaping 3-Green-Hands Extract Auto spell cast sequence (6-frame RGBA strip + animated WebP). */
export const SOUL_REAPING_HANDS_ID = 'soul-reaping-hands' as const;
export const SOUL_REAPING_HANDS_STRIP_URL =
  '/assets/aistudio/soul_reaping_hands_extract_z1_rgba_sheet.webp';
export const SOUL_REAPING_HANDS_GIF_URL =
  '/assets/aistudio/soul_reaping_hands_extract_z1_clean.webp';
export const SOUL_REAPING_HANDS_SHEET_URL =
  '/assets/aistudio/soul_reaping_hands_extract_z1_sheet.webp';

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
    id: IRONCLAD_LVL1_STRIKE_ID,
    label: 'IRONCLAD LVL 1 · WARRIOR WEAPON STRIKE',
    subtitle: 'Exact LVL 1 portrait — bearded iron warrior with golden-lightning battleaxe cleave & shockwave',
    gifUrl: IRONCLAD_LVL1_GIF_URL,
    rgbaStripUrl: IRONCLAD_LVL1_STRIP_URL,
    sheetUrl: IRONCLAD_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 215,
    boxHeightPct: 162,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      {
        stageNumber: 1,
        frameLabel: 'FRAME 1',
        stageTitle: 'IRON GUARD',
        description: 'Exact LVL 1 bearded Ironclad grips his two-handed iron battleaxe sparking with golden lightning.',
        bgSize: '200% 300%',
        bgPosition: '0% 0%',
        rgbaStripPosition: '0% 0%',
      },
      {
        stageNumber: 2,
        frameLabel: 'FRAME 2',
        stageTitle: 'AXE HOIST LEAP',
        description: 'Leaps forward hoisting his horned iron battleaxe high overhead crackling with golden sparks.',
        bgSize: '200% 300%',
        bgPosition: '100% 0%',
        rgbaStripPosition: '20% 0%',
      },
      {
        stageNumber: 3,
        frameLabel: 'FRAME 3',
        stageTitle: 'GOLDEN CLEAVE ARC',
        description: 'Twists mid-air unleashing a blazing golden crescent battleaxe slash outside the card frame.',
        bgSize: '200% 300%',
        bgPosition: '0% 50%',
        rgbaStripPosition: '40% 0%',
      },
      {
        stageNumber: 4,
        frameLabel: 'FRAME 4',
        stageTitle: 'HEAVY AXE SLAM',
        description: 'Drives the iron battleaxe blade into shattered rock with golden impact sparks.',
        bgSize: '200% 300%',
        bgPosition: '100% 50%',
        rgbaStripPosition: '60% 0%',
      },
      {
        stageNumber: 5,
        frameLabel: 'FRAME 5',
        stageTitle: 'GOLDEN SHOCKWAVE',
        description: 'Radial golden-white shockwave bursts around the warrior holding his axe steady.',
        bgSize: '200% 300%',
        bgPosition: '0% 100%',
        rgbaStripPosition: '80% 0%',
      },
      {
        stageNumber: 6,
        frameLabel: 'FRAME 6',
        stageTitle: 'GUARD RETURN',
        description: 'Bearded Ironclad settles cleanly back into his exact Level 1 guarded stance.',
        bgSize: '200% 300%',
        bgPosition: '100% 100%',
        rgbaStripPosition: '100% 0%',
      },
    ],
  },
  {
    id: DRAKOS_LVL1_STRIKE_ID,
    label: 'DRAKOS LVL 1 · DRAGON FIRE BREATH',
    subtitle: 'Exact LVL 1 portrait — four-legged magma hatchling breathing roaring flame straight from its mouth',
    gifUrl: DRAKOS_LVL1_GIF_URL,
    rgbaStripUrl: DRAKOS_LVL1_STRIP_URL,
    sheetUrl: DRAKOS_LVL1_SHEET_URL,
    durationMs: 960,
    boxWidthPct: 224,
    boxHeightPct: 168,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      {
        stageNumber: 1,
        frameLabel: 'FRAME 1',
        stageTitle: 'HATCHLING STANCE',
        description: 'Exact LVL 1 baby magma dragon crouched on all fours with warm embers near its jaws.',
        bgSize: '200% 300%',
        bgPosition: '0% 0%',
        rgbaStripPosition: '0% 0%',
      },
      {
        stageNumber: 2,
        frameLabel: 'FRAME 2',
        stageTitle: 'HEAD REAR & IGNITE',
        description: 'Rears up flaring tiny bat wings as molten yellow-orange flame builds inside its throat.',
        bgSize: '200% 300%',
        bgPosition: '100% 0%',
        rgbaStripPosition: '20% 0%',
      },
      {
        stageNumber: 3,
        frameLabel: 'FRAME 3',
        stageTitle: 'MOUTH FIRE JET',
        description: 'Lunges forward blasting a bright yellow-orange stream of fire straight from its mouth.',
        bgSize: '200% 300%',
        bgPosition: '0% 50%',
        rgbaStripPosition: '40% 0%',
      },
      {
        stageNumber: 4,
        frameLabel: 'FRAME 4',
        stageTitle: 'INFERNO BREATH CONE',
        description: 'Sustained roaring cone of golden flame and drifting sparks erupts from the hatchling jaw.',
        bgSize: '200% 300%',
        bgPosition: '100% 50%',
        rgbaStripPosition: '60% 0%',
      },
      {
        stageNumber: 5,
        frameLabel: 'FRAME 5',
        stageTitle: 'EMBER RING FADE',
        description: 'A glowing orange smoke ring dissipates forward as the hatchling finishes its breath.',
        bgSize: '200% 300%',
        bgPosition: '0% 100%',
        rgbaStripPosition: '80% 0%',
      },
      {
        stageNumber: 6,
        frameLabel: 'FRAME 6',
        stageTitle: 'CALM RECOVERY',
        description: 'Settles back onto all four clawed legs with a warm ember puff at its snout.',
        bgSize: '200% 300%',
        bgPosition: '100% 100%',
        rgbaStripPosition: '100% 0%',
      },
    ],
  },
  {
    id: DUSKWEAVER_LVL1_STRIKE_ID,
    label: 'DUSKWEAVER LVL 1 · VOID ORB BEAM',
    subtitle: 'Exact LVL 1 portrait — hooded void apprentice channeling staff and violet palm orb into a crackling arcane beam',
    gifUrl: DUSKWEAVER_LVL1_GIF_URL,
    rgbaStripUrl: DUSKWEAVER_LVL1_STRIP_URL,
    sheetUrl: DUSKWEAVER_LVL1_SHEET_URL,
    durationMs: 960,
    boxWidthPct: 222,
    boxHeightPct: 168,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      {
        stageNumber: 1,
        frameLabel: 'FRAME 1',
        stageTitle: 'HOODED READY',
        description: 'Exact LVL 1 indigo-robed apprentice holds his dark twisted staff with a small violet orb above his palm.',
        bgSize: '200% 300%',
        bgPosition: '0% 0%',
        rgbaStripPosition: '0% 0%',
      },
      {
        stageNumber: 2,
        frameLabel: 'FRAME 2',
        stageTitle: 'VOID CHARGE',
        description: 'Leans back as both staff crescent and open palm swell with swirling violet arcane energy.',
        bgSize: '200% 300%',
        bgPosition: '100% 0%',
        rgbaStripPosition: '20% 0%',
      },
      {
        stageNumber: 3,
        frameLabel: 'FRAME 3',
        stageTitle: 'ORB CONDENSE',
        description: 'Steps forward aiming his palm as the void orb erupts into a roaring purple energy bolt.',
        bgSize: '200% 300%',
        bgPosition: '0% 50%',
        rgbaStripPosition: '40% 0%',
      },
      {
        stageNumber: 4,
        frameLabel: 'FRAME 4',
        stageTitle: 'VOID RING BEAM',
        description: 'Fires a crackling purple-white arcane beam through a glowing void ring burst.',
        bgSize: '200% 300%',
        bgPosition: '100% 50%',
        rgbaStripPosition: '60% 0%',
      },
      {
        stageNumber: 5,
        frameLabel: 'FRAME 5',
        stageTitle: 'SPARK DISSIPATE',
        description: 'Recoil dissipates into drifting purple void mist and lavender sparkles.',
        bgSize: '200% 300%',
        bgPosition: '0% 100%',
        rgbaStripPosition: '80% 0%',
      },
      {
        stageNumber: 6,
        frameLabel: 'FRAME 6',
        stageTitle: 'CALM RECOVERY',
        description: 'Returns upright gripping his dark staff as a faint violet wisp fades from his palm.',
        bgSize: '200% 300%',
        bgPosition: '100% 100%',
        rgbaStripPosition: '100% 0%',
      },
    ],
  },
  {
    id: BLIGHTFANG_LVL1_STRIKE_ID,
    label: 'BLIGHTFANG LVL 1 · TWIN JADE X-SLASH',
    subtitle: 'Exact LVL 1 portrait — hooded scale-leather swamp scout lunging with twin curved emerald venom daggers',
    gifUrl: BLIGHTFANG_LVL1_GIF_URL,
    rgbaStripUrl: BLIGHTFANG_LVL1_STRIP_URL,
    sheetUrl: BLIGHTFANG_LVL1_SHEET_URL,
    durationMs: 840,
    boxWidthPct: 218,
    boxHeightPct: 164,
    centerLeftPct: '50%',
    centerTopPct: '45%',
    stages: [
      {
        stageNumber: 1,
        frameLabel: 'FRAME 1',
        stageTitle: 'STEALTH CROUCH',
        description: 'Exact LVL 1 masked swamp scout crouched low gripping both curved emerald-jade daggers.',
        bgSize: '200% 300%',
        bgPosition: '0% 0%',
        rgbaStripPosition: '0% 0%',
      },
      {
        stageNumber: 2,
        frameLabel: 'FRAME 2',
        stageTitle: 'COILED WINDUP',
        description: 'Dips lower pulling both glowing venom blades back with trailing emerald mist.',
        bgSize: '200% 300%',
        bgPosition: '100% 0%',
        rgbaStripPosition: '20% 0%',
      },
      {
        stageNumber: 3,
        frameLabel: 'FRAME 3',
        stageTitle: 'JADE LUNGE ARC',
        description: 'Lunges forward sweeping one curved jade dagger across in a luminous green slash.',
        bgSize: '200% 300%',
        bgPosition: '0% 50%',
        rgbaStripPosition: '40% 0%',
      },
      {
        stageNumber: 4,
        frameLabel: 'FRAME 4',
        stageTitle: 'VENOM X-SLASH',
        description: 'Crosses both jade blades in a brilliant emerald X-strike showering toxic lime droplets.',
        bgSize: '200% 300%',
        bgPosition: '100% 50%',
        rgbaStripPosition: '60% 0%',
      },
      {
        stageNumber: 5,
        frameLabel: 'FRAME 5',
        stageTitle: 'TWIN SPIN FADE',
        description: 'Whips both blades wide apart trailing fading emerald venom ribbons.',
        bgSize: '200% 300%',
        bgPosition: '0% 100%',
        rgbaStripPosition: '80% 0%',
      },
      {
        stageNumber: 6,
        frameLabel: 'FRAME 6',
        stageTitle: 'GUARD LANDING',
        description: 'Settles back into a coiled stealth stance with faint emerald blade glow.',
        bgSize: '200% 300%',
        bgPosition: '100% 100%',
        rgbaStripPosition: '100% 0%',
      },
    ],
  },
  {
    id: DAWNBLADE_LVL1_STRIKE_ID,
    label: 'DAWNBLADE LVL 1 · SOLAR CRESCENT SLASH',
    subtitle: 'Exact LVL 1 portrait — ivory-tunic squire unleashing a golden-white radiant longsword crescent',
    gifUrl: DAWNBLADE_LVL1_GIF_URL,
    rgbaStripUrl: DAWNBLADE_LVL1_STRIP_URL,
    sheetUrl: DAWNBLADE_LVL1_SHEET_URL,
    durationMs: 900,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      {
        stageNumber: 1,
        frameLabel: 'FRAME 1',
        stageTitle: 'SQUIRE GUARD',
        description: 'Exact LVL 1 brown-haired squire in ivory gambeson gripping his silver longsword.',
        bgSize: '200% 300%',
        bgPosition: '0% 0%',
        rgbaStripPosition: '0% 0%',
      },
      {
        stageNumber: 2,
        frameLabel: 'FRAME 2',
        stageTitle: 'SOLAR HOIST',
        description: 'Raises the silver longsword high with two hands as pale-gold sunlight ignites the blade.',
        bgSize: '200% 300%',
        bgPosition: '100% 0%',
        rgbaStripPosition: '20% 0%',
      },
      {
        stageNumber: 3,
        frameLabel: 'FRAME 3',
        stageTitle: 'RADIANT THRUST',
        description: 'Steps forward driving the sword through a sweeping golden-white flame streak.',
        bgSize: '200% 300%',
        bgPosition: '0% 50%',
        rgbaStripPosition: '40% 0%',
      },
      {
        stageNumber: 4,
        frameLabel: 'FRAME 4',
        stageTitle: 'DAWN CRESCENT',
        description: 'Unleashes a wide radiant golden crescent slash bursting with bright solar sparks.',
        bgSize: '200% 300%',
        bgPosition: '100% 50%',
        rgbaStripPosition: '60% 0%',
      },
      {
        stageNumber: 5,
        frameLabel: 'FRAME 5',
        stageTitle: 'LIGHT RIBBON FADE',
        description: 'Lowers the blade as golden ribbons of light and warm embers orbit cleanly away.',
        bgSize: '200% 300%',
        bgPosition: '0% 100%',
        rgbaStripPosition: '80% 0%',
      },
      {
        stageNumber: 6,
        frameLabel: 'FRAME 6',
        stageTitle: 'COMPOSED RESET',
        description: 'Returns the longsword diagonally across his chest with a warm golden edge glint.',
        bgSize: '200% 300%',
        bgPosition: '100% 100%',
        rgbaStripPosition: '100% 0%',
      },
    ],
  },
  {
    id: FROSTVEIL_LVL1_STRIKE_ID,
    label: 'FROSTVEIL LVL 1 · CRYO SHARD THRUST',
    subtitle: 'Exact LVL 1 portrait — fur-hooded frost initiate thrusting an icy-cyan longsword into shattering ice crystals',
    gifUrl: FROSTVEIL_LVL1_GIF_URL,
    rgbaStripUrl: FROSTVEIL_LVL1_STRIP_URL,
    sheetUrl: FROSTVEIL_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'CRYO GUARD', description: 'Exact LVL 1 fur-hooded Frostveil grips his frosted steel longsword.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'FROST MIST COIL', description: 'Sweeps the blade back drawing swirling glacial mist and ice chips.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'GLACIAL SWEEP', description: 'Carves a wide translucent cyan crescent arc across the frame.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'CRYSTAL SHATTER THRUST', description: 'Drives the blade tip straight forward shattering jagged cyan ice crystals.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'RIME FADE', description: 'Lowers the steaming frost sword as ice vapor drifts away.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'GUARD RETURN', description: 'Settles cleanly back into his hooded Cryo Initiate stance.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: VOLTREAVER_LVL1_STRIKE_ID,
    label: 'VOLTREAVER LVL 1 · STORM SPEAR LUNGE',
    subtitle: 'Exact LVL 1 portrait — hooded iron-masked conduit driving a crackling cyan lightning spear',
    gifUrl: VOLTREAVER_LVL1_GIF_URL,
    rgbaStripUrl: VOLTREAVER_LVL1_STRIP_URL,
    sheetUrl: VOLTREAVER_LVL1_SHEET_URL,
    durationMs: 900,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'CONDUIT GUARD', description: 'Exact LVL 1 iron-masked Voltreaver braces his glowing storm spear.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'STATIC CHARGE', description: 'Coils back as blue-white arcs snap along the iron spear shaft.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'VOLT THRUST', description: 'Lunges forward piercing through a surging electric spearhead trail.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'TEMPEST DISCHARGE', description: 'Unleashes forked cyan lightning bolts radiating from the spear tip.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'ARC DISSIPATE', description: 'Recoil dissipates into crackling sparks around the lowered halberd.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'STORM RESET', description: 'Returns upright holding the storm conduit diagonally in guard.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: CRIMSONHORN_LVL1_STRIKE_ID,
    label: 'CRIMSONHORN LVL 1 · TWIN CLEAVER REND',
    subtitle: 'Exact LVL 1 portrait — horned iron brawler tearing forward with twin notched blood cleavers',
    gifUrl: CRIMSONHORN_LVL1_GIF_URL,
    rgbaStripUrl: CRIMSONHORN_LVL1_STRIP_URL,
    sheetUrl: CRIMSONHORN_LVL1_SHEET_URL,
    durationMs: 880,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'BRAWLER STANCE', description: 'Exact LVL 1 horned Crimsonhorn grips twin notched iron cleavers.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'CLEAVER HOIST', description: 'Rears both notched blades overhead glowing faintly with ember heat.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'SCARLET CROSS SLASH', description: 'Lunges forward unleashing a fierce crimson X-slash arc.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'DOUBLE CLEAVE IMPACT', description: 'Drives both cleavers downward showering blazing red iron sparks.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'EMBER RECOIL', description: 'Flings the cleavers wide as fiery embers scatter past the frame.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'IRON RESET', description: 'Returns crouched and menacing gripping both twin cleavers.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: PYRESOUL_LVL1_STRIKE_ID,
    label: 'PYRESOUL LVL 1 · SOLAR FEATHER BURST',
    subtitle: 'Exact LVL 1 portrait — tiny black-ash phoenix hatchling launching golden fire feathers',
    gifUrl: PYRESOUL_LVL1_GIF_URL,
    rgbaStripUrl: PYRESOUL_LVL1_STRIP_URL,
    sheetUrl: PYRESOUL_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 220,
    boxHeightPct: 164,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'ASH HATCHLING', description: 'Exact LVL 1 black-ash phoenix chick ruffling glowing ember down.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'WING FLARE', description: 'Spreads tiny fiery wings igniting four golden solar feathers.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'PLUME LAUNCH', description: 'Hops skyward slinging four blazing golden fire feathers forward.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SOLAR SPARK BURST', description: 'Feathers flare outward in a radiant ring of warm golden embers.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'ASH DRIFT', description: 'Flutters down gently trailing glowing cinders and warm sparks.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'PERCH RESET', description: 'Perches upright with soft golden warmth across its ash feathers.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: TIDEMIR_LVL1_STRIKE_ID,
    label: 'TIDEMIR LVL 1 · TIDAL WAVE CRESCENT',
    subtitle: 'Exact LVL 1 portrait — coral-antlered sea siren sweeping a luminous turquoise tidal wave',
    gifUrl: TIDEMIR_LVL1_GIF_URL,
    rgbaStripUrl: TIDEMIR_LVL1_STRIP_URL,
    sheetUrl: TIDEMIR_LVL1_SHEET_URL,
    durationMs: 960,
    boxWidthPct: 224,
    boxHeightPct: 168,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'ABYSSAL POISE', description: 'Exact LVL 1 coral-antlered siren gathering glistening turquoise water.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'TIDE SWIRL', description: 'Arcs her arms raising a curling ring of seafoam and aqua droplets.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'CREST SURGE', description: 'Launches a sweeping turquoise tidal wave crescent forward.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'OCEAN CRASH', description: 'Cresting wave bursts into spraying seafoam and shimmering aqua arcs.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'SPRAY DISSIPATE', description: 'Droplets and ribbons of translucent water drift gracefully away.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'SERENE RETURN', description: 'Settles back cleanly into her coral-antlered Abyssal Siren pose.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: EMBERFANG_LVL1_STRIKE_ID,
    label: 'EMBERFANG LVL 1 · MOLTEN CLAW REND',
    subtitle: 'Exact LVL 1 portrait — volcanic horned brawler lunging with three-pronged magma claws',
    gifUrl: EMBERFANG_LVL1_GIF_URL,
    rgbaStripUrl: EMBERFANG_LVL1_STRIP_URL,
    sheetUrl: EMBERFANG_LVL1_SHEET_URL,
    durationMs: 900,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'OBSISIDIAN STANCE', description: 'Exact LVL 1 obsidian-armored Emberfang flexes three glowing molten claws.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'MAGMA IGNITE', description: 'Crouches tight as incandescent heat flares across horns and magma gauntlet.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'TRIPLE CLAW REND', description: 'Surges forward raking three blistering molten claw trails across the air.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'CINDER SHATTER', description: 'Claw swipe erupts in bright fiery sparks and glowing volcanic embers.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'SMOKE RECOIL', description: 'Pulls back trailing glowing volcanic cinders that fade out cleanly.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'VOLCANIC RESET', description: 'Settles upright in armored obsidian stance with glowing molten eyes.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: ZEPHYRA_LVL1_STRIKE_ID,
    label: 'ZEPHYRA LVL 1 · TEMPEST FALCON ARROW',
    subtitle: 'Exact LVL 1 portrait — leather-clad falconer drawing her longbow to fire a storm-feathered arrow',
    gifUrl: ZEPHYRA_LVL1_GIF_URL,
    rgbaStripUrl: ZEPHYRA_LVL1_STRIP_URL,
    sheetUrl: ZEPHYRA_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'FALCONER POISE', description: 'Exact LVL 1 brown-leather Zephyra grips her wooden longbow alongside her falcon.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'BOW FULL DRAW', description: 'Draws back the bowstring humming with emerald-cyan tempest wind.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'GALE RELEASE', description: 'Looses a razor-feathered lightning arrow surging past the bow limbs.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SONIC WAKE BURST', description: 'Spiral gale rings and sparks expand from the flying tempest arrow.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'WIND FOLLOW-THROUGH', description: 'Holds her smooth archery follow-through as breeze currents drift past.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'SCOUT RESET', description: 'Lowers her wooden longbow cleanly beside her loyal perched falcon.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: GRAVEHOWL_LVL1_STRIKE_ID,
    label: 'GRAVEHOWL LVL 1 · NETHER FANG HOWL',
    subtitle: 'Exact LVL 1 portrait — four-legged spectral wolf unleashing violet sonar howl waves & pounce claw',
    gifUrl: GRAVEHOWL_LVL1_GIF_URL,
    rgbaStripUrl: GRAVEHOWL_LVL1_STRIP_URL,
    sheetUrl: GRAVEHOWL_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'DUSK PROWL', description: 'Exact LVL 1 skeletal-ribbed black wolf stalks low with violet gaze.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'COIL & SNARL', description: 'Hunches haunches deep as lavender nether mist builds inside its jaws.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'SPECTRAL HOWL', description: 'Leaps forward roaring crescent violet sonar howl shockwaves outward.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'FANG & CLAW REND', description: 'Sweeps glowing purple claw arcs paired with surging howl waves.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'WRAITH REBOUND', description: 'Touches down agilely as purple shadow wisps fade into the air.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'PROWL RESET', description: 'Returns to all fours in sleek spectral-ribbed Dusk Wolf posture.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: IRONVOW_LVL1_STRIKE_ID,
    label: 'IRONVOW LVL 1 · CLOCKWORK HAMMER SMASH',
    subtitle: 'Exact LVL 1 portrait — cyclops bronze golem slamming down its iron warhammer & buckler',
    gifUrl: IRONVOW_LVL1_GIF_URL,
    rgbaStripUrl: IRONVOW_LVL1_STRIP_URL,
    sheetUrl: IRONVOW_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'CLOCKWORK GUARD', description: 'Exact LVL 1 cyclops-eyed bronze golem raises round shield and warhammer.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'PISTON WINDUP', description: 'Swings iron warhammer back overhead as warm amber forge sparks ignite.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'FORGE HAMMER DROP', description: 'Drives heavy hammer downward in a glowing molten bronze arc.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'RUNIC SHOCKWAVE', description: 'Impact bursts in metallic forge sparks and concentric bronze rune rings.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'HEAVY REBOUND', description: 'Hefts the hammer upward behind its iron buckler shield.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'SENTRY RESET', description: 'Locks squarely back into sturdy bronze clockwork sentry stance.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: VALORIS_LVL1_STRIKE_ID,
    label: 'VALORIS LVL 1 · DAWN SQUIRE CLEAVE',
    subtitle: 'Exact LVL 1 portrait — young Dawn Squire driving a radiant golden crossguard sword strike',
    gifUrl: VALORIS_LVL1_GIF_URL,
    rgbaStripUrl: VALORIS_LVL1_STRIP_URL,
    sheetUrl: VALORIS_LVL1_SHEET_URL,
    durationMs: 900,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'SQUIRE GUARD', description: 'Exact LVL 1 brown-haired Dawn Squire holds steel longsword across guard.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'SUNLIT RAISE', description: 'Lifts crossguard blade high as warm golden sunlight catches the fuller.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'SOLAR CLEAVE', description: 'Steps into a crisp diagonal slash trailing luminous golden dawn light.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'RADIANT BURST', description: 'Sword strike flares with clean golden starburst motes at impact.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'KNIGHT RECOIL', description: 'Follows through smoothly with balanced footwork and angled blade.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'DAWN RESET', description: 'Returns squarely to clean Dawn Squire salute guard.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: UMBRIS_LVL1_STRIKE_ID,
    label: 'UMBRIS LVL 1 · TWIN VOID PHANTOMS',
    subtitle: 'Exact LVL 1 portrait — purple-hooded rogue dashing through twin violet dagger slashes',
    gifUrl: UMBRIS_LVL1_GIF_URL,
    rgbaStripUrl: UMBRIS_LVL1_STRIP_URL,
    sheetUrl: UMBRIS_LVL1_SHEET_URL,
    durationMs: 880,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'HOODED STALK', description: 'Exact LVL 1 purple-hooded Umbris crouches low gripping twin void daggers.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'SHADOW BLINK', description: 'Phases forward as a translucent violet shadow clone splits behind him.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'PHANTOM CROSS', description: 'Crisscrosses both violet daggers leaving razor neon purple X-arcs.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'VOID SHATTER', description: 'Dual dagger cuts burst in sharp violet sparks and shadow wisps.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'MIST FADE', description: 'Slips back smoothly as trailing violet shadow ribbons dissolve.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'CLOAK RESET', description: 'Rematerializes low and poised with twin violet daggers ready.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: SYLPHORA_LVL1_STRIKE_ID,
    label: 'SYLPHORA LVL 1 · FROST CRYSTAL BLOOM',
    subtitle: 'Exact LVL 1 portrait — elf dew sprite unleashing a radiant frost snowflake burst',
    gifUrl: SYLPHORA_LVL1_GIF_URL,
    rgbaStripUrl: SYLPHORA_LVL1_STRIP_URL,
    sheetUrl: SYLPHORA_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'GLADE STANCE', description: 'Exact LVL 1 elf sprite cradles her glowing frost crystal orb.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'FROST GATHER', description: 'Raises both hands as icy crystal motes orbit the frost orb.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'CRYSTAL GLYPH', description: 'Thrusts palms forward summoning a glowing six-point frost star.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SNOWFLAKE BURST', description: 'Unleashes a blooming jagged snowflake shockwave cleanly in frame.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'MOONLIT MIST', description: 'Silky pale blue frost fog sparkles and fades around her.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'DEW RESET', description: 'Lowers back into her calm woodland stance holding the orb.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: VORGRIM_LVL1_STRIKE_ID,
    label: 'VORGRIM LVL 1 · DREAD CLEAVER',
    subtitle: 'Exact LVL 1 portrait — hooded skeleton executioner cleaving with notched iron blade',
    gifUrl: VORGRIM_LVL1_GIF_URL,
    rgbaStripUrl: VORGRIM_LVL1_STRIP_URL,
    sheetUrl: VORGRIM_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'CRYPT STALK', description: 'Exact LVL 1 hooded skeleton executioner grips his notched iron cleaver.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'BLIGHT WINDUP', description: 'Hoists the heavy cleaver aloft veiled in pale bone-green mist.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'IRON CLEAVE', description: 'Lunges forward chopping sharply down in a silver-crimson arc.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'GRAVE REND', description: 'Impact erupts into jagged crimson and spectral-green slash ribbons.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'ASH RECOIL', description: 'Draws the blade low as dark crypt wisps curl around his cloak.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'TOMB GUARD', description: 'Returns to his hunched stalking stance with blade ready.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: ASTRALON_LVL1_STRIKE_ID,
    label: 'ASTRALON LVL 1 · STARLIGHT ASTROLABE',
    subtitle: 'Exact LVL 1 portrait — astral initiate channeling lightning through golden armillary',
    gifUrl: ASTRALON_LVL1_GIF_URL,
    rgbaStripUrl: ASTRALON_LVL1_STRIP_URL,
    sheetUrl: ASTRALON_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'STAR GUARD', description: 'Exact LVL 1 Astralon holds his golden brass astrolabe poised at chest.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'ORBIT ALIGN', description: 'Spins the armillary rings as bright cyan-gold starlight gathers.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'VOLT CONDUIT', description: 'Braces one palm behind the ring while sapphire arcs snap around it.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'NOVA PULSE', description: 'Fires a focused cyan-and-gold lightning star burst straight forward.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'STAR MOTES', description: 'Lowers the astrolabe as lingering golden star sparkles fade.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'ASTRAL RESET', description: 'Returns calmly to standing guard holding the brass armillary.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: NYXARIS_LVL1_STRIKE_ID,
    label: 'NYXARIS LVL 1 · NIGHTSHADE VENOM SLASH',
    subtitle: 'Exact LVL 1 portrait — hooded nightshade rogue striking with emerald venom dagger',
    gifUrl: NYXARIS_LVL1_GIF_URL,
    rgbaStripUrl: NYXARIS_LVL1_STRIP_URL,
    sheetUrl: NYXARIS_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'SHADOW CROUCH', description: 'Exact LVL 1 Nyxaris crouches low drawing her emerald venom dagger.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'VENOM COIL', description: 'Coils back as glowing toxic jade ribbons curl off the blade.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'NIGHTSHADE DASH', description: 'Lunges forward piercing cleanly with an emerald streak.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'VIPER ARC', description: 'Rips twin sweeping neon-green venom crescent slashes outward.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'TOXIN FADE', description: 'Vaults backward as emerald venom droplets mist around her cloak.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'ALLEY GUARD', description: 'Settles back into her silent crouched rogue stance.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: THORNGUARD_LVL1_STRIKE_ID,
    label: 'THORNGUARD LVL 1 · BRAMBLE VINE LASH',
    subtitle: 'Exact LVL 1 portrait — sapling sentinel unleashing glowing green thorn vines',
    gifUrl: THORNGUARD_LVL1_GIF_URL,
    rgbaStripUrl: THORNGUARD_LVL1_STRIP_URL,
    sheetUrl: THORNGUARD_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'SAPLING STANCE', description: 'Exact LVL 1 Thornguard stands poised with amber eyes glowing.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'VINE COIL', description: 'Raises both wooden arms as glowing green thorn vines spiral outward.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'LEAF FLURRY', description: 'Leaps forward slashing emerald leaf-energy arcs from both claws.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'THORN WHIP', description: 'Lashes looping emerald bramble vines straight toward the target.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'GROVE SPORES', description: 'Lands lightly as glowing golden-green forest spores drift free.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'ROOT GUARD', description: 'Roots back into a calm attentive sapling posture.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: KRYOVEX_LVL1_STRIKE_ID,
    label: 'KRYOVEX LVL 1 · RIME SPEAR BURST',
    subtitle: 'Exact LVL 1 portrait — frost squire driving a crystalline ice spear thrust',
    gifUrl: KRYOVEX_LVL1_GIF_URL,
    rgbaStripUrl: KRYOVEX_LVL1_STRIP_URL,
    sheetUrl: KRYOVEX_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'FROST GUARD', description: 'Exact LVL 1 Kryovex braces his chainmail stance with ice-tipped spear.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'RIME CHAMBER', description: 'Draws the spear shoulder-high as pale frost wisps gather along the blade.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'GLACIER THRUST', description: 'Lunges sharply forward driving a glowing crystalline spearhead.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SHARD STARBURST', description: 'Impacts in a sharp radial cyan ice crystal starburst across the tip.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'BLIZZARD RECOIL', description: 'Pulls back into guard as sparkling snow mist trails his cloak.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'CITADEL RESET', description: 'Resets cleanly with spear upright and pale blue cloak settled.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: TERRABANE_LVL1_STRIKE_ID,
    label: 'TERRABANE LVL 1 · BASALT HAMMER SLAM',
    subtitle: 'Exact LVL 1 portrait — mossy stone warden smashing heavy basalt warhammer',
    gifUrl: TERRABANE_LVL1_GIF_URL,
    rgbaStripUrl: TERRABANE_LVL1_STRIP_URL,
    sheetUrl: TERRABANE_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'BASALT GUARD', description: 'Exact LVL 1 Terrabane braces in mossy slate armor with stone warhammer.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'MONOLITH HOIST', description: 'Hoists the heavy basalt hammer overhead gathering amber-green earth energy.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'SLATE CLEAVE', description: 'Lunges downward sweeping a blazing golden-amber kinetic arc.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'CRATER IMPACT', description: 'Drives the hammerhead down in an explosive stone-shatter shockwave.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'DUST RECOIL', description: 'Pulls the hammer back as glowing dust motes and pebbles scatter.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'CORRIDOR RESET', description: 'Settles firmly into guard with warhammer diagonally across hips.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: AURELIUS_LVL1_STRIKE_ID,
    label: 'AURELIUS LVL 1 · LIONHEART CLEAVE',
    subtitle: 'Exact LVL 1 portrait — gilded lion-crest knight unleashing golden crescent wave',
    gifUrl: AURELIUS_LVL1_GIF_URL,
    rgbaStripUrl: AURELIUS_LVL1_STRIP_URL,
    sheetUrl: AURELIUS_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'LIONHEART GUARD', description: 'Exact LVL 1 Aurelius rests his golden broadsword across his shoulder.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'SUNCREST IGNITE', description: 'Raises the broadsword ablaze with warm radiant golden sun-flames.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'GILDED LUNGE', description: 'Lunges cleanly sweeping a glowing white-gold crescent ribbon.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SANCTUM CRESCENT', description: 'Impacts forward releasing a sharp golden crescent wave and sparkles.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'EMBER LOWER', description: 'Lowers the gleaming sword as warm golden embers drift away.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'CITADEL STANCE', description: 'Returns cleanly with golden broadsword poised on his shoulder.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: VOLTCALIBER_LVL1_STRIKE_ID,
    label: 'VOLTCALIBER LVL 1 · ARC-PLASMA SHOT',
    subtitle: 'Exact LVL 1 portrait — goggled artillerist firing cyan arc-plasma lightning bolt',
    gifUrl: VOLTCALIBER_LVL1_GIF_URL,
    rgbaStripUrl: VOLTCALIBER_LVL1_STRIP_URL,
    sheetUrl: VOLTCALIBER_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'SPARK READY', description: 'Exact LVL 1 Voltcaliber holds his glowing cyan plasma pistol at ready.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'COIL CHARGE', description: 'Aims down sights as electric-blue arcs crackle across the chamber.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'PLASMA FIRE', description: 'Fires a focused cyan muzzle flare and lightning bolt stream rightward.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'ARC STARBURST', description: 'Discharges a brilliant cyan-white starburst and forked plasma bolts.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'VENT RECOIL', description: 'Lowers the smoking barrel as tiny blue electric sparks dissipate.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'STORM RESET', description: 'Resets calmly in royal-blue coat with pistol braced across his chest.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: VEILWING_LVL1_STRIKE_ID,
    label: 'VEILWING LVL 1 · DUSK SHRIEK WAVE',
    subtitle: 'Exact LVL 1 portrait — hooded dusk shrieker casting hollow violet-cyan sonic rings',
    gifUrl: VEILWING_LVL1_GIF_URL,
    rgbaStripUrl: VEILWING_LVL1_STRIP_URL,
    sheetUrl: VEILWING_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'CLOAK POISE', description: 'Exact LVL 1 Veilwing stands shrouded in midnight-indigo robes.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'MIST GATHER', description: 'Draws hands upward as dark cyan-violet spectral wisps coil nearby.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'CRESCENT CAST', description: 'Thrusts both hands forward hurling twin curved violet-cyan shriek arcs.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SONIC SHRIEK', description: 'Unleashes hollow swirling cyan-violet sonic rings ripping rightward.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'WISP RECOIL', description: 'Cloak billows backward as fading spectral smoke drifts off fingertips.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'SILENT VEIL', description: 'Settles cleanly back into shadowed upright mystic stance.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: CINDERMAW_LVL1_STRIKE_ID,
    label: 'CINDERMAW LVL 1 · EMBER POUNCE BREATH',
    subtitle: 'Exact LVL 1 portrait — ash pup lunging with blazing orange flame stream & starburst',
    gifUrl: CINDERMAW_LVL1_GIF_URL,
    rgbaStripUrl: CINDERMAW_LVL1_STRIP_URL,
    sheetUrl: CINDERMAW_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'ASH STANCE', description: 'Exact LVL 1 Cindermaw crouches alertly with glowing orange magma cracks.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'EMBER SNARL', description: 'Coils low with ears back as hot sparks snap around its jaws.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'FLAME POUNCE', description: 'Leaps rightward breathing a tapering golden-orange stream of fire.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'CINDER BURST', description: 'Snaps wide unleashing a jagged fiery ember ring starburst rightward.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'SOOT SKID', description: 'Braces down in swirling dust embers with warm smoke trailing from muzzle.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'PACK RESET', description: 'Returns squarely to glowing four-legged guard stance.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: BASALTION_LVL1_STRIKE_ID,
    label: 'BASALTION LVL 1 · SEISMIC QUARRY FIST',
    subtitle: 'Exact LVL 1 portrait — cracked basalt golem unleashing amber rock-shatter punch',
    gifUrl: BASALTION_LVL1_GIF_URL,
    rgbaStripUrl: BASALTION_LVL1_STRIP_URL,
    sheetUrl: BASALTION_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'STONE GUARD', description: 'Exact LVL 1 Basaltion stands planted with glowing amber eyes.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'MAGMA WINDUP', description: 'Twists heavy torso back charging molten-orange chest seams.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'ROCK HAYMAKER', description: 'Drives its colossal right basalt fist forward flinging pebble chips.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'QUARRY SHATTER', description: 'Detonates a jagged amber shockwave and flying stone fragments.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'DUST RECOIL', description: 'Follows through heavily as rock dust and dying sparks scatter.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'MONOLITH REST', description: 'Straightens back into stoic carved-basalt sentry posture.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: SOLARION_LVL1_STRIKE_ID,
    label: 'SOLARION LVL 1 · SUNBURST LANCE',
    subtitle: 'Exact LVL 1 portrait — sun-crowned paladin unleashing gilded solar spear & halo ring',
    gifUrl: SOLARION_LVL1_GIF_URL,
    rgbaStripUrl: SOLARION_LVL1_STRIP_URL,
    sheetUrl: SOLARION_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'DAWN GUARD', description: 'Exact LVL 1 Solarion holds her gilded sun-spear poised in silver plate.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'SOLAR CHARGE', description: 'Raises the spearhead high as a golden sunburst halo ignites.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'LANCE BEAM', description: 'Lunges forward driving a blazing spear-tip beam of golden sunlight.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SUN RING HALO', description: 'Detonates a spiked hollow golden sun-ring starburst rightward.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'RADIANT LOWER', description: 'Lowers the lance gracefully as tiny golden motes scatter.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'CITADEL REST', description: 'Stands upright with sun-spear grounded beside gleaming armor.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: PLAGUEBORN_LVL1_STRIKE_ID,
    label: 'PLAGUEBORN LVL 1 · BLIGHT FLASK SHATTER',
    subtitle: 'Exact LVL 1 portrait — plague doctor hurling glowing emerald flask & acid splash',
    gifUrl: PLAGUEBORN_LVL1_GIF_URL,
    rgbaStripUrl: PLAGUEBORN_LVL1_STRIP_URL,
    sheetUrl: PLAGUEBORN_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'VIAL INSPECT', description: 'Exact LVL 1 Plagueborn holds two glowing emerald alchemy vials ready.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'FLASK WINDUP', description: 'Draws back the uncorked bottle as neon-green fumes curl off the neck.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'ACID PITCH', description: 'Hurls the glowing green glass flask along an arcing spark trail.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'BLIGHT SPLASH', description: 'Shatters the flask into jagged emerald acid droplets and rising vapor.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'FUME DRIFT', description: 'Recovers forward while dissipating toxic droplets settle in air.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'FRESH VIAL', description: 'Readies another glowing emerald flask at his leather belt.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: RIFTWARDEN_LVL1_STRIKE_ID,
    label: 'RIFTWARDEN LVL 1 · CHRONO RIFT SPIRAL',
    subtitle: 'Exact LVL 1 portrait — hourglass sentinel unleashing hollow cyan time-portal vortex',
    gifUrl: RIFTWARDEN_LVL1_GIF_URL,
    rgbaStripUrl: RIFTWARDEN_LVL1_STRIP_URL,
    sheetUrl: RIFTWARDEN_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'HOURGLASS HOLD', description: 'Exact LVL 1 Riftwarden cradles her glowing cyan hourglass upright.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'SAND TILT', description: 'Tilts the brass frame as turquoise temporal wisps swirl outward.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'RIFT ARCS', description: 'Extends the hourglass flinging twin sweeping cyan chrono-sand ribbons.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'TIME PORTAL', description: 'Opens a spinning hollow turquoise portal spiral spraying sand shards.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'TEMPORAL CALM', description: 'Draws the hourglass back while fine cyan rift light fades clean.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'TIMELINE RESET', description: 'Holds the quiet glowing hourglass steady in her cloister cloak.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: GLACIERMAW_LVL1_STRIKE_ID,
    label: 'GLACIERMAW LVL 1 · RIME HATCHLING BREATH',
    subtitle: 'Exact LVL 1 portrait — frostwyrm hatchling in glowing egg unleashing frost breath & ice shards',
    gifUrl: GLACIERMAW_LVL1_GIF_URL,
    rgbaStripUrl: GLACIERMAW_LVL1_STRIP_URL,
    sheetUrl: GLACIERMAW_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'EGG HATCH', description: 'Exact LVL 1 Glaciermaw perches alertly inside his cracked glowing cyan ice egg.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'FROST INHALE', description: 'Draws a chilling breath as swirling teal frost mist curls around his neck.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'RIME CONE', description: 'Blasts a fierce torrent of glowing cyan frost breath tapering cleanly forward.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SHARD BURST', description: 'Spits crystalline ice shards framed by a spinning blizzard swirl around the egg.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'SNOW SNEEZE', description: 'Recoils with eyes squeezed shut letting out playful smoke puffs and frost sparks.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'PERCH READY', description: 'Settles calmly inside the glowing cracked eggshell ready to strike again.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: MORGATHA_LVL1_STRIKE_ID,
    label: 'MORGATHA LVL 1 · GRAVE SOUL VORTEX',
    subtitle: 'Exact LVL 1 portrait — hooded necromancer casting twin soul wisps & hollow emerald portal',
    gifUrl: MORGATHA_LVL1_GIF_URL,
    rgbaStripUrl: MORGATHA_LVL1_STRIP_URL,
    sheetUrl: MORGATHA_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'CRYPT STANCE', description: 'Exact LVL 1 Morgatha stands poised in her tattered violet cloak gripping her bone staff.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'STAFF RAISE', description: 'Hoists the gnarled bone staff overhead igniting spectral emerald flames at the tip.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'SOUL WISPS', description: 'Thrusts her staff forward summoning twin undulating green soul wisp tendrils.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'EMERALD PORTAL', description: 'Opens a blazing hollow emerald necromantic vortex right before her outstretched hand.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'ASH DISSIPATE', description: 'Lowers her staff steadily as lingering green grave sparks curl into air.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'GRAVE STILL', description: 'Plants her bone staff upright returning to her quiet sentinel silhouette.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: KENJIRA_LVL1_STRIKE_ID,
    label: 'KENJIRA LVL 1 · STORM RONIN DRAW',
    subtitle: 'Exact LVL 1 portrait — bamboo-hat samurai drawing crackling triple lightning crescent blades',
    gifUrl: KENJIRA_LVL1_GIF_URL,
    rgbaStripUrl: KENJIRA_LVL1_STRIP_URL,
    sheetUrl: KENJIRA_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'IAIJUTSU POISE', description: 'Exact LVL 1 Kenjira stands ready under her bamboo kasa hat gripping her sheathed katana.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'SPARK DRAW', description: 'Crouches low as crisp white-blue lightning crackles along the drawn scabbard.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'FIRST CRESCENT', description: 'Sweeps her katana out carving a blazing white-blue crescent arc across the air.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'TRIPLE TEMPEST', description: 'Launches triple razor-sharp electric crescent waves splitting forked lightning bolts.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'STATIC BLADE', description: 'Holds her low follow-through as crackling thunder arcs fade down the steel edge.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'WIND RESHEATHE', description: 'Resheathes the katana upright while her royal-blue haori billows in alpine wind.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: THALASSOR_LVL1_STRIKE_ID,
    label: 'THALASSOR LVL 1 · ABYSSAL WHIRLPOOL',
    subtitle: 'Exact LVL 1 portrait — barnacle baby kraken lashing tidal whip & hollow whirlpool vortex',
    gifUrl: THALASSOR_LVL1_GIF_URL,
    rgbaStripUrl: THALASSOR_LVL1_STRIP_URL,
    sheetUrl: THALASSOR_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'COILED FLOAT', description: 'Exact LVL 1 Thalassor hovers poised with barnacle-crusted mantle and glowing turquoise eyes.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'TIDE GATHER', description: 'Pulls curling tentacles inward as dark turquoise current wisps swirl around its dome.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'WHIP LASH', description: 'Snaps twin front tentacles outward unleashing a curling turquoise tidal whip arc.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'MAELSTROM RING', description: 'Propels a spinning hollow turquoise whirlpool vortex ringed in spraying brine droplets.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'BUBBLE DRIFT', description: 'Recoils softly through glowing turquoise deep-sea bubbles.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'REEF STANCE', description: 'Settles calm with splayed tentacles eyeing the next prey.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: VESPERION_LVL1_STRIKE_ID,
    label: 'VESPERION LVL 1 · CRIMSON FANG VORTEX',
    subtitle: 'Exact LVL 1 portrait — nightspawn vampire unleashing blood-mist swirl & ruby fang slashes',
    gifUrl: VESPERION_LVL1_GIF_URL,
    rgbaStripUrl: VESPERION_LVL1_STRIP_URL,
    sheetUrl: VESPERION_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'NIGHT POISE', description: 'Exact LVL 1 Vesperion stands upright in his tattered obsidian cloak and dark leather armor.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'BLOOD GATHER', description: 'Crouches with cloak billowing while crimson blood-mist coils around his clawed palm.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'BAT REND', description: 'Lunges forward unleashing twin glowing ruby slash arcs flanked by dark crimson bat sparks.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'CRIMSON VORTEX', description: 'Whips a swirling blood-mist spiral behind him while hurling triple razor ruby fang slashes.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'PETAL DRIFT', description: 'Lands smoothly as crimson embers and night petals scatter across his cape.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'CRYPT STILL', description: 'Returns upright beneath his high obsidian collar with glowing red gaze.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: KAIROZEN_LVL1_STRIKE_ID,
    label: 'KAIROZEN LVL 1 · SUNFIST HALO STRIKE',
    subtitle: 'Exact LVL 1 portrait — temple monk punching blazing golden shockwave beam & solar halo',
    gifUrl: KAIROZEN_LVL1_GIF_URL,
    rgbaStripUrl: KAIROZEN_LVL1_STRIP_URL,
    sheetUrl: KAIROZEN_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'TEMPLE GUARD', description: 'Exact LVL 1 Kairozen holds a crisp martial stance in her burnt-orange monk tunic and sash.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'QI IGNITE', description: 'Snaps her right punch forward as warm golden solar qi sparks blaze off her knuckles.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'DAWN THRUST', description: 'Fires a focused golden straight punch through a glowing amber shockwave ring and light beam.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SUNFIST HALO', description: 'Peak lunge unleashes a blazing hollow golden solar-flare halo radiating fiery arcs outward.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'SPARK RECOIL', description: 'Draws back smoothly into guard as fading golden qi flecks drift past her wrists.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'MONK RESET', description: 'Returns cleanly to balanced upright stance facing right with trailing headband.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: URSARION_LVL1_STRIKE_ID,
    label: 'URSARION LVL 1 · BRIAR CLAW REND',
    subtitle: 'Exact LVL 1 portrait — iron-collared bear unleashing emerald claw arcs & hollow druid ring',
    gifUrl: URSARION_LVL1_GIF_URL,
    rgbaStripUrl: URSARION_LVL1_STRIP_URL,
    sheetUrl: URSARION_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'WILDWOOD GUARD', description: 'Exact LVL 1 Ursarion stands alert on all fours wearing its jagged iron-thorn collar.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'BRIAR REAR', description: 'Rears back roaring as emerald earth-magic sparks gather along its raised paw.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'EMERALD CLAW', description: 'Lunges right tearing three jagged emerald-amber claw arcs and stone shards.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'DRUID RING', description: 'Peak impact manifests a glowing hollow emerald-amber thorn shockwave ring.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'MOSS SETTLE', description: 'Drops onto heavy paws through swirling translucent emerald aura wisps and embers.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'SENTINEL STILL', description: 'Returns smoothly to a grounded low guard facing right with glowing amber eyes.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: RAVENNA_LVL1_STRIKE_ID,
    label: 'RAVENNA LVL 1 · STORM CUTLASS ARC',
    subtitle: 'Exact LVL 1 portrait — pirate rascal slashing crackling cyan-white lightning crescents',
    gifUrl: RAVENNA_LVL1_GIF_URL,
    rgbaStripUrl: RAVENNA_LVL1_STRIP_URL,
    sheetUrl: RAVENNA_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'DECKHAND STANCE', description: 'Exact LVL 1 Ravenna grips her curved steel cutlass beneath her weathered tricorn hat.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'STORM CHARGE', description: 'Raises her blade overhead as electric cyan-white storm lightning arcs along the edge.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'GALE SLASH', description: 'Sweeps forward releasing a wide crescent wave of crackling lightning and spray sparks.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SQUALL CROSS', description: 'Twin crossed cyan lightning bolts detonate sharply off her thrusting cutlass tip.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'ARC DISSIPATE', description: 'Lowers her smoking crackling blade as fading storm sparks drift around her coat.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'CAPTAIN POISE', description: 'Resets cleanly facing right with cutlass ready and windblown hair settled.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: LUMINARA_LVL1_STRIKE_ID,
    label: 'LUMINARA LVL 1 · LANTERN STARBURST',
    subtitle: 'Exact LVL 1 portrait — woodland fairy channeling golden lantern beam & solar starburst',
    gifUrl: LUMINARA_LVL1_GIF_URL,
    rgbaStripUrl: LUMINARA_LVL1_STRIP_URL,
    sheetUrl: LUMINARA_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 222,
    boxHeightPct: 166,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'WISP HOVER', description: 'Exact LVL 1 Luminara floats with veined golden wings beside her glowing brass lantern.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'RADIANT GATHER', description: 'Extends both hands as swirling warm-white light wisps flare around the lantern glass.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'LANTERN BEAM', description: 'Channels a concentrated golden star-beam streaming rightward across the twilight.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'SOLAR FLARE', description: 'Peak burst unleashes a brilliant hollow golden starburst halo radiating sharp light rays.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'FIREFLY DRIFT', description: 'Wings steady as a soft golden halo and warm firefly sparks orbit her lantern.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'TWILIGHT STILL', description: 'Hovers serenely facing right beside her steadily glowing golden lantern.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: MALAKOR_LVL6_STRIKE_ID,
    label: 'MALAKOR LVL 6 · EXTRACT AUTO INFERNO',
    subtitle: 'Exact LVL 6 portrait — obsidian overlord rising into held hellfire cast & meteor barrage',
    gifUrl: MALAKOR_LVL6_GIF_URL,
    rgbaStripUrl: MALAKOR_LVL6_STRIP_URL,
    sheetUrl: MALAKOR_LVL6_SHEET_URL,
    durationMs: 960,
    boxWidthPct: 234,
    boxHeightPct: 174,
    centerLeftPct: '50%',
    centerTopPct: '42%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'OVERLORD GUARD', description: 'Malakor LVL 6 stands clad in lava-veined obsidian plate beneath his blazing crown flames.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'MAGMA GATHER', description: 'Coils backward pulling swirling hellfire and jagged lava fragments between his gauntlets.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'INFERNAL DRIVE', description: 'Drives forward thrusting an explosive arc of magma flame rightward outside the frame.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'HELD METEOR CAST', description: 'Locks upright with right claw outstretched channeling a focused hellfire vortex (held Z3 pose).', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'ABYSSAL SURGE', description: 'Golden-red inferno shockwave swirls high around his horned silhouette.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'THRONE RETURN', description: 'Settles back cleanly into commanding obsidian overlord stance with glowing embers.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: BLIGHTFANG_LVL6_STRIKE_ID,
    label: 'BLIGHTFANG LVL 6 · EXTRACT AUTO HYDRA VENOM',
    subtitle: 'Exact LVL 6 portrait — 3-headed Hydra Sovereign rising into held venom & storm cast',
    gifUrl: BLIGHTFANG_LVL6_GIF_URL,
    rgbaStripUrl: BLIGHTFANG_LVL6_STRIP_URL,
    sheetUrl: BLIGHTFANG_LVL6_SHEET_URL,
    durationMs: 960,
    boxWidthPct: 242,
    boxHeightPct: 176,
    centerLeftPct: '50%',
    centerTopPct: '42%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'HYDRA GUARD', description: 'Blightfang LVL 6 hovers poised in emerald carapace flanked by flanking hydra heads.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'VENOM COIL', description: 'Three hydra heads hiss and rear back as emerald venom and violet static gather.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'SERPENT LUNGE', description: 'Lunges forward unleashing a searing ribbon of emerald venom outside the border.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'TRI-HYDRA FOCUS', description: 'Hovers upright channeling an emerald venom singularity orb and violet lightning (held Z3 pose).', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'ABYSSAL BLIGHT BURST', description: 'Hydra heads roar as toxic emerald shockwaves and violet sparks flare upward.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'SOVEREIGN RETURN', description: 'Settles smoothly back into her crisp Level 6 Hydra Sovereign guard stance.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: KITSARA_LVL1_STRIKE_ID,
    label: 'KITSARA LVL 1 · SPARK TAIL POUNCE',
    subtitle: 'Exact LVL 1 portrait — golden lightning fox pup unleashing electric tail fan pounce',
    gifUrl: KITSARA_LVL1_GIF_URL,
    rgbaStripUrl: KITSARA_LVL1_STRIP_URL,
    sheetUrl: KITSARA_LVL1_SHEET_URL,
    durationMs: 920,
    boxWidthPct: 226,
    boxHeightPct: 168,
    centerLeftPct: '50%',
    centerTopPct: '44%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'SPARK CROUCH', description: 'Exact LVL 1 Kitsara coils low with golden lightning crackling across her fluffy ears and tail.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'STATIC CHARGE', description: 'Sparks arc along her paws and twin golden tail tufts as she prepares to bound forward.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'THUNDER LEAP', description: 'Springs forward trailing a sharp ribbon of golden-white electric plasma.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'TAIL FAN BOLT', description: 'Whips her tail unleashing a dazzling golden lightning fan slash across the target.', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'ARC RECOIL', description: 'Lands gracefully in a crackling electric arc clearing outward through the mist.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'ALERT GUARD', description: 'Settles lightly back into her playful spark-pup stance facing right.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
  },
  {
    id: GLACIERMAW_LVL6_STRIKE_ID,
    label: 'GLACIERMAW LVL 6 · ABSOLUTE ZERO MAW',
    subtitle: 'Exact LVL 6 portrait — Frostwyrm Leviathan roaring a mouth-breathed cryo-beam',
    gifUrl: GLACIERMAW_LVL6_GIF_URL,
    rgbaStripUrl: GLACIERMAW_LVL6_STRIP_URL,
    sheetUrl: GLACIERMAW_LVL6_SHEET_URL,
    durationMs: 980,
    boxWidthPct: 244,
    boxHeightPct: 178,
    centerLeftPct: '50%',
    centerTopPct: '42%',
    stages: [
      { stageNumber: 1, frameLabel: 'FRAME 1', stageTitle: 'GLACIAL HOVER', description: 'Glaciermaw LVL 6 spreads jagged crystalline wings in sub-zero stillness.', bgSize: '200% 300%', bgPosition: '0% 0%', rgbaStripPosition: '0% 0%' },
      { stageNumber: 2, frameLabel: 'FRAME 2', stageTitle: 'FROST INHALE', description: 'Rears back as swirling cryo vapor and ice shards pull inward into its jaws.', bgSize: '200% 300%', bgPosition: '100% 0%', rgbaStripPosition: '20% 0%' },
      { stageNumber: 3, frameLabel: 'FRAME 3', stageTitle: 'MAW IGNITION', description: 'Snaps jaws wide unleashing a blinding cyan cryo-jet straight from its mouth.', bgSize: '200% 300%', bgPosition: '0% 50%', rgbaStripPosition: '40% 0%' },
      { stageNumber: 4, frameLabel: 'FRAME 4', stageTitle: 'ABSOLUTE ZERO BEAM', description: 'Locks upright roaring an unstoppable mouth-breathed cryo beam (held Z3 pose).', bgSize: '200% 300%', bgPosition: '100% 50%', rgbaStripPosition: '60% 0%' },
      { stageNumber: 5, frameLabel: 'FRAME 5', stageTitle: 'SHATTER SHOCKWAVE', description: 'Diamond-dust shockwave and frost lances erupt outward across the frozen sky.', bgSize: '200% 300%', bgPosition: '0% 100%', rgbaStripPosition: '80% 0%' },
      { stageNumber: 6, frameLabel: 'FRAME 6', stageTitle: 'PERMAFROST SETTLE', description: 'Settles cleanly back into its commanding Frostwyrm Leviathan guard.', bgSize: '200% 300%', bgPosition: '100% 100%', rgbaStripPosition: '100% 0%' },
    ],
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
 * Returns the character family & level for any Extract Auto-eligible card
 * (e.g. `card-ironclad-lvl1` -> `{ family: 'ironclad', level: 1 }`,
 *  `card-drakos-lvl3` -> `{ family: 'drakos', level: 3 }`).
 */
export function extractAutoFamilyForCard(
  card: ExtractAutoCardIdentity | null | undefined
): { family: string; level: number } | null {
  if (!card) return null;
  const idMatch = card.id?.match(/^card-([a-z0-9]+)-lvl([1-6])$/i);
  if (idMatch) return { family: idMatch[1].toLowerCase(), level: parseInt(idMatch[2], 10) };
  const artMatch = card.artKey?.match(/^([a-z0-9]+)-lvl([1-6])$/i);
  if (artMatch) return { family: artMatch[1].toLowerCase(), level: parseInt(artMatch[2], 10) };
  const nameMatch = card.name?.trim().match(/^([a-z0-9]+)\s+lvl\s*([1-6])$/i);
  if (nameMatch) return { family: nameMatch[1].toLowerCase(), level: parseInt(nameMatch[2], 10) };
  return null;
}

/**
 * Returns the character family when the card is an LVL 3 card (e.g. card id `card-ironclad-lvl3`,
 * artKey `ironclad-lvl3`, or name `IRONCLAD LVL 3`), otherwise null.
 */
export function extractAutoLvl3FamilyForCard(
  card: ExtractAutoCardIdentity | null | undefined
): string | null {
  const match = extractAutoFamilyForCard(card);
  return match && match.level === 3 ? match.family : null;
}

/** Resolves the Level 1 pilot strike ID when this card is an enabled Level 1 pilot family. */
export function resolveExtractAutoLvl1PilotSequenceId(
  card: ExtractAutoCardIdentity | null | undefined
): CardAttackSequenceId | null {
  const match = extractAutoFamilyForCard(card);
  if (!match || match.level !== 1) return null;
  if (!EXTRACT_AUTO_LVL1_PILOT_FAMILIES.has(match.family)) return null;
  if (match.family === 'ironclad') return IRONCLAD_LVL1_STRIKE_ID;
  if (match.family === 'drakos') return DRAKOS_LVL1_STRIKE_ID;
  if (match.family === 'duskweaver') return DUSKWEAVER_LVL1_STRIKE_ID;
  if (match.family === 'blightfang') return BLIGHTFANG_LVL1_STRIKE_ID;
  if (match.family === 'dawnblade') return DAWNBLADE_LVL1_STRIKE_ID;
  if (match.family === 'frostveil') return FROSTVEIL_LVL1_STRIKE_ID;
  if (match.family === 'voltreaver') return VOLTREAVER_LVL1_STRIKE_ID;
  if (match.family === 'crimsonhorn') return CRIMSONHORN_LVL1_STRIKE_ID;
  if (match.family === 'pyresoul') return PYRESOUL_LVL1_STRIKE_ID;
  if (match.family === 'tidemir') return TIDEMIR_LVL1_STRIKE_ID;
  if (match.family === 'emberfang') return EMBERFANG_LVL1_STRIKE_ID;
  if (match.family === 'zephyra') return ZEPHYRA_LVL1_STRIKE_ID;
  if (match.family === 'gravehowl') return GRAVEHOWL_LVL1_STRIKE_ID;
  if (match.family === 'ironvow') return IRONVOW_LVL1_STRIKE_ID;
  if (match.family === 'valoris') return VALORIS_LVL1_STRIKE_ID;
  if (match.family === 'umbris') return UMBRIS_LVL1_STRIKE_ID;
  if (match.family === 'sylphora') return SYLPHORA_LVL1_STRIKE_ID;
  if (match.family === 'vorgrim') return VORGRIM_LVL1_STRIKE_ID;
  if (match.family === 'astralon') return ASTRALON_LVL1_STRIKE_ID;
  if (match.family === 'nyxaris') return NYXARIS_LVL1_STRIKE_ID;
  if (match.family === 'thornguard') return THORNGUARD_LVL1_STRIKE_ID;
  if (match.family === 'kryovex') return KRYOVEX_LVL1_STRIKE_ID;
  if (match.family === 'terrabane') return TERRABANE_LVL1_STRIKE_ID;
  if (match.family === 'aurelius') return AURELIUS_LVL1_STRIKE_ID;
  if (match.family === 'voltcaliber') return VOLTCALIBER_LVL1_STRIKE_ID;
  if (match.family === 'veilwing') return VEILWING_LVL1_STRIKE_ID;
  if (match.family === 'cindermaw') return CINDERMAW_LVL1_STRIKE_ID;
  if (match.family === 'basaltion') return BASALTION_LVL1_STRIKE_ID;
  if (match.family === 'solarion') return SOLARION_LVL1_STRIKE_ID;
  if (match.family === 'plagueborn') return PLAGUEBORN_LVL1_STRIKE_ID;
  if (match.family === 'riftwarden') return RIFTWARDEN_LVL1_STRIKE_ID;
  if (match.family === 'glaciermaw') return GLACIERMAW_LVL1_STRIKE_ID;
  if (match.family === 'morgatha') return MORGATHA_LVL1_STRIKE_ID;
  if (match.family === 'kenjira') return KENJIRA_LVL1_STRIKE_ID;
  if (match.family === 'thalassor') return THALASSOR_LVL1_STRIKE_ID;
  if (match.family === 'vesperion') return VESPERION_LVL1_STRIKE_ID;
  if (match.family === 'kairozen') return KAIROZEN_LVL1_STRIKE_ID;
  if (match.family === 'ursarion') return URSARION_LVL1_STRIKE_ID;
  if (match.family === 'ravenna') return RAVENNA_LVL1_STRIKE_ID;
  if (match.family === 'luminara') return LUMINARA_LVL1_STRIKE_ID;
  if (match.family === 'kitsara') return KITSARA_LVL1_STRIKE_ID;
  return null;
}

/**
 * Generated Extract Auto strike assets strictly matched to THIS card's exact level.
 * Golden Rule #0: NEVER reuse a Level 3 (or other level's) sprite sheet on a different level card!
 */
export function resolveExtractAutoStrikeForCard(
  card: ExtractAutoCardIdentity | null | undefined
): ExtractAutoLvl3StrikeAsset | null {
  const match = extractAutoFamilyForCard(card);
  if (!match) return null;
  if (match.level === 3) {
    return EXTRACT_AUTO_LVL3_STRIKES[match.family] ?? null;
  }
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

/** Returns the archetype strike style label & metadata for a given card. */
export function resolveCardStrikeArchetype(
  card: (ExtractAutoCardIdentity & Partial<Pick<CardData, 'classification' | 'element' | 'attackIcon' | 'subtitle'>>) | null | undefined
): { archetype: CardStrikeArchetype; label: string; shortLabel: string; accentHex: string } {
  const archetype = inferCardStrikeArchetype(card ?? null);
  const style = getArchetypeStrikeStyle(archetype, card?.element);
  return {
    archetype,
    label: style.label,
    shortLabel: style.shortLabel,
    accentHex: style.accentHex,
  };
}

export interface ExtractAutoLvl3Z3HeroOverride {
  url: string;
  centerXPct: number;
  handXPct: number;
  handYPct: number;
  /** Optional 6-frame Extract Auto strike strip that animates wind-up frames then holds the climax casting pose. */
  introStripUrl?: string | null;
  introFrameCount?: number;
  introHoldFrameIndex?: number;
  /** Optional pre-cut horizontal transparent projectile strip replacing smoky panel crops. */
  rocksStripUrl?: string | null;
  rocksFrameCount?: number;
  themeVariant?: 'caldera' | 'hellfire' | 'venom' | 'frost';
  chargeStyle?: 'rock-barrage' | 'palm-vortex-circle' | 'hydra-venom' | 'mouth-cryo-beam';
}

export function isMalakorLvl6Card(
  card: ExtractAutoCardIdentity | null | undefined
): boolean {
  if (!card) return false;
  return Boolean(
    card.id === 'card-malakor-lvl6' ||
      card.artKey === 'malakor-lvl6' ||
      card.name?.trim().toUpperCase() === 'MALAKOR LVL 6'
  );
}

export function isBlightfangLvl6Card(
  card: ExtractAutoCardIdentity | null | undefined
): boolean {
  if (!card) return false;
  return Boolean(
    card.id === 'card-blightfang-lvl6' ||
      card.artKey === 'blightfang-lvl6' ||
      card.name?.trim().toUpperCase() === 'BLIGHTFANG LVL 6'
  );
}

export function isGlaciermawLvl6Card(
  card: ExtractAutoCardIdentity | null | undefined
): boolean {
  if (!card) return false;
  return Boolean(
    card.id === 'card-glaciermaw-lvl6' ||
      card.artKey === 'glaciermaw-lvl6' ||
      card.name?.trim().toUpperCase() === 'GLACIERMAW LVL 6'
  );
}

/**
 * Per-family Extract Z3 full-body hero sprite for this card (LVL 6 Malakor, Blightfang, Glaciermaw, or LVL 3 Extract Auto cards).
 * Returns null for Terrabane LVL 6 so Terrabane keeps its legacy global sprite.
 */
export function resolveExtractAutoLvl3Z3HeroForCard(
  card: ExtractAutoCardIdentity | null | undefined
): ExtractAutoLvl3Z3HeroOverride | null {
  if (isMalakorLvl6Card(card)) {
    return {
      url: MALAKOR_LVL6_Z3_HERO_URL,
      centerXPct: 0.4264,
      handXPct: 0.7245,
      handYPct: 0.3446,
      introStripUrl: MALAKOR_LVL6_STRIP_URL,
      introFrameCount: 6,
      introHoldFrameIndex: 3,
      themeVariant: 'hellfire',
      chargeStyle: 'palm-vortex-circle',
    };
  }
  if (isBlightfangLvl6Card(card)) {
    return {
      url: BLIGHTFANG_LVL6_Z3_HERO_URL,
      centerXPct: 0.4816,
      handXPct: 0.8207,
      handYPct: 0.4092,
      introStripUrl: BLIGHTFANG_LVL6_STRIP_URL,
      introFrameCount: 6,
      introHoldFrameIndex: 3,
      themeVariant: 'venom',
      chargeStyle: 'hydra-venom',
    };
  }
  if (isGlaciermawLvl6Card(card)) {
    return {
      url: GLACIERMAW_LVL6_Z3_HERO_URL,
      centerXPct: 0.499,
      // Mouth emission origin measured directly inside Glaciermaw's roaring open jaws
      handXPct: 0.6057,
      handYPct: 0.3653,
      introStripUrl: GLACIERMAW_LVL6_STRIP_URL,
      introFrameCount: 6,
      // Use Frame 1 (100% unclipped roaring open jaws, matches Z3 hero pose seamlessly!)
      introHoldFrameIndex: 1,
      rocksStripUrl: GLACIERMAW_LVL6_Z3_BLUEFIRE_URL,
      rocksFrameCount: 6,
      themeVariant: 'frost',
      chargeStyle: 'mouth-cryo-beam',
    };
  }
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
      return TERRABANE_LVL1_STRIKE_ID;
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
  if (isMalakorLvl6Card(card)) {
    return MALAKOR_LVL6_STRIKE_ID;
  }
  if (isBlightfangLvl6Card(card)) {
    return BLIGHTFANG_LVL6_STRIKE_ID;
  }
  if (isGlaciermawLvl6Card(card)) {
    return GLACIERMAW_LVL6_STRIKE_ID;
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
  const lvl1PilotSeq = resolveExtractAutoLvl1PilotSequenceId(card);
  if (lvl1PilotSeq) {
    return lvl1PilotSeq;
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
    card.attackSequence === 'malakor-caldera-strike' ||
    card.attackSequence === MALAKOR_LVL6_STRIKE_ID ||
    card.attackSequence === BLIGHTFANG_LVL6_STRIKE_ID ||
    card.attackSequence === GLACIERMAW_LVL6_STRIKE_ID ||
    card.attackSequence === IRONCLAD_LVL1_STRIKE_ID ||
    card.attackSequence === DRAKOS_LVL1_STRIKE_ID ||
    card.attackSequence === DUSKWEAVER_LVL1_STRIKE_ID ||
    card.attackSequence === BLIGHTFANG_LVL1_STRIKE_ID ||
    card.attackSequence === DAWNBLADE_LVL1_STRIKE_ID ||
    card.attackSequence === FROSTVEIL_LVL1_STRIKE_ID ||
    card.attackSequence === VOLTREAVER_LVL1_STRIKE_ID ||
    card.attackSequence === CRIMSONHORN_LVL1_STRIKE_ID ||
    card.attackSequence === PYRESOUL_LVL1_STRIKE_ID ||
    card.attackSequence === TIDEMIR_LVL1_STRIKE_ID ||
    card.attackSequence === EMBERFANG_LVL1_STRIKE_ID ||
    card.attackSequence === ZEPHYRA_LVL1_STRIKE_ID ||
    card.attackSequence === GRAVEHOWL_LVL1_STRIKE_ID ||
    card.attackSequence === IRONVOW_LVL1_STRIKE_ID ||
    card.attackSequence === VALORIS_LVL1_STRIKE_ID ||
    card.attackSequence === UMBRIS_LVL1_STRIKE_ID ||
    card.attackSequence === SYLPHORA_LVL1_STRIKE_ID ||
    card.attackSequence === VORGRIM_LVL1_STRIKE_ID ||
    card.attackSequence === ASTRALON_LVL1_STRIKE_ID ||
    card.attackSequence === NYXARIS_LVL1_STRIKE_ID ||
    card.attackSequence === THORNGUARD_LVL1_STRIKE_ID ||
    card.attackSequence === KRYOVEX_LVL1_STRIKE_ID ||
    card.attackSequence === TERRABANE_LVL1_STRIKE_ID ||
    card.attackSequence === AURELIUS_LVL1_STRIKE_ID ||
    card.attackSequence === VOLTCALIBER_LVL1_STRIKE_ID ||
    card.attackSequence === VEILWING_LVL1_STRIKE_ID ||
    card.attackSequence === CINDERMAW_LVL1_STRIKE_ID ||
    card.attackSequence === BASALTION_LVL1_STRIKE_ID ||
    card.attackSequence === SOLARION_LVL1_STRIKE_ID ||
    card.attackSequence === PLAGUEBORN_LVL1_STRIKE_ID ||
    card.attackSequence === RIFTWARDEN_LVL1_STRIKE_ID ||
    card.attackSequence === GLACIERMAW_LVL1_STRIKE_ID ||
    card.attackSequence === MORGATHA_LVL1_STRIKE_ID ||
    card.attackSequence === KENJIRA_LVL1_STRIKE_ID ||
    card.attackSequence === THALASSOR_LVL1_STRIKE_ID ||
    card.attackSequence === VESPERION_LVL1_STRIKE_ID ||
    card.attackSequence === KAIROZEN_LVL1_STRIKE_ID ||
    card.attackSequence === URSARION_LVL1_STRIKE_ID ||
    card.attackSequence === RAVENNA_LVL1_STRIKE_ID ||
    card.attackSequence === LUMINARA_LVL1_STRIKE_ID ||
    card.attackSequence === KITSARA_LVL1_STRIKE_ID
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
  if (sequenceCardIs(card, 'terrabane') && sequenceCardLevel(card) > 1) {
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
  if (isMalakorLvl6Card(card)) {
    ids.push(MALAKOR_LVL6_STRIKE_ID);
  }
  if (isBlightfangLvl6Card(card)) {
    ids.push(BLIGHTFANG_LVL6_STRIKE_ID);
  }
  if (isGlaciermawLvl6Card(card)) {
    ids.push(GLACIERMAW_LVL6_STRIKE_ID);
  }
  if (
    resolveExtractAutoLvl3StrikeForCard(card) &&
    !ids.includes(TERRABANE_EXTRACT_Z1_ID)
  ) {
    ids.push(TERRABANE_EXTRACT_Z1_ID);
  }
  const lvl1PilotId = resolveExtractAutoLvl1PilotSequenceId(card);
  if (lvl1PilotId && !ids.includes(lvl1PilotId)) {
    ids.push(lvl1PilotId);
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
  if (sequenceCardIs(card, 'terrabane') && sequenceCardLevel(card) > 1) ids.push('terrabane-summon-rise');
  if (sequenceCardIs(card, 'malakor') && (sequenceCardLevel(card) <= 1 || isMalakorLvl6Card(card))) ids.push('malakor-summon-erupt');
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
    const spellIds: CardAbilitySequenceId[] = ['soul-reaping-hands', 'spell-scroll-unroll', 'none'];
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
  if (sequenceCardIs(card, 'terrabane') && sequenceCardLevel(card) > 1) ids.push('terrabane-ability-draw');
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
    sequenceId === TERRABANE_EXTRACT_Z1_ID ||
    sequenceId === TERRABANE_EXTRACT_Z2_ID ||
    sequenceId === MALAKOR_LVL6_STRIKE_ID ||
    sequenceId === BLIGHTFANG_LVL6_STRIKE_ID ||
    sequenceId === GLACIERMAW_LVL6_STRIKE_ID ||
    sequenceId.endsWith('_lvl1_strike');
  if (!isExtendedStatic && card?.attackBreakoutShowLocation === false) {
    return null;
  }
  if (isMalakorLvl6Card(card) || sequenceId === MALAKOR_LVL6_STRIKE_ID) {
    return MALAKOR_LVL6_LOCATION_BG_URL;
  }
  if (isBlightfangLvl6Card(card) || sequenceId === BLIGHTFANG_LVL6_STRIKE_ID) {
    return BLIGHTFANG_LVL6_LOCATION_BG_URL;
  }
  if (isGlaciermawLvl6Card(card) || sequenceId === GLACIERMAW_LVL6_STRIKE_ID) {
    return GLACIERMAW_LVL6_LOCATION_BG_URL;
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
  // Per-card Extract Z2 empty location scene extracted directly from each LVL 1 portrait.
  // Check this before the legacy Terrabane catch-all so Terrabane LVL 1 uses its own Extract Auto location.
  const identityMatch = extractAutoFamilyForCard(card);
  if (
    identityMatch &&
    identityMatch.level === 1 &&
    EXTRACT_AUTO_LVL1_LOCATION_URLS[identityMatch.family]
  ) {
    return EXTRACT_AUTO_LVL1_LOCATION_URLS[identityMatch.family];
  }
  const lvl1SeqMatch = sequenceId.match(/^([a-z0-9]+)_lvl1_strike$/);
  if (lvl1SeqMatch && EXTRACT_AUTO_LVL1_LOCATION_URLS[lvl1SeqMatch[1]]) {
    return EXTRACT_AUTO_LVL1_LOCATION_URLS[lvl1SeqMatch[1]];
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
  return sequenceId === TERRABANE_EXTRACT_Z1_ID || sequenceId === TERRABANE_EXTRACT_Z2_ID
    ? TERRABANE_LVL4_LOCATION_BG_URL
    : BUNDLED_ART_URLS.arenaBg;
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
    sequenceId === 'malakor-caldera-strike' ||
    sequenceId === IRONCLAD_LVL1_STRIKE_ID ||
    sequenceId === DRAKOS_LVL1_STRIKE_ID ||
    sequenceId === DUSKWEAVER_LVL1_STRIKE_ID ||
    sequenceId === BLIGHTFANG_LVL1_STRIKE_ID ||
    sequenceId === DAWNBLADE_LVL1_STRIKE_ID ||
    sequenceId === FROSTVEIL_LVL1_STRIKE_ID ||
    sequenceId === VOLTREAVER_LVL1_STRIKE_ID ||
    sequenceId === CRIMSONHORN_LVL1_STRIKE_ID ||
    sequenceId === PYRESOUL_LVL1_STRIKE_ID ||
    sequenceId === TIDEMIR_LVL1_STRIKE_ID ||
    sequenceId === EMBERFANG_LVL1_STRIKE_ID ||
    sequenceId === ZEPHYRA_LVL1_STRIKE_ID ||
    sequenceId === GRAVEHOWL_LVL1_STRIKE_ID ||
    sequenceId === IRONVOW_LVL1_STRIKE_ID ||
    sequenceId === VALORIS_LVL1_STRIKE_ID ||
    sequenceId === UMBRIS_LVL1_STRIKE_ID ||
    sequenceId === SYLPHORA_LVL1_STRIKE_ID ||
    sequenceId === VORGRIM_LVL1_STRIKE_ID ||
    sequenceId === ASTRALON_LVL1_STRIKE_ID ||
    sequenceId === NYXARIS_LVL1_STRIKE_ID ||
    sequenceId === THORNGUARD_LVL1_STRIKE_ID ||
    sequenceId === KRYOVEX_LVL1_STRIKE_ID ||
    sequenceId === TERRABANE_LVL1_STRIKE_ID ||
    sequenceId === AURELIUS_LVL1_STRIKE_ID ||
    sequenceId === VOLTCALIBER_LVL1_STRIKE_ID ||
    sequenceId === VEILWING_LVL1_STRIKE_ID ||
    sequenceId === CINDERMAW_LVL1_STRIKE_ID ||
    sequenceId === BASALTION_LVL1_STRIKE_ID ||
    sequenceId === SOLARION_LVL1_STRIKE_ID ||
    sequenceId === PLAGUEBORN_LVL1_STRIKE_ID ||
    sequenceId === RIFTWARDEN_LVL1_STRIKE_ID ||
    sequenceId === GLACIERMAW_LVL1_STRIKE_ID ||
    sequenceId === MORGATHA_LVL1_STRIKE_ID ||
    sequenceId === KENJIRA_LVL1_STRIKE_ID ||
    sequenceId === THALASSOR_LVL1_STRIKE_ID ||
    sequenceId === VESPERION_LVL1_STRIKE_ID ||
    sequenceId === KAIROZEN_LVL1_STRIKE_ID ||
    sequenceId === URSARION_LVL1_STRIKE_ID ||
    sequenceId === RAVENNA_LVL1_STRIKE_ID ||
    sequenceId === LUMINARA_LVL1_STRIKE_ID ||
    sequenceId === KITSARA_LVL1_STRIKE_ID ||
    sequenceId === MALAKOR_LVL6_STRIKE_ID ||
    sequenceId === BLIGHTFANG_LVL6_STRIKE_ID ||
    sequenceId === GLACIERMAW_LVL6_STRIKE_ID
  ) {
    const seqSpec = cardAttackSequenceSpec(sequenceId);
    const durationMs = Math.max(420, Math.round(seqSpec.durationMs / speed));
    const isLvl1PilotStrike =
      sequenceId === IRONCLAD_LVL1_STRIKE_ID ||
      sequenceId === DRAKOS_LVL1_STRIKE_ID ||
      sequenceId === DUSKWEAVER_LVL1_STRIKE_ID ||
      sequenceId === BLIGHTFANG_LVL1_STRIKE_ID ||
      sequenceId === DAWNBLADE_LVL1_STRIKE_ID ||
      sequenceId === FROSTVEIL_LVL1_STRIKE_ID ||
      sequenceId === VOLTREAVER_LVL1_STRIKE_ID ||
      sequenceId === CRIMSONHORN_LVL1_STRIKE_ID ||
      sequenceId === PYRESOUL_LVL1_STRIKE_ID ||
      sequenceId === TIDEMIR_LVL1_STRIKE_ID ||
      sequenceId === EMBERFANG_LVL1_STRIKE_ID ||
      sequenceId === ZEPHYRA_LVL1_STRIKE_ID ||
      sequenceId === GRAVEHOWL_LVL1_STRIKE_ID ||
      sequenceId === IRONVOW_LVL1_STRIKE_ID ||
      sequenceId === VALORIS_LVL1_STRIKE_ID ||
      sequenceId === UMBRIS_LVL1_STRIKE_ID ||
      sequenceId === SYLPHORA_LVL1_STRIKE_ID ||
      sequenceId === VORGRIM_LVL1_STRIKE_ID ||
      sequenceId === ASTRALON_LVL1_STRIKE_ID ||
      sequenceId === NYXARIS_LVL1_STRIKE_ID ||
      sequenceId === THORNGUARD_LVL1_STRIKE_ID ||
      sequenceId === KRYOVEX_LVL1_STRIKE_ID ||
      sequenceId === TERRABANE_LVL1_STRIKE_ID ||
      sequenceId === AURELIUS_LVL1_STRIKE_ID ||
      sequenceId === VOLTCALIBER_LVL1_STRIKE_ID ||
      sequenceId === VEILWING_LVL1_STRIKE_ID ||
      sequenceId === CINDERMAW_LVL1_STRIKE_ID ||
      sequenceId === BASALTION_LVL1_STRIKE_ID ||
      sequenceId === SOLARION_LVL1_STRIKE_ID ||
      sequenceId === PLAGUEBORN_LVL1_STRIKE_ID ||
      sequenceId === RIFTWARDEN_LVL1_STRIKE_ID ||
      sequenceId === GLACIERMAW_LVL1_STRIKE_ID ||
      sequenceId === MORGATHA_LVL1_STRIKE_ID ||
      sequenceId === KENJIRA_LVL1_STRIKE_ID ||
      sequenceId === THALASSOR_LVL1_STRIKE_ID ||
      sequenceId === VESPERION_LVL1_STRIKE_ID ||
      sequenceId === KAIROZEN_LVL1_STRIKE_ID ||
      sequenceId === URSARION_LVL1_STRIKE_ID ||
      sequenceId === RAVENNA_LVL1_STRIKE_ID ||
      sequenceId === LUMINARA_LVL1_STRIKE_ID ||
      sequenceId === KITSARA_LVL1_STRIKE_ID ||
      sequenceId === MALAKOR_LVL6_STRIKE_ID ||
      sequenceId === BLIGHTFANG_LVL6_STRIKE_ID ||
      sequenceId === GLACIERMAW_LVL6_STRIKE_ID;
    const autoLvl3Asset =
      sequenceId === TERRABANE_EXTRACT_Z1_ID
        ? resolveExtractAutoLvl3StrikeForCard(card)
        : null;
    const isExtendedStaticBreakout =
      sequenceId === TERRABANE_EXTRACT_Z1_ID ||
      sequenceId === TERRABANE_EXTRACT_Z2_ID ||
      isLvl1PilotStrike;
    const isBreakoutOverlay =
      sequenceId === TERRABANE_XXV_BREAKOUT_ID || isExtendedStaticBreakout;
    // Extract Auto Rule #9: Location starts toggled ON by default for ALL cards
    // unless explicitly toggled OFF (attackBreakoutShowLocation === false).
    const defaultShowLocation = true;
    const showBreakoutLocation =
      typeof card?.attackBreakoutShowLocation === 'boolean'
        ? card.attackBreakoutShowLocation
        : defaultShowLocation;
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
    const showBreakoutLocation = card?.attackBreakoutShowLocation !== false;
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

  const showBreakoutLocation = card?.attackBreakoutShowLocation !== false;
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
    if (card.id === 'card-terrabane-lvl1' || card.artKey === 'terrabane-lvl1' || card.name?.toUpperCase() === 'TERRABANE LVL 1') {
      return 'none';
    }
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

export const SOUL_REAPING_HANDS_STAGES: CardAttackStageMeta[] = [
  {
    stageNumber: 1,
    frameLabel: 'STAGE 1',
    stageTitle: 'EMERGING CLAWS',
    description: 'Three spectral emerald-green hands rise out of swirling necrotic mist.',
    bgSize: '200% 300%',
    bgPosition: '0% 0%',
    rgbaStripPosition: '0% 0%',
  },
  {
    stageNumber: 2,
    frameLabel: 'STAGE 2',
    stageTitle: 'SPREADING REACH',
    description: 'All 3 green ghostly hands spread wide open, claws reaching toward the target card.',
    bgSize: '200% 300%',
    bgPosition: '100% 0%',
    rgbaStripPosition: '20% 0%',
  },
  {
    stageNumber: 3,
    frameLabel: 'STAGE 3',
    stageTitle: 'SURROUND GRASP',
    description: 'Left, center, and right spectral hands arch inward to envelop the prey.',
    bgSize: '200% 300%',
    bgPosition: '0% 50%',
    rgbaStripPosition: '40% 0%',
  },
  {
    stageNumber: 4,
    frameLabel: 'STAGE 4',
    stageTitle: 'SOUL CLUTCH',
    description: 'All 3 emerald claws lock shut around the doomed unit with radiant soul flares.',
    bgSize: '200% 300%',
    bgPosition: '100% 50%',
    rgbaStripPosition: '60% 0%',
  },
  {
    stageNumber: 5,
    frameLabel: 'STAGE 5',
    stageTitle: 'REAPING YANK',
    description: 'The three clenched hands yank the destroyed card straight into the abyssal swirl.',
    bgSize: '200% 300%',
    bgPosition: '0% 100%',
    rgbaStripPosition: '80% 0%',
  },
  {
    stageNumber: 6,
    frameLabel: 'STAGE 6',
    stageTitle: 'VORTEX DISSOLVE',
    description: 'Spectral emerald vortex consumes the card and fades cleanly into the void.',
    bgSize: '200% 300%',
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
    id: 'soul-reaping-hands',
    label: 'EXTRACT AUTO · 3 GREEN HANDS REAP (6-FRAME)',
    subtitle: '3 spectral emerald hands emerge, seize, and drag away the destroyed target card (60fps RGBA Strip)',
    gifUrl: SOUL_REAPING_HANDS_GIF_URL,
    rgbaStripUrl: SOUL_REAPING_HANDS_STRIP_URL,
    sheetUrl: SOUL_REAPING_HANDS_SHEET_URL,
    durationMs: 1450,
    boxWidthPct: 128,
    boxHeightPct: 128,
    centerLeftPct: '50%',
    centerTopPct: '50%',
    stages: SOUL_REAPING_HANDS_STAGES,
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
    if (
      card.id === 'card-spell-soul-reaping' ||
      card.artKey === 'spell-soul-reaping' ||
      card.name?.toUpperCase().includes('SOUL REAPING')
    ) {
      return 'soul-reaping-hands';
    }
    return 'spell-scroll-unroll';
  }
  if (
    card.id.startsWith('card-terrabane-') ||
    card.artKey?.startsWith('terrabane-') ||
    card.name?.toUpperCase().startsWith('TERRABANE')
  ) {
    if (card.id === 'card-terrabane-lvl1' || card.artKey === 'terrabane-lvl1' || card.name?.toUpperCase() === 'TERRABANE LVL 1') {
      return 'none';
    }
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
    card.abilitySequence === 'spell-scroll-unroll' ||
    card.abilitySequence === 'soul-reaping-hands'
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

  if (
    sequenceId === 'terrabane-ability-draw' ||
    sequenceId === 'spell-scroll-unroll' ||
    sequenceId === 'soul-reaping-hands'
  ) {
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
    // LVL 1 defaults to pure Extract Auto strike; LVL 3 defaults to Extract Z1 Breakout; LVL 4 defaults to Extract Z2 Breakout; LVL 2/5-6 default to Extract Z Stone Hammer Slam.
    attackSequence: isLvl1
      ? TERRABANE_LVL1_STRIKE_ID
      : isLvl3
        ? TERRABANE_EXTRACT_Z1_ID
        : isLvl4
          ? TERRABANE_EXTRACT_Z2_ID
          : 'terrabane-hammer-strike',
    attackSpeed: 1.0,
    attackSmoothness: 75,
    attackBreakoutShowLocation: true,
    customAttackGifUrl: undefined,
    customAttackStripUrl: undefined,
    customAttackFrameCount: undefined,
    customAttackReplacesCard: undefined,
    customAttackBoxWidthPct: undefined,
    customAttackBoxHeightPct: undefined,
    customAttackCenterLeftPct: undefined,
    customAttackCenterTopPct: undefined,
    summonSequence: isLvl1 ? 'none' : 'terrabane-summon-rise',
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
    abilitySequence: isLvl1 ? 'none' : 'terrabane-ability-draw',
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
    name: 'Terrabane LVL 1 (Extract Auto)',
    characterKey: 'terrabane',
    mode: 'attack',
    vfxCategory: 'attack-impact-effect',
    vfxIntensity: 1.0,
    vfxSpeed: 1.0,
    vfxColorPreset: 'magma',
    attackSequence: TERRABANE_LVL1_STRIKE_ID,
    attackSpeed: 1.0,
    attackSmoothness: 75,
    summonSequence: 'none',
    summonSpeed: 1.0,
    summonSmoothness: DEFAULT_CARD_SUMMON_SMOOTHNESS,
    abilitySequence: 'none',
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
