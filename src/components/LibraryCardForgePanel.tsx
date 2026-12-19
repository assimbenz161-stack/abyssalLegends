import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  BookmarkPlus,
  Check,
  ChevronDown,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Hammer,
  LayoutGrid,
  Maximize2,
  Minus,
  Palette,
  Plus,
  RotateCcw,
  Scroll,
  Search,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  ArtPresetKey,
  AttackIconId,
  CardAbilitySequenceId,
  CardAttackRange,
  CardAttackSequenceId,
  CardData,
  CardFrameId,
  CardStyleId,
  CardType,
  CrestButtonId,
  DeletedArchiveItem,
  ElementType,
  ForgePreset,
  HealthIconId,
  PowerStyleId,
  RarityTier,
  SpellEffectConfig,
  SpellEffectKind,
  SpellScrollConfig,
  SpellTargetMode,
  TargetImpactEffectId,
  TypeShapeId,
} from '../types/game';
import { ART_PRESET_OPTIONS, FantasyArt } from './FantasyArt';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { SEED_CARDS } from '../data/seedCards';
import { GameCard } from './GameCard';
import { DEFAULT_SPELL_SCROLL_CONFIG, resolveSpellScrollConfig } from './SpellScrollCard';
import { BattleCardTile } from './BattleCardTile';
import {
  CrestButtonEmblem,
  ElementEmblem,
  PowerBadgeVisual,
  RarityGemIcon,
} from './PowerSocketIcon';
import { AttackStatIcon, HealthStatIcon } from './StatIcon';
import {
  MAX_BATTLE_DECK_SIZE,
  clampNumber,
  clampStatValue,
  computeEvolutionStatProgression,
  formatStatDisplay,
  loadPersistedForgePresets,
  mergeForgedCardWithOriginal,
  savePersistedForgePresets,
  validateAndBuildCustomCard,
} from '../game/cardLogic';
import {
  DEFAULT_CARD_ATTACK_SMOOTHNESS,
  DEFAULT_CARD_ATTACK_SPEED,
  TERRABANE_XXV_BREAKOUT_ID,
  clampAttackSmoothness,
  clampAttackSpeed,
  resolveCardAbilitySequenceId,
  resolveCardAttackSequenceId,
} from '../game/attackSequences';
import {
  extractSpellScrollFrameFromImageUrl,
  extractSpellScrollStripFromSheetUrl,
} from '../game/spellScrollExtractor';
import {
  ATTACK_ICON_OPTIONS,
  CARD_ATTACK_RANGES,
  CARD_CLASSIFICATIONS,
  CARD_FRAME_OPTIONS,
  CARD_STYLE_OPTIONS,
  CREST_BUTTON_OPTIONS,
  HEALTH_ICON_OPTIONS,
  POWER_STYLE_OPTIONS,
  TYPE_SHAPE_OPTIONS,
  getCardFrameSpec,
  getCardStyleSpec,
  getCrestButtonSpec,
  getPowerStyleSpec,
  getTypeShapeSpec,
} from '../game/cardForgeStyles';
import { soundEngine } from '../audio/soundEngine';
import {
  clearForgeDraft,
  loadForgeDraft,
  saveForgeDraft,
} from '../game/uiStatePersistence';
import { FrameShapeSwatch } from './CardFrameOrnament';
import {
  FullCharactersPresetsModal,
  type EvolutionFamilyGroup,
} from './FullCharactersPresetsModal';

interface LibraryCardForgePanelProps {
  allCards?: CardData[];
  cachedArtMap: Record<string, string>;
  editingCard?: CardData | null;
  onSaveCard?: (card: CardData) => void;
  onUpdateCard?: (card: CardData) => void;
  onDeleteCard?: (cardId: string) => void;
  onEditCardById?: (cardId: string | null) => void;
  onCancelEdit?: () => void;
  onDeletePresetToArchive?: (preset: ForgePreset) => void;
  onDeleteEffectsToArchive?: (
    entry: Omit<Extract<DeletedArchiveItem, { kind: 'effect' }>, 'id' | 'deletedAt' | 'kind'>
  ) => void;
  presetsSyncKey?: number;
  onAddToBattleDeck?: (cardId: string) => boolean;
  onMoveToStage?: (card: CardData) => void;
  equippedBattleDeckName?: string;
  equippedBattleDeckCount?: number;
  onViewAllCards?: () => void;
}

const RARITY_TIERS: RarityTier[] = ['COMMON', 'UNCOMMON', 'RARE', 'EPIC', 'LEGENDARY'];

const ELEMENT_OPTIONS: { id: ElementType; label: string }[] = [
  { id: 'FIRE', label: 'FIRE' },
  { id: 'DARK', label: 'DARK' },
  { id: 'POISON / DARK', label: 'POISON' },
  { id: 'LIGHTNING', label: 'LIGHTNING' },
  { id: 'FROST', label: 'FROST' },
  { id: 'EARTH', label: 'EARTH' },
  { id: 'LIGHT', label: 'LIGHT' },
];

const GALLERY_PORTRAIT_META: Partial<Record<ArtPresetKey, string>> = {
  'ironclad-warrior': 'Ironclad Warrior #13',
  'emberfang-warrior': 'Emberfang Claws #14',
  'emberfang-blade': 'Emberfang Saber #15',
  'emberfang-flameblade': 'Emberfang Flameblade #16',
  'frostveil-initiate': 'Frostveil Initiate #17',
  'frostveil-warden': 'Frostveil Warden #18',
  'frostveil-archon': 'Frostveil Archon #19',
  'frostveil-sovereign': 'Frostveil Sovereign #20',
  'voltreaver-squire': 'Voltreaver Squire #21',
  'voltreaver-striker': 'Voltreaver Striker #22',
  'voltreaver-archon': 'Voltreaver Archon #23',
  'voltreaver-sovereign': 'Voltreaver Sovereign #24',
  'terrabane-warden': 'Terrabane Warden #25',
  'terrabane-lvl1': 'Terrabane Lv1 #26',
  'terrabane-lvl2': 'Terrabane Lv2 #27',
  'terrabane-lvl3': 'Terrabane Lv3 #28',
  'terrabane-lvl4': 'Terrabane Lv4 #29',
  'terrabane-lvl5': 'Terrabane Lv5 #30',
  'terrabane-lvl6': 'Terrabane Lv6 #31',
  'blightfang-reaper': 'Blightfang Reaper #32',
  'blightfang-lvl1': 'Blightfang Lv1 #33',
  'blightfang-lvl2': 'Blightfang Lv2 #34',
  'blightfang-lvl3': 'Blightfang Lv3 #35',
  'blightfang-lvl4': 'Blightfang Lv4 #36',
  'blightfang-lvl5': 'Blightfang Lv5 #37',
  'blightfang-lvl6': 'Blightfang Lv6 #38',
  'dawnblade-paladin': 'Dawnblade Paladin #39',
  'dawnblade-lvl1': 'Dawnblade Lv1 #40',
  'dawnblade-lvl2': 'Dawnblade Lv2 #41',
  'dawnblade-lvl3': 'Dawnblade Lv3 #42',
  'dawnblade-lvl4': 'Dawnblade Lv4 #43',
  'dawnblade-lvl5': 'Dawnblade Lv5 #44',
  'dawnblade-lvl6': 'Dawnblade Lv6 #45',
  'duskweaver-warlock': 'Duskweaver Warlock #46',
  'duskweaver-lvl1': 'Duskweaver Lv1 #47',
  'duskweaver-lvl2': 'Duskweaver Lv2 #48',
  'duskweaver-lvl3': 'Duskweaver Lv3 #49',
  'duskweaver-lvl4': 'Duskweaver Lv4 #50',
  'duskweaver-lvl5': 'Duskweaver Lv5 #51',
  'duskweaver-lvl6': 'Duskweaver Lv6 #52',
  'crimsonhorn-vanguard': 'Crimsonhorn Vanguard #53',
  'crimsonhorn-lvl1': 'Crimsonhorn Lv1 #54',
  'crimsonhorn-lvl2': 'Crimsonhorn Lv2 #55',
  'crimsonhorn-lvl3': 'Crimsonhorn Lv3 #56',
  'crimsonhorn-lvl4': 'Crimsonhorn Lv4 #57',
  'crimsonhorn-lvl5': 'Crimsonhorn Lv5 #58',
  'crimsonhorn-lvl6': 'Crimsonhorn Lv6 #59',
  'tidemir-depths': 'Tidemir Siren #60',
  'tidemir-lvl1': 'Tidemir Lv1 #61',
  'tidemir-lvl2': 'Tidemir Lv2 #62',
  'tidemir-lvl3': 'Tidemir Lv3 #63',
  'tidemir-lvl4': 'Tidemir Lv4 #64',
  'tidemir-lvl5': 'Tidemir Lv5 #65',
  'tidemir-lvl6': 'Tidemir Lv6 #66',
  'zephyra-tempest': 'Zephyra Stalker #67',
  'zephyra-lvl1': 'Zephyra Lv1 #68',
  'zephyra-lvl2': 'Zephyra Lv2 #69',
  'zephyra-lvl3': 'Zephyra Lv3 #70',
  'zephyra-lvl4': 'Zephyra Lv4 #71',
  'zephyra-lvl5': 'Zephyra Lv5 #72',
  'zephyra-lvl6': 'Zephyra Lv6 #73',
  'gravehowl-nether': 'Gravehowl Beast #74',
  'gravehowl-lvl1': 'Gravehowl Lv1 #75',
  'gravehowl-lvl2': 'Gravehowl Lv2 #76',
  'gravehowl-lvl3': 'Gravehowl Lv3 #77',
  'gravehowl-lvl4': 'Gravehowl Lv4 #78',
  'gravehowl-lvl5': 'Gravehowl Lv5 #79',
  'gravehowl-lvl6': 'Gravehowl Lv6 #80',
  'ironvow-steelforge': 'Ironvow Golem #81',
  'ironvow-lvl1': 'Ironvow Lv1 #82',
  'ironvow-lvl2': 'Ironvow Lv2 #83',
  'ironvow-lvl3': 'Ironvow Lv3 #84',
  'ironvow-lvl4': 'Ironvow Lv4 #85',
  'ironvow-lvl5': 'Ironvow Lv5 #86',
  'ironvow-lvl6': 'Ironvow Lv6 #87',
  'pyresoul-solstice': 'Pyresoul Phoenix #88',
  'pyresoul-lvl1': 'Pyresoul Lv1 #89',
  'pyresoul-lvl2': 'Pyresoul Lv2 #90',
  'pyresoul-lvl3': 'Pyresoul Lv3 #91',
  'pyresoul-lvl4': 'Pyresoul Lv4 #92',
  'pyresoul-lvl5': 'Pyresoul Lv5 #93',
  'pyresoul-lvl6': 'Pyresoul Lv6 #94',
  'drakos-lvl1': 'Drakos Lv1 #95',
  'drakos-lvl2': 'Drakos Lv2 #96',
  'drakos-lvl3': 'Drakos Lv3 #97',
  'drakos-lvl4': 'Drakos Lv4 #98',
  'drakos-lvl5': 'Drakos Lv5 #99',
  'drakos-lvl6': 'Drakos Lv6 #100',
  'valoris-lvl1': 'Valoris Lv1 #101',
  'valoris-lvl2': 'Valoris Lv2 #102',
  'valoris-lvl3': 'Valoris Lv3 #103',
  'valoris-lvl4': 'Valoris Lv4 #104',
  'valoris-lvl5': 'Valoris Lv5 #105',
  'valoris-lvl6': 'Valoris Lv6 #106',
  'umbris-lvl1': 'Umbris Lv1 #107',
  'umbris-lvl2': 'Umbris Lv2 #108',
  'umbris-lvl3': 'Umbris Lv3 #109',
  'umbris-lvl4': 'Umbris Lv4 #110',
  'umbris-lvl5': 'Umbris Lv5 #111',
  'umbris-lvl6': 'Umbris Lv6 #112',
  'sylphora-lvl1': 'Sylphora Lv1 #113',
  'sylphora-lvl2': 'Sylphora Lv2 #114',
  'sylphora-lvl3': 'Sylphora Lv3 #115',
  'sylphora-lvl4': 'Sylphora Lv4 #116',
  'sylphora-lvl5': 'Sylphora Lv5 #117',
  'sylphora-lvl6': 'Sylphora Lv6 #118',
  'vorgrim-lvl1': 'Vorgrim Lv1 #119',
  'vorgrim-lvl2': 'Vorgrim Lv2 #120',
  'vorgrim-lvl3': 'Vorgrim Lv3 #121',
  'vorgrim-lvl4': 'Vorgrim Lv4 #122',
  'vorgrim-lvl5': 'Vorgrim Lv5 #123',
  'vorgrim-lvl6': 'Vorgrim Lv6 #124',
  'astralon-lvl1': 'Astralon Lv1 #125',
  'astralon-lvl2': 'Astralon Lv2 #126',
  'astralon-lvl3': 'Astralon Lv3 #127',
  'astralon-lvl4': 'Astralon Lv4 #128',
  'astralon-lvl5': 'Astralon Lv5 #129',
  'astralon-lvl6': 'Astralon Lv6 #130',
  'malakor-lvl1': 'Malakor Lv1 #131',
  'malakor-lvl2': 'Malakor Lv2 #132',
  'malakor-lvl3': 'Malakor Lv3 #133',
  'malakor-lvl4': 'Malakor Lv4 #134',
  'malakor-lvl5': 'Malakor Lv5 #135',
  'malakor-lvl6': 'Malakor Lv6 #136',
  'nyxaris-lvl1': 'Nyxaris Lv1 #137',
  'nyxaris-lvl2': 'Nyxaris Lv2 #138',
  'nyxaris-lvl3': 'Nyxaris Lv3 #139',
  'nyxaris-lvl4': 'Nyxaris Lv4 #140',
  'nyxaris-lvl5': 'Nyxaris Lv5 #141',
  'nyxaris-lvl6': 'Nyxaris Lv6 #142',
  'thornguard-lvl1': 'Thornguard Lv1 #143',
  'thornguard-lvl2': 'Thornguard Lv2 #144',
  'thornguard-lvl3': 'Thornguard Lv3 #145',
  'thornguard-lvl4': 'Thornguard Lv4 #146',
  'thornguard-lvl5': 'Thornguard Lv5 #147',
  'thornguard-lvl6': 'Thornguard Lv6 #148',
  'kryovex-lvl1': 'Kryovex Lv1 #149',
  'kryovex-lvl2': 'Kryovex Lv2 #150',
  'kryovex-lvl3': 'Kryovex Lv3 #151',
  'kryovex-lvl4': 'Kryovex Lv4 #152',
  'kryovex-lvl5': 'Kryovex Lv5 #153',
  'kryovex-lvl6': 'Kryovex Lv6 #154',
  'aurelius-lvl1': 'Aurelius Lv1 #155',
  'aurelius-lvl2': 'Aurelius Lv2 #156',
  'aurelius-lvl3': 'Aurelius Lv3 #157',
  'aurelius-lvl4': 'Aurelius Lv4 #158',
  'aurelius-lvl5': 'Aurelius Lv5 #159',
  'aurelius-lvl6': 'Aurelius Lv6 #160',
  'voltcaliber-lvl1': 'Voltcaliber Lv1 #161',
  'voltcaliber-lvl2': 'Voltcaliber Lv2 #162',
  'voltcaliber-lvl3': 'Voltcaliber Lv3 #163',
  'voltcaliber-lvl4': 'Voltcaliber Lv4 #164',
  'voltcaliber-lvl5': 'Voltcaliber Lv5 #165',
  'voltcaliber-lvl6': 'Voltcaliber Lv6 #166',
  'veilwing-lvl1': 'Veilwing Lv1 #167',
  'veilwing-lvl2': 'Veilwing Lv2 #168',
  'veilwing-lvl3': 'Veilwing Lv3 #169',
  'veilwing-lvl4': 'Veilwing Lv4 #170',
  'veilwing-lvl5': 'Veilwing Lv5 #171',
  'veilwing-lvl6': 'Veilwing Lv6 #172',
  'cindermaw-lvl1': 'Cindermaw Lv1 #173',
  'cindermaw-lvl2': 'Cindermaw Lv2 #174',
  'cindermaw-lvl3': 'Cindermaw Lv3 #175',
  'cindermaw-lvl4': 'Cindermaw Lv4 #176',
  'cindermaw-lvl5': 'Cindermaw Lv5 #177',
  'cindermaw-lvl6': 'Cindermaw Lv6 #178',
  'basaltion-lvl1': 'Basaltion Lv1 #179',
  'basaltion-lvl2': 'Basaltion Lv2 #180',
  'basaltion-lvl3': 'Basaltion Lv3 #181',
  'basaltion-lvl4': 'Basaltion Lv4 #182',
  'basaltion-lvl5': 'Basaltion Lv5 #183',
  'basaltion-lvl6': 'Basaltion Lv6 #184',
  'solarion-lvl1': 'Solarion Lv1 #185',
  'solarion-lvl2': 'Solarion Lv2 #186',
  'solarion-lvl3': 'Solarion Lv3 #187',
  'solarion-lvl4': 'Solarion Lv4 #188',
  'solarion-lvl5': 'Solarion Lv5 #189',
  'solarion-lvl6': 'Solarion Lv6 #190',
  'plagueborn-lvl1': 'Plagueborn Lv1 #191',
  'plagueborn-lvl2': 'Plagueborn Lv2 #192',
  'plagueborn-lvl3': 'Plagueborn Lv3 #193',
  'plagueborn-lvl4': 'Plagueborn Lv4 #194',
  'plagueborn-lvl5': 'Plagueborn Lv5 #195',
  'plagueborn-lvl6': 'Plagueborn Lv6 #196',
  'riftwarden-lvl1': 'Riftwarden Lv1 #197',
  'riftwarden-lvl2': 'Riftwarden Lv2 #198',
  'riftwarden-lvl3': 'Riftwarden Lv3 #199',
  'riftwarden-lvl4': 'Riftwarden Lv4 #200',
  'riftwarden-lvl5': 'Riftwarden Lv5 #201',
  'riftwarden-lvl6': 'Riftwarden Lv6 #202',
  'glaciermaw-lvl1': 'Glaciermaw Lv1 #203',
  'glaciermaw-lvl2': 'Glaciermaw Lv2 #204',
  'glaciermaw-lvl3': 'Glaciermaw Lv3 #205',
  'glaciermaw-lvl4': 'Glaciermaw Lv4 #206',
  'glaciermaw-lvl5': 'Glaciermaw Lv5 #207',
  'glaciermaw-lvl6': 'Glaciermaw Lv6 #208',
  'morgatha-lvl1': 'Morgatha Lv1 #209',
  'morgatha-lvl2': 'Morgatha Lv2 #210',
  'morgatha-lvl3': 'Morgatha Lv3 #211',
  'morgatha-lvl4': 'Morgatha Lv4 #212',
  'morgatha-lvl5': 'Morgatha Lv5 #213',
  'morgatha-lvl6': 'Morgatha Lv6 #214',
  'kenjira-lvl1': 'Kenjira Lv1 #215',
  'kenjira-lvl2': 'Kenjira Lv2 #216',
  'kenjira-lvl3': 'Kenjira Lv3 #217',
  'kenjira-lvl4': 'Kenjira Lv4 #218',
  'kenjira-lvl5': 'Kenjira Lv5 #219',
  'kenjira-lvl6': 'Kenjira Lv6 #220',
  'thalassor-lvl1': 'Thalassor Lv1 #221',
  'thalassor-lvl2': 'Thalassor Lv2 #222',
  'thalassor-lvl3': 'Thalassor Lv3 #223',
  'thalassor-lvl4': 'Thalassor Lv4 #224',
  'thalassor-lvl5': 'Thalassor Lv5 #225',
  'thalassor-lvl6': 'Thalassor Lv6 #226',
  'vesperion-lvl1': 'Vesperion Lv1 #227',
  'vesperion-lvl2': 'Vesperion Lv2 #228',
  'vesperion-lvl3': 'Vesperion Lv3 #229',
  'vesperion-lvl4': 'Vesperion Lv4 #230',
  'vesperion-lvl5': 'Vesperion Lv5 #231',
  'vesperion-lvl6': 'Vesperion Lv6 #232',
  'kairozen-lvl1': 'Kairozen Lv1 #233',
  'kairozen-lvl2': 'Kairozen Lv2 #234',
  'kairozen-lvl3': 'Kairozen Lv3 #235',
  'kairozen-lvl4': 'Kairozen Lv4 #236',
  'kairozen-lvl5': 'Kairozen Lv5 #237',
  'kairozen-lvl6': 'Kairozen Lv6 #238',
  'ursarion-lvl1': 'Ursarion Lv1 #239',
  'ursarion-lvl2': 'Ursarion Lv2 #240',
  'ursarion-lvl3': 'Ursarion Lv3 #241',
  'ursarion-lvl4': 'Ursarion Lv4 #242',
  'ursarion-lvl5': 'Ursarion Lv5 #243',
  'ursarion-lvl6': 'Ursarion Lv6 #244',
  'ravenna-lvl1': 'Ravenna Lv1 #245',
  'ravenna-lvl2': 'Ravenna Lv2 #246',
  'ravenna-lvl3': 'Ravenna Lv3 #247',
  'ravenna-lvl4': 'Ravenna Lv4 #248',
  'ravenna-lvl5': 'Ravenna Lv5 #249',
  'ravenna-lvl6': 'Ravenna Lv6 #250',
  'luminara-lvl1': 'Luminara Lv1 #251',
  'luminara-lvl2': 'Luminara Lv2 #252',
  'luminara-lvl3': 'Luminara Lv3 #253',
  'luminara-lvl4': 'Luminara Lv4 #254',
  'luminara-lvl5': 'Luminara Lv5 #255',
  'luminara-lvl6': 'Luminara Lv6 #256',
  'vanta-lvl1': 'Vanta Lv1 #257',
  'vanta-lvl2': 'Vanta Lv2 #258',
  'vanta-lvl3': 'Vanta Lv3 #259',
  'vanta-lvl4': 'Vanta Lv4 #260',
  'vanta-lvl5': 'Vanta Lv5 #261',
  'vanta-lvl6': 'Vanta Lv6 #262',
  'chelonar-lvl1': 'Chelonar Lv1 #263',
  'chelonar-lvl2': 'Chelonar Lv2 #264',
  'chelonar-lvl3': 'Chelonar Lv3 #265',
  'chelonar-lvl4': 'Chelonar Lv4 #266',
  'chelonar-lvl5': 'Chelonar Lv5 #267',
  'chelonar-lvl6': 'Chelonar Lv6 #268',
  'kitsara-lvl1': 'Kitsara Lv1 #269',
  'kitsara-lvl2': 'Kitsara Lv2 #270',
  'kitsara-lvl3': 'Kitsara Lv3 #271',
  'kitsara-lvl4': 'Kitsara Lv4 #272',
  'kitsara-lvl5': 'Kitsara Lv5 #273',
  'kitsara-lvl6': 'Kitsara Lv6 #274',
  'arachnea-lvl1': 'Arachnea Lv1 #275',
  'arachnea-lvl2': 'Arachnea Lv2 #276',
  'arachnea-lvl3': 'Arachnea Lv3 #277',
  'arachnea-lvl4': 'Arachnea Lv4 #278',
  'arachnea-lvl5': 'Arachnea Lv5 #279',
  'arachnea-lvl6': 'Arachnea Lv6 #280',
  'celestara-lvl1': 'Celestara Lv1 #281',
  'celestara-lvl2': 'Celestara Lv2 #282',
  'celestara-lvl3': 'Celestara Lv3 #283',
  'celestara-lvl4': 'Celestara Lv4 #284',
  'celestara-lvl5': 'Celestara Lv5 #285',
  'celestara-lvl6': 'Celestara Lv6 #286',
  'halvor-lvl1': 'Halvor Lv1 #287',
  'halvor-lvl2': 'Halvor Lv2 #288',
  'halvor-lvl3': 'Halvor Lv3 #289',
  'halvor-lvl4': 'Halvor Lv4 #290',
  'halvor-lvl5': 'Halvor Lv5 #291',
  'halvor-lvl6': 'Halvor Lv6 #292',
  'sekhara-lvl1': 'Sekhara Lv1 #293',
  'sekhara-lvl2': 'Sekhara Lv2 #294',
  'sekhara-lvl3': 'Sekhara Lv3 #295',
  'sekhara-lvl4': 'Sekhara Lv4 #296',
  'sekhara-lvl5': 'Sekhara Lv5 #297',
  'sekhara-lvl6': 'Sekhara Lv6 #298',
  'mycelia-lvl1': 'Mycelia Lv1 #299',
  'mycelia-lvl2': 'Mycelia Lv2 #300',
  'mycelia-lvl3': 'Mycelia Lv3 #301',
  'mycelia-lvl4': 'Mycelia Lv4 #302',
  'mycelia-lvl5': 'Mycelia Lv5 #303',
  'mycelia-lvl6': 'Mycelia Lv6 #304',
  'nephara-lvl1': 'Nephara Lv1 #305',
  'nephara-lvl2': 'Nephara Lv2 #306',
  'nephara-lvl3': 'Nephara Lv3 #307',
  'nephara-lvl4': 'Nephara Lv4 #308',
  'nephara-lvl5': 'Nephara Lv5 #309',
  'nephara-lvl6': 'Nephara Lv6 #310',
  'gorokan-lvl1': 'Gorokan Lv1 #311',
  'gorokan-lvl2': 'Gorokan Lv2 #312',
  'gorokan-lvl3': 'Gorokan Lv3 #313',
  'gorokan-lvl4': 'Gorokan Lv4 #314',
  'gorokan-lvl5': 'Gorokan Lv5 #315',
  'gorokan-lvl6': 'Gorokan Lv6 #316',
  'nerion-lvl1': 'Nerion Lv1 #317',
  'nerion-lvl2': 'Nerion Lv2 #318',
  'nerion-lvl3': 'Nerion Lv3 #319',
  'nerion-lvl4': 'Nerion Lv4 #320',
  'nerion-lvl5': 'Nerion Lv5 #321',
  'nerion-lvl6': 'Nerion Lv6 #322',
  'valseira-lvl1': 'Valseira Lv1 #323',
  'valseira-lvl2': 'Valseira Lv2 #324',
  'valseira-lvl3': 'Valseira Lv3 #325',
  'valseira-lvl4': 'Valseira Lv4 #326',
  'valseira-lvl5': 'Valseira Lv5 #327',
  'valseira-lvl6': 'Valseira Lv6 #328',
  'uros-lvl1': 'Uros Lv1 #329',
  'uros-lvl2': 'Uros Lv2 #330',
  'uros-lvl3': 'Uros Lv3 #331',
  'uros-lvl4': 'Uros Lv4 #332',
  'uros-lvl5': 'Uros Lv5 #333',
  'uros-lvl6': 'Uros Lv6 #334',
  'somnia-lvl1': 'Somnia Lv1 #335',
  'somnia-lvl2': 'Somnia Lv2 #336',
  'somnia-lvl3': 'Somnia Lv3 #337',
  'somnia-lvl4': 'Somnia Lv4 #338',
  'somnia-lvl5': 'Somnia Lv5 #339',
  'somnia-lvl6': 'Somnia Lv6 #340',
  'antlerjack-lvl1': 'Antlerjack Lv1 #341',
  'antlerjack-lvl2': 'Antlerjack Lv2 #342',
  'antlerjack-lvl3': 'Antlerjack Lv3 #343',
  'antlerjack-lvl4': 'Antlerjack Lv4 #344',
  'antlerjack-lvl5': 'Antlerjack Lv5 #345',
  'antlerjack-lvl6': 'Antlerjack Lv6 #346',
  'karkinos-lvl1': 'Karkinos Lv1 #347',
  'karkinos-lvl2': 'Karkinos Lv2 #348',
  'karkinos-lvl3': 'Karkinos Lv3 #349',
  'karkinos-lvl4': 'Karkinos Lv4 #350',
  'karkinos-lvl5': 'Karkinos Lv5 #351',
  'karkinos-lvl6': 'Karkinos Lv6 #352',
  'lilithra-lvl1': 'Lilithra Lv1 #353',
  'lilithra-lvl2': 'Lilithra Lv2 #354',
  'lilithra-lvl3': 'Lilithra Lv3 #355',
  'lilithra-lvl4': 'Lilithra Lv4 #356',
  'lilithra-lvl5': 'Lilithra Lv5 #357',
  'lilithra-lvl6': 'Lilithra Lv6 #358',
  'vexhold-lvl1': 'Vexhold Lv1 #359',
  'vexhold-lvl2': 'Vexhold Lv2 #360',
  'vexhold-lvl3': 'Vexhold Lv3 #361',
  'vexhold-lvl4': 'Vexhold Lv4 #362',
  'vexhold-lvl5': 'Vexhold Lv5 #363',
  'vexhold-lvl6': 'Vexhold Lv6 #364',
  'zafira-lvl1': 'Zafira Lv1 #365',
  'zafira-lvl2': 'Zafira Lv2 #366',
  'zafira-lvl3': 'Zafira Lv3 #367',
  'zafira-lvl4': 'Zafira Lv4 #368',
  'zafira-lvl5': 'Zafira Lv5 #369',
  'zafira-lvl6': 'Zafira Lv6 #370',
  'elkarion-lvl1': 'Elkarion Lv1 #371',
  'elkarion-lvl2': 'Elkarion Lv2 #372',
  'elkarion-lvl3': 'Elkarion Lv3 #373',
  'elkarion-lvl4': 'Elkarion Lv4 #374',
  'elkarion-lvl5': 'Elkarion Lv5 #375',
  'elkarion-lvl6': 'Elkarion Lv6 #376',
  'bristleback-lvl1': 'Bristleback Lv1 #377',
  'bristleback-lvl2': 'Bristleback Lv2 #378',
  'bristleback-lvl3': 'Bristleback Lv3 #379',
  'bristleback-lvl4': 'Bristleback Lv4 #380',
  'bristleback-lvl5': 'Bristleback Lv5 #381',
  'bristleback-lvl6': 'Bristleback Lv6 #382',
  'noctua-lvl1': 'Noctua Lv1 #383',
  'noctua-lvl2': 'Noctua Lv2 #384',
  'noctua-lvl3': 'Noctua Lv3 #385',
  'noctua-lvl4': 'Noctua Lv4 #386',
  'noctua-lvl5': 'Noctua Lv5 #387',
  'noctua-lvl6': 'Noctua Lv6 #388',
  'lokomar-lvl1': 'Lokomar Lv1 #389',
  'lokomar-lvl2': 'Lokomar Lv2 #390',
  'lokomar-lvl3': 'Lokomar Lv3 #391',
  'lokomar-lvl4': 'Lokomar Lv4 #392',
  'lokomar-lvl5': 'Lokomar Lv5 #393',
  'lokomar-lvl6': 'Lokomar Lv6 #394',
  'aerissa-lvl1': 'Aerissa Lv1 #395',
  'aerissa-lvl2': 'Aerissa Lv2 #396',
  'aerissa-lvl3': 'Aerissa Lv3 #397',
  'aerissa-lvl4': 'Aerissa Lv4 #398',
  'aerissa-lvl5': 'Aerissa Lv5 #399',
  'aerissa-lvl6': 'Aerissa Lv6 #400',
  'petriss-lvl1': 'Petriss Lv1 #401',
  'petriss-lvl2': 'Petriss Lv2 #402',
  'petriss-lvl3': 'Petriss Lv3 #403',
  'petriss-lvl4': 'Petriss Lv4 #404',
  'petriss-lvl5': 'Petriss Lv5 #405',
  'petriss-lvl6': 'Petriss Lv6 #406',
  'medusara-lvl1': 'Medusara Lv1 #407',
  'medusara-lvl2': 'Medusara Lv2 #408',
  'medusara-lvl3': 'Medusara Lv3 #409',
  'medusara-lvl4': 'Medusara Lv4 #410',
  'medusara-lvl5': 'Medusara Lv5 #411',
  'medusara-lvl6': 'Medusara Lv6 #412',
  'khimara-lvl1': 'Khimara Lv1 #413',
  'khimara-lvl2': 'Khimara Lv2 #414',
  'khimara-lvl3': 'Khimara Lv3 #415',
  'khimara-lvl4': 'Khimara Lv4 #416',
  'khimara-lvl5': 'Khimara Lv5 #417',
  'khimara-lvl6': 'Khimara Lv6 #418',
  'alarion-lvl1': 'Alarion Lv1 #419',
  'alarion-lvl2': 'Alarion Lv2 #420',
  'alarion-lvl3': 'Alarion Lv3 #421',
  'alarion-lvl4': 'Alarion Lv4 #422',
  'alarion-lvl5': 'Alarion Lv5 #423',
  'alarion-lvl6': 'Alarion Lv6 #424',
  'vektis-lvl1': 'Vektis Lv1 #425',
  'vektis-lvl2': 'Vektis Lv2 #426',
  'vektis-lvl3': 'Vektis Lv3 #427',
  'vektis-lvl4': 'Vektis Lv4 #428',
  'vektis-lvl5': 'Vektis Lv5 #429',
  'vektis-lvl6': 'Vektis Lv6 #430',
  'prismal-lvl1': 'Prismal Lv1 #431',
  'prismal-lvl2': 'Prismal Lv2 #432',
  'prismal-lvl3': 'Prismal Lv3 #433',
  'prismal-lvl4': 'Prismal Lv4 #434',
  'prismal-lvl5': 'Prismal Lv5 #435',
  'prismal-lvl6': 'Prismal Lv6 #436',
  'nix-lvl1': 'Nix Lv1 #437',
  'nix-lvl2': 'Nix Lv2 #438',
  'nix-lvl3': 'Nix Lv3 #439',
  'nix-lvl4': 'Nix Lv4 #440',
  'nix-lvl5': 'Nix Lv5 #441',
  'nix-lvl6': 'Nix Lv6 #442',
  'borin-lvl1': 'Borin Lv1 #443',
  'borin-lvl2': 'Borin Lv2 #444',
  'borin-lvl3': 'Borin Lv3 #445',
  'borin-lvl4': 'Borin Lv4 #446',
  'borin-lvl5': 'Borin Lv5 #447',
  'borin-lvl6': 'Borin Lv6 #448',
  'aeliana-lvl1': 'Aeliana Lv1 #449',
  'aeliana-lvl2': 'Aeliana Lv2 #450',
  'aeliana-lvl3': 'Aeliana Lv3 #451',
  'aeliana-lvl4': 'Aeliana Lv4 #452',
  'aeliana-lvl5': 'Aeliana Lv5 #453',
  'aeliana-lvl6': 'Aeliana Lv6 #454',
  'malachar-lvl1': 'Malachar Lv1 #455',
  'malachar-lvl2': 'Malachar Lv2 #456',
  'malachar-lvl3': 'Malachar Lv3 #457',
  'malachar-lvl4': 'Malachar Lv4 #458',
  'malachar-lvl5': 'Malachar Lv5 #459',
  'malachar-lvl6': 'Malachar Lv6 #460',
  'ignissa-lvl1': 'Ignissa Lv1 #461',
  'ignissa-lvl2': 'Ignissa Lv2 #462',
  'ignissa-lvl3': 'Ignissa Lv3 #463',
  'ignissa-lvl4': 'Ignissa Lv4 #464',
  'ignissa-lvl5': 'Ignissa Lv5 #465',
  'ignissa-lvl6': 'Ignissa Lv6 #466',
};

const EVO_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'evo-l1-rectangle', shortLabel: 'L1 RECT', title: 'Level 1: Basic Rectangle' },
  { id: 'evo-l2-chamfered', shortLabel: 'L2 CHAMF', title: 'Level 2: Chamfered Angles' },
  { id: 'evo-l3-notched', shortLabel: 'L3 NOTCH', title: 'Level 3: Notched Geometry' },
  { id: 'evo-l4-winged', shortLabel: 'L4 WING', title: 'Level 4: Winged Silhouette' },
  { id: 'evo-l5-battle-shield', shortLabel: 'L5 SHIELD', title: 'Level 5: Tiered Battle-Shield' },
  { id: 'evo-l6-mythic-apex', shortLabel: 'L6 MYTHIC', title: 'Level 6: Mythic Apex Shape' },
];

const EVO_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'l1-iron-shield', shortLabel: 'L1 SHIELD', title: 'Level 1: Iron Shield Button' },
  { id: 'l2-hex-plate', shortLabel: 'L2 HEX', title: 'Level 2: Hexagon Plate Button' },
  { id: 'l3-winged-diamond', shortLabel: 'L3 WING-D', title: 'Level 3: Winged Diamond Button' },
  { id: 'l4-golden-wings', shortLabel: 'L4 GOLD-W', title: 'Level 4: Golden Wings Button' },
  { id: 'l5-battle-crest', shortLabel: 'L5 CREST', title: 'Level 5: Battle Crest Button' },
  { id: 'l6-mythic-starburst', shortLabel: 'L6 STAR', title: 'Level 6: Mythic Starburst Button' },
];

const EMBER_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'ember-l1-rectangle', shortLabel: 'L1 RECT', title: 'Ember L1: Basic Rectangle' },
  { id: 'ember-l2-chamfered', shortLabel: 'L2 CHAMF', title: 'Ember L2: Chamfered Angles' },
  { id: 'ember-l3-notched', shortLabel: 'L3 NOTCH', title: 'Ember L3: Notched Geometry' },
  { id: 'ember-l4-demon-wings', shortLabel: 'L4 DEMON', title: 'Ember L4: Demon Winged Silhouette' },
  { id: 'ember-l5-battle-shield', shortLabel: 'L5 SHIELD', title: 'Ember L5: Tiered Battle-Shield' },
  { id: 'ember-l6-mythic-apex', shortLabel: 'L6 MYTHIC', title: 'Ember L6: Mythic Apex Shape' },
];

const EMBER_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'ef-l1-riveted-square', shortLabel: 'L1 RIVET', title: 'Ember L1: Riveted Iron Square' },
  { id: 'ef-l2-faceted-shield', shortLabel: 'L2 SHIELD', title: 'Ember L2: Faceted Steel Shield' },
  { id: 'ef-l3-inverted-delta', shortLabel: 'L3 DELTA', title: 'Ember L3: Inverted Notched Delta' },
  { id: 'ef-l4-demon-wings', shortLabel: 'L4 WINGS', title: 'Ember L4: Demon Bat-Wing Crest' },
  { id: 'ef-l5-crossed-swords', shortLabel: 'L5 SWORDS', title: 'Ember L5: Crossed-Swords Shield' },
  { id: 'ef-l6-flame-crown', shortLabel: 'L6 CROWN', title: 'Ember L6: Mythic Flame Crown' },
];

const EMBER_COLLECTION_POWERS: { id: PowerStyleId; shortLabel: string; title: string }[] = [
  { id: 'ember-steel-disc', shortLabel: 'L1 DISC', title: 'Ember L1: Gunmetal Steel Disc' },
  { id: 'ember-octagon', shortLabel: 'L2 OCT', title: 'Ember L2: Octagonal Seal' },
  { id: 'ember-cogwheel', shortLabel: 'L3 GEAR', title: 'Ember L3: Iron Cogwheel' },
  { id: 'ember-winged-orb', shortLabel: 'L4 WING', title: 'Ember L4: Winged Steel Crest' },
  { id: 'ember-shield-seal', shortLabel: 'L5 SHIELD', title: 'Ember L5: Heater Shield Seal' },
  { id: 'ember-mythic-star', shortLabel: 'L6 STAR', title: 'Ember L6: Mythic Starburst' },
];

const FROSTVEIL_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'frost-l1-crystal', shortLabel: 'L1 SLATE', title: 'Frost L1: Crystal Slate' },
  { id: 'frost-l2-chamfer', shortLabel: 'L2 CHAMF', title: 'Frost L2: Glacial Chamfer' },
  { id: 'frost-l3-spire', shortLabel: 'L3 SPIRE', title: 'Frost L3: Rune Spire' },
  { id: 'frost-l4-winged', shortLabel: 'L4 WINGS', title: 'Frost L4: Frost Wings' },
  { id: 'frost-l5-bastion', shortLabel: 'L5 BASTION', title: 'Frost L5: Arctic Bastion' },
  { id: 'frost-l6-sovereign', shortLabel: 'L6 APEX', title: 'Frost L6: Sovereign Apex' },
];

const FROSTVEIL_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'fv-l1-shard', shortLabel: 'L1 SHARD', title: 'Frost L1: Ice Shard Plate' },
  { id: 'fv-l2-rune-hex', shortLabel: 'L2 HEX', title: 'Frost L2: Rune Hexagon' },
  { id: 'fv-l3-winged-prism', shortLabel: 'L3 PRISM', title: 'Frost L3: Winged Prism' },
  { id: 'fv-l4-frost-wings', shortLabel: 'L4 WINGS', title: 'Frost L4: Glacial Wings' },
  { id: 'fv-l5-bastion-aegis', shortLabel: 'L5 AEGIS', title: 'Frost L5: Bastion Aegis' },
  { id: 'fv-l6-arctic-crown', shortLabel: 'L6 CROWN', title: 'Frost L6: Arctic Star-Crown' },
];

const FROSTVEIL_COLLECTION_POWERS: { id: PowerStyleId; shortLabel: string; title: string }[] = [
  { id: 'frost-l1-prism', shortLabel: 'L1 PRISM', title: 'Frost L1: Ice Prism' },
  { id: 'frost-l2-hex-seal', shortLabel: 'L2 HEX', title: 'Frost L2: Hexagon Seal' },
  { id: 'frost-l3-shard-gear', shortLabel: 'L3 GEAR', title: 'Frost L3: Rune Cogwheel' },
  { id: 'frost-l4-wing-crest', shortLabel: 'L4 WING', title: 'Frost L4: Winged Seal' },
  { id: 'frost-l5-aegis-shield', shortLabel: 'L5 SHIELD', title: 'Frost L5: Aegis Shield' },
  { id: 'frost-l6-sovereign', shortLabel: 'L6 CROWN', title: 'Frost L6: Sovereign Crown' },
];

const VOLTREAVER_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'volt-l1-conduit', shortLabel: 'L1 CONDUIT', title: 'Voltreaver L1: Storm Conduit' },
  { id: 'volt-l2-bevel', shortLabel: 'L2 BEVEL', title: 'Voltreaver L2: Surge Bevel' },
  { id: 'volt-l3-horned', shortLabel: 'L3 HORNED', title: 'Voltreaver L3: Horned Conduit' },
  { id: 'volt-l4-thunder-wings', shortLabel: 'L4 WINGS', title: 'Voltreaver L4: Thunder Wings' },
  { id: 'volt-l5-rune-archon', shortLabel: 'L5 ARCHON', title: 'Voltreaver L5: Rune Archon' },
  { id: 'volt-l6-maelstrom', shortLabel: 'L6 APEX', title: 'Voltreaver L6: Maelstrom Apex' },
];

const VOLTREAVER_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'vr-l1-spark', shortLabel: 'L1 SPARK', title: 'Voltreaver L1: Spark Plate' },
  { id: 'vr-l2-chevron', shortLabel: 'L2 CHEVRN', title: 'Voltreaver L2: Surge Chevron' },
  { id: 'vr-l3-twin-blades', shortLabel: 'L3 BLADES', title: 'Voltreaver L3: Twin Storm Blades' },
  { id: 'vr-l4-storm-wings', shortLabel: 'L4 WINGS', title: 'Voltreaver L4: Tempest Wings' },
  { id: 'vr-l5-rune-ring', shortLabel: 'L5 RUNE', title: 'Voltreaver L5: Rune Ring' },
  { id: 'vr-l6-maelstrom-crown', shortLabel: 'L6 CROWN', title: 'Voltreaver L6: Maelstrom Crown' },
];

const VOLTREAVER_COLLECTION_POWERS: { id: PowerStyleId; shortLabel: string; title: string }[] = [
  { id: 'volt-l1-capacitor', shortLabel: 'L1 CAP', title: 'Voltreaver L1: Storm Capacitor' },
  { id: 'volt-l2-hex-coil', shortLabel: 'L2 COIL', title: 'Voltreaver L2: Hex Coil Seal' },
  { id: 'volt-l3-spark-gear', shortLabel: 'L3 GEAR', title: 'Voltreaver L3: Spark Gear' },
  { id: 'volt-l4-wing-dynamo', shortLabel: 'L4 WING', title: 'Voltreaver L4: Winged Dynamo' },
  { id: 'volt-l5-storm-aegis', shortLabel: 'L5 AEGIS', title: 'Voltreaver L5: Storm Aegis' },
  { id: 'volt-l6-maelstrom-seal', shortLabel: 'L6 CROWN', title: 'Voltreaver L6: Maelstrom Seal' },
];

const TERRABANE_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'terra-l1-slate', shortLabel: 'L1 SLATE', title: 'Terrabane L1: Basalt Slate' },
  { id: 'terra-l2-bevel', shortLabel: 'L2 BEVEL', title: 'Terrabane L2: Quarry Bevel' },
  { id: 'terra-l3-runic', shortLabel: 'L3 RUNIC', title: 'Terrabane L3: Runic Monolith' },
  { id: 'terra-l4-crag-wings', shortLabel: 'L4 CRAG', title: 'Terrabane L4: Crag Pauldrons' },
  { id: 'terra-l5-titan-bastion', shortLabel: 'L5 TITAN', title: 'Terrabane L5: Titan Bastion' },
  { id: 'terra-l6-obsidian-apex', shortLabel: 'L6 APEX', title: 'Terrabane L6: Obsidian Apex' },
];

const TERRABANE_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'tb-l1-stone-tablet', shortLabel: 'L1 STONE', title: 'Terrabane L1: Stone Tablet' },
  { id: 'tb-l2-magma-hex', shortLabel: 'L2 MAGMA', title: 'Terrabane L2: Magma Hexagon' },
  { id: 'tb-l3-twin-pillars', shortLabel: 'L3 PILLR', title: 'Terrabane L3: Twin Monoliths' },
  { id: 'tb-l4-crag-wings', shortLabel: 'L4 WINGS', title: 'Terrabane L4: Crag Wings' },
  { id: 'tb-l5-monolith-aegis', shortLabel: 'L5 AEGIS', title: 'Terrabane L5: Monolith Aegis' },
  { id: 'tb-l6-caldera-crown', shortLabel: 'L6 CROWN', title: 'Terrabane L6: Caldera Crown' },
];

const TERRABANE_COLLECTION_POWERS: { id: PowerStyleId; shortLabel: string; title: string }[] = [
  { id: 'terra-l1-boulder', shortLabel: 'L1 ORB', title: 'Terrabane L1: Magma Boulder' },
  { id: 'terra-l2-hex-granite', shortLabel: 'L2 HEX', title: 'Terrabane L2: Granite Hexagon' },
  { id: 'terra-l3-rune-gear', shortLabel: 'L3 GEAR', title: 'Terrabane L3: Quarry Cogwheel' },
  { id: 'terra-l4-crag-wings', shortLabel: 'L4 WING', title: 'Terrabane L4: Crag Wings' },
  { id: 'terra-l5-bulwark', shortLabel: 'L5 SHIELD', title: 'Terrabane L5: Titan Bulwark' },
  { id: 'terra-l6-caldera-star', shortLabel: 'L6 STAR', title: 'Terrabane L6: Caldera Star' },
];

const BLIGHTFANG_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'blight-l1-scale', shortLabel: 'L1 SCALE', title: 'Blightfang L1: Serpent Scale' },
  { id: 'blight-l2-fang', shortLabel: 'L2 FANG', title: 'Blightfang L2: Barbed Fang' },
  { id: 'blight-l3-barbed', shortLabel: 'L3 THORN', title: 'Blightfang L3: Viper Thorns' },
  { id: 'blight-l4-viper-wings', shortLabel: 'L4 VIPER', title: 'Blightfang L4: Viper Wings' },
  { id: 'blight-l5-plague-aegis', shortLabel: 'L5 PLAGUE', title: 'Blightfang L5: Plague Aegis' },
  { id: 'blight-l6-hydra-apex', shortLabel: 'L6 HYDRA', title: 'Blightfang L6: Hydra Apex' },
];

const BLIGHTFANG_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'bf-l1-drop', shortLabel: 'L1 DROP', title: 'Blightfang L1: Venom Drop' },
  { id: 'bf-l2-viper-hex', shortLabel: 'L2 HEX', title: 'Blightfang L2: Viper Hexagon' },
  { id: 'bf-l3-twin-fangs', shortLabel: 'L3 FANGS', title: 'Blightfang L3: Twin Fangs' },
  { id: 'bf-l4-serpent-wings', shortLabel: 'L4 WINGS', title: 'Blightfang L4: Serpent Wings' },
  { id: 'bf-l5-plague-shield', shortLabel: 'L5 SHIELD', title: 'Blightfang L5: Plague Shield' },
  { id: 'bf-l6-venom-crown', shortLabel: 'L6 CROWN', title: 'Blightfang L6: Hydra Crown' },
];

const BLIGHTFANG_COLLECTION_POWERS: { id: PowerStyleId; shortLabel: string; title: string }[] = [
  { id: 'blight-l1-vial', shortLabel: 'L1 VIAL', title: 'Blightfang L1: Toxin Vial' },
  { id: 'blight-l2-scale-hex', shortLabel: 'L2 HEX', title: 'Blightfang L2: Serpent Hexagon' },
  { id: 'blight-l3-thorn-gear', shortLabel: 'L3 GEAR', title: 'Blightfang L3: Thorn Gear' },
  { id: 'blight-l4-viper-wings', shortLabel: 'L4 WING', title: 'Blightfang L4: Viper Wings' },
  { id: 'blight-l5-toxin-shield', shortLabel: 'L5 SHIELD', title: 'Blightfang L5: Plague Shield' },
  { id: 'blight-l6-hydra-seal', shortLabel: 'L6 HYDRA', title: 'Blightfang L6: Hydra Seal' },
];

const DAWNBLADE_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'dawn-l1-ivory', shortLabel: 'L1 IVORY', title: 'Dawnblade L1: Ivory Plate' },
  { id: 'dawn-l2-gilded', shortLabel: 'L2 GOLD', title: 'Dawnblade L2: Gilded Chamfer' },
  { id: 'dawn-l3-sanctum', shortLabel: 'L3 ARCH', title: 'Dawnblade L3: Sanctum Arch' },
  { id: 'dawn-l4-seraph-wings', shortLabel: 'L4 SERAPH', title: 'Dawnblade L4: Seraph Wings' },
  { id: 'dawn-l5-temple-aegis', shortLabel: 'L5 TEMPLE', title: 'Dawnblade L5: Temple Aegis' },
  { id: 'dawn-l6-celestial-apex', shortLabel: 'L6 APEX', title: 'Dawnblade L6: Celestial Apex' },
];

const DAWNBLADE_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'db-l1-sun-crest', shortLabel: 'L1 SUN', title: 'Dawnblade L1: Sunburst Seal' },
  { id: 'db-l2-radiant-hex', shortLabel: 'L2 HEX', title: 'Dawnblade L2: Radiant Hexagon' },
  { id: 'db-l3-winged-blade', shortLabel: 'L3 BLADE', title: 'Dawnblade L3: Winged Blade' },
  { id: 'db-l4-seraph-wings', shortLabel: 'L4 WINGS', title: 'Dawnblade L4: Seraph Wings' },
  { id: 'db-l5-templar-aegis', shortLabel: 'L5 AEGIS', title: 'Dawnblade L5: Templar Aegis' },
  { id: 'db-l6-solar-crown', shortLabel: 'L6 CROWN', title: 'Dawnblade L6: Celestial Crown' },
];

const DAWNBLADE_COLLECTION_POWERS: { id: PowerStyleId; shortLabel: string; title: string }[] = [
  { id: 'dawn-l1-sunorb', shortLabel: 'L1 ORB', title: 'Dawnblade L1: Solar Orb' },
  { id: 'dawn-l2-prism-hex', shortLabel: 'L2 PRISM', title: 'Dawnblade L2: Sun Prism Hex' },
  { id: 'dawn-l3-halo-gear', shortLabel: 'L3 HALO', title: 'Dawnblade L3: Halo Cog Seal' },
  { id: 'dawn-l4-seraph-wings', shortLabel: 'L4 WING', title: 'Dawnblade L4: Seraph Wings' },
  { id: 'dawn-l5-holy-aegis', shortLabel: 'L5 AEGIS', title: 'Dawnblade L5: Templar Aegis' },
  { id: 'dawn-l6-celestial-star', shortLabel: 'L6 STAR', title: 'Dawnblade L6: Celestial Star' },
];

const DUSKWEAVER_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'dusk-l1-sigil', shortLabel: 'L1 SIGIL', title: 'Duskweaver L1: Astral Sigil' },
  { id: 'dusk-l2-eclipse', shortLabel: 'L2 ECLPS', title: 'Duskweaver L2: Eclipse Bevel' },
  { id: 'dusk-l3-spire', shortLabel: 'L3 SPIRE', title: 'Duskweaver L3: Void Spire' },
  { id: 'dusk-l4-astral-wings', shortLabel: 'L4 ASTRAL', title: 'Duskweaver L4: Astral Wings' },
  { id: 'dusk-l5-rift-bastion', shortLabel: 'L5 RIFT', title: 'Duskweaver L5: Rift Bastion' },
  { id: 'dusk-l6-abyssal-apex', shortLabel: 'L6 APEX', title: 'Duskweaver L6: Abyssal Apex' },
];

const DUSKWEAVER_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'dw-l1-void-orb', shortLabel: 'L1 VOID', title: 'Duskweaver L1: Void Sigil' },
  { id: 'dw-l2-astral-hex', shortLabel: 'L2 HEX', title: 'Duskweaver L2: Astral Hexagon' },
  { id: 'dw-l3-twin-crescents', shortLabel: 'L3 MOONS', title: 'Duskweaver L3: Twin Crescents' },
  { id: 'dw-l4-void-wings', shortLabel: 'L4 WINGS', title: 'Duskweaver L4: Void Wings' },
  { id: 'dw-l5-nexus-aegis', shortLabel: 'L5 NEXUS', title: 'Duskweaver L5: Nexus Aegis' },
  { id: 'dw-l6-eclipse-crown', shortLabel: 'L6 CROWN', title: 'Duskweaver L6: Eclipse Crown' },
];

const DUSKWEAVER_COLLECTION_POWERS: { id: PowerStyleId; shortLabel: string; title: string }[] = [
  { id: 'dusk-l1-eclipse', shortLabel: 'L1 ORB', title: 'Duskweaver L1: Eclipse Orb' },
  { id: 'dusk-l2-astral-hex', shortLabel: 'L2 HEX', title: 'Duskweaver L2: Astral Hex' },
  { id: 'dusk-l3-astrolabe', shortLabel: 'L3 GEAR', title: 'Duskweaver L3: Astrolabe Gear' },
  { id: 'dusk-l4-void-wings', shortLabel: 'L4 WING', title: 'Duskweaver L4: Void Wings' },
  { id: 'dusk-l5-rift-shield', shortLabel: 'L5 SHIELD', title: 'Duskweaver L5: Rift Shield' },
  { id: 'dusk-l6-astral-star', shortLabel: 'L6 STAR', title: 'Duskweaver L6: Astral Star' },
];

const CRIMSONHORN_COLLECTION_FRAMES: { id: CardFrameId; shortLabel: string; title: string }[] = [
  { id: 'crimson-l1-plate', shortLabel: 'L1 PLATE', title: 'Crimsonhorn L1: Iron Plate' },
  { id: 'crimson-l2-bevel', shortLabel: 'L2 BEVEL', title: 'Crimsonhorn L2: Blood Bevel' },
  { id: 'crimson-l3-horned', shortLabel: 'L3 HORNS', title: 'Crimsonhorn L3: Horned Warlord' },
  { id: 'crimson-l4-blood-wings', shortLabel: 'L4 BLOOD', title: 'Crimsonhorn L4: Blood Wings' },
  { id: 'crimson-l5-warlord-aegis', shortLabel: 'L5 AEGIS', title: 'Crimsonhorn L5: Warlord Aegis' },
  { id: 'crimson-l6-abyssal-apex', shortLabel: 'L6 APEX', title: 'Crimsonhorn L6: Abyssal Apex' },
];

const CRIMSONHORN_COLLECTION_BUTTONS: { id: CrestButtonId; shortLabel: string; title: string }[] = [
  { id: 'ch-l1-blood-diamond', shortLabel: 'L1 RUBY', title: 'Crimsonhorn L1: Blood Diamond' },
  { id: 'ch-l2-iron-hex', shortLabel: 'L2 HEX', title: 'Crimsonhorn L2: War Iron Hex' },
  { id: 'ch-l3-twin-axes', shortLabel: 'L3 AXES', title: 'Crimsonhorn L3: Twin War Axes' },
  { id: 'ch-l4-demon-wings', shortLabel: 'L4 WINGS', title: 'Crimsonhorn L4: Blood Wings' },
  { id: 'ch-l5-blood-aegis', shortLabel: 'L5 AEGIS', title: 'Crimsonhorn L5: Blood Aegis' },
  { id: 'ch-l6-crimson-crown', shortLabel: 'L6 CROWN', title: 'Crimsonhorn L6: Abyssal Crown' },
];

const CRIMSONHORN_COLLECTION_POWERS: { id: PowerStyleId; shortLabel: string; title: string }[] = [
  { id: 'crimson-l1-ruby', shortLabel: 'L1 RUBY', title: 'Crimsonhorn L1: Blood Ruby' },
  { id: 'crimson-l2-forged-hex', shortLabel: 'L2 HEX', title: 'Crimsonhorn L2: War Hexagon' },
  { id: 'crimson-l3-war-gear', shortLabel: 'L3 GEAR', title: 'Crimsonhorn L3: Hellforge Gear' },
  { id: 'crimson-l4-blood-wings', shortLabel: 'L4 WING', title: 'Crimsonhorn L4: Blood Wings' },
  { id: 'crimson-l5-iron-aegis', shortLabel: 'L5 AEGIS', title: 'Crimsonhorn L5: Blood Aegis' },
  { id: 'crimson-l6-infernal-star', shortLabel: 'L6 STAR', title: 'Crimsonhorn L6: Infernal Star' },
];

interface ExtractKitConfig {
  tabId: 'terrabane' | 'blightfang' | 'dawnblade' | 'duskweaver' | 'crimsonhorn';
  name: string;
  classification: string;
  primaryElement: ElementType;
  elements: ElementType[];
  cardStyle: CardStyleId;
  styleShortLabel: string;
  typeShape: TypeShapeId;
  sealShortLabel: string;
  portraits: { key: ArtPresetKey; shortLabel: string; title: string }[];
  borderClass: string;
  bgClass: string;
  headingClass: string;
  activeBtnClass: string;
  idleBtnClass: string;
  labelClass: string;
  swatchGradientClass: string;
  frames: { id: CardFrameId; shortLabel: string; title: string }[];
  buttons: { id: CrestButtonId; shortLabel: string; title: string }[];
  powers: { id: PowerStyleId; shortLabel: string; title: string }[];
}

const NEW_EXTRACT_KITS: ExtractKitConfig[] = [
  {
    tabId: 'terrabane',
    name: 'TERRABANE',
    classification: 'STONE WARDEN',
    primaryElement: 'EARTH',
    elements: ['EARTH', 'FIRE'],
    cardStyle: 'terrabane-monolith',
    styleShortLabel: 'MONOLITH',
    typeShape: 'earth-monolith',
    sealShortLabel: 'CRAG',
    portraits: [
      { key: 'terrabane-lvl1', shortLabel: 'L1', title: 'Lv 1: Basalt Initiate' },
      { key: 'terrabane-lvl2', shortLabel: 'L2', title: 'Lv 2: Granite Sentinel' },
      { key: 'terrabane-lvl3', shortLabel: 'L3', title: 'Lv 3: Runic Monolith' },
      { key: 'terrabane-lvl4', shortLabel: 'L4', title: 'Lv 4: Crag Titan' },
      { key: 'terrabane-lvl5', shortLabel: 'L5', title: 'Lv 5: Titan Bastion' },
      { key: 'terrabane-lvl6', shortLabel: 'L6', title: 'Lv 6: Caldera Apex' },
    ],
    borderClass: 'border-[#614e38]',
    bgClass: 'bg-[#120f0b]',
    headingClass: 'text-amber-200/90',
    activeBtnClass: 'border-amber-400 bg-[#2d2216] shadow-[0_0_10px_rgba(245,158,11,0.35)] text-amber-100',
    idleBtnClass: 'border-[#3d3022] bg-[#0c0a08] hover:border-amber-400/70 text-[#d8c7ab]',
    labelClass: 'text-amber-100',
    swatchGradientClass: 'border-amber-400 bg-gradient-to-b from-[#33271a] to-[#16100a]',
    frames: TERRABANE_COLLECTION_FRAMES,
    buttons: TERRABANE_COLLECTION_BUTTONS,
    powers: TERRABANE_COLLECTION_POWERS,
  },
  {
    tabId: 'blightfang',
    name: 'BLIGHTFANG',
    classification: 'VENOM REAPER',
    primaryElement: 'POISON / DARK',
    elements: ['POISON / DARK', 'DARK'],
    cardStyle: 'blightfang-venom',
    styleShortLabel: 'VENOM',
    typeShape: 'venom-chalice',
    sealShortLabel: 'VIPER',
    portraits: [
      { key: 'blightfang-lvl1', shortLabel: 'L1', title: 'Lv 1: Swamp Scout' },
      { key: 'blightfang-lvl2', shortLabel: 'L2', title: 'Lv 2: Viper Assassin' },
      { key: 'blightfang-lvl3', shortLabel: 'L3', title: 'Lv 3: Plague Stalker' },
      { key: 'blightfang-lvl4', shortLabel: 'L4', title: 'Lv 4: Cobra Knight' },
      { key: 'blightfang-lvl5', shortLabel: 'L5', title: 'Lv 5: Blight Archon' },
      { key: 'blightfang-lvl6', shortLabel: 'L6', title: 'Lv 6: Hydra Sovereign' },
    ],
    borderClass: 'border-[#275439]',
    bgClass: 'bg-[#0b130e]',
    headingClass: 'text-emerald-200/90',
    activeBtnClass: 'border-emerald-400 bg-[#122b1c] shadow-[0_0_10px_rgba(34,197,94,0.35)] text-emerald-100',
    idleBtnClass: 'border-[#1d3d29] bg-[#070d09] hover:border-emerald-400/70 text-emerald-200/80',
    labelClass: 'text-emerald-100',
    swatchGradientClass: 'border-emerald-400 bg-gradient-to-b from-[#173624] to-[#08140d]',
    frames: BLIGHTFANG_COLLECTION_FRAMES,
    buttons: BLIGHTFANG_COLLECTION_BUTTONS,
    powers: BLIGHTFANG_COLLECTION_POWERS,
  },
  {
    tabId: 'dawnblade',
    name: 'DAWNBLADE',
    classification: 'SOLAR PALADIN',
    primaryElement: 'LIGHT',
    elements: ['LIGHT', 'FIRE'],
    cardStyle: 'dawnblade-radiant',
    styleShortLabel: 'RADIANT',
    typeShape: 'solar-halo',
    sealShortLabel: 'HALO',
    portraits: [
      { key: 'dawnblade-lvl1', shortLabel: 'L1', title: 'Lv 1: Ivory Squire' },
      { key: 'dawnblade-lvl2', shortLabel: 'L2', title: 'Lv 2: Sun Knight' },
      { key: 'dawnblade-lvl3', shortLabel: 'L3', title: 'Lv 3: Sanctum Champion' },
      { key: 'dawnblade-lvl4', shortLabel: 'L4', title: 'Lv 4: Seraph Paladin' },
      { key: 'dawnblade-lvl5', shortLabel: 'L5', title: 'Lv 5: Solar Templar' },
      { key: 'dawnblade-lvl6', shortLabel: 'L6', title: 'Lv 6: Celestial Sovereign' },
    ],
    borderClass: 'border-[#6e5a24]',
    bgClass: 'bg-[#141008]',
    headingClass: 'text-yellow-200/90',
    activeBtnClass: 'border-yellow-300 bg-[#362b0e] shadow-[0_0_10px_rgba(250,204,21,0.38)] text-yellow-100',
    idleBtnClass: 'border-[#473915] bg-[#0e0b05] hover:border-yellow-300/70 text-yellow-100/80',
    labelClass: 'text-yellow-100',
    swatchGradientClass: 'border-yellow-300 bg-gradient-to-b from-[#3d3012] to-[#171106]',
    frames: DAWNBLADE_COLLECTION_FRAMES,
    buttons: DAWNBLADE_COLLECTION_BUTTONS,
    powers: DAWNBLADE_COLLECTION_POWERS,
  },
  {
    tabId: 'duskweaver',
    name: 'DUSKWEAVER',
    classification: 'VOID WARLOCK',
    primaryElement: 'DARK',
    elements: ['DARK', 'LIGHTNING'],
    cardStyle: 'duskweaver-astral',
    styleShortLabel: 'ASTRAL',
    typeShape: 'void-astrolabe',
    sealShortLabel: 'RIFT',
    portraits: [
      { key: 'duskweaver-lvl1', shortLabel: 'L1', title: 'Lv 1: Void Apprentice' },
      { key: 'duskweaver-lvl2', shortLabel: 'L2', title: 'Lv 2: Shadow Mystic' },
      { key: 'duskweaver-lvl3', shortLabel: 'L3', title: 'Lv 3: Astral Warlock' },
      { key: 'duskweaver-lvl4', shortLabel: 'L4', title: 'Lv 4: Void Archmage' },
      { key: 'duskweaver-lvl5', shortLabel: 'L5', title: 'Lv 5: Storm Rift Mage' },
      { key: 'duskweaver-lvl6', shortLabel: 'L6', title: 'Lv 6: Eclipse Sovereign' },
    ],
    borderClass: 'border-[#4a3878]',
    bgClass: 'bg-[#100c1c]',
    headingClass: 'text-violet-200/90',
    activeBtnClass: 'border-violet-400 bg-[#251947] shadow-[0_0_10px_rgba(168,85,247,0.38)] text-violet-100',
    idleBtnClass: 'border-[#332657] bg-[#0a0714] hover:border-violet-400/70 text-violet-200/80',
    labelClass: 'text-violet-100',
    swatchGradientClass: 'border-violet-400 bg-gradient-to-b from-[#2b1d4d] to-[#110a21]',
    frames: DUSKWEAVER_COLLECTION_FRAMES,
    buttons: DUSKWEAVER_COLLECTION_BUTTONS,
    powers: DUSKWEAVER_COLLECTION_POWERS,
  },
  {
    tabId: 'crimsonhorn',
    name: 'CRIMSONHORN',
    classification: 'BLOOD VANGUARD',
    primaryElement: 'FIRE',
    elements: ['FIRE', 'DARK'],
    cardStyle: 'crimsonhorn-bloodiron',
    styleShortLabel: 'BLOOD',
    typeShape: 'blood-signet',
    sealShortLabel: 'WAR',
    portraits: [
      { key: 'crimsonhorn-lvl1', shortLabel: 'L1', title: 'Lv 1: Iron Brawler' },
      { key: 'crimsonhorn-lvl2', shortLabel: 'L2', title: 'Lv 2: Blood Knight' },
      { key: 'crimsonhorn-lvl3', shortLabel: 'L3', title: 'Lv 3: Horned Warlord' },
      { key: 'crimsonhorn-lvl4', shortLabel: 'L4', title: 'Lv 4: Demon Berserker' },
      { key: 'crimsonhorn-lvl5', shortLabel: 'L5', title: 'Lv 5: Hellfire Lord' },
      { key: 'crimsonhorn-lvl6', shortLabel: 'L6', title: 'Lv 6: Abyssal King' },
    ],
    borderClass: 'border-[#6b262c]',
    bgClass: 'bg-[#140a0b]',
    headingClass: 'text-rose-200/90',
    activeBtnClass: 'border-rose-400 bg-[#361115] shadow-[0_0_10px_rgba(239,68,68,0.38)] text-rose-100',
    idleBtnClass: 'border-[#47171b] bg-[#0e0607] hover:border-rose-400/70 text-rose-200/80',
    labelClass: 'text-rose-100',
    swatchGradientClass: 'border-rose-400 bg-gradient-to-b from-[#3d1318] to-[#170709]',
    frames: CRIMSONHORN_COLLECTION_FRAMES,
    buttons: CRIMSONHORN_COLLECTION_BUTTONS,
    powers: CRIMSONHORN_COLLECTION_POWERS,
  },
];

const RARITY_CHIP_CLASSES: Record<RarityTier, { active: string; idle: string }> = {
  COMMON: {
    active: 'border-slate-300 bg-slate-800/90 text-slate-100 shadow-[0_0_10px_rgba(148,163,184,0.35)]',
    idle: 'border-slate-600/70 bg-[#151210] text-slate-300 hover:border-slate-400',
  },
  UNCOMMON: {
    active: 'border-emerald-400 bg-emerald-950/90 text-emerald-200 shadow-[0_0_10px_rgba(52,211,153,0.35)]',
    idle: 'border-emerald-800/70 bg-[#151210] text-emerald-300/80 hover:border-emerald-500',
  },
  RARE: {
    active: 'border-sky-400 bg-sky-950/90 text-sky-200 shadow-[0_0_10px_rgba(56,189,248,0.35)]',
    idle: 'border-sky-800/70 bg-[#151210] text-sky-300/80 hover:border-sky-500',
  },
  EPIC: {
    active: 'border-purple-400 bg-purple-950/90 text-purple-200 shadow-[0_0_10px_rgba(192,132,252,0.38)]',
    idle: 'border-purple-800/70 bg-[#151210] text-purple-300/80 hover:border-purple-500',
  },
  LEGENDARY: {
    active: 'border-amber-400 bg-amber-950/85 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.4)]',
    idle: 'border-amber-800/70 bg-[#151210] text-amber-300/80 hover:border-amber-500',
  },
};

const NAME_COLOR_SWATCHES = [
  '#f3ead8',
  '#fde68a',
  '#fbbf24',
  '#fda4af',
  '#ef4444',
  '#bae6fd',
  '#ddd6fe',
  '#bbf7d0',
  '#ffffff',
];

const CLASSIFICATION_COLOR_SWATCHES = [
  '#b4bac4',
  '#d8b4fe',
  '#fde68a',
  '#fca5a5',
  '#7dd3fc',
  '#86efac',
  '#f3ead8',
  '#94a3b8',
];

const STAT_COLOR_SWATCHES = [
  '#ffffff',
  '#f3ead8',
  '#fde68a',
  '#fbbf24',
  '#f97316',
  '#ef4444',
  '#fb7185',
  '#7dd3fc',
  '#38bdf8',
  '#a78bfa',
  '#86efac',
];

const DEFAULT_FORGE_STATE = {
  cardType: 'unit' as CardType,
  spellSchool: 'NECROMANCY',
  spellTarget: 'enemy-unit' as SpellTargetMode,
  spellEffect: {
    kind: 'slay-below-hp',
    thresholdHp: 200,
    bonusPower: 2,
    value: 120,
  } as SpellEffectConfig,
  spellScrollConfig: { ...DEFAULT_SPELL_SCROLL_CONFIG } as Required<SpellScrollConfig>,
  name: 'TERRABANE LVL 1',
  subtitle: 'Level 1: Stonebound Initiate',
  subtitleEnabled: false,
  rarity: 'COMMON' as RarityTier,
  elements: ['EARTH'] as ElementType[],
  classification: 'STONE WARDEN',
  nameColor: undefined as string | undefined,
  classificationColor: undefined as string | undefined,
  effectText: 'Draw : 1 Card\nTransform : LVL 2 (Survive 2 Turns)',
  effectTextEnabled: false,
  power: 12,
  attackRange: 'melee' as CardAttackRange,
  attack: 13,
  health: 86,
  attackIcon: 'axe' as AttackIconId,
  attackColor: undefined as string | undefined,
  attackIconColor: undefined as string | undefined,
  attackSize: 100,
  attackOffsetX: 0,
  attackOffsetY: 0,
  healthIcon: 'shield' as HealthIconId,
  healthColor: undefined as string | undefined,
  healthIconColor: undefined as string | undefined,
  healthSize: 100,
  healthOffsetX: 0,
  healthOffsetY: 0,
  cardFrame: 'terra-l1-slate' as CardFrameId,
  cardStyle: 'terrabane-monolith' as CardStyleId,
  crestButton: 'tb-l1-stone-tablet' as CrestButtonId,
  powerStyle: 'terra-l1-boulder' as PowerStyleId,
  typeShape: 'earth-monolith' as TypeShapeId,
  typeWidth: 100,
  typeHeight: 100,
  typeOffsetX: 0,
  typeOffsetY: 0,
  cardWidth: 100,
  cardHeight: 100,
  artKey: 'terrabane-lvl1' as ArtPresetKey,
  customArtUrl: '',
  artScale: 100,
  artPanX: 0,
  artPanY: 0,
};

export const LibraryCardForgePanel: React.FC<LibraryCardForgePanelProps> = ({
  allCards,
  cachedArtMap,
  editingCard = null,
  onSaveCard,
  onUpdateCard,
  onDeleteCard,
  onEditCardById,
  onCancelEdit,
  onDeletePresetToArchive,
  onDeleteEffectsToArchive,
  presetsSyncKey = 0,
  onAddToBattleDeck,
  onMoveToStage,
  equippedBattleDeckName,
  equippedBattleDeckCount = 0,
  onViewAllCards,
}) => {
  const [unsavedStageModalOpen, setUnsavedStageModalOpen] = useState(false);
  const [cardType, setCardType] = useState<CardType>(DEFAULT_FORGE_STATE.cardType);
  const [spellSchool, setSpellSchool] = useState(DEFAULT_FORGE_STATE.spellSchool);
  const [spellTarget, setSpellTarget] = useState<SpellTargetMode>(DEFAULT_FORGE_STATE.spellTarget);
  const [spellEffect, setSpellEffect] = useState<SpellEffectConfig>(DEFAULT_FORGE_STATE.spellEffect);
  const [spellScrollConfig, setSpellScrollConfig] = useState<Required<SpellScrollConfig>>(() => ({
    ...DEFAULT_SPELL_SCROLL_CONFIG,
  }));
  const [previewSpellOpen, setPreviewSpellOpen] = useState(false);
  const [spellAbilitySequence, setSpellAbilitySequence] = useState<CardAbilitySequenceId>('spell-scroll-unroll');
  const [spellCustomStripUrl, setSpellCustomStripUrl] = useState<string>('');
  const [spellCustomFrameCount, setSpellCustomFrameCount] = useState<number>(6);
  const [spellImpactEffect, setSpellImpactEffect] = useState<TargetImpactEffectId | undefined>(undefined);
  const [spellCastTrigger, setSpellCastTrigger] = useState<CardData['spellCastTrigger']>('on-cast');
  const [extractSheetBusy, setExtractSheetBusy] = useState(false);
  const [manageCategory, setManageCategory] = useState<'all' | 'unit' | 'spell'>('all');
  const [manageSearch, setManageSearch] = useState('');
  const [manageOpen, setManageOpen] = useState(true);

  const [name, setName] = useState(DEFAULT_FORGE_STATE.name);
  const [subtitle, setSubtitle] = useState(DEFAULT_FORGE_STATE.subtitle);
  const [subtitleEnabled, setSubtitleEnabled] = useState(DEFAULT_FORGE_STATE.subtitleEnabled);
  const [rarity, setRarity] = useState<RarityTier>(DEFAULT_FORGE_STATE.rarity);
  const [selectedElements, setSelectedElements] = useState<ElementType[]>(
    DEFAULT_FORGE_STATE.elements
  );
  const [classification, setClassification] = useState(DEFAULT_FORGE_STATE.classification);
  const [nameColor, setNameColor] = useState<string | undefined>(DEFAULT_FORGE_STATE.nameColor);
  const [classificationColor, setClassificationColor] = useState<string | undefined>(
    DEFAULT_FORGE_STATE.classificationColor
  );
  const [textColorModalOpen, setTextColorModalOpen] = useState(false);
  const [effectText, setEffectText] = useState(DEFAULT_FORGE_STATE.effectText);
  const [effectTextEnabled, setEffectTextEnabled] = useState(
    DEFAULT_FORGE_STATE.effectTextEnabled
  );
  const [power, setPower] = useState(DEFAULT_FORGE_STATE.power);
  const [attackRange, setAttackRange] = useState<CardAttackRange>(DEFAULT_FORGE_STATE.attackRange);
  const [attack, setAttack] = useState(DEFAULT_FORGE_STATE.attack);
  const [health, setHealth] = useState(DEFAULT_FORGE_STATE.health);
  const [attackIcon, setAttackIcon] = useState<AttackIconId>(DEFAULT_FORGE_STATE.attackIcon);
  const [attackColor, setAttackColor] = useState<string | undefined>(
    DEFAULT_FORGE_STATE.attackColor
  );
  const [attackIconColor, setAttackIconColor] = useState<string | undefined>(
    DEFAULT_FORGE_STATE.attackIconColor
  );
  const [attackSize, setAttackSize] = useState(DEFAULT_FORGE_STATE.attackSize);
  const [attackOffsetX, setAttackOffsetX] = useState(DEFAULT_FORGE_STATE.attackOffsetX);
  const [attackOffsetY, setAttackOffsetY] = useState(DEFAULT_FORGE_STATE.attackOffsetY);
  const [attackStyleOpen, setAttackStyleOpen] = useState(false);

  const [healthIcon, setHealthIcon] = useState<HealthIconId>(DEFAULT_FORGE_STATE.healthIcon);
  const [healthColor, setHealthColor] = useState<string | undefined>(
    DEFAULT_FORGE_STATE.healthColor
  );
  const [healthIconColor, setHealthIconColor] = useState<string | undefined>(
    DEFAULT_FORGE_STATE.healthIconColor
  );
  const [healthSize, setHealthSize] = useState(DEFAULT_FORGE_STATE.healthSize);
  const [healthOffsetX, setHealthOffsetX] = useState(DEFAULT_FORGE_STATE.healthOffsetX);
  const [healthOffsetY, setHealthOffsetY] = useState(DEFAULT_FORGE_STATE.healthOffsetY);
  const [healthStyleOpen, setHealthStyleOpen] = useState(false);

  const [cardFrame, setCardFrame] = useState<CardFrameId>(DEFAULT_FORGE_STATE.cardFrame);
  const [cardStyle, setCardStyle] = useState<CardStyleId>(DEFAULT_FORGE_STATE.cardStyle);
  const [crestButton, setCrestButton] = useState<CrestButtonId>(DEFAULT_FORGE_STATE.crestButton);
  const [powerStyle, setPowerStyle] = useState<PowerStyleId>(DEFAULT_FORGE_STATE.powerStyle);
  const [typeShape, setTypeShape] = useState<TypeShapeId>(DEFAULT_FORGE_STATE.typeShape);
  const [typeWidth, setTypeWidth] = useState(DEFAULT_FORGE_STATE.typeWidth);
  const [typeHeight, setTypeHeight] = useState(DEFAULT_FORGE_STATE.typeHeight);
  const [typeOffsetX, setTypeOffsetX] = useState(DEFAULT_FORGE_STATE.typeOffsetX);
  const [typeOffsetY, setTypeOffsetY] = useState(DEFAULT_FORGE_STATE.typeOffsetY);
  const [typeResizeOpen, setTypeResizeOpen] = useState(false);
  const [cardWidth, setCardWidth] = useState(DEFAULT_FORGE_STATE.cardWidth);
  const [cardHeight, setCardHeight] = useState(DEFAULT_FORGE_STATE.cardHeight);
  const [presets, setPresets] = useState<ForgePreset[]>(() => loadPersistedForgePresets());
  const [selectedPresetId, setSelectedPresetId] = useState<string>(() => {
    try {
      return localStorage.getItem('abyssal_forge_last_preset_v1') ?? '';
    } catch {
      return '';
    }
  });
  useEffect(() => {
    try {
      if (selectedPresetId) {
        localStorage.setItem('abyssal_forge_last_preset_v1', selectedPresetId);
      } else {
        localStorage.removeItem('abyssal_forge_last_preset_v1');
      }
    } catch {}
  }, [selectedPresetId]);
  // Re-apply the last selected preset (character) on mount so a reload
  // reopens the Forge with that character loaded — not the default card.
  const restoredPresetRef = useRef(false);
  useEffect(() => {
    if (restoredPresetRef.current || isEditingCard || !selectedPresetId) return;
    restoredPresetRef.current = true;
    handleApplyPreset(selectedPresetId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presets, allCards]);
  const [extractKitTab, setExtractKitTab] = useState<
    | 'voltreaver'
    | 'frostveil'
    | 'ironclad'
    | 'emberfang'
    | 'terrabane'
    | 'blightfang'
    | 'dawnblade'
    | 'duskweaver'
    | 'crimsonhorn'
    | 'all'
  >('all');
  const [showExtractSheetRef, setShowExtractSheetRef] = useState<'frostveil' | 'voltreaver' | null>(
    null
  );
  const [statScalingTableOpen, setStatScalingTableOpen] = useState(false);
  const [presetNameInput, setPresetNameInput] = useState('');
  const [presetNotice, setPresetNotice] = useState<string | null>(null);
  const [artKey, setArtKey] = useState<ArtPresetKey>(DEFAULT_FORGE_STATE.artKey);
  const [customArtUrl, setCustomArtUrl] = useState(DEFAULT_FORGE_STATE.customArtUrl);
  const [artScale, setArtScale] = useState(DEFAULT_FORGE_STATE.artScale);
  const [artPanX, setArtPanX] = useState(DEFAULT_FORGE_STATE.artPanX);
  const [artPanY, setArtPanY] = useState(DEFAULT_FORGE_STATE.artPanY);

  const [classMenuOpen, setClassMenuOpen] = useState(false);
  const [gallerySearch, setGallerySearch] = useState('');
  const [presetsPreviewModalOpen, setPresetsPreviewModalOpen] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [savedCard, setSavedCard] = useState<CardData | null>(null);
  const [lastSaveMode, setLastSaveMode] = useState<'updated' | 'created'>('created');
  // Live-preview rendering mode: full normal card vs compact hand tile vs summoned field tile.
  const [forgePreviewView, setForgePreviewView] = useState<'normal' | 'hand' | 'field'>(() => {
    try {
      const saved = localStorage.getItem('abyssal_forge_preview_view_v1');
      return saved === 'hand' || saved === 'field' ? saved : 'normal';
    } catch {
      return 'normal';
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem('abyssal_forge_preview_view_v1', forgePreviewView);
    } catch {}
  }, [forgePreviewView]);
  const [deckNotice, setDeckNotice] = useState<string | null>(null);
  const [attackSequence, setAttackSequence] = useState<CardAttackSequenceId>(
    TERRABANE_XXV_BREAKOUT_ID
  );
  const [attackSpeed, setAttackSpeed] = useState<number>(DEFAULT_CARD_ATTACK_SPEED);
  const [attackSmoothness, setAttackSmoothness] = useState<number>(DEFAULT_CARD_ATTACK_SMOOTHNESS);
  // --- Forge draft persistence: restore the last character + every edit after reload ---
  const isEditingCard = Boolean(editingCard);
  const forgeDraftRestoredRef = useRef(false);
  const forgeDraftSaveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (forgeDraftSaveTimerRef.current !== null) {
        window.clearTimeout(forgeDraftSaveTimerRef.current);
      }
    };
  }, []);
  const [kitsOpen, setKitsOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const extractSPlusInputRef = useRef<HTMLInputElement | null>(null);
  const extractSheetInputRef = useRef<HTMLInputElement | null>(null);
  const colorPopoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!textColorModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTextColorModalOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        colorPopoverRef.current &&
        !colorPopoverRef.current.contains(e.target as Node)
      ) {
        setTextColorModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [textColorModalOpen]);

  useEffect(() => {
    setPresets(loadPersistedForgePresets());
  }, [presetsSyncKey]);

  // Autosave the draft on every edit (debounced 400ms) so a reload always
  // brings back the last character and every change, exactly as left.
  useEffect(() => {
    if (isEditingCard) return;
    if (forgeDraftSaveTimerRef.current !== null) {
      window.clearTimeout(forgeDraftSaveTimerRef.current);
    }
    forgeDraftSaveTimerRef.current = window.setTimeout(() => {
      saveForgeDraft({
        cardType,
        spellSchool,
        spellTarget,
        spellEffect,
        spellScrollConfig,
        name,
        subtitle,
        subtitleEnabled,
        rarity,
        selectedElements,
        classification,
        nameColor,
        classificationColor,
        effectText,
        effectTextEnabled,
        power,
        attackRange,
        attack,
        health,
        attackIcon,
        attackColor,
        attackIconColor,
        attackSize,
        attackOffsetX,
        attackOffsetY,
        healthIcon,
        healthColor,
        healthIconColor,
        healthSize,
        healthOffsetX,
        healthOffsetY,
        cardFrame,
        cardStyle,
        crestButton,
        powerStyle,
        typeShape,
        typeWidth,
        typeHeight,
        typeOffsetX,
        typeOffsetY,
        cardWidth,
        cardHeight,
        artKey,
        customArtUrl: customArtUrl.length <= 400_000 ? customArtUrl : '',
        artScale,
        artPanX,
        artPanY,
        attackSequence,
        attackSpeed,
        attackSmoothness,
        extractKitTab,
        kitsOpen,
        gallerySearch,
      });
    }, 400);
    return () => {
      if (forgeDraftSaveTimerRef.current !== null) {
        window.clearTimeout(forgeDraftSaveTimerRef.current);
      }
    };
  }, [
    isEditingCard,
    cardType,
    spellSchool,
    spellTarget,
    spellEffect,
    spellScrollConfig,
    name,
    subtitle,
    subtitleEnabled,
    rarity,
    selectedElements,
    classification,
    nameColor,
    classificationColor,
    effectText,
    effectTextEnabled,
    power,
    attackRange,
    attack,
    health,
    attackIcon,
    attackColor,
    attackIconColor,
    attackSize,
    attackOffsetX,
    attackOffsetY,
    healthIcon,
    healthColor,
    healthIconColor,
    healthSize,
    healthOffsetX,
    healthOffsetY,
    cardFrame,
    cardStyle,
    crestButton,
    powerStyle,
    typeShape,
    typeWidth,
    typeHeight,
    typeOffsetX,
    typeOffsetY,
    cardWidth,
    cardHeight,
    artKey,
    customArtUrl,
    artScale,
    artPanX,
    artPanY,
    attackSequence,
    attackSpeed,
    attackSmoothness,
    extractKitTab,
    kitsOpen,
    gallerySearch,
  ]);

  // Restore the saved draft once on mount (plain "create" sessions only, not Modify).
  useEffect(() => {
    if (forgeDraftRestoredRef.current || isEditingCard) return;
    forgeDraftRestoredRef.current = true;
    const draft = loadForgeDraft<Record<string, unknown>>();
    if (!draft) return;
    const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
    const num = (v: unknown): number | undefined =>
      typeof v === 'number' && Number.isFinite(v) ? v : undefined;
    const bool = (v: unknown): boolean | undefined =>
      typeof v === 'boolean' ? v : undefined;
    if (draft.cardType === 'spell' || draft.cardType === 'unit') {
      setCardType(draft.cardType);
    }
    if (str(draft.spellSchool) !== undefined) setSpellSchool(str(draft.spellSchool) as string);
    if (str(draft.spellTarget) !== undefined) {
      setSpellTarget(str(draft.spellTarget) as SpellTargetMode);
    }
    if (draft.spellEffect && typeof draft.spellEffect === 'object') {
      setSpellEffect(draft.spellEffect as SpellEffectConfig);
    }
    if (draft.spellScrollConfig && typeof draft.spellScrollConfig === 'object') {
      setSpellScrollConfig(resolveSpellScrollConfig(draft.spellScrollConfig as SpellScrollConfig));
    }
    if (str(draft.name) !== undefined) setName(str(draft.name) as string);
    if (str(draft.subtitle) !== undefined) setSubtitle(str(draft.subtitle) as string);
    if (bool(draft.subtitleEnabled) !== undefined)
      setSubtitleEnabled(bool(draft.subtitleEnabled) as boolean);
    if (str(draft.rarity) !== undefined) setRarity(str(draft.rarity) as RarityTier);
    if (Array.isArray(draft.selectedElements)) {
      const els = (draft.selectedElements as unknown[]).filter(
        (e): e is ElementType => typeof e === 'string'
      );
      if (els.length > 0) setSelectedElements(els.slice(0, 2));
    }
    if (str(draft.classification) !== undefined)
      setClassification(str(draft.classification) as string);
    if (str(draft.nameColor) !== undefined) setNameColor(str(draft.nameColor));
    if (str(draft.classificationColor) !== undefined)
      setClassificationColor(str(draft.classificationColor));
    if (str(draft.effectText) !== undefined) setEffectText(str(draft.effectText) as string);
    if (bool(draft.effectTextEnabled) !== undefined)
      setEffectTextEnabled(bool(draft.effectTextEnabled) as boolean);
    if (num(draft.power) !== undefined) setPower(num(draft.power) as number);
    if (str(draft.attackRange) !== undefined)
      setAttackRange(str(draft.attackRange) as CardAttackRange);
    if (num(draft.attack) !== undefined) setAttack(num(draft.attack) as number);
    if (num(draft.health) !== undefined) setHealth(num(draft.health) as number);
    if (str(draft.attackIcon) !== undefined) setAttackIcon(str(draft.attackIcon) as AttackIconId);
    if (str(draft.attackColor) !== undefined) setAttackColor(str(draft.attackColor));
    if (str(draft.attackIconColor) !== undefined) setAttackIconColor(str(draft.attackIconColor));
    if (num(draft.attackSize) !== undefined) setAttackSize(num(draft.attackSize) as number);
    if (num(draft.attackOffsetX) !== undefined) setAttackOffsetX(num(draft.attackOffsetX) as number);
    if (num(draft.attackOffsetY) !== undefined) setAttackOffsetY(num(draft.attackOffsetY) as number);
    if (str(draft.healthIcon) !== undefined) setHealthIcon(str(draft.healthIcon) as HealthIconId);
    if (str(draft.healthColor) !== undefined) setHealthColor(str(draft.healthColor));
    if (str(draft.healthIconColor) !== undefined) setHealthIconColor(str(draft.healthIconColor));
    if (num(draft.healthSize) !== undefined) setHealthSize(num(draft.healthSize) as number);
    if (num(draft.healthOffsetX) !== undefined) setHealthOffsetX(num(draft.healthOffsetX) as number);
    if (num(draft.healthOffsetY) !== undefined) setHealthOffsetY(num(draft.healthOffsetY) as number);
    if (str(draft.cardFrame) !== undefined) setCardFrame(str(draft.cardFrame) as CardFrameId);
    if (str(draft.cardStyle) !== undefined) setCardStyle(str(draft.cardStyle) as CardStyleId);
    if (str(draft.crestButton) !== undefined) setCrestButton(str(draft.crestButton) as CrestButtonId);
    if (str(draft.powerStyle) !== undefined) setPowerStyle(str(draft.powerStyle) as PowerStyleId);
    if (str(draft.typeShape) !== undefined) setTypeShape(str(draft.typeShape) as TypeShapeId);
    if (num(draft.typeWidth) !== undefined) setTypeWidth(num(draft.typeWidth) as number);
    if (num(draft.typeHeight) !== undefined) setTypeHeight(num(draft.typeHeight) as number);
    if (num(draft.typeOffsetX) !== undefined) setTypeOffsetX(num(draft.typeOffsetX) as number);
    if (num(draft.typeOffsetY) !== undefined) setTypeOffsetY(num(draft.typeOffsetY) as number);
    if (num(draft.cardWidth) !== undefined) setCardWidth(num(draft.cardWidth) as number);
    if (num(draft.cardHeight) !== undefined) setCardHeight(num(draft.cardHeight) as number);
    if (str(draft.artKey) !== undefined) setArtKey(str(draft.artKey) as ArtPresetKey);
    // Custom uploads can be huge data-URLs — only persist reasonably small ones.
    if (typeof draft.customArtUrl === 'string' && draft.customArtUrl.length <= 400_000) {
      setCustomArtUrl(draft.customArtUrl);
    }
    if (num(draft.artScale) !== undefined) setArtScale(num(draft.artScale) as number);
    if (num(draft.artPanX) !== undefined) setArtPanX(num(draft.artPanX) as number);
    if (num(draft.artPanY) !== undefined) setArtPanY(num(draft.artPanY) as number);
    if (str(draft.attackSequence) !== undefined)
      setAttackSequence(str(draft.attackSequence) as CardAttackSequenceId);
    if (num(draft.attackSpeed) !== undefined) setAttackSpeed(clampAttackSpeed(num(draft.attackSpeed)));
    if (num(draft.attackSmoothness) !== undefined)
      setAttackSmoothness(clampAttackSmoothness(num(draft.attackSmoothness)));
    if (str(draft.extractKitTab) !== undefined)
      setExtractKitTab(str(draft.extractKitTab) as typeof extractKitTab);
    if (bool(draft.kitsOpen) !== undefined) setKitsOpen(bool(draft.kitsOpen) as boolean);
    if (str(draft.gallerySearch) !== undefined) setGallerySearch(str(draft.gallerySearch) as string);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lastLoadedEditCardIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!editingCard) {
      lastLoadedEditCardIdRef.current = null;
      return;
    }
    if (lastLoadedEditCardIdRef.current === editingCard.id) return;
    lastLoadedEditCardIdRef.current = editingCard.id;

    setCardType(editingCard.cardType === 'spell' ? 'spell' : 'unit');
    setSpellSchool(editingCard.spellSchool ?? DEFAULT_FORGE_STATE.spellSchool);
    setSpellTarget(editingCard.spellTarget ?? DEFAULT_FORGE_STATE.spellTarget);
    setSpellEffect(editingCard.spellEffect ?? DEFAULT_FORGE_STATE.spellEffect);
    setSpellScrollConfig(resolveSpellScrollConfig(editingCard.spellScrollConfig));
    setName(editingCard.name);
    setSubtitle(editingCard.subtitle ?? DEFAULT_FORGE_STATE.subtitle);
    setSubtitleEnabled(Boolean(editingCard.subtitle?.trim()));
    setRarity(editingCard.rarity);
    setSelectedElements(
      editingCard.secondaryElement && editingCard.secondaryElement !== editingCard.element
        ? [editingCard.element, editingCard.secondaryElement]
        : [editingCard.element]
    );
    setClassification(editingCard.classification ?? DEFAULT_FORGE_STATE.classification);
    setNameColor(editingCard.nameColor);
    setClassificationColor(editingCard.classificationColor);
    setEffectText(
      editingCard.cardType === 'spell'
        ? editingCard.effectText?.trim() || 'Slay an enemy unit below 200 Health. Add +2 Power to your pool.'
        : editingCard.effectText || DEFAULT_FORGE_STATE.effectText
    );
    setEffectTextEnabled(
      editingCard.cardType === 'spell' ? true : Boolean(editingCard.effectText?.trim())
    );
    setPower(editingCard.power);
    setAttackRange(editingCard.attackRange ?? 'melee');
    setAttack(editingCard.attack);
    setHealth(editingCard.health);
    setAttackIcon(editingCard.attackIcon ?? 'sword');
    setAttackColor(editingCard.attackColor);
    setAttackIconColor(editingCard.attackIconColor);
    setAttackSize(editingCard.attackSize ?? 100);
    setAttackOffsetX(editingCard.attackOffsetX ?? 0);
    setAttackOffsetY(editingCard.attackOffsetY ?? 0);
    setAttackStyleOpen(false);
    setHealthIcon(editingCard.healthIcon ?? 'heart');
    setHealthColor(editingCard.healthColor);
    setHealthIconColor(editingCard.healthIconColor);
    setHealthSize(editingCard.healthSize ?? 100);
    setHealthOffsetX(editingCard.healthOffsetX ?? 0);
    setHealthOffsetY(editingCard.healthOffsetY ?? 0);
    setHealthStyleOpen(false);
    setCardFrame(editingCard.cardFrame ?? 'default');
    setCardStyle(editingCard.cardStyle ?? 'classic');
    setCrestButton(editingCard.crestButton ?? 'default');
    setPowerStyle(editingCard.powerStyle ?? 'default');
    setTypeShape(editingCard.typeShape ?? 'default');
    setTypeWidth(editingCard.typeWidth ?? editingCard.typeScale ?? 100);
    setTypeHeight(editingCard.typeHeight ?? editingCard.typeScale ?? 100);
    setTypeOffsetX(editingCard.typeOffsetX ?? 0);
    setTypeOffsetY(editingCard.typeOffsetY ?? 0);
    setTypeResizeOpen(false);
    setCardWidth(editingCard.cardWidth ?? editingCard.cardScale ?? 100);
    setCardHeight(editingCard.cardHeight ?? editingCard.cardScale ?? 100);
    setArtKey(editingCard.artKey);
    setCustomArtUrl(editingCard.customArtUrl ?? '');
    setArtScale(editingCard.artScale ?? 100);
    setArtPanX(editingCard.artPanX ?? 0);
    setArtPanY(editingCard.artPanY ?? 0);
    setAttackSequence(resolveCardAttackSequenceId(editingCard));
    setAttackSpeed(clampAttackSpeed(editingCard.attackSpeed));
    setAttackSmoothness(clampAttackSmoothness(editingCard.attackSmoothness));
    setSpellAbilitySequence(resolveCardAbilitySequenceId(editingCard));
    setSpellCustomStripUrl(editingCard.customAbilityStripUrl ?? '');
    setSpellCustomFrameCount(editingCard.customAbilityFrameCount ?? 6);
    setSpellImpactEffect(editingCard.spellImpactEffect);
    setSpellCastTrigger(editingCard.spellCastTrigger ?? 'on-cast');
    setErrors([]);
    setSavedCard(null);
    setDeckNotice(null);
  }, [editingCard]);

  const libraryPoolForMatch = useMemo(
    () => (allCards && allCards.length > 0 ? allCards : SEED_CARDS),
    [allCards]
  );
  const normalizedForgeName = name.trim().toUpperCase();
  const targetForgeCardKind = cardType === 'spell' ? 'spell' : 'unit';
  const matchedOriginalByName = useMemo(() => {
    if (editingCard || !normalizedForgeName) return null;
    return (
      libraryPoolForMatch.find(
        (c) =>
          (c.cardType === 'spell' ? 'spell' : 'unit') === targetForgeCardKind &&
          c.name.trim().toUpperCase() === normalizedForgeName
      ) ?? null
    );
  }, [editingCard, libraryPoolForMatch, normalizedForgeName, targetForgeCardKind]);
  const targetOriginalCard = editingCard ?? matchedOriginalByName;

  const activeFrameSpec = useMemo(() => getCardFrameSpec(cardFrame), [cardFrame]);
  const activeStyleSpec = useMemo(() => getCardStyleSpec(cardStyle), [cardStyle]);
  const activeCrestButtonSpec = useMemo(() => getCrestButtonSpec(crestButton), [crestButton]);
  const activePowerSpec = useMemo(() => getPowerStyleSpec(powerStyle), [powerStyle]);
  const activeTypeShapeSpec = useMemo(() => getTypeShapeSpec(typeShape), [typeShape]);

  const primaryElement = selectedElements[0] ?? 'FIRE';
  const secondaryElement = selectedElements[1];

  const handleToggleElement = (elId: ElementType) => {
    soundEngine.playClick();
    setSelectedElements((prev) => {
      if (prev.includes(elId)) {
        if (prev.length === 1) return prev; // keep at least 1 active type
        return prev.filter((item) => item !== elId);
      }
      if (prev.length < 2) {
        return [...prev, elId];
      }
      return [prev[0], elId];
    });
    setSavedCard(null);
  };

  const handleCardTypeSwitch = (nextType: CardType) => {
    soundEngine.playClick();
    setCardType(nextType);
    if (nextType === 'spell') {
      if (forgePreviewView === 'field') setForgePreviewView('normal');
      setEffectTextEnabled(true);
      setSubtitleEnabled(true);
      if (!artKey.startsWith('spell-')) {
        setArtKey('spell-soul-reaping');
      }
      if (power > 10 || power === DEFAULT_FORGE_STATE.power) {
        setPower(2);
      }
      if (!name || name === DEFAULT_FORGE_STATE.name) {
        setName('SOUL REAPING');
        setSubtitle('CURSED HARVEST');
        setClassification('SPELL · NECROMANCY');
        setSpellSchool('NECROMANCY');
        setRarity('EPIC');
        setSelectedElements(['DARK']);
        setEffectText('Slay an enemy unit below 200 Health. Add +2 Power to your pool.');
      } else if (!effectText.trim() || effectText === DEFAULT_FORGE_STATE.effectText) {
        setEffectText('Slay an enemy unit below 200 Health. Add +2 Power to your pool.');
      }
    }
    setSavedCard(null);
  };

  const previewCard: CardData = useMemo(
    () => ({
      id: 'forge-preview-card',
      cardType,
      spellSchool: cardType === 'spell' ? spellSchool : undefined,
      spellTarget: cardType === 'spell' ? spellTarget : undefined,
      spellEffect: cardType === 'spell' ? spellEffect : undefined,
      spellScrollConfig: cardType === 'spell' ? spellScrollConfig : undefined,
      name: (name || 'UNTITLED LEGEND').trim().toUpperCase(),
      subtitle: subtitleEnabled ? subtitle.trim() || undefined : undefined,
      classification: classification.trim() || undefined,
      nameColor,
      classificationColor,
      attackRange,
      cardFrame,
      cardStyle,
      crestButton,
      powerStyle,
      typeShape,
      typeWidth,
      typeHeight,
      typeOffsetX,
      typeOffsetY,
      cardWidth,
      cardHeight,
      element: primaryElement,
      secondaryElement,
      power: clampStatValue(power, 0, 100, 0),
      attack: cardType === 'spell' ? 0 : clampStatValue(attack, 0, 1000, 0),
      health: cardType === 'spell' ? 0 : clampStatValue(health, 1, 1000, 0),
      attackIcon,
      attackColor,
      attackIconColor,
      attackSize,
      attackOffsetX,
      attackOffsetY,
      healthIcon,
      healthColor,
      healthIconColor,
      healthSize,
      healthOffsetX,
      healthOffsetY,
      rarity,
      effectText: cardType === 'spell' ? effectText.trim() : effectTextEnabled ? effectText.trim() : '',
      artKey,
      customArtUrl: customArtUrl || undefined,
      artScale,
      artPanX,
      artPanY,
      attackSequence,
      attackSpeed,
      attackSmoothness,
      abilitySequence: cardType === 'spell' ? spellAbilitySequence : editingCard?.abilitySequence,
      abilitySpeed: editingCard?.abilitySpeed,
      abilitySmoothness: editingCard?.abilitySmoothness,
      customAbilityGifUrl: editingCard?.customAbilityGifUrl,
      customAbilityStripUrl:
        cardType === 'spell'
          ? spellCustomStripUrl || editingCard?.customAbilityStripUrl
          : editingCard?.customAbilityStripUrl,
      customAbilityFrameCount:
        cardType === 'spell'
          ? spellCustomStripUrl
            ? spellCustomFrameCount
            : editingCard?.customAbilityFrameCount
          : editingCard?.customAbilityFrameCount,
      spellImpactEffect: cardType === 'spell' ? spellImpactEffect : undefined,
      spellCastTrigger: cardType === 'spell' ? spellCastTrigger : undefined,
      customAttackGifUrl: editingCard?.customAttackGifUrl,
      customAttackStripUrl: editingCard?.customAttackStripUrl,
      customAttackFrameCount: editingCard?.customAttackFrameCount,
      customAttackReplacesCard: editingCard?.customAttackReplacesCard,
      customAttackBoxWidthPct: editingCard?.customAttackBoxWidthPct,
      customAttackBoxHeightPct: editingCard?.customAttackBoxHeightPct,
      customAttackCenterLeftPct: editingCard?.customAttackCenterLeftPct,
      customAttackCenterTopPct: editingCard?.customAttackCenterTopPct,
      sockets: cardType === 'spell' ? [] : ['burn', 'fury', 'crit', 'armor', 'haste'],
    }),
    [
      cardType,
      spellSchool,
      spellTarget,
      spellEffect,
      spellScrollConfig,
      name,
      subtitle,
      subtitleEnabled,
      classification,
      nameColor,
      classificationColor,
      attackRange,
      cardFrame,
      cardStyle,
      crestButton,
      powerStyle,
      typeShape,
      typeWidth,
      typeHeight,
      typeOffsetX,
      typeOffsetY,
      cardWidth,
      cardHeight,
      primaryElement,
      secondaryElement,
      power,
      attack,
      health,
      attackIcon,
      attackColor,
      attackIconColor,
      attackSize,
      attackOffsetX,
      attackOffsetY,
      healthIcon,
      healthColor,
      healthIconColor,
      healthSize,
      healthOffsetX,
      healthOffsetY,
      rarity,
      effectText,
      effectTextEnabled,
      artKey,
      customArtUrl,
      artScale,
      artPanX,
      artPanY,
      attackSequence,
      attackSpeed,
      attackSmoothness,
      spellAbilitySequence,
      spellCustomStripUrl,
      spellCustomFrameCount,
      spellImpactEffect,
      spellCastTrigger,
      editingCard?.abilitySequence,
      editingCard?.abilitySpeed,
      editingCard?.abilitySmoothness,
      editingCard?.customAbilityGifUrl,
      editingCard?.customAbilityStripUrl,
      editingCard?.customAbilityFrameCount,
      editingCard?.customAttackGifUrl,
      editingCard?.customAttackStripUrl,
      editingCard?.customAttackFrameCount,
      editingCard?.customAttackReplacesCard,
      editingCard?.customAttackBoxWidthPct,
      editingCard?.customAttackBoxHeightPct,
      editingCard?.customAttackCenterLeftPct,
      editingCard?.customAttackCenterTopPct,
    ]
  );

  const handleUploadArtwork = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        soundEngine.playCardOverlay();
        setCustomArtUrl(reader.result);
        setSavedCard(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleForgeCard = (forceCreateNew = false): CardData | null => {
    soundEngine.playClick();
    setDeckNotice(null);
    const activeOriginal = forceCreateNew ? null : targetOriginalCard;

    let candidateName = name;
    if (forceCreateNew) {
      const existingNames = new Set(
        libraryPoolForMatch
          .filter((c) => (c.cardType === 'spell' ? 'spell' : 'unit') === targetForgeCardKind)
          .map((c) => c.name.trim().toUpperCase())
      );
      if (existingNames.has(candidateName.trim().toUpperCase())) {
        const base = candidateName.trim().slice(0, 20).trim();
        let suffix = 'COPY';
        let counter = 2;
        while (existingNames.has(`${base} ${suffix}`.toUpperCase())) {
          suffix = `COPY ${counter}`;
          counter += 1;
        }
        candidateName = `${base} ${suffix}`.slice(0, 26);
      }
    }

    const result = validateAndBuildCustomCard({
      id: activeOriginal?.id,
      cardType,
      spellSchool: cardType === 'spell' ? spellSchool : undefined,
      spellTarget: cardType === 'spell' ? spellTarget : undefined,
      spellEffect: cardType === 'spell' ? spellEffect : undefined,
      spellScrollConfig: cardType === 'spell' ? spellScrollConfig : undefined,
      spellImpactEffect: cardType === 'spell' ? spellImpactEffect : undefined,
      spellCastTrigger: cardType === 'spell' ? spellCastTrigger : undefined,
      name: candidateName,
      subtitle: subtitleEnabled ? subtitle : undefined,
      classification,
      nameColor,
      classificationColor,
      attackRange,
      cardFrame,
      cardStyle,
      crestButton,
      powerStyle,
      typeShape,
      typeWidth,
      typeHeight,
      typeOffsetX,
      typeOffsetY,
      cardWidth,
      cardHeight,
      element: primaryElement,
      secondaryElement,
      power,
      attack: cardType === 'spell' ? 0 : attack,
      health: cardType === 'spell' ? 0 : health,
      attackIcon,
      attackColor,
      attackIconColor,
      attackSize,
      attackOffsetX,
      attackOffsetY,
      healthIcon,
      healthColor,
      healthIconColor,
      healthSize,
      healthOffsetX,
      healthOffsetY,
      rarity,
      effectText: cardType === 'spell' ? effectText : effectTextEnabled ? effectText : '',
      allowEmptyEffect: cardType === 'spell' ? false : !effectTextEnabled,
      artKey,
      customArtUrl: customArtUrl || undefined,
      artScale,
      artPanX,
      artPanY,
      attackSequence,
      attackSpeed,
      attackSmoothness,
      abilitySequence:
        cardType === 'spell' ? spellAbilitySequence : activeOriginal?.abilitySequence,
      abilitySpeed: activeOriginal?.abilitySpeed,
      abilitySmoothness: activeOriginal?.abilitySmoothness,
      customAbilityGifUrl: activeOriginal?.customAbilityGifUrl,
      customAbilityStripUrl:
        cardType === 'spell'
          ? spellCustomStripUrl || activeOriginal?.customAbilityStripUrl
          : activeOriginal?.customAbilityStripUrl,
      customAbilityFrameCount:
        cardType === 'spell'
          ? spellCustomStripUrl
            ? spellCustomFrameCount
            : activeOriginal?.customAbilityFrameCount
          : activeOriginal?.customAbilityFrameCount,
      customAttackGifUrl: activeOriginal?.customAttackGifUrl,
      customAttackStripUrl: activeOriginal?.customAttackStripUrl,
      customAttackFrameCount: activeOriginal?.customAttackFrameCount,
      customAttackReplacesCard: activeOriginal?.customAttackReplacesCard,
      customAttackBoxWidthPct: activeOriginal?.customAttackBoxWidthPct,
      customAttackBoxHeightPct: activeOriginal?.customAttackBoxHeightPct,
      customAttackCenterLeftPct: activeOriginal?.customAttackCenterLeftPct,
      customAttackCenterTopPct: activeOriginal?.customAttackCenterTopPct,
      sockets:
        cardType === 'spell'
          ? []
          : activeOriginal?.sockets && activeOriginal.sockets.length > 0
            ? activeOriginal.sockets
            : ['burn', 'fury', 'crit', 'armor', 'haste'],
    });

    if (!result.valid || !result.sanitized) {
      setErrors(result.errors);
      setSavedCard(null);
      return null;
    }

    setErrors([]);
    if (activeOriginal && onUpdateCard) {
      const updatedCard = mergeForgedCardWithOriginal(result.sanitized, activeOriginal, {
        attackSequence,
        attackSpeed,
        attackSmoothness,
        abilitySequence:
          cardType === 'spell' ? spellAbilitySequence : activeOriginal.abilitySequence,
        ...(cardType === 'spell' && (spellCustomStripUrl || activeOriginal.customAbilityStripUrl)
          ? {
              customAbilityStripUrl: spellCustomStripUrl || activeOriginal.customAbilityStripUrl,
              customAbilityFrameCount: spellCustomStripUrl
                ? spellCustomFrameCount
                : activeOriginal.customAbilityFrameCount,
            }
          : activeOriginal.customAbilityStripUrl
            ? {
                customAbilityStripUrl: activeOriginal.customAbilityStripUrl,
                customAbilityFrameCount: activeOriginal.customAbilityFrameCount,
              }
            : {}),
        ...(cardType === 'spell' && spellImpactEffect
          ? { spellImpactEffect }
          : {}),
        ...(cardType === 'spell' && spellCastTrigger
          ? { spellCastTrigger }
          : {}),
      });
      lastLoadedEditCardIdRef.current = updatedCard.id;
      if (editingCard?.id !== updatedCard.id) {
        onEditCardById?.(updatedCard.id);
      }
      onUpdateCard(updatedCard);
      setSavedCard(updatedCard);
      setLastSaveMode('updated');
      soundEngine.playCardOverlay();
      return updatedCard;
    } else {
      const cardToCreate: CardData =
        cardType === 'spell'
          ? {
              ...result.sanitized,
              abilitySequence: spellAbilitySequence,
              ...(spellCustomStripUrl
                ? {
                    customAbilityStripUrl: spellCustomStripUrl,
                    customAbilityFrameCount: spellCustomFrameCount,
                  }
                : {}),
              ...(spellImpactEffect ? { spellImpactEffect } : {}),
              ...(spellCastTrigger ? { spellCastTrigger } : {}),
            }
          : result.sanitized;
      if (forceCreateNew && candidateName !== name) {
        setName(cardToCreate.name);
      }
      onCancelEdit?.();
      onSaveCard?.(cardToCreate);
      setSavedCard(cardToCreate);
      setLastSaveMode('created');
      soundEngine.playCardOverlay();
      return cardToCreate;
    }
  };

  const buildForgeDirtySignature = (card: CardData): string =>
    JSON.stringify({
      cardType: card.cardType === 'spell' ? 'spell' : 'unit',
      name: (card.name ?? '').trim().toUpperCase(),
      subtitle: (card.subtitle ?? '').trim(),
      classification: (card.classification ?? '').trim(),
      nameColor: card.nameColor ?? '',
      classificationColor: card.classificationColor ?? '',
      element: card.element,
      secondaryElement: card.secondaryElement ?? '',
      power: card.power ?? 0,
      attack: card.cardType === 'spell' ? 0 : card.attack ?? 0,
      health: card.cardType === 'spell' ? 0 : card.health ?? 0,
      attackRange: card.attackRange ?? 'melee',
      attackIcon: card.attackIcon ?? 'sword',
      attackColor: card.attackColor ?? '',
      attackIconColor: card.attackIconColor ?? '',
      attackSize: card.attackSize ?? 100,
      attackOffsetX: card.attackOffsetX ?? 0,
      attackOffsetY: card.attackOffsetY ?? 0,
      healthIcon: card.healthIcon ?? 'heart',
      healthColor: card.healthColor ?? '',
      healthIconColor: card.healthIconColor ?? '',
      healthSize: card.healthSize ?? 100,
      healthOffsetX: card.healthOffsetX ?? 0,
      healthOffsetY: card.healthOffsetY ?? 0,
      rarity: card.rarity,
      effectText: (card.effectText ?? '').trim(),
      cardFrame: card.cardFrame ?? 'default',
      cardStyle: card.cardStyle ?? 'classic',
      crestButton: card.crestButton ?? 'default',
      powerStyle: card.powerStyle ?? 'default',
      typeShape: card.typeShape ?? 'default',
      typeWidth: card.typeWidth ?? card.typeScale ?? 100,
      typeHeight: card.typeHeight ?? card.typeScale ?? 100,
      typeOffsetX: card.typeOffsetX ?? 0,
      typeOffsetY: card.typeOffsetY ?? 0,
      cardWidth: card.cardWidth ?? card.cardScale ?? 100,
      cardHeight: card.cardHeight ?? card.cardScale ?? 100,
      artKey: card.artKey,
      customArtUrl: card.customArtUrl ?? '',
      artScale: card.artScale ?? 100,
      artPanX: card.artPanX ?? 0,
      artPanY: card.artPanY ?? 0,
      attackSequence: resolveCardAttackSequenceId(card),
      attackSpeed: clampAttackSpeed(card.attackSpeed),
      attackSmoothness: clampAttackSmoothness(card.attackSmoothness),
      spellSchool: card.cardType === 'spell' ? card.spellSchool ?? '' : '',
      spellTarget: card.cardType === 'spell' ? card.spellTarget ?? '' : '',
      spellEffect: card.cardType === 'spell' ? card.spellEffect ?? null : null,
      spellAbilitySequence:
        card.cardType === 'spell' ? resolveCardAbilitySequenceId(card) : '',
      spellCustomStripUrl:
        card.cardType === 'spell' ? card.customAbilityStripUrl ?? '' : '',
      spellImpactEffect:
        card.cardType === 'spell' ? card.spellImpactEffect ?? '' : '',
      spellCastTrigger:
        card.cardType === 'spell' ? card.spellCastTrigger ?? 'on-cast' : '',
    });

  const activeStageBaselineCard =
    savedCard && (!targetOriginalCard || savedCard.id === targetOriginalCard.id)
      ? savedCard
      : targetOriginalCard;

  const hasUnsavedForgeChanges = !activeStageBaselineCard
    ? true
    : buildForgeDirtySignature(previewCard) !== buildForgeDirtySignature(activeStageBaselineCard);

  const handleRequestMoveToStage = () => {
    if (!onMoveToStage) return;
    soundEngine.playClick();
    if (hasUnsavedForgeChanges) {
      setUnsavedStageModalOpen(true);
      return;
    }
    onMoveToStage(activeStageBaselineCard!);
  };

  const handleConfirmSaveAndMoveToStage = () => {
    if (!onMoveToStage) return;
    const saved = handleForgeCard(false);
    if (!saved) {
      setUnsavedStageModalOpen(false);
      return;
    }
    setUnsavedStageModalOpen(false);
    onMoveToStage(saved);
  };

  const handleConfirmDiscardAndMoveToStage = () => {
    if (!onMoveToStage || !activeStageBaselineCard) return;
    soundEngine.playClick();
    setUnsavedStageModalOpen(false);
    onMoveToStage(activeStageBaselineCard);
  };

  const ironcladCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const ironcladSeeds = SEED_CARDS.filter((c) => c.id.startsWith('card-ironclad-lvl'));
    return ironcladSeeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const emberfangCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const emberSeeds = SEED_CARDS.filter((c) => c.id.startsWith('card-emberfang-lvl'));
    return emberSeeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const voltreaverCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const voltSeeds = SEED_CARDS.filter((c) => c.id.startsWith('card-voltreaver-lvl'));
    return voltSeeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const frostveilCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const frostSeeds = SEED_CARDS.filter((c) => c.id.startsWith('card-frostveil-lvl'));
    return frostSeeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const terrabaneCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-terrabane-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const blightfangCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-blightfang-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const dawnbladeCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-dawnblade-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const duskweaverCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-duskweaver-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const crimsonhornCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-crimsonhorn-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const tidemirCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-tidemir-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const zephyraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-zephyra-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const gravehowlCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-gravehowl-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const ironvowCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-ironvow-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const pyresoulCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-pyresoul-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const drakosCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-drakos-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const valorisCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-valoris-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const umbrisCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-umbris-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const sylphoraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-sylphora-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const vorgrimCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-vorgrim-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const astralonCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-astralon-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const malakorCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-malakor-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const nyxarisCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-nyxaris-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const thornguardCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-thornguard-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const kryovexCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-kryovex-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const aureliusCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-aurelius-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const voltcaliberCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-voltcaliber-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const veilwingCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-veilwing-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const cindermawCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-cindermaw-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const basaltionCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-basaltion-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const solarionCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-solarion-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const plaguebornCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-plagueborn-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const riftwardenCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-riftwarden-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const glaciermawCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-glaciermaw-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const morgathaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-morgatha-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const kenjiraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-kenjira-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const thalassorCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-thalassor-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const vesperionCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-vesperion-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const kairozenCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-kairozen-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const ursarionCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-ursarion-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const ravennaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-ravenna-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const luminaraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-luminara-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const vantaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-vanta-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const chelonarCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-chelonar-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const kitsaraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-kitsara-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const arachneaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-arachnea-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const celestaraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-celestara-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const halvorCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-halvor-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const sekharaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-sekhara-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const myceliaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-mycelia-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const nepharaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-nephara-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const gorokanCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-gorokan-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const nerionCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-nerion-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const valseiraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-valseira-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const urosCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-uros-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const somniaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-somnia-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const antlerjackCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-antlerjack-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const karkinosCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-karkinos-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const lilithraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-lilithra-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const vexholdCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-vexhold-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const zafiraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-zafira-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const elkarionCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-elkarion-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const bristlebackCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-bristleback-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const noctuaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-noctua-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const lokomarCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-lokomar-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const aerissaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-aerissa-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const petrissCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-petriss-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const medusaraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-medusara-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const khimaraCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-khimara-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const alarionCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-alarion-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const vektisCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-vektis-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const prismalCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-prismal-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const nixCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-nix-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const borinCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-borin-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const aelianaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-aeliana-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const malacharCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-malachar-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const ignissaCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seeds = SEED_CARDS.filter((c) => c.id.startsWith('card-ignissa-lvl'));
    return seeds.map((seed) => pool.find((c) => c.id === seed.id) ?? seed);
  }, [allCards]);

  const spellScrollCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const seen = new Set<string>();
    return pool.filter((c) => {
      if (c.cardType !== 'spell') return false;
      const key = c.name.trim().toUpperCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [allCards]);

  const createdCardPresets = useMemo(() => {
    const pool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
    const others = pool.filter(
      (c) =>
        c.cardType !== 'spell' &&
        !c.id.startsWith('card-ironclad-lvl') &&
        !c.id.startsWith('card-emberfang-lvl') &&
        !c.id.startsWith('card-frostveil-lvl') &&
        !c.id.startsWith('card-voltreaver-lvl') &&
        !c.id.startsWith('card-terrabane-lvl') &&
        !c.id.startsWith('card-blightfang-lvl') &&
        !c.id.startsWith('card-dawnblade-lvl') &&
        !c.id.startsWith('card-duskweaver-lvl') &&
        !c.id.startsWith('card-crimsonhorn-lvl') &&
        !c.id.startsWith('card-tidemir-lvl') &&
        !c.id.startsWith('card-zephyra-lvl') &&
        !c.id.startsWith('card-gravehowl-lvl') &&
        !c.id.startsWith('card-ironvow-lvl') &&
        !c.id.startsWith('card-pyresoul-lvl') &&
        !c.id.startsWith('card-drakos-lvl') &&
        !c.id.startsWith('card-valoris-lvl') &&
        !c.id.startsWith('card-umbris-lvl') &&
        !c.id.startsWith('card-sylphora-lvl') &&
        !c.id.startsWith('card-vorgrim-lvl') &&
        !c.id.startsWith('card-astralon-lvl') &&
        !c.id.startsWith('card-malakor-lvl') &&
        !c.id.startsWith('card-nyxaris-lvl') &&
        !c.id.startsWith('card-thornguard-lvl') &&
        !c.id.startsWith('card-kryovex-lvl') &&
        !c.id.startsWith('card-aurelius-lvl') &&
        !c.id.startsWith('card-voltcaliber-lvl') &&
        !c.id.startsWith('card-veilwing-lvl') &&
        !c.id.startsWith('card-cindermaw-lvl') &&
        !c.id.startsWith('card-basaltion-lvl') &&
        !c.id.startsWith('card-solarion-lvl') &&
        !c.id.startsWith('card-plagueborn-lvl') &&
        !c.id.startsWith('card-riftwarden-lvl') &&
        !c.id.startsWith('card-glaciermaw-lvl') &&
        !c.id.startsWith('card-morgatha-lvl') &&
        !c.id.startsWith('card-kenjira-lvl') &&
        !c.id.startsWith('card-thalassor-lvl') &&
        !c.id.startsWith('card-vesperion-lvl') &&
        !c.id.startsWith('card-kairozen-lvl') &&
        !c.id.startsWith('card-ursarion-lvl') &&
        !c.id.startsWith('card-ravenna-lvl') &&
        !c.id.startsWith('card-luminara-lvl') &&
        !c.id.startsWith('card-vanta-lvl') &&
        !c.id.startsWith('card-chelonar-lvl') &&
        !c.id.startsWith('card-kitsara-lvl') &&
        !c.id.startsWith('card-arachnea-lvl') &&
        !c.id.startsWith('card-celestara-lvl') &&
        !c.id.startsWith('card-halvor-lvl') &&
        !c.id.startsWith('card-sekhara-lvl') &&
        !c.id.startsWith('card-mycelia-lvl') &&
        !c.id.startsWith('card-nephara-lvl') &&
        !c.id.startsWith('card-gorokan-lvl') &&
        !c.id.startsWith('card-nerion-lvl') &&
        !c.id.startsWith('card-valseira-lvl') &&
        !c.id.startsWith('card-uros-lvl') &&
        !c.id.startsWith('card-somnia-lvl') &&
        !c.id.startsWith('card-antlerjack-lvl') &&
        !c.id.startsWith('card-karkinos-lvl') &&
        !c.id.startsWith('card-lilithra-lvl') &&
        !c.id.startsWith('card-vexhold-lvl') &&
        !c.id.startsWith('card-zafira-lvl') &&
        !c.id.startsWith('card-elkarion-lvl') &&
        !c.id.startsWith('card-bristleback-lvl') &&
        !c.id.startsWith('card-noctua-lvl') &&
        !c.id.startsWith('card-lokomar-lvl') &&
        !c.id.startsWith('card-aerissa-lvl') &&
        !c.id.startsWith('card-petriss-lvl') &&
        !c.id.startsWith('card-medusara-lvl') &&
        !c.id.startsWith('card-khimara-lvl') &&
        !c.id.startsWith('card-alarion-lvl') &&
        !c.id.startsWith('card-vektis-lvl') &&
        !c.id.startsWith('card-prismal-lvl') &&
        !c.id.startsWith('card-nix-lvl') &&
        !c.id.startsWith('card-borin-lvl') &&
        !c.id.startsWith('card-aeliana-lvl') &&
        !c.id.startsWith('card-malachar-lvl') &&
        !c.id.startsWith('card-ignissa-lvl')
    );
    return [
      ...others.filter((c) => c.isCustom),
      ...others.filter((c) => !c.isCustom),
    ];
  }, [allCards]);

  const evolutionFamilies = useMemo<EvolutionFamilyGroup[]>(
    () =>
      [
        {
          id: 'terrabane',
          label: 'TERRABANE',
          classification: 'STONE WARDEN',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#614e38] bg-[#14100b]',
          badgeClass: 'border-amber-500/50 bg-amber-950/60 text-amber-200',
          cards: terrabaneCardPresets,
        },
        {
          id: 'blightfang',
          label: 'BLIGHTFANG',
          classification: 'VENOM REAPER',
          primaryElement: 'POISON / DARK' as ElementType,
          accentClass: 'border-[#275439] bg-[#0b130e]',
          badgeClass: 'border-emerald-500/50 bg-emerald-950/60 text-emerald-200',
          cards: blightfangCardPresets,
        },
        {
          id: 'dawnblade',
          label: 'DAWNBLADE',
          classification: 'SOLAR PALADIN',
          primaryElement: 'LIGHT' as ElementType,
          accentClass: 'border-[#6e5a24] bg-[#141008]',
          badgeClass: 'border-yellow-500/50 bg-yellow-950/60 text-yellow-200',
          cards: dawnbladeCardPresets,
        },
        {
          id: 'duskweaver',
          label: 'DUSKWEAVER',
          classification: 'VOID WARLOCK',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#4a3878] bg-[#100c1c]',
          badgeClass: 'border-violet-500/50 bg-violet-950/60 text-violet-200',
          cards: duskweaverCardPresets,
        },
        {
          id: 'crimsonhorn',
          label: 'CRIMSONHORN',
          classification: 'BLOOD VANGUARD',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#6b262c] bg-[#140a0b]',
          badgeClass: 'border-rose-500/50 bg-rose-950/60 text-rose-200',
          cards: crimsonhornCardPresets,
        },
        {
          id: 'voltreaver',
          label: 'VOLTREAVER',
          classification: 'STORM KNIGHT',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#3a426e] bg-[#0f111c]',
          badgeClass: 'border-indigo-500/50 bg-indigo-950/60 text-indigo-200',
          cards: voltreaverCardPresets,
        },
        {
          id: 'frostveil',
          label: 'FROSTVEIL',
          classification: 'CRYO WARDEN',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#334b66] bg-[#0e131b]',
          badgeClass: 'border-sky-500/50 bg-sky-950/60 text-sky-200',
          cards: frostveilCardPresets,
        },
        {
          id: 'ironclad',
          label: 'IRONCLAD',
          classification: 'STEEL VANGUARD',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#475569] bg-[#101318]',
          badgeClass: 'border-slate-400/50 bg-slate-900/70 text-slate-200',
          cards: ironcladCardPresets,
        },
        {
          id: 'emberfang',
          label: 'EMBERFANG',
          classification: 'FLAME BLADE',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#7c3f1d] bg-[#160e09]',
          badgeClass: 'border-orange-500/50 bg-orange-950/60 text-orange-200',
          cards: emberfangCardPresets,
        },
        {
          id: 'tidemir',
          label: 'TIDEMIR',
          classification: 'ABYSSAL SIREN',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#1d5b6e] bg-[#09151a]',
          badgeClass: 'border-cyan-500/50 bg-cyan-950/60 text-cyan-200',
          cards: tidemirCardPresets,
        },
        {
          id: 'zephyra',
          label: 'ZEPHYRA',
          classification: 'TEMPEST STALKER',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#2f5d5e] bg-[#0a1616]',
          badgeClass: 'border-teal-500/50 bg-teal-950/60 text-teal-200',
          cards: zephyraCardPresets,
        },
        {
          id: 'gravehowl',
          label: 'GRAVEHOWL',
          classification: 'SHADOW BEAST',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#4e3459] bg-[#130c17]',
          badgeClass: 'border-fuchsia-500/50 bg-fuchsia-950/60 text-fuchsia-200',
          cards: gravehowlCardPresets,
        },
        {
          id: 'ironvow',
          label: 'IRONVOW',
          classification: 'RUNIC GOLEM',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#5f5032] bg-[#14110b]',
          badgeClass: 'border-amber-500/50 bg-amber-950/60 text-amber-200',
          cards: ironvowCardPresets,
        },
        {
          id: 'pyresoul',
          label: 'PYRESOUL',
          classification: 'SOLAR PHOENIX',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#7a3b1e] bg-[#170d08]',
          badgeClass: 'border-amber-400/50 bg-orange-950/60 text-amber-200',
          cards: pyresoulCardPresets,
        },
        {
          id: 'drakos',
          label: 'DRAKOS',
          classification: 'MAGMA DRAKE',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#7c2d12] bg-[#190a06]',
          badgeClass: 'border-orange-500/50 bg-red-950/60 text-orange-200',
          cards: drakosCardPresets,
        },
        {
          id: 'valoris',
          label: 'VALORIS',
          classification: 'SOLAR SERAPH',
          primaryElement: 'LIGHT' as ElementType,
          accentClass: 'border-[#854d0e] bg-[#171206]',
          badgeClass: 'border-yellow-400/50 bg-yellow-950/60 text-yellow-200',
          cards: valorisCardPresets,
        },
        {
          id: 'umbris',
          label: 'UMBRIS',
          classification: 'VOID REAVER',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#581c87] bg-[#11081c]',
          badgeClass: 'border-purple-400/50 bg-purple-950/60 text-purple-200',
          cards: umbrisCardPresets,
        },
        {
          id: 'sylphora',
          label: 'SYLPHORA',
          classification: 'SYLVAN ENCHANTRESS',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#0f766e] bg-[#061514]',
          badgeClass: 'border-teal-400/50 bg-teal-950/60 text-teal-200',
          cards: sylphoraCardPresets,
        },
        {
          id: 'vorgrim',
          label: 'VORGRIM',
          classification: 'DREAD EXECUTIONER',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#15803d] bg-[#06140b]',
          badgeClass: 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200',
          cards: vorgrimCardPresets,
        },
        {
          id: 'astralon',
          label: 'ASTRALON',
          classification: 'STARFORGE WARDEN',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#1d4ed8] bg-[#070f21]',
          badgeClass: 'border-blue-400/50 bg-blue-950/60 text-blue-200',
          cards: astralonCardPresets,
        },
        {
          id: 'malakor',
          label: 'MALAKOR',
          classification: 'ABYSSAL JUGGERNAUT',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#b91c1c] bg-[#1a0708]',
          badgeClass: 'border-red-400/50 bg-red-950/60 text-red-200',
          cards: malakorCardPresets,
        },
        {
          id: 'nyxaris',
          label: 'NYXARIS',
          classification: 'NIGHTSHADE STALKER',
          primaryElement: 'POISON / DARK' as ElementType,
          accentClass: 'border-[#0f766e] bg-[#081312]',
          badgeClass: 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200',
          cards: nyxarisCardPresets,
        },
        {
          id: 'thornguard',
          label: 'THORNGUARD',
          classification: 'ANCIENT TREANT',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#3f6212] bg-[#0c1408]',
          badgeClass: 'border-lime-400/50 bg-lime-950/60 text-lime-200',
          cards: thornguardCardPresets,
        },
        {
          id: 'kryovex',
          label: 'KRYOVEX',
          classification: 'CRYO TEMPLAR',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#0369a1] bg-[#07121e]',
          badgeClass: 'border-sky-400/50 bg-sky-950/60 text-sky-200',
          cards: kryovexCardPresets,
        },
        {
          id: 'aurelius',
          label: 'AURELIUS',
          classification: 'AURELIAN LIONHEART',
          primaryElement: 'LIGHT' as ElementType,
          accentClass: 'border-[#ca8a04] bg-[#171206]',
          badgeClass: 'border-yellow-400/50 bg-yellow-950/60 text-yellow-200',
          cards: aureliusCardPresets,
        },
        {
          id: 'voltcaliber',
          label: 'VOLTCALIBER',
          classification: 'ARC-PLASMA ARTILLERIST',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#4f46e5] bg-[#0a0c1f]',
          badgeClass: 'border-indigo-400/50 bg-indigo-950/60 text-indigo-200',
          cards: voltcaliberCardPresets,
        },
        {
          id: 'veilwing',
          label: 'VEILWING',
          classification: 'NIGHTWING BANSHEE',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#7e22ce] bg-[#160b29]',
          badgeClass: 'border-violet-400/50 bg-violet-950/60 text-violet-200',
          cards: veilwingCardPresets,
        },
        {
          id: 'cindermaw',
          label: 'CINDERMAW',
          classification: 'HELLHOUND ALPHA',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#ea580c] bg-[#1c0c06]',
          badgeClass: 'border-orange-400/50 bg-orange-950/60 text-orange-200',
          cards: cindermawCardPresets,
        },
        {
          id: 'basaltion',
          label: 'BASALTION',
          classification: 'OBSIDIAN COLOSSUS',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#d97706] bg-[#191208]',
          badgeClass: 'border-amber-400/50 bg-amber-950/60 text-amber-200',
          cards: basaltionCardPresets,
        },
        {
          id: 'solarion',
          label: 'SOLARION',
          classification: 'CELESTIAL VALKYRIE',
          primaryElement: 'LIGHT' as ElementType,
          accentClass: 'border-[#eab308] bg-[#1a1506]',
          badgeClass: 'border-yellow-400/50 bg-yellow-950/60 text-yellow-200',
          cards: solarionCardPresets,
        },
        {
          id: 'plagueborn',
          label: 'PLAGUEBORN',
          classification: 'BLIGHT ALCHEMIST',
          primaryElement: 'POISON / DARK' as ElementType,
          accentClass: 'border-[#16a34a] bg-[#06180d]',
          badgeClass: 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200',
          cards: plaguebornCardPresets,
        },
        {
          id: 'riftwarden',
          label: 'RIFTWARDEN',
          classification: 'CHRONO SENTINEL',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#0284c7] bg-[#071124]',
          badgeClass: 'border-sky-400/50 bg-sky-950/60 text-sky-200',
          cards: riftwardenCardPresets,
        },
        {
          id: 'glaciermaw',
          label: 'GLACIERMAW',
          classification: 'FROSTWYRM LEVIATHAN',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#0891b2] bg-[#061621]',
          badgeClass: 'border-cyan-400/50 bg-cyan-950/60 text-cyan-200',
          cards: glaciermawCardPresets,
        },
        {
          id: 'morgatha',
          label: 'MORGATHA',
          classification: 'GRAVE NECROMANCER',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#6d28d9] bg-[#150826]',
          badgeClass: 'border-purple-400/50 bg-purple-950/60 text-purple-200',
          cards: morgathaCardPresets,
        },
        {
          id: 'kenjira',
          label: 'KENJIRA',
          classification: 'STORM RONIN',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#0284c7] bg-[#061525]',
          badgeClass: 'border-sky-400/50 bg-sky-950/60 text-sky-200',
          cards: kenjiraCardPresets,
        },
        {
          id: 'thalassor',
          label: 'THALASSOR',
          classification: 'ABYSSAL KRAKEN',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#115e59] bg-[#04211f]',
          badgeClass: 'border-teal-400/50 bg-teal-950/60 text-teal-200',
          cards: thalassorCardPresets,
        },
        {
          id: 'vesperion',
          label: 'VESPERION',
          classification: 'CRIMSON VAMPIRE',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#881337] bg-[#1c050c]',
          badgeClass: 'border-rose-400/50 bg-rose-950/60 text-rose-200',
          cards: vesperionCardPresets,
        },
        {
          id: 'kairozen',
          label: 'KAIROZEN',
          classification: 'SUNFIST MONK',
          primaryElement: 'LIGHT' as ElementType,
          accentClass: 'border-[#92400e] bg-[#1c0f02]',
          badgeClass: 'border-amber-400/50 bg-amber-950/60 text-amber-200',
          cards: kairozenCardPresets,
        },
        {
          id: 'ursarion',
          label: 'URSARION',
          classification: 'IRONHIDE DRUID',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#14532d] bg-[#04150a]',
          badgeClass: 'border-green-400/50 bg-green-950/60 text-green-200',
          cards: ursarionCardPresets,
        },
        {
          id: 'ravenna',
          label: 'RAVENNA',
          classification: 'STORM PIRATE CAPTAIN',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#155e75] bg-[#04141c]',
          badgeClass: 'border-cyan-400/50 bg-cyan-950/60 text-cyan-200',
          cards: ravennaCardPresets,
        },
        {
          id: 'luminara',
          label: 'LUMINARA',
          classification: 'LANTERN WISP',
          primaryElement: 'LIGHT' as ElementType,
          accentClass: 'border-[#854d0e] bg-[#1c1202]',
          badgeClass: 'border-yellow-400/50 bg-yellow-950/60 text-yellow-200',
          cards: luminaraCardPresets,
        },
        {
          id: 'vanta',
          label: 'VANTA',
          classification: 'WITCH HUNTER',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#9a3412] bg-[#1c0d04]',
          badgeClass: 'border-orange-400/50 bg-orange-950/60 text-orange-200',
          cards: vantaCardPresets,
        },
        {
          id: 'chelonar',
          label: 'CHELONAR',
          classification: 'TIDEBACK WORLD TURTLE',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#075985] bg-[#04141f]',
          badgeClass: 'border-sky-400/50 bg-sky-950/60 text-sky-200',
          cards: chelonarCardPresets,
        },
        {
          id: 'kitsara',
          label: 'KITSARA',
          classification: 'NINE-TAIL KITSUNE',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#5b21b6] bg-[#150a26]',
          badgeClass: 'border-violet-400/50 bg-violet-950/60 text-violet-200',
          cards: kitsaraCardPresets,
        },
        {
          id: 'arachnea',
          label: 'ARACHNEA',
          classification: 'VOID WIDOW WEAVER',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#701a75] bg-[#12041f]',
          badgeClass: 'border-fuchsia-400/50 bg-fuchsia-950/60 text-fuchsia-200',
          cards: arachneaCardPresets,
        },
        {
          id: 'celestara',
          label: 'CELESTARA',
          classification: 'RADIANT UNICORN',
          primaryElement: 'LIGHT' as ElementType,
          accentClass: 'border-[#b45309] bg-[#1c1002]',
          badgeClass: 'border-amber-400/50 bg-amber-950/60 text-amber-200',
          cards: celestaraCardPresets,
        },
        {
          id: 'halvor',
          label: 'HALVOR',
          classification: 'EMBERFROST BERSERKER',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#c2410c] bg-[#1c0d03]',
          badgeClass: 'border-orange-400/50 bg-orange-950/60 text-orange-200',
          cards: halvorCardPresets,
        },
        {
          id: 'sekhara',
          label: 'SEKHARA',
          classification: 'GOLDEN SPHINX',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#92400e] bg-[#1a0f02]',
          badgeClass: 'border-yellow-400/50 bg-yellow-950/60 text-yellow-200',
          cards: sekharaCardPresets,
        },
        {
          id: 'mycelia',
          label: 'MYCELIA',
          classification: 'SPORLING SHAMAN',
          primaryElement: 'POISON / DARK' as ElementType,
          accentClass: 'border-[#86198f] bg-[#1c0520]',
          badgeClass: 'border-fuchsia-400/50 bg-fuchsia-950/60 text-fuchsia-200',
          cards: myceliaCardPresets,
        },
        {
          id: 'nephara',
          label: 'NEPHARA',
          classification: 'CLOUDBACK SKYWHALE',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#4338ca] bg-[#0d0b24]',
          badgeClass: 'border-indigo-400/50 bg-indigo-950/60 text-indigo-200',
          cards: nepharaCardPresets,
        },
        {
          id: 'gorokan',
          label: 'GOROKAN',
          classification: 'IRON ONI',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#991b1b] bg-[#1c0505]',
          badgeClass: 'border-red-400/50 bg-red-950/60 text-red-200',
          cards: gorokanCardPresets,
        },
        {
          id: 'nerion',
          label: 'NERION',
          classification: 'TRENCHBORN TRITON',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#075985] bg-[#04121f]',
          badgeClass: 'border-sky-400/50 bg-sky-950/60 text-sky-200',
          cards: nerionCardPresets,
        },
        {
          id: 'valseira',
          label: 'VALSEIRA',
          classification: 'CLOCKWORK BALLERINA',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#be185d] bg-[#1c0512]',
          badgeClass: 'border-pink-400/50 bg-pink-950/60 text-pink-200',
          cards: valseiraCardPresets,
        },
        {
          id: 'uros',
          label: 'UROS',
          classification: 'OUROBOROS SERPENT',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#3f6212] bg-[#0d1a03]',
          badgeClass: 'border-lime-400/50 bg-lime-950/60 text-lime-200',
          cards: urosCardPresets,
        },
        {
          id: 'somnia',
          label: 'SOMNIA',
          classification: 'DREAMWARDEN OWL',
          primaryElement: 'LIGHT' as ElementType,
          accentClass: 'border-[#6366f1] bg-[#0d0b24]',
          badgeClass: 'border-indigo-400/50 bg-indigo-950/60 text-indigo-200',
          cards: somniaCardPresets,
        },
        {
          id: 'antlerjack',
          label: 'ANTLERJACK',
          classification: 'JACKALOPE OUTLAW',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#7c2d12] bg-[#180903]',
          badgeClass: 'border-orange-400/50 bg-orange-950/60 text-orange-200',
          cards: antlerjackCardPresets,
        },
        {
          id: 'karkinos',
          label: 'KARKINOS',
          classification: 'CRYSTAL BASTION CRAB',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#155e75] bg-[#041820]',
          badgeClass: 'border-cyan-400/50 bg-cyan-950/60 text-cyan-200',
          cards: karkinosCardPresets,
        },
        {
          id: 'lilithra',
          label: 'LILITHRA',
          classification: 'HEXHEART SUCCUBUS',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#9d174d] bg-[#1c0510]',
          badgeClass: 'border-rose-400/50 bg-rose-950/60 text-rose-200',
          cards: lilithraCardPresets,
        },
        {
          id: 'vexhold',
          label: 'VEXHOLD',
          classification: 'HOLLOW REVENANT',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#334155] bg-[#0a0f16]',
          badgeClass: 'border-slate-400/50 bg-slate-900/70 text-slate-200',
          cards: vexholdCardPresets,
        },
        {
          id: 'zafira',
          label: 'ZAFIRA',
          classification: 'SIROCCO DJINN',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#be123c] bg-[#1c040b]',
          badgeClass: 'border-fuchsia-400/50 bg-fuchsia-950/60 text-fuchsia-200',
          cards: zafiraCardPresets,
        },
        {
          id: 'elkarion',
          label: 'ELKARION',
          classification: 'HEARTWOOD STAG',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#14532d] bg-[#04150a]',
          badgeClass: 'border-green-400/50 bg-green-950/60 text-green-200',
          cards: elkarionCardPresets,
        },
        {
          id: 'bristleback',
          label: 'BRISTLEBACK',
          classification: 'IRONHIDE WAR BOAR',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#713f12] bg-[#180f02]',
          badgeClass: 'border-amber-400/50 bg-amber-950/60 text-amber-200',
          cards: bristlebackCardPresets,
        },
        {
          id: 'noctua',
          label: 'NOCTUA',
          classification: 'MOONMOTH MATRIARCH',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#1d4ed8] bg-[#0a1428]',
          badgeClass: 'border-blue-400/50 bg-blue-950/60 text-blue-200',
          cards: noctuaCardPresets,
        },
        {
          id: 'lokomar',
          label: 'LOKOMAR',
          classification: 'IRONBOUND STEAM GOLEM',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#44403c] bg-[#121110]',
          badgeClass: 'border-stone-400/50 bg-stone-900/60 text-stone-200',
          cards: lokomarCardPresets,
        },
        {
          id: 'aerissa',
          label: 'AERISSA',
          classification: 'STORM HARPY',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#0f766e] bg-[#041a18]',
          badgeClass: 'border-teal-400/50 bg-teal-950/60 text-teal-200',
          cards: aerissaCardPresets,
        },
        {
          id: 'petriss',
          label: 'PETRISS',
          classification: 'STONE BASILISK',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#57534e] bg-[#121110]',
          badgeClass: 'border-zinc-400/50 bg-zinc-900/60 text-zinc-200',
          cards: petrissCardPresets,
        },
        {
          id: 'medusara',
          label: 'MEDUSARA',
          classification: 'PETRIFYING GORGON',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#065f46] bg-[#02150e]',
          badgeClass: 'border-emerald-400/50 bg-emerald-950/60 text-emerald-200',
          cards: medusaraCardPresets,
        },
        {
          id: 'khimara',
          label: 'KHIMARA',
          classification: 'TRIAD CHIMERA',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#b91c1c] bg-[#1c0505]',
          badgeClass: 'border-red-400/50 bg-red-950/60 text-red-200',
          cards: khimaraCardPresets,
        },
        {
          id: 'alarion',
          label: 'ALARION',
          classification: 'STORM PEGASUS',
          primaryElement: 'LIGHTNING' as ElementType,
          accentClass: 'border-[#0369a1] bg-[#081f33]',
          badgeClass: 'border-sky-400/50 bg-sky-950/60 text-sky-200',
          cards: alarionCardPresets,
        },
        {
          id: 'vektis',
          label: 'VEKTIS',
          classification: 'VOID MANTIS',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#a21caf] bg-[#1c0525]',
          badgeClass: 'border-fuchsia-400/50 bg-fuchsia-950/60 text-fuchsia-200',
          cards: vektisCardPresets,
        },
        {
          id: 'prismal',
          label: 'PRISMAL',
          classification: 'LIVING PRISM',
          primaryElement: 'FROST' as ElementType,
          accentClass: 'border-[#64748b] bg-[#0a1017]',
          badgeClass: 'border-slate-400/50 bg-slate-900/70 text-slate-200',
          cards: prismalCardPresets,
        },
        {
          id: 'nix',
          label: 'NIX',
          classification: 'VOID PANTHER',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#5b21b6] bg-[#120826]',
          badgeClass: 'border-violet-400/50 bg-violet-950/60 text-violet-200',
          cards: nixCardPresets,
        },
        {
          id: 'borin',
          label: 'BORIN',
          classification: 'EMBERFORGE DWARF',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#78350f] bg-[#180c02]',
          badgeClass: 'border-orange-400/50 bg-orange-950/60 text-orange-200',
          cards: borinCardPresets,
        },
        {
          id: 'aeliana',
          label: 'AELIANA',
          classification: 'THORNWOOD ELF RANGER',
          primaryElement: 'EARTH' as ElementType,
          accentClass: 'border-[#065f46] bg-[#04150a]',
          badgeClass: 'border-green-400/50 bg-green-950/60 text-green-200',
          cards: aelianaCardPresets,
        },
        {
          id: 'malachar',
          label: 'MALACHAR',
          classification: 'HEXBLOOD WARLOCK',
          primaryElement: 'DARK' as ElementType,
          accentClass: 'border-[#581c87] bg-[#12041f]',
          badgeClass: 'border-purple-400/50 bg-purple-950/60 text-purple-200',
          cards: malacharCardPresets,
        },
        {
          id: 'ignissa',
          label: 'IGNISSA',
          classification: 'MAGMA ELEMENTAL',
          primaryElement: 'FIRE' as ElementType,
          accentClass: 'border-[#c2410c] bg-[#1c0a02]',
          badgeClass: 'border-amber-400/50 bg-amber-950/60 text-amber-200',
          cards: ignissaCardPresets,
        },
      ].filter((fam) => fam.cards.length > 0),
    [
      terrabaneCardPresets,
      blightfangCardPresets,
      dawnbladeCardPresets,
      duskweaverCardPresets,
      crimsonhornCardPresets,
      voltreaverCardPresets,
      frostveilCardPresets,
      ironcladCardPresets,
      emberfangCardPresets,
      tidemirCardPresets,
      zephyraCardPresets,
      gravehowlCardPresets,
      ironvowCardPresets,
      pyresoulCardPresets,
      drakosCardPresets,
      valorisCardPresets,
      umbrisCardPresets,
      sylphoraCardPresets,
      vorgrimCardPresets,
      astralonCardPresets,
      malakorCardPresets,
      nyxarisCardPresets,
      thornguardCardPresets,
      kryovexCardPresets,
      aureliusCardPresets,
      voltcaliberCardPresets,
      veilwingCardPresets,
      cindermawCardPresets,
      basaltionCardPresets,
      solarionCardPresets,
      plaguebornCardPresets,
      riftwardenCardPresets,
      glaciermawCardPresets,
      morgathaCardPresets,
      kenjiraCardPresets,
      thalassorCardPresets,
      vesperionCardPresets,
      kairozenCardPresets,
      ursarionCardPresets,
      ravennaCardPresets,
      luminaraCardPresets,
      vantaCardPresets,
      chelonarCardPresets,
      kitsaraCardPresets,
      arachneaCardPresets,
      celestaraCardPresets,
      halvorCardPresets,
      sekharaCardPresets,
      myceliaCardPresets,
      nepharaCardPresets,
      gorokanCardPresets,
      nerionCardPresets,
      valseiraCardPresets,
      urosCardPresets,
      somniaCardPresets,
      antlerjackCardPresets,
      karkinosCardPresets,
      lilithraCardPresets,
      vexholdCardPresets,
      zafiraCardPresets,
      elkarionCardPresets,
      bristlebackCardPresets,
      noctuaCardPresets,
      lokomarCardPresets,
      aerissaCardPresets,
      petrissCardPresets,
      medusaraCardPresets,
      khimaraCardPresets,
      alarionCardPresets,
      vektisCardPresets,
      prismalCardPresets,
      nixCardPresets,
      borinCardPresets,
      aelianaCardPresets,
      malacharCardPresets,
      ignissaCardPresets,
    ]
  );

  const customForgedCards = useMemo(
    () => createdCardPresets.filter((c) => c.isCustom),
    [createdCardPresets]
  );

  const filteredGalleryOptions = useMemo(() => {
    const q = gallerySearch.trim().toLowerCase();
    if (!q) return ART_PRESET_OPTIONS;
    return ART_PRESET_OPTIONS.filter((opt) => {
      const displayTitle = GALLERY_PORTRAIT_META[opt.key] ?? opt.label;
      return (
        displayTitle.toLowerCase().includes(q) ||
        opt.label.toLowerCase().includes(q) ||
        opt.key.toLowerCase().includes(q)
      );
    });
  }, [gallerySearch]);

  const applyCardToForge = (card: CardData, noticeLabel?: string) => {
    setCardType(card.cardType === 'spell' ? 'spell' : 'unit');
    setSpellSchool(card.spellSchool ?? DEFAULT_FORGE_STATE.spellSchool);
    setSpellTarget(card.spellTarget ?? DEFAULT_FORGE_STATE.spellTarget);
    setSpellEffect(card.spellEffect ?? DEFAULT_FORGE_STATE.spellEffect);
    setSpellScrollConfig(resolveSpellScrollConfig(card.spellScrollConfig));
    if (card.cardType === 'spell' && forgePreviewView === 'field') {
      setForgePreviewView('normal');
    }
    setName(card.name);
    setSubtitle(card.subtitle ?? DEFAULT_FORGE_STATE.subtitle);
    setSubtitleEnabled(Boolean(card.subtitle?.trim()));
    setRarity(card.rarity);
    setSelectedElements(
      card.secondaryElement && card.secondaryElement !== card.element
        ? [card.element, card.secondaryElement]
        : [card.element]
    );
    setClassification(card.classification ?? DEFAULT_FORGE_STATE.classification);
    setNameColor(card.nameColor);
    setClassificationColor(card.classificationColor);
    setEffectText(
      card.cardType === 'spell'
        ? card.effectText?.trim() || 'Slay an enemy unit below 200 Health. Add +2 Power to your pool.'
        : card.effectText || DEFAULT_FORGE_STATE.effectText
    );
    setEffectTextEnabled(card.cardType === 'spell' ? true : Boolean(card.effectText?.trim()));
    setPower(card.power);
    setAttackRange(card.attackRange ?? 'melee');
    setAttack(card.attack);
    setHealth(card.health);
    setAttackIcon(card.attackIcon ?? 'sword');
    setAttackColor(card.attackColor);
    setAttackIconColor(card.attackIconColor);
    setAttackSize(card.attackSize ?? 100);
    setAttackOffsetX(card.attackOffsetX ?? 0);
    setAttackOffsetY(card.attackOffsetY ?? 0);
    setHealthIcon(card.healthIcon ?? 'heart');
    setHealthColor(card.healthColor);
    setHealthIconColor(card.healthIconColor);
    setHealthSize(card.healthSize ?? 100);
    setHealthOffsetX(card.healthOffsetX ?? 0);
    setHealthOffsetY(card.healthOffsetY ?? 0);
    setCardFrame(card.cardFrame ?? 'default');
    setCardStyle(card.cardStyle ?? 'classic');
    setCrestButton(card.crestButton ?? 'default');
    setPowerStyle(card.powerStyle ?? 'default');
    setTypeShape(card.typeShape ?? 'default');
    setTypeWidth(card.typeWidth ?? card.typeScale ?? 100);
    setTypeHeight(card.typeHeight ?? card.typeScale ?? 100);
    setTypeOffsetX(card.typeOffsetX ?? 0);
    setTypeOffsetY(card.typeOffsetY ?? 0);
    setCardWidth(card.cardWidth ?? card.cardScale ?? 100);
    setCardHeight(card.cardHeight ?? card.cardScale ?? 100);
    setArtKey(card.artKey);
    setCustomArtUrl(card.customArtUrl ?? '');
    setArtScale(card.artScale ?? 100);
    setArtPanX(card.artPanX ?? 0);
    setArtPanY(card.artPanY ?? 0);
    setAttackSequence(resolveCardAttackSequenceId(card));
    setAttackSpeed(clampAttackSpeed(card.attackSpeed));
    setAttackSmoothness(clampAttackSmoothness(card.attackSmoothness));
    setSpellAbilitySequence(resolveCardAbilitySequenceId(card));
    setSpellCustomStripUrl(card.customAbilityStripUrl ?? '');
    setSpellCustomFrameCount(card.customAbilityFrameCount ?? 6);
    setSpellImpactEffect(card.spellImpactEffect);
    setSpellCastTrigger(card.spellCastTrigger ?? 'on-cast');
    setSavedCard(null);
    if (noticeLabel) {
      setPresetNotice(`Loaded "${noticeLabel}"`);
    }
  };

  const applyExtractSPlusReference = (customImgUrl?: string) => {
    soundEngine.playCardOverlay();
    setCardType('spell');
    setName('SOUL REAPING');
    setSubtitle('CURSED HARVEST');
    setSubtitleEnabled(true);
    setRarity('EPIC');
    setSelectedElements(['DARK']);
    setClassification('SPELL · NECROMANCY');
    setPower(2);
    setAttack(0);
    setHealth(0);
    setEffectText('Slay an enemy unit below 200 Health. Add +2 Power to your pool.');
    setEffectTextEnabled(true);
    setSpellSchool('NECROMANCY');
    setSpellTarget('enemy-unit');
    setSpellEffect({
      kind: 'slay-below-hp',
      thresholdHp: 200,
      bonusPower: 2,
      value: 200,
    });
    if (customImgUrl) {
      setCustomArtUrl(customImgUrl);
    } else {
      setArtKey('spell-soul-reaping');
      setCustomArtUrl('');
    }
    setSpellAbilitySequence('spell-scroll-unroll');
    setSpellCustomStripUrl('');
    setSpellCustomFrameCount(6);
    setSpellScrollConfig({
      ...DEFAULT_SPELL_SCROLL_CONFIG,
      showClosedTitle: false,
      portraitFrameStyle: 'none',
      portraitBorderPx: 0,
      portraitRadiusPx: 0,
    });
    setPresetNotice(
      customImgUrl
        ? 'Loaded picture into Extract S+ (100% Cloned Chained Scroll)'
        : 'Applied Extract S+ (100% Cloned Chained Scroll + Auto-Fit Portrait)'
    );
    setSavedCard(null);
  };

  const handleExtractSpellSheetUpload = async (imageUrl: string) => {
    setExtractSheetBusy(true);
    try {
      const [frameCutout, stripOut] = await Promise.all([
        extractSpellScrollFrameFromImageUrl(imageUrl, { adaptiveBackground: true }),
        extractSpellScrollStripFromSheetUrl(imageUrl, { adaptiveBackground: true }),
      ]);
      soundEngine.playCardOverlay();
      setCardType('spell');
      setEffectTextEnabled(true);
      setSubtitleEnabled(true);
      setSpellAbilitySequence('custom-movie-ability');
      setSpellCustomStripUrl(stripOut.stripDataUrl);
      setSpellCustomFrameCount(stripOut.frameCount || 6);
      setSpellScrollConfig((prev) => ({
        ...prev,
        portraitFrameStyle: 'none',
        portraitBorderPx: 0,
        portraitRadiusPx: 0,
        portraitWidthPct: Math.max(66, frameCutout.portraitAperturePct.width || 70.5),
        portraitHeightPct: Math.max(68, frameCutout.portraitAperturePct.height || 74.0),
      }));
      setPresetNotice(
        'Extracted 3×2 Scroll Sheet: Auto-fitted Scroll & 6-Frame Cast Animation Strip ready!'
      );
      setSavedCard(null);
    } catch {
      setPresetNotice('Could not extract 3×2 sheet — ensure it is a 3×2 scroll animation sheet.');
    } finally {
      setExtractSheetBusy(false);
    }
  };

  const handleStartNewSpellTemplate = () => {
    soundEngine.playClick();
    onCancelEdit?.();
    setSelectedPresetId('');
    setCardType('spell');
    setSpellSchool('NECROMANCY');
    setSpellTarget('enemy-unit');
    setSpellEffect({
      kind: 'slay-below-hp',
      thresholdHp: 200,
      bonusPower: 2,
      value: 200,
    });
    setSpellScrollConfig({ ...DEFAULT_SPELL_SCROLL_CONFIG });
    setPreviewSpellOpen(false);
    setName('NEW SPELL SCROLL');
    setSubtitle('ARCANE INCANTATION');
    setSubtitleEnabled(true);
    setRarity('RARE');
    setSelectedElements(['DARK']);
    setClassification('SPELL · NECROMANCY');
    setEffectText('Slay an enemy unit below 200 Health. Add +2 Power to your pool.');
    setEffectTextEnabled(true);
    setPower(2);
    setAttack(0);
    setHealth(0);
    setCardWidth(100);
    setCardHeight(100);
    setArtKey('spell-soul-reaping');
    setCustomArtUrl('');
    setArtScale(100);
    setArtPanX(0);
    setArtPanY(0);
    setSpellAbilitySequence('spell-scroll-unroll');
    setSpellCustomStripUrl('');
    setSpellCustomFrameCount(6);
    setSpellImpactEffect('curse');
    setSpellCastTrigger('on-cast');
    setForgePreviewView('normal');
    setSavedCard(null);
    setPresetNotice('Ready to forge a brand-new Spell Scroll.');
  };

  const handleSavePreset = () => {
    soundEngine.playClick();
    const label =
      presetNameInput.trim() ||
      (name.trim() ? name.trim().toUpperCase() : `Preset #${presets.length + 1}`);
    const newPreset: ForgePreset = {
      id: `preset-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: label,
      cardType,
      spellSchool: cardType === 'spell' ? spellSchool : undefined,
      spellTarget: cardType === 'spell' ? spellTarget : undefined,
      spellEffect: cardType === 'spell' ? spellEffect : undefined,
      spellScrollConfig: cardType === 'spell' ? spellScrollConfig : undefined,
      power: clampStatValue(power, 0, 100, 0),
      attack: cardType === 'spell' ? 0 : clampStatValue(attack, 0, 1000, 0),
      health: cardType === 'spell' ? 0 : clampStatValue(health, 1, 1000, 0),
      cardFrame,
      cardStyle,
      crestButton,
      powerStyle,
      typeShape,
      typeWidth,
      typeHeight,
      typeOffsetX,
      typeOffsetY,
      cardWidth,
      cardHeight,
      nameColor,
      classificationColor,
      attackIcon,
      attackColor,
      attackIconColor,
      attackSize,
      attackOffsetX,
      attackOffsetY,
      healthIcon,
      healthColor,
      healthIconColor,
      healthSize,
      healthOffsetX,
      healthOffsetY,
      cardName: name,
      subtitle,
      subtitleEnabled,
      rarity,
      elements: selectedElements,
      classification,
      attackRange,
      effectText,
      effectTextEnabled,
      artKey,
      customArtUrl: customArtUrl || undefined,
      artScale,
      artPanX,
      artPanY,
      createdAt: Date.now(),
    };
    const normNewKey = `${newPreset.cardType ?? 'unit'}::${label.toUpperCase()}::${(name ?? '').trim().toUpperCase()}`;
    const filteredExisting = presets.filter(
      (p) =>
        `${p.cardType ?? 'unit'}::${p.name.trim().toUpperCase()}::${(p.cardName ?? '').trim().toUpperCase()}` !==
        normNewKey
    );
    const next = [newPreset, ...filteredExisting];
    setPresets(next);
    savePersistedForgePresets(next);
    setSelectedPresetId(newPreset.id);
    setPresetNameInput('');
    setPresetNotice(`Saved "${label}"`);
    soundEngine.playCardOverlay();
  };

  const handleApplyPreset = (presetId: string) => {
    if (!presetId) {
      setSelectedPresetId('');
      setPresetNotice(null);
      return;
    }
    setSelectedPresetId(presetId);

    if (presetId.startsWith('card:')) {
      const targetCardId = presetId.slice('card:'.length);
      const cardPreset = [
        ...voltreaverCardPresets,
        ...frostveilCardPresets,
        ...ironcladCardPresets,
        ...emberfangCardPresets,
        ...terrabaneCardPresets,
        ...blightfangCardPresets,
        ...dawnbladeCardPresets,
        ...duskweaverCardPresets,
        ...crimsonhornCardPresets,
        ...tidemirCardPresets,
        ...zephyraCardPresets,
        ...gravehowlCardPresets,
        ...ironvowCardPresets,
        ...pyresoulCardPresets,
        ...drakosCardPresets,
        ...valorisCardPresets,
        ...umbrisCardPresets,
        ...sylphoraCardPresets,
        ...vorgrimCardPresets,
        ...astralonCardPresets,
        ...malakorCardPresets,
        ...nyxarisCardPresets,
        ...thornguardCardPresets,
        ...kryovexCardPresets,
        ...aureliusCardPresets,
        ...voltcaliberCardPresets,
        ...veilwingCardPresets,
        ...cindermawCardPresets,
        ...basaltionCardPresets,
        ...solarionCardPresets,
        ...plaguebornCardPresets,
        ...riftwardenCardPresets,
        ...glaciermawCardPresets,
        ...morgathaCardPresets,
        ...kenjiraCardPresets,
        ...thalassorCardPresets,
        ...vesperionCardPresets,
        ...kairozenCardPresets,
        ...ursarionCardPresets,
        ...ravennaCardPresets,
        ...luminaraCardPresets,
        ...vantaCardPresets,
        ...chelonarCardPresets,
        ...kitsaraCardPresets,
        ...arachneaCardPresets,
        ...celestaraCardPresets,
        ...halvorCardPresets,
        ...sekharaCardPresets,
        ...myceliaCardPresets,
        ...nepharaCardPresets,
        ...gorokanCardPresets,
        ...nerionCardPresets,
        ...valseiraCardPresets,
        ...urosCardPresets,
        ...somniaCardPresets,
        ...antlerjackCardPresets,
        ...karkinosCardPresets,
        ...lilithraCardPresets,
        ...vexholdCardPresets,
        ...zafiraCardPresets,
        ...elkarionCardPresets,
        ...bristlebackCardPresets,
        ...noctuaCardPresets,
        ...lokomarCardPresets,
        ...aerissaCardPresets,
        ...petrissCardPresets,
        ...medusaraCardPresets,
        ...khimaraCardPresets,
        ...alarionCardPresets,
        ...vektisCardPresets,
        ...prismalCardPresets,
        ...nixCardPresets,
        ...borinCardPresets,
        ...aelianaCardPresets,
        ...malacharCardPresets,
        ...ignissaCardPresets,
        ...spellScrollCardPresets,
        ...createdCardPresets,
      ].find((c) => c.id === targetCardId);
      if (!cardPreset) return;
      soundEngine.playClick();
      if (targetCardId.startsWith('card-voltreaver-lvl')) {
        setExtractKitTab('voltreaver');
      } else if (targetCardId.startsWith('card-frostveil-lvl')) {
        setExtractKitTab('frostveil');
      } else if (targetCardId.startsWith('card-emberfang-lvl')) {
        setExtractKitTab('emberfang');
      } else if (targetCardId.startsWith('card-ironclad-lvl')) {
        setExtractKitTab('ironclad');
      } else if (targetCardId.startsWith('card-terrabane-lvl')) {
        setExtractKitTab('terrabane');
      } else if (targetCardId.startsWith('card-blightfang-lvl')) {
        setExtractKitTab('blightfang');
      } else if (targetCardId.startsWith('card-dawnblade-lvl')) {
        setExtractKitTab('dawnblade');
      } else if (targetCardId.startsWith('card-duskweaver-lvl')) {
        setExtractKitTab('duskweaver');
      } else if (targetCardId.startsWith('card-crimsonhorn-lvl')) {
        setExtractKitTab('crimsonhorn');
      } else {
        setExtractKitTab('all');
      }
      onEditCardById?.(cardPreset.id);
      applyCardToForge(cardPreset, cardPreset.name);
      return;
    }

    const found = presets.find((p) => p.id === presetId);
    if (!found) return;
    soundEngine.playClick();
    setCardType(found.cardType === 'spell' ? 'spell' : 'unit');
    if (found.spellSchool !== undefined) setSpellSchool(found.spellSchool);
    if (found.spellTarget !== undefined) setSpellTarget(found.spellTarget);
    if (found.spellEffect !== undefined) setSpellEffect(found.spellEffect);
    setSpellScrollConfig(resolveSpellScrollConfig(found.spellScrollConfig));
    if (found.cardName !== undefined) setName(found.cardName);
    if (found.subtitle !== undefined) setSubtitle(found.subtitle);
    if (found.subtitleEnabled !== undefined) setSubtitleEnabled(found.subtitleEnabled);
    if (found.rarity !== undefined) setRarity(found.rarity);
    if (found.elements && found.elements.length > 0) setSelectedElements(found.elements);
    if (found.classification !== undefined) setClassification(found.classification);
    if (found.attackRange !== undefined) setAttackRange(found.attackRange);
    if (found.effectText !== undefined) setEffectText(found.effectText);
    if (found.effectTextEnabled !== undefined) setEffectTextEnabled(found.effectTextEnabled);
    if (found.artKey !== undefined) setArtKey(found.artKey);
    if (found.customArtUrl !== undefined) setCustomArtUrl(found.customArtUrl);
    if (found.artScale !== undefined) setArtScale(found.artScale);
    if (found.artPanX !== undefined) setArtPanX(found.artPanX);
    if (found.artPanY !== undefined) setArtPanY(found.artPanY);

    setPower(found.power);
    setAttack(found.attack);
    setHealth(found.health);
    setCardFrame(found.cardFrame);
    setCardStyle(found.cardStyle);
    setCrestButton(found.crestButton ?? 'default');
    setPowerStyle(found.powerStyle);
    setTypeShape(found.typeShape);
    setTypeWidth(found.typeWidth);
    setTypeHeight(found.typeHeight);
    setTypeOffsetX(found.typeOffsetX);
    setTypeOffsetY(found.typeOffsetY);
    setCardWidth(found.cardWidth);
    setCardHeight(found.cardHeight);
    setNameColor(found.nameColor);
    setClassificationColor(found.classificationColor);
    setAttackIcon(found.attackIcon ?? DEFAULT_FORGE_STATE.attackIcon);
    setAttackColor(found.attackColor);
    setAttackIconColor(found.attackIconColor);
    setAttackSize(found.attackSize ?? DEFAULT_FORGE_STATE.attackSize);
    setAttackOffsetX(found.attackOffsetX ?? DEFAULT_FORGE_STATE.attackOffsetX);
    setAttackOffsetY(found.attackOffsetY ?? DEFAULT_FORGE_STATE.attackOffsetY);
    setHealthIcon(found.healthIcon ?? DEFAULT_FORGE_STATE.healthIcon);
    setHealthColor(found.healthColor);
    setHealthIconColor(found.healthIconColor);
    setHealthSize(found.healthSize ?? DEFAULT_FORGE_STATE.healthSize);
    setHealthOffsetX(found.healthOffsetX ?? DEFAULT_FORGE_STATE.healthOffsetX);
    setHealthOffsetY(found.healthOffsetY ?? DEFAULT_FORGE_STATE.healthOffsetY);
    setSavedCard(null);
    setPresetNotice(`Loaded "${found.name}"`);
  };

  const handleDeletePreset = (presetId: string) => {
    soundEngine.playClick();
    const target = presets.find((p) => p.id === presetId);
    const next = presets.filter((p) => p.id !== presetId);
    setPresets(next);
    savePersistedForgePresets(next);
    if (target) {
      onDeletePresetToArchive?.(target);
    }
    if (selectedPresetId === presetId) {
      setSelectedPresetId('');
    }
    setPresetNotice(target ? `Moved "${target.name}" to Deleted Stuff` : null);
  };

  const handleResetForge = () => {
    soundEngine.playClick();
    setSelectedPresetId('');
    setPresetNotice(null);
    setCardType(DEFAULT_FORGE_STATE.cardType);
    setSpellSchool(DEFAULT_FORGE_STATE.spellSchool);
    setSpellTarget(DEFAULT_FORGE_STATE.spellTarget);
    setSpellEffect(DEFAULT_FORGE_STATE.spellEffect);
    setSpellScrollConfig({ ...DEFAULT_SPELL_SCROLL_CONFIG });
    setPreviewSpellOpen(false);
    setName(DEFAULT_FORGE_STATE.name);
    setSubtitle(DEFAULT_FORGE_STATE.subtitle);
    setSubtitleEnabled(DEFAULT_FORGE_STATE.subtitleEnabled);
    setRarity(DEFAULT_FORGE_STATE.rarity);
    setSelectedElements(DEFAULT_FORGE_STATE.elements);
    setClassification(DEFAULT_FORGE_STATE.classification);
    setNameColor(DEFAULT_FORGE_STATE.nameColor);
    setClassificationColor(DEFAULT_FORGE_STATE.classificationColor);
    setEffectText(DEFAULT_FORGE_STATE.effectText);
    setEffectTextEnabled(DEFAULT_FORGE_STATE.effectTextEnabled);
    setPower(DEFAULT_FORGE_STATE.power);
    setAttackRange(DEFAULT_FORGE_STATE.attackRange);
    setAttack(DEFAULT_FORGE_STATE.attack);
    setHealth(DEFAULT_FORGE_STATE.health);
    setAttackIcon(DEFAULT_FORGE_STATE.attackIcon);
    setAttackColor(DEFAULT_FORGE_STATE.attackColor);
    setAttackIconColor(DEFAULT_FORGE_STATE.attackIconColor);
    setAttackSize(DEFAULT_FORGE_STATE.attackSize);
    setAttackOffsetX(DEFAULT_FORGE_STATE.attackOffsetX);
    setAttackOffsetY(DEFAULT_FORGE_STATE.attackOffsetY);
    setAttackStyleOpen(false);
    setHealthIcon(DEFAULT_FORGE_STATE.healthIcon);
    setHealthColor(DEFAULT_FORGE_STATE.healthColor);
    setHealthIconColor(DEFAULT_FORGE_STATE.healthIconColor);
    setHealthSize(DEFAULT_FORGE_STATE.healthSize);
    setHealthOffsetX(DEFAULT_FORGE_STATE.healthOffsetX);
    setHealthOffsetY(DEFAULT_FORGE_STATE.healthOffsetY);
    setHealthStyleOpen(false);
    setCardFrame(DEFAULT_FORGE_STATE.cardFrame);
    setCardStyle(DEFAULT_FORGE_STATE.cardStyle);
    setCrestButton(DEFAULT_FORGE_STATE.crestButton);
    setPowerStyle(DEFAULT_FORGE_STATE.powerStyle);
    setTypeShape(DEFAULT_FORGE_STATE.typeShape);
    setTypeWidth(DEFAULT_FORGE_STATE.typeWidth);
    setTypeHeight(DEFAULT_FORGE_STATE.typeHeight);
    setTypeOffsetX(DEFAULT_FORGE_STATE.typeOffsetX);
    setTypeOffsetY(DEFAULT_FORGE_STATE.typeOffsetY);
    setTypeResizeOpen(false);
    setCardWidth(DEFAULT_FORGE_STATE.cardWidth);
    setCardHeight(DEFAULT_FORGE_STATE.cardHeight);
    setArtKey(DEFAULT_FORGE_STATE.artKey);
    setCustomArtUrl(DEFAULT_FORGE_STATE.customArtUrl);
    setArtScale(DEFAULT_FORGE_STATE.artScale);
    setArtPanX(DEFAULT_FORGE_STATE.artPanX);
    setArtPanY(DEFAULT_FORGE_STATE.artPanY);
    setAttackSequence(TERRABANE_XXV_BREAKOUT_ID);
    setAttackSpeed(DEFAULT_CARD_ATTACK_SPEED);
    setAttackSmoothness(DEFAULT_CARD_ATTACK_SMOOTHNESS);
    setSpellAbilitySequence('spell-scroll-unroll');
    setSpellCustomStripUrl('');
    setSpellCustomFrameCount(6);
    setSpellImpactEffect(undefined);
    setSpellCastTrigger('on-cast');
    setKitsOpen(false);
    setGallerySearch('');
    setErrors([]);
    setSavedCard(null);
    setDeckNotice(null);
    clearForgeDraft();
  };

  const activePresetLabel = useMemo(() => {
    if (!selectedPresetId) return null;
    if (selectedPresetId.startsWith('card:')) {
      const targetId = selectedPresetId.slice('card:'.length);
      return (
        [
          ...voltreaverCardPresets,
          ...frostveilCardPresets,
          ...ironcladCardPresets,
          ...emberfangCardPresets,
          ...terrabaneCardPresets,
          ...blightfangCardPresets,
          ...dawnbladeCardPresets,
          ...duskweaverCardPresets,
          ...crimsonhornCardPresets,
          ...tidemirCardPresets,
          ...zephyraCardPresets,
          ...gravehowlCardPresets,
          ...ironvowCardPresets,
          ...pyresoulCardPresets,
          ...drakosCardPresets,
          ...valorisCardPresets,
          ...umbrisCardPresets,
          ...sylphoraCardPresets,
          ...vorgrimCardPresets,
          ...astralonCardPresets,
          ...malakorCardPresets,
          ...nyxarisCardPresets,
          ...thornguardCardPresets,
          ...kryovexCardPresets,
          ...aureliusCardPresets,
          ...voltcaliberCardPresets,
          ...veilwingCardPresets,
          ...cindermawCardPresets,
          ...basaltionCardPresets,
          ...solarionCardPresets,
          ...plaguebornCardPresets,
          ...riftwardenCardPresets,
          ...glaciermawCardPresets,
          ...morgathaCardPresets,
          ...kenjiraCardPresets,
          ...thalassorCardPresets,
          ...vesperionCardPresets,
          ...kairozenCardPresets,
          ...ursarionCardPresets,
          ...ravennaCardPresets,
          ...luminaraCardPresets,
          ...vantaCardPresets,
          ...chelonarCardPresets,
          ...kitsaraCardPresets,
          ...arachneaCardPresets,
          ...celestaraCardPresets,
          ...halvorCardPresets,
          ...sekharaCardPresets,
          ...myceliaCardPresets,
          ...nepharaCardPresets,
          ...gorokanCardPresets,
          ...nerionCardPresets,
          ...valseiraCardPresets,
          ...urosCardPresets,
          ...somniaCardPresets,
          ...antlerjackCardPresets,
          ...karkinosCardPresets,
          ...lilithraCardPresets,
          ...vexholdCardPresets,
          ...zafiraCardPresets,
          ...elkarionCardPresets,
          ...bristlebackCardPresets,
          ...noctuaCardPresets,
          ...lokomarCardPresets,
          ...aerissaCardPresets,
          ...petrissCardPresets,
          ...medusaraCardPresets,
          ...khimaraCardPresets,
          ...alarionCardPresets,
          ...vektisCardPresets,
          ...prismalCardPresets,
          ...nixCardPresets,
          ...borinCardPresets,
          ...aelianaCardPresets,
          ...malacharCardPresets,
          ...ignissaCardPresets,
          ...spellScrollCardPresets,
          ...createdCardPresets,
        ].find((c) => c.id === targetId)?.name ?? null
      );
    }
    return presets.find((p) => p.id === selectedPresetId)?.name ?? null;
  }, [
    selectedPresetId,
    voltreaverCardPresets,
    frostveilCardPresets,
    ironcladCardPresets,
    emberfangCardPresets,
    terrabaneCardPresets,
    blightfangCardPresets,
    dawnbladeCardPresets,
    duskweaverCardPresets,
    crimsonhornCardPresets,
    tidemirCardPresets,
    zephyraCardPresets,
    gravehowlCardPresets,
    ironvowCardPresets,
    pyresoulCardPresets,
    drakosCardPresets,
    valorisCardPresets,
    umbrisCardPresets,
    sylphoraCardPresets,
    vorgrimCardPresets,
    astralonCardPresets,
    malakorCardPresets,
    nyxarisCardPresets,
    thornguardCardPresets,
    kryovexCardPresets,
    aureliusCardPresets,
    voltcaliberCardPresets,
    veilwingCardPresets,
    cindermawCardPresets,
    basaltionCardPresets,
    solarionCardPresets,
    plaguebornCardPresets,
    riftwardenCardPresets,
    glaciermawCardPresets,
    morgathaCardPresets,
    kenjiraCardPresets,
    thalassorCardPresets,
    vesperionCardPresets,
    kairozenCardPresets,
    ursarionCardPresets,
    ravennaCardPresets,
    luminaraCardPresets,
    vantaCardPresets,
    chelonarCardPresets,
    kitsaraCardPresets,
    arachneaCardPresets,
    celestaraCardPresets,
    halvorCardPresets,
    sekharaCardPresets,
    myceliaCardPresets,
    nepharaCardPresets,
    gorokanCardPresets,
    nerionCardPresets,
    valseiraCardPresets,
    urosCardPresets,
    somniaCardPresets,
    antlerjackCardPresets,
    karkinosCardPresets,
    lilithraCardPresets,
    vexholdCardPresets,
    zafiraCardPresets,
    elkarionCardPresets,
    bristlebackCardPresets,
    noctuaCardPresets,
    lokomarCardPresets,
    aerissaCardPresets,
    petrissCardPresets,
    medusaraCardPresets,
    khimaraCardPresets,
    alarionCardPresets,
    vektisCardPresets,
    prismalCardPresets,
    nixCardPresets,
    borinCardPresets,
    aelianaCardPresets,
    malacharCardPresets,
    ignissaCardPresets,
    spellScrollCardPresets,
    createdCardPresets,
    presets,
  ]);

  const totalPresetCount =
    voltreaverCardPresets.length +
    frostveilCardPresets.length +
    ironcladCardPresets.length +
    emberfangCardPresets.length +
    terrabaneCardPresets.length +
    blightfangCardPresets.length +
    dawnbladeCardPresets.length +
    duskweaverCardPresets.length +
    crimsonhornCardPresets.length +
    tidemirCardPresets.length +
    zephyraCardPresets.length +
    gravehowlCardPresets.length +
    ironvowCardPresets.length +
    pyresoulCardPresets.length +
    drakosCardPresets.length +
    valorisCardPresets.length +
    umbrisCardPresets.length +
    sylphoraCardPresets.length +
    vorgrimCardPresets.length +
    astralonCardPresets.length +
    malakorCardPresets.length +
    nyxarisCardPresets.length +
    thornguardCardPresets.length +
    kryovexCardPresets.length +
    aureliusCardPresets.length +
    voltcaliberCardPresets.length +
    veilwingCardPresets.length +
    cindermawCardPresets.length +
    basaltionCardPresets.length +
    solarionCardPresets.length +
    plaguebornCardPresets.length +
    riftwardenCardPresets.length +
    glaciermawCardPresets.length +
    morgathaCardPresets.length +
    kenjiraCardPresets.length +
    thalassorCardPresets.length +
    vesperionCardPresets.length +
    kairozenCardPresets.length +
    ursarionCardPresets.length +
    ravennaCardPresets.length +
    luminaraCardPresets.length +
    vantaCardPresets.length +
    chelonarCardPresets.length +
    kitsaraCardPresets.length +
    arachneaCardPresets.length +
    celestaraCardPresets.length +
    halvorCardPresets.length +
    sekharaCardPresets.length +
    myceliaCardPresets.length +
    nepharaCardPresets.length +
    gorokanCardPresets.length +
    nerionCardPresets.length +
    valseiraCardPresets.length +
    urosCardPresets.length +
    somniaCardPresets.length +
    antlerjackCardPresets.length +
    karkinosCardPresets.length +
    lilithraCardPresets.length +
    vexholdCardPresets.length +
    zafiraCardPresets.length +
    elkarionCardPresets.length +
    bristlebackCardPresets.length +
    noctuaCardPresets.length +
    lokomarCardPresets.length +
    aerissaCardPresets.length +
    petrissCardPresets.length +
    medusaraCardPresets.length +
    khimaraCardPresets.length +
    alarionCardPresets.length +
    vektisCardPresets.length +
    prismalCardPresets.length +
    nixCardPresets.length +
    borinCardPresets.length +
    aelianaCardPresets.length +
    malacharCardPresets.length +
    ignissaCardPresets.length +
    spellScrollCardPresets.length +
    createdCardPresets.length +
    presets.length;

  const shortClassLabel = classification.split('/')[0]?.trim() || classification;

  return (
    <div className="space-y-5">
      {/* Top Studio Banner */}
      <div className="rounded-xl border border-[#5b472f] bg-gradient-to-b from-[#1a1511] to-[#110f0d] px-5 py-4 shadow-[0_10px_28px_rgba(0,0,0,0.65)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f5d28c]">
            {editingCard ? `CARD FORGE - MODIFYING ${editingCard.name}` : 'CARD FORGE - CREATE NEW LEGEND'}
          </h2>
          <p className="text-xs sm:text-sm text-[#c8b99f] mt-0.5">
            {editingCard
              ? 'Update this card’s metadata, stats, frame, style, or portrait — changes persist locally and sync to cloud automatically.'
              : 'Forge custom units or Mix Extract X kits — forged cards & presets persist locally and sync across PCs.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#b8aa93]">
          <span className="px-2.5 py-1 rounded border border-[#5b472f] bg-[#16120f] font-display tracking-wider text-amber-200">
            FRAME: {activeFrameSpec.label}
          </span>
          <span className="px-2.5 py-1 rounded border border-[#5b472f] bg-[#16120f] font-display tracking-wider text-sky-200">
            STYLE:{' '}
            {CARD_STYLE_OPTIONS.find((s) => s.id === cardStyle)?.label ?? 'UNCLASSIC BASIC'}
          </span>
          {editingCard && onCancelEdit && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onCancelEdit();
                handleResetForge();
              }}
              className="btn-bronze-stone px-3 py-1 rounded font-display text-[11px] font-bold tracking-wider text-amber-100 cursor-pointer flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" />
              NEW CARD
            </button>
          )}
        </div>
      </div>

      {/* Manage Monsters & Spells Parity Browser */}
      {(() => {
        const libraryPool = allCards && allCards.length > 0 ? allCards : SEED_CARDS;
        const spellCount = libraryPool.filter((c) => c.cardType === 'spell').length;
        const monsterCount = libraryPool.length - spellCount;
        const q = manageSearch.trim().toLowerCase();
        const filteredPool = libraryPool
          .filter((c) => {
            if (manageCategory === 'spell' && c.cardType !== 'spell') return false;
            if (manageCategory === 'unit' && c.cardType === 'spell') return false;
            if (
              q &&
              !`${c.name} ${c.spellSchool ?? ''} ${c.classification ?? ''} ${c.element}`
                .toLowerCase()
                .includes(q)
            ) {
              return false;
            }
            return true;
          })
          .sort((a, b) => {
            if (manageCategory === 'all') {
              if ((a.cardType === 'spell') !== (b.cardType === 'spell')) {
                return a.cardType === 'spell' ? -1 : 1;
              }
            }
            return Number(Boolean(b.isCustom)) - Number(Boolean(a.isCustom));
          });
        const visibleCards = q ? filteredPool.slice(0, 48) : filteredPool.slice(0, 32);

        return (
          <div className="rounded-xl border border-emerald-500/35 bg-gradient-to-b from-[#121614] to-[#0c0e0d] px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.55)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-display text-xs font-bold tracking-wider text-amber-200 mr-1">
                  MANAGE CARDS &amp; SPELLS
                </span>
                {(
                  [
                    { id: 'all', label: `ALL (${libraryPool.length})` },
                    { id: 'unit', label: `MONSTERS (${monsterCount})` },
                    { id: 'spell', label: `SPELLS (${spellCount})` },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setManageCategory(cat.id);
                      setManageOpen(true);
                    }}
                    className={`px-2.5 py-1 rounded border font-display text-[10px] font-bold tracking-wider cursor-pointer transition-all ${
                      manageCategory === cat.id
                        ? cat.id === 'spell'
                          ? 'border-emerald-400 bg-emerald-950/85 text-emerald-100 shadow-[0_0_10px_rgba(16,185,129,0.28)]'
                          : 'border-amber-400 bg-[#3a2a16] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.24)]'
                        : 'border-[#4a3a27] bg-[#141210] text-[#b9a88e] hover:border-amber-400/70'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleStartNewSpellTemplate}
                  className="px-2.5 py-1 rounded border border-emerald-400/65 bg-emerald-950/75 hover:bg-emerald-900/80 font-display text-[10px] font-bold tracking-wider text-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Scroll className="w-3 h-3 text-emerald-300" />
                  + NEW SPELL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCancelEdit?.();
                    handleResetForge();
                  }}
                  className="px-2.5 py-1 rounded border border-amber-500/60 bg-[#2d2114] hover:border-amber-300 font-display text-[10px] font-bold tracking-wider text-amber-100 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-amber-300" />
                  + NEW MONSTER
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setManageOpen((v) => !v);
                  }}
                  className="btn-bronze-stone px-2.5 py-1 rounded font-display text-[10px] font-bold tracking-wider text-[#d8c7ab] inline-flex items-center gap-1 cursor-pointer"
                >
                  <ChevronDown
                    className={`w-3 h-3 transition-transform ${manageOpen ? 'rotate-180' : ''}`}
                  />
                  {manageOpen ? 'HIDE LIST' : 'SHOW LIST'}
                </button>
              </div>
            </div>

            {manageOpen && (
              <div className="space-y-2 pt-1 border-t border-white/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 min-w-[200px] max-w-sm">
                    <Search className="w-3.5 h-3.5 text-[#9b8c76] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={manageSearch}
                      onChange={(e) => setManageSearch(e.target.value)}
                      placeholder={
                        manageCategory === 'spell'
                          ? 'Filter spells by name or school...'
                          : 'Filter monsters & spells by name...'
                      }
                      className="w-full rounded-md border border-[#4a3a27] bg-[#0b0e0d] pl-8 pr-7 py-1 text-[11px] text-[#f5ebd6] placeholder:text-[#6e614e] focus:outline-none focus:border-emerald-400"
                    />
                    {manageSearch && (
                      <button
                        type="button"
                        onClick={() => setManageSearch('')}
                        className="absolute right-2 top-1/2 -translate-y-1/2 text-[#9b8c76] hover:text-amber-200 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <span className="text-[10px] text-[#9cb0a6]">
                    Showing {visibleCards.length} of {filteredPool.length} · Click Edit to update directly or Clone to create a copy
                  </span>
                </div>

                {visibleCards.length === 0 ? (
                  <div className="text-[11px] text-[#9b8c76] py-2">
                    No matching cards found. Click &ldquo;+ NEW SPELL&rdquo; or &ldquo;+ NEW MONSTER&rdquo; above to create one.
                  </div>
                ) : (
                  <div className="flex gap-2 overflow-x-auto pb-1.5">
                    {visibleCards.map((c) => {
                      const isSpell = c.cardType === 'spell';
                      const isEditingThis = editingCard?.id === c.id;
                      return (
                        <div
                          key={c.id}
                          className={`shrink-0 w-[210px] rounded-lg border p-2 flex flex-col gap-1.5 transition-all ${
                            isEditingThis
                              ? isSpell
                                ? 'border-emerald-400 bg-emerald-950/60 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                                : 'border-amber-400 bg-[#2d2215] shadow-[0_0_12px_rgba(251,191,36,0.28)]'
                              : isSpell
                                ? 'border-emerald-500/35 bg-[#0f1916] hover:border-emerald-400/75'
                                : 'border-[#4a3a27] bg-[#14110e] hover:border-amber-400/60'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-10 h-10 rounded border border-white/15 overflow-hidden bg-black shrink-0">
                              <FantasyArt
                                artKey={c.artKey}
                                customArtUrl={c.customArtUrl}
                                cachedArtMap={cachedArtMap}
                                alt={c.name}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1">
                                <span
                                  className={`px-1 py-0.2 rounded text-[7.5px] font-display font-bold uppercase ${
                                    isSpell
                                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40'
                                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                                  }`}
                                >
                                  {isSpell ? 'SPELL' : 'UNIT'}
                                </span>
                                <span className="text-[9px] font-mono-nums text-[#cbb89a]">
                                  P{formatStatDisplay(c.power)}
                                  {!isSpell ? ` · ${formatStatDisplay(c.attack)}/${formatStatDisplay(c.health)}` : ''}
                                </span>
                              </div>
                              <div className="font-display text-[10.5px] font-bold text-[#f5ebd6] truncate mt-0.5">
                                {c.name}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                soundEngine.playClick();
                                onEditCardById?.(c.id);
                                applyCardToForge(c, c.name);
                              }}
                              className="flex-1 py-1 rounded border border-amber-400/50 bg-[#2b2013] hover:border-amber-300 text-[9px] font-display font-bold text-amber-100 inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-2.5 h-2.5" />
                              EDIT
                            </button>
                            <button
                              type="button"
                              title="Clone into a new copy"
                              onClick={() => {
                                soundEngine.playClick();
                                onCancelEdit?.();
                                applyCardToForge(
                                  {
                                    ...c,
                                    name: `${c.name} COPY`,
                                  },
                                  `${c.name} (Copy)`
                                );
                              }}
                              className="px-2 py-1 rounded border border-sky-400/45 bg-sky-950/50 hover:border-sky-300 text-[9px] font-display font-bold text-sky-100 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="w-2.5 h-2.5" />
                            </button>
                            {onDeleteCard && (
                              <button
                                type="button"
                                title={`Delete ${c.name}`}
                                onClick={() => {
                                  soundEngine.playClick();
                                  if (editingCard?.id === c.id) {
                                    onCancelEdit?.();
                                  }
                                  onDeleteCard(c.id);
                                }}
                                className="px-2 py-1 rounded border border-rose-500/50 bg-rose-950/55 hover:bg-rose-900/75 text-[9px] font-display font-bold text-rose-200 inline-flex items-center cursor-pointer"
                              >
                                <Trash2 className="w-2.5 h-2.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* Extract X kit parts — hidden by default, opened on demand via SHOW KIT PARTS */}
      <div className="rounded-xl border border-[#5b472f] bg-gradient-to-b from-[#171411] to-[#0f0e0c] px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.55)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display text-xs font-bold tracking-wider text-sky-200">
                THE EXTRACT X · KIT PARTS
                {activePresetLabel ? ` (${activePresetLabel})` : ''}
              </span>
              <span className="text-[11px] text-[#a89a82]">
                Mix &amp; match any extracted frame, button, power seal, style, emblem, or art
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'terrabane', label: 'TERRABANE KIT' },
                  { id: 'blightfang', label: 'BLIGHTFANG KIT' },
                  { id: 'dawnblade', label: 'DAWNBLADE KIT' },
                  { id: 'duskweaver', label: 'DUSKWEAVER KIT' },
                  { id: 'crimsonhorn', label: 'CRIMSONHORN KIT' },
                  { id: 'voltreaver', label: 'VOLTREAVER KIT' },
                  { id: 'frostveil', label: 'FROSTVEIL KIT' },
                  { id: 'emberfang', label: 'EMBERFANG KIT' },
                  { id: 'ironclad', label: 'IRONCLAD KIT' },
                  { id: 'all', label: 'ALL KITS' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setExtractKitTab(tab.id);
                    setKitsOpen(true);
                  }}
                  className={`px-2.5 py-1 rounded border font-display text-[10px] font-bold tracking-wider cursor-pointer transition-colors ${
                    extractKitTab === tab.id
                      ? 'border-amber-400 bg-[#3a2a16] text-amber-100'
                      : 'border-[#4a3a27] bg-[#12100e] text-[#b9a88e] hover:border-amber-400/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}

              <button
                type="button"
                aria-expanded={kitsOpen}
                aria-controls="forge-kit-parts-body"
                onClick={() => {
                  soundEngine.playClick();
                  setKitsOpen((v) => !v);
                }}
                className="btn-bronze-stone px-2.5 py-1 rounded font-display text-[10px] font-bold tracking-wider text-amber-100 cursor-pointer inline-flex items-center gap-1"
              >
                <ChevronDown
                  className={`w-3 h-3 transition-transform ${kitsOpen ? 'rotate-180' : ''}`}
                />
                {kitsOpen ? 'HIDE KIT PARTS' : 'SHOW KIT PARTS'}
              </button>
            </div>
          </div>

          {kitsOpen && (
            <div id="forge-kit-parts-body" className="space-y-2.5">
          {(extractKitTab === 'voltreaver' || extractKitTab === 'all') && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
                {/* 6 Voltreaver Evolution Frames */}
                <div className="rounded-lg border border-[#3a426e] bg-[#0f111c] p-2">
                  <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-indigo-200/90 mb-1.5">
                    VOLTREAVER FRAMES (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {VOLTREAVER_COLLECTION_FRAMES.map((item) => {
                      const active = cardFrame === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setCardFrame(item.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                            active
                              ? 'border-sky-400 bg-[#1a2240] shadow-[0_0_10px_rgba(99,102,241,0.38)]'
                              : 'border-[#2c3256] bg-[#0b0d17] hover:border-sky-400/70'
                          }`}
                        >
                          <FrameShapeSwatch frameId={item.id} />
                          <span className="text-[8px] font-display font-bold tracking-wider text-indigo-100 truncate w-full text-center">
                            {item.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Voltreaver Center Crest Buttons */}
                <div className="rounded-lg border border-[#3a426e] bg-[#0f111c] p-2">
                  <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-indigo-200/90 mb-1.5">
                    VOLTREAVER CREST BUTTONS (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {VOLTREAVER_COLLECTION_BUTTONS.map((btn) => {
                      const active = crestButton === btn.id;
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          title={btn.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setCrestButton(btn.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                            active
                              ? 'border-sky-400 bg-[#1a2240] shadow-[0_0_10px_rgba(99,102,241,0.38)]'
                              : 'border-[#2c3256] bg-[#0b0d17] hover:border-sky-400/70'
                          }`}
                        >
                          <div className="h-[26px] flex items-center justify-center">
                            <CrestButtonEmblem crestButton={btn.id} rarity={rarity} sizePx={22} />
                          </div>
                          <span className="text-[8px] font-display font-bold tracking-wider text-indigo-100 truncate w-full text-center">
                            {btn.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Voltreaver Sculpted Power Badges */}
                <div className="rounded-lg border border-[#3a426e] bg-[#0f111c] p-2">
                  <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-indigo-200/90 mb-1.5">
                    VOLTREAVER POWER SEALS (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {VOLTREAVER_COLLECTION_POWERS.map((pw) => {
                      const active = powerStyle === pw.id;
                      return (
                        <button
                          key={pw.id}
                          type="button"
                          title={pw.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setPowerStyle(pw.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                            active
                              ? 'border-sky-400 bg-[#1a2240] shadow-[0_0_10px_rgba(99,102,241,0.38)]'
                              : 'border-[#2c3256] bg-[#0b0d17] hover:border-sky-400/70'
                          }`}
                        >
                          <div className="h-[26px] flex items-center justify-center">
                            <PowerBadgeVisual
                              powerStyle={pw.id}
                              value={power}
                              sizePx={22}
                              valueSizePx={10}
                            />
                          </div>
                          <span className="text-[8px] font-display font-bold tracking-wider text-indigo-100 truncate w-full text-center">
                            {pw.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Voltreaver Style, Storm Coil & 4 Extracted Evolution Portraits */}
                <div className="rounded-lg border border-[#3a426e] bg-[#0f111c] p-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[9.5px] font-display font-bold tracking-[0.12em] text-indigo-200/90">
                      STORM STYLE, COIL &amp; ART
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setShowExtractSheetRef((v) => (v === 'voltreaver' ? null : 'voltreaver'));
                      }}
                      className="text-[9px] font-display font-bold tracking-wider text-sky-300 hover:text-sky-100 underline cursor-pointer"
                    >
                      {showExtractSheetRef === 'voltreaver' ? 'HIDE SOURCE PIC' : 'VIEW SOURCE PIC'}
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCardStyle('voltreaver-storm');
                        setSavedCard(null);
                      }}
                      className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                        cardStyle === 'voltreaver-storm'
                          ? 'border-sky-400 bg-[#1a2240] text-indigo-100'
                          : 'border-[#2c3256] bg-[#0b0d17] text-slate-300 hover:border-sky-400/70'
                      }`}
                    >
                      <span className="w-5 h-5 rounded border border-sky-400 bg-gradient-to-b from-[#23253b] to-[#111320]" />
                      <span className="text-[7px] font-display font-bold tracking-wider text-center leading-tight">
                        STORM
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeShape('storm-coil');
                        setSelectedElements(['LIGHTNING', 'DARK']);
                        setClassification('STORM KNIGHT');
                        setSavedCard(null);
                      }}
                      className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                        typeShape === 'storm-coil'
                          ? 'border-sky-400 bg-[#1a2240] text-indigo-100'
                          : 'border-[#2c3256] bg-[#0b0d17] text-slate-300 hover:border-sky-400/70'
                      }`}
                    >
                      <ElementEmblem element="LIGHTNING" shape="storm-coil" sizePx={20} />
                      <span className="text-[7px] font-display font-bold tracking-wider text-center leading-tight">
                        COIL
                      </span>
                    </button>

                    {(
                      [
                        { key: 'voltreaver-squire', label: 'SQRE' },
                        { key: 'voltreaver-striker', label: 'STRK' },
                        { key: 'voltreaver-archon', label: 'ARCH' },
                        { key: 'voltreaver-sovereign', label: 'SOVR' },
                      ] as const
                    ).map((artOpt) => (
                      <button
                        key={artOpt.key}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setCustomArtUrl('');
                          setArtKey(artOpt.key);
                          setSavedCard(null);
                        }}
                        className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                          !customArtUrl && artKey === artOpt.key
                            ? 'border-sky-400 bg-[#1a2240] text-indigo-100'
                            : 'border-[#2c3256] bg-[#0b0d17] text-slate-300 hover:border-sky-400/70'
                        }`}
                      >
                        <div className="w-6 h-5 rounded overflow-hidden border border-sky-500/70 bg-[#0b0d12]">
                          <FantasyArt
                            artKey={artOpt.key}
                            cachedArtMap={cachedArtMap}
                            alt={artOpt.label}
                          />
                        </div>
                        <span className="text-[7px] font-display font-bold tracking-wider text-center leading-tight">
                          {artOpt.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {showExtractSheetRef === 'voltreaver' && (
                <div className="rounded-lg border border-indigo-500/50 bg-[#0d101c] p-2.5 flex flex-col sm:flex-row items-center gap-3">
                  <img
                    src={BUNDLED_ART_URLS.voltreaverExtractSheet}
                    alt="Voltreaver Extract X Evolution Reference Sheet"
                    referrerPolicy="no-referrer"
                    className="w-full sm:w-72 rounded border border-[#3a426e] object-cover shadow-lg"
                  />
                  <div className="space-y-1 text-[11px] text-slate-300">
                    <div className="font-display font-bold text-indigo-200 tracking-wider">
                      VOLTREAVER EXTRACT X · SOURCE EVOLUTION SHEET
                    </div>
                    <p className="text-[#b0b8d4] leading-relaxed">
                      Generated storm-knight concept sheet used to extract 4 progressive portraits, 6 lightning-forged frames (LVL 1–6), 6 storm crest buttons, 6 sculpted capacitor/maelstrom power seals, and the Storm Slate card style aligned to the average monster progression.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {(extractKitTab === 'frostveil' || extractKitTab === 'all') && (
            <div className="space-y-2">
              <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
                {/* 6 Frostveil Evolution Frames */}
                <div className="rounded-lg border border-[#334b66] bg-[#0e131b] p-2">
                  <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-sky-200/90 mb-1.5">
                    FROSTVEIL FRAMES (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {FROSTVEIL_COLLECTION_FRAMES.map((item) => {
                      const active = cardFrame === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setCardFrame(item.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                            active
                              ? 'border-sky-400 bg-[#17283b] shadow-[0_0_10px_rgba(56,189,248,0.35)]'
                              : 'border-[#293c52] bg-[#0a0f16] hover:border-sky-400/70'
                          }`}
                        >
                          <FrameShapeSwatch frameId={item.id} />
                          <span className="text-[8px] font-display font-bold tracking-wider text-sky-100 truncate w-full text-center">
                            {item.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Frostveil Center Crest Buttons */}
                <div className="rounded-lg border border-[#334b66] bg-[#0e131b] p-2">
                  <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-sky-200/90 mb-1.5">
                    FROSTVEIL CREST BUTTONS (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {FROSTVEIL_COLLECTION_BUTTONS.map((btn) => {
                      const active = crestButton === btn.id;
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          title={btn.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setCrestButton(btn.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                            active
                              ? 'border-sky-400 bg-[#17283b] shadow-[0_0_10px_rgba(56,189,248,0.35)]'
                              : 'border-[#293c52] bg-[#0a0f16] hover:border-sky-400/70'
                          }`}
                        >
                          <div className="h-[26px] flex items-center justify-center">
                            <CrestButtonEmblem crestButton={btn.id} rarity={rarity} sizePx={22} />
                          </div>
                          <span className="text-[8px] font-display font-bold tracking-wider text-sky-100 truncate w-full text-center">
                            {btn.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Frostveil Sculpted Power Badges */}
                <div className="rounded-lg border border-[#334b66] bg-[#0e131b] p-2">
                  <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-sky-200/90 mb-1.5">
                    FROSTVEIL POWER SEALS (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {FROSTVEIL_COLLECTION_POWERS.map((pw) => {
                      const active = powerStyle === pw.id;
                      return (
                        <button
                          key={pw.id}
                          type="button"
                          title={pw.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setPowerStyle(pw.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                            active
                              ? 'border-sky-400 bg-[#17283b] shadow-[0_0_10px_rgba(56,189,248,0.35)]'
                              : 'border-[#293c52] bg-[#0a0f16] hover:border-sky-400/70'
                          }`}
                        >
                          <div className="h-[26px] flex items-center justify-center">
                            <PowerBadgeVisual
                              powerStyle={pw.id}
                              value={power}
                              sizePx={22}
                              valueSizePx={10}
                            />
                          </div>
                          <span className="text-[8px] font-display font-bold tracking-wider text-sky-100 truncate w-full text-center">
                            {pw.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Frostveil Style, Crystal Medallion & 4 Extracted Evolution Portraits */}
                <div className="rounded-lg border border-[#334b66] bg-[#0e131b] p-2">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-[9.5px] font-display font-bold tracking-[0.12em] text-sky-200/90">
                      FROST STYLE, CRYSTAL &amp; ART
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setShowExtractSheetRef((v) => (v === 'frostveil' ? null : 'frostveil'));
                      }}
                      className="text-[9px] font-display font-bold tracking-wider text-sky-300 hover:text-sky-100 underline cursor-pointer"
                    >
                      {showExtractSheetRef === 'frostveil' ? 'HIDE SOURCE PIC' : 'VIEW SOURCE PIC'}
                    </button>
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCardStyle('frostveil-glacial');
                        setSavedCard(null);
                      }}
                      className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                        cardStyle === 'frostveil-glacial'
                          ? 'border-sky-400 bg-[#17283b] text-sky-100'
                          : 'border-[#293c52] bg-[#0a0f16] text-slate-300 hover:border-sky-400/70'
                      }`}
                    >
                      <span className="w-5 h-5 rounded border border-sky-400 bg-gradient-to-b from-[#1b2432] to-[#0d121b]" />
                      <span className="text-[7px] font-display font-bold tracking-wider text-center leading-tight">
                        GLACIAL
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeShape('frost-crystal');
                        setSelectedElements(['FROST', 'LIGHTNING']);
                        setClassification('FROST KNIGHT');
                        setSavedCard(null);
                      }}
                      className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                        typeShape === 'frost-crystal'
                          ? 'border-sky-400 bg-[#17283b] text-sky-100'
                          : 'border-[#293c52] bg-[#0a0f16] text-slate-300 hover:border-sky-400/70'
                      }`}
                    >
                      <ElementEmblem element="FROST" shape="frost-crystal" sizePx={20} />
                      <span className="text-[7px] font-display font-bold tracking-wider text-center leading-tight">
                        CRYSTAL
                      </span>
                    </button>

                    {(
                      [
                        { key: 'frostveil-initiate', label: 'INIT' },
                        { key: 'frostveil-warden', label: 'WARD' },
                        { key: 'frostveil-archon', label: 'ARCH' },
                        { key: 'frostveil-sovereign', label: 'SOVR' },
                      ] as const
                    ).map((artOpt) => (
                      <button
                        key={artOpt.key}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setCustomArtUrl('');
                          setArtKey(artOpt.key);
                          setSavedCard(null);
                        }}
                        className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                          !customArtUrl && artKey === artOpt.key
                            ? 'border-sky-400 bg-[#17283b] text-sky-100'
                            : 'border-[#293c52] bg-[#0a0f16] text-slate-300 hover:border-sky-400/70'
                        }`}
                      >
                        <div className="w-6 h-5 rounded overflow-hidden border border-sky-500/70 bg-[#0b0d12]">
                          <FantasyArt
                            artKey={artOpt.key}
                            cachedArtMap={cachedArtMap}
                            alt={artOpt.label}
                          />
                        </div>
                        <span className="text-[7px] font-display font-bold tracking-wider text-center leading-tight">
                          {artOpt.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {showExtractSheetRef === 'frostveil' && (
                <div className="rounded-lg border border-sky-500/50 bg-[#0b1018] p-2.5 flex flex-col sm:flex-row items-center gap-3">
                  <img
                    src={BUNDLED_ART_URLS.frostveilExtractSheet}
                    alt="Frostveil Extract X Evolution Reference Sheet"
                    referrerPolicy="no-referrer"
                    className="w-full sm:w-72 rounded border border-[#334b66] object-cover shadow-lg"
                  />
                  <div className="space-y-1 text-[11px] text-slate-300">
                    <div className="font-display font-bold text-sky-200 tracking-wider">
                      FROSTVEIL EXTRACT X · SOURCE EVOLUTION SHEET
                    </div>
                    <p className="text-[#a8b9cc] leading-relaxed">
                      Generated concept artwork used to extract 4 progressive portraits, 6 crystalline frames (LVL 1–6), 6 winged crest buttons, 6 sculpted power seals, and the Glacial card style with escalating stats.
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {(extractKitTab === 'ironclad' || extractKitTab === 'all') && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-2.5">
              {/* 6 Ironclad Evolution Frames */}
              <div className="rounded-lg border border-[#3e3224] bg-[#12100e] p-2">
                <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-[#b9a88e] mb-1.5">
                  IRONCLAD FRAMES (LVL 1 – 6)
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {EVO_COLLECTION_FRAMES.map((item) => {
                    const active = cardFrame === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.title}
                        aria-pressed={active}
                        onClick={() => {
                          soundEngine.playClick();
                          setCardFrame(item.id);
                          setSavedCard(null);
                        }}
                        className={`rounded border p-1 flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                          active
                            ? 'border-amber-400 bg-[#2c2115] shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                            : 'border-[#382d20] bg-[#0e0c0b] hover:border-amber-400/70'
                        }`}
                      >
                        <FrameShapeSwatch frameId={item.id} />
                        <span className="text-[8px] font-display font-bold tracking-wider text-[#e5d6bd] truncate w-full text-center">
                          {item.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6 Ironclad Sculpted Crest Buttons */}
              <div className="rounded-lg border border-[#3e3224] bg-[#12100e] p-2">
                <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-[#b9a88e] mb-1.5">
                  IRONCLAD CREST BUTTONS (LVL 1 – 6)
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {EVO_COLLECTION_BUTTONS.map((btn) => {
                    const active = crestButton === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        title={btn.title}
                        aria-pressed={active}
                        onClick={() => {
                          soundEngine.playClick();
                          setCrestButton(btn.id);
                          setSavedCard(null);
                        }}
                        className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                          active
                            ? 'border-amber-400 bg-[#2c2115] shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                            : 'border-[#382d20] bg-[#0e0c0b] hover:border-amber-400/70'
                        }`}
                      >
                        <div className="h-[26px] flex items-center justify-center">
                          <CrestButtonEmblem crestButton={btn.id} rarity={rarity} sizePx={22} />
                        </div>
                        <span className="text-[8px] font-display font-bold tracking-wider text-[#e5d6bd] truncate w-full text-center">
                          {btn.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Ironclad Style, Orb, Emblem & Warrior Portrait Parts */}
              <div className="rounded-lg border border-[#3e3224] bg-[#12100e] p-2">
                <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-[#b9a88e] mb-1.5">
                  IRONCLAD STYLE, ORB, HELM &amp; ART
                </div>
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setCardStyle('ironclad-steel');
                      setSavedCard(null);
                    }}
                    className={`rounded border px-1.5 py-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      cardStyle === 'ironclad-steel'
                        ? 'border-amber-400 bg-[#2c2115] text-amber-100'
                        : 'border-[#382d20] bg-[#0e0c0b] text-[#cbb89a] hover:border-amber-400/70'
                    }`}
                  >
                    <span className="w-5 h-5 rounded border border-slate-400 bg-gradient-to-b from-[#232b38] to-[#0f131b]" />
                    <span className="text-[8px] font-display font-bold tracking-wider text-center leading-tight">
                      STEEL STYLE
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setPowerStyle('ironclad-sapphire');
                      setSavedCard(null);
                    }}
                    className={`rounded border px-1.5 py-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      powerStyle === 'ironclad-sapphire'
                        ? 'border-amber-400 bg-[#2c2115] text-amber-100'
                        : 'border-[#382d20] bg-[#0e0c0b] text-[#cbb89a] hover:border-amber-400/70'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full border border-sky-200"
                      style={{
                        background:
                          'radial-gradient(circle at 35% 28%, #60a5fa 0%, #1d4ed8 42%, #0a1438 100%)',
                      }}
                    />
                    <span className="text-[8px] font-display font-bold tracking-wider text-center leading-tight">
                      SAPPHIRE ORB
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setTypeShape('warrior-helm');
                      setClassification('WARRIOR');
                      setSavedCard(null);
                    }}
                    className={`rounded border px-1.5 py-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      typeShape === 'warrior-helm'
                        ? 'border-amber-400 bg-[#2c2115] text-amber-100'
                        : 'border-[#382d20] bg-[#0e0c0b] text-[#cbb89a] hover:border-amber-400/70'
                    }`}
                  >
                    <ElementEmblem element="DARK" shape="warrior-helm" sizePx={20} />
                    <span className="text-[8px] font-display font-bold tracking-wider text-center leading-tight">
                      WARRIOR HELM
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setCustomArtUrl('');
                      setArtKey('ironclad-warrior');
                      setSavedCard(null);
                    }}
                    className={`rounded border px-1.5 py-2 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      !customArtUrl && artKey === 'ironclad-warrior'
                        ? 'border-amber-400 bg-[#2c2115] text-amber-100'
                        : 'border-[#382d20] bg-[#0e0c0b] text-[#cbb89a] hover:border-amber-400/70'
                    }`}
                  >
                    <div className="w-6 h-5 rounded overflow-hidden border border-slate-500 bg-[#0b0d12]">
                      <FantasyArt
                        artKey="ironclad-warrior"
                        cachedArtMap={cachedArtMap}
                        alt="Ironclad portrait swatch"
                      />
                    </div>
                    <span className="text-[8px] font-display font-bold tracking-wider text-center leading-tight">
                      IRONCLAD ART
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {(extractKitTab === 'emberfang' || extractKitTab === 'all') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
              {/* 6 Emberfang Evolution Frames */}
              <div className="rounded-lg border border-[#4a3525] bg-[#12100e] p-2">
                <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-amber-200/90 mb-1.5">
                  EMBERFANG FRAMES (LVL 1 – 6)
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {EMBER_COLLECTION_FRAMES.map((item) => {
                    const active = cardFrame === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.title}
                        aria-pressed={active}
                        onClick={() => {
                          soundEngine.playClick();
                          setCardFrame(item.id);
                          setSavedCard(null);
                        }}
                        className={`rounded border p-1 flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                          active
                            ? 'border-amber-400 bg-[#2c2115] shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                            : 'border-[#382d20] bg-[#0e0c0b] hover:border-amber-400/70'
                        }`}
                      >
                        <FrameShapeSwatch frameId={item.id} />
                        <span className="text-[8px] font-display font-bold tracking-wider text-[#e5d6bd] truncate w-full text-center">
                          {item.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6 Emberfang Center Crest Buttons */}
              <div className="rounded-lg border border-[#4a3525] bg-[#12100e] p-2">
                <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-amber-200/90 mb-1.5">
                  EMBERFANG CREST BUTTONS (LVL 1 – 6)
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {EMBER_COLLECTION_BUTTONS.map((btn) => {
                    const active = crestButton === btn.id;
                    return (
                      <button
                        key={btn.id}
                        type="button"
                        title={btn.title}
                        aria-pressed={active}
                        onClick={() => {
                          soundEngine.playClick();
                          setCrestButton(btn.id);
                          setSavedCard(null);
                        }}
                        className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                          active
                            ? 'border-amber-400 bg-[#2c2115] shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                            : 'border-[#382d20] bg-[#0e0c0b] hover:border-amber-400/70'
                        }`}
                      >
                        <div className="h-[26px] flex items-center justify-center">
                          <CrestButtonEmblem crestButton={btn.id} rarity={rarity} sizePx={22} />
                        </div>
                        <span className="text-[8px] font-display font-bold tracking-wider text-[#e5d6bd] truncate w-full text-center">
                          {btn.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 6 Emberfang Sculpted Power Badges */}
              <div className="rounded-lg border border-[#4a3525] bg-[#12100e] p-2">
                <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-amber-200/90 mb-1.5">
                  EMBERFANG POWER SEALS (LVL 1 – 6)
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {EMBER_COLLECTION_POWERS.map((pw) => {
                    const active = powerStyle === pw.id;
                    return (
                      <button
                        key={pw.id}
                        type="button"
                        title={pw.title}
                        aria-pressed={active}
                        onClick={() => {
                          soundEngine.playClick();
                          setPowerStyle(pw.id);
                          setSavedCard(null);
                        }}
                        className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                          active
                            ? 'border-amber-400 bg-[#2c2115] shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                            : 'border-[#382d20] bg-[#0e0c0b] hover:border-amber-400/70'
                        }`}
                      >
                        <div className="h-[26px] flex items-center justify-center">
                          <PowerBadgeVisual
                            powerStyle={pw.id}
                            value={power}
                            sizePx={22}
                            valueSizePx={10}
                          />
                        </div>
                        <span className="text-[8px] font-display font-bold tracking-wider text-[#e5d6bd] truncate w-full text-center">
                          {pw.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Emberfang Style, Fire Medallion & 3 Extracted Portraits */}
              <div className="rounded-lg border border-[#4a3525] bg-[#12100e] p-2">
                <div className="text-[9.5px] font-display font-bold tracking-[0.12em] text-amber-200/90 mb-1.5">
                  EMBER STYLE, SEAL &amp; ARTWORKS
                </div>
                <div className="grid grid-cols-5 gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setCardStyle('emberfang-charcoal');
                      setSavedCard(null);
                    }}
                    className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      cardStyle === 'emberfang-charcoal'
                        ? 'border-amber-400 bg-[#2c2115] text-amber-100'
                        : 'border-[#382d20] bg-[#0e0c0b] text-[#cbb89a] hover:border-amber-400/70'
                    }`}
                  >
                    <span className="w-5 h-5 rounded border border-stone-400 bg-gradient-to-b from-[#2c2621] to-[#12100e]" />
                    <span className="text-[7.5px] font-display font-bold tracking-wider text-center leading-tight">
                      EMBER STYLE
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setTypeShape('ember-medallion');
                      setSelectedElements(['FIRE']);
                      setClassification('FIRE');
                      setSavedCard(null);
                    }}
                    className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                      typeShape === 'ember-medallion'
                        ? 'border-amber-400 bg-[#2c2115] text-amber-100'
                        : 'border-[#382d20] bg-[#0e0c0b] text-[#cbb89a] hover:border-amber-400/70'
                    }`}
                  >
                    <ElementEmblem element="FIRE" shape="ember-medallion" sizePx={20} />
                    <span className="text-[7.5px] font-display font-bold tracking-wider text-center leading-tight">
                      FIRE SEAL
                    </span>
                  </button>

                  {(
                    [
                      { key: 'emberfang-warrior', label: 'CLAWS' },
                      { key: 'emberfang-blade', label: 'SABER' },
                      { key: 'emberfang-flameblade', label: 'FLAME' },
                    ] as const
                  ).map((artOpt) => (
                    <button
                      key={artOpt.key}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCustomArtUrl('');
                        setArtKey(artOpt.key);
                        setSavedCard(null);
                      }}
                      className={`rounded border px-1 py-1.5 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all ${
                        !customArtUrl && artKey === artOpt.key
                          ? 'border-amber-400 bg-[#2c2115] text-amber-100'
                          : 'border-[#382d20] bg-[#0e0c0b] text-[#cbb89a] hover:border-amber-400/70'
                      }`}
                    >
                      <div className="w-6 h-5 rounded overflow-hidden border border-stone-500 bg-[#0b0d12]">
                        <FantasyArt
                          artKey={artOpt.key}
                          cachedArtMap={cachedArtMap}
                          alt={artOpt.label}
                        />
                      </div>
                      <span className="text-[7.5px] font-display font-bold tracking-wider text-center leading-tight">
                        {artOpt.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {NEW_EXTRACT_KITS.map((kit) => {
            if (extractKitTab !== kit.tabId && extractKitTab !== 'all') return null;
            return (
              <div key={kit.tabId} className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
                {/* 6 Evolution Frames */}
                <div className={`rounded-lg border ${kit.borderClass} ${kit.bgClass} p-2`}>
                  <div className={`text-[9.5px] font-display font-bold tracking-[0.12em] ${kit.headingClass} mb-1.5`}>
                    {kit.name} FRAMES (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {kit.frames.map((item) => {
                      const active = cardFrame === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          title={item.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setCardFrame(item.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center gap-0.5 cursor-pointer transition-all ${
                            active ? kit.activeBtnClass : kit.idleBtnClass
                          }`}
                        >
                          <FrameShapeSwatch frameId={item.id} />
                          <span className={`text-[8px] font-display font-bold tracking-wider ${kit.labelClass} truncate w-full text-center`}>
                            {item.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Center Crest Buttons */}
                <div className={`rounded-lg border ${kit.borderClass} ${kit.bgClass} p-2`}>
                  <div className={`text-[9.5px] font-display font-bold tracking-[0.12em] ${kit.headingClass} mb-1.5`}>
                    {kit.name} CREST BUTTONS (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {kit.buttons.map((btn) => {
                      const active = crestButton === btn.id;
                      return (
                        <button
                          key={btn.id}
                          type="button"
                          title={btn.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setCrestButton(btn.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                            active ? kit.activeBtnClass : kit.idleBtnClass
                          }`}
                        >
                          <div className="h-[26px] flex items-center justify-center">
                            <CrestButtonEmblem crestButton={btn.id} rarity={rarity} sizePx={22} />
                          </div>
                          <span className={`text-[8px] font-display font-bold tracking-wider ${kit.labelClass} truncate w-full text-center`}>
                            {btn.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 6 Power Seals */}
                <div className={`rounded-lg border ${kit.borderClass} ${kit.bgClass} p-2`}>
                  <div className={`text-[9.5px] font-display font-bold tracking-[0.12em] ${kit.headingClass} mb-1.5`}>
                    {kit.name} POWER SEALS (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {kit.powers.map((pw) => {
                      const active = powerStyle === pw.id;
                      return (
                        <button
                          key={pw.id}
                          type="button"
                          title={pw.title}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setPowerStyle(pw.id);
                            setSavedCard(null);
                          }}
                          className={`rounded border p-1 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                            active ? kit.activeBtnClass : kit.idleBtnClass
                          }`}
                        >
                          <div className="h-[26px] flex items-center justify-center">
                            <PowerBadgeVisual
                              powerStyle={pw.id}
                              value={power}
                              sizePx={22}
                              valueSizePx={10}
                            />
                          </div>
                          <span className={`text-[8px] font-display font-bold tracking-wider ${kit.labelClass} truncate w-full text-center`}>
                            {pw.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Character Style, Emblem & 6 Level Portraits */}
                <div className={`rounded-lg border ${kit.borderClass} ${kit.bgClass} p-2`}>
                  <div className={`text-[9.5px] font-display font-bold tracking-[0.12em] ${kit.headingClass} mb-1.5`}>
                    {kit.name} STYLE, SEAL &amp; ARTWORKS (LVL 1 – 6)
                  </div>
                  <div className="grid grid-cols-2 gap-1 mb-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setCardStyle(kit.cardStyle);
                        setSavedCard(null);
                      }}
                      className={`rounded border px-1.5 py-1 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        cardStyle === kit.cardStyle ? kit.activeBtnClass : kit.idleBtnClass
                      }`}
                    >
                      <span className={`w-4 h-4 rounded border shrink-0 ${kit.swatchGradientClass}`} />
                      <span className="text-[7.5px] font-display font-bold tracking-wider text-center leading-tight">
                        {kit.styleShortLabel}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeShape(kit.typeShape);
                        setSelectedElements(kit.elements);
                        setClassification(kit.classification);
                        setSavedCard(null);
                      }}
                      className={`rounded border px-1.5 py-1 flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                        typeShape === kit.typeShape ? kit.activeBtnClass : kit.idleBtnClass
                      }`}
                    >
                      <ElementEmblem element={kit.primaryElement} shape={kit.typeShape} sizePx={16} />
                      <span className="text-[7.5px] font-display font-bold tracking-wider text-center leading-tight">
                        {kit.sealShortLabel} SEAL
                      </span>
                    </button>
                  </div>

                  <div className="grid grid-cols-6 gap-1">
                    {kit.portraits.map((artOpt) => (
                      <button
                        key={artOpt.key}
                        type="button"
                        title={artOpt.title}
                        onClick={() => {
                          soundEngine.playClick();
                          setCustomArtUrl('');
                          setArtKey(artOpt.key);
                          setSavedCard(null);
                        }}
                        className={`rounded border p-0.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all ${
                          !customArtUrl && artKey === artOpt.key ? kit.activeBtnClass : kit.idleBtnClass
                        }`}
                      >
                        <div className="w-full aspect-square rounded overflow-hidden border border-white/20 bg-[#0b0d12]">
                          <FantasyArt
                            artKey={artOpt.key}
                            cachedArtMap={cachedArtMap}
                            alt={artOpt.title}
                          />
                        </div>
                        <span className={`text-[7.5px] font-display font-bold tracking-wider ${kit.labelClass}`}>
                          {artOpt.shortLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
            </div>
          )}
        </div>

      {/* 4-Panel Studio Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 items-start">
        {/* ================= 1. CARD IDENTITY & METADATA ================= */}
        <section className="xl:sticky xl:top-4 rounded-xl border border-[#6e5635] bg-gradient-to-b from-[#1a1511] to-[#110f0d] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.65)] flex flex-col gap-3.5">
          <h3 className="font-display text-sm font-bold tracking-wider text-[#f3cf88] border-b border-[#3f3122] pb-2">
            1. CARD IDENTITY &amp; METADATA
          </h3>

          {/* Card Category: Unit / Monster vs Chained Spell Scroll */}
          <div className="space-y-1.5">
            <span className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a]">
              CARD CATEGORY
            </span>
            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Forge Card Category">
              {(
                [
                  ['unit', 'UNIT / MONSTER'],
                  ['spell', 'SPELL SCROLL'],
                ] as const
              ).map(([cat, label]) => (
                <button
                  key={cat}
                  type="button"
                  data-testid={`forge-category-${cat}`}
                  onClick={() => handleCardTypeSwitch(cat)}
                  className={`py-1.5 px-2.5 rounded-md border font-display text-[10px] font-bold tracking-wider cursor-pointer transition-all ${
                    cardType === cat
                      ? cat === 'spell'
                        ? 'border-emerald-400 bg-gradient-to-b from-emerald-950/90 to-[#0e1a16] text-emerald-100 shadow-[0_0_12px_rgba(52,211,153,0.28)]'
                        : 'border-amber-400 bg-gradient-to-b from-[#3d2c19] to-[#20160d] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.24)]'
                      : 'border-[#5b472f] bg-[#14110e] text-[#b9a88e] hover:border-amber-400/70'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {cardType === 'spell' && (
            <div className="rounded-lg border border-emerald-500/40 bg-[#0d1714]/85 p-2.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-[9.5px] font-bold tracking-[0.14em] text-emerald-300">
                  SPELL SCROLL MECHANICS
                </span>
                <span className="text-[9px] font-mono-nums text-emerald-200/80">
                  CHAINED SCROLL
                </span>
              </div>

              {/* EXTRACT S+ (100% REFERENCE CLONE + 3x2 SHEET STRIP EXTRACTOR) */}
              <div className="rounded-lg border border-emerald-400/50 bg-gradient-to-r from-emerald-950/90 via-[#10241e] to-emerald-950/90 p-2.5 space-y-2 shadow-[0_0_16px_rgba(16,185,129,0.22)]">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div>
                    <div className="font-display text-[10px] font-extrabold tracking-wider text-emerald-200 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                      EXTRACT S+ (CLONE SCROLL &amp; 3×2 SHEET)
                    </div>
                    <div className="text-[8.5px] text-[#a5c2b4] leading-tight">
                      Clean chained scroll with auto-fitted portrait (no extra inner/outer frames) + 6-frame unroll sheet.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => applyExtractSPlusReference()}
                      className="btn-bronze-gold px-2.5 py-1 rounded text-[9.5px] font-display font-bold tracking-wider cursor-pointer"
                    >
                      1-CLICK CLONE SCROLL
                    </button>
                    <button
                      type="button"
                      onClick={() => extractSPlusInputRef.current?.click()}
                      className="btn-bronze-purple px-2 py-1 rounded text-[9.5px] font-display font-bold tracking-wider flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> LOAD PICTURE
                    </button>
                    <button
                      type="button"
                      disabled={extractSheetBusy}
                      onClick={() => extractSheetInputRef.current?.click()}
                      title="Extract a 3×2 spell scroll sheet into a clean frame + 6-frame battle cast animation strip"
                      className="px-2 py-1 rounded border border-emerald-400/60 bg-emerald-950/80 hover:bg-emerald-900/80 text-[9.5px] font-display font-bold tracking-wider text-emerald-100 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-3 h-3 text-emerald-300" />
                      {extractSheetBusy ? 'EXTRACTING...' : 'EXTRACT 3×2 SHEET'}
                    </button>
                    <input
                      ref={extractSPlusInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            applyExtractSPlusReference(reader.result as string);
                          }
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={extractSheetInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            void handleExtractSpellSheetUpload(reader.result);
                          }
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                  </div>
                </div>

                {/* Quick Picture Selector for Extract S+ */}
                <div className="space-y-1 pt-1 border-t border-emerald-500/25">
                  <span className="text-[8.5px] font-display font-bold text-[#c7b9a2]">
                    QUICK EXTRACT S+ PICTURES:
                  </span>
                  <div className="grid grid-cols-6 gap-1.5">
                    {[
                      { key: 'spell-soul-reaping', name: 'Soul Reaping (Necromancy)' },
                      { key: 'spell-cinder-tempest', name: 'Cinder Tempest (Pyromancy)' },
                      { key: 'spell-glacial-ward', name: 'Glacial Ward (Cryomancy)' },
                      { key: 'spell-aether-surge', name: 'Aether Surge (Arcane)' },
                      { key: 'spell-venom-blight', name: 'Venom Blight (Alchemy)' },
                      { key: 'spell-sanctum-mend', name: 'Sanctum Mend (Divinity)' },
                    ].map((sp) => {
                      const isActive = !customArtUrl && artKey === sp.key;
                      return (
                        <button
                          key={sp.key}
                          type="button"
                          title={sp.name}
                          onClick={() => {
                            soundEngine.playClick();
                            setCustomArtUrl('');
                            setArtKey(sp.key as ArtPresetKey);
                            setSavedCard(null);
                          }}
                          className={`relative rounded aspect-[3/4] overflow-hidden border cursor-pointer transition-all ${
                            isActive
                              ? 'border-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.55)] scale-105'
                              : 'border-[#3f4a43] opacity-75 hover:opacity-100'
                          }`}
                        >
                          <FantasyArt
                            artKey={sp.key as ArtPresetKey}
                            cachedArtMap={cachedArtMap}
                            alt={sp.name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-display text-[9px] font-bold tracking-wider text-[#b9a88e] mb-1">
                    SPELL SCHOOL
                  </label>
                  <input
                    type="text"
                    maxLength={22}
                    value={spellSchool}
                    onChange={(e) => {
                      setSpellSchool(e.target.value.toUpperCase());
                      setSavedCard(null);
                    }}
                    placeholder="NECROMANCY"
                    className="w-full rounded border border-emerald-500/35 bg-[#0a0f0e] px-2 py-1 text-[10.5px] font-semibold tracking-wider text-emerald-100 focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div>
                  <label className="block font-display text-[9px] font-bold tracking-wider text-[#b9a88e] mb-1">
                    TARGET RULE
                  </label>
                  <select
                    value={spellTarget}
                    onChange={(e) => {
                      setSpellTarget(e.target.value as SpellTargetMode);
                      setSavedCard(null);
                    }}
                    className="w-full rounded border border-emerald-500/35 bg-[#0a0f0e] px-2 py-1 text-[10.5px] text-emerald-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
                  >
                    <option value="enemy-unit">Enemy Unit (Click Target)</option>
                    <option value="ally-unit">Ally Unit (Click Target)</option>
                    <option value="all-enemies">All Enemies (Instant Cast)</option>
                    <option value="all-allies">All Allies (Instant Cast)</option>
                    <option value="none">Instant Self (No Target)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-display text-[9px] font-bold tracking-wider text-[#b9a88e] mb-1">
                    EFFECT KIND
                  </label>
                  <select
                    value={spellEffect.kind}
                    onChange={(e) => {
                      const nextKind = e.target.value as SpellEffectKind;
                      setSpellEffect((prev) => ({ ...prev, kind: nextKind }));
                      if (nextKind === 'aoe-damage') setSpellTarget('all-enemies');
                      else if (nextKind === 'slay-below-hp' || nextKind === 'slay-below-power' || nextKind === 'damage' || nextKind === 'curse-burn' || nextKind === 'curse-poison') setSpellTarget('enemy-unit');
                      else if (nextKind === 'heal' || nextKind === 'shield') setSpellTarget('ally-unit');
                      else if (nextKind === 'draw' || nextKind === 'gain-power') setSpellTarget('none');
                      setSavedCard(null);
                    }}
                    className="w-full rounded border border-emerald-500/35 bg-[#0a0f0e] px-2 py-1 text-[10.5px] text-emerald-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
                  >
                    <option value="slay-below-power">Destroy Below Power</option>
                    <option value="slay-below-hp">Slay Below HP</option>
                    <option value="damage">Direct Damage</option>
                    <option value="aoe-damage">AoE Enemy Damage</option>
                    <option value="heal">Restore Health</option>
                    <option value="shield">Arcane Shield</option>
                    <option value="draw">Draw Cards</option>
                    <option value="gain-power">Gain Power</option>
                    <option value="curse-burn">Inflict Burn</option>
                    <option value="curse-poison">Inflict Poison</option>
                  </select>
                </div>

                {spellEffect.kind === 'slay-below-power' ? (
                  <div>
                    <label className="block font-display text-[9px] font-bold tracking-wider text-[#b9a88e] mb-1">
                      MAX POWER TO DESTROY
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={spellEffect.thresholdPower ?? 10}
                      onChange={(e) => {
                        setSpellEffect((prev) => ({
                          ...prev,
                          thresholdPower: Math.max(0, Number(e.target.value) || 0),
                        }));
                        setSavedCard(null);
                      }}
                      className="w-full rounded border border-emerald-500/35 bg-[#0a0f0e] px-2 py-1 text-[10.5px] font-mono-nums text-emerald-100 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                ) : spellEffect.kind === 'slay-below-hp' ? (
                  <div>
                    <label className="block font-display text-[9px] font-bold tracking-wider text-[#b9a88e] mb-1">
                      MAX HP TO SLAY
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={spellEffect.thresholdHp ?? 200}
                      onChange={(e) => {
                        setSpellEffect((prev) => ({
                          ...prev,
                          thresholdHp: Math.max(1, Number(e.target.value) || 200),
                        }));
                        setSavedCard(null);
                      }}
                      className="w-full rounded border border-emerald-500/35 bg-[#0a0f0e] px-2 py-1 text-[10.5px] font-mono-nums text-emerald-100 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block font-display text-[9px] font-bold tracking-wider text-[#b9a88e] mb-1">
                      EFFECT VALUE
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={spellEffect.value ?? 100}
                      onChange={(e) => {
                        setSpellEffect((prev) => ({
                          ...prev,
                          value: Math.max(1, Number(e.target.value) || 1),
                        }));
                        setSavedCard(null);
                      }}
                      className="w-full rounded border border-emerald-500/35 bg-[#0a0f0e] px-2 py-1 text-[10.5px] font-mono-nums text-emerald-100 focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block font-display text-[9px] font-bold tracking-wider text-[#b9a88e] mb-1">
                  BONUS POWER ON CAST
                </label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={spellEffect.bonusPower ?? 0}
                  onChange={(e) => {
                    setSpellEffect((prev) => ({
                      ...prev,
                      bonusPower: Math.max(0, Number(e.target.value) || 0),
                    }));
                    setSavedCard(null);
                  }}
                  className="w-full rounded border border-emerald-500/35 bg-[#0a0f0e] px-2 py-1 text-[10.5px] font-mono-nums text-emerald-100 focus:outline-none focus:border-emerald-400"
                />
              </div>

              {/* SCROLL SCALE (WIDTH & LENGTH), AUTO-FIT PORTRAIT & UNROLLED TEXT CONTROLS */}
              <div className="pt-2.5 mt-2 border-t border-emerald-500/30 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="font-display text-[9.5px] font-bold tracking-[0.12em] text-amber-300">
                    SCROLL SCALE, PORTRAIT FIT &amp; TEXT POSITION
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playCardOverlay();
                        setPreviewSpellOpen((v) => !v);
                      }}
                      className="px-2 py-0.5 rounded border border-emerald-400/60 bg-emerald-950/75 text-[9px] font-display font-bold text-emerald-100 hover:border-emerald-300 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {previewSpellOpen ? <EyeOff className="w-2.5 h-2.5" /> : <Eye className="w-2.5 h-2.5" />}
                      {previewSpellOpen ? 'CLOSE UNROLL' : 'UNROLL TO EDIT TEXT'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSpellScrollConfig({ ...DEFAULT_SPELL_SCROLL_CONFIG });
                        setCardWidth(100);
                        setCardHeight(100);
                        setSavedCard(null);
                      }}
                      className="px-2 py-0.5 rounded border border-[#5b472f] bg-[#16120e] text-[9px] font-display font-bold text-[#d8c7ab] hover:border-amber-400/60 cursor-pointer"
                    >
                      RESET ALL
                    </button>
                  </div>
                </div>

                {/* 1. Scroll Width & Length (Full Scroll Scale) */}
                <div className="rounded border border-emerald-500/30 bg-[#0b0f0e] p-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-display font-bold text-emerald-200">
                      SCROLL SCALE (WIDTH × LENGTH)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSpellScrollConfig((prev) => ({
                          ...prev,
                          scrollWidthPct: 100,
                          scrollHeightPct: 100,
                          scrollFrameScaleX: 100,
                          scrollFrameScaleY: 100,
                        }));
                        setSavedCard(null);
                      }}
                      className="text-[8.5px] text-emerald-300 hover:underline cursor-pointer"
                    >
                      Reset 100×100%
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[9.5px] text-[#b9a88e]">
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Scroll Width</span>
                        <span className="font-mono-nums text-emerald-200">{spellScrollConfig.scrollWidthPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={160}
                        step={1}
                        value={spellScrollConfig.scrollWidthPct}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({
                            ...prev,
                            scrollWidthPct: Number(e.target.value),
                          }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Scroll Length</span>
                        <span className="font-mono-nums text-emerald-200">{spellScrollConfig.scrollHeightPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={60}
                        max={160}
                        step={1}
                        value={spellScrollConfig.scrollHeightPct}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({
                            ...prev,
                            scrollHeightPct: Number(e.target.value),
                          }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Frame Fine Width</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.scrollFrameScaleX}%</span>
                      </div>
                      <input
                        type="range"
                        min={85}
                        max={118}
                        step={1}
                        value={spellScrollConfig.scrollFrameScaleX}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({
                            ...prev,
                            scrollFrameScaleX: Number(e.target.value),
                          }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Frame Fine Length</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.scrollFrameScaleY}%</span>
                      </div>
                      <input
                        type="range"
                        min={85}
                        max={118}
                        step={1}
                        value={spellScrollConfig.scrollFrameScaleY}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({
                            ...prev,
                            scrollFrameScaleY: Number(e.target.value),
                          }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </div>
                </div>

                {/* 2. Auto-Fit Portrait Aperture (No Inner Frame Border!) */}
                <div className="rounded border border-[#3e3324] bg-[#0b0f0e] p-2 space-y-1.5">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9.5px] font-display font-bold text-sky-200">
                      PORTRAIT FIT INSIDE SCROLL
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSpellScrollConfig((prev) => ({
                          ...prev,
                          portraitWidthPct: 70.5,
                          portraitHeightPct: 74.0,
                          portraitOffsetX: 0,
                          portraitOffsetY: 0,
                          portraitFrameStyle: 'none',
                          portraitBorderPx: 0,
                          portraitRadiusPx: 0,
                        }));
                        setSavedCard(null);
                      }}
                      className="px-1.5 py-0.5 rounded border border-sky-400/50 bg-sky-950/60 text-[8.5px] font-display font-bold text-sky-200 cursor-pointer"
                    >
                      AUTO-FIT (70.5×74%)
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[9.5px] text-[#b9a88e]">
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Portrait Width</span>
                        <span className="font-mono-nums text-sky-200">{spellScrollConfig.portraitWidthPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={52}
                        max={82}
                        step={0.5}
                        value={spellScrollConfig.portraitWidthPct}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({
                            ...prev,
                            portraitWidthPct: Number(e.target.value),
                            portraitFrameStyle: 'none',
                            portraitBorderPx: 0,
                          }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-sky-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Portrait Length</span>
                        <span className="font-mono-nums text-sky-200">{spellScrollConfig.portraitHeightPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={54}
                        max={84}
                        step={0.5}
                        value={spellScrollConfig.portraitHeightPct}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({
                            ...prev,
                            portraitHeightPct: Number(e.target.value),
                            portraitFrameStyle: 'none',
                            portraitBorderPx: 0,
                          }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-sky-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Portrait X</span>
                        <span className="font-mono-nums text-sky-200">{spellScrollConfig.portraitOffsetX}%</span>
                      </div>
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        step={0.5}
                        value={spellScrollConfig.portraitOffsetX}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({
                            ...prev,
                            portraitOffsetX: Number(e.target.value),
                          }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-sky-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Portrait Y</span>
                        <span className="font-mono-nums text-sky-200">{spellScrollConfig.portraitOffsetY}%</span>
                      </div>
                      <input
                        type="range"
                        min={-12}
                        max={12}
                        step={0.5}
                        value={spellScrollConfig.portraitOffsetY}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({
                            ...prev,
                            portraitOffsetY: Number(e.target.value),
                          }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-sky-400"
                      />
                    </label>
                  </div>
                </div>

                {/* 3. Unrolled Parchment Text Position & Size */}
                <div className="rounded border border-amber-500/35 bg-[#0b0f0e] p-2 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[9.5px] font-display font-bold text-amber-200">
                      UNROLLED TEXT POSITION &amp; FONT SIZE
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setSpellScrollConfig((prev) => ({
                          ...prev,
                          textOffsetX: 0,
                          textOffsetY: 0,
                          textScale: 100,
                          titleOffsetY: 0,
                          titleFontScale: 100,
                          effectTextOffsetY: 0,
                          effectFontScale: 100,
                          textLineHeight: 1.35,
                        }));
                        setSavedCard(null);
                      }}
                      className="text-[8.5px] text-amber-300 hover:underline cursor-pointer"
                    >
                      Center Text
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[9.5px] text-[#b9a88e]">
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Text Pos X</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.textOffsetX}%</span>
                      </div>
                      <input
                        type="range"
                        min={-24}
                        max={24}
                        step={0.5}
                        value={spellScrollConfig.textOffsetX}
                        onChange={(e) => {
                          if (!previewSpellOpen) setPreviewSpellOpen(true);
                          setSpellScrollConfig((prev) => ({ ...prev, textOffsetX: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Text Pos Y</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.textOffsetY}%</span>
                      </div>
                      <input
                        type="range"
                        min={-24}
                        max={24}
                        step={0.5}
                        value={spellScrollConfig.textOffsetY}
                        onChange={(e) => {
                          if (!previewSpellOpen) setPreviewSpellOpen(true);
                          setSpellScrollConfig((prev) => ({ ...prev, textOffsetY: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>All Text Size</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.textScale}%</span>
                      </div>
                      <input
                        type="range"
                        min={65}
                        max={150}
                        step={2}
                        value={spellScrollConfig.textScale}
                        onChange={(e) => {
                          if (!previewSpellOpen) setPreviewSpellOpen(true);
                          setSpellScrollConfig((prev) => ({ ...prev, textScale: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Line Spacing</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.textLineHeight}</span>
                      </div>
                      <input
                        type="range"
                        min={1.0}
                        max={1.8}
                        step={0.05}
                        value={spellScrollConfig.textLineHeight}
                        onChange={(e) => {
                          if (!previewSpellOpen) setPreviewSpellOpen(true);
                          setSpellScrollConfig((prev) => ({ ...prev, textLineHeight: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Title Y Offset</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.titleOffsetY}px</span>
                      </div>
                      <input
                        type="range"
                        min={-24}
                        max={24}
                        step={1}
                        value={spellScrollConfig.titleOffsetY}
                        onChange={(e) => {
                          if (!previewSpellOpen) setPreviewSpellOpen(true);
                          setSpellScrollConfig((prev) => ({ ...prev, titleOffsetY: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Title Font Size</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.titleFontScale}%</span>
                      </div>
                      <input
                        type="range"
                        min={70}
                        max={150}
                        step={2}
                        value={spellScrollConfig.titleFontScale}
                        onChange={(e) => {
                          if (!previewSpellOpen) setPreviewSpellOpen(true);
                          setSpellScrollConfig((prev) => ({ ...prev, titleFontScale: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Effect Y Offset</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.effectTextOffsetY}px</span>
                      </div>
                      <input
                        type="range"
                        min={-24}
                        max={24}
                        step={1}
                        value={spellScrollConfig.effectTextOffsetY}
                        onChange={(e) => {
                          if (!previewSpellOpen) setPreviewSpellOpen(true);
                          setSpellScrollConfig((prev) => ({ ...prev, effectTextOffsetY: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Effect Font Size</span>
                        <span className="font-mono-nums text-amber-200">{spellScrollConfig.effectFontScale}%</span>
                      </div>
                      <input
                        type="range"
                        min={70}
                        max={150}
                        step={2}
                        value={spellScrollConfig.effectFontScale}
                        onChange={(e) => {
                          if (!previewSpellOpen) setPreviewSpellOpen(true);
                          setSpellScrollConfig((prev) => ({ ...prev, effectFontScale: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-amber-400"
                      />
                    </label>
                  </div>
                </div>

                {/* 4. Top Banner Ribbon & Power Crest Alignment */}
                <div className="rounded border border-[#3e3324] bg-[#0b0f0e] p-2 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9.5px] font-display font-bold text-amber-200">
                      RIBBON BANNER (SPELL: {spellSchool || 'NECROMANCY'}) &amp; POWER CREST
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSpellScrollConfig((prev) => ({
                          ...prev,
                          bannerColor: prev.bannerColor === 'bone' ? 'element' : 'bone',
                        }));
                        setSavedCard(null);
                      }}
                      className="px-1.5 py-0.5 rounded border border-amber-500/40 bg-[#1a140e] text-[8.5px] font-display font-bold text-amber-200 cursor-pointer"
                    >
                      {spellScrollConfig.bannerColor === 'bone' ? 'CREAM' : 'ELEMENT'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[9.5px] text-[#b9a88e]">
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Banner Size</span>
                        <span className="font-mono-nums text-emerald-200">{spellScrollConfig.bannerScale}%</span>
                      </div>
                      <input
                        type="range"
                        min={65}
                        max={140}
                        step={2}
                        value={spellScrollConfig.bannerScale}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({ ...prev, bannerScale: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Banner X / Y</span>
                        <span className="font-mono-nums text-emerald-200">
                          {spellScrollConfig.bannerOffsetX}% / {spellScrollConfig.bannerOffsetY}%
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <input
                          type="range"
                          min={-12}
                          max={12}
                          step={0.5}
                          value={spellScrollConfig.bannerOffsetX}
                          onChange={(e) => {
                            setSpellScrollConfig((prev) => ({ ...prev, bannerOffsetX: Number(e.target.value) }));
                            setSavedCard(null);
                          }}
                          className="w-full accent-emerald-400"
                        />
                        <input
                          type="range"
                          min={-6}
                          max={6}
                          step={0.2}
                          value={spellScrollConfig.bannerOffsetY}
                          onChange={(e) => {
                            setSpellScrollConfig((prev) => ({ ...prev, bannerOffsetY: Number(e.target.value) }));
                            setSavedCard(null);
                          }}
                          className="w-full accent-emerald-400"
                        />
                      </div>
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Power Crest X / Y</span>
                        <span className="font-mono-nums text-emerald-200">
                          {spellScrollConfig.powerOffsetX}% / {spellScrollConfig.powerOffsetY}%
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1">
                        <input
                          type="range"
                          min={-12}
                          max={12}
                          step={0.5}
                          value={spellScrollConfig.powerOffsetX}
                          onChange={(e) => {
                            setSpellScrollConfig((prev) => ({ ...prev, powerOffsetX: Number(e.target.value) }));
                            setSavedCard(null);
                          }}
                          className="w-full accent-emerald-400"
                        />
                        <input
                          type="range"
                          min={-12}
                          max={12}
                          step={0.5}
                          value={spellScrollConfig.powerOffsetY}
                          onChange={(e) => {
                            setSpellScrollConfig((prev) => ({ ...prev, powerOffsetY: Number(e.target.value) }));
                            setSavedCard(null);
                          }}
                          className="w-full accent-emerald-400"
                        />
                      </div>
                    </label>
                    <label className="space-y-0.5">
                      <div className="flex justify-between">
                        <span>Power Crest Size</span>
                        <span className="font-mono-nums text-emerald-200">{spellScrollConfig.powerScale}%</span>
                      </div>
                      <input
                        type="range"
                        min={70}
                        max={140}
                        step={2}
                        value={spellScrollConfig.powerScale}
                        onChange={(e) => {
                          setSpellScrollConfig((prev) => ({ ...prev, powerScale: Number(e.target.value) }));
                          setSavedCard(null);
                        }}
                        className="w-full accent-emerald-400"
                      />
                    </label>
                  </div>
                </div>

                {/* 5. Closed Title Overlay Toggle */}
                <label className="flex items-center justify-between gap-2 rounded border border-emerald-500/25 bg-[#080e0c] px-2.5 py-1.5 cursor-pointer">
                  <div>
                    <div className="text-[10px] font-display font-bold text-emerald-100">
                      SHOW CARD TITLE OVER ART (CLOSED)
                    </div>
                    <div className="text-[9px] text-[#9cb0a6]">
                      Turn OFF to keep sealed portrait clean until unrolled.
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={spellScrollConfig.showClosedTitle}
                    onChange={(e) => {
                      setSpellScrollConfig((prev) => ({
                        ...prev,
                        showClosedTitle: e.target.checked,
                      }));
                      setSavedCard(null);
                    }}
                    className="accent-emerald-400 w-4 h-4 shrink-0"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Card Name & Floating Non-Blocking Text Color Window */}
          <div ref={colorPopoverRef} className="relative">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label
                htmlFor="forge-card-name"
                className="font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a]"
              >
                CARD NAME
              </label>
              <button
                type="button"
                aria-expanded={textColorModalOpen}
                onClick={() => {
                  soundEngine.playClick();
                  setTextColorModalOpen((v) => !v);
                }}
                title="Customize Card Name & Classification text colors while watching Live Preview"
                className={`px-2 py-0.5 rounded border text-[9.5px] font-display font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  textColorModalOpen || nameColor || classificationColor
                    ? 'border-amber-400 bg-gradient-to-b from-[#3d2c19] to-[#20160d] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                    : 'border-[#5b472f] bg-[#171310] hover:border-amber-400 text-[#d8c7ab]'
                }`}
              >
                <Palette className="w-3 h-3 text-amber-300" />
                <span>TEXT COLORS</span>
                <span className="inline-flex items-center gap-0.5">
                  <span
                    className="w-2 h-2 rounded-full border border-white/40"
                    style={{ background: nameColor || activeStyleSpec.titleColor }}
                  />
                  <span
                    className="w-2 h-2 rounded-full border border-white/40"
                    style={{
                      background: classificationColor || activeStyleSpec.sublineColor,
                    }}
                  />
                </span>
              </button>
            </div>
            <input
              id="forge-card-name"
              type="text"
              maxLength={32}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSavedCard(null);
              }}
              placeholder="HELLFIRE RAVAGER"
              className="w-full rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs font-semibold tracking-wider text-[#f5ebd6] placeholder:text-[#6e614e] focus:outline-none focus:border-amber-400"
            />

            {textColorModalOpen && (
              <div
                role="dialog"
                aria-label="Card Text Colors"
                className="mt-2 rounded-xl border border-[#8e6f46] bg-gradient-to-b from-[#1e1813] to-[#110e0c] p-3.5 shadow-[0_18px_42px_rgba(0,0,0,0.94)] space-y-3 z-50 sm:absolute sm:left-0 sm:top-full sm:w-[320px]"
              >
                <div className="flex items-center justify-between border-b border-[#3f3122] pb-2">
                  <div className="flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-amber-300" />
                    <h4 className="font-display text-xs font-bold tracking-wider text-[#f3cf88]">
                      CARD TEXT COLORS
                    </h4>
                  </div>
                  <button
                    type="button"
                    aria-label="Close text color window"
                    onClick={() => {
                      soundEngine.playClick();
                      setTextColorModalOpen(false);
                    }}
                    className="p-1 rounded border border-[#4a3a27] bg-[#16120f] hover:border-amber-400 text-[#cbb89a] cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>

                {/* Live Mini Preview Strip (also updates Panel 4 Live Card Preview simultaneously) */}
                <div className="rounded-lg border border-[#3a2f24] bg-[#121317] px-3 py-2 text-center">
                  <div
                    className="font-display text-xs font-bold tracking-wide truncate"
                    style={{ color: nameColor || activeStyleSpec.titleColor }}
                  >
                    {(name || 'UNTITLED LEGEND').trim().toUpperCase()}
                  </div>
                  <div
                    className="text-[9.5px] font-semibold tracking-[0.12em] truncate mt-0.5"
                    style={{ color: classificationColor || activeStyleSpec.sublineColor }}
                  >
                    {classification.toUpperCase()} · {primaryElement}
                    {secondaryElement ? ` / ${secondaryElement}` : ''}
                  </div>
                </div>

                {/* Card Name Text Color */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[9.5px] font-bold tracking-[0.14em] text-[#cbb89a]">
                      CARD NAME COLOR
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Custom Card Name Color"
                        type="color"
                        value={nameColor || activeStyleSpec.titleColor}
                        onInput={(e) => {
                          setNameColor((e.target as HTMLInputElement).value);
                          setSavedCard(null);
                        }}
                        onChange={(e) => {
                          setNameColor(e.target.value);
                          setSavedCard(null);
                        }}
                        className="w-6 h-5 rounded border border-[#5b472f] bg-transparent cursor-pointer"
                      />
                      {nameColor && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setNameColor(undefined);
                            setSavedCard(null);
                          }}
                          className="text-[9.5px] text-amber-300 hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {NAME_COLOR_SWATCHES.map((hex) => {
                      const active = (nameColor || '').toLowerCase() === hex.toLowerCase();
                      return (
                        <button
                          key={`name-${hex}`}
                          type="button"
                          aria-label={`Set card name color ${hex}`}
                          onClick={() => {
                            soundEngine.playClick();
                            setNameColor(hex);
                            setSavedCard(null);
                          }}
                          className={`w-5 h-5 rounded border cursor-pointer transition-transform ${
                            active
                              ? 'border-2 border-amber-300 scale-110 shadow-[0_0_8px_rgba(251,191,36,0.55)]'
                              : 'border-[#5b472f] hover:scale-105'
                          }`}
                          style={{ background: hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Classification Text Color */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-[9.5px] font-bold tracking-[0.14em] text-[#cbb89a]">
                      CLASSIFICATION COLOR
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        aria-label="Custom Classification Color"
                        type="color"
                        value={classificationColor || activeStyleSpec.sublineColor}
                        onInput={(e) => {
                          setClassificationColor((e.target as HTMLInputElement).value);
                          setSavedCard(null);
                        }}
                        onChange={(e) => {
                          setClassificationColor(e.target.value);
                          setSavedCard(null);
                        }}
                        className="w-6 h-5 rounded border border-[#5b472f] bg-transparent cursor-pointer"
                      />
                      {classificationColor && (
                        <button
                          type="button"
                          onClick={() => {
                            soundEngine.playClick();
                            setClassificationColor(undefined);
                            setSavedCard(null);
                          }}
                          className="text-[9.5px] text-amber-300 hover:underline cursor-pointer"
                        >
                          Reset
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {CLASSIFICATION_COLOR_SWATCHES.map((hex) => {
                      const active =
                        (classificationColor || '').toLowerCase() === hex.toLowerCase();
                      return (
                        <button
                          key={`class-${hex}`}
                          type="button"
                          aria-label={`Set classification color ${hex}`}
                          onClick={() => {
                            soundEngine.playClick();
                            setClassificationColor(hex);
                            setSavedCard(null);
                          }}
                          className={`w-5 h-5 rounded border cursor-pointer transition-transform ${
                            active
                              ? 'border-2 border-amber-300 scale-110 shadow-[0_0_8px_rgba(251,191,36,0.55)]'
                              : 'border-[#5b472f] hover:scale-105'
                          }`}
                          style={{ background: hex }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#3f3122]">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setNameColor(undefined);
                      setClassificationColor(undefined);
                      setSavedCard(null);
                    }}
                    className="px-2.5 py-1 rounded border border-[#5b472f] bg-[#171310] hover:border-amber-400 text-[10px] font-display font-bold tracking-wider text-[#d8c7ab] cursor-pointer"
                  >
                    RESET BOTH
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setTextColorModalOpen(false);
                    }}
                    className="btn-bronze-gold px-3.5 py-1 rounded font-display text-[10.5px] font-bold tracking-wider text-amber-50 cursor-pointer"
                  >
                    DONE
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Card Rarity */}
          <div>
            <span className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1.5">
              CARD RARITY
            </span>
            <div className="flex flex-wrap gap-1.5">
              {RARITY_TIERS.map((tier) => {
                const active = rarity === tier;
                return (
                  <button
                    key={tier}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      soundEngine.playClick();
                      setRarity(tier);
                      setSavedCard(null);
                    }}
                    className={`px-2 py-1 rounded border text-[9.5px] font-display font-bold tracking-wider cursor-pointer transition-all ${
                      active ? RARITY_CHIP_CLASSES[tier].active : RARITY_CHIP_CLASSES[tier].idle
                    }`}
                  >
                    {tier}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Element / Type (Select up to 2) */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a]">
                ELEMENT / TYPE
              </span>
              <span className="text-[9.5px] font-display font-bold tracking-wider text-amber-300/90">
                {selectedElements.length}/2 SELECTED
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {ELEMENT_OPTIONS.map((el) => {
                const slotIdx = selectedElements.indexOf(el.id);
                const active = slotIdx !== -1;
                return (
                  <button
                    key={el.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleToggleElement(el.id)}
                    className={`relative px-2 py-1.5 rounded border text-[9.5px] font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer transition-all ${
                      active
                        ? 'border-amber-400 bg-gradient-to-b from-[#3d2c19] to-[#20160d] text-amber-100 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                        : 'border-[#4a3a27] bg-[#14110f] text-[#b9aa92] hover:border-[#856741] hover:text-white'
                    }`}
                  >
                    <ElementEmblem element={el.id} shape={typeShape} className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{el.label}</span>
                    {active && selectedElements.length > 1 && (
                      <span className="ml-auto text-[8px] px-1 rounded bg-amber-400/20 text-amber-200 font-mono-nums">
                        {slotIdx + 1}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Card Classification Custom Dropdown */}
          <div className="relative">
            <span className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1">
              CARD CLASSIFICATION
            </span>
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={classMenuOpen}
              onClick={() => {
                soundEngine.playClick();
                setClassMenuOpen((v) => !v);
              }}
              className="w-full rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs font-semibold text-[#f5ebd6] flex items-center justify-between gap-2 cursor-pointer hover:border-amber-400/80"
            >
              <span className="truncate">{classification}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-amber-300 transition-transform ${
                  classMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {classMenuOpen && (
              <div
                role="listbox"
                aria-label="Card Classification"
                className="mt-1 rounded-md border border-[#6e5635] bg-[#151210] shadow-[0_12px_28px_rgba(0,0,0,0.9)] max-h-40 overflow-y-auto divide-y divide-[#292017]"
              >
                {CARD_CLASSIFICATIONS.map((cls) => {
                  const active = classification === cls;
                  return (
                    <button
                      key={cls}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        soundEngine.playClick();
                        setClassification(cls);
                        setClassMenuOpen(false);
                        setSavedCard(null);
                      }}
                      className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between cursor-pointer ${
                        active
                          ? 'bg-[#2e2316] text-amber-200 font-bold'
                          : 'text-[#cbb89a] hover:bg-[#1e1813] hover:text-white'
                      }`}
                    >
                      <span>{cls}</span>
                      {active && <Check className="w-3.5 h-3.5 text-amber-300" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Attack Range (Moved from Panel 2 to Panel 1) */}
          <div>
            <label
              htmlFor="forge-attack-range"
              className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1"
            >
              ATTACK RANGE
            </label>
            <select
              id="forge-attack-range"
              value={attackRange}
              onChange={(e) => {
                soundEngine.playClick();
                setAttackRange(e.target.value as CardAttackRange);
                setSavedCard(null);
              }}
              className="w-full rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs font-semibold text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              {CARD_ATTACK_RANGES.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#151210]">
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Grouped Optional Text Fields: Title / Subtitle & Card Effect Text */}
          <div className="mt-auto rounded-lg border border-[#4a3a27] bg-[#13100d]/90 p-3 space-y-3">
            {/* Title / Subtitle */}
            <div>
              <label
                htmlFor="forge-enable-subtitle"
                className="flex items-center justify-between gap-2 mb-1 cursor-pointer select-none"
              >
                <span className="flex items-center gap-2 font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a]">
                  <input
                    id="forge-enable-subtitle"
                    type="checkbox"
                    checked={subtitleEnabled}
                    onChange={(e) => {
                      soundEngine.playClick();
                      setSubtitleEnabled(e.target.checked);
                      setSavedCard(null);
                    }}
                    className="h-3.5 w-3.5 rounded border-[#6e5635] bg-[#0e0c0b] accent-amber-400 cursor-pointer"
                  />
                  TITLE / SUBTITLE
                </span>
                <span className="text-[9px] font-display tracking-wider text-[#9b8c76]">
                  {subtitleEnabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </label>
              <input
                id="forge-card-subtitle"
                type="text"
                maxLength={44}
                disabled={!subtitleEnabled}
                value={subtitle}
                onChange={(e) => {
                  setSubtitle(e.target.value);
                  setSavedCard(null);
                }}
                placeholder="Harbinger of the Ashes"
                className={`w-full rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs text-[#f5ebd6] placeholder:text-[#6e614e] focus:outline-none focus:border-amber-400 ${
                  !subtitleEnabled ? 'opacity-45 cursor-not-allowed' : ''
                }`}
              />
            </div>

            {/* Card Effect Text */}
            <div>
              <label
                htmlFor="forge-enable-effect"
                className="flex items-center justify-between gap-2 mb-1 cursor-pointer select-none"
              >
                <span className="flex items-center gap-2 font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a]">
                  <input
                    id="forge-enable-effect"
                    type="checkbox"
                    checked={effectTextEnabled}
                    onChange={(e) => {
                      soundEngine.playClick();
                      setEffectTextEnabled(e.target.checked);
                      setSavedCard(null);
                    }}
                    className="h-3.5 w-3.5 rounded border-[#6e5635] bg-[#0e0c0b] accent-amber-400 cursor-pointer"
                  />
                  CARD EFFECT TEXT
                </span>
                <span className="text-[9px] font-display tracking-wider text-[#9b8c76]">
                  {effectTextEnabled ? 'ENABLED' : 'DISABLED'}
                </span>
              </label>
              <textarea
                id="forge-card-effect"
                rows={2}
                disabled={!effectTextEnabled}
                value={effectText}
                onChange={(e) => {
                  setEffectText(e.target.value);
                  setSavedCard(null);
                }}
                placeholder="Describe the hero's signature combat effect..."
                className={`w-full rounded-md border border-[#5b472f] bg-[#0e0c0b] px-2.5 py-1.5 text-[11px] text-[#e7dac2] placeholder:text-[#6e614e] focus:outline-none focus:border-amber-400 resize-none ${
                  !effectTextEnabled ? 'opacity-45 cursor-not-allowed' : ''
                }`}
              />
            </div>
          </div>
        </section>

        {/* ================= 2. STATS & ATTRIBUTES ================= */}
        <section className="xl:sticky xl:top-4 rounded-xl border border-[#6e5635] bg-gradient-to-b from-[#1a1511] to-[#110f0d] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.65)] flex flex-col gap-3.5">
          <h3 className="font-display text-sm font-bold tracking-wider text-[#f3cf88] border-b border-[#3f3122] pb-2">
            2. STATS &amp; ATTRIBUTES
          </h3>

          {/* Power Level */}
          <div>
            <span className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1.5">
              POWER LEVEL
            </span>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center rounded-md border border-[#5b472f] bg-[#0e0c0b] overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease power"
                  onClick={() => {
                    soundEngine.playClick();
                    setPower((v) => clampStatValue(v - 1, 0, 100, 0));
                    setSavedCard(null);
                  }}
                  className="px-2.5 py-2 bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer border-r border-[#453523]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  aria-label="Power Level"
                  type="number"
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(power)}
                  onChange={(e) => {
                    setPower(clampStatValue(Number(e.target.value) || 0, 0, 100, 0));
                    setSavedCard(null);
                  }}
                  className="w-16 bg-transparent text-center font-display text-sm font-bold text-white tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase power"
                  onClick={() => {
                    soundEngine.playClick();
                    setPower((v) => clampStatValue(v + 1, 0, 100, 0));
                    setSavedCard(null);
                  }}
                  className="px-2.5 py-2 bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer border-l border-[#453523]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div
                aria-hidden="true"
                className="relative overflow-hidden w-11 h-11 rounded-full flex items-center justify-center border-2 shrink-0"
                style={{
                  borderColor: activePowerSpec.borderColor,
                  background: activePowerSpec.gradient,
                  boxShadow: activePowerSpec.shadow,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0.5 inset-x-2 h-1.5 rounded-full bg-gradient-to-b from-white/40 to-transparent"
                />
                <span
                  className={`relative font-display font-extrabold text-white tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
                    formatStatDisplay(power).length >= 5
                      ? 'text-[10px]'
                      : formatStatDisplay(power).length === 4
                      ? 'text-xs'
                      : 'text-sm'
                  }`}
                >
                  {formatStatDisplay(power)}
                </span>
              </div>
            </div>
          </div>

          {cardType === 'spell' && (
            <div className="rounded-lg border border-emerald-500/40 bg-[#0d1714]/85 px-3 py-2 text-[10.5px] text-emerald-200 leading-snug">
              Spell Scrolls use <strong>Power Cost</strong> only and resolve their scroll effect directly upon cast (Attack &amp; Health stay 0).
            </div>
          )}

          {/* Base Attack + Icon, Color, Size & Position */}
          <div className={cardType === 'spell' ? 'opacity-45 pointer-events-none select-none' : ''}>
            <span className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1.5">
              BASE ATTACK {cardType === 'spell' ? '(N/A FOR SPELLS)' : ''}
            </span>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center rounded-md border border-[#5b472f] bg-[#0e0c0b] overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease base attack"
                  onClick={() => {
                    soundEngine.playClick();
                    setAttack((v) => clampStatValue(v - 5, 0, 1000, 0));
                    setSavedCard(null);
                  }}
                  className="px-2 py-2 bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer border-r border-[#453523]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  aria-label="Base Attack"
                  type="number"
                  min={0}
                  max={1000}
                  step={1}
                  value={Math.round(attack)}
                  onChange={(e) => {
                    setAttack(clampStatValue(Number(e.target.value) || 0, 0, 1000, 0));
                    setSavedCard(null);
                  }}
                  className="w-16 bg-transparent text-center font-display text-sm font-bold tabular-nums focus:outline-none"
                  style={{ color: attackColor || '#ffffff' }}
                />
                <button
                  type="button"
                  aria-label="Increase base attack"
                  onClick={() => {
                    soundEngine.playClick();
                    setAttack((v) => clampStatValue(v + 5, 0, 1000, 0));
                    setSavedCard(null);
                  }}
                  className="px-2 py-2 bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer border-l border-[#453523]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-expanded={attackStyleOpen}
                  aria-label="Customize attack icon, color, size and position"
                  onClick={() => {
                    soundEngine.playClick();
                    setAttackStyleOpen((v) => !v);
                  }}
                  title="Customize ATK Icon, Color, Size & Position"
                  className={`px-2 py-2 rounded-md border text-[9.5px] font-display font-bold tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    attackStyleOpen ||
                    attackIcon !== 'sword' ||
                    attackColor ||
                    attackIconColor ||
                    attackSize !== 100 ||
                    attackOffsetX !== 0 ||
                    attackOffsetY !== 0
                      ? 'border-amber-400 bg-gradient-to-b from-[#3d2c19] to-[#20160d] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                      : 'border-[#5b472f] bg-[#171310] hover:border-amber-400 text-[#d8c7ab]'
                  }`}
                >
                  <Palette className="w-3 h-3 text-amber-300" />
                  <span>
                    {attackSize !== 100
                      ? `${attackSize}%`
                      : attackOffsetX !== 0 || attackOffsetY !== 0
                      ? `${attackOffsetX >= 0 ? '+' : ''}${attackOffsetX},${attackOffsetY >= 0 ? '+' : ''}${attackOffsetY}`
                      : 'STYLE'}
                  </span>
                </button>

                <div className="w-9 h-9 rounded-lg border border-[#4f3e2a] bg-[#16120e] flex items-center justify-center shrink-0">
                  {attackIcon === 'none' ? (
                    <Ban className="w-4 h-4 text-[#7c6d56]" />
                  ) : (
                    <AttackStatIcon
                      icon={attackIcon}
                      color={attackIconColor}
                      sizePx={18}
                    />
                  )}
                </div>
              </div>
            </div>

            {attackStyleOpen && (
              <div className="mt-2 rounded-lg border border-[#5b472f] bg-[#13100d] p-2.5 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-wider text-[#cbb89a]">
                  <span>ATTACK ICON, COLOR, SIZE &amp; POS</span>
                  {(attackIcon !== 'sword' ||
                    attackColor ||
                    attackIconColor ||
                    attackSize !== 100 ||
                    attackOffsetX !== 0 ||
                    attackOffsetY !== 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAttackIcon('sword');
                        setAttackColor(undefined);
                        setAttackIconColor(undefined);
                        setAttackSize(100);
                        setAttackOffsetX(0);
                        setAttackOffsetY(0);
                        setSavedCard(null);
                      }}
                      className="text-[9.5px] text-amber-300 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Attack Icon Grid */}
                <div>
                  <span className="block text-[9.5px] text-[#b9a88e] mb-1">ICON</span>
                  <div className="grid grid-cols-4 gap-1">
                    {ATTACK_ICON_OPTIONS.map((opt) => {
                      const active = attackIcon === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.label}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setAttackIcon(opt.id);
                            setSavedCard(null);
                          }}
                          className={`px-1.5 py-1.5 rounded border flex items-center justify-center gap-1 text-[9px] font-display font-bold cursor-pointer transition-colors ${
                            active
                              ? 'border-amber-400 bg-[#2d2114] text-amber-100'
                              : 'border-[#3d3020] bg-[#0e0c0b] text-[#b9a88e] hover:border-[#7a603e]'
                          }`}
                        >
                          {opt.id === 'none' ? (
                            <span className="text-[8.5px]">NONE</span>
                          ) : (
                            <AttackStatIcon
                              icon={opt.id}
                              color={active ? attackIconColor : undefined}
                              sizePx={14}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Number & Icon Colors */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#2f251b]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-[#b9a88e]">
                      <span>VALUE COLOR</span>
                      <input
                        aria-label="Attack Value Color"
                        type="color"
                        value={attackColor || '#ffffff'}
                        onInput={(e) => {
                          setAttackColor((e.target as HTMLInputElement).value);
                          setSavedCard(null);
                        }}
                        onChange={(e) => {
                          setAttackColor(e.target.value);
                          setSavedCard(null);
                        }}
                        className="w-5 h-4 rounded border border-[#5b472f] bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {STAT_COLOR_SWATCHES.slice(0, 6).map((hex) => (
                        <button
                          key={`atk-num-${hex}`}
                          type="button"
                          aria-label={`Attack number color ${hex}`}
                          onClick={() => {
                            soundEngine.playClick();
                            setAttackColor(hex);
                            setSavedCard(null);
                          }}
                          className={`w-3.5 h-3.5 rounded border cursor-pointer ${
                            (attackColor || '').toLowerCase() === hex.toLowerCase()
                              ? 'border-amber-300 ring-1 ring-amber-300 scale-110'
                              : 'border-[#5b472f]'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-[#b9a88e]">
                      <span>ICON COLOR</span>
                      <input
                        aria-label="Attack Icon Color"
                        type="color"
                        value={attackIconColor || '#e2e8f0'}
                        onInput={(e) => {
                          setAttackIconColor((e.target as HTMLInputElement).value);
                          setSavedCard(null);
                        }}
                        onChange={(e) => {
                          setAttackIconColor(e.target.value);
                          setSavedCard(null);
                        }}
                        className="w-5 h-4 rounded border border-[#5b472f] bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {STAT_COLOR_SWATCHES.slice(0, 6).map((hex) => (
                        <button
                          key={`atk-ico-${hex}`}
                          type="button"
                          aria-label={`Attack icon color ${hex}`}
                          onClick={() => {
                            soundEngine.playClick();
                            setAttackIconColor(hex);
                            setSavedCard(null);
                          }}
                          className={`w-3.5 h-3.5 rounded border cursor-pointer ${
                            (attackIconColor || '').toLowerCase() === hex.toLowerCase()
                              ? 'border-amber-300 ring-1 ring-amber-300 scale-110'
                              : 'border-[#5b472f]'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Attack Size */}
                <div className="space-y-1 pt-1 border-t border-[#2f251b]">
                  <div className="flex items-center justify-between text-[9.5px] text-[#b9a88e]">
                    <span>SIZE</span>
                    <div className="flex items-center gap-1">
                      <input
                        aria-label="Attack Size Percentage"
                        type="number"
                        min={60}
                        max={160}
                        step={1}
                        value={attackSize}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (Number.isFinite(parsed)) {
                            setAttackSize(clampNumber(parsed, 60, 160));
                            setSavedCard(null);
                          }
                        }}
                        className="w-12 rounded border border-[#453523] bg-[#0e0c0b] px-1 py-0.5 text-right text-[10px] font-mono-nums text-amber-200 focus:outline-none focus:border-amber-400"
                      />
                      <span className="text-[9px] text-[#8f7f69]">%</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease attack size"
                      onClick={() => {
                        soundEngine.playClick();
                        setAttackSize((v) => clampNumber(v - 2, 60, 160));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      aria-label="Attack Size Slider"
                      type="range"
                      min={60}
                      max={160}
                      step={1}
                      value={attackSize}
                      onChange={(e) => {
                        setAttackSize(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider flex-1 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Increase attack size"
                      onClick={() => {
                        soundEngine.playClick();
                        setAttackSize((v) => clampNumber(v + 2, 60, 160));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Attack X / Y Position */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#2f251b]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-[#b9a88e]">
                      <span>POS X</span>
                      <span className="font-mono-nums text-amber-200">{attackOffsetX}px</span>
                    </div>
                    <input
                      aria-label="Attack Position X"
                      type="range"
                      min={-24}
                      max={24}
                      step={1}
                      value={attackOffsetX}
                      onChange={(e) => {
                        setAttackOffsetX(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider w-full cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-[#b9a88e]">
                      <span>POS Y</span>
                      <span className="font-mono-nums text-amber-200">{attackOffsetY}px</span>
                    </div>
                    <input
                      aria-label="Attack Position Y"
                      type="range"
                      min={-24}
                      max={24}
                      step={1}
                      value={attackOffsetY}
                      onChange={(e) => {
                        setAttackOffsetY(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider w-full cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Base Health + Icon, Color, Size & Position */}
          <div className={cardType === 'spell' ? 'opacity-45 pointer-events-none select-none' : ''}>
            <span className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1.5">
              BASE HEALTH {cardType === 'spell' ? '(N/A FOR SPELLS)' : ''}
            </span>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center rounded-md border border-[#5b472f] bg-[#0e0c0b] overflow-hidden">
                <button
                  type="button"
                  aria-label="Decrease base health"
                  onClick={() => {
                    soundEngine.playClick();
                    setHealth((v) => clampStatValue(v - 5, 1, 1000, 0));
                    setSavedCard(null);
                  }}
                  className="px-2 py-2 bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer border-r border-[#453523]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  aria-label="Base Health"
                  type="number"
                  min={1}
                  max={1000}
                  step={1}
                  value={Math.round(health)}
                  onChange={(e) => {
                    setHealth(clampStatValue(Number(e.target.value) || 1, 1, 1000, 0));
                    setSavedCard(null);
                  }}
                  className="w-16 bg-transparent text-center font-display text-sm font-bold tabular-nums focus:outline-none"
                  style={{ color: healthColor || '#ffffff' }}
                />
                <button
                  type="button"
                  aria-label="Increase base health"
                  onClick={() => {
                    soundEngine.playClick();
                    setHealth((v) => clampStatValue(v + 5, 1, 1000, 0));
                    setSavedCard(null);
                  }}
                  className="px-2 py-2 bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer border-l border-[#453523]"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-expanded={healthStyleOpen}
                  aria-label="Customize health icon, color, size and position"
                  onClick={() => {
                    soundEngine.playClick();
                    setHealthStyleOpen((v) => !v);
                  }}
                  title="Customize HEALTH Icon, Color, Size & Position"
                  className={`px-2 py-2 rounded-md border text-[9.5px] font-display font-bold tracking-wider inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    healthStyleOpen ||
                    healthIcon !== 'heart' ||
                    healthColor ||
                    healthIconColor ||
                    healthSize !== 100 ||
                    healthOffsetX !== 0 ||
                    healthOffsetY !== 0
                      ? 'border-amber-400 bg-gradient-to-b from-[#3d2c19] to-[#20160d] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                      : 'border-[#5b472f] bg-[#171310] hover:border-amber-400 text-[#d8c7ab]'
                  }`}
                >
                  <Palette className="w-3 h-3 text-amber-300" />
                  <span>
                    {healthSize !== 100
                      ? `${healthSize}%`
                      : healthOffsetX !== 0 || healthOffsetY !== 0
                      ? `${healthOffsetX >= 0 ? '+' : ''}${healthOffsetX},${healthOffsetY >= 0 ? '+' : ''}${healthOffsetY}`
                      : 'STYLE'}
                  </span>
                </button>

                <div className="w-9 h-9 rounded-lg border border-[#4f3e2a] bg-[#16120e] flex items-center justify-center shrink-0">
                  {healthIcon === 'none' ? (
                    <Ban className="w-4 h-4 text-[#7c6d56]" />
                  ) : (
                    <HealthStatIcon
                      icon={healthIcon}
                      color={healthIconColor}
                      sizePx={18}
                    />
                  )}
                </div>
              </div>
            </div>

            {healthStyleOpen && (
              <div className="mt-2 rounded-lg border border-[#5b472f] bg-[#13100d] p-2.5 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-wider text-[#cbb89a]">
                  <span>HEALTH ICON, COLOR, SIZE &amp; POS</span>
                  {(healthIcon !== 'heart' ||
                    healthColor ||
                    healthIconColor ||
                    healthSize !== 100 ||
                    healthOffsetX !== 0 ||
                    healthOffsetY !== 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setHealthIcon('heart');
                        setHealthColor(undefined);
                        setHealthIconColor(undefined);
                        setHealthSize(100);
                        setHealthOffsetX(0);
                        setHealthOffsetY(0);
                        setSavedCard(null);
                      }}
                      className="text-[9.5px] text-amber-300 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Health Icon Grid */}
                <div>
                  <span className="block text-[9.5px] text-[#b9a88e] mb-1">ICON</span>
                  <div className="grid grid-cols-4 gap-1">
                    {HEALTH_ICON_OPTIONS.map((opt) => {
                      const active = healthIcon === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          title={opt.label}
                          aria-pressed={active}
                          onClick={() => {
                            soundEngine.playClick();
                            setHealthIcon(opt.id);
                            setSavedCard(null);
                          }}
                          className={`px-1.5 py-1.5 rounded border flex items-center justify-center gap-1 text-[9px] font-display font-bold cursor-pointer transition-colors ${
                            active
                              ? 'border-amber-400 bg-[#2d2114] text-amber-100'
                              : 'border-[#3d3020] bg-[#0e0c0b] text-[#b9a88e] hover:border-[#7a603e]'
                          }`}
                        >
                          {opt.id === 'none' ? (
                            <span className="text-[8.5px]">NONE</span>
                          ) : (
                            <HealthStatIcon
                              icon={opt.id}
                              color={active ? healthIconColor : undefined}
                              sizePx={14}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Number & Icon Colors */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#2f251b]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-[#b9a88e]">
                      <span>VALUE COLOR</span>
                      <input
                        aria-label="Health Value Color"
                        type="color"
                        value={healthColor || '#ffffff'}
                        onInput={(e) => {
                          setHealthColor((e.target as HTMLInputElement).value);
                          setSavedCard(null);
                        }}
                        onChange={(e) => {
                          setHealthColor(e.target.value);
                          setSavedCard(null);
                        }}
                        className="w-5 h-4 rounded border border-[#5b472f] bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {STAT_COLOR_SWATCHES.slice(0, 6).map((hex) => (
                        <button
                          key={`hp-num-${hex}`}
                          type="button"
                          aria-label={`Health number color ${hex}`}
                          onClick={() => {
                            soundEngine.playClick();
                            setHealthColor(hex);
                            setSavedCard(null);
                          }}
                          className={`w-3.5 h-3.5 rounded border cursor-pointer ${
                            (healthColor || '').toLowerCase() === hex.toLowerCase()
                              ? 'border-amber-300 ring-1 ring-amber-300 scale-110'
                              : 'border-[#5b472f]'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-[#b9a88e]">
                      <span>ICON COLOR</span>
                      <input
                        aria-label="Health Icon Color"
                        type="color"
                        value={healthIconColor || '#f43f5e'}
                        onInput={(e) => {
                          setHealthIconColor((e.target as HTMLInputElement).value);
                          setSavedCard(null);
                        }}
                        onChange={(e) => {
                          setHealthIconColor(e.target.value);
                          setSavedCard(null);
                        }}
                        className="w-5 h-4 rounded border border-[#5b472f] bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {[
                        '#f43f5e',
                        '#ef4444',
                        '#22c55e',
                        '#38bdf8',
                        '#fbbf24',
                        '#ffffff',
                      ].map((hex) => (
                        <button
                          key={`hp-ico-${hex}`}
                          type="button"
                          aria-label={`Health icon color ${hex}`}
                          onClick={() => {
                            soundEngine.playClick();
                            setHealthIconColor(hex);
                            setSavedCard(null);
                          }}
                          className={`w-3.5 h-3.5 rounded border cursor-pointer ${
                            (healthIconColor || '').toLowerCase() === hex.toLowerCase()
                              ? 'border-amber-300 ring-1 ring-amber-300 scale-110'
                              : 'border-[#5b472f]'
                          }`}
                          style={{ background: hex }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Health Size */}
                <div className="space-y-1 pt-1 border-t border-[#2f251b]">
                  <div className="flex items-center justify-between text-[9.5px] text-[#b9a88e]">
                    <span>SIZE</span>
                    <div className="flex items-center gap-1">
                      <input
                        aria-label="Health Size Percentage"
                        type="number"
                        min={60}
                        max={160}
                        step={1}
                        value={healthSize}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (Number.isFinite(parsed)) {
                            setHealthSize(clampNumber(parsed, 60, 160));
                            setSavedCard(null);
                          }
                        }}
                        className="w-12 rounded border border-[#453523] bg-[#0e0c0b] px-1 py-0.5 text-right text-[10px] font-mono-nums text-amber-200 focus:outline-none focus:border-amber-400"
                      />
                      <span className="text-[9px] text-[#8f7f69]">%</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease health size"
                      onClick={() => {
                        soundEngine.playClick();
                        setHealthSize((v) => clampNumber(v - 2, 60, 160));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      aria-label="Health Size Slider"
                      type="range"
                      min={60}
                      max={160}
                      step={1}
                      value={healthSize}
                      onChange={(e) => {
                        setHealthSize(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider flex-1 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Increase health size"
                      onClick={() => {
                        soundEngine.playClick();
                        setHealthSize((v) => clampNumber(v + 2, 60, 160));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Health X / Y Position */}
                <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#2f251b]">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-[#b9a88e]">
                      <span>POS X</span>
                      <span className="font-mono-nums text-amber-200">{healthOffsetX}px</span>
                    </div>
                    <input
                      aria-label="Health Position X"
                      type="range"
                      min={-24}
                      max={24}
                      step={1}
                      value={healthOffsetX}
                      onChange={(e) => {
                        setHealthOffsetX(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider w-full cursor-pointer"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] text-[#b9a88e]">
                      <span>POS Y</span>
                      <span className="font-mono-nums text-amber-200">{healthOffsetY}px</span>
                    </div>
                    <input
                      aria-label="Health Position Y"
                      type="range"
                      min={-24}
                      max={24}
                      step={1}
                      value={healthOffsetY}
                      onChange={(e) => {
                        setHealthOffsetY(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider w-full cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Evolution Level Stat Scaler (Lv 1–6 · +5/+25/+3 ×1.35 per level) */}
          {(() => {
            const progressionRows = computeEvolutionStatProgression();
            return (
              <div className="rounded-lg border border-[#4a3a27] bg-[#13100d] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[9.5px] font-bold tracking-[0.12em] text-amber-200">
                    EVOLUTION STAT SCALING (LV 1–6)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setStatScalingTableOpen((v) => !v);
                    }}
                    className="text-[9px] font-display font-bold tracking-wider text-amber-300/90 hover:text-amber-200 underline cursor-pointer"
                  >
                    {statScalingTableOpen ? 'Hide Table' : 'Table'}
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-1">
                  {progressionRows.map((row) => {
                    const isMatched =
                      Math.round(attack) === row.attack &&
                      Math.round(health) === row.health &&
                      Math.round(power) === row.power;
                    return (
                      <button
                        key={row.level}
                        type="button"
                        title={`Lv ${row.level}: ATK ${formatStatDisplay(row.attack)} / HP ${formatStatDisplay(row.health)} / PWR ${formatStatDisplay(row.power)}`}
                        onClick={() => {
                          soundEngine.playClick();
                          setAttack(row.attack);
                          setHealth(row.health);
                          setPower(row.power);
                          setSavedCard(null);
                        }}
                        className={`rounded border py-1 text-[9.5px] font-display font-bold tracking-wider cursor-pointer transition-all ${
                          isMatched
                            ? 'border-amber-400 bg-[#362613] text-amber-100 shadow-[0_0_8px_rgba(251,191,36,0.3)]'
                            : 'border-[#3d3020] bg-[#0e0c0b] text-[#cbb89a] hover:border-amber-400/70'
                        }`}
                      >
                        LV {row.level}
                      </button>
                    );
                  })}
                </div>

                {statScalingTableOpen && (
                  <div className="rounded border border-[#3a2d1e] bg-[#0b0a09] overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[9.5px] font-mono-nums">
                      <thead>
                        <tr className="border-b border-[#2e2418] text-[#9b8c76]">
                          <th className="py-1 px-1.5 font-display">LVL</th>
                          <th className="py-1 px-1.5 font-display">ATK</th>
                          <th className="py-1 px-1.5 font-display">HP</th>
                          <th className="py-1 px-1.5 font-display">PWR</th>
                        </tr>
                      </thead>
                      <tbody>
                        {progressionRows.map((row) => (
                          <tr
                            key={`row-${row.level}`}
                            onClick={() => {
                              soundEngine.playClick();
                              setAttack(row.attack);
                              setHealth(row.health);
                              setPower(row.power);
                              setSavedCard(null);
                            }}
                            className="border-b border-[#211a11] last:border-b-0 hover:bg-[#1e1710] cursor-pointer text-[#e9dec8]"
                          >
                            <td className="py-1 px-1.5 font-bold text-amber-200">Lv {row.level}</td>
                            <td className="py-1 px-1.5 whitespace-nowrap">
                              {formatStatDisplay(row.attack)}{' '}
                              <span className="text-[#8e7f68]">
                                ({row.level === 1 ? 'base' : `+${formatStatDisplay(row.attackGain)}`})
                              </span>
                            </td>
                            <td className="py-1 px-1.5 whitespace-nowrap">
                              {formatStatDisplay(row.health)}{' '}
                              <span className="text-[#8e7f68]">
                                ({row.level === 1 ? 'base' : `+${formatStatDisplay(row.healthGain)}`})
                              </span>
                            </td>
                            <td className="py-1 px-1.5 whitespace-nowrap">
                              {formatStatDisplay(row.power)}{' '}
                              <span className="text-[#8e7f68]">
                                ({row.level === 1 ? 'base' : `+${formatStatDisplay(row.powerGain)}`})
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Select Frame */}
          <div>
            <label
              htmlFor="forge-select-frame"
              className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1.5"
            >
              SELECT FRAME
            </label>
            <div className="flex items-center gap-2">
              <select
                id="forge-select-frame"
                value={cardFrame}
                onChange={(e) => {
                  soundEngine.playClick();
                  setCardFrame(e.target.value as CardFrameId);
                  setSavedCard(null);
                }}
                className="flex-1 min-w-0 rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs font-semibold text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                {CARD_FRAME_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#151210]">
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCardFrame('default');
                  setSavedCard(null);
                }}
                title="Reset to - DEFAULT - frame"
                className="px-2.5 py-2 rounded-md border border-[#5b472f] bg-[#171310] hover:border-amber-400 text-[10px] font-display font-bold tracking-wider text-[#d8c7ab] cursor-pointer whitespace-nowrap"
              >
                - DEFAULT -
              </button>

              <FrameShapeSwatch frameId={cardFrame} />
            </div>
            <p className="text-[10px] text-[#9b8c76] mt-1 truncate">
              {activeFrameSpec.subtitle}
            </p>
          </div>

          {/* Card Style */}
          <div>
            <label
              htmlFor="forge-card-style"
              className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1"
            >
              CARD STYLE
            </label>
            <select
              id="forge-card-style"
              value={cardStyle}
              onChange={(e) => {
                soundEngine.playClick();
                setCardStyle(e.target.value as CardStyleId);
                setSavedCard(null);
              }}
              className="w-full rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs font-semibold text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
            >
              {CARD_STYLE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id} className="bg-[#151210]">
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="text-[10px] text-[#9b8c76] mt-1">
              {CARD_STYLE_OPTIONS.find((s) => s.id === cardStyle)?.description}
            </p>
          </div>

          {/* Center Crest Button */}
          <div>
            <label
              htmlFor="forge-crest-button"
              className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1"
            >
              CENTER CREST BUTTON
            </label>
            <div className="flex items-center gap-2">
              <select
                id="forge-crest-button"
                value={crestButton}
                onChange={(e) => {
                  soundEngine.playClick();
                  setCrestButton(e.target.value as CrestButtonId);
                  setSavedCard(null);
                }}
                className="flex-1 min-w-0 rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs font-semibold text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                {CREST_BUTTON_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#151210]">
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setCrestButton('default');
                  setSavedCard(null);
                }}
                title="Reset to - DEFAULT - rarity button"
                className="px-2.5 py-2 rounded-md border border-[#5b472f] bg-[#171310] hover:border-amber-400 text-[10px] font-display font-bold tracking-wider text-[#d8c7ab] cursor-pointer whitespace-nowrap"
              >
                - DEFAULT -
              </button>

              <div className="w-11 h-9 rounded-md border border-[#3e3020] bg-[#0e0c0b] flex items-center justify-center shrink-0">
                {crestButton === 'default' ? (
                  <div className="scale-[0.75] origin-center">
                    <RarityGemIcon rarity={rarity} />
                  </div>
                ) : (
                  <CrestButtonEmblem crestButton={crestButton} rarity={rarity} sizePx={24} />
                )}
              </div>
            </div>
            <p className="text-[10px] text-[#9b8c76] mt-1 truncate">
              {activeCrestButtonSpec.description}
            </p>
          </div>

          {/* Power Style */}
          <div>
            <label
              htmlFor="forge-power-style"
              className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1"
            >
              POWER STYLE
            </label>
            <div className="flex items-center gap-2">
              <select
                id="forge-power-style"
                value={powerStyle}
                onChange={(e) => {
                  soundEngine.playClick();
                  setPowerStyle(e.target.value as PowerStyleId);
                  setSavedCard(null);
                }}
                className="flex-1 min-w-0 rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs font-semibold text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                {POWER_STYLE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#151210]">
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="w-11 h-11 rounded-md border border-[#3e3020] bg-[#0e0c0b] flex items-center justify-center overflow-hidden shrink-0">
                <PowerBadgeVisual
                  powerStyle={powerStyle}
                  value={power}
                  sizePx={30}
                  valueSizePx={12}
                />
              </div>
            </div>
            <p className="text-[10px] text-[#9b8c76] mt-1 truncate">
              {activePowerSpec.description}
            </p>
          </div>

          {/* Type Shape & Size */}
          <div className="mt-auto">
            <label
              htmlFor="forge-type-shape"
              className="block font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a] mb-1"
            >
              TYPE SHAPE
            </label>
            <div className="flex items-center gap-2">
              <select
                id="forge-type-shape"
                value={typeShape}
                onChange={(e) => {
                  soundEngine.playClick();
                  setTypeShape(e.target.value as TypeShapeId);
                  setSavedCard(null);
                }}
                className="flex-1 min-w-0 rounded-md border border-[#5b472f] bg-[#0e0c0b] px-3 py-2 text-xs font-semibold text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                {TYPE_SHAPE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#151210]">
                    {opt.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                aria-expanded={typeResizeOpen}
                aria-label="Resize and position element emblem"
                onClick={() => {
                  soundEngine.playClick();
                  setTypeResizeOpen((v) => !v);
                }}
                title="Adjust Element / Type Emblem Size & Position"
                className={`px-2.5 py-2 rounded-md border text-[10px] font-display font-bold tracking-wider flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  typeResizeOpen ||
                  typeWidth !== 100 ||
                  typeHeight !== 100 ||
                  typeOffsetX !== 0 ||
                  typeOffsetY !== 0
                    ? 'border-amber-400 bg-gradient-to-b from-[#3d2c19] to-[#20160d] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                    : 'border-[#5b472f] bg-[#171310] hover:border-amber-400 text-[#d8c7ab]'
                }`}
              >
                <Maximize2 className="w-3 h-3 text-amber-300" />
                <span>
                  {typeWidth !== 100 || typeHeight !== 100
                    ? `${typeWidth}×${typeHeight}`
                    : typeOffsetX !== 0 || typeOffsetY !== 0
                    ? `${typeOffsetX >= 0 ? '+' : ''}${typeOffsetX},${typeOffsetY >= 0 ? '+' : ''}${typeOffsetY}`
                    : 'SIZE / POS'}
                </span>
              </button>

              <div className="w-11 h-11 rounded-md border border-[#3e3020] bg-[#0e0c0b] flex items-center justify-center overflow-hidden shrink-0">
                <div
                  className="flex items-center justify-center"
                  style={{
                    transform: `translate(${Math.round(typeOffsetX * 0.18)}px, ${Math.round(
                      typeOffsetY * 0.18
                    )}px) scale(${Math.min(
                      1,
                      34 / Math.max(26 * (typeWidth / 100), 26 * (typeHeight / 100))
                    )})`,
                  }}
                >
                  <ElementEmblem
                    element={primaryElement}
                    secondaryElement={secondaryElement}
                    shape={typeShape}
                    scaleX={typeWidth / 100}
                    scaleY={typeHeight / 100}
                    sizePx={26}
                    className="shrink-0"
                  />
                </div>
              </div>
            </div>

            {typeResizeOpen && (
              <div className="mt-2 rounded-lg border border-[#5b472f] bg-[#13100d] p-2.5 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-wider text-[#cbb89a]">
                  <span>ELEMENT SIZE &amp; POSITION</span>
                  {(typeWidth !== 100 ||
                    typeHeight !== 100 ||
                    typeOffsetX !== 0 ||
                    typeOffsetY !== 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeWidth(100);
                        setTypeHeight(100);
                        setTypeOffsetX(0);
                        setTypeOffsetY(0);
                        setSavedCard(null);
                      }}
                      className="text-[9.5px] text-amber-300 hover:underline cursor-pointer"
                    >
                      Reset
                    </button>
                  )}
                </div>

                {/* Element Width */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[9.5px] text-[#b9a88e]">
                    <span>WIDTH</span>
                    <div className="flex items-center gap-1">
                      <input
                        aria-label="Element Width Percentage"
                        type="number"
                        min={25}
                        max={300}
                        step={1}
                        value={typeWidth}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (Number.isFinite(parsed)) {
                            setTypeWidth(clampNumber(parsed, 25, 300));
                            setSavedCard(null);
                          }
                        }}
                        className="w-14 rounded border border-[#453523] bg-[#0e0c0b] px-1.5 py-0.5 text-right text-[10px] font-mono-nums text-amber-200 focus:outline-none focus:border-amber-400"
                      />
                      <span className="text-[9px] text-[#8f7f69]">%</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease element width"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeWidth((v) => clampNumber(v - 1, 25, 300));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      aria-label="Element Emblem Width"
                      type="range"
                      min={25}
                      max={300}
                      step={1}
                      value={typeWidth}
                      onChange={(e) => {
                        setTypeWidth(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider flex-1 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Increase element width"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeWidth((v) => clampNumber(v + 1, 25, 300));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Element Height */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[9.5px] text-[#b9a88e]">
                    <span>HEIGHT</span>
                    <div className="flex items-center gap-1">
                      <input
                        aria-label="Element Height Percentage"
                        type="number"
                        min={25}
                        max={300}
                        step={1}
                        value={typeHeight}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (Number.isFinite(parsed)) {
                            setTypeHeight(clampNumber(parsed, 25, 300));
                            setSavedCard(null);
                          }
                        }}
                        className="w-14 rounded border border-[#453523] bg-[#0e0c0b] px-1.5 py-0.5 text-right text-[10px] font-mono-nums text-amber-200 focus:outline-none focus:border-amber-400"
                      />
                      <span className="text-[9px] text-[#8f7f69]">%</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Decrease element height"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeHeight((v) => clampNumber(v - 1, 25, 300));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      aria-label="Element Emblem Height"
                      type="range"
                      min={25}
                      max={300}
                      step={1}
                      value={typeHeight}
                      onChange={(e) => {
                        setTypeHeight(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider flex-1 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Increase element height"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeHeight((v) => clampNumber(v + 1, 25, 300));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Element Position X */}
                <div className="space-y-1 pt-1.5 border-t border-[#2f251b]">
                  <div className="flex items-center justify-between text-[9.5px] text-[#b9a88e]">
                    <span>POSITION X (LEFT / RIGHT)</span>
                    <div className="flex items-center gap-1">
                      <input
                        aria-label="Element Position X"
                        type="number"
                        min={-40}
                        max={40}
                        step={1}
                        value={typeOffsetX}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (Number.isFinite(parsed)) {
                            setTypeOffsetX(clampNumber(parsed, -40, 40));
                            setSavedCard(null);
                          }
                        }}
                        className="w-14 rounded border border-[#453523] bg-[#0e0c0b] px-1.5 py-0.5 text-right text-[10px] font-mono-nums text-amber-200 focus:outline-none focus:border-amber-400"
                      />
                      <span className="text-[9px] text-[#8f7f69]">px</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Move element left"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeOffsetX((v) => clampNumber(v - 1, -40, 40));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      aria-label="Element Emblem Offset X"
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={typeOffsetX}
                      onChange={(e) => {
                        setTypeOffsetX(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider flex-1 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Move element right"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeOffsetX((v) => clampNumber(v + 1, -40, 40));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Element Position Y */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[9.5px] text-[#b9a88e]">
                    <span>POSITION Y (UP / DOWN)</span>
                    <div className="flex items-center gap-1">
                      <input
                        aria-label="Element Position Y"
                        type="number"
                        min={-40}
                        max={40}
                        step={1}
                        value={typeOffsetY}
                        onChange={(e) => {
                          const parsed = Number(e.target.value);
                          if (Number.isFinite(parsed)) {
                            setTypeOffsetY(clampNumber(parsed, -40, 40));
                            setSavedCard(null);
                          }
                        }}
                        className="w-14 rounded border border-[#453523] bg-[#0e0c0b] px-1.5 py-0.5 text-right text-[10px] font-mono-nums text-amber-200 focus:outline-none focus:border-amber-400"
                      />
                      <span className="text-[9px] text-[#8f7f69]">px</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label="Move element up"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeOffsetY((v) => clampNumber(v - 1, -40, 40));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      aria-label="Element Emblem Offset Y"
                      type="range"
                      min={-40}
                      max={40}
                      step={1}
                      value={typeOffsetY}
                      onChange={(e) => {
                        setTypeOffsetY(Number(e.target.value));
                        setSavedCard(null);
                      }}
                      className="fantasy-slider flex-1 cursor-pointer"
                    />
                    <button
                      type="button"
                      aria-label="Move element down"
                      onClick={() => {
                        soundEngine.playClick();
                        setTypeOffsetY((v) => clampNumber(v + 1, -40, 40));
                        setSavedCard(null);
                      }}
                      className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            <p className="text-[10px] text-[#9b8c76] mt-1 truncate">
              {activeTypeShapeSpec.description}
            </p>
          </div>
        </section>

        {/* ================= 3. PORTRAIT & ARTWORK SELECTION ================= */}
        <section className="xl:sticky xl:top-4 rounded-xl border border-[#6e5635] bg-gradient-to-b from-[#1a1511] to-[#110f0d] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.65)] flex flex-col gap-3">
          <h3 className="font-display text-sm font-bold tracking-wider text-[#f3cf88] border-b border-[#3f3122] pb-2">
            3. PORTRAIT &amp; ARTWORK SELECTION
          </h3>

          {/* Upload Custom Artwork */}
          <div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadArtwork}
              className="hidden"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  fileInputRef.current?.click();
                }}
                className="flex-1 rounded-lg border border-dashed border-[#7a603e] bg-[#16120f] hover:border-amber-400 hover:bg-[#201912] px-3 py-2.5 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors"
              >
                <span className="inline-flex items-center gap-1.5 font-display text-[11px] font-bold tracking-wider text-amber-200">
                  <Upload className="w-3.5 h-3.5 text-amber-300" />
                  UPLOAD CUSTOM ARTWORK
                </span>
                <span className="text-[9.5px] text-[#9c8c75]">(PNG / JPG)</span>
              </button>

              {customArtUrl && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setCustomArtUrl('');
                  }}
                  title="Clear uploaded portrait"
                  className="p-2.5 rounded-lg border border-rose-500/60 bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Gallery Selector Input (optimized — mounts only the active portrait preview) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="forge-photo-gallery-select"
                className="font-display text-[10px] font-bold tracking-[0.14em] text-[#cbb89a]"
              >
                OR CHOOSE FROM GALLERY
              </label>
              <span className="font-mono-nums text-[9.5px] text-amber-300/90">
                {filteredGalleryOptions.length} / {ART_PRESET_OPTIONS.length}
              </span>
            </div>

            <div className="relative">
              <Search className="w-3 h-3 text-[#9b8c76] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={gallerySearch}
                onChange={(e) => setGallerySearch(e.target.value)}
                placeholder="Filter portraits by name or level..."
                aria-label="Filter gallery photos"
                className="w-full rounded-md border border-[#4a3a27] bg-[#0e0c0b] pl-7 pr-7 py-1 text-[11px] text-[#f5ebd6] placeholder:text-[#6e614e] focus:outline-none focus:border-amber-400"
              />
              {gallerySearch && (
                <button
                  type="button"
                  onClick={() => setGallerySearch('')}
                  aria-label="Clear gallery filter"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#9b8c76] hover:text-amber-200 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2.5 rounded-lg border border-[#3f3122] bg-[#0d0a08]/90 p-2">
              <div className="w-16 h-16 shrink-0 rounded-md overflow-hidden border border-amber-400/50 bg-[#0b0d12]">
                <FantasyArt
                  artKey={artKey}
                  customArtUrl={customArtUrl || undefined}
                  cachedArtMap={cachedArtMap}
                  alt={GALLERY_PORTRAIT_META[artKey] ?? artKey}
                />
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <select
                  id="forge-photo-gallery-select"
                  data-testid="forge-photo-gallery-select"
                  aria-label="Select character portrait from gallery"
                  value={!customArtUrl ? artKey : ''}
                  onChange={(e) => {
                    const nextKey = e.target.value as ArtPresetKey;
                    if (!nextKey) return;
                    soundEngine.playClick();
                    setCustomArtUrl('');
                    setArtKey(nextKey);
                    setSavedCard(null);
                  }}
                  className="w-full rounded-md border border-[#594429] bg-[#16120e] px-2.5 py-2 text-xs text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  {customArtUrl && (
                    <option value="">Custom Uploaded Portrait (active)</option>
                  )}
                  {filteredGalleryOptions.length === 0 ? (
                    <option value="" disabled>
                      No portraits match filter
                    </option>
                  ) : (
                    filteredGalleryOptions.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {GALLERY_PORTRAIT_META[opt.key] ?? opt.label}
                      </option>
                    ))
                  )}
                </select>
                <p className="text-[9.5px] text-[#8f7f69] truncate">
                  Active: {customArtUrl ? 'Custom Upload' : (GALLERY_PORTRAIT_META[artKey] ?? artKey)}
                </p>
              </div>
            </div>
          </div>

          {/* Portrait Scale & Pan */}
          <div className="pt-1 border-t border-[#3a2d1f] space-y-2.5">
            <div>
              <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-wider text-[#cbb89a] mb-1">
                <span>PORTRAIT SCALE: {artScale}%</span>
                {(artScale !== 100 || artPanX !== 0 || artPanY !== 0) && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setArtScale(100);
                      setArtPanX(0);
                      setArtPanY(0);
                    }}
                    className="text-[9.5px] text-amber-300 hover:underline cursor-pointer"
                  >
                    Reset Framing
                  </button>
                )}
              </div>
              <input
                aria-label="Portrait Scale"
                type="range"
                min={80}
                max={150}
                step={5}
                value={artScale}
                onChange={(e) => setArtScale(Number(e.target.value))}
                className="fantasy-slider w-full cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-wider text-[#cbb89a] mb-1">
                <span>PORTRAIT PAN (X/Y)</span>
                <span className="font-mono-nums text-[10px] text-amber-200/90">
                  {artPanX}% / {artPanY}%
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  aria-label="Portrait Pan X"
                  type="range"
                  min={-40}
                  max={40}
                  step={2}
                  value={artPanX}
                  onChange={(e) => setArtPanX(Number(e.target.value))}
                  className="fantasy-slider w-full cursor-pointer"
                />
                <input
                  aria-label="Portrait Pan Y"
                  type="range"
                  min={-40}
                  max={40}
                  step={2}
                  value={artPanY}
                  onChange={(e) => setArtPanY(Number(e.target.value))}
                  className="fantasy-slider w-full cursor-pointer"
                />
              </div>
            </div>
          </div>
        </section>

        {/* ================= 4. LIVE CARD FORGE PREVIEW ================= */}
        <section className="xl:sticky xl:top-4 rounded-xl border border-[#6e5635] bg-gradient-to-b from-[#1a1511] to-[#110f0d] p-4 shadow-[0_12px_30px_rgba(0,0,0,0.65)] flex flex-col items-center gap-3">
          <h3 className="self-start font-display text-sm font-bold tracking-wider text-[#f3cf88] border-b border-[#3f3122] pb-2 w-full">
            4. LIVE CARD FORGE PREVIEW
          </h3>

          {/* Card & Saved Forge Presets */}
          <div className="w-full rounded-lg border border-[#5b472f] bg-[#13100d]/95 px-3 py-2.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[10px] font-display font-bold tracking-wider text-[#cbb89a]">
              <span>FORGE PRESETS</span>
              <span className="font-mono-nums text-[9.5px] text-amber-300/90">
                {totalPresetCount} READY
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPresetsPreviewModalOpen(true);
              }}
              className="w-full py-2 px-3 rounded-lg border border-amber-400/75 bg-gradient-to-b from-[#3d2d18] to-[#21170c] hover:border-amber-300 hover:brightness-110 font-display text-[10.5px] font-extrabold tracking-wider text-amber-100 flex items-center justify-between gap-2 cursor-pointer shadow-[0_0_14px_rgba(245,158,11,0.2)] transition-all"
            >
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                <LayoutGrid className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="truncate">FULL CHARACTERS PRESETS PREVIEW</span>
              </span>
              <span className="px-1.5 py-0.5 rounded bg-black/50 border border-amber-400/40 font-mono-nums text-[9px] text-amber-200 shrink-0">
                {evolutionFamilies.length} SETS · {totalPresetCount}
              </span>
            </button>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                maxLength={28}
                aria-label="Forge Preset Name"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSavePreset();
                  }
                }}
                placeholder="Save preset name (e.g. Boss Tank)"
                className="flex-1 min-w-0 rounded border border-[#4a3a27] bg-[#0e0c0b] px-2 py-1 text-[11px] text-[#f5ebd6] placeholder:text-[#6e614e] focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={handleSavePreset}
                title="Save current card configuration as reusable preset"
                className="px-2.5 py-1 rounded border border-amber-500/70 bg-gradient-to-b from-[#453118] to-[#261a0c] hover:border-amber-300 text-[10px] font-display font-bold tracking-wider text-amber-100 inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <BookmarkPlus className="w-3 h-3 text-amber-300" />
                <span>SAVE</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Load Forge Preset"
                value={selectedPresetId}
                onChange={(e) => handleApplyPreset(e.target.value)}
                className="flex-1 min-w-0 rounded border border-[#4a3a27] bg-[#0e0c0b] px-2 py-1 text-[11px] text-[#f5ebd6] focus:outline-none focus:border-amber-400 cursor-pointer"
              >
                <option value="" className="bg-[#151210]">
                  — Choose a card or saved preset —
                </option>
                {spellScrollCardPresets.length > 0 && (
                  <optgroup label="SPELL SCROLLS · EXTRACT S" className="bg-[#151210] text-emerald-300">
                    {spellScrollCardPresets.map((c) => (
                      <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                        {c.isCustom ? '★ ' : '✦ '}
                        {c.name} · P{formatStatDisplay(c.power)} · {c.spellSchool ?? 'SPELL'}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="THE EXTRACT X · TERRABANE (LVL 1 – 6)" className="bg-[#151210] text-amber-300">
                  {terrabaneCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · BLIGHTFANG (LVL 1 – 6)" className="bg-[#151210] text-emerald-300">
                  {blightfangCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · DAWNBLADE (LVL 1 – 6)" className="bg-[#151210] text-yellow-200">
                  {dawnbladeCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · DUSKWEAVER (LVL 1 – 6)" className="bg-[#151210] text-violet-300">
                  {duskweaverCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · CRIMSONHORN (LVL 1 – 6)" className="bg-[#151210] text-rose-300">
                  {crimsonhornCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · VOLTREAVER (LVL 1 – 6)" className="bg-[#151210] text-indigo-300">
                  {voltreaverCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · FROSTVEIL (LVL 1 – 6)" className="bg-[#151210] text-sky-300">
                  {frostveilCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · IRONCLAD (LVL 1 – 6)" className="bg-[#151210] text-sky-200">
                  {ironcladCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · EMBERFANG (LVL 1 – 6)" className="bg-[#151210] text-orange-300">
                  {emberfangCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · TIDEMIR (LVL 1 – 6)" className="bg-[#151210] text-cyan-300">
                  {tidemirCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · ZEPHYRA (LVL 1 – 6)" className="bg-[#151210] text-teal-300">
                  {zephyraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · GRAVEHOWL (LVL 1 – 6)" className="bg-[#151210] text-fuchsia-300">
                  {gravehowlCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · IRONVOW (LVL 1 – 6)" className="bg-[#151210] text-amber-200">
                  {ironvowCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · PYRESOUL (LVL 1 – 6)" className="bg-[#151210] text-orange-200">
                  {pyresoulCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · DRAKOS (LVL 1 – 6)" className="bg-[#151210] text-orange-300">
                  {drakosCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · VALORIS (LVL 1 – 6)" className="bg-[#151210] text-yellow-200">
                  {valorisCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · UMBRIS (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {umbrisCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · SYLPHORA (LVL 1 – 6)" className="bg-[#151210] text-teal-300">
                  {sylphoraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · VORGRIM (LVL 1 – 6)" className="bg-[#151210] text-emerald-300">
                  {vorgrimCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · ASTRALON (LVL 1 – 6)" className="bg-[#151210] text-blue-300">
                  {astralonCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · MALAKOR (LVL 1 – 6)" className="bg-[#151210] text-red-300">
                  {malakorCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · NYXARIS (LVL 1 – 6)" className="bg-[#151210] text-emerald-300">
                  {nyxarisCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · THORNGUARD (LVL 1 – 6)" className="bg-[#151210] text-lime-300">
                  {thornguardCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · KRYOVEX (LVL 1 – 6)" className="bg-[#151210] text-sky-300">
                  {kryovexCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · AURELIUS (LVL 1 – 6)" className="bg-[#151210] text-yellow-200">
                  {aureliusCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · VOLTCALIBER (LVL 1 – 6)" className="bg-[#151210] text-indigo-300">
                  {voltcaliberCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · VEILWING (LVL 1 – 6)" className="bg-[#151210] text-violet-300">
                  {veilwingCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · CINDERMAW (LVL 1 – 6)" className="bg-[#151210] text-orange-300">
                  {cindermawCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · BASALTION (LVL 1 – 6)" className="bg-[#151210] text-amber-300">
                  {basaltionCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · SOLARION (LVL 1 – 6)" className="bg-[#151210] text-yellow-200">
                  {solarionCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · PLAGUEBORN (LVL 1 – 6)" className="bg-[#151210] text-emerald-300">
                  {plaguebornCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · RIFTWARDEN (LVL 1 – 6)" className="bg-[#151210] text-sky-300">
                  {riftwardenCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · GLACIERMAW (LVL 1 – 6)" className="bg-[#151210] text-cyan-300">
                  {glaciermawCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · MORGATHA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {morgathaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · KENJIRA (LVL 1 – 6)" className="bg-[#151210] text-sky-300">
                  {kenjiraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · THALASSOR (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {thalassorCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · VESPERION (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {vesperionCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · KAIROZEN (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {kairozenCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · URSARION (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {ursarionCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · RAVENNA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {ravennaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · LUMINARA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {luminaraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · VANTA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {vantaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · CHELONAR (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {chelonarCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · KITSARA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {kitsaraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · ARACHNEA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {arachneaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · CELESTARA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {celestaraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · HALVOR (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {halvorCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · SEKHARA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {sekharaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · MYCELIA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {myceliaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · NEPHARA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {nepharaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · GOROKAN (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {gorokanCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · NERION (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {nerionCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · VALSEIRA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {valseiraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · UROS (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {urosCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · SOMNIA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {somniaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · ANTLERJACK (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {antlerjackCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · KARKINOS (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {karkinosCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · LILITHRA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {lilithraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · VEXHOLD (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {vexholdCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · ZAFIRA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {zafiraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · ELKARION (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {elkarionCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="THE EXTRACT X · BRISTLEBACK (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {bristlebackCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · NOCTUA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {noctuaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · LOKOMAR (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {lokomarCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · AERISSA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {aerissaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · PETRISS (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {petrissCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · MEDUSARA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {medusaraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · KHIMARA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {khimaraCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · ALARION (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {alarionCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · VEKTIS (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {vektisCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · PRISMAL (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {prismalCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · NIX (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {nixCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · BORIN (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {borinCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · AELIANA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {aelianaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · MALACHAR (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {malacharCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>                <optgroup label="THE EXTRACT X · IGNISSA (LVL 1 – 6)" className="bg-[#151210] text-purple-300">
                  {ignissaCardPresets.map((c) => (
                    <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                      {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      {c.subtitle ? ` (${c.subtitle.replace(/^Level \d+:\s*/i, '')})` : ''}
                    </option>
                  ))}
                </optgroup>
                {createdCardPresets.length > 0 && (
                  <optgroup label="CREATED & LIBRARY CARDS" className="bg-[#151210] text-amber-200">
                    {createdCardPresets.map((c) => (
                      <option key={c.id} value={`card:${c.id}`} className="bg-[#151210] text-[#f5ebd6]">
                        {c.isCustom ? '★ ' : ''}
                        {c.name} · P{formatStatDisplay(c.power)} {formatStatDisplay(c.attack)}/{formatStatDisplay(c.health)}
                      </option>
                    ))}
                  </optgroup>
                )}
                {presets.length > 0 && (
                  <optgroup label="MY SAVED PRESETS" className="bg-[#151210] text-emerald-200">
                    {presets.map((preset) => (
                      <option key={preset.id} value={preset.id} className="bg-[#151210] text-[#f5ebd6]">
                        {preset.name} · P{formatStatDisplay(preset.power)} {formatStatDisplay(preset.attack)}/{formatStatDisplay(preset.health)} · {preset.cardWidth}×
                        {preset.cardHeight}%
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              {selectedPresetId && !selectedPresetId.startsWith('card:') && (
                <button
                  type="button"
                  onClick={() => handleDeletePreset(selectedPresetId)}
                  aria-label="Delete selected preset"
                  title="Delete selected preset"
                  className="p-1.5 rounded border border-rose-500/60 bg-rose-950/60 hover:bg-rose-900/80 text-rose-200 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}

              {selectedPresetId && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setSelectedPresetId('');
                    setPresetNotice(null);
                  }}
                  aria-label="Clear selected preset"
                  title="Clear preset selection"
                  className="p-1.5 rounded border border-[#4a3a27] bg-[#1a1511] hover:border-amber-400 text-[#d8c7ab] cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {presetNotice && (
              <div className="text-[9.5px] font-semibold text-emerald-300">{presetNotice}</div>
            )}
          </div>

          {/* Per-Card Free Width & Height Size Control */}
          <div className="w-full rounded-lg border border-[#4a3a27] bg-[#13100d]/90 px-3 py-2 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-display font-bold tracking-wider text-[#cbb89a]">
              <span>CARD SIZE (FREE W × H)</span>
              {(cardWidth !== 100 || cardHeight !== 100) && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setCardWidth(100);
                    setCardHeight(100);
                    setSavedCard(null);
                  }}
                  className="text-[9.5px] text-amber-300 hover:underline cursor-pointer"
                >
                  Reset Size
                </button>
              )}
            </div>

            {/* Card Width */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[9.5px] text-[#b9a88e]">
                <span>WIDTH</span>
                <div className="flex items-center gap-1">
                  <input
                    aria-label="Card Width Percentage"
                    type="number"
                    min={50}
                    max={200}
                    step={1}
                    value={cardWidth}
                    onChange={(e) => {
                      const parsed = Number(e.target.value);
                      if (Number.isFinite(parsed)) {
                        setCardWidth(clampNumber(parsed, 50, 200));
                        setSavedCard(null);
                      }
                    }}
                    className="w-14 rounded border border-[#453523] bg-[#0e0c0b] px-1.5 py-0.5 text-right text-[10px] font-mono-nums text-amber-200 focus:outline-none focus:border-amber-400"
                  />
                  <span className="text-[9px] text-[#8f7f69]">%</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease card width"
                  onClick={() => {
                    soundEngine.playClick();
                    setCardWidth((v) => clampNumber(v - 1, 50, 200));
                    setSavedCard(null);
                  }}
                  className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  aria-label="Card Width"
                  type="range"
                  min={50}
                  max={200}
                  step={1}
                  value={cardWidth}
                  onChange={(e) => {
                    setCardWidth(Number(e.target.value));
                    setSavedCard(null);
                  }}
                  className="fantasy-slider flex-1 cursor-pointer"
                />
                <button
                  type="button"
                  aria-label="Increase card width"
                  onClick={() => {
                    soundEngine.playClick();
                    setCardWidth((v) => clampNumber(v + 1, 50, 200));
                    setSavedCard(null);
                  }}
                  className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Card Height */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[9.5px] text-[#b9a88e]">
                <span>HEIGHT</span>
                <div className="flex items-center gap-1">
                  <input
                    aria-label="Card Height Percentage"
                    type="number"
                    min={50}
                    max={200}
                    step={1}
                    value={cardHeight}
                    onChange={(e) => {
                      const parsed = Number(e.target.value);
                      if (Number.isFinite(parsed)) {
                        setCardHeight(clampNumber(parsed, 50, 200));
                        setSavedCard(null);
                      }
                    }}
                    className="w-14 rounded border border-[#453523] bg-[#0e0c0b] px-1.5 py-0.5 text-right text-[10px] font-mono-nums text-amber-200 focus:outline-none focus:border-amber-400"
                  />
                  <span className="text-[9px] text-[#8f7f69]">%</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease card height"
                  onClick={() => {
                    soundEngine.playClick();
                    setCardHeight((v) => clampNumber(v - 1, 50, 200));
                    setSavedCard(null);
                  }}
                  className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <input
                  aria-label="Card Height"
                  type="range"
                  min={50}
                  max={200}
                  step={1}
                  value={cardHeight}
                  onChange={(e) => {
                    setCardHeight(Number(e.target.value));
                    setSavedCard(null);
                  }}
                  className="fantasy-slider flex-1 cursor-pointer"
                />
                <button
                  type="button"
                  aria-label="Increase card height"
                  onClick={() => {
                    soundEngine.playClick();
                    setCardHeight((v) => clampNumber(v + 1, 50, 200));
                    setSavedCard(null);
                  }}
                  className="p-1 rounded border border-[#453523] bg-[#1c1713] hover:bg-[#2a211b] text-amber-200 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* Preview as: Normal (full card) / Hand (compact hand tile) / Field (summoned monster tile) */}
          <div className="w-full space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1.5" role="group" aria-label="Forge preview view">
              <div className="flex items-center gap-1.5">
                <span className="text-[9.5px] font-display font-bold tracking-widest text-[#b8aa93] mr-0.5">
                  PREVIEW AS:
                </span>
                {(
                  cardType === 'spell'
                    ? ([
                        ['normal', 'NORMAL'],
                        ['hand', 'HAND'],
                      ] as const)
                    : ([
                        ['normal', 'NORMAL'],
                        ['hand', 'HAND'],
                        ['field', 'FIELD'],
                      ] as const)
                ).map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    data-testid={`forge-preview-view-${mode}`}
                    aria-pressed={forgePreviewView === mode}
                    onClick={() => {
                      soundEngine.playClick();
                      setForgePreviewView(mode);
                    }}
                    className={`px-2.5 py-1 rounded-md border font-display text-[10px] font-bold tracking-wider cursor-pointer transition-all ${
                      forgePreviewView === mode
                        ? 'border-amber-400 bg-[#362715] text-amber-100 shadow-[0_0_10px_rgba(251,191,36,0.28)]'
                        : 'border-[#4a3a27] bg-[#16120f] text-[#b8a78f] hover:border-[#8a6a3e]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {cardType === 'spell' && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playCardOverlay();
                    setPreviewSpellOpen((v) => !v);
                  }}
                  className="px-2 py-1 rounded-md border border-emerald-400/60 bg-emerald-950/60 hover:bg-emerald-900/70 text-[9.5px] font-display font-bold tracking-wider text-emerald-200 cursor-pointer"
                >
                  {previewSpellOpen ? 'ROLL SHUT' : 'UNROLL SCROLL'}
                </button>
              )}
            </div>
            <p className="text-[9.5px] text-[#9c8c75] leading-snug">
              {cardType === 'spell' &&
                'Spell Scroll: click the parchment bar or Unroll button to animate the chained scroll between sealed art and revealed effect.'}
              {cardType !== 'spell' && forgePreviewView === 'normal' &&
                'Normal: the full card exactly as in the library/inspect views (title shown).'}
              {cardType !== 'spell' && forgePreviewView === 'hand' &&
                'Hand: the compact tile as held in hand (wrapped name plate, smaller stat bar) — portrait shown clear here for forging.'}
              {cardType !== 'spell' && forgePreviewView === 'field' &&
                'Field: the summoned-monster tile as deployed — its header/title differs from the normal card, matching battle (portrait shown clear here for forging).'}
            </p>
          </div>

          <div className="flex-1 w-full overflow-x-auto flex items-center justify-center py-4 min-h-[340px]">
            {forgePreviewView === 'normal' && (
              <GameCard
                card={previewCard}
                cachedArtMap={cachedArtMap}
                socketLayout="none"
                compact
                previewHalo
                enableTilt={false}
                effectOpen={cardType === 'spell' ? previewSpellOpen : undefined}
                onToggleEffect={
                  cardType === 'spell'
                    ? () => setPreviewSpellOpen((v) => !v)
                    : undefined
                }
                showPowerLabel={getCardStyleSpec(cardStyle).layout === 'crest-bar'}
              />
            )}
            {forgePreviewView === 'hand' && (
              <BattleCardTile
                card={previewCard}
                cachedArtMap={cachedArtMap}
                variant="hand"
                namePlateWrap
                clearPortraitPreview
                effectOpen={cardType === 'spell' ? previewSpellOpen : undefined}
                onToggleEffect={
                  cardType === 'spell'
                    ? () => setPreviewSpellOpen((v) => !v)
                    : undefined
                }
                cardScale={1.65}
                ariaLabel={`Hand preview of ${previewCard.name}`}
              />
            )}
            {forgePreviewView === 'field' && cardType !== 'spell' && (
              <div className="relative flex items-center justify-center rounded-xl border border-[#6a5233] bg-[#090b10] px-8 py-6 overflow-visible">
                <img
                  src={cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg}
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 w-full h-full object-cover opacity-70 rounded-xl"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/75 rounded-xl"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-3 left-1/2 -translate-x-1/2 w-48 h-9 rounded-[50%] bg-amber-400/15 border border-amber-300/40 shadow-[0_0_18px_rgba(251,191,36,0.25)]"
                />
                <div className="relative z-10">
                  <BattleCardTile
                    card={previewCard}
                    cachedArtMap={cachedArtMap}
                    variant="board"
                    clearPortraitPreview
                    cardScale={1.65}
                    ariaLabel={`Field preview of ${previewCard.name}`}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="text-[10.5px] font-display font-bold tracking-wider text-[#d8c7ab] text-center">
            {previewCard.name} · {rarity} {cardType === 'spell' ? `SPELL: ${spellSchool}` : shortClassLabel.toUpperCase()} ·{' '}
            {formatStatDisplay(previewCard.power)} POWER
          </div>

          {errors.length > 0 && (
            <div className="w-full rounded-lg border border-rose-500/70 bg-rose-950/60 px-3 py-2 text-[11px] text-rose-200 space-y-0.5">
              {errors.map((err) => (
                <div key={err}>• {err}</div>
              ))}
            </div>
          )}

          {savedCard && (
            <div className="w-full rounded-lg border border-emerald-500/70 bg-emerald-950/65 px-3 py-2 text-[11px] text-emerald-100 space-y-2">
              <div className="flex items-center gap-1.5 font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>
                  {lastSaveMode === 'updated' ? (
                    <>
                      Updated original card <strong>{savedCard.name}</strong>!
                    </>
                  ) : (
                    <>
                      Forged <strong>{savedCard.name}</strong> into Card Library!
                    </>
                  )}
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {onAddToBattleDeck && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      const ok = onAddToBattleDeck(savedCard.id);
                      setDeckNotice(
                        ok
                          ? `Added to ${equippedBattleDeckName || 'Battle Deck'} (${equippedBattleDeckCount + 1}/${MAX_BATTLE_DECK_SIZE}).`
                          : 'Deck full or max copies reached.'
                      );
                    }}
                    className="btn-bronze-purple px-2.5 py-1 rounded text-[10px] font-display font-bold tracking-wider cursor-pointer"
                  >
                    + ADD TO DECK
                  </button>
                )}
                {onViewAllCards && (
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      onViewAllCards();
                    }}
                    className="btn-bronze-stone px-2.5 py-1 rounded text-[10px] font-display font-bold tracking-wider cursor-pointer"
                  >
                    VIEW IN ALL CARDS
                  </button>
                )}
              </div>
              {deckNotice && <div className="text-[10px] text-amber-200">{deckNotice}</div>}
            </div>
          )}

          {!editingCard && matchedOriginalByName && (
            <div className="w-full rounded-lg border border-amber-500/45 bg-amber-950/35 px-3 py-1.5 text-[10.5px] text-amber-200 text-center">
              Matches original card <strong>{matchedOriginalByName.name}</strong> — Forge updates the original card.
            </div>
          )}

          <div className="w-full space-y-2 pt-1">
            <button
              type="button"
              onClick={() => handleForgeCard(false)}
              className="btn-bronze-gold w-full py-2.5 px-4 rounded-lg font-display text-sm font-bold tracking-wider text-amber-50 flex items-center justify-center gap-2 cursor-pointer shadow-[0_0_20px_rgba(245,158,11,0.3)]"
            >
              <Hammer className="w-4 h-4 text-amber-200" />
              {targetOriginalCard ? 'FORGE · UPDATE ORIGINAL CARD' : 'FORGE CARD'}
            </button>

            {onMoveToStage && (
              <button
                type="button"
                data-testid="forge-move-to-stage-btn"
                onClick={handleRequestMoveToStage}
                className="btn-bronze-orange w-full py-2.5 px-4 rounded-lg font-display text-xs font-bold tracking-wider text-white flex items-center justify-center gap-2 cursor-pointer"
              >
                <Swords className="w-4 h-4 text-amber-200" />
                MOVE TO STAGE
              </button>
            )}

            {targetOriginalCard && (
              <button
                type="button"
                onClick={() => handleForgeCard(true)}
                className="btn-bronze-stone w-full py-2 px-4 rounded-lg font-display text-xs font-bold tracking-wider text-sky-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                FORGE AS NEW CARD (COPY)
              </button>
            )}

            {editingCard && onCancelEdit && (
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onCancelEdit();
                  handleResetForge();
                }}
                className="btn-bronze-stone w-full py-2 px-4 rounded-lg font-display text-xs font-bold tracking-wider text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                CANCEL EDIT (CREATE NEW)
              </button>
            )}

            <button
              type="button"
              onClick={handleResetForge}
              className="btn-bronze-stone w-full py-2 px-4 rounded-lg font-display text-xs font-bold tracking-wider text-[#d8c7ab] flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              RESET FORGE
            </button>
          </div>
        </section>
      </div>

      <FullCharactersPresetsModal
        open={presetsPreviewModalOpen}
        onClose={() => setPresetsPreviewModalOpen(false)}
        cachedArtMap={cachedArtMap}
        evolutionFamilies={evolutionFamilies}
        customForgedCards={customForgedCards}
        savedPresets={presets}
        selectedPresetId={selectedPresetId}
        onSelectPreset={handleApplyPreset}
        onDeleteSavedPreset={handleDeletePreset}
      />

      {unsavedStageModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-stage-modal-title"
          data-testid="forge-unsaved-stage-modal"
          onClick={() => setUnsavedStageModalOpen(false)}
          className="fixed inset-0 z-[80] bg-black/80 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fantasy-panel w-full max-w-md rounded-xl p-5 sm:p-6 space-y-4 border-2 border-[#a17843]"
          >
            <div className="space-y-1.5">
              <h3
                id="unsaved-stage-modal-title"
                className="font-display text-base font-extrabold tracking-wider text-[#f5d28c]"
              >
                UNSAVED FORGE CHANGES
              </h3>
              <p className="text-xs text-[#d6c6ac] leading-relaxed">
                {activeStageBaselineCard
                  ? `Save your modifications to ${previewCard.name} before moving to Campaign Stage Decks?`
                  : `${previewCard.name} has not been saved to your collection yet. Save it first so it can be selected and added to any Campaign stage deck.`}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                data-testid="forge-save-and-move-btn"
                onClick={handleConfirmSaveAndMoveToStage}
                className="btn-bronze-gold w-full py-2.5 px-4 rounded-lg font-display text-xs font-bold tracking-wider text-amber-50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Hammer className="w-4 h-4 text-amber-200" />
                Save &amp; Move to Stage
              </button>
              {activeStageBaselineCard && (
                <button
                  type="button"
                  data-testid="forge-discard-and-move-btn"
                  onClick={handleConfirmDiscardAndMoveToStage}
                  className="btn-bronze-stone w-full py-2 px-4 rounded-lg font-display text-xs font-bold tracking-wider text-[#e2d3ba] cursor-pointer"
                >
                  Move Without Saving
                </button>
              )}
              <button
                type="button"
                onClick={() => setUnsavedStageModalOpen(false)}
                className="btn-bronze-stone w-full py-2 px-4 rounded-lg font-display text-xs font-bold tracking-wider text-[#b8aa93] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
