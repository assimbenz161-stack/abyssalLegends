import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Film,
  Flame,
  HelpCircle,
  Image as ImageIcon,
  Layers,
  Monitor,
  RotateCcw,
  Search,
  ShieldCheck,
  Sliders,
  Sparkles,
  Sword,
  Terminal,
  Upload,
  Video,
  Wand2,
  Zap,
} from 'lucide-react';
import type { CardData } from '../types/game';
import { EXTRACT_Y_CATEGORIES } from '../game/battlefieldVfxExtractY';
import { CardAttackSequenceOverlay } from './CardAttackSequenceOverlay';
import { SuperPowerHoldOverlay } from './SuperPowerHoldOverlay';
import { TransformationWebGLOverlay } from './TransformationWebGLOverlay';
import {
  SummoningVfxOverlay,
  AbilityTriggerVfxOverlay,
  DeathEffectVfxOverlay,
  TouchedByEffectVfxOverlay,
  ScrollWheelInteractionVfxOverlay,
  EffectImpactVfxOverlay,
} from './BattlefieldVfxShowcaseEffects';
import {
  EXTRACT_AUTO_CAMPAIGN_RESULTS,
  EXTRACT_AUTO_MANDATORY_RULES,
  buildExtractAutoProfile,
  POPULAR_EXTRACT_AUTO_COMMANDS,
  type ExtractAutoProfile,
} from '../game/extractAutoPipeline';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { SEED_SPELL_CARDS } from '../data/seedCards';
import { FantasyArt } from './FantasyArt';
import { SpellScrollCard } from './SpellScrollCard';
import {
  EXTRACT_Z3_HERO_URL,
  preloadExtractZ3SuperFrames,
} from '../game/extractZ3SuperSheet';
import {
  MAX_SUPER_POWER_CAP_MS,
  MIN_SUPER_POWER_CAP_MS,
  SUPER_POWER_STEP_MS,
  computeSuperPowerStrikeMetrics,
  getSuperPowerTierFromHoldMs,
} from '../game/battleGridLogic';
import {
  BLIGHTFANG_LVL1_STRIKE_ID,
  CRIMSONHORN_LVL1_STRIKE_ID,
  DAWNBLADE_LVL1_STRIKE_ID,
  DRAKOS_LVL1_STRIKE_ID,
  DUSKWEAVER_LVL1_STRIKE_ID,
  FROSTVEIL_LVL1_STRIKE_ID,
  IRONCLAD_LVL1_STRIKE_ID,
  PYRESOUL_LVL1_STRIKE_ID,
  TIDEMIR_LVL1_STRIKE_ID,
  VOLTREAVER_LVL1_STRIKE_ID,
  EMBERFANG_LVL1_STRIKE_ID,
  ZEPHYRA_LVL1_STRIKE_ID,
  GRAVEHOWL_LVL1_STRIKE_ID,
  IRONVOW_LVL1_STRIKE_ID,
  VALORIS_LVL1_STRIKE_ID,
  UMBRIS_LVL1_STRIKE_ID,
  SYLPHORA_LVL1_STRIKE_ID,
  VORGRIM_LVL1_STRIKE_ID,
  ASTRALON_LVL1_STRIKE_ID,
  NYXARIS_LVL1_STRIKE_ID,
  THORNGUARD_LVL1_STRIKE_ID,
  KRYOVEX_LVL1_STRIKE_ID,
  TERRABANE_LVL1_STRIKE_ID,
  AURELIUS_LVL1_STRIKE_ID,
  VOLTCALIBER_LVL1_STRIKE_ID,
  VEILWING_LVL1_STRIKE_ID,
  CINDERMAW_LVL1_STRIKE_ID,
  BASALTION_LVL1_STRIKE_ID,
  SOLARION_LVL1_STRIKE_ID,
  PLAGUEBORN_LVL1_STRIKE_ID,
  RIFTWARDEN_LVL1_STRIKE_ID,
  GLACIERMAW_LVL1_STRIKE_ID,
  MORGATHA_LVL1_STRIKE_ID,
  KENJIRA_LVL1_STRIKE_ID,
  THALASSOR_LVL1_STRIKE_ID,
  VESPERION_LVL1_STRIKE_ID,
  KAIROZEN_LVL1_STRIKE_ID,
  URSARION_LVL1_STRIKE_ID,
  RAVENNA_LVL1_STRIKE_ID,
  LUMINARA_LVL1_STRIKE_ID,
  KITSARA_LVL1_STRIKE_ID,
  MALAKOR_ATTACK_GIF_URL,
  MALAKOR_ATTACK_STAGES,
  MALAKOR_LVL6_LOCATION_BG_URL,
  MALAKOR_LVL6_STRIKE_ID,
  MALAKOR_LVL6_Z3_HERO_URL,
  BLIGHTFANG_LVL6_LOCATION_BG_URL,
  BLIGHTFANG_LVL6_STRIKE_ID,
  BLIGHTFANG_LVL6_Z3_HERO_URL,
  GLACIERMAW_LVL6_LOCATION_BG_URL,
  GLACIERMAW_LVL6_STRIKE_ID,
  GLACIERMAW_LVL6_Z3_HERO_URL,
  MALAKOR_SUMMON_GIF_URL,
  MALAKOR_SUMMON_STAGES,
  TERRABANE_ATTACK_GIF_URL,
  TERRABANE_ATTACK_STAGES,
  TERRABANE_EXTRACT_Z1_ID,
  TERRABANE_EXTRACT_Z2_ID,
  TERRABANE_LVL4_LOCATION_BG_URL,
  TERRABANE_SUMMON_GIF_URL,
  TERRABANE_SUMMON_STAGES,
  TERRABANE_XXV_BREAKOUT_ID,
  cardAbilitySequenceSpec,
  cardAttackSequenceSpec,
  resolveExtractAutoLvl3Z3HeroForCard,
} from '../game/attackSequences';
import { ARCHETYPE_STRIKE_STYLES, type CardStrikeArchetype } from '../game/attackVisuals';
import type { CardAttackSequenceId } from '../types/game';
import {
  loadPersistedTutorialShowcaseState,
  savePersistedTutorialShowcaseState,
} from '../game/uiStatePersistence';
import { BattleCardTile } from './BattleCardTile';
import { GameCard } from './GameCard';
import { HeroCircleMedallion } from './HeroCircleMedallion';
import {
  DEFAULT_HERO_CONFIG,
  ENEMY_HERO_CIRCLE_FRAME_URL,
  PLAYER_HERO_CIRCLE_FRAME_URL,
} from '../game/heroLogic';
import {
  ACIDIC_CORROSION_SOURCE_URL,
  CARD_BORDER_LAYER_PROMPT,
  HERO_FRAME_SOLID_BACKDROP_PROMPT,
  extractAutoSolidBackdropFromImageUrl,
  extractCardBorderLayerFromImageUrl,
  extractHeroCircleFrameFromImageUrl,
  type BrowserHeroFrameCutoutOutput,
} from '../game/heroFrameExtractor';
import {
  EXTRACT_S_FRAME_PROMPT,
  EXTRACT_S_SHEET_PROMPT,
  extractSpellScrollFrameFromImageUrl,
  type BrowserSpellScrollCutoutOutput,
} from '../game/spellScrollExtractor';
import { soundEngine } from '../audio/soundEngine';

export type ExtractTutorialSection =
  | 'extract-auto'
  | 'extract-s'
  | 'extract-z-showcase'
  | 'extract-z3-super-power'
  | 'battlefield-vfx'
  | 'attack-sequences'
  | 'movie-studio'
  | 'next-gen-upgrades';

interface TutorialExtractYShowcaseProps {
  cards: CardData[];
  cachedArtMap: Record<string, string>;
  /** Guide-only: accepted for compatibility, never used to mutate cards. */
  onUpdateCard?: (card: CardData) => void;
  onNavigateToArtForge?: (subTab: 'abilities-animations' | 'card-forge' | 'movie') => void;
}

/**
 * Read-only Extract Z / Z1 / Z2 / Z3 Masterclass guide. Explains battlefield-frame cinema WebP,
 * Extract Z1 static-card extended breakouts, Extract Z2 toggleable location backdrops,
 * Extract Z3 hold-to-charge Super Power & Upgrade Super Power (2s -> 4s -> 6s), and live demos.
 */
export const TutorialExtractYShowcase: React.FC<TutorialExtractYShowcaseProps> = ({
  cards,
  cachedArtMap,
  onUpdateCard,
  onNavigateToArtForge,
}) => {
  const [initialShowcaseState] = useState(() => loadPersistedTutorialShowcaseState());
  const [activeSection, setActiveSection] = useState<ExtractTutorialSection>(
    initialShowcaseState.activeSection
  );
  const [demoAction, setDemoAction] = useState<
    | 'terrabane-attack'
    | 'terrabane-z1'
    | 'terrabane-z2'
    | 'terrabane-z3-super'
    | 'terrabane-summon'
    | 'malakor-attack'
    | 'malakor-summon'
  >(initialShowcaseState.demoAction);
  const [tutorialShowLocation, setTutorialShowLocation] = useState(
    initialShowcaseState.showLocation
  );
  const [selectedVfxCategory, setSelectedVfxCategory] = useState<string>(
    EXTRACT_Y_CATEGORIES[0].id
  );

  // Interactive Extract Z3 hold-to-charge sandbox state
  const [z3CapMs, setZ3CapMs] = useState<number>(MAX_SUPER_POWER_CAP_MS);
  const [z3HoldActive, setZ3HoldActive] = useState(false);
  const [z3HoldMs, setZ3HoldMs] = useState(0);
  const [z3Launching, setZ3Launching] = useState(false);
  const [z3LaunchProgress, setZ3LaunchProgress] = useState(0);
  const [z3LastStrikeSummary, setZ3LastStrikeSummary] = useState<string | null>(null);
  const [z3SubTab, setZ3SubTab] = useState<'sandbox' | 'inspector' | 'blueprint'>('sandbox');
  const [z3ShowcaseChar, setZ3ShowcaseChar] = useState<'terrabane' | 'malakor' | 'blightfang' | 'glaciermaw'>('terrabane');
  const [z3CutoutBg, setZ3CutoutBg] = useState<'checkerboard' | 'pure-black' | 'battlefield'>('checkerboard');
  const [copiedZ3Prompt, setCopiedZ3Prompt] = useState(false);
  const [z3PreviewStrike, setZ3PreviewStrike] = useState(false);
  const [z3Positions, setZ3Positions] = useState<{
    fromPos: { x: number; y: number } | null;
    toPos: { x: number; y: number } | null;
  }>({ fromPos: null, toPos: null });

  // Interactive Extract Auto state
  const [autoCommandInput, setAutoCommandInput] = useState('extract auto "terrabane lvl 6"');
  const [activeAutoProfile, setActiveAutoProfile] = useState<ExtractAutoProfile>(() =>
    buildExtractAutoProfile('extract auto "terrabane lvl 6"', cards)
  );
  const [autoSubTab, setAutoSubTab] = useState<
    'overview' | 'simulator' | 'frame-method' | 'prompts' | 'apply'
  >('overview');
  const [autoCopiedKey, setAutoCopiedKey] = useState<string | null>(null);
  const [autoAppliedToast, setAutoAppliedToast] = useState<string | null>(null);
  const [spellAutoFrameIndex, setSpellAutoFrameIndex] = useState<number>(0);
  const [spellAutoPlaying, setSpellAutoPlaying] = useState<boolean>(false);

  // Interactive Level 1 Archetype Pilot Test state (31 exact-portrait LVL 1 cards)
  type Lvl1PilotKey =
    | 'ironclad'
    | 'drakos'
    | 'duskweaver'
    | 'blightfang'
    | 'dawnblade'
    | 'frostveil'
    | 'voltreaver'
    | 'crimsonhorn'
    | 'pyresoul'
    | 'tidemir'
    | 'emberfang'
    | 'zephyra'
    | 'gravehowl'
    | 'ironvow'
    | 'valoris'
    | 'umbris'
    | 'sylphora'
    | 'vorgrim'
    | 'astralon'
    | 'nyxaris'
    | 'thornguard'
    | 'kryovex'
    | 'terrabane'
    | 'aurelius'
    | 'voltcaliber'
    | 'veilwing'
    | 'cindermaw'
    | 'basaltion'
    | 'solarion'
    | 'plagueborn'
    | 'riftwarden'
    | 'glaciermaw'
    | 'morgatha'
    | 'kenjira'
    | 'thalassor'
    | 'vesperion'
    | 'kairozen'
    | 'ursarion'
    | 'ravenna'
    | 'luminara'
    | 'kitsara';
  const [pilotPlayingMap, setPilotPlayingMap] = useState<Record<Lvl1PilotKey, boolean>>({
    ironclad: false,
    drakos: false,
    duskweaver: false,
    blightfang: false,
    dawnblade: false,
    frostveil: false,
    voltreaver: false,
    crimsonhorn: false,
    pyresoul: false,
    tidemir: false,
    emberfang: false,
    zephyra: false,
    gravehowl: false,
    ironvow: false,
    valoris: false,
    umbris: false,
    sylphora: false,
    vorgrim: false,
    astralon: false,
    nyxaris: false,
    thornguard: false,
    kryovex: false,
    terrabane: false,
    aurelius: false,
    voltcaliber: false,
    veilwing: false,
    cindermaw: false,
    basaltion: false,
    solarion: false,
    plagueborn: false,
    riftwarden: false,
    glaciermaw: false,
    morgatha: false,
    kenjira: false,
    thalassor: false,
    vesperion: false,
    kairozen: false,
    ursarion: false,
    ravenna: false,
    luminara: false,
    kitsara: false,
  });
  const [pilotReplayMap, setPilotReplayMap] = useState<Record<Lvl1PilotKey, number>>({
    ironclad: 0,
    drakos: 0,
    duskweaver: 0,
    blightfang: 0,
    dawnblade: 0,
    frostveil: 0,
    voltreaver: 0,
    crimsonhorn: 0,
    pyresoul: 0,
    tidemir: 0,
    emberfang: 0,
    zephyra: 0,
    gravehowl: 0,
    ironvow: 0,
    valoris: 0,
    umbris: 0,
    sylphora: 0,
    vorgrim: 0,
    astralon: 0,
    nyxaris: 0,
    thornguard: 0,
    kryovex: 0,
    terrabane: 0,
    aurelius: 0,
    voltcaliber: 0,
    veilwing: 0,
    cindermaw: 0,
    basaltion: 0,
    solarion: 0,
    plagueborn: 0,
    riftwarden: 0,
    glaciermaw: 0,
    morgatha: 0,
    kenjira: 0,
    thalassor: 0,
    vesperion: 0,
    kairozen: 0,
    ursarion: 0,
    ravenna: 0,
    luminara: 0,
    kitsara: 0,
  });
  const [pilotLoop, setPilotLoop] = useState(true);
  const [pilotStatusNote, setPilotStatusNote] = useState<string | null>(null);
  const pilotTimersRef = useRef<Partial<Record<Lvl1PilotKey, number>>>({});

  useEffect(() => {
    const timers = pilotTimersRef.current;
    return () => {
      (Object.keys(timers) as Lvl1PilotKey[]).forEach((k) => {
        if (timers[k]) window.clearTimeout(timers[k]);
      });
    };
  }, []);

  const triggerPilotStrike = useCallback(
    (which: Lvl1PilotKey | 'all') => {
      const targets: Lvl1PilotKey[] =
        which === 'all'
          ? [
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
            ]
          : [which];
      soundEngine.playAbility(
        which === 'drakos' ||
          which === 'pyresoul' ||
          which === 'emberfang' ||
          which === 'cindermaw'
          ? 'flame'
          : which === 'duskweaver' ||
              which === 'voltreaver' ||
              which === 'tidemir' ||
              which === 'zephyra' ||
              which === 'gravehowl' ||
              which === 'sylphora' ||
              which === 'astralon' ||
              which === 'kryovex' ||
              which === 'voltcaliber' ||
              which === 'veilwing' ||
              which === 'solarion' ||
              which === 'riftwarden' ||
              which === 'glaciermaw' ||
              which === 'morgatha' ||
              which === 'thalassor' ||
              which === 'kairozen' ||
              which === 'luminara'
            ? 'beam'
            : 'slash'
      );
      const stopAfterMs = pilotLoop ? null : 920;
      const notes: Record<Lvl1PilotKey, string> = {
        ironclad:
          'Playing Ironclad LVL 1 — EXACT LVL 1 portrait (bearded iron warrior): battleaxe hoist, golden cleave arc & shockwave.',
        drakos:
          'Playing Drakos LVL 1 — EXACT LVL 1 portrait (four-legged magma hatchling): spinning fireball comets & heat shockwave rings from its mouth.',
        duskweaver:
          'Playing Duskweaver LVL 1 — EXACT LVL 1 portrait (hooded void apprentice): spinning eclipse void sigil orb & helical rune rings.',
        blightfang:
          'Playing Blightfang LVL 1 — EXACT LVL 1 portrait (masked swamp scout): twin curved jade dagger venom X-slash.',
        dawnblade:
          'Playing Dawnblade LVL 1 — EXACT LVL 1 portrait (ivory-tunic squire): radiant golden-white longsword crescent.',
        frostveil:
          'Playing Frostveil LVL 1 — EXACT LVL 1 portrait (fur-hooded cryo initiate): icy longsword & flying faceted crystal shards.',
        voltreaver:
          'Playing Voltreaver LVL 1 — EXACT LVL 1 portrait (iron-masked conduit): storm spear lunge & forked cyan lightning bolts.',
        crimsonhorn:
          'Playing Crimsonhorn LVL 1 — EXACT LVL 1 portrait (horned iron brawler): twin notched blood cleaver X-rend.',
        pyresoul:
          'Playing Pyresoul LVL 1 — EXACT LVL 1 portrait (ash phoenix hatchling): arching golden solar feathers.',
        tidemir:
          'Playing Tidemir LVL 1 — EXACT LVL 1 portrait (coral-antlered sea siren): curling turquoise tidal wave crescent & spray.',
        emberfang:
          'Playing Emberfang LVL 1 — EXACT LVL 1 portrait (obsidian volcanic brawler): three-pronged molten claw rend & embers.',
        zephyra:
          'Playing Zephyra LVL 1 — EXACT LVL 1 portrait (leather falconer archer): longbow draw & supersonic storm-feathered arrow.',
        gravehowl:
          'Playing Gravehowl LVL 1 — EXACT LVL 1 portrait (skeletal-ribbed black wolf): crescent violet sonar howl waves & pounce.',
        ironvow:
          'Playing Ironvow LVL 1 — EXACT LVL 1 portrait (cyclops bronze golem): heavy clockwork warhammer smash & forge shockwave.',
        valoris:
          'Playing Valoris LVL 1 — EXACT LVL 1 portrait (brown-haired Dawn Squire): radiant golden crossguard longsword cleave.',
        umbris:
          'Playing Umbris LVL 1 — EXACT LVL 1 portrait (purple-hooded void rogue): shadow clone dash & twin violet dagger slashes.',
        sylphora:
          'Playing Sylphora LVL 1 — EXACT LVL 1 portrait (elf dew sprite): frost crystal orb & blooming snowflake shockwave.',
        vorgrim:
          'Playing Vorgrim LVL 1 — EXACT LVL 1 portrait (hooded skeleton executioner): heavy notched cleaver & crimson-bone slash.',
        astralon:
          'Playing Astralon LVL 1 — EXACT LVL 1 portrait (astral watch initiate): spinning golden astrolabe & cyan-gold lightning nova.',
        nyxaris:
          'Playing Nyxaris LVL 1 — EXACT LVL 1 portrait (hooded nightshade rogue): sweeping emerald venom dagger slashes.',
        thornguard:
          'Playing Thornguard LVL 1 — EXACT LVL 1 portrait (sapling sentinel): glowing green thorn vines & forest spore burst.',
        kryovex:
          'Playing Kryovex LVL 1 — EXACT LVL 1 portrait (frost squire): crystalline ice spear thrust & radial cyan starburst.',
        terrabane:
          'Playing Terrabane LVL 1 — EXACT LVL 1 portrait (mossy stone warden): heavy basalt warhammer slam & stone shatter.',
        aurelius:
          'Playing Aurelius LVL 1 — EXACT LVL 1 portrait (gilded lionheart aspirant): golden broadsword ignite & crescent wave.',
        voltcaliber:
          'Playing Voltcaliber LVL 1 — EXACT LVL 1 portrait (arc-plasma artillerist): electric cyan plasma bolt & starburst.',
        veilwing:
          'Playing Veilwing LVL 1 — EXACT LVL 1 portrait (dusk shrieker): hollow violet-cyan sonic shriek rings.',
        cindermaw:
          'Playing Cindermaw LVL 1 — EXACT LVL 1 portrait (ash pup ember hound): leaping flame breath & cinder starburst.',
        basaltion:
          'Playing Basaltion LVL 1 — EXACT LVL 1 portrait (quarry shard basalt golem): amber seismic punch & rock fragments.',
        solarion:
          'Playing Solarion LVL 1 — EXACT LVL 1 portrait (sunfeather novice paladin): gilded sun-spear beam & hollow solar halo.',
        plagueborn:
          'Playing Plagueborn LVL 1 — EXACT LVL 1 portrait (blight alchemist): tossed emerald flask shattering into acid splash.',
        riftwarden:
          'Playing Riftwarden LVL 1 — EXACT LVL 1 portrait (chrono sentinel): cyan hourglass opening spinning time-portal spiral.',
        glaciermaw:
          'Playing Glaciermaw LVL 1 — EXACT LVL 1 portrait (frostwyrm hatchling): frost breath cone & blizzard ice shards around glowing egg.',
        morgatha:
          'Playing Morgatha LVL 1 — EXACT LVL 1 portrait (grave necromancer): twin soul wisps & hollow emerald vortex portal.',
        kenjira:
          'Playing Kenjira LVL 1 — EXACT LVL 1 portrait (storm ronin): bamboo-hat samurai drawing crackling triple lightning crescent blades.',
        thalassor:
          'Playing Thalassor LVL 1 — EXACT LVL 1 portrait (abyssal kraken): barnacle baby kraken lashing tidal whip & hollow whirlpool vortex.',
        vesperion:
          'Playing Vesperion LVL 1 — EXACT LVL 1 portrait (crimson vampire): nightspawn unleashing blood-mist spiral & ruby fang slashes.',
        kairozen:
          'Playing Kairozen LVL 1 — EXACT LVL 1 portrait (sunfist monk): temple novice punching blazing golden shockwave & solar halo.',
        ursarion:
          'Playing Ursarion LVL 1 — EXACT LVL 1 portrait (ironhide druid): collared bear unleashing emerald claw arcs & hollow druid ring.',
        ravenna:
          'Playing Ravenna LVL 1 — EXACT LVL 1 portrait (storm pirate): deckhand rascal slashing crackling cyan lightning crescents.',
        luminara:
          'Playing Luminara LVL 1 — EXACT LVL 1 portrait (lantern wisp): woodland fairy channeling golden lantern beam & solar starburst.',
        kitsara:
          'Playing Kitsara LVL 1 — EXACT LVL 1 portrait (fluffy golden-brown pup, 2 white-tipped tails in all 6 frames): ear-tip & twin-tail golden lightning whip (zero paw starburst).',
      };
      setPilotReplayMap((prev) => {
        const next = { ...prev };
        for (const t of targets) next[t] += 1;
        return next;
      });
      setPilotPlayingMap((prev) => {
        const next = { ...prev };
        for (const t of targets) next[t] = true;
        return next;
      });
      for (const t of targets) {
        if (pilotTimersRef.current[t]) window.clearTimeout(pilotTimersRef.current[t]);
        if (stopAfterMs) {
          pilotTimersRef.current[t] = window.setTimeout(() => {
            setPilotPlayingMap((prev) => ({ ...prev, [t]: false }));
          }, stopAfterMs);
        }
      }
      setPilotStatusNote(
        which === 'all'
          ? 'Playing ALL 41 exact-portrait LVL 1 strikes across warriors, archers, wolves, hounds, foxes, bears, pirates, fairies, dragons, frostwyrms, krakens, vampires, monks, mages, necromancers, samurai, golems, rogues, phoenixes, executioners, astromancers, treants, cryo lancers, artillerists, banshees, paladins, alchemists, chronomancers, and sirens.'
          : notes[which]
      );
    },
    [pilotLoop]
  );

  const stopPilotStrikes = useCallback(() => {
    (Object.keys(pilotTimersRef.current) as Lvl1PilotKey[]).forEach((k) => {
      if (pilotTimersRef.current[k]) window.clearTimeout(pilotTimersRef.current[k]);
    });
    setPilotPlayingMap({
      ironclad: false,
      drakos: false,
      duskweaver: false,
      blightfang: false,
      dawnblade: false,
      frostveil: false,
      voltreaver: false,
      crimsonhorn: false,
      pyresoul: false,
      tidemir: false,
      emberfang: false,
      zephyra: false,
      gravehowl: false,
      ironvow: false,
      valoris: false,
      umbris: false,
      sylphora: false,
      vorgrim: false,
      astralon: false,
      nyxaris: false,
      thornguard: false,
      kryovex: false,
      terrabane: false,
      aurelius: false,
      voltcaliber: false,
      veilwing: false,
      cindermaw: false,
      basaltion: false,
      solarion: false,
      plagueborn: false,
      riftwarden: false,
      glaciermaw: false,
      morgatha: false,
      kenjira: false,
      thalassor: false,
      vesperion: false,
      kairozen: false,
      ursarion: false,
      ravenna: false,
      luminara: false,
      kitsara: false,
    });
    setPilotStatusNote(null);
  }, []);

  const anyPilotPlaying = Object.values(pilotPlayingMap).some(Boolean);

  useEffect(() => {
    if (!spellAutoPlaying) return;
    const timer = window.setInterval(() => {
      setSpellAutoFrameIndex((prev) => (prev + 1) % 6);
    }, 650);
    return () => window.clearInterval(timer);
  }, [spellAutoPlaying]);

  // Extract Auto: Hero Circle Frame interactive method & cutout lab state
  const autoFrameFileInputRef = useRef<HTMLInputElement | null>(null);
  const [autoFrameSourceUrl, setAutoFrameSourceUrl] = useState<string>(
    PLAYER_HERO_CIRCLE_FRAME_URL
  );
  const [autoFrameExtTol, setAutoFrameExtTol] = useState<number>(12);
  const [autoFrameCenTol, setAutoFrameCenTol] = useState<number>(15);
  const [autoFrameCenterY, setAutoFrameCenterY] = useState<number>(0.44);
  const [autoFrameCutout, setAutoFrameCutout] = useState<BrowserHeroFrameCutoutOutput | null>(null);
  const [autoFrameBusy, setAutoFrameBusy] = useState<boolean>(false);
  const [autoFrameStatus, setAutoFrameStatus] = useState<string>('');
  const [autoFrameTargetSide, setAutoFrameTargetSide] = useState<'player' | 'enemy'>('player');
  const [autoFrameCutoutMode, setAutoFrameCutoutMode] = useState<
    'hollow-frame' | 'solid-backdrop' | 'card-border-layer'
  >('hollow-frame');

  // Extract S (Chained Spell Scroll + 100% Transparent Portrait Studio) state
  const extractSFileInputRef = useRef<HTMLInputElement | null>(null);
  const extractSPortraitInputRef = useRef<HTMLInputElement | null>(null);
  const [extractSSourceUrl, setExtractSSourceUrl] = useState<string>(
    BUNDLED_ART_URLS.spellExtractSSheet
  );
  const [extractSIsSixFrameSheet, setExtractSIsSixFrameSheet] = useState<boolean>(true);
  const [extractSExtTol, setExtractSExtTol] = useState<number>(16);
  const [extractSIntTol, setExtractSIntTol] = useState<number>(38);
  const [extractSCutout, setExtractSCutout] = useState<BrowserSpellScrollCutoutOutput | null>(null);
  const [extractSBusy, setExtractSBusy] = useState<boolean>(false);
  const [extractSStatus, setExtractSStatus] = useState<string>('');
  const [extractSCardDraft, setExtractSCardDraft] = useState<CardData>(() => ({
    ...SEED_SPELL_CARDS[0],
  }));
  const [extractSFrameIndex, setExtractSFrameIndex] = useState<number>(0);
  const [extractSPlaying, setExtractSPlaying] = useState<boolean>(false);
  const [extractSUseCustomFrame, setExtractSUseCustomFrame] = useState<boolean>(false);

  useEffect(() => {
    if (!extractSPlaying) return;
    const timer = window.setInterval(() => {
      setExtractSFrameIndex((prev) => (prev + 1) % 6);
    }, 650);
    return () => window.clearInterval(timer);
  }, [extractSPlaying]);

  const runExtractSCutout = useCallback(
    async (
      sourceUrl: string,
      extTol: number,
      intTol: number,
      isSheet: boolean
    ) => {
      setExtractSBusy(true);
      setExtractSStatus('');
      try {
        const result = await extractSpellScrollFrameFromImageUrl(sourceUrl, {
          exteriorTolerance: extTol,
          interiorTolerance: intTol,
          isSixFrameSheet: isSheet,
        });
        setExtractSCutout(result);
        setExtractSStatus(
          `Extracted 100% transparent PNG (${result.width}×${result.height}) — ${result.interiorPixelsCleared.toLocaleString()} portrait pixels carved!`
        );
      } catch (err) {
        setExtractSStatus(
          err instanceof Error ? err.message : 'Extract S frame cutout failed'
        );
      } finally {
        setExtractSBusy(false);
      }
    },
    []
  );

  const z3CasterRef = useRef<HTMLDivElement | null>(null);
  const z3TargetRef = useRef<HTMLDivElement | null>(null);
  const z3HoldStartRef = useRef(0);
  const z3HoldMsRef = useRef(0);
  const z3RafRef = useRef<number | null>(null);
  const z3LaunchRafRef = useRef<number | null>(null);

  useEffect(() => {
    preloadExtractZ3SuperFrames();
  }, []);

  useEffect(() => {
    savePersistedTutorialShowcaseState({
      activeSection,
      demoAction,
      showLocation: tutorialShowLocation,
    });
  }, [activeSection, demoAction, tutorialShowLocation]);

  const stopZ3Timers = useCallback(() => {
    if (z3RafRef.current !== null) {
      cancelAnimationFrame(z3RafRef.current);
      z3RafRef.current = null;
    }
    if (z3LaunchRafRef.current !== null) {
      cancelAnimationFrame(z3LaunchRafRef.current);
      z3LaunchRafRef.current = null;
    }
  }, []);

  useEffect(() => stopZ3Timers, [stopZ3Timers]);

  const measureZ3AnchorPositions = useCallback(() => {
    const casterRect = z3CasterRef.current?.getBoundingClientRect();
    const targetRect = z3TargetRef.current?.getBoundingClientRect();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 720;
    const fromPos = casterRect
      ? { x: casterRect.left + casterRect.width * 0.5, y: casterRect.top + casterRect.height * 0.52 }
      : { x: vw * 0.38, y: vh * 0.68 };
    const toPos = targetRect
      ? { x: targetRect.left + targetRect.width * 0.5, y: targetRect.top + targetRect.height * 0.5 }
      : { x: Math.min(vw * 0.78, fromPos.x + 360), y: Math.max(120, fromPos.y - 240) };
    setZ3Positions({ fromPos, toPos });
  }, []);

  const releaseZ3Charge = useCallback(() => {
    if (!z3HoldActive) return;
    if (z3RafRef.current !== null) {
      cancelAnimationFrame(z3RafRef.current);
      z3RafRef.current = null;
    }
    const finalHold = Math.max(250, Math.min(z3CapMs, z3HoldMsRef.current));
    const tier = getSuperPowerTierFromHoldMs(finalHold);
    const metrics = computeSuperPowerStrikeMetrics(62, 85, finalHold, 1);
    setZ3HoldActive(false);
    setZ3Launching(true);
    setZ3LaunchProgress(0);
    setZ3LastStrikeSummary(
      `Tier ${tier} launched at ${(finalHold / 1000).toFixed(1)}s — ${metrics.primaryDamage} DMG${
        metrics.splashScope === 'adjacent'
          ? ` + ${metrics.splashDamage} Adj Rocks`
          : metrics.splashScope === 'all'
            ? ` + ${metrics.splashDamage} All Enemies`
            : ''
      }`
    );
    soundEngine.playAbility('flame');

    const launchStart = performance.now();
    const launchDuration = 520;
    const tickLaunch = (now: number) => {
      const p = Math.min(1, (now - launchStart) / launchDuration);
      setZ3LaunchProgress(p);
      if (p < 1) {
        z3LaunchRafRef.current = requestAnimationFrame(tickLaunch);
      } else {
        z3LaunchRafRef.current = null;
        setZ3Launching(false);
        setZ3LaunchProgress(0);
        setZ3HoldMs(0);
        z3HoldMsRef.current = 0;
      }
    };
    z3LaunchRafRef.current = requestAnimationFrame(tickLaunch);
  }, [z3CapMs, z3HoldActive]);

  useEffect(() => {
    if (!z3HoldActive) return;
    const onGlobalPointerUp = () => {
      releaseZ3Charge();
    };
    window.addEventListener('pointerup', onGlobalPointerUp);
    window.addEventListener('pointercancel', onGlobalPointerUp);
    return () => {
      window.removeEventListener('pointerup', onGlobalPointerUp);
      window.removeEventListener('pointercancel', onGlobalPointerUp);
    };
  }, [releaseZ3Charge, z3HoldActive]);

  const startZ3Charge = useCallback(() => {
    stopZ3Timers();
    measureZ3AnchorPositions();
    soundEngine.playClick();
    setZ3PreviewStrike(false);
    setZ3Launching(false);
    setZ3LaunchProgress(0);
    setZ3HoldActive(true);
    setZ3HoldMs(0);
    z3HoldMsRef.current = 0;
    z3HoldStartRef.current = performance.now();

    const tickHold = (now: number) => {
      const elapsed = Math.min(z3CapMs, Math.max(0, now - z3HoldStartRef.current));
      z3HoldMsRef.current = elapsed;
      setZ3HoldMs(elapsed);
      if (elapsed < z3CapMs) {
        z3RafRef.current = requestAnimationFrame(tickHold);
      } else {
        z3RafRef.current = null;
      }
    };
    z3RafRef.current = requestAnimationFrame(tickHold);
  }, [measureZ3AnchorPositions, stopZ3Timers, z3CapMs]);

  const launchSpecificTier = useCallback(
    (holdDurationMs: number) => {
      stopZ3Timers();
      measureZ3AnchorPositions();
      const finalHold = Math.max(250, Math.min(z3CapMs, holdDurationMs));
      const tier = getSuperPowerTierFromHoldMs(finalHold);
      const metrics = computeSuperPowerStrikeMetrics(62, 85, finalHold, 1);
      setZ3PreviewStrike(false);
      setZ3HoldActive(false);
      setZ3Launching(true);
      setZ3LaunchProgress(0);
      setZ3HoldMs(finalHold);
      setZ3LastStrikeSummary(
        `Tier ${tier} launched at ${(finalHold / 1000).toFixed(1)}s — ${metrics.primaryDamage} DMG${
          metrics.splashScope === 'adjacent'
            ? ` + ${metrics.splashDamage} Adj Rocks`
            : metrics.splashScope === 'all'
              ? ` + ${metrics.splashDamage} All Enemies`
              : ''
        }`
      );
      soundEngine.playAbility('flame');

      const launchStart = performance.now();
      const launchDuration = 520;
      const tickLaunch = (now: number) => {
        const p = Math.min(1, (now - launchStart) / launchDuration);
        setZ3LaunchProgress(p);
        if (p < 1) {
          z3LaunchRafRef.current = requestAnimationFrame(tickLaunch);
        } else {
          z3LaunchRafRef.current = null;
          setZ3Launching(false);
          setZ3LaunchProgress(0);
          setZ3HoldMs(0);
          z3HoldMsRef.current = 0;
        }
      };
      z3LaunchRafRef.current = requestAnimationFrame(tickLaunch);
    },
    [measureZ3AnchorPositions, stopZ3Timers, z3CapMs]
  );

  const copyZ3Prompt = useCallback(() => {
    soundEngine.playClick();
    const promptText =
      'Full-body AAA dark fantasy character sprite of Terrabane Level 6 (Caldera Apex), matching the exact obsidian volcanic armor, curved helmet horns, blazing fire crown, glowing magma chest fissure, spiked obsidian shoulder pauldrons, twin fiery magma wings, and orbiting boulders. Full body from head horns down to both armored boots, completely centered with generous empty margin against solid #000000 pure black. Both arms and hands completely intact and uncropped: left arm held in a ready stance with clenched armored gauntlet; right arm extended outward to the right with open five-fingered hand and glowing molten palm facing right. Solid #000000 background, zero smoke haze, zero floor shadow.';
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard.writeText(promptText);
    }
    setCopiedZ3Prompt(true);
    setTimeout(() => setCopiedZ3Prompt(false), 2400);
  }, []);

  const runAutoFrameMethodCutout = useCallback(
    async (
      srcUrl = autoFrameSourceUrl,
      extTol = autoFrameExtTol,
      cenTol = autoFrameCenTol,
      cyRatio = autoFrameCenterY,
      cutoutMode = autoFrameCutoutMode
    ) => {
      setAutoFrameBusy(true);
      setAutoFrameStatus('');
      try {
        if (cutoutMode === 'card-border-layer') {
          const res = await extractCardBorderLayerFromImageUrl(srcUrl, {
            chromaSensitivity: Math.max(35, Math.min(90, 42 + extTol)),
            borderBandRatio: 0.125,
            cropToCardBounds: true,
            bridgeTopRightCorner: true,
            maxDimension: 640,
          });
          setAutoFrameCutout(res);
          setAutoFrameStatus(
            `Extracted ${res.width}×${res.height} General Card-Border PNG (${res.exteriorClearedPixels.toLocaleString()} green rim px extracted, center crystal-clear).`
          );
        } else if (cutoutMode === 'solid-backdrop') {
          const res = await extractAutoSolidBackdropFromImageUrl(srcUrl, {
            exteriorTolerance: Math.max(24, extTol),
            decontaminateEdges: true,
            maxDimension: 512,
          });
          setAutoFrameCutout({
            ...res,
            centerClearedPixels: 0,
          });
          setAutoFrameStatus(
            `Extracted ${res.width}×${res.height} solid-backdrop PNG (${res.exteriorClearedPixels.toLocaleString()} exterior px stripped, center intact).`
          );
        } else {
          const res = await extractHeroCircleFrameFromImageUrl(srcUrl, {
            exteriorTolerance: extTol,
            centerTolerance: cenTol,
            centerYRatio: cyRatio,
            decontaminateEdges: true,
            maxDimension: 512,
          });
          setAutoFrameCutout(res);
          setAutoFrameStatus(
            `Extracted ${res.width}×${res.height} clean transparent PNG (${res.exteriorKind} outer + hollow hole cleared).`
          );
        }
      } catch (err) {
        setAutoFrameStatus(
          err instanceof Error ? err.message : 'Unable to extract transparent frame PNG.'
        );
      } finally {
        setAutoFrameBusy(false);
      }
    },
    [autoFrameCenTol, autoFrameCenterY, autoFrameCutoutMode, autoFrameExtTol, autoFrameSourceUrl]
  );

  useEffect(() => {
    void runAutoFrameMethodCutout(
      PLAYER_HERO_CIRCLE_FRAME_URL,
      autoFrameExtTol,
      autoFrameCenTol,
      autoFrameCenterY,
      'hollow-frame'
    );
    // Initialize Extract Auto Hero Frame cutout preview once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRunExtractAuto = useCallback(
    (customCmd?: string) => {
      const cmdToRun = (customCmd ?? autoCommandInput).trim();
      if (customCmd) {
        setAutoCommandInput(customCmd);
      }
      soundEngine.playAbility('flame');
      const profile = buildExtractAutoProfile(cmdToRun, cards);
      setActiveAutoProfile(profile);
      setAutoAppliedToast(null);
      if (profile.extractionMode === 'card-border-layer') {
        setAutoFrameCutoutMode('card-border-layer');
        setAutoFrameSourceUrl(ACIDIC_CORROSION_SOURCE_URL);
        void runAutoFrameMethodCutout(
          ACIDIC_CORROSION_SOURCE_URL,
          18,
          autoFrameCenTol,
          autoFrameCenterY,
          'card-border-layer'
        );
        setAutoSubTab('frame-method');
      } else if (profile.extractionMode === 'hero-circle-frame') {
        const isEnemyCmd = /enemy|boss|spiked/i.test(cmdToRun);
        const frameSrc = isEnemyCmd
          ? ENEMY_HERO_CIRCLE_FRAME_URL
          : PLAYER_HERO_CIRCLE_FRAME_URL;
        setAutoFrameTargetSide(isEnemyCmd ? 'enemy' : 'player');
        setAutoFrameCutoutMode('hollow-frame');
        setAutoFrameSourceUrl(frameSrc);
        void runAutoFrameMethodCutout(
          frameSrc,
          autoFrameExtTol,
          autoFrameCenTol,
          autoFrameCenterY,
          'hollow-frame'
        );
        setAutoSubTab('frame-method');
      } else if (profile.extractionMode === 'solid-backdrop-cutout') {
        setAutoFrameCutoutMode('solid-backdrop');
        setAutoFrameSourceUrl(profile.extractZ3.heroImageUrl);
        void runAutoFrameMethodCutout(
          profile.extractZ3.heroImageUrl,
          36,
          autoFrameCenTol,
          autoFrameCenterY,
          'solid-backdrop'
        );
        setAutoSubTab('frame-method');
      } else if (profile.extractionMode === 'spell-scroll') {
        setSpellAutoFrameIndex(0);
        setAutoSubTab('simulator');
      }
    },
    [
      autoCommandInput,
      autoFrameCenTol,
      autoFrameCenterY,
      autoFrameExtTol,
      cards,
      runAutoFrameMethodCutout,
    ]
  );

  const handleApplyAutoToCard = useCallback(() => {
    if (!activeAutoProfile.card || !onUpdateCard) return;
    soundEngine.playClick();
    const updatedCard: CardData = {
      ...activeAutoProfile.card,
      ...activeAutoProfile.recommendedCardPatch,
    };
    onUpdateCard(updatedCard);
    setAutoAppliedToast(`Applied Extract Auto configuration to ${activeAutoProfile.cleanName}!`);
    setTimeout(() => setAutoAppliedToast(null), 3500);
  }, [activeAutoProfile, onUpdateCard]);

  const copyAutoPrompt = useCallback((key: string, text: string) => {
    soundEngine.playClick();
    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    setAutoCopiedKey(key);
    setTimeout(() => setAutoCopiedKey(null), 2400);
  }, []);

  const terrabaneCard = useMemo(
    () => cards.find((c) => c.id === 'card-terrabane-lvl1' || c.artKey === 'terrabane-lvl1') ?? cards[0],
    [cards]
  );
  const terrabaneLv2Card = useMemo(
    () =>
      cards.find((c) => c.id === 'card-terrabane-lvl2' || c.artKey === 'terrabane-lvl2') ??
      terrabaneCard,
    [cards, terrabaneCard]
  );
  const terrabaneLv3Card = useMemo(
    () =>
      cards.find((c) => c.id === 'card-terrabane-lvl3' || c.artKey === 'terrabane-lvl3') ??
      terrabaneCard,
    [cards, terrabaneCard]
  );
  const terrabaneLv4Card = useMemo(
    () =>
      cards.find((c) => c.id === 'card-terrabane-lvl4' || c.artKey === 'terrabane-lvl4') ??
      terrabaneLv3Card,
    [cards, terrabaneLv3Card]
  );
  const terrabaneLv6Card = useMemo(
    () =>
      cards.find((c) => c.id === 'card-terrabane-lvl6' || c.artKey === 'terrabane-lvl6') ??
      terrabaneLv4Card,
    [cards, terrabaneLv4Card]
  );
  const malakorLv6Card = useMemo(
    () =>
      cards.find((c) => c.id === 'card-malakor-lvl6' || c.artKey === 'malakor-lvl6') ?? null,
    [cards]
  );
  const blightfangLv6Card = useMemo(
    () =>
      cards.find((c) => c.id === 'card-blightfang-lvl6' || c.artKey === 'blightfang-lvl6') ?? null,
    [cards]
  );
  const glaciermawLv6Card = useMemo(
    () =>
      cards.find((c) => c.id === 'card-glaciermaw-lvl6' || c.artKey === 'glaciermaw-lvl6') ?? null,
    [cards]
  );
  const lvl1PilotCards = useMemo(() => {
    const build = (id: string, seq: string): CardData | null => {
      const found = cards.find((c) => c.id === id);
      if (!found) return null;
      return {
        ...found,
        attackSequence: seq,
        attackBreakoutShowLocation: tutorialShowLocation,
        attackSpeed: 1.0,
        attackSmoothness: 85,
      };
    };
    return [
      {
        key: 'ironclad' as const,
        title: 'IRONCLAD LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Bearded Horned Warrior · Golden Battleaxe Cleave',
        badge: 'WEAPON STRIKE',
        buttonLabel: 'Test Ironclad LVL 1',
        seqId: IRONCLAD_LVL1_STRIKE_ID,
        borderClass: 'border-amber-400/50 bg-[#14110e]',
        titleClass: 'text-amber-200',
        subtitleClass: 'text-[#c9b79c]',
        badgeClass: 'border-amber-400/55 bg-amber-950/70 text-amber-200',
        stageBorderClass: 'border-amber-500/35 bg-[#090807]',
        btnClass: 'border-amber-400/70 bg-amber-900/45 hover:bg-amber-800/55 text-amber-100',
        card: build('card-ironclad-lvl1', IRONCLAD_LVL1_STRIKE_ID),
      },
      {
        key: 'drakos' as const,
        title: 'DRAKOS LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Magma Hatchling Dragon · Mouth Fire Breath Cone',
        badge: 'DRAGON BREATH',
        buttonLabel: 'Test Drakos LVL 1',
        seqId: DRAKOS_LVL1_STRIKE_ID,
        borderClass: 'border-orange-400/45 bg-[#180f0a]',
        titleClass: 'text-orange-200',
        subtitleClass: 'text-[#cfb098]',
        badgeClass: 'border-orange-400/55 bg-orange-950/70 text-orange-200',
        stageBorderClass: 'border-orange-500/35 bg-[#0c0806]',
        btnClass: 'border-orange-400/70 bg-orange-900/50 hover:bg-orange-800/60 text-orange-100',
        card: build('card-drakos-lvl1', DRAKOS_LVL1_STRIKE_ID),
      },
      {
        key: 'duskweaver' as const,
        title: 'DUSKWEAVER LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Hooded Void Apprentice · Staff & Violet Orb Beam',
        badge: 'MAGE CAST',
        buttonLabel: 'Test Duskweaver LVL 1',
        seqId: DUSKWEAVER_LVL1_STRIKE_ID,
        borderClass: 'border-violet-400/50 bg-[#120d19]',
        titleClass: 'text-violet-200',
        subtitleClass: 'text-[#bfb2d6]',
        badgeClass: 'border-violet-400/55 bg-violet-950/70 text-violet-200',
        stageBorderClass: 'border-violet-500/35 bg-[#09070d]',
        btnClass: 'border-violet-400/70 bg-violet-900/50 hover:bg-violet-800/60 text-violet-100',
        card: build('card-duskweaver-lvl1', DUSKWEAVER_LVL1_STRIKE_ID),
      },
      {
        key: 'blightfang' as const,
        title: 'BLIGHTFANG LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Masked Swamp Scout · Twin Curved Jade Daggers',
        badge: 'VENOM X-SLASH',
        buttonLabel: 'Test Blightfang LVL 1',
        seqId: BLIGHTFANG_LVL1_STRIKE_ID,
        borderClass: 'border-emerald-400/50 bg-[#0d1610]',
        titleClass: 'text-emerald-200',
        subtitleClass: 'text-[#adcbb7]',
        badgeClass: 'border-emerald-400/55 bg-emerald-950/70 text-emerald-200',
        stageBorderClass: 'border-emerald-500/35 bg-[#060b08]',
        btnClass: 'border-emerald-400/70 bg-emerald-900/50 hover:bg-emerald-800/60 text-emerald-100',
        card: build('card-blightfang-lvl1', BLIGHTFANG_LVL1_STRIKE_ID),
      },
      {
        key: 'dawnblade' as const,
        title: 'DAWNBLADE LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Ivory-Tunic Squire · Radiant Solar Longsword',
        badge: 'SOLAR SLASH',
        buttonLabel: 'Test Dawnblade LVL 1',
        seqId: DAWNBLADE_LVL1_STRIKE_ID,
        borderClass: 'border-yellow-300/50 bg-[#17140b]',
        titleClass: 'text-yellow-100',
        subtitleClass: 'text-[#d4c9a8]',
        badgeClass: 'border-yellow-300/55 bg-yellow-950/70 text-yellow-200',
        stageBorderClass: 'border-yellow-400/35 bg-[#0b0905]',
        btnClass: 'border-yellow-300/70 bg-yellow-900/45 hover:bg-yellow-800/55 text-yellow-100',
        card: build('card-dawnblade-lvl1', DAWNBLADE_LVL1_STRIKE_ID),
      },
      {
        key: 'frostveil' as const,
        title: 'FROSTVEIL LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Fur-Hooded Initiate · Icy Longsword & Crystal Shards',
        badge: 'ICE SHARDS',
        buttonLabel: 'Test Frostveil LVL 1',
        seqId: FROSTVEIL_LVL1_STRIKE_ID,
        borderClass: 'border-sky-400/50 bg-[#0d141c]',
        titleClass: 'text-sky-200',
        subtitleClass: 'text-[#a8c6dc]',
        badgeClass: 'border-sky-400/55 bg-sky-950/70 text-sky-200',
        stageBorderClass: 'border-sky-500/35 bg-[#060a0e]',
        btnClass: 'border-sky-400/70 bg-sky-900/45 hover:bg-sky-800/55 text-sky-100',
        card: build('card-frostveil-lvl1', FROSTVEIL_LVL1_STRIKE_ID),
      },
      {
        key: 'voltreaver' as const,
        title: 'VOLTREAVER LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Iron-Masked Conduit · Storm Spear & Forked Bolts',
        badge: 'STORM SPEAR',
        buttonLabel: 'Test Voltreaver LVL 1',
        seqId: VOLTREAVER_LVL1_STRIKE_ID,
        borderClass: 'border-cyan-300/50 bg-[#0b151a]',
        titleClass: 'text-cyan-100',
        subtitleClass: 'text-[#a7cdd8]',
        badgeClass: 'border-cyan-300/55 bg-cyan-950/70 text-cyan-200',
        stageBorderClass: 'border-cyan-400/35 bg-[#050b0e]',
        btnClass: 'border-cyan-300/70 bg-cyan-900/45 hover:bg-cyan-800/55 text-cyan-100',
        card: build('card-voltreaver-lvl1', VOLTREAVER_LVL1_STRIKE_ID),
      },
      {
        key: 'crimsonhorn' as const,
        title: 'CRIMSONHORN LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Horned Brawler · Twin Notched Blood Cleavers',
        badge: 'TWIN CLEAVER',
        buttonLabel: 'Test Crimsonhorn LVL 1',
        seqId: CRIMSONHORN_LVL1_STRIKE_ID,
        borderClass: 'border-red-400/50 bg-[#1a0d0e]',
        titleClass: 'text-red-200',
        subtitleClass: 'text-[#d4b0b2]',
        badgeClass: 'border-red-400/55 bg-red-950/70 text-red-200',
        stageBorderClass: 'border-red-500/35 bg-[#0d0607]',
        btnClass: 'border-red-400/70 bg-red-900/45 hover:bg-red-800/55 text-red-100',
        card: build('card-crimsonhorn-lvl1', CRIMSONHORN_LVL1_STRIKE_ID),
      },
      {
        key: 'pyresoul' as const,
        title: 'PYRESOUL LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Black-Ash Hatchling · Golden Solar Feathers',
        badge: 'FIRE FEATHERS',
        buttonLabel: 'Test Pyresoul LVL 1',
        seqId: PYRESOUL_LVL1_STRIKE_ID,
        borderClass: 'border-amber-300/55 bg-[#1b1208]',
        titleClass: 'text-amber-100',
        subtitleClass: 'text-[#dac39a]',
        badgeClass: 'border-amber-300/55 bg-amber-950/70 text-amber-200',
        stageBorderClass: 'border-amber-400/35 bg-[#0d0904]',
        btnClass: 'border-amber-300/70 bg-amber-900/45 hover:bg-amber-800/55 text-amber-100',
        card: build('card-pyresoul-lvl1', PYRESOUL_LVL1_STRIKE_ID),
      },
      {
        key: 'tidemir' as const,
        title: 'TIDEMIR LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Coral-Antlered Siren · Turquoise Tidal Wave',
        badge: 'TIDAL WAVE',
        buttonLabel: 'Test Tidemir LVL 1',
        seqId: TIDEMIR_LVL1_STRIKE_ID,
        borderClass: 'border-teal-400/50 bg-[#0a1717]',
        titleClass: 'text-teal-200',
        subtitleClass: 'text-[#a3cec9]',
        badgeClass: 'border-teal-400/55 bg-teal-950/70 text-teal-200',
        stageBorderClass: 'border-teal-500/35 bg-[#050c0c]',
        btnClass: 'border-teal-400/70 bg-teal-900/45 hover:bg-teal-800/55 text-teal-100',
        card: build('card-tidemir-lvl1', TIDEMIR_LVL1_STRIKE_ID),
      },
      {
        key: 'emberfang' as const,
        title: 'EMBERFANG LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Obsidian Volcanic Brawler · Three-Pronged Molten Claws',
        badge: 'MOLTEN CLAWS',
        buttonLabel: 'Test Emberfang LVL 1',
        seqId: EMBERFANG_LVL1_STRIKE_ID,
        borderClass: 'border-orange-500/50 bg-[#190e0a]',
        titleClass: 'text-orange-200',
        subtitleClass: 'text-[#d4b29c]',
        badgeClass: 'border-orange-500/55 bg-orange-950/70 text-orange-200',
        stageBorderClass: 'border-orange-500/35 bg-[#0c0705]',
        btnClass: 'border-orange-500/70 bg-orange-900/45 hover:bg-orange-800/55 text-orange-100',
        card: build('card-emberfang-lvl1', EMBERFANG_LVL1_STRIKE_ID),
      },
      {
        key: 'zephyra' as const,
        title: 'ZEPHYRA LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Leather Falconer Scout · Longbow & Storm-Feathered Arrow',
        badge: 'STORM ARROW',
        buttonLabel: 'Test Zephyra LVL 1',
        seqId: ZEPHYRA_LVL1_STRIKE_ID,
        borderClass: 'border-teal-300/50 bg-[#0b1615]',
        titleClass: 'text-teal-100',
        subtitleClass: 'text-[#a6ccc8]',
        badgeClass: 'border-teal-300/55 bg-teal-950/70 text-teal-200',
        stageBorderClass: 'border-teal-400/35 bg-[#050b0a]',
        btnClass: 'border-teal-300/70 bg-teal-900/45 hover:bg-teal-800/55 text-teal-100',
        card: build('card-zephyra-lvl1', ZEPHYRA_LVL1_STRIKE_ID),
      },
      {
        key: 'gravehowl' as const,
        title: 'GRAVEHOWL LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Spectral-Ribbed Wolf · Crescent Violet Sonar Howl Waves',
        badge: 'SONIC HOWL',
        buttonLabel: 'Test Gravehowl LVL 1',
        seqId: GRAVEHOWL_LVL1_STRIKE_ID,
        borderClass: 'border-purple-400/50 bg-[#140d1b]',
        titleClass: 'text-purple-200',
        subtitleClass: 'text-[#c3b2d9]',
        badgeClass: 'border-purple-400/55 bg-purple-950/70 text-purple-200',
        stageBorderClass: 'border-purple-500/35 bg-[#0a060e]',
        btnClass: 'border-purple-400/70 bg-purple-900/45 hover:bg-purple-800/55 text-purple-100',
        card: build('card-gravehowl-lvl1', GRAVEHOWL_LVL1_STRIKE_ID),
      },
      {
        key: 'ironvow' as const,
        title: 'IRONVOW LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Cyclops Bronze Golem · Clockwork Hammer & Buckler Smash',
        badge: 'FORGE HAMMER',
        buttonLabel: 'Test Ironvow LVL 1',
        seqId: IRONVOW_LVL1_STRIKE_ID,
        borderClass: 'border-amber-500/50 bg-[#17110b]',
        titleClass: 'text-amber-200',
        subtitleClass: 'text-[#cfbea3]',
        badgeClass: 'border-amber-500/55 bg-amber-950/70 text-amber-200',
        stageBorderClass: 'border-amber-600/35 bg-[#0b0805]',
        btnClass: 'border-amber-500/70 bg-amber-900/45 hover:bg-amber-800/55 text-amber-100',
        card: build('card-ironvow-lvl1', IRONVOW_LVL1_STRIKE_ID),
      },
      {
        key: 'valoris' as const,
        title: 'VALORIS LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Brown-Haired Dawn Squire · Radiant Golden Longsword Cleave',
        badge: 'DAWN CLEAVE',
        buttonLabel: 'Test Valoris LVL 1',
        seqId: VALORIS_LVL1_STRIKE_ID,
        borderClass: 'border-yellow-400/50 bg-[#181409]',
        titleClass: 'text-yellow-100',
        subtitleClass: 'text-[#d9cda4]',
        badgeClass: 'border-yellow-400/55 bg-yellow-950/70 text-yellow-200',
        stageBorderClass: 'border-yellow-500/35 bg-[#0c0a04]',
        btnClass: 'border-yellow-400/70 bg-yellow-900/45 hover:bg-yellow-800/55 text-yellow-100',
        card: build('card-valoris-lvl1', VALORIS_LVL1_STRIKE_ID),
      },
      {
        key: 'umbris' as const,
        title: 'UMBRIS LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Purple-Hooded Void Rogue · Twin Daggers & Shadow Clone Dash',
        badge: 'VOID PHANTOM',
        buttonLabel: 'Test Umbris LVL 1',
        seqId: UMBRIS_LVL1_STRIKE_ID,
        borderClass: 'border-fuchsia-400/50 bg-[#160c1a]',
        titleClass: 'text-fuchsia-200',
        subtitleClass: 'text-[#cfafd8]',
        badgeClass: 'border-fuchsia-400/55 bg-fuchsia-950/70 text-fuchsia-200',
        stageBorderClass: 'border-fuchsia-500/35 bg-[#0b060e]',
        btnClass: 'border-fuchsia-400/70 bg-fuchsia-900/45 hover:bg-fuchsia-800/55 text-fuchsia-100',
        card: build('card-umbris-lvl1', UMBRIS_LVL1_STRIKE_ID),
      },
      {
        key: 'sylphora' as const,
        title: 'SYLPHORA LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Elf Dew Sprite · Frost Crystal Orb & Blooming Snowflake Burst',
        badge: 'FROST BLOOM',
        buttonLabel: 'Test Sylphora LVL 1',
        seqId: SYLPHORA_LVL1_STRIKE_ID,
        borderClass: 'border-cyan-400/50 bg-[#0b151a]',
        titleClass: 'text-cyan-100',
        subtitleClass: 'text-[#b5d7df]',
        badgeClass: 'border-cyan-400/55 bg-cyan-950/70 text-cyan-200',
        stageBorderClass: 'border-cyan-500/35 bg-[#060d11]',
        btnClass: 'border-cyan-400/70 bg-cyan-900/45 hover:bg-cyan-800/55 text-cyan-100',
        card: build('card-sylphora-lvl1', SYLPHORA_LVL1_STRIKE_ID),
      },
      {
        key: 'vorgrim' as const,
        title: 'VORGRIM LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Hooded Skeleton Executioner · Heavy Notched Cleaver & Grave Rend',
        badge: 'DREAD CLEAVE',
        buttonLabel: 'Test Vorgrim LVL 1',
        seqId: VORGRIM_LVL1_STRIKE_ID,
        borderClass: 'border-emerald-400/45 bg-[#101613]',
        titleClass: 'text-emerald-100',
        subtitleClass: 'text-[#c0cfc7]',
        badgeClass: 'border-emerald-500/55 bg-emerald-950/70 text-emerald-200',
        stageBorderClass: 'border-emerald-600/35 bg-[#070b09]',
        btnClass: 'border-emerald-500/70 bg-emerald-900/45 hover:bg-emerald-800/55 text-emerald-100',
        card: build('card-vorgrim-lvl1', VORGRIM_LVL1_STRIKE_ID),
      },
      {
        key: 'astralon' as const,
        title: 'ASTRALON LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Astral Watch Initiate · Golden Astrolabe & Starlight Lightning Nova',
        badge: 'NOVA PULSE',
        buttonLabel: 'Test Astralon LVL 1',
        seqId: ASTRALON_LVL1_STRIKE_ID,
        borderClass: 'border-sky-400/50 bg-[#0d1220]',
        titleClass: 'text-sky-100',
        subtitleClass: 'text-[#b8c6e6]',
        badgeClass: 'border-sky-400/55 bg-sky-950/70 text-sky-200',
        stageBorderClass: 'border-sky-500/35 bg-[#060911]',
        btnClass: 'border-sky-400/70 bg-sky-900/45 hover:bg-sky-800/55 text-sky-100',
        card: build('card-astralon-lvl1', ASTRALON_LVL1_STRIKE_ID),
      },
      {
        key: 'nyxaris' as const,
        title: 'NYXARIS LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Nightshade Initiate · Hooded Rogue & Emerald Venom Dagger Arcs',
        badge: 'VIPER ARC',
        buttonLabel: 'Test Nyxaris LVL 1',
        seqId: NYXARIS_LVL1_STRIKE_ID,
        borderClass: 'border-emerald-400/50 bg-[#0d1612]',
        titleClass: 'text-emerald-100',
        subtitleClass: 'text-[#b7d6c6]',
        badgeClass: 'border-emerald-400/55 bg-emerald-950/70 text-emerald-200',
        stageBorderClass: 'border-emerald-500/35 bg-[#060d0a]',
        btnClass: 'border-emerald-400/70 bg-emerald-900/45 hover:bg-emerald-800/55 text-emerald-100',
        card: build('card-nyxaris-lvl1', NYXARIS_LVL1_STRIKE_ID),
      },
      {
        key: 'thornguard' as const,
        title: 'THORNGUARD LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Sapling Sentinel · Glowing Green Thorn Vines & Grove Spores',
        badge: 'THORN WHIP',
        buttonLabel: 'Test Thornguard LVL 1',
        seqId: THORNGUARD_LVL1_STRIKE_ID,
        borderClass: 'border-lime-400/50 bg-[#10180d]',
        titleClass: 'text-lime-100',
        subtitleClass: 'text-[#c2d8b4]',
        badgeClass: 'border-lime-400/55 bg-lime-950/70 text-lime-200',
        stageBorderClass: 'border-lime-500/35 bg-[#080d06]',
        btnClass: 'border-lime-400/70 bg-lime-900/45 hover:bg-lime-800/55 text-lime-100',
        card: build('card-thornguard-lvl1', THORNGUARD_LVL1_STRIKE_ID),
      },
      {
        key: 'kryovex' as const,
        title: 'KRYOVEX LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Frost Squire · Ice-Tipped Spear Thrust & Cyan Shard Starburst',
        badge: 'SHARD BURST',
        buttonLabel: 'Test Kryovex LVL 1',
        seqId: KRYOVEX_LVL1_STRIKE_ID,
        borderClass: 'border-cyan-400/50 bg-[#0d1720]',
        titleClass: 'text-cyan-100',
        subtitleClass: 'text-[#b8d3e6]',
        badgeClass: 'border-cyan-400/55 bg-cyan-950/70 text-cyan-200',
        stageBorderClass: 'border-cyan-500/35 bg-[#060c12]',
        btnClass: 'border-cyan-400/70 bg-cyan-900/45 hover:bg-cyan-800/55 text-cyan-100',
        card: build('card-kryovex-lvl1', KRYOVEX_LVL1_STRIKE_ID),
      },
      {
        key: 'terrabane' as const,
        title: 'TERRABANE LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Basalt Initiate · Replaced Old Kit w/ Pure Extract Auto Hammer Slam',
        badge: 'CRATER SLAM',
        buttonLabel: 'Test Terrabane LVL 1',
        seqId: TERRABANE_LVL1_STRIKE_ID,
        borderClass: 'border-stone-400/50 bg-[#141614]',
        titleClass: 'text-stone-100',
        subtitleClass: 'text-[#c9cdc5]',
        badgeClass: 'border-amber-400/55 bg-amber-950/70 text-amber-200',
        stageBorderClass: 'border-stone-500/35 bg-[#090b09]',
        btnClass: 'border-amber-400/70 bg-amber-900/45 hover:bg-amber-800/55 text-amber-100',
        card: build('card-terrabane-lvl1', TERRABANE_LVL1_STRIKE_ID),
      },
      {
        key: 'aurelius' as const,
        title: 'AURELIUS LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Gilded Aspirant · Lionheart Broadsword & Radiant Golden Crescent',
        badge: 'SUN CRESCENT',
        buttonLabel: 'Test Aurelius LVL 1',
        seqId: AURELIUS_LVL1_STRIKE_ID,
        borderClass: 'border-amber-400/50 bg-[#19140c]',
        titleClass: 'text-amber-100',
        subtitleClass: 'text-[#dfd0b0]',
        badgeClass: 'border-yellow-400/55 bg-yellow-950/70 text-yellow-200',
        stageBorderClass: 'border-amber-500/35 bg-[#0d0a05]',
        btnClass: 'border-yellow-400/70 bg-yellow-900/45 hover:bg-yellow-800/55 text-yellow-100',
        card: build('card-aurelius-lvl1', AURELIUS_LVL1_STRIKE_ID),
      },
      {
        key: 'voltcaliber' as const,
        title: 'VOLTCALIBER LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Spark Apprentice · Arc-Plasma Pistol & Cyan Starburst Bolts',
        badge: 'ARC BLAST',
        buttonLabel: 'Test Voltcaliber LVL 1',
        seqId: VOLTCALIBER_LVL1_STRIKE_ID,
        borderClass: 'border-blue-400/50 bg-[#0d1421]',
        titleClass: 'text-blue-100',
        subtitleClass: 'text-[#b7cceb]',
        badgeClass: 'border-sky-400/55 bg-sky-950/70 text-sky-200',
        stageBorderClass: 'border-blue-500/35 bg-[#060a12]',
        btnClass: 'border-sky-400/70 bg-sky-900/45 hover:bg-sky-800/55 text-sky-100',
        card: build('card-voltcaliber-lvl1', VOLTCALIBER_LVL1_STRIKE_ID),
      },
      {
        key: 'veilwing' as const,
        title: 'VEILWING LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Dusk Shrieker · Hooded Mystic & Hollow Violet-Cyan Sonic Rings',
        badge: 'SONIC SHRIEK',
        buttonLabel: 'Test Veilwing LVL 1',
        seqId: VEILWING_LVL1_STRIKE_ID,
        borderClass: 'border-indigo-400/50 bg-[#0d1020]',
        titleClass: 'text-indigo-100',
        subtitleClass: 'text-[#bcc4ea]',
        badgeClass: 'border-cyan-400/55 bg-indigo-950/70 text-cyan-200',
        stageBorderClass: 'border-indigo-500/35 bg-[#060711]',
        btnClass: 'border-cyan-400/70 bg-indigo-900/45 hover:bg-indigo-800/55 text-cyan-100',
        card: build('card-veilwing-lvl1', VEILWING_LVL1_STRIKE_ID),
      },
      {
        key: 'cindermaw' as const,
        title: 'CINDERMAW LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Ash Pup · Leaping Flame Breath & Explosive Ember Starburst',
        badge: 'EMBER BREATH',
        buttonLabel: 'Test Cindermaw LVL 1',
        seqId: CINDERMAW_LVL1_STRIKE_ID,
        borderClass: 'border-orange-500/50 bg-[#1a0f0a]',
        titleClass: 'text-orange-100',
        subtitleClass: 'text-[#e3c2ab]',
        badgeClass: 'border-orange-400/55 bg-orange-950/70 text-orange-200',
        stageBorderClass: 'border-orange-500/35 bg-[#0f0704]',
        btnClass: 'border-orange-400/70 bg-orange-900/45 hover:bg-orange-800/55 text-orange-100',
        card: build('card-cindermaw-lvl1', CINDERMAW_LVL1_STRIKE_ID),
      },
      {
        key: 'basaltion' as const,
        title: 'BASALTION LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Quarry Shard · Cracked Basalt Fist & Amber Rock Shockwave',
        badge: 'SEISMIC FIST',
        buttonLabel: 'Test Basaltion LVL 1',
        seqId: BASALTION_LVL1_STRIKE_ID,
        borderClass: 'border-stone-400/50 bg-[#161513]',
        titleClass: 'text-stone-100',
        subtitleClass: 'text-[#ccc6bd]',
        badgeClass: 'border-amber-400/55 bg-stone-900/80 text-amber-200',
        stageBorderClass: 'border-stone-500/35 bg-[#0c0b0a]',
        btnClass: 'border-amber-400/70 bg-stone-800/60 hover:bg-stone-700/70 text-amber-100',
        card: build('card-basaltion-lvl1', BASALTION_LVL1_STRIKE_ID),
      },
      {
        key: 'solarion' as const,
        title: 'SOLARION LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Sunfeather Novice · Gilded Sun-Spear & Hollow Solar Halo Ring',
        badge: 'SUN LANCE',
        buttonLabel: 'Test Solarion LVL 1',
        seqId: SOLARION_LVL1_STRIKE_ID,
        borderClass: 'border-amber-300/50 bg-[#1a160c]',
        titleClass: 'text-amber-100',
        subtitleClass: 'text-[#e2d8b8]',
        badgeClass: 'border-yellow-300/55 bg-amber-950/70 text-yellow-100',
        stageBorderClass: 'border-amber-400/35 bg-[#0e0c06]',
        btnClass: 'border-yellow-300/70 bg-amber-900/45 hover:bg-amber-800/55 text-yellow-50',
        card: build('card-solarion-lvl1', SOLARION_LVL1_STRIKE_ID),
      },
      {
        key: 'plagueborn' as const,
        title: 'PLAGUEBORN LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Blight Apprentice · Thrown Emerald Flask & Acid Shatter Splash',
        badge: 'BLIGHT VIAL',
        buttonLabel: 'Test Plagueborn LVL 1',
        seqId: PLAGUEBORN_LVL1_STRIKE_ID,
        borderClass: 'border-emerald-500/50 bg-[#0d1710]',
        titleClass: 'text-emerald-100',
        subtitleClass: 'text-[#b7d6be]',
        badgeClass: 'border-emerald-400/55 bg-emerald-950/70 text-emerald-200',
        stageBorderClass: 'border-emerald-500/35 bg-[#060c07]',
        btnClass: 'border-emerald-400/70 bg-emerald-900/45 hover:bg-emerald-800/55 text-emerald-100',
        card: build('card-plagueborn-lvl1', PLAGUEBORN_LVL1_STRIKE_ID),
      },
      {
        key: 'riftwarden' as const,
        title: 'RIFTWARDEN LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Chronos Initiate · Hourglass & Hollow Cyan Time-Portal Spiral',
        badge: 'CHRONO RIFT',
        buttonLabel: 'Test Riftwarden LVL 1',
        seqId: RIFTWARDEN_LVL1_STRIKE_ID,
        borderClass: 'border-cyan-400/50 bg-[#0c161d]',
        titleClass: 'text-cyan-100',
        subtitleClass: 'text-[#b7d4e2]',
        badgeClass: 'border-cyan-300/55 bg-cyan-950/70 text-cyan-200',
        stageBorderClass: 'border-cyan-500/35 bg-[#060b0f]',
        btnClass: 'border-cyan-400/70 bg-cyan-900/45 hover:bg-cyan-800/55 text-cyan-100',
        card: build('card-riftwarden-lvl1', RIFTWARDEN_LVL1_STRIKE_ID),
      },
      {
        key: 'glaciermaw' as const,
        title: 'GLACIERMAW LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Rime Hatchling · Frost Breath Cone & Blizzard Ice Shards',
        badge: 'RIME BREATH',
        buttonLabel: 'Test Glaciermaw LVL 1',
        seqId: GLACIERMAW_LVL1_STRIKE_ID,
        borderClass: 'border-sky-400/50 bg-[#0b1822]',
        titleClass: 'text-sky-100',
        subtitleClass: 'text-[#b7d6ea]',
        badgeClass: 'border-sky-300/55 bg-sky-950/70 text-sky-200',
        stageBorderClass: 'border-sky-500/35 bg-[#060c12]',
        btnClass: 'border-sky-400/70 bg-sky-900/45 hover:bg-sky-800/55 text-sky-100',
        card: build('card-glaciermaw-lvl1', GLACIERMAW_LVL1_STRIKE_ID),
      },
      {
        key: 'morgatha' as const,
        title: 'MORGATHA LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Grave Initiate · Twin Soul Wisps & Hollow Emerald Portal',
        badge: 'SOUL VORTEX',
        buttonLabel: 'Test Morgatha LVL 1',
        seqId: MORGATHA_LVL1_STRIKE_ID,
        borderClass: 'border-emerald-400/50 bg-[#140e1f]',
        titleClass: 'text-emerald-100',
        subtitleClass: 'text-[#c9b8df]',
        badgeClass: 'border-emerald-300/55 bg-emerald-950/70 text-emerald-200',
        stageBorderClass: 'border-emerald-500/35 bg-[#0b0712]',
        btnClass: 'border-emerald-400/70 bg-emerald-900/45 hover:bg-emerald-800/55 text-emerald-100',
        card: build('card-morgatha-lvl1', MORGATHA_LVL1_STRIKE_ID),
      },
      {
        key: 'kenjira' as const,
        title: 'KENJIRA LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Straw Hat Drifter · Triple Lightning Crescent Katana Draw',
        badge: 'STORM RONIN',
        buttonLabel: 'Test Kenjira LVL 1',
        seqId: KENJIRA_LVL1_STRIKE_ID,
        borderClass: 'border-blue-400/50 bg-[#0d1524]',
        titleClass: 'text-blue-100',
        subtitleClass: 'text-[#b7cceb]',
        badgeClass: 'border-blue-300/55 bg-blue-950/70 text-blue-200',
        stageBorderClass: 'border-blue-500/35 bg-[#060a14]',
        btnClass: 'border-blue-400/70 bg-blue-900/45 hover:bg-blue-800/55 text-blue-100',
        card: build('card-kenjira-lvl1', KENJIRA_LVL1_STRIKE_ID),
      },
      {
        key: 'thalassor' as const,
        title: 'THALASSOR LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Barnacle Hatchling · Tidal Whip & Hollow Whirlpool Vortex',
        badge: 'ABYSSAL KRAKEN',
        buttonLabel: 'Test Thalassor LVL 1',
        seqId: THALASSOR_LVL1_STRIKE_ID,
        borderClass: 'border-teal-400/50 bg-[#071819]',
        titleClass: 'text-teal-100',
        subtitleClass: 'text-[#a5d7d5]',
        badgeClass: 'border-teal-300/55 bg-teal-950/70 text-teal-200',
        stageBorderClass: 'border-teal-500/35 bg-[#040d0e]',
        btnClass: 'border-teal-400/70 bg-teal-900/45 hover:bg-teal-800/55 text-teal-100',
        card: build('card-thalassor-lvl1', THALASSOR_LVL1_STRIKE_ID),
      },
      {
        key: 'vesperion' as const,
        title: 'VESPERION LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Nightspawn · Blood-Mist Vortex & Triple Ruby Fang Slashes',
        badge: 'CRIMSON VAMPIRE',
        buttonLabel: 'Test Vesperion LVL 1',
        seqId: VESPERION_LVL1_STRIKE_ID,
        borderClass: 'border-rose-500/50 bg-[#1a090d]',
        titleClass: 'text-rose-100',
        subtitleClass: 'text-[#e0b2bb]',
        badgeClass: 'border-rose-400/55 bg-rose-950/70 text-rose-200',
        stageBorderClass: 'border-rose-500/35 bg-[#100407]',
        btnClass: 'border-rose-400/70 bg-rose-900/45 hover:bg-rose-800/55 text-rose-100',
        card: build('card-vesperion-lvl1', VESPERION_LVL1_STRIKE_ID),
      },
      {
        key: 'kairozen' as const,
        title: 'KAIROZEN LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Temple Novice · Sunfist Beam & Hollow Golden Solar Halo',
        badge: 'SUNFIST MONK',
        buttonLabel: 'Test Kairozen LVL 1',
        seqId: KAIROZEN_LVL1_STRIKE_ID,
        borderClass: 'border-amber-400/50 bg-[#1c1308]',
        titleClass: 'text-amber-100',
        subtitleClass: 'text-[#e2cda2]',
        badgeClass: 'border-amber-300/55 bg-amber-950/70 text-amber-200',
        stageBorderClass: 'border-amber-500/35 bg-[#100a04]',
        btnClass: 'border-amber-400/70 bg-amber-900/45 hover:bg-amber-800/55 text-amber-100',
        card: build('card-kairozen-lvl1', KAIROZEN_LVL1_STRIKE_ID),
      },
      {
        key: 'ursarion' as const,
        title: 'URSARION LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Cub Sentinel · Emerald Claw Arcs & Hollow Druid Ring',
        badge: 'IRONHIDE DRUID',
        buttonLabel: 'Test Ursarion LVL 1',
        seqId: URSARION_LVL1_STRIKE_ID,
        borderClass: 'border-emerald-500/50 bg-[#0b1710]',
        titleClass: 'text-emerald-100',
        subtitleClass: 'text-[#b4d6c0]',
        badgeClass: 'border-emerald-400/55 bg-emerald-950/70 text-emerald-200',
        stageBorderClass: 'border-emerald-500/35 bg-[#060d09]',
        btnClass: 'border-emerald-400/70 bg-emerald-900/45 hover:bg-emerald-800/55 text-emerald-100',
        card: build('card-ursarion-lvl1', URSARION_LVL1_STRIKE_ID),
      },
      {
        key: 'ravenna' as const,
        title: 'RAVENNA LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Deckhand Rascal · Storm Lightning Cutlass & Cross Bolts',
        badge: 'STORM PIRATE',
        buttonLabel: 'Test Ravenna LVL 1',
        seqId: RAVENNA_LVL1_STRIKE_ID,
        borderClass: 'border-cyan-400/50 bg-[#08171c]',
        titleClass: 'text-cyan-100',
        subtitleClass: 'text-[#a8d8e2]',
        badgeClass: 'border-cyan-300/55 bg-cyan-950/70 text-cyan-200',
        stageBorderClass: 'border-cyan-500/35 bg-[#050e12]',
        btnClass: 'border-cyan-400/70 bg-cyan-900/45 hover:bg-cyan-800/55 text-cyan-100',
        card: build('card-ravenna-lvl1', RAVENNA_LVL1_STRIKE_ID),
      },
      {
        key: 'luminara' as const,
        title: 'LUMINARA LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Wisp Spark · Golden Lantern Beam & Solar Starburst',
        badge: 'LANTERN WISP',
        buttonLabel: 'Test Luminara LVL 1',
        seqId: LUMINARA_LVL1_STRIKE_ID,
        borderClass: 'border-yellow-400/50 bg-[#1a1507]',
        titleClass: 'text-yellow-100',
        subtitleClass: 'text-[#e5d59f]',
        badgeClass: 'border-yellow-300/55 bg-yellow-950/70 text-yellow-200',
        stageBorderClass: 'border-yellow-500/35 bg-[#100c04]',
        btnClass: 'border-yellow-400/70 bg-yellow-900/45 hover:bg-yellow-800/55 text-yellow-100',
        card: build('card-luminara-lvl1', LUMINARA_LVL1_STRIKE_ID),
      },
      {
        key: 'kitsara' as const,
        title: 'KITSARA LVL 1 (EXACT PORTRAIT)',
        subtitle: 'Fluffy Twin-Tail Pup · Ear & Twin-Tail Golden Lightning',
        badge: '2-TAIL ARC',
        buttonLabel: 'Test Kitsara LVL 1',
        seqId: KITSARA_LVL1_STRIKE_ID,
        borderClass: 'border-amber-300/50 bg-[#1a1409]',
        titleClass: 'text-amber-100',
        subtitleClass: 'text-[#e8d29d]',
        badgeClass: 'border-amber-300/55 bg-amber-950/70 text-amber-200',
        stageBorderClass: 'border-amber-400/35 bg-[#100c05]',
        btnClass: 'border-amber-300/70 bg-amber-900/45 hover:bg-amber-800/55 text-amber-100',
        card: build('card-kitsara-lvl1', KITSARA_LVL1_STRIKE_ID),
      },
    ];
  }, [cards, tutorialShowLocation]);
  const z1PreviewCard = useMemo<CardData | null>(
    () =>
      terrabaneLv3Card
        ? {
            ...terrabaneLv3Card,
            attackSequence: TERRABANE_EXTRACT_Z1_ID,
            attackBreakoutShowLocation: tutorialShowLocation,
          }
        : null,
    [terrabaneLv3Card, tutorialShowLocation]
  );
  const z2PreviewCard = useMemo<CardData | null>(
    () =>
      terrabaneLv4Card
        ? {
            ...terrabaneLv4Card,
            attackSequence: TERRABANE_EXTRACT_Z2_ID,
            attackBreakoutShowLocation: tutorialShowLocation,
          }
        : null,
    [terrabaneLv4Card, tutorialShowLocation]
  );
  const activeZ3Card = useMemo<CardData | null>(
    () =>
      z3ShowcaseChar === 'glaciermaw' && glaciermawLv6Card
        ? glaciermawLv6Card
        : z3ShowcaseChar === 'blightfang' && blightfangLv6Card
          ? blightfangLv6Card
          : z3ShowcaseChar === 'malakor' && malakorLv6Card
            ? malakorLv6Card
            : terrabaneLv6Card,
    [blightfangLv6Card, glaciermawLv6Card, malakorLv6Card, terrabaneLv6Card, z3ShowcaseChar]
  );
  const activeZ3HeroOverride = useMemo(
    () => resolveExtractAutoLvl3Z3HeroForCard(activeZ3Card),
    [activeZ3Card]
  );
  const z3PreviewCard = useMemo<CardData | null>(
    () =>
      activeZ3Card
        ? {
            ...activeZ3Card,
            attackSequence:
              z3ShowcaseChar === 'glaciermaw'
                ? GLACIERMAW_LVL6_STRIKE_ID
                : z3ShowcaseChar === 'blightfang'
                  ? BLIGHTFANG_LVL6_STRIKE_ID
                  : z3ShowcaseChar === 'malakor'
                    ? MALAKOR_LVL6_STRIKE_ID
                    : TERRABANE_EXTRACT_Z2_ID,
            attackBreakoutShowLocation: tutorialShowLocation,
          }
        : null,
    [activeZ3Card, tutorialShowLocation, z3ShowcaseChar]
  );

  const activeVfxCategory = useMemo(
    () => EXTRACT_Y_CATEGORIES.find((c) => c.id === selectedVfxCategory) ?? EXTRACT_Y_CATEGORIES[0],
    [selectedVfxCategory]
  );

  const sectionTabs: { id: ExtractTutorialSection; label: string; icon: React.ReactNode }[] = [
    { id: 'extract-auto', label: '0. ✨ EXTRACT AUTO (ALL-IN-ONE PIPELINE)', icon: <Wand2 className="w-4 h-4 text-amber-300" /> },
    { id: 'extract-s', label: '1S. 📜 EXTRACT S · SPELL SCROLL', icon: <Sparkles className="w-4 h-4 text-emerald-300" /> },
    { id: 'extract-z-showcase', label: '1. EXTRACT Z STANDARD (FIELD FRAME)', icon: <Sword className="w-4 h-4 text-amber-300" /> },
    { id: 'extract-z3-super-power', label: '2. EXTRACT Z3 · SUPER POWER', icon: <Flame className="w-4 h-4 text-orange-400" /> },
    { id: 'attack-sequences', label: '3. SUMMON, ABILITY & STRIKE CHANNELS', icon: <Video className="w-4 h-4 text-amber-300" /> },
    { id: 'battlefield-vfx', label: '4. 6 BATTLEFIELD VFX LAYERS', icon: <Sparkles className="w-4 h-4 text-amber-300" /> },
    { id: 'movie-studio', label: '5. MOVIE STUDIO WEBP BUILDER', icon: <Film className="w-4 h-4 text-sky-400" /> },
    { id: 'next-gen-upgrades', label: '6. LVL 2 FURY & WEBGL2 MORPH', icon: <Zap className="w-4 h-4 text-emerald-300" /> },
  ];

  return (
    <div className="space-y-6">
      {/* Header — guide framing + big-screen note */}
      <div className="fantasy-panel rounded-xl p-5 border border-amber-500/50 bg-gradient-to-r from-[#1c140d] via-[#241a12] to-[#16120e] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500/30 to-orange-700/20 border-2 border-amber-400/60 flex items-center justify-center text-amber-300 shrink-0">
              <Sword className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[10px] font-display font-extrabold tracking-wider uppercase bg-amber-500/20 border border-amber-400/40 text-amber-200">
                  Extract Z Standard · 60fps Cinema WebP
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-display font-bold uppercase bg-emerald-950/60 border border-emerald-500/40 text-emerald-300">
                  Battlefield Frame 100% Fixed
                </span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f5d28c]">
                EXTRACT Z MASTERCLASS: BATTLEFIELD-FRAME CINEMA WEBP &amp; 3D ACTION
              </h2>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded bg-black/40 border border-amber-500/30 text-[10px] font-display font-bold text-amber-200">
            READ-ONLY GUIDE · NO CARD MUTATION HERE
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[#d6c9b2] leading-relaxed">
          <strong>The Extract Z, Z1, Z2 &amp; Z3 Evolution:</strong> <strong>Extract Z</strong> matches the
          compact battlefield card frame 1:1. <strong>Extract Z1</strong> (Terrabane LVL 3) locks the
          card <strong>100% static</strong> so only the character leaps outside the border.{' '}
          <strong>Extract Z2</strong> (Terrabane LVL 4 &amp; LVL 6) adds a{' '}
          <strong>Location Backdrop toggle</strong> inside the static frame.{' '}
          <strong>Extract Z3</strong> (Terrabane LVL 6) introduces <strong>Hold-to-Charge Super Power</strong>{' '}
          + <strong>Upgrade Super Power (+2s)</strong>, scaling fiery rock barrages across 2s, 4s, and 6s!
        </p>

        <div className="flex items-start gap-2.5 rounded-lg border border-sky-500/40 bg-sky-950/25 px-3.5 py-2.5">
          <Monitor className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
          <p className="text-[11px] sm:text-xs text-[#d6e6f5] leading-relaxed">
            <strong>Computer / big screen recommended.</strong> Abyssal Legends is designed for a
            laptop or desktop at full width — the Abilities and Movie builders need the room. On a
            small window, maximize the browser (or use fullscreen) so panels and previews stay
            readable.
          </p>
        </div>

        {onNavigateToArtForge && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNavigateToArtForge('abilities-animations');
              }}
              className="btn-bronze-gold px-3 py-1.5 rounded text-xs font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              Open Abilities Studio <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNavigateToArtForge('movie');
              }}
              className="btn-bronze-purple px-3 py-1.5 rounded text-xs font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              Open Movie Studio (WebP Builder) <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Section Navigation */}
        <div className="pt-3 border-t border-[#4a3622] flex flex-wrap gap-2">
          {sectionTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setActiveSection(tab.id);
              }}
              className={`px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-2 cursor-pointer transition-all border ${
                activeSection === tab.id
                  ? 'bg-[#3d2917] border-amber-400 text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.3)]'
                  : 'bg-[#15110e] border-[#503b27] text-[#a9987e] hover:text-[#e4d4ba]'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* ===== 0. EXTRACT AUTO · ALL-IN-ONE PIPELINE ===== */}
      {activeSection === 'extract-auto' && (
        <div className="space-y-6">
          {/* Header Card */}
          <div className="fantasy-panel rounded-xl p-5 border border-amber-500/50 bg-gradient-to-r from-[#1f150d] via-[#2a1b10] to-[#1a120c] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-amber-500/30 to-orange-600/25 border-2 border-amber-400/70 flex items-center justify-center text-amber-300 shrink-0 shadow-[0_0_16px_rgba(245,158,11,0.35)]">
                  <Wand2 className="w-5 h-5 text-amber-300 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-display font-extrabold tracking-wider uppercase bg-amber-500/20 border border-amber-400/40 text-amber-200">
                      ALL-IN-ONE EXTRACT ENGINE
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-display font-bold uppercase bg-emerald-950/70 border border-emerald-500/40 text-emerald-300">
                      EXTRACT Z + Z1 + Z2 + Z3 + Y UNIFIED
                    </span>
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-wider text-[#f5d28c]">
                    EXTRACT AUTO: ONE COMMAND FOR ALL EXTRACTIONS &amp; GAMEPLAY
                  </h2>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded bg-black/50 border border-amber-500/35 text-[10px] font-display font-bold text-amber-300">
                INPUT: extract auto &quot;[thing]&quot;
              </span>
            </div>

            <p className="text-xs sm:text-sm text-[#d6c9b2] leading-relaxed">
              <strong>Extract Auto</strong> combines every extraction tier into a single automated pipeline:
              <strong>Extract Z</strong> (battlefield frame 1:1), <strong>Extract Z1</strong> (static-card 3D character breakout),
              <strong>Extract Z2</strong> (mandatory portrait-extracted empty location scene, <strong>toggled ON by default on every card</strong>), <strong>Extract Z3</strong> (6s hold-to-charge Super Power + lossless unclipped hero sprite with 3 Golden Rules),
              and <strong>Extract Y</strong> (6-layer elemental VFX). Never skip the Location extraction step!
            </p>

            {/* Arcane Terminal Command Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRunExtractAuto();
              }}
              className="space-y-2.5"
            >
              <div className="relative rounded-xl border-2 border-amber-500/60 bg-[#0e0a07] p-2 flex items-center gap-2 shadow-[0_0_20px_rgba(245,158,11,0.25)] focus-within:border-amber-300 focus-within:shadow-[0_0_24px_rgba(245,158,11,0.4)]">
                <div className="pl-2 flex items-center gap-1.5 text-amber-400/80 shrink-0 font-mono text-sm font-bold select-none">
                  <Terminal className="w-4 h-4 text-amber-400" />
                  <span>&gt;_</span>
                </div>
                <input
                  type="text"
                  value={autoCommandInput}
                  onChange={(e) => setAutoCommandInput(e.target.value)}
                  placeholder='e.g. extract auto "glaciermaw lvl 6" super power  or  extract auto "kitsara lvl 1" strike'
                  className="w-full bg-transparent border-0 outline-none font-mono text-xs sm:text-sm text-[#f6ead3] placeholder:text-[#8d7c66] focus:ring-0"
                />
                <button
                  type="submit"
                  className="btn-bronze-gold px-4 py-2 rounded-lg text-xs font-display font-extrabold tracking-wider uppercase cursor-pointer flex items-center gap-1.5 shrink-0 shadow"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  RUN EXTRACT AUTO
                </button>
              </div>

              {/* Quick Command Suggestions Chips */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className="font-display font-bold text-[#b4a48a] shrink-0 mr-1 flex items-center gap-1">
                  <Search className="w-3 h-3 text-amber-400" /> QUICK COMMANDS:
                </span>
                {POPULAR_EXTRACT_AUTO_COMMANDS.map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => handleRunExtractAuto(cmd)}
                    className={`px-2.5 py-1 rounded-md font-mono text-[10.5px] cursor-pointer border transition-all ${
                      autoCommandInput.toLowerCase() === cmd.toLowerCase()
                        ? 'bg-[#3b2715] border-amber-400 text-amber-200'
                        : 'bg-[#15100c] border-[#443322] text-[#c9baa2] hover:border-amber-400/60 hover:text-white'
                    }`}
                  >
                    {cmd}
                  </button>
                ))}
              </div>
            </form>
          </div>

          {/* Active Profile Result Header */}
          <div className="fantasy-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border border-amber-400/50 bg-[#160f0a]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-orange-600/20 border border-orange-400/60 flex items-center justify-center text-orange-300 font-display font-extrabold text-sm">
                T{activeAutoProfile.tier}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-display font-extrabold uppercase tracking-wider text-amber-300">
                    {activeAutoProfile.cleanName}
                  </span>
                  <span
                    className={`text-[10px] font-display font-bold px-2 py-0.5 rounded border uppercase ${
                      activeAutoProfile.actionIntent === 'super-power'
                        ? 'bg-sky-950/80 border-sky-400/60 text-sky-200'
                        : activeAutoProfile.actionIntent === 'strike'
                          ? 'bg-orange-950/80 border-orange-400/60 text-orange-200'
                          : 'bg-zinc-900/80 border-zinc-500/50 text-zinc-200'
                    }`}
                  >
                    {activeAutoProfile.actionIntent === 'super-power'
                      ? 'SUPER POWER · Z3'
                      : activeAutoProfile.actionIntent === 'strike'
                        ? 'STRIKE · Z1/Z2'
                        : 'FULL AUTO'}
                  </span>
                  <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded bg-indigo-950/75 border border-indigo-400/50 text-indigo-200 uppercase">
                    ORIGIN: {activeAutoProfile.emissionOrigin}
                  </span>
                  <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 uppercase">
                    {activeAutoProfile.element}
                  </span>
                  <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-emerald-300">
                    {activeAutoProfile.role}
                  </span>
                  <span
                    className={`text-[10px] font-display font-bold px-2 py-0.5 rounded border ${activeAutoProfile.strikeArchetypeStyle.badgeColor}`}
                  >
                    {activeAutoProfile.strikeArchetypeStyle.shortLabel}
                  </span>
                </div>
                <div className="text-[11px] text-[#cfbea4] mt-0.5">
                  {activeAutoProfile.themeDescription}{' '}
                  <span className="text-sky-300/90 font-medium">
                    · Z3 Style: {activeAutoProfile.superPowerStyleLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Extract Auto Sub-Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'overview' as const, label: '5-TIER OVERVIEW', icon: <Layers className="w-3.5 h-3.5" /> },
                { id: 'simulator' as const, label: 'LIVE SIMULATOR', icon: <Flame className="w-3.5 h-3.5" /> },
                { id: 'frame-method' as const, label: 'CUTOUT & FRAME LAB', icon: <Sparkles className="w-3.5 h-3.5" /> },
                { id: 'prompts' as const, label: 'PROMPTS & BLUEPRINT', icon: <Copy className="w-3.5 h-3.5" /> },
                { id: 'apply' as const, label: 'APPLY & EXPORT', icon: <Zap className="w-3.5 h-3.5" /> },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setAutoSubTab(st.id);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-display text-[11px] font-bold tracking-wider cursor-pointer border transition-all flex items-center gap-1.5 ${
                    autoSubTab === st.id
                      ? 'bg-[#3d2716] border-amber-400 text-amber-100 shadow-[0_0_10px_rgba(245,158,11,0.3)]'
                      : 'bg-[#140e0a] border-[#443120] text-[#a9987e] hover:text-[#e4d4ba]'
                  }`}
                >
                  {st.icon}
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {autoAppliedToast && (
            <div className="p-3 rounded-lg bg-emerald-950/85 border border-emerald-500/50 text-emerald-200 text-xs font-display font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{autoAppliedToast}</span>
            </div>
          )}

          {/* SubTab 1: 5-Tier Overview Matrix */}
          {autoSubTab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {/* Extract Z Card */}
                <div className="fantasy-panel rounded-xl p-4 space-y-2 border border-amber-500/40 bg-[#140e0a]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px]">Z</span>
                      EXTRACT Z (FIELD FRAME)
                    </span>
                    <span className="text-[9.5px] font-display font-bold px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-200">
                      60FPS WEBP
                    </span>
                  </div>
                  <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                    {activeAutoProfile.extractZ.notes}
                  </p>
                  <div className="pt-2 border-t border-[#3a2818] grid grid-cols-2 gap-2 text-[10px] font-mono-nums text-[#a9987e]">
                    <div>BOX: {activeAutoProfile.extractZ.boxWidthPct}% &times; {activeAutoProfile.extractZ.boxHeightPct}%</div>
                    <div>DURATION: {activeAutoProfile.extractZ.durationMs}ms</div>
                  </div>
                </div>

                {/* Extract Z1 Card */}
                <div className="fantasy-panel rounded-xl p-4 space-y-2 border border-cyan-500/40 bg-[#140e0a]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-[10px]">Z1</span>
                      EXTRACT Z1 (STATIC BREAKOUT)
                    </span>
                    <span className="text-[9.5px] font-display font-bold px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/40 text-cyan-200">
                      100% STILL CARD
                    </span>
                  </div>
                  <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                    {activeAutoProfile.extractZ1.notes}
                  </p>
                  <div className="pt-2 border-t border-[#3a2818] grid grid-cols-2 gap-2 text-[10px] font-mono-nums text-[#a9987e]">
                    <div>BOUNDS: {activeAutoProfile.extractZ1.boxWidthPct}% &times; {activeAutoProfile.extractZ1.boxHeightPct}%</div>
                    <div>PORTRAIT: HIDDEN CLEAN</div>
                  </div>
                </div>

                {/* Extract Z2 Card */}
                <div className="fantasy-panel rounded-xl p-4 space-y-2 border border-orange-500/40 bg-[#140e0a]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-orange-300 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-orange-500/20 text-orange-300 flex items-center justify-center text-[10px]">Z2</span>
                      EXTRACT Z2 (LOCATION SCENE)
                    </span>
                    <span className="text-[9.5px] font-display font-bold px-2 py-0.5 rounded bg-orange-500/15 border border-orange-400/40 text-orange-200">
                      SCENE TOGGLE
                    </span>
                  </div>
                  <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                    {activeAutoProfile.extractZ2.notes}
                  </p>
                  <div className="pt-2 border-t border-[#3a2818] flex items-center justify-between text-[10px] text-[#a9987e]">
                    <span className="truncate">SCENE: {activeAutoProfile.extractZ2.locationName}</span>
                    <span className="font-bold text-amber-300">DEFAULT: ON</span>
                  </div>
                </div>

                {/* Extract Z3 Card */}
                <div className="fantasy-panel rounded-xl p-4 space-y-2 border border-yellow-500/50 bg-[#140e0a] md:col-span-2 lg:col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-yellow-300 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-yellow-500/20 text-yellow-300 flex items-center justify-center text-[10px]">Z3</span>
                      EXTRACT Z3 (HOLD-TO-CHARGE SUPER POWER &amp; HERO SPRITE)
                    </span>
                    <span className="text-[9.5px] font-display font-bold px-2 py-0.5 rounded bg-yellow-500/15 border border-yellow-400/40 text-yellow-200">
                      2s &rarr; 4s &rarr; 6s
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                    <div className="p-2 rounded bg-black/40 border border-amber-500/30">
                      <div className="font-bold text-amber-200">{activeAutoProfile.extractZ3.tier1Title}</div>
                      <div className="text-[#c9baa2]">{activeAutoProfile.extractZ3.tier1Damage} Primary DMG</div>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-orange-500/30">
                      <div className="font-bold text-orange-200">{activeAutoProfile.extractZ3.tier2Title}</div>
                      <div className="text-[#c9baa2]">{activeAutoProfile.extractZ3.tier2Damage} DMG + Adj Splash</div>
                    </div>
                    <div className="p-2 rounded bg-black/40 border border-yellow-500/30">
                      <div className="font-bold text-yellow-200">{activeAutoProfile.extractZ3.tier3Title}</div>
                      <div className="text-[#c9baa2]">{activeAutoProfile.extractZ3.tier3Damage} DMG All Enemies</div>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#3a2818] flex flex-wrap items-center justify-between gap-2 text-[10px]">
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-300 font-bold flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-400" /> #000000 Pitch-Black
                      </span>
                      <span className="text-emerald-300 font-bold flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-400" /> &gt;= 15% Safe Margin
                      </span>
                      <span className="text-emerald-300 font-bold flex items-center gap-1">
                        <Check className="w-3 h-3 text-emerald-400" /> Intact Two-Hand Pose
                      </span>
                    </div>
                    <span className="font-mono-nums text-amber-300">
                      {activeAutoProfile.extractZ3.emissionOrigin.toUpperCase()}: ({activeAutoProfile.extractZ3.palmCoords.x}, {activeAutoProfile.extractZ3.palmCoords.y})
                    </span>
                  </div>
                </div>

                {/* Extract Y Card */}
                <div className="fantasy-panel rounded-xl p-4 space-y-2 border border-emerald-500/40 bg-[#140e0a]">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px]">Y</span>
                      EXTRACT Y (6 BATTLEFIELD VFX)
                    </span>
                    <span className="text-[9.5px] font-display font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/40 text-emerald-200">
                      PARTICLES
                    </span>
                  </div>
                  <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                    Includes floor summoning circle, vertical vortex pillar, ability banner, death spirit, hex sphere, and impact plasma slash.
                  </p>
                  <div className="pt-2 border-t border-[#3a2818] text-[10px] text-emerald-300 font-mono">
                    6 LAYERS SYNCHRONIZED
                  </div>
                </div>

                {/* Hero Circle Frame + Solid-Backdrop Campaign Cutout Method Card */}
                <div className="fantasy-panel rounded-xl p-4 space-y-3 border border-amber-400/55 bg-gradient-to-r from-[#1a130b] via-[#17110c] to-[#120e14] md:col-span-2 lg:col-span-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display text-xs font-bold text-amber-200 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-amber-500/25 text-amber-200 flex items-center justify-center text-[10px] border border-amber-400/50">
                        ◎
                      </span>
                      UPDATED EXTRACT AUTO RESULTS · CAMPAIGN MISSION 1 + CUTOUTS + UNARMED HERO
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAutoSubTab('frame-method');
                      }}
                      className="btn-bronze-gold px-3 py-1 rounded-md text-[10.5px] font-display font-bold tracking-wider flex items-center gap-1 cursor-pointer"
                    >
                      OPEN CUTOUT &amp; FRAME LAB
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                    Extract Auto now covers two precision PNG pipelines plus weapon-ready Hero combat: (1) <strong className="text-amber-200">Hollow Hero Circle Frames</strong> via dual exterior + aperture flood-fill, (2) <strong className="text-cyan-200">Solid-Backdrop Emblems</strong> (Boss Skull, Emerald Stage Orb, &amp; Library Styles) via exterior-only flood-fill + edge decontamination, and (3) <strong className="text-emerald-300">Unarmed Hero (heroNoAttack)</strong> hiding 0 Attack until equipped weapons grant Attack.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-1">
                    {EXTRACT_AUTO_CAMPAIGN_RESULTS.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleRunExtractAuto(item.command)}
                        className="rounded-lg border border-[#4c3924] hover:border-amber-400 bg-[#0d0b0c] p-2 text-left transition-all cursor-pointer group"
                      >
                        <div className="h-14 w-full rounded bg-[#07090d] border border-[#322618] overflow-hidden flex items-center justify-center p-1 mb-1.5">
                          <img
                            src={item.url}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <div className="font-display text-[10px] font-bold text-amber-200 truncate">
                          {item.title}
                        </div>
                        <div className="text-[9px] text-[#a89880] truncate">{item.mode}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Archetype Strike Logic & Level 1 Pilot Test Workbench */}
                <div className="fantasy-panel rounded-xl p-4 sm:p-5 space-y-4 border border-orange-400/55 bg-gradient-to-br from-[#1b120d] via-[#15100f] to-[#12101a] md:col-span-2 lg:col-span-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#4c3823] pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-display font-extrabold uppercase tracking-wider bg-orange-500/20 border border-orange-400/50 text-orange-200">
                          ARCHETYPE STRIKE LOGIC
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-display font-bold uppercase bg-violet-950/70 border border-violet-400/45 text-violet-200">
                          LEVEL 1 PILOT · 40 CARDS
                        </span>
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#f5d28c] flex items-center gap-2">
                        <Sword className="w-4 h-4 text-amber-300" />
                        EACH CARD STRIKES IN ITS OWN STYLE (DRAGON BREATH VS WARRIOR WEAPON VS MAGE CAST)
                      </h3>
                      <p className="text-[11px] text-[#d6c9b2] mt-0.5 leading-relaxed">
                        Extract Auto classifies every card by anatomy and class so dragons launch fireballs, archers
                        loose storm arrows, wolves unleash sonar howl waves, warriors and golems swing exact weapons,
                        mages cast void orbs, rogues blitz twin daggers, sirens summon tidal waves, and phoenix chicks
                        fling golden feathers. Test all 40 enabled Level 1 cards below — each generated strictly from its
                        own exact Level 1 portrait.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleRunExtractAuto(
                            'extract:auto:lvl1 --cards ironclad,drakos,duskweaver,blightfang,dawnblade,frostveil,voltreaver,crimsonhorn,pyresoul,tidemir,emberfang,zephyra,gravehowl,ironvow,valoris,umbris,sylphora,vorgrim,astralon,nyxaris,thornguard,kryovex,terrabane,aurelius,voltcaliber,veilwing,cindermaw,basaltion,solarion,plagueborn,riftwarden,glaciermaw,morgatha,kenjira,thalassor,vesperion,kairozen,ursarion,ravenna,luminara'
                          )
                        }
                        className="px-2.5 py-1.5 rounded-md font-mono text-[10px] border border-amber-400/55 bg-[#291b0f] text-amber-200 hover:bg-[#3a2614] cursor-pointer"
                      >
                        extract:auto:lvl1 --cards 40
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRunExtractAuto('extract:auto:archetype --all')}
                        className="px-2.5 py-1.5 rounded-md font-mono text-[10px] border border-cyan-400/45 bg-[#102028] text-cyan-200 hover:bg-[#17303c] cursor-pointer"
                      >
                        extract:auto:archetype --all
                      </button>
                    </div>
                  </div>

                  {/* Permanent Extract Auto Rules Checklist (Never Forget!) */}
                  <div className="rounded-xl border-2 border-rose-400/65 bg-gradient-to-br from-[#2a0f14] via-[#1c1112] to-[#120d10] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-400/35 pb-2">
                      <div className="flex items-center gap-2">
                        <ShieldCheck className="w-5 h-5 text-rose-300 shrink-0" />
                        <span className="font-display text-xs sm:text-sm font-extrabold tracking-wider text-rose-200 uppercase">
                          EXTRACT AUTO · PERMANENT RULES CHECKLIST (ENFORCED BY CODE & PIXEL QA)
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-rose-200/90 px-2 py-0.5 rounded bg-rose-950/80 border border-rose-400/45">
                        {EXTRACT_AUTO_MANDATORY_RULES.length} MANDATORY RULES · QA LOCKED
                      </span>
                    </div>
                    <div className="rounded-lg border border-emerald-400/40 bg-emerald-950/35 px-3 py-2 text-[11px] text-emerald-100 leading-relaxed">
                      <span className="font-bold text-emerald-300">PERMANENT ANTI-CUT, COMPLETE-FRAME &amp; SLOT LOCK (RULES #0–#14):</span>{' '}
                      NEVER slice a fire vortex, dragon breath, wing, or weapon flat at a sheet edge and hide it inside transparent padding — EVERY single frame’s trimmed silhouette must be 100% complete with zero straight vertical cuts and zero stray next-row flame leaks (verified on <span className="font-mono text-emerald-200">#ff00ff</span> magenta). Enforced in <span className="font-mono text-emerald-200">extractAutoPipeline.ts</span>,{' '}
                      <span className="font-mono text-emerald-200">build_extract_sheet.py</span>,{' '}
                      <span className="font-mono text-emerald-200">scripts/fix_and_qa_lvl1_edges.mjs</span>, and{' '}
                      <span className="font-mono text-emerald-200">attackSequences.test.ts</span> — AND every hero with Z3 Super Power art MUST carry BOTH <span className="font-mono text-emerald-200">super-power</span> and <span className="font-mono text-emerald-200">upgrade-super-power</span> slots.
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {EXTRACT_AUTO_MANDATORY_RULES.map((item) => (
                        <div
                          key={item.id}
                          className={`rounded-lg p-3 border text-[11px] leading-relaxed space-y-1 ${
                            item.severity === 'critical'
                              ? 'bg-[#2b1016]/85 border-rose-400/55 text-[#f7dcd8]'
                              : 'bg-black/45 border-amber-400/35 text-[#e4d7c2]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-display font-extrabold tracking-wider border ${
                                item.severity === 'critical'
                                  ? 'bg-rose-950/90 border-rose-400/70 text-rose-200'
                                  : 'bg-amber-950/80 border-amber-400/55 text-amber-200'
                              }`}
                            >
                              {item.tag}
                            </span>
                            <span className="font-display text-[10.5px] font-bold tracking-wide text-[#f8e6c1]">
                              {item.title}
                            </span>
                          </div>
                          <p className="text-[10.5px]">{item.rule}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* 3 Archetype Classification Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(['dragon_breath', 'warrior_slash', 'mage_blast'] as CardStrikeArchetype[]).map((archId) => {
                      const style = ARCHETYPE_STRIKE_STYLES[archId];
                      const isActiveMatch = activeAutoProfile.strikeArchetype === archId;
                      return (
                        <div
                          key={archId}
                          className={`rounded-xl p-3.5 border transition-all space-y-2 ${
                            isActiveMatch
                              ? 'bg-[#211711] border-amber-400 shadow-[0_0_16px_rgba(245,158,11,0.22)]'
                              : 'bg-black/40 border-[#443322]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`text-[10px] font-display font-extrabold px-2 py-0.5 rounded border ${style.badgeColor}`}
                            >
                              {style.shortLabel}
                            </span>
                            {isActiveMatch && (
                              <span className="text-[9.5px] font-display font-bold text-amber-300">
                                ACTIVE PROFILE
                              </span>
                            )}
                          </div>
                          <div className="font-display text-xs font-bold text-[#f3e3c6]">
                            {style.label}
                          </div>
                          <p className="text-[11px] text-[#cbbba2] leading-relaxed">
                            {style.animationStyleSummary}
                          </p>
                          <div className="pt-2 border-t border-[#3b2c1d] grid grid-cols-2 gap-1.5 text-[9.5px] text-[#a9987e]">
                            <div>
                              <span className="text-amber-200/90 font-bold">Windup:</span> {style.windupLabel}
                            </div>
                            <div>
                              <span className="text-amber-200/90 font-bold">Release:</span> {style.releaseLabel}
                            </div>
                            <div>
                              <span className="text-amber-200/90 font-bold">Impact:</span> {style.impactLabel}
                            </div>
                            <div>
                              <span className="text-amber-200/90 font-bold">Return:</span> {style.recoveryLabel}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Interactive 5-Card Level 1 Test Workbench */}
                  <div className="rounded-xl border border-amber-500/45 bg-[#0c0a0d] p-4 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Flame className="w-4 h-4 text-orange-400" />
                        <span className="font-display text-xs font-bold tracking-wider text-amber-200">
                          INTERACTIVE LEVEL 1 PILOT TEST WORKBENCH (16 EXACT-PORTRAIT CARDS)
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="flex items-center gap-1.5 text-[10.5px] font-display font-bold text-amber-200 cursor-pointer select-none px-2 py-1 rounded border border-amber-500/40 bg-amber-950/35">
                          <input
                            type="checkbox"
                            checked={tutorialShowLocation}
                            onChange={(e) => setTutorialShowLocation(e.target.checked)}
                            className="accent-amber-400"
                          />
                          LOCATION {tutorialShowLocation ? 'ON' : 'OFF'}
                        </label>
                        <label className="flex items-center gap-1.5 text-[10.5px] font-display font-bold text-[#c9baa2] cursor-pointer select-none">
                          <input
                            type="checkbox"
                            checked={pilotLoop}
                            onChange={(e) => setPilotLoop(e.target.checked)}
                            className="accent-amber-400"
                          />
                          LOOP
                        </label>
                        <button
                          type="button"
                          onClick={() => triggerPilotStrike('all')}
                          className="btn-bronze-gold px-3 py-1.5 rounded-md text-[10.5px] font-display font-bold tracking-wider cursor-pointer"
                        >
                          TEST ALL 16
                        </button>
                        {anyPilotPlaying && (
                          <button
                            type="button"
                            onClick={stopPilotStrikes}
                            className="px-3 py-1.5 rounded-md text-[10.5px] font-display font-bold border border-[#5a422a] bg-[#1a130e] text-[#d6c9b2] hover:border-amber-400/60 cursor-pointer flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" /> STOP
                          </button>
                        )}
                      </div>
                    </div>

                    {pilotStatusNote && (
                      <div className="px-3 py-2 rounded-lg bg-emerald-950/65 border border-emerald-500/45 text-[11px] text-emerald-200 font-medium">
                        {pilotStatusNote}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                      {lvl1PilotCards.map((pilot) => (
                        <div
                          key={pilot.key}
                          className={`rounded-xl border p-4 flex flex-col items-center space-y-3 ${pilot.borderClass}`}
                        >
                          <div className="w-full flex items-center justify-between gap-2">
                            <div>
                              <div className={`font-display text-xs font-bold ${pilot.titleClass}`}>
                                {pilot.title}
                              </div>
                              <div className={`text-[10px] ${pilot.subtitleClass}`}>
                                {pilot.subtitle}
                              </div>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded text-[9.5px] font-display font-bold border whitespace-nowrap ${pilot.badgeClass}`}
                            >
                              {pilot.badge}
                            </span>
                          </div>

                          <div
                            className={`relative w-full h-[265px] rounded-xl border flex items-center justify-center overflow-visible ${pilot.stageBorderClass}`}
                          >
                            {pilot.card && (
                              <BattleCardTile
                                card={pilot.card}
                                cachedArtMap={cachedArtMap}
                                variant="board"
                                cardScale={1.06}
                                currentHealth={pilot.card.health}
                                maxHealth={pilot.card.health}
                                attackSequenceActive={pilotPlayingMap[pilot.key]}
                                attackSequenceLoop={pilotLoop}
                                attackSequenceReplayKey={`${pilot.key}-${pilotReplayMap[pilot.key]}`}
                              />
                            )}
                          </div>

                          <div className="w-full flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => triggerPilotStrike(pilot.key)}
                              className={`flex-1 py-2 px-3 rounded-lg font-display text-[11px] font-bold tracking-wider cursor-pointer border flex items-center justify-center gap-1.5 ${pilot.btnClass}`}
                            >
                              {pilot.key === 'drakos' ? (
                                <Flame className="w-3.5 h-3.5" />
                              ) : (
                                <Sword className="w-3.5 h-3.5" />
                              )}
                              {pilot.buttonLabel}
                            </button>
                            {onUpdateCard && pilot.card && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.playClick();
                                  onUpdateCard(pilot.card!);
                                  setPilotStatusNote(`Applied ${pilot.seqId} to ${pilot.card!.name}!`);
                                }}
                                className="px-3 py-2 rounded-lg font-display text-[10.5px] font-bold border border-emerald-500/55 bg-emerald-950/55 text-emerald-200 hover:bg-emerald-900/60 cursor-pointer"
                              >
                                Apply
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SubTab 2B: Hero Circle Frame & Solid-Backdrop Emblem Cutout Lab */}
          {autoSubTab === 'frame-method' && (
            <div className="space-y-4">
              <div className="fantasy-panel rounded-xl p-5 space-y-4 border border-amber-500/50 bg-[#140f0b]">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#4c3823] pb-3">
                  <div>
                    <h3 className="font-display text-base font-bold tracking-wider text-amber-300 flex items-center gap-2">
                      <Wand2 className="w-4 h-4 text-amber-300" />
                      CUTOUT &amp; HERO FRAME EXTRACTION LAB (HOLLOW RING &amp; CAMPAIGN MEDALLIONS)
                    </h3>
                    <p className="text-xs text-[#cbbba2] mt-0.5">
                      Switch between Hollow Circle Frames (outer + inner aperture) and Solid-Backdrop Medallions (Boss Skull, Emerald Stage Orb, &amp; custom emblems).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={autoFrameFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
                          if (!dataUrl) return;
                          soundEngine.playClick();
                          setAutoFrameSourceUrl(dataUrl);
                          void runAutoFrameMethodCutout(
                            dataUrl,
                            autoFrameExtTol,
                            autoFrameCenTol,
                            autoFrameCenterY,
                            autoFrameCutoutMode
                          );
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAutoFrameTargetSide('player');
                        setAutoFrameCutoutMode('hollow-frame');
                        setAutoFrameSourceUrl(PLAYER_HERO_CIRCLE_FRAME_URL);
                        void runAutoFrameMethodCutout(
                          PLAYER_HERO_CIRCLE_FRAME_URL,
                          autoFrameExtTol,
                          autoFrameCenTol,
                          autoFrameCenterY,
                          'hollow-frame'
                        );
                      }}
                      className="btn-bronze-stone px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-amber-300" />
                      Player Bronze
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAutoFrameTargetSide('enemy');
                        setAutoFrameCutoutMode('hollow-frame');
                        setAutoFrameSourceUrl(ENEMY_HERO_CIRCLE_FRAME_URL);
                        void runAutoFrameMethodCutout(
                          ENEMY_HERO_CIRCLE_FRAME_URL,
                          autoFrameExtTol,
                          autoFrameCenTol,
                          autoFrameCenterY,
                          'hollow-frame'
                        );
                      }}
                      className="btn-bronze-stone px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-sky-300" />
                      Enemy Iron
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAutoFrameCutoutMode('solid-backdrop');
                        setAutoFrameSourceUrl(BUNDLED_ART_URLS.campaignBossSkullClean);
                        void runAutoFrameMethodCutout(
                          BUNDLED_ART_URLS.campaignBossSkullClean,
                          36,
                          autoFrameCenTol,
                          autoFrameCenterY,
                          'solid-backdrop'
                        );
                      }}
                      className="btn-bronze-stone px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-orange-300" />
                      Boss Skull
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAutoFrameCutoutMode('solid-backdrop');
                        setAutoFrameSourceUrl(BUNDLED_ART_URLS.campaignStageOrbClean);
                        void runAutoFrameMethodCutout(
                          BUNDLED_ART_URLS.campaignStageOrbClean,
                          36,
                          autoFrameCenTol,
                          autoFrameCenterY,
                          'solid-backdrop'
                        );
                      }}
                      className="btn-bronze-stone px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                      Stage Orb
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setAutoFrameCutoutMode('card-border-layer');
                        setAutoFrameSourceUrl(ACIDIC_CORROSION_SOURCE_URL);
                        void runAutoFrameMethodCutout(
                          ACIDIC_CORROSION_SOURCE_URL,
                          18,
                          autoFrameCenTol,
                          autoFrameCenterY,
                          'card-border-layer'
                        );
                      }}
                      className="btn-bronze-stone px-3 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1.5 cursor-pointer border-lime-500/45"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-lime-300" />
                      Acidic Corrosion
                    </button>
                    <button
                      type="button"
                      onClick={() => autoFrameFileInputRef.current?.click()}
                      className="btn-bronze-gold px-3.5 py-1.5 rounded-lg text-xs font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Test Any Photo
                    </button>
                  </div>
                </div>

                {/* Mode Switcher: Hollow Frame vs Solid Medallion vs General Card-Border Layer */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-display font-bold text-[#c9b99e]">CUTOUT MODE:</span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setAutoFrameCutoutMode('hollow-frame');
                      void runAutoFrameMethodCutout(
                        autoFrameSourceUrl,
                        autoFrameExtTol,
                        autoFrameCenTol,
                        autoFrameCenterY,
                        'hollow-frame'
                      );
                    }}
                    className={`px-3 py-1 rounded-md border font-display text-[11px] font-bold cursor-pointer ${
                      autoFrameCutoutMode === 'hollow-frame'
                        ? 'bg-[#3b2814] border-amber-400 text-amber-100'
                        : 'bg-[#120e0b] border-[#4b3824] text-[#b4a48b]'
                    }`}
                  >
                    Hollow Ring (Hero Frames)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setAutoFrameCutoutMode('solid-backdrop');
                      void runAutoFrameMethodCutout(
                        autoFrameSourceUrl,
                        Math.max(24, autoFrameExtTol),
                        autoFrameCenTol,
                        autoFrameCenterY,
                        'solid-backdrop'
                      );
                    }}
                    className={`px-3 py-1 rounded-md border font-display text-[11px] font-bold cursor-pointer ${
                      autoFrameCutoutMode === 'solid-backdrop'
                        ? 'bg-[#173035] border-cyan-400 text-cyan-100'
                        : 'bg-[#120e0b] border-[#4b3824] text-[#b4a48b]'
                    }`}
                  >
                    Solid Emblem Cutout (Campaign Medallions &amp; Styles)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setAutoFrameCutoutMode('card-border-layer');
                      void runAutoFrameMethodCutout(
                        autoFrameSourceUrl,
                        autoFrameExtTol,
                        autoFrameCenTol,
                        autoFrameCenterY,
                        'card-border-layer'
                      );
                    }}
                    className={`px-3 py-1 rounded-md border font-display text-[11px] font-bold cursor-pointer ${
                      autoFrameCutoutMode === 'card-border-layer'
                        ? 'bg-[#192b12] border-lime-400 text-lime-100'
                        : 'bg-[#120e0b] border-[#4b3824] text-[#b4a48b]'
                    }`}
                  >
                    General Card-Border Layer (Acidic Corrosion)
                  </button>
                </div>

                {/* 4-Step Method Blueprint */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-black/45 border border-amber-500/35 space-y-1">
                    <div className="font-display font-bold text-amber-300">
                      1. EMPTY HOLLOW RING
                    </div>
                    <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                      Generate ONLY the metallic bezel, sockets, and bottom wing plaques with <strong>no portrait, numbers, or icons</strong> baked inside.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-black/45 border border-amber-500/35 space-y-1">
                    <div className="font-display font-bold text-amber-300">
                      2. SOLID CONTRAST BACKDROP
                    </div>
                    <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                      Use flat <code>#FFFFFF</code> outside bronze rings (or <code>#000000</code> outside steel/emblems) for crisp edge-flood transparency.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-black/45 border border-emerald-500/35 space-y-1">
                    <div className="font-display font-bold text-emerald-300">
                      3. DUAL OR EXTERIOR FLOOD
                    </div>
                    <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                      Hollow mode clears outer pockets + center aperture; Solid Emblem mode strips exterior edges only while preserving skulls &amp; orbs.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-black/45 border border-cyan-500/35 space-y-1">
                    <div className="font-display font-bold text-cyan-300">
                      4. ZERO-BLEED RENDERING
                    </div>
                    <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                      Extracted RGBA cutouts float cleanly over World Maps and Hero portraits with zero clipped borders or dark halo rings.
                    </p>
                  </div>
                </div>

                {/* Interactive Cutout Tester & Live Over-Hero / Map Preview */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start pt-1">
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="fantasy-inset rounded-lg p-3 space-y-2 text-center">
                      <div className="text-[10.5px] font-display font-bold text-[#cfc1aa]">
                        1. SOURCE ASSET
                      </div>
                      <div className="aspect-square rounded-lg bg-[#0b0a0c] border border-[#473826] flex items-center justify-center p-2 overflow-hidden">
                        <img
                          src={autoFrameSourceUrl}
                          alt="Source Extract Auto asset"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    </div>

                    <div className="fantasy-inset rounded-lg p-3 space-y-2 text-center">
                      <div className="text-[10.5px] font-display font-bold text-emerald-300">
                        2. TRANSPARENT PNG
                      </div>
                      <div
                        className="aspect-square rounded-lg border border-emerald-500/45 flex items-center justify-center p-2 overflow-hidden"
                        style={{
                          backgroundImage:
                            'linear-gradient(45deg, #1b1d24 25%, transparent 25%), linear-gradient(-45deg, #1b1d24 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1d24 75%), linear-gradient(-45deg, transparent 75%, #1b1d24 75%)',
                          backgroundSize: '16px 16px',
                          backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
                          backgroundColor: '#2b2f3a',
                        }}
                      >
                        {autoFrameCutout?.dataUrl ? (
                          <img
                            src={autoFrameCutout.dataUrl}
                            alt="Extracted transparent PNG"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        ) : (
                          <span className="text-xs text-[#b9ab94]">Extracting…</span>
                        )}
                      </div>
                    </div>

                    <div className="fantasy-inset rounded-lg p-3 space-y-2 text-center">
                      <div className="text-[10.5px] font-display font-bold text-amber-300">
                        {autoFrameCutoutMode === 'card-border-layer'
                          ? '3. LIVE OVER CARD'
                          : autoFrameCutoutMode === 'solid-backdrop'
                            ? '3. LIVE OVER MAP'
                            : '3. LIVE OVER HERO'}
                      </div>
                      <div className="relative aspect-square rounded-lg bg-[#100d0b] border border-amber-500/45 flex items-center justify-center p-2 overflow-hidden">
                        {autoFrameCutoutMode === 'card-border-layer' && terrabaneLv6Card ? (
                          <div className="relative flex items-center justify-center scale-[0.76]">
                            <div className="relative">
                              <BattleCardTile
                                card={terrabaneLv6Card}
                                variant="board"
                                ownerSide="player"
                                attackOverride={terrabaneLv6Card.attack}
                                currentHealth={terrabaneLv6Card.health}
                                maxHealth={terrabaneLv6Card.health}
                                cachedArtMap={cachedArtMap}
                              />
                              <img
                                src={
                                  autoFrameCutout?.dataUrl ||
                                  '/assets/vfx/extract_y/acidic_corrosion_frame.png'
                                }
                                alt="Extracted green corrosion border over card"
                                className="pointer-events-none absolute -inset-[6px] z-30 w-[calc(100%+12px)] h-[calc(100%+12px)] object-fill select-none"
                                style={{
                                  filter:
                                    'drop-shadow(0 0 8px rgba(132, 204, 22, 0.94)) drop-shadow(0 0 18px rgba(21, 128, 61, 0.65))',
                                }}
                              />
                            </div>
                          </div>
                        ) : autoFrameCutoutMode === 'solid-backdrop' ? (
                          <>
                            <img
                              src={BUNDLED_ART_URLS.campaignMapVerdant}
                              alt=""
                              aria-hidden="true"
                              referrerPolicy="no-referrer"
                              className="absolute inset-0 w-full h-full object-cover opacity-85"
                            />
                            <img
                              src={autoFrameCutout?.dataUrl || autoFrameSourceUrl}
                              alt="Extracted medallion over campaign map"
                              referrerPolicy="no-referrer"
                              className="relative z-10 w-24 h-24 object-contain drop-shadow-[0_0_12px_rgba(251,191,36,0.8)]"
                            />
                          </>
                        ) : (
                          terrabaneLv6Card && (
                            <HeroCircleMedallion
                              card={terrabaneLv6Card}
                              cachedArtMap={cachedArtMap}
                              side={autoFrameTargetSide}
                              heroConfig={{
                                ...DEFAULT_HERO_CONFIG,
                                ...(autoFrameTargetSide === 'player'
                                  ? { customPlayerFrameUrl: autoFrameCutout?.dataUrl || autoFrameSourceUrl }
                                  : { customEnemyFrameUrl: autoFrameCutout?.dataUrl || autoFrameSourceUrl }),
                              }}
                              diameterPx={126}
                            />
                          )
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Sliders, Status, Prompt Copy & Download */}
                  <div className="lg:col-span-5 space-y-3">
                    <div className="fantasy-inset rounded-lg p-3 grid grid-cols-3 gap-2.5">
                      <label className="space-y-1 block">
                        <div className="flex justify-between text-[10px] text-[#dfd1ba]">
                          <span className="font-display font-bold">OUTER CUT</span>
                          <span className="font-mono-nums text-amber-300">{autoFrameExtTol}</span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={45}
                          step={1}
                          value={autoFrameExtTol}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setAutoFrameExtTol(next);
                            void runAutoFrameMethodCutout(
                              autoFrameSourceUrl,
                              next,
                              autoFrameCenTol,
                              autoFrameCenterY
                            );
                          }}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </label>

                      <label className="space-y-1 block">
                        <div className="flex justify-between text-[10px] text-[#dfd1ba]">
                          <span className="font-display font-bold">HOLE CUT</span>
                          <span className="font-mono-nums text-amber-300">{autoFrameCenTol}</span>
                        </div>
                        <input
                          type="range"
                          min={4}
                          max={45}
                          step={1}
                          value={autoFrameCenTol}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setAutoFrameCenTol(next);
                            void runAutoFrameMethodCutout(
                              autoFrameSourceUrl,
                              autoFrameExtTol,
                              next,
                              autoFrameCenterY
                            );
                          }}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </label>

                      <label className="space-y-1 block">
                        <div className="flex justify-between text-[10px] text-[#dfd1ba]">
                          <span className="font-display font-bold">CENTER Y</span>
                          <span className="font-mono-nums text-amber-300">
                            {autoFrameCenterY.toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.35}
                          max={0.55}
                          step={0.01}
                          value={autoFrameCenterY}
                          onChange={(e) => {
                            const next = Number(e.target.value);
                            setAutoFrameCenterY(next);
                            void runAutoFrameMethodCutout(
                              autoFrameSourceUrl,
                              autoFrameExtTol,
                              autoFrameCenTol,
                              next
                            );
                          }}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </label>
                    </div>

                    {autoFrameStatus && (
                      <div className="text-[11px] text-emerald-300 font-medium px-1">
                        {autoFrameBusy ? 'Processing cutout…' : autoFrameStatus}
                      </div>
                    )}

                    <div className="rounded-lg bg-black/55 border border-[#4a3622] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-display font-bold text-amber-300">
                          {autoFrameCutoutMode === 'card-border-layer'
                            ? 'GENERAL CARD-BORDER LAYER PROMPT'
                            : 'READY SOLID-BACKDROP HOLLOW RING PROMPT'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            copyAutoPrompt(
                              'hero-frame-prompt',
                              autoFrameCutoutMode === 'card-border-layer'
                                ? CARD_BORDER_LAYER_PROMPT
                                : HERO_FRAME_SOLID_BACKDROP_PROMPT
                            )
                          }
                          className="btn-bronze-gold px-2.5 py-1 rounded text-[10px] font-display font-bold flex items-center gap-1 cursor-pointer"
                        >
                          {autoCopiedKey === 'hero-frame-prompt' ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-300" /> COPIED!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" /> COPY PROMPT
                            </>
                          )}
                        </button>
                      </div>
                      <p className="font-mono text-[10px] text-[#d6c9b2] leading-relaxed select-all">
                        {autoFrameCutoutMode === 'card-border-layer'
                          ? CARD_BORDER_LAYER_PROMPT
                          : HERO_FRAME_SOLID_BACKDROP_PROMPT}
                      </p>
                    </div>

                    {autoFrameCutout?.dataUrl && (
                      <a
                        href={autoFrameCutout.dataUrl}
                        download={
                          autoFrameCutoutMode === 'card-border-layer'
                            ? 'acidic-corrosion-border-layer.png'
                            : 'hero-circle-frame-clean.png'
                        }
                        className="btn-bronze-stone w-full py-2 rounded-lg text-xs font-display font-bold flex items-center justify-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5 text-amber-300" />
                        Download Extracted Transparent PNG
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SubTab 2: Live Simulator */}
          {autoSubTab === 'simulator' && activeAutoProfile.extractionMode === 'spell-scroll' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 fantasy-panel rounded-xl p-5 space-y-4 border border-emerald-500/45 bg-[#0e1513]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/45 text-emerald-200">
                      EXTRACT AUTO · CHAINED SPELL SCROLL STANDARD
                    </span>
                    <h3 className="font-display text-base font-bold tracking-wider text-[#f3cf88] mt-1 flex items-center gap-2">
                      <Wand2 className="w-4 h-4 text-emerald-300" />
                      6-FRAME SPELL SCROLL EXTRACTOR &amp; UNROLL SIMULATOR
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSpellAutoPlaying((p) => !p);
                    }}
                    className="btn-bronze-gold px-3.5 py-1.5 rounded-lg text-xs font-display font-bold tracking-wider cursor-pointer"
                  >
                    {spellAutoPlaying ? 'PAUSE 6-FRAME CYCLE' : 'PLAY 6-FRAME UNROLL'}
                  </button>
                </div>

                <p className="text-xs text-[#d6c9b2] leading-relaxed">
                  <strong>Extract S Pipeline:</strong> Generates the empty chained scroll 6-frame sheet + standalone frame with a <strong>100% full-transparent portrait window</strong>. Click the <strong>Power &apos;2&apos; orb</strong> directly on the scroll (or scrub F1–F6) to roll the parchment down from top to bottom and back up!
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="fantasy-inset rounded-lg p-2.5 space-y-1.5">
                    <div className="text-[10px] font-display font-bold text-amber-200">
                      1. EXTRACT S 6-FRAME SHEET
                    </div>
                    <img
                      src={
                        activeAutoProfile.spellScrollSpec?.spriteSheetUrl ||
                        BUNDLED_ART_URLS.spellExtractSSheet
                      }
                      alt="Extract S 6-Frame Blank Spell Scroll Sheet"
                      referrerPolicy="no-referrer"
                      className="w-full h-32 object-cover rounded border border-[#4f3c26]"
                    />
                  </div>
                  <div
                    className="fantasy-inset rounded-lg p-2.5 space-y-1.5 flex flex-col items-center"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #1b1d24 25%, transparent 25%), linear-gradient(-45deg, #1b1d24 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1d24 75%), linear-gradient(-45deg, transparent 75%, #1b1d24 75%)',
                      backgroundSize: '14px 14px',
                      backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                      backgroundColor: '#262a34',
                    }}
                  >
                    <div className="w-full text-[10px] font-display font-bold text-emerald-300 bg-black/75 px-1.5 py-0.5 rounded">
                      2. 100% TRANSPARENT FRAME
                    </div>
                    <img
                      src={
                        activeAutoProfile.spellScrollSpec?.emptyFrameUrl ||
                        BUNDLED_ART_URLS.spellScrollFrameClean
                      }
                      alt="Empty transparent chained scroll frame"
                      referrerPolicy="no-referrer"
                      className="h-32 object-contain"
                    />
                  </div>
                  <div className="fantasy-inset rounded-lg p-2.5 space-y-1.5 flex flex-col items-center">
                    <div className="w-full text-[10px] font-display font-bold text-sky-300">
                      3. SWAPPABLE PORTRAIT
                    </div>
                    <img
                      src={
                        activeAutoProfile.spellScrollSpec?.extractedArtUrl ||
                        BUNDLED_ART_URLS.spellSoulReapingArt
                      }
                      alt="Swappable clean spell portrait"
                      referrerPolicy="no-referrer"
                      className="h-32 aspect-[3/4] object-cover rounded border border-emerald-500/45 shadow-[0_0_16px_rgba(16,185,129,0.28)]"
                    />
                  </div>
                </div>

                {/* Frame 1-6 Scrubber */}
                <div className="space-y-2 rounded-lg border border-emerald-500/35 bg-black/40 p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-display font-bold text-emerald-200">
                      {activeAutoProfile.spellScrollSpec?.frameDescriptions[spellAutoFrameIndex] ??
                        `Frame ${spellAutoFrameIndex + 1}`}
                    </span>
                    <span className="font-mono-nums text-amber-300">
                      Frame {spellAutoFrameIndex + 1} / 6
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {[0, 1, 2, 3, 4, 5].map((idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setSpellAutoPlaying(false);
                          setSpellAutoFrameIndex(idx);
                        }}
                        className={`py-1.5 rounded font-display text-[10.5px] font-bold border cursor-pointer transition-all ${
                          spellAutoFrameIndex === idx
                            ? 'bg-emerald-700/45 border-emerald-300 text-emerald-100 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                            : 'bg-[#121614] border-[#3a4b44] text-[#9eb2a8] hover:border-emerald-400/50'
                        }`}
                      >
                        F{idx + 1}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setActiveSection('extract-s');
                    }}
                    className="btn-bronze-stone px-3.5 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    Open Full 1S. Extract S Studio <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Live Chained Spell Scroll Card Viewport */}
              <div className="lg:col-span-5 fantasy-panel rounded-xl p-5 flex flex-col items-center space-y-3 border border-emerald-500/45">
                <div className="w-full flex items-center justify-between">
                  <span className="font-display font-bold tracking-wider text-emerald-300 text-xs flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" /> LIVE EXTRACT S SCROLL
                  </span>
                  <span className="text-[10px] font-display font-bold text-amber-200 bg-black/50 px-2 py-0.5 rounded border border-amber-500/40">
                    CLICK POWER &apos;2&apos; OR F1–F6
                  </span>
                </div>
                <SpellScrollCard
                  card={
                    activeAutoProfile.card && activeAutoProfile.card.cardType === 'spell'
                      ? activeAutoProfile.card
                      : SEED_SPELL_CARDS[0]
                  }
                  cachedArtMap={cachedArtMap}
                  unrollProgress={
                    spellAutoPlaying || spellAutoFrameIndex > 0
                      ? activeAutoProfile.spellScrollSpec?.unrollProgressSteps[spellAutoFrameIndex] ??
                        0
                      : undefined
                  }
                  showNameFooterWhenClosed
                />
                <p className="text-[11px] text-center text-[#b8c4bc]">
                  Click the <strong>POWER 2</strong> orb at top center to unroll the painted parchment down &amp; back up, or scrub F1–F6.
                </p>
              </div>
            </div>
          )}

          {autoSubTab === 'simulator' && activeAutoProfile.extractionMode !== 'spell-scroll' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 fantasy-panel rounded-xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold tracking-wider text-amber-300 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-400" />
                  EXTRACT AUTO LIVE COMBAT SIMULATOR
                </h3>
                <p className="text-xs text-[#d6c9b2] leading-relaxed">
                  Test the unified Extract Auto settings for <strong>{activeAutoProfile.cleanName}</strong> in real-time.
                  Toggle the card location scene ON/OFF, preview static frame breakout, or hold Left-Click to channel the 6s Super Power!
                </p>

                {/* Card Location ON / OFF Controls for Extract Z3 */}
                <div className="rounded-lg border border-amber-400/50 bg-[#17120d] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-[10.5px] font-bold tracking-wider text-[#f3cf88]">
                        CARD LOCATION ({tutorialShowLocation ? 'ON · CHARACTER + LOCATION' : 'OFF · CHARACTER ONLY'})
                      </div>
                      <p className="text-[9.5px] text-[#b4a48a] leading-snug">
                        Disable or enable the scene location backdrop inside the static card frame during breakouts.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={tutorialShowLocation}
                      aria-label="Toggle location scene in simulator"
                      onClick={() => {
                        soundEngine.playClick();
                        setTutorialShowLocation((v) => !v);
                      }}
                      className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer border shrink-0 ${
                        tutorialShowLocation
                          ? 'bg-[#c58932] border-amber-200/80'
                          : 'bg-[#2a231c] border-[#5a4733]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
                          tutorialShowLocation ? 'left-[21px]' : 'left-0.5 opacity-70'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      aria-pressed={!tutorialShowLocation}
                      onClick={() => {
                        soundEngine.playClick();
                        setTutorialShowLocation(false);
                      }}
                      className={`px-2 py-1.5 rounded-md border text-left cursor-pointer transition-all ${
                        !tutorialShowLocation
                          ? 'border-amber-400 bg-[#362615] text-amber-100'
                          : 'border-[#4b3b29] bg-[#14100d] text-[#b4a48a] hover:border-amber-400/50'
                      }`}
                    >
                      <div className="font-display text-[9.5px] font-bold tracking-wider">LOCATION OFF</div>
                      <div className="text-[8.5px] opacity-80">Character Only (Empty Frame)</div>
                    </button>
                    <button
                      type="button"
                      aria-pressed={tutorialShowLocation}
                      onClick={() => {
                        soundEngine.playClick();
                        setTutorialShowLocation(true);
                      }}
                      className={`px-2 py-1.5 rounded-md border text-left cursor-pointer transition-all flex items-center gap-2 ${
                        tutorialShowLocation
                          ? 'border-amber-400 bg-[#362615] text-amber-100'
                          : 'border-[#4b3b29] bg-[#14100d] text-[#b4a48a] hover:border-amber-400/50'
                      }`}
                    >
                      <img
                        src={activeAutoProfile.extractZ2.locationBgUrl}
                        alt=""
                        className="w-6 h-8 rounded object-cover border border-amber-400/40 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-[9.5px] font-bold tracking-wider">LOCATION ON</div>
                        <div className="text-[8.5px] opacity-80 truncate">Character + Location</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Super Power Controls */}
                <div className="space-y-2 rounded-lg border border-orange-500/45 bg-[#150e09] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-display font-bold text-amber-200">
                      SUPER POWER CAP: {(z3CapMs / 1000).toFixed(0)}s (Max 6.0s)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setZ3CapMs((c) => (c >= MAX_SUPER_POWER_CAP_MS ? MIN_SUPER_POWER_CAP_MS : c + SUPER_POWER_STEP_MS));
                      }}
                      className="px-2 py-1 rounded text-[10px] font-display font-bold border border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 cursor-pointer flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3" />
                      {z3CapMs >= MAX_SUPER_POWER_CAP_MS ? 'Reset 2s' : 'Upgrade +2s'}
                    </button>
                  </div>

                  <button
                    type="button"
                    onPointerDown={startZ3Charge}
                    className="w-full py-2.5 px-3 rounded-lg font-display text-xs font-bold tracking-wider uppercase cursor-pointer select-none border border-amber-300/80 bg-gradient-to-r from-orange-700 via-amber-600 to-orange-700 text-amber-50 shadow-[0_0_18px_rgba(249,115,22,0.45)] active:scale-[0.99]"
                  >
                    Hold Left-Click (Card or Button) · Test Super Power
                  </button>

                  <div className="grid grid-cols-3 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => launchSpecificTier(2000)}
                      className="px-2 py-1 rounded text-[10px] font-display font-bold border border-amber-500/50 bg-[#22150a] text-amber-200 hover:bg-[#341e0d] cursor-pointer"
                    >
                      Quick 2s (T1)
                    </button>
                    <button
                      type="button"
                      disabled={z3CapMs < 4000}
                      onClick={() => launchSpecificTier(4000)}
                      className="px-2 py-1 rounded text-[10px] font-display font-bold border border-orange-500/50 bg-[#22150a] text-orange-200 hover:bg-[#341e0d] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Quick 4s (T2)
                    </button>
                    <button
                      type="button"
                      disabled={z3CapMs < 6000}
                      onClick={() => launchSpecificTier(6000)}
                      className="px-2 py-1 rounded text-[10px] font-display font-bold border border-yellow-500/50 bg-[#22150a] text-yellow-200 hover:bg-[#341e0d] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Quick 6s (T3)
                    </button>
                  </div>

                  {z3LastStrikeSummary && (
                    <div className="text-[10.5px] text-center text-emerald-300 font-display font-bold">
                      {z3LastStrikeSummary}
                    </div>
                  )}
                </div>
              </div>

              {/* Live Preview Viewport */}
              <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-5 space-y-4 border border-amber-500/40">
                <div className="w-full flex items-center justify-between">
                  <span className="font-display font-bold tracking-wider text-amber-300 text-xs flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5" /> LIVE CARD &amp; TARGET VIEWPORT
                  </span>
                  <span className="text-[10px] font-display font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/40">
                    PALM: (827, 396)
                  </span>
                </div>

                <div className="relative w-full aspect-[3/4] max-w-[280px] rounded-xl overflow-visible flex items-center justify-center bg-[#090b10] border-2 border-[#5a422a] shadow-[0_16px_36px_rgba(0,0,0,0.85)] p-4">
                  <div
                    ref={z3TargetRef}
                    className="absolute top-2 right-2 px-2.5 py-1 rounded bg-rose-950/70 border border-rose-500/50 text-[9.5px] font-display font-bold text-rose-300 flex items-center gap-1"
                  >
                    <Sword className="w-3 h-3 text-rose-400" /> TARGET
                  </div>

                  <div className="relative z-10 w-[184px] h-[256px] flex items-center justify-center">
                    <div
                      ref={z3CasterRef}
                      onPointerDown={startZ3Charge}
                      className="w-full h-full flex items-center justify-center cursor-pointer group"
                      title="Click and hold directly on card to channel Super Power"
                    >
                      <BattleCardTile
                        card={
                          activeAutoProfile.card
                            ? {
                                ...activeAutoProfile.card,
                                attackSequence: activeAutoProfile.extractZ2.sequenceId as CardAttackSequenceId,
                                attackBreakoutShowLocation: tutorialShowLocation,
                              }
                            : z3PreviewCard!
                        }
                        cachedArtMap={cachedArtMap}
                        variant="board"
                        cardScale={1.22}
                        currentHealth={activeAutoProfile.card?.health ?? 95}
                        maxHealth={activeAutoProfile.card?.health ?? 95}
                        attackSequenceActive={z3PreviewStrike}
                        attackSequenceLoop={z3PreviewStrike}
                        superPowerBreakoutActive={z3HoldActive || z3Launching}
                      />
                    </div>
                  </div>
                </div>

                <div className="w-full flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setZ3PreviewStrike((v) => !v);
                    }}
                    className={`w-full py-2 rounded-lg border text-xs font-display font-bold tracking-wider cursor-pointer transition-all flex items-center justify-center gap-1.5 ${
                      z3PreviewStrike
                        ? 'border-amber-300 bg-amber-500/25 text-amber-100'
                        : 'border-[#5a422a] bg-[#140e0a] text-[#d6c9b2] hover:border-amber-400/60'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5 text-amber-300" />
                    {z3PreviewStrike ? 'Stop Breakout Loop' : 'Preview Frame Breakout'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SubTab 3: Prompt Blueprints */}
          {autoSubTab === 'prompts' && (
            <div className="space-y-4">
              <div className="fantasy-panel rounded-xl p-5 space-y-4 border border-emerald-500/40">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold tracking-wider text-emerald-300 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    ONE-CLICK MASTER PROMPT BLUEPRINTS ({activeAutoProfile.cleanName})
                  </h3>
                  <span className="text-[10px] font-display font-bold px-2.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-200">
                    3 GOLDEN RULES COMPLIANT
                  </span>
                </div>

                {/* Prompt 1: Z3 Hero Sprite */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-display font-bold text-amber-300">
                    <span>1. EXTRACT Z3 HERO FULL-BODY MODEL PROMPT (1024&times;1024 LOSSLESS)</span>
                    <button
                      type="button"
                      onClick={() => copyAutoPrompt('hero', activeAutoProfile.prompts.z3HeroPrompt)}
                      className="btn-bronze-gold px-2.5 py-1 rounded text-[10.5px] font-display font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {autoCopiedKey === 'hero' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-300" /> COPIED!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> COPY PROMPT
                        </>
                      )}
                    </button>
                  </div>
                  <div className="p-3 rounded-lg bg-black/60 border border-[#4a3622] font-mono text-[11px] text-[#f3ead8] leading-relaxed select-all overflow-x-auto">
                    {activeAutoProfile.prompts.z3HeroPrompt}
                  </div>
                </div>

                {/* Prompt 2: 6-Stage Action Sprite Sheet */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-xs font-display font-bold text-orange-300">
                    <span>2. EXTRACT Z/Z1/Z2 6-STAGE ACTION SHEET PROMPT (XXV BREAKOUT)</span>
                    <button
                      type="button"
                      onClick={() => copyAutoPrompt('sheet', activeAutoProfile.prompts.zActionSheetPrompt)}
                      className="btn-bronze-gold px-2.5 py-1 rounded text-[10.5px] font-display font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {autoCopiedKey === 'sheet' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-300" /> COPIED!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> COPY PROMPT
                        </>
                      )}
                    </button>
                  </div>
                  <div className="p-3 rounded-lg bg-black/60 border border-[#4a3622] font-mono text-[11px] text-[#f3ead8] leading-relaxed select-all overflow-x-auto">
                    {activeAutoProfile.prompts.zActionSheetPrompt}
                  </div>
                </div>

                {/* Prompt 3: Empty Scene Location Backdrop */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-xs font-display font-bold text-amber-200">
                    <span>3. EXTRACT Z2 CHARACTER-REMOVED LOCATION BACKDROP PROMPT</span>
                    <button
                      type="button"
                      onClick={() => copyAutoPrompt('loc', activeAutoProfile.prompts.z2LocationScenePrompt)}
                      className="btn-bronze-gold px-2.5 py-1 rounded text-[10.5px] font-display font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {autoCopiedKey === 'loc' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-300" /> COPIED!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> COPY PROMPT
                        </>
                      )}
                    </button>
                  </div>
                  <div className="p-3 rounded-lg bg-black/60 border border-[#4a3622] font-mono text-[11px] text-[#f3ead8] leading-relaxed select-all overflow-x-auto">
                    {activeAutoProfile.prompts.z2LocationScenePrompt}
                  </div>
                </div>

                {/* Prompt 4: Elemental VFX Sheet */}
                <div className="space-y-1.5 pt-2">
                  <div className="flex items-center justify-between text-xs font-display font-bold text-emerald-300">
                    <span>4. EXTRACT Y 6-LAYER ELEMENTAL VFX PARTICLE PROMPT</span>
                    <button
                      type="button"
                      onClick={() => copyAutoPrompt('vfx', activeAutoProfile.prompts.yVfxSheetPrompt)}
                      className="btn-bronze-gold px-2.5 py-1 rounded text-[10.5px] font-display font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {autoCopiedKey === 'vfx' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-300" /> COPIED!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> COPY PROMPT
                        </>
                      )}
                    </button>
                  </div>
                  <div className="p-3 rounded-lg bg-black/60 border border-[#4a3622] font-mono text-[11px] text-[#f3ead8] leading-relaxed select-all overflow-x-auto">
                    {activeAutoProfile.prompts.yVfxSheetPrompt}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SubTab 4: Apply & Export */}
          {autoSubTab === 'apply' && (
            <div className="fantasy-panel rounded-xl p-5 space-y-4 border border-amber-500/40">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold tracking-wider text-amber-300 flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-400" />
                  APPLY EXTRACT AUTO SETTINGS TO GAME &amp; STUDIO
                </h3>
                <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200">
                  ONE-CLICK SYNC
                </span>
              </div>

              <p className="text-xs text-[#d6c9b2] leading-relaxed">
                Extract Auto automatically calculated the optimal parameters for <strong>{activeAutoProfile.cleanName}</strong>.
                You can apply these settings directly to the card in your active deck, or jump straight into Abilities Studio.
              </p>

              {/* Patch Parameters Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
                <div className="p-3 rounded-lg bg-black/50 border border-amber-500/35 space-y-1">
                  <div className="text-[10px] font-display font-bold text-amber-300">ATTACK SEQUENCE</div>
                  <div className="text-[#f5d28c] truncate">{activeAutoProfile.recommendedCardPatch.attackSequence}</div>
                </div>
                <div className="p-3 rounded-lg bg-black/50 border border-amber-500/35 space-y-1">
                  <div className="text-[10px] font-display font-bold text-amber-300">LOCATION SCENE</div>
                  <div className="text-emerald-300">ENABLED (ON)</div>
                </div>
                <div className="p-3 rounded-lg bg-black/50 border border-amber-500/35 space-y-1">
                  <div className="text-[10px] font-display font-bold text-amber-300">SUPER POWER CAP</div>
                  <div className="text-yellow-300">6000ms (Tier 3 Full)</div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex flex-wrap gap-2.5">
                {activeAutoProfile.card && onUpdateCard && (
                  <button
                    type="button"
                    onClick={handleApplyAutoToCard}
                    className="btn-bronze-gold px-4 py-2.5 rounded-lg text-xs font-display font-bold tracking-wider uppercase cursor-pointer flex items-center gap-2 shadow"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    APPLY TO {activeAutoProfile.cleanName}
                  </button>
                )}
                {onNavigateToArtForge && (
                  <button
                    type="button"
                    onClick={() => onNavigateToArtForge('abilities-animations')}
                    className="btn-bronze-purple px-4 py-2.5 rounded-lg text-xs font-display font-bold tracking-wider uppercase cursor-pointer flex items-center gap-2"
                  >
                    <Sliders className="w-4 h-4 text-purple-300" />
                    OPEN IN ABILITIES STUDIO
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== 1S. EXTRACT S · CHAINED SPELL SCROLL & 100% TRANSPARENT PORTRAIT ===== */}
      {activeSection === 'extract-s' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Live Chained Spell Scroll Card + F1-F6 Unroll Scrubber */}
            <div className="lg:col-span-5 fantasy-panel rounded-xl p-5 flex flex-col items-center space-y-4 border border-emerald-500/45 bg-gradient-to-b from-[#0f1614] via-[#131917] to-[#0d1110]">
              <div className="w-full flex items-center justify-between gap-2">
                <span className="font-display font-bold tracking-wider text-emerald-300 text-xs flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  1S. LIVE EXTRACT S SPELL SCROLL
                </span>
                <span className="text-[10px] font-display font-bold text-amber-200 bg-black/60 px-2 py-0.5 rounded border border-amber-500/40">
                  CLICK POWER &apos;{extractSCardDraft.power}&apos; TO SCROLL
                </span>
              </div>

              <div className="py-2 flex justify-center w-full">
                <SpellScrollCard
                  card={extractSCardDraft}
                  cachedArtMap={cachedArtMap}
                  customFrameUrl={
                    extractSUseCustomFrame && extractSCutout && !extractSIsSixFrameSheet
                      ? extractSCutout.dataUrl
                      : undefined
                  }
                  unrollProgress={
                    extractSPlaying || extractSFrameIndex > 0
                      ? [0, 0.36, 0.68, 1, 0.42, 0][extractSFrameIndex]
                      : undefined
                  }
                  showNameFooterWhenClosed
                />
              </div>

              <p className="text-[11px] text-center text-[#b8c4bc] leading-relaxed">
                Click the top{' '}
                <strong className="text-emerald-300">Power &apos;{extractSCardDraft.power}&apos;</strong>{' '}
                orb to unroll the painted parchment from top to bottom and reveal the spell effect — click again to roll it back up.
              </p>

              {/* 6-Frame F1-F6 Scrubber matching Extract S Sheet */}
              <div className="w-full space-y-2 rounded-lg border border-emerald-500/35 bg-black/45 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-[10.5px] font-bold text-emerald-200">
                    {
                      [
                        'F1 · Closed Scroll (100% Portrait)',
                        'F2 · Unrolling Down (36%)',
                        'F3 · Unrolling Down (68%)',
                        'F4 · Full Effect Open (100%)',
                        'F5 · Rolling Back Up (42%)',
                        'F6 · Closed Again (0%)',
                      ][extractSFrameIndex]
                    }
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setExtractSPlaying((p) => !p);
                    }}
                    className="btn-bronze-gold px-2.5 py-1 rounded text-[10px] font-display font-bold cursor-pointer"
                  >
                    {extractSPlaying ? 'PAUSE' : 'PLAY F1–F6'}
                  </button>
                </div>

                <div className="grid grid-cols-6 gap-1.5">
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setExtractSPlaying(false);
                        setExtractSFrameIndex(idx);
                      }}
                      className={`py-1.5 rounded font-display text-[10.5px] font-bold border cursor-pointer transition-all ${
                        extractSFrameIndex === idx
                          ? 'bg-emerald-700/45 border-emerald-300 text-emerald-100 shadow-[0_0_10px_rgba(16,185,129,0.45)]'
                          : 'bg-[#121614] border-[#3a4b44] text-[#9eb2a8] hover:border-emerald-400/50'
                      }`}
                    >
                      F{idx + 1}
                    </button>
                  ))}
                </div>
              </div>

              {extractSCutout && !extractSIsSixFrameSheet && (
                <label className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-400/40 bg-emerald-950/35 text-xs text-emerald-200 cursor-pointer">
                  <span className="font-display font-bold text-[11px]">
                    Apply My Extracted Frame Above
                  </span>
                  <input
                    type="checkbox"
                    checked={extractSUseCustomFrame}
                    onChange={(e) => setExtractSUseCustomFrame(e.target.checked)}
                    className="accent-emerald-400 w-4 h-4"
                  />
                </label>
              )}
            </div>

            {/* Right: Swappable Portrait & Effect Text Editor + Reference Gallery */}
            <div className="lg:col-span-7 space-y-5">
              {/* Easy Portrait & Effect Swapper */}
              <div className="fantasy-panel rounded-xl p-5 space-y-4 border border-amber-500/40">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/45 text-emerald-200">
                      100% FULL-TRANSPARENT PORTRAIT CUTOUT
                    </span>
                    <h3 className="font-display text-base font-bold tracking-wider text-[#f3cf88] mt-1">
                      SWAP PORTRAIT, POWER ORB &amp; EFFECT TEXT INSTANTLY
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setExtractSCardDraft({ ...SEED_SPELL_CARDS[0] });
                      setExtractSFrameIndex(0);
                      setExtractSPlaying(false);
                    }}
                    className="btn-bronze-stone px-2.5 py-1.5 rounded-lg text-[10.5px] font-display font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" /> RESET DEFAULT
                  </button>
                </div>

                {/* Preset Spell Cards */}
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-display font-bold text-[#cbb899]">
                    QUICK SPELL PRESETS (OR PICK A PORTRAIT):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {SEED_SPELL_CARDS.slice(0, 6).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setExtractSCardDraft((prev) => ({
                            ...preset,
                            customArtUrl:
                              prev.id === preset.id ? prev.customArtUrl : preset.customArtUrl,
                          }));
                        }}
                        className={`px-2.5 py-1 rounded-md text-[10.5px] font-display font-bold border cursor-pointer transition-all ${
                          extractSCardDraft.id === preset.id
                            ? 'bg-emerald-800/45 border-emerald-400 text-emerald-100'
                            : 'bg-[#17120d] border-[#423221] text-[#d6c9b2] hover:border-amber-400/55'
                        }`}
                      >
                        {preset.name} ({preset.power})
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Portrait Swapper Thumbnails + Custom Upload */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-display font-bold text-[#cbb899]">
                      SWAP PORTRAIT INSIDE TRANSPARENT FRAME:
                    </span>
                    <button
                      type="button"
                      onClick={() => extractSPortraitInputRef.current?.click()}
                      className="btn-bronze-purple px-2.5 py-1 rounded text-[10px] font-display font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> UPLOAD PORTRAIT
                    </button>
                    <input
                      ref={extractSPortraitInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            setExtractSCardDraft((prev) => ({
                              ...prev,
                              customArtUrl: reader.result as string,
                            }));
                          }
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    {SEED_SPELL_CARDS.slice(0, 6).map((sp) => {
                      const activePortrait =
                        !extractSCardDraft.customArtUrl && extractSCardDraft.artKey === sp.artKey;
                      return (
                        <button
                          key={`thumb-${sp.id}`}
                          type="button"
                          title={`Use ${sp.name} art`}
                          onClick={() => {
                            soundEngine.playClick();
                            setExtractSCardDraft((prev) => ({
                              ...prev,
                              artKey: sp.artKey,
                              customArtUrl: sp.customArtUrl,
                            }));
                          }}
                          className={`relative rounded-md overflow-hidden aspect-[3/4] border-2 cursor-pointer transition-all ${
                            activePortrait
                              ? 'border-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.55)] scale-[1.03]'
                              : 'border-[#4a3927] opacity-80 hover:opacity-100'
                          }`}
                        >
                          <FantasyArt
                            artKey={sp.artKey}
                            customArtUrl={sp.customArtUrl}
                            cachedArtMap={cachedArtMap}
                            alt={sp.name}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Live Text Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <label className="sm:col-span-5 space-y-1">
                    <span className="text-[10px] font-display font-bold text-[#cbb899]">
                      SPELL TITLE
                    </span>
                    <input
                      type="text"
                      value={extractSCardDraft.name}
                      onChange={(e) =>
                        setExtractSCardDraft((prev) => ({ ...prev, name: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-[#14100c] border border-[#4a3826] text-xs text-[#f3e6cc] focus:border-emerald-400 outline-none"
                    />
                  </label>
                  <label className="sm:col-span-4 space-y-1">
                    <span className="text-[10px] font-display font-bold text-[#cbb899]">
                      SPELL SCHOOL RIBBON
                    </span>
                    <input
                      type="text"
                      value={extractSCardDraft.spellSchool ?? ''}
                      placeholder="NECROMANCY"
                      onChange={(e) =>
                        setExtractSCardDraft((prev) => ({
                          ...prev,
                          spellSchool: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-[#14100c] border border-[#4a3826] text-xs text-[#f3e6cc] focus:border-emerald-400 outline-none"
                    />
                  </label>
                  <label className="sm:col-span-3 space-y-1">
                    <span className="text-[10px] font-display font-bold text-[#cbb899]">
                      POWER ORB
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={99}
                      value={extractSCardDraft.power}
                      onChange={(e) =>
                        setExtractSCardDraft((prev) => ({
                          ...prev,
                          power: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-[#14100c] border border-[#4a3826] text-xs text-emerald-200 font-bold focus:border-emerald-400 outline-none"
                    />
                  </label>
                  <label className="sm:col-span-12 space-y-1">
                    <span className="text-[10px] font-display font-bold text-[#cbb899]">
                      PARCHMENT EFFECT TEXT (CLICK POWER ORB OR F4 TO VIEW UNROLLED)
                    </span>
                    <textarea
                      rows={2}
                      value={extractSCardDraft.effectText}
                      onChange={(e) =>
                        setExtractSCardDraft((prev) => ({
                          ...prev,
                          effectText: e.target.value,
                        }))
                      }
                      className="w-full px-2.5 py-1.5 rounded bg-[#14100c] border border-[#4a3826] text-xs text-[#f3e6cc] focus:border-emerald-400 outline-none resize-none"
                    />
                  </label>
                </div>
              </div>

              {/* 3 Generated Reference Assets (100% Transparent Proof) */}
              <div className="fantasy-panel rounded-xl p-5 space-y-3 border border-[#4f3c26]">
                <div className="text-xs font-display font-bold text-[#f3cf88] flex items-center gap-2">
                  <Layers className="w-4 h-4 text-amber-300" />
                  EXTRACT S CLEAN LAYER ASSETS (ALPHA = 0 PORTRAIT OPENING)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="fantasy-inset rounded-lg p-2.5 space-y-1.5">
                    <div className="text-[10px] font-display font-bold text-amber-200">
                      1. 6-FRAME EXTRACT S SHEET
                    </div>
                    <img
                      src={BUNDLED_ART_URLS.spellExtractSSheet}
                      alt="Extract S 6-Frame Chained Scroll Sheet"
                      referrerPolicy="no-referrer"
                      className="w-full h-36 object-cover rounded border border-[#4f3c26]"
                    />
                  </div>
                  <div
                    className="fantasy-inset rounded-lg p-2.5 space-y-1.5 flex flex-col items-center"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #1b1d24 25%, transparent 25%), linear-gradient(-45deg, #1b1d24 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1d24 75%), linear-gradient(-45deg, transparent 75%, #1b1d24 75%)',
                      backgroundSize: '14px 14px',
                      backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                      backgroundColor: '#262a34',
                    }}
                  >
                    <div className="w-full text-[10px] font-display font-bold text-emerald-300 bg-black/80 px-1.5 py-0.5 rounded">
                      2. EMPTY FRAME (ALPHA = 0)
                    </div>
                    <img
                      src={BUNDLED_ART_URLS.spellScrollFrameClean}
                      alt="100% Transparent Chained Scroll Frame"
                      referrerPolicy="no-referrer"
                      className="h-36 object-contain"
                    />
                  </div>
                  <div
                    className="fantasy-inset rounded-lg p-2.5 space-y-1.5 flex flex-col items-center"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #1b1d24 25%, transparent 25%), linear-gradient(-45deg, #1b1d24 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1d24 75%), linear-gradient(-45deg, transparent 75%, #1b1d24 75%)',
                      backgroundSize: '14px 14px',
                      backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                      backgroundColor: '#262a34',
                    }}
                  >
                    <div className="w-full text-[10px] font-display font-bold text-amber-300 bg-black/80 px-1.5 py-0.5 rounded">
                      3. BLANK PARCHMENT + DOWEL
                    </div>
                    <img
                      src={BUNDLED_ART_URLS.spellScrollParchmentClean}
                      alt="Aged Parchment and Bottom Roller"
                      referrerPolicy="no-referrer"
                      className="h-36 object-contain"
                    />
                  </div>
                </div>
              </div>

              {/* Client-Side Extract S Carve Runner */}
              <div className="fantasy-panel rounded-xl p-5 space-y-4 border border-emerald-500/35">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-display text-sm font-bold text-emerald-200 flex items-center gap-2">
                      <Wand2 className="w-4 h-4 text-emerald-400" />
                      EXTRACT S BROWSER CUTOUT TESTER
                    </h4>
                    <p className="text-[11px] text-[#b8c4bc]">
                      Flood-carves exterior black and inner portrait aperture to 100% transparency (`alpha = 0`) on any single scroll frame or 6-frame sheet.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => extractSFileInputRef.current?.click()}
                      className="btn-bronze-stone px-3 py-1.5 rounded-lg text-xs font-display font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" /> UPLOAD IMAGE
                    </button>
                    <input
                      ref={extractSFileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => {
                          if (typeof reader.result === 'string') {
                            const url = reader.result;
                            setExtractSSourceUrl(url);
                            void runExtractSCutout(url, extractSExtTol, extractSIntTol, extractSIsSixFrameSheet);
                          }
                        };
                        reader.readAsDataURL(file);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      disabled={extractSBusy}
                      onClick={() => {
                        soundEngine.playClick();
                        void runExtractSCutout(
                          extractSSourceUrl,
                          extractSExtTol,
                          extractSIntTol,
                          extractSIsSixFrameSheet
                        );
                      }}
                      className="btn-bronze-gold px-3 py-1.5 rounded-lg text-xs font-display font-bold cursor-pointer disabled:opacity-50"
                    >
                      {extractSBusy ? 'CARVING...' : 'RUN EXTRACT S CARVE'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center text-[11px] bg-black/40 p-3 rounded-lg border border-[#3a4b44]">
                  <label className="flex items-center gap-2 text-emerald-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={extractSIsSixFrameSheet}
                      onChange={(e) => setExtractSIsSixFrameSheet(e.target.checked)}
                      className="accent-emerald-400"
                    />
                    <span className="font-display font-bold">3×2 Six-Frame Sheet</span>
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-[#cbb899]">
                      <span>Exterior Tolerance</span>
                      <span className="font-mono-nums text-emerald-300">{extractSExtTol}</span>
                    </div>
                    <input
                      type="range"
                      min={6}
                      max={40}
                      value={extractSExtTol}
                      onChange={(e) => setExtractSExtTol(Number(e.target.value))}
                      className="w-full accent-emerald-400"
                    />
                  </label>
                  <label className="space-y-1">
                    <div className="flex justify-between text-[#cbb899]">
                      <span>Inner Portrait Tol</span>
                      <span className="font-mono-nums text-emerald-300">{extractSIntTol}</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={65}
                      value={extractSIntTol}
                      onChange={(e) => setExtractSIntTol(Number(e.target.value))}
                      className="w-full accent-emerald-400"
                    />
                  </label>
                </div>

                {extractSStatus && (
                  <div className="text-xs px-3 py-2 rounded-lg bg-emerald-950/50 border border-emerald-500/45 text-emerald-200 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{extractSStatus}</span>
                  </div>
                )}

                {extractSCutout && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div
                      className="rounded-lg p-2 border border-emerald-400/50 flex items-center justify-center"
                      style={{
                        backgroundImage:
                          'linear-gradient(45deg, #1b1d24 25%, transparent 25%), linear-gradient(-45deg, #1b1d24 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #1b1d24 75%), linear-gradient(-45deg, transparent 75%, #1b1d24 75%)',
                        backgroundSize: '14px 14px',
                        backgroundPosition: '0 0, 0 7px, 7px -7px, -7px 0',
                        backgroundColor: '#262a34',
                      }}
                    >
                      <img
                        src={extractSCutout.dataUrl}
                        alt="Extracted 100% transparent Extract S result"
                        className="max-h-48 object-contain"
                      />
                    </div>
                    <div className="space-y-2 text-xs text-[#d6c9b2]">
                      <div>
                        Dimensions:{' '}
                        <strong className="text-emerald-200">
                          {extractSCutout.width} × {extractSCutout.height}
                        </strong>
                      </div>
                      <div>
                        Exterior Cleared:{' '}
                        <strong className="text-amber-200">
                          {extractSCutout.exteriorPixelsCleared.toLocaleString()} px
                        </strong>
                      </div>
                      <div>
                        Portrait Aperture Cleared:{' '}
                        <strong className="text-emerald-300">
                          {extractSCutout.interiorPixelsCleared.toLocaleString()} px (100% transparent)
                        </strong>
                      </div>
                      <a
                        href={extractSCutout.dataUrl}
                        download="extract_s_transparent.png"
                        className="inline-flex items-center gap-1.5 btn-bronze-gold px-3 py-1.5 rounded-lg text-xs font-display font-bold"
                      >
                        <Download className="w-3.5 h-3.5" /> DOWNLOAD CLEAN PNG
                      </a>
                    </div>
                  </div>
                )}

                {/* Copyable Extract S Prompts */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="p-2.5 rounded-lg bg-[#140f0b] border border-[#4f3c26] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-display font-bold text-amber-200">
                        EXTRACT S EMPTY FRAME PROMPT
                      </span>
                      <button
                        type="button"
                        onClick={() => copyAutoPrompt('extract-s-frame', EXTRACT_S_FRAME_PROMPT)}
                        className="text-[10px] font-display font-bold text-emerald-300 flex items-center gap-1 cursor-pointer"
                      >
                        {autoCopiedKey === 'extract-s-frame' ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {autoCopiedKey === 'extract-s-frame' ? 'COPIED' : 'COPY'}
                      </button>
                    </div>
                    <p className="text-[10px] text-[#b4a48a] line-clamp-3 leading-snug">
                      {EXTRACT_S_FRAME_PROMPT}
                    </p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#140f0b] border border-[#4f3c26] space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-display font-bold text-emerald-200">
                        EXTRACT S 6-FRAME SHEET PROMPT
                      </span>
                      <button
                        type="button"
                        onClick={() => copyAutoPrompt('extract-s-sheet', EXTRACT_S_SHEET_PROMPT)}
                        className="text-[10px] font-display font-bold text-emerald-300 flex items-center gap-1 cursor-pointer"
                      >
                        {autoCopiedKey === 'extract-s-sheet' ? (
                          <Check className="w-3 h-3" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {autoCopiedKey === 'extract-s-sheet' ? 'COPIED' : 'COPY'}
                      </button>
                    </div>
                    <p className="text-[10px] text-[#b4a48a] line-clamp-3 leading-snug">
                      {EXTRACT_S_SHEET_PROMPT}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===== 1. EXTRACT Z BREAKTHROUGH SHOWCASE ===== */}
      {activeSection === 'extract-z-showcase' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 fantasy-panel rounded-xl p-5 space-y-4">
            <h3 className="font-display text-base font-bold tracking-wider text-[#f5cf87] flex items-center gap-2">
              <Sword className="w-4 h-4 text-amber-400" />
              EXTRACT Z, Z1, Z2 &amp; Z3 RULES
            </h3>

            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-amber-500/40 space-y-1">
                <div className="font-display text-xs font-bold text-amber-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px]">Z</span>
                  BATTLEFIELD FRAME ONLY (EXTRACT Z STANDARD)
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  <strong>Extract Z</strong> generates sprite sheets directly from the compact{' '}
                  <strong>BattleCardTile</strong> (top-left emblem, top-right power seal, full-bleed
                  portrait, and bottom stat row) with edge-flood pure-black cutout and 60fps RGBA WebP playback.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-cyan-500/45 space-y-1">
                <div className="font-display text-xs font-bold text-cyan-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-[10px]">Z1</span>
                  STATIC CARD · EXTENDED CHARACTER-ONLY BREAKOUT (TERRABANE LVL 3)
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  <strong>Extract Z1 always keeps the card 100% static</strong> — zero card lunge, tilt,
                  or hover scaling. Inside the stationary frame, the portrait hides so{' '}
                  <strong>only the character leaps far out beyond the card border</strong> in 3D and drops
                  cleanly back in.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-orange-500/45 space-y-1">
                <div className="font-display text-xs font-bold text-orange-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-orange-500/20 text-orange-300 flex items-center justify-center text-[10px]">Z2</span>
                  STATIC CARD + TOGGLEABLE LOCATION BACKDROP (TERRABANE LVL 4 &amp; LVL 6)
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  <strong>Extract Z2</strong> keeps the exact Z1 static-card extended character breakout and
                  adds a <strong>Location ON / OFF</strong> switch in <strong>Action Studio</strong> (Step 4 &amp;
                  Step 5 → Combat Strike). Turn Location <strong>OFF</strong> for Character Only, or{' '}
                  <strong>ON</strong> to keep the character-removed volcanic/temple location scene visible inside the card!
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-amber-400/60 space-y-1">
                <div className="font-display text-xs font-bold text-yellow-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-orange-500/25 text-yellow-200 flex items-center justify-center text-[10px]">Z3</span>
                  HOLD-TO-CHARGE SUPER POWER &amp; UPGRADE +2s (TERRABANE LVL 6)
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  <strong>Extract Z3</strong> pairs <strong>Extract Z2</strong> strike breakouts with{' '}
                  <strong>Super Power</strong> (hold Left-Click to channel transparent fiery boulders directly out of Terrabane&apos;s hand) and{' '}
                  <strong>Upgrade Super Power</strong> (+2s per cast): start at <strong>2s</strong> (Tier 1 Small Rock Spread), upgrade to <strong>4s</strong> (Tier 2 Upgraded Rock Fire + Adjacent Splash), then upgrade to <strong>6s</strong> (Tier 3 Full Super Power hitting All Enemies).
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-emerald-500/40 space-y-1">
                <div className="font-display text-xs font-bold text-emerald-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px]">✓</span>
                  SPEED SCALING, PURE BLACK (#000000) CUTOUT &amp; DECK ENABLE TEST
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  Every Z, Z1, Z2, and Z3 sheet uses clean edge-flood cutouts + lossless RGBA WebP/Super-Sheet rendering. In <strong>Deck Edit</strong>, turn on <strong>Enable Test</strong> to equip Terrabane LVL 6 directly and hold-click Super Power right in Battle Mode.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#110d0a] border border-[#503b27] flex items-center justify-between gap-2">
              <span className="text-xs text-[#a9987e]">
                Toggle Location ON/OFF for Extract Z1 or Z2 on any Terrabane tier:
              </span>
              <span className="px-2.5 py-1 rounded bg-[#241a12] border border-amber-500/40 text-[11px] font-display font-bold text-amber-200">
                ACTION STUDIO → STRIKE → CARD LOCATION
              </span>
            </div>
          </div>

          {/* Interactive Live Extract Z / Z1 / Z2 / Z3 Demo */}
          <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-6 space-y-4">
            <div className="w-full flex items-center justify-between">
              <span className="font-display font-bold tracking-wider text-amber-300 text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> LIVE EXTRACT Z / Z1 / Z2 / Z3 PLAYER
              </span>
              <span className="text-[10px] font-display font-bold text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-500/40">
                HD 60FPS
              </span>
            </div>

            {/* Demo Mode Switcher */}
            <div className="grid grid-cols-2 gap-1.5 w-full">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDemoAction('terrabane-z1');
                  setTutorialShowLocation(false);
                }}
                className={`px-2.5 py-1.5 rounded font-display text-[10px] font-bold tracking-wider cursor-pointer border ${
                  demoAction === 'terrabane-z1'
                    ? 'btn-bronze-gold text-amber-100 border-amber-400'
                    : 'bg-[#15110e] text-[#a9987e] border-[#443220]'
                }`}
              >
                Terrabane LVL 3 (Z1)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDemoAction('terrabane-z2');
                  setTutorialShowLocation(true);
                }}
                className={`px-2.5 py-1.5 rounded font-display text-[10px] font-bold tracking-wider cursor-pointer border ${
                  demoAction === 'terrabane-z2'
                    ? 'btn-bronze-gold text-amber-100 border-amber-400'
                    : 'bg-[#15110e] text-[#a9987e] border-[#443220]'
                }`}
              >
                Terrabane LVL 4 (Z2)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDemoAction('terrabane-z3-super');
                }}
                className={`col-span-2 px-2.5 py-1.5 rounded font-display text-[10px] font-bold tracking-wider cursor-pointer border flex items-center justify-center gap-1.5 ${
                  demoAction === 'terrabane-z3-super'
                    ? 'btn-bronze-gold text-yellow-100 border-amber-300 shadow-[0_0_12px_rgba(249,115,22,0.4)]'
                    : 'bg-[#1b120b] text-orange-300 border-orange-500/45 hover:border-amber-400'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                Terrabane LVL 6 · Extract Z3 Super Power (Hold-to-Charge)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDemoAction('terrabane-attack');
                }}
                className={`px-2.5 py-1.5 rounded font-display text-[10px] font-bold tracking-wider cursor-pointer border ${
                  demoAction === 'terrabane-attack'
                    ? 'btn-bronze-gold text-amber-100 border-amber-400'
                    : 'bg-[#15110e] text-[#a9987e] border-[#443220]'
                }`}
              >
                Terrabane Strike (Z)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDemoAction('terrabane-summon');
                }}
                className={`px-2.5 py-1.5 rounded font-display text-[10px] font-bold tracking-wider cursor-pointer border ${
                  demoAction === 'terrabane-summon'
                    ? 'btn-bronze-gold text-amber-100 border-amber-400'
                    : 'bg-[#15110e] text-[#a9987e] border-[#443220]'
                }`}
              >
                Terrabane Summon (Z)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDemoAction('malakor-attack');
                }}
                className={`px-2.5 py-1.5 rounded font-display text-[10px] font-bold tracking-wider cursor-pointer border ${
                  demoAction === 'malakor-attack'
                    ? 'btn-bronze-gold text-amber-100 border-amber-400'
                    : 'bg-[#15110e] text-[#a9987e] border-[#443220]'
                }`}
              >
                Malakor Strike (Z)
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setDemoAction('malakor-summon');
                }}
                className={`px-2.5 py-1.5 rounded font-display text-[10px] font-bold tracking-wider cursor-pointer border ${
                  demoAction === 'malakor-summon'
                    ? 'btn-bronze-gold text-amber-100 border-amber-400'
                    : 'bg-[#15110e] text-[#a9987e] border-[#443220]'
                }`}
              >
                Malakor Summon (Z)
              </button>
            </div>

            {(demoAction === 'terrabane-z1' ||
              demoAction === 'terrabane-z2' ||
              demoAction === 'terrabane-z3-super') && (
              <div className="w-full rounded-lg border border-amber-400/40 bg-[#140f0b] px-3 py-2 flex items-center justify-between gap-2">
                <div className="text-[10px] font-display font-bold tracking-wider text-amber-200">
                  LOCATION: {tutorialShowLocation ? 'CHARACTER + LOCATION (ON)' : 'CHARACTER ONLY (OFF)'}
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={tutorialShowLocation}
                  aria-label="Toggle tutorial demo location backdrop"
                  onClick={() => {
                    soundEngine.playClick();
                    setTutorialShowLocation((v) => !v);
                  }}
                  className={`relative w-9 h-4.5 rounded-full transition-colors cursor-pointer border shrink-0 ${
                    tutorialShowLocation
                      ? 'bg-[#c58932] border-amber-200/80'
                      : 'bg-[#2a231c] border-[#5a4733]'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-transform ${
                      tutorialShowLocation ? 'left-[19px]' : 'left-0.5 opacity-70'
                    }`}
                  />
                </button>
              </div>
            )}

            {/* Live Playback Viewport */}
            {demoAction === 'terrabane-z3-super' && (
              <div
                ref={z3TargetRef}
                className="self-end px-2.5 py-1 rounded bg-rose-950/60 border border-rose-500/50 text-[10px] font-display font-bold text-rose-300 flex items-center gap-1.5"
              >
                <Sword className="w-3 h-3 text-rose-400" /> ENEMY TARGET ZONE
              </div>
            )}
            <div className="relative w-full aspect-[3/4] max-w-[280px] rounded-xl overflow-visible flex items-center justify-center bg-[#090b10] border-2 border-[#5a422a] shadow-[0_16px_36px_rgba(0,0,0,0.85)] p-4">
              <div className="relative z-10 w-[184px] h-[256px] flex items-center justify-center">
                {demoAction === 'terrabane-z1' && z1PreviewCard && (
                  <BattleCardTile
                    card={z1PreviewCard}
                    cachedArtMap={cachedArtMap}
                    variant="board"
                    cardScale={1.25}
                    currentHealth={z1PreviewCard.health}
                    maxHealth={z1PreviewCard.health}
                    attackSequenceActive
                    attackSequenceLoop
                  />
                )}
                {demoAction === 'terrabane-z2' && z2PreviewCard && (
                  <BattleCardTile
                    card={z2PreviewCard}
                    cachedArtMap={cachedArtMap}
                    variant="board"
                    cardScale={1.25}
                    currentHealth={z2PreviewCard.health}
                    maxHealth={z2PreviewCard.health}
                    attackSequenceActive
                    attackSequenceLoop
                  />
                )}
                {demoAction === 'terrabane-z3-super' && z3PreviewCard && (
                  <div
                    ref={z3CasterRef}
                    onPointerDown={startZ3Charge}
                    className="w-full h-full flex items-center justify-center cursor-pointer group"
                    title="Click and hold directly on card to channel Super Power"
                  >
                    <BattleCardTile
                      card={z3PreviewCard}
                      cachedArtMap={cachedArtMap}
                      variant="board"
                      cardScale={1.25}
                      currentHealth={z3PreviewCard.health}
                      maxHealth={z3PreviewCard.health}
                      attackSequenceActive={z3PreviewStrike}
                      attackSequenceLoop={z3PreviewStrike}
                      superPowerBreakoutActive={z3HoldActive || z3Launching}
                    />
                  </div>
                )}
                {demoAction === 'terrabane-attack' && (
                  <CardAttackSequenceOverlay
                    mode="attack"
                    sequenceId="terrabane-hammer-strike"
                    loop
                    speed={1}
                    smoothness={80}
                  />
                )}
                {demoAction === 'terrabane-summon' && (
                  <CardAttackSequenceOverlay
                    mode="summon"
                    sequenceId="terrabane-summon-rise"
                    loop
                    speed={1}
                    smoothness={88}
                  />
                )}
                {demoAction === 'malakor-attack' && (
                  <CardAttackSequenceOverlay
                    mode="attack"
                    sequenceId="malakor-caldera-strike"
                    loop
                    speed={1}
                    smoothness={80}
                  />
                )}
                {demoAction === 'malakor-summon' && (
                  <CardAttackSequenceOverlay
                    mode="summon"
                    sequenceId="malakor-summon-erupt"
                    loop
                    speed={1}
                    smoothness={88}
                  />
                )}
              </div>
            </div>

            {demoAction === 'terrabane-z3-super' && (
              <div className="w-full space-y-2 rounded-lg border border-orange-500/45 bg-[#150e09] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-display font-bold text-amber-200">
                    CAP: {(z3CapMs / 1000).toFixed(0)}s ({z3CapMs === 2000 ? 'Base' : z3CapMs === 4000 ? '+1 Upgrade' : 'Max Upgraded'})
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setZ3CapMs((c) => (c >= MAX_SUPER_POWER_CAP_MS ? MIN_SUPER_POWER_CAP_MS : c + SUPER_POWER_STEP_MS));
                      }}
                      className="px-2 py-1 rounded text-[10px] font-display font-bold border border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 cursor-pointer flex items-center gap-1"
                    >
                      <Zap className="w-3 h-3" />
                      {z3CapMs >= MAX_SUPER_POWER_CAP_MS ? 'Reset 2s' : 'Upgrade +2s'}
                    </button>
                  </div>
                </div>
                <button
                  type="button"
                  onPointerDown={startZ3Charge}
                  className="w-full py-2.5 px-3 rounded-lg font-display text-xs font-bold tracking-wider uppercase cursor-pointer select-none border border-amber-300/80 bg-gradient-to-r from-orange-700 via-amber-600 to-orange-700 text-amber-50 shadow-[0_0_18px_rgba(249,115,22,0.45)] active:scale-[0.99]"
                >
                  Hold Left-Click (Card or Button) · Test Super Power
                </button>
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => launchSpecificTier(2000)}
                    className="px-2 py-1 rounded text-[10px] font-display font-bold border border-amber-500/50 bg-[#22150a] text-amber-200 hover:bg-[#341e0d] cursor-pointer"
                  >
                    Quick 2s (T1)
                  </button>
                  <button
                    type="button"
                    disabled={z3CapMs < 4000}
                    onClick={() => launchSpecificTier(4000)}
                    className="px-2 py-1 rounded text-[10px] font-display font-bold border border-orange-500/50 bg-[#22150a] text-orange-200 hover:bg-[#341e0d] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Quick 4s (T2)
                  </button>
                  <button
                    type="button"
                    disabled={z3CapMs < 6000}
                    onClick={() => launchSpecificTier(6000)}
                    className="px-2 py-1 rounded text-[10px] font-display font-bold border border-yellow-500/50 bg-[#22150a] text-yellow-200 hover:bg-[#341e0d] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Quick 6s (T3)
                  </button>
                </div>
                {z3LastStrikeSummary && (
                  <div className="text-[10.5px] text-center text-emerald-300 font-display font-bold">
                    {z3LastStrikeSummary}
                  </div>
                )}
              </div>
            )}

            <p className="text-center text-[11px] text-[#b8aa93] leading-relaxed">
              {demoAction === 'terrabane-z1' &&
                'Terrabane LVL 3 Extract Z1: Card stays 100% static while the character leaps far out. Toggle Location ON/OFF above to compare.'}
              {demoAction === 'terrabane-z2' &&
                'Terrabane LVL 4 Extract Z2: Card stays 100% static with the empty lava cavern scene inside while Crag Titan Terrabane leaps forward.'}
              {demoAction === 'terrabane-z3-super' &&
                'Terrabane LVL 6 Extract Z3: Toggle Location ON/OFF above and hold Left-Click on the card or orange Super Power button to test Tier 1 (0-2s), Tier 2 (2-4s), and Tier 3 (4-6s).'}
              {demoAction === 'terrabane-attack' &&
                'Terrabane Extract Z Field Strike: hammer sweeps outside the frame in 3D and slams the ground.'}
              {demoAction === 'terrabane-summon' &&
                'Terrabane Extract Z Field Summon: golden runic vortex fissures open on the field tile.'}
              {demoAction === 'malakor-attack' &&
                'Malakor LVL 1 Extract Z Field Strike: twin molten mauls surge outward in a blazing crescent cleave.'}
              {demoAction === 'malakor-summon' &&
                'Malakor LVL 1 Extract Z Field Summon: volcanic caldera cracks open beneath the summoning slot.'}
            </p>
          </div>
        </div>
      )}

      {/* ===== 2. EXTRACT Z3 · HOLD-TO-CHARGE SUPER POWER & UPGRADE ===== */}
      {activeSection === 'extract-z3-super-power' && (
        <div className="space-y-5">
          {/* Section 2 Sub-Nav Header */}
          <div className="fantasy-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 border border-orange-500/50 bg-[#160f0a]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-orange-600/20 border border-orange-400/50 flex items-center justify-center text-orange-400">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-display font-extrabold uppercase tracking-wider text-amber-300">
                  {z3ShowcaseChar === 'glaciermaw'
                    ? 'Extract Z3 Real Blue Dragon Fire · Glaciermaw LVL 6 (Unclipped Wings · Mouth Breath)'
                    : z3ShowcaseChar === 'blightfang'
                      ? 'Extract Z3 Hydra Venom · Blightfang LVL 6 Sovereign (Tri-Hydra Arc)'
                      : z3ShowcaseChar === 'malakor'
                        ? 'Extract Z3 Vortex Circle · Malakor LVL 6 Overlord (Palm Circle Charge)'
                        : 'Extract Z3 Evolution · Terrabane LVL 6 Caldera Apex (Meteor Barrage)'}
                </div>
                <div className="text-sm font-display font-bold text-[#f5cf87]">
                  FULL-BODY MODEL, TRANSPARENT CUTOUT &amp; SUPER POWER COMBAT
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex flex-wrap rounded-lg border border-amber-500/40 bg-[#0e0906] p-0.5 mr-1">
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZ3ShowcaseChar('terrabane');
                    setZ3LastStrikeSummary(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-display font-bold tracking-wider cursor-pointer transition-all ${
                    z3ShowcaseChar === 'terrabane'
                      ? 'bg-orange-700/80 text-amber-100'
                      : 'text-[#a9987e] hover:text-amber-200'
                  }`}
                >
                  TERRABANE LVL 6
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZ3ShowcaseChar('malakor');
                    setZ3LastStrikeSummary(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-display font-bold tracking-wider cursor-pointer transition-all ${
                    z3ShowcaseChar === 'malakor'
                      ? 'bg-rose-800/85 text-amber-100'
                      : 'text-[#a9987e] hover:text-amber-200'
                  }`}
                >
                  MALAKOR LVL 6 (VORTEX CIRCLE)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZ3ShowcaseChar('blightfang');
                    setZ3LastStrikeSummary(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-display font-bold tracking-wider cursor-pointer transition-all ${
                    z3ShowcaseChar === 'blightfang'
                      ? 'bg-emerald-800/85 text-emerald-100'
                      : 'text-[#a9987e] hover:text-emerald-200'
                  }`}
                >
                  BLIGHTFANG LVL 6 (TRI-HYDRA)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    setZ3ShowcaseChar('glaciermaw');
                    setZ3LastStrikeSummary(null);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[10.5px] font-display font-bold tracking-wider cursor-pointer transition-all ${
                    z3ShowcaseChar === 'glaciermaw'
                      ? 'bg-sky-700/85 text-sky-100'
                      : 'text-[#a9987e] hover:text-sky-200'
                  }`}
                >
                  GLACIERMAW LVL 6 (MOUTH BEAM)
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setZ3SubTab('sandbox');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer border transition-all ${
                  z3SubTab === 'sandbox'
                    ? 'bg-[#3b2312] border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.25)]'
                    : 'bg-[#120d09] border-[#443120] text-[#a9987e] hover:text-[#d6c9b2]'
                }`}
              >
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                1. COMBAT SANDBOX
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setZ3SubTab('inspector');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer border transition-all ${
                  z3SubTab === 'inspector'
                    ? 'bg-[#3b2312] border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.25)]'
                    : 'bg-[#120d09] border-[#443120] text-[#a9987e] hover:text-[#d6c9b2]'
                }`}
              >
                <Eye className="w-3.5 h-3.5 text-amber-300" />
                2. MODEL &amp; CUTOUT INSPECTOR
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setZ3SubTab('blueprint');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer border transition-all ${
                  z3SubTab === 'blueprint'
                    ? 'bg-[#3b2312] border-amber-400 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.25)]'
                    : 'bg-[#120d09] border-[#443120] text-[#a9987e] hover:text-[#d6c9b2]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                3. PROMPT &amp; CUTOUT BLUEPRINT
              </button>
            </div>
          </div>

          {/* SubTab 1: Combat Sandbox */}
          {z3SubTab === 'sandbox' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-7 fantasy-panel rounded-xl p-5 space-y-4">
                <h3 className="font-display text-base font-bold tracking-wider text-orange-300 flex items-center gap-2">
                  <Flame className="w-4 h-4 text-orange-400" />
                  HOLD-TO-CHARGE COMBAT &amp; ROCK SPREAD TIERS
                </h3>
                <p className="text-xs text-[#d6c9b2] leading-relaxed">
                  <strong>Extract Z3</strong> pairs Terrabane LVL 6 with an interactive{' '}
                  <strong>Hold-to-Charge Channel</strong>: hold Left-Click directly on the card or the button below
                  to channel fiery rocks erupting from his right palm across 2s, 4s, and 6s tiers, then release to detonate!
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className="p-3 rounded-lg bg-[#140f0b] border border-amber-500/40 space-y-1">
                    <div className="text-[10px] font-display font-bold text-amber-300">
                      TIER 1 · 0–2s (BASE CAP)
                    </div>
                    <div className="font-display text-xs font-bold text-[#f5d28c]">
                      Small Rock Spread
                    </div>
                    <p className="text-[11px] text-[#b8aa93] leading-snug">
                      Starts with a <strong>2.0s hold cap</strong>. Rapid streams of small fiery rocks
                      spray from his palm into the target.
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#140f0b] border border-orange-500/50 space-y-1">
                    <div className="text-[10px] font-display font-bold text-orange-300">
                      TIER 2 · 2–4s (+1 UPGRADE)
                    </div>
                    <div className="font-display text-xs font-bold text-orange-200">
                      Upgraded Rock Fire
                    </div>
                    <p className="text-[11px] text-[#b8aa93] leading-snug">
                      Cast <strong>Upgrade Super Power</strong> to raise cap to{' '}
                      <strong>4.0s</strong>. Large boulders + blazing plasma rings + adjacent splash!
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-[#140f0b] border border-yellow-400/60 space-y-1">
                    <div className="text-[10px] font-display font-bold text-yellow-300">
                      TIER 3 · 4–6s (+2 UPGRADE)
                    </div>
                    <div className="font-display text-xs font-bold text-yellow-200">
                      Full Super Power!
                    </div>
                    <p className="text-[11px] text-[#b8aa93] leading-snug">
                      Second upgrade unlocks <strong>6.0s</strong>: massive meteoric super-charge detonating across all enemies!
                    </p>
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-[#120d09] border border-amber-500/35 space-y-2">
                  <div className="font-display text-xs font-bold text-amber-200 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    REGENERATED FULL-BODY MODEL ACTIVE
                  </div>
                  <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                    The upright armored Hero now loads from the dedicated full-body asset with{' '}
                    <strong>both curved obsidian horns intact</strong>, full flame crown,{' '}
                    <strong>both arms and hands intact</strong> (clenched left fist in guard, open casting right palm),
                    twin unclipped magma wings, and boots. Edge-flood cutout on #000000 pure black ensures zero dark photo box!
                  </p>
                </div>
              </div>

              {/* Interactive Extract Z3 Sandbox */}
              <div className="lg:col-span-5 fantasy-panel rounded-xl p-5 space-y-4 border border-orange-500/45">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold tracking-wider text-orange-300 text-xs flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-400" />
                    INTERACTIVE EXTRACT Z3 SANDBOX
                  </span>
                  <span className="text-[10px] font-mono-nums font-bold px-2 py-0.5 rounded bg-orange-950/70 border border-orange-400/40 text-amber-200">
                    CAP: {(z3CapMs / 1000).toFixed(0)}s / 6s
                  </span>
                </div>

                {/* Card Location ON / OFF Controls for Extract Z3 */}
                <div
                  data-testid="z3-sandbox-location-controls"
                  className="rounded-lg border border-amber-400/50 bg-[#17120d] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-display text-[10.5px] font-bold tracking-wider text-[#f3cf88]">
                        CARD LOCATION ({tutorialShowLocation ? 'ON · CHARACTER + LOCATION' : 'OFF · CHARACTER ONLY'})
                      </div>
                      <p className="text-[9.5px] text-[#b4a48a] leading-snug">
                        Disable or enable the volcanic location backdrop inside the static card frame during Extract Z3 breakouts.
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={tutorialShowLocation}
                      aria-label="Enable or disable card location backdrop for Extract Z3"
                      data-testid="z3-tutorial-location-switch"
                      onClick={() => {
                        soundEngine.playClick();
                        setTutorialShowLocation((v) => !v);
                      }}
                      className={`relative w-10 h-5 rounded-full transition-colors cursor-pointer border shrink-0 ${
                        tutorialShowLocation
                          ? 'bg-[#c58932] border-amber-200/80'
                          : 'bg-[#2a231c] border-[#5a4733]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-3.5 h-3.5 rounded-full bg-white shadow transition-transform ${
                          tutorialShowLocation ? 'left-[21px]' : 'left-0.5 opacity-70'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="z3-location-off-btn"
                      aria-pressed={!tutorialShowLocation}
                      onClick={() => {
                        soundEngine.playClick();
                        setTutorialShowLocation(false);
                      }}
                      className={`px-2 py-1.5 rounded-md border text-left cursor-pointer transition-all ${
                        !tutorialShowLocation
                          ? 'border-amber-400 bg-[#362615] text-amber-100'
                          : 'border-[#4b3b29] bg-[#14100d] text-[#b4a48a] hover:border-amber-400/50'
                      }`}
                    >
                      <div className="font-display text-[9.5px] font-bold tracking-wider">
                        LOCATION OFF
                      </div>
                      <div className="text-[8.5px] opacity-80">Character Only (Empty Frame)</div>
                    </button>
                    <button
                      type="button"
                      data-testid="z3-location-on-btn"
                      aria-pressed={tutorialShowLocation}
                      onClick={() => {
                        soundEngine.playClick();
                        setTutorialShowLocation(true);
                      }}
                      className={`px-2 py-1.5 rounded-md border text-left cursor-pointer transition-all flex items-center gap-2 ${
                        tutorialShowLocation
                          ? 'border-amber-400 bg-[#362615] text-amber-100'
                          : 'border-[#4b3b29] bg-[#14100d] text-[#b4a48a] hover:border-amber-400/50'
                      }`}
                    >
                      <img
                        src={
                          z3ShowcaseChar === 'glaciermaw'
                            ? GLACIERMAW_LVL6_LOCATION_BG_URL
                            : z3ShowcaseChar === 'blightfang'
                              ? BLIGHTFANG_LVL6_LOCATION_BG_URL
                              : z3ShowcaseChar === 'malakor'
                                ? MALAKOR_LVL6_LOCATION_BG_URL
                                : TERRABANE_LVL4_LOCATION_BG_URL
                        }
                        alt=""
                        className="w-6 h-8 rounded object-cover border border-amber-400/40 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-display text-[9.5px] font-bold tracking-wider">
                          LOCATION ON
                        </div>
                        <div className="text-[8.5px] opacity-80 truncate">Character + Location</div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Enemy Target Anchor + Terrabane LVL 6 Caster Card */}
                <div className="relative rounded-xl bg-[#090b10] border-2 border-[#5a422a] p-4 flex flex-col items-center gap-4">
                  <div className="w-full flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setZ3PreviewStrike((v) => !v);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[10px] font-display font-bold tracking-wider cursor-pointer transition-all flex items-center gap-1.5 ${
                        z3PreviewStrike
                          ? 'border-amber-300 bg-amber-500/25 text-amber-100'
                          : 'border-[#5a422a] bg-[#140e0a] text-[#d6c9b2] hover:border-amber-400/60'
                      }`}
                    >
                      <Eye className="w-3 h-3 text-amber-300" />
                      {z3PreviewStrike ? 'Stop Frame Breakout' : 'Preview Location Frame'}
                    </button>
                    <div
                      ref={z3TargetRef}
                      className="px-3 py-1.5 rounded-lg border border-rose-500/50 bg-rose-950/40 text-[10px] font-display font-bold tracking-wider text-rose-200 flex items-center gap-1.5"
                    >
                      <Sword className="w-3.5 h-3.5 text-rose-400" />
                      ENEMY TARGET ZONE
                    </div>
                  </div>

                  <div
                    ref={z3CasterRef}
                    onPointerDown={startZ3Charge}
                    className="relative z-10 w-[176px] h-[242px] flex items-center justify-center cursor-pointer group"
                    title="Click and hold directly on card to channel Super Power"
                  >
                    {z3PreviewCard && (
                      <BattleCardTile
                        card={z3PreviewCard}
                        cachedArtMap={cachedArtMap}
                        variant="board"
                        cardScale={1.18}
                        currentHealth={z3PreviewCard.health}
                        maxHealth={z3PreviewCard.health}
                        attackSequenceActive={z3PreviewStrike}
                        attackSequenceLoop={z3PreviewStrike}
                        superPowerBreakoutActive={z3HoldActive || z3Launching}
                      />
                    )}
                  </div>
                  <div className="text-[10px] font-display font-bold text-amber-300/80 -mt-2">
                    CLICK &amp; HOLD CARD (OR BUTTON BELOW)
                  </div>
                </div>

                {/* Upgrade + Hold-to-Charge Controls */}
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        setZ3CapMs((prev) =>
                          prev >= MAX_SUPER_POWER_CAP_MS ? MIN_SUPER_POWER_CAP_MS : prev + SUPER_POWER_STEP_MS
                        );
                      }}
                      className="px-3 py-2 rounded-lg font-display text-[11px] font-bold tracking-wider cursor-pointer border border-amber-400/60 bg-[#23160c] text-amber-200 hover:bg-[#2f1d10] flex items-center justify-center gap-1.5"
                    >
                      {z3CapMs >= MAX_SUPER_POWER_CAP_MS ? (
                        <>
                          <RotateCcw className="w-3.5 h-3.5 text-amber-300" /> Reset Cap to 2s
                        </>
                      ) : (
                        <>
                          <Zap className="w-3.5 h-3.5 text-yellow-300" /> Upgrade Super Power (+2s)
                        </>
                      )}
                    </button>
                    <div className="px-3 py-2 rounded-lg border border-[#4a3622] bg-[#120d09] flex items-center justify-center text-[10.5px] font-display font-bold text-[#d6c9b2]">
                      {z3CapMs === 2000
                        ? 'Tier 1 Max (2s)'
                        : z3CapMs === 4000
                          ? 'Tier 2 Unlocked (4s)'
                          : 'Full Tier 3 (6s)'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onPointerDown={startZ3Charge}
                    className="w-full py-3 px-4 rounded-xl font-display text-xs font-extrabold tracking-wider uppercase cursor-pointer select-none border-2 border-amber-300/80 bg-gradient-to-r from-orange-700 via-amber-600 to-orange-700 text-amber-50 shadow-[0_0_24px_rgba(249,115,22,0.5)] hover:brightness-110 active:scale-[0.99]"
                  >
                    Hold Left-Click · Charge Super Power (Up to {(z3CapMs / 1000).toFixed(0)}s)
                  </button>

                  <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => launchSpecificTier(2000)}
                      className="px-2 py-1.5 rounded-lg text-[10px] font-display font-bold border border-amber-500/50 bg-[#22150a] text-amber-200 hover:bg-[#341e0d] cursor-pointer"
                    >
                      Quick 2s (T1)
                    </button>
                    <button
                      type="button"
                      disabled={z3CapMs < 4000}
                      onClick={() => launchSpecificTier(4000)}
                      className="px-2 py-1.5 rounded-lg text-[10px] font-display font-bold border border-orange-500/50 bg-[#22150a] text-orange-200 hover:bg-[#341e0d] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Quick 4s (T2)
                    </button>
                    <button
                      type="button"
                      disabled={z3CapMs < 6000}
                      onClick={() => launchSpecificTier(6000)}
                      className="px-2 py-1.5 rounded-lg text-[10px] font-display font-bold border border-yellow-500/50 bg-[#22150a] text-yellow-200 hover:bg-[#341e0d] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      Quick 6s (T3)
                    </button>
                  </div>

                  {z3LastStrikeSummary && (
                    <div className="p-2 rounded-lg bg-emerald-950/50 border border-emerald-500/40 text-center text-[11px] font-display font-bold text-emerald-300">
                      {z3LastStrikeSummary}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* SubTab 2: Model & Cutout Inspector */}
          {z3SubTab === 'inspector' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 fantasy-panel rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold tracking-wider text-[#f5cf87] flex items-center gap-2">
                    <Eye className="w-4 h-4 text-amber-300" />
                    FULL-BODY MODEL &amp; CUTOUT INSPECTOR
                  </h3>
                  <span className="text-[10px] font-display font-bold px-2 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-300">
                    1024&times;1024 LOSSLESS
                  </span>
                </div>

                <p className="text-xs text-[#d6c9b2] leading-relaxed">
                  Inspect the dedicated full-body Terrabane LVL 6 Extract Z3 Hero asset on different backgrounds.
                  Notice how both curved helmet horns, both arms and hands, flame wings, and boots remain 100% complete
                  without any black-box clipping or missing limbs.
                </p>

                {/* Background Switcher */}
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-display font-bold text-amber-300">
                    INSPECT CUTOUT ON BACKGROUND:
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'checkerboard' as const, label: 'Checkerboard (Alpha)' },
                      { id: 'pure-black' as const, label: 'Pure Black (#000000)' },
                      { id: 'battlefield' as const, label: 'Volcanic Cavern' },
                    ].map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setZ3CutoutBg(b.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-display font-bold tracking-wider cursor-pointer border transition-all ${
                          z3CutoutBg === b.id
                            ? 'bg-[#3b2312] border-amber-400 text-amber-100'
                            : 'bg-[#140e0a] border-[#443120] text-[#a9987e] hover:text-[#d6c9b2]'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 6 Anatomical Verification Badges */}
                <div className="space-y-2 pt-1">
                  <div className="text-[10.5px] font-display font-bold text-amber-300">
                    VERIFIED ANATOMICAL INTEGRITY:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-[#0e1610] space-y-0.5">
                      <div className="font-display font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Both Curved Horns
                      </div>
                      <p className="text-[10px] text-[#cde3ce]">
                        Twin curved obsidian horns rise symmetrically from his helm with zero tip clipping.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-[#0e1610] space-y-0.5">
                      <div className="font-display font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Apex Crown &amp; Stones
                      </div>
                      <p className="text-[10px] text-[#cde3ce]">
                        Blazing magma flame crown + 7 orbiting volcanic boulders levitate overhead.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-[#0e1610] space-y-0.5">
                      <div className="font-display font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Clenched Left Fist
                      </div>
                      <p className="text-[10px] text-[#cde3ce]">
                        Viewer-left arm has full spiked pauldron, bicep, and complete clenched gauntlet fist.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-[#0e1610] space-y-0.5">
                      <div className="font-display font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Outstretched Casting Palm
                      </div>
                      <p className="text-[10px] text-[#cde3ce]">
                        Viewer-right arm extends outward with glowing palm at (827, 396) directing rock fire.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-[#0e1610] space-y-0.5">
                      <div className="font-display font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Twin Magma Wings
                      </div>
                      <p className="text-[10px] text-[#cde3ce]">
                        Massive feathered flame wings spread outward without hitting canvas edges.
                      </p>
                    </div>
                    <div className="p-2.5 rounded-lg border border-emerald-500/35 bg-[#0e1610] space-y-0.5">
                      <div className="font-display font-bold text-emerald-300 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Zero Dark Photo Box
                      </div>
                      <p className="text-[10px] text-[#cde3ce]">
                        Pure #000000 boundary flood-fill dissolves background smoothly into air.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Inspector Preview Canvas */}
              <div className="lg:col-span-6 fantasy-panel rounded-xl p-5 flex flex-col items-center space-y-3 border border-amber-500/40">
                <div className="flex items-center justify-between w-full">
                  <span className="font-display text-xs font-bold tracking-wider text-amber-200">
                    HERO SPRITE PREVIEW ({z3CutoutBg.toUpperCase()})
                  </span>
                  <span className="text-[10px] font-mono-nums text-amber-300">
                    {z3ShowcaseChar === 'glaciermaw'
                      ? 'UNCLIPPED WINGS · MOUTH: (60.6%, 36.5%)'
                      : z3ShowcaseChar === 'blightfang'
                        ? 'PRE-CUT RGBA · PALM: (82.1%, 40.9%)'
                        : z3ShowcaseChar === 'malakor'
                          ? 'PRE-CUT RGBA · PALM: (72.5%, 34.5%)'
                          : 'PALM: (827, 396) · CHEST: (518, 413)'}
                  </span>
                </div>

                <div
                  className={`relative w-full max-w-[380px] aspect-square rounded-xl overflow-hidden border-2 border-[#5a422a] shadow-[0_16px_36px_rgba(0,0,0,0.85)] flex items-center justify-center ${
                    z3CutoutBg === 'checkerboard'
                      ? 'bg-[linear-gradient(45deg,#241c16_25%,transparent_25%),linear-gradient(-45deg,#241c16_25%,transparent_25%),linear-gradient(45deg,transparent_75%,#241c16_75%),linear-gradient(-45deg,transparent_75%,#241c16_75%)] bg-[size:24px_24px] bg-[#120d09]'
                      : z3CutoutBg === 'pure-black'
                        ? 'bg-[#000000]'
                        : 'bg-cover bg-center'
                  }`}
                  style={
                    z3CutoutBg === 'battlefield'
                      ? {
                          backgroundImage: `url('${
                            z3ShowcaseChar === 'glaciermaw'
                              ? GLACIERMAW_LVL6_LOCATION_BG_URL
                              : z3ShowcaseChar === 'blightfang'
                                ? BLIGHTFANG_LVL6_LOCATION_BG_URL
                                : z3ShowcaseChar === 'malakor'
                                  ? MALAKOR_LVL6_LOCATION_BG_URL
                                  : '/src/assets/images/battle_cavern_bg_1796799135508.jpg'
                          }')`,
                        }
                      : undefined
                  }
                >
                  <img
                    src={
                      z3ShowcaseChar === 'glaciermaw'
                        ? GLACIERMAW_LVL6_Z3_HERO_URL
                        : z3ShowcaseChar === 'blightfang'
                          ? BLIGHTFANG_LVL6_Z3_HERO_URL
                          : z3ShowcaseChar === 'malakor'
                            ? MALAKOR_LVL6_Z3_HERO_URL
                            : EXTRACT_Z3_HERO_URL
                    }
                    alt={
                      z3ShowcaseChar === 'glaciermaw'
                        ? 'Glaciermaw Level 6 Extract Z3 Full Hero'
                        : z3ShowcaseChar === 'blightfang'
                          ? 'Blightfang Level 6 Extract Z3 Full Hero'
                          : z3ShowcaseChar === 'malakor'
                            ? 'Malakor Level 6 Extract Z3 Full Hero'
                            : 'Terrabane Level 6 Extract Z3 Full Hero'
                    }
                    className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_0_24px_rgba(249,115,22,0.4)]"
                  />
                  {/* Visual Emission Origin Ring (Palm or Mouth) */}
                  <div
                    className="absolute w-8 h-8 rounded-full border-2 border-amber-300 animate-ping pointer-events-none"
                    style={{
                      left:
                        z3ShowcaseChar === 'glaciermaw'
                          ? '60.6%'
                          : z3ShowcaseChar === 'blightfang'
                            ? '82.1%'
                            : z3ShowcaseChar === 'malakor'
                              ? '72.5%'
                              : '80.7%',
                      top:
                        z3ShowcaseChar === 'glaciermaw'
                          ? '36.5%'
                          : z3ShowcaseChar === 'blightfang'
                            ? '40.9%'
                            : z3ShowcaseChar === 'malakor'
                              ? '34.5%'
                              : '38.6%',
                      transform: 'translate(-50%, -50%)',
                    }}
                  />
                  <div
                    className="absolute px-1.5 py-0.5 rounded bg-black/80 border border-amber-400/70 text-[9px] font-mono-nums font-bold text-amber-200 pointer-events-none"
                    style={{
                      left:
                        z3ShowcaseChar === 'glaciermaw'
                          ? '60.6%'
                          : z3ShowcaseChar === 'blightfang'
                            ? '82.1%'
                            : z3ShowcaseChar === 'malakor'
                              ? '72.5%'
                              : '80.7%',
                      top:
                        z3ShowcaseChar === 'glaciermaw'
                          ? '30%'
                          : z3ShowcaseChar === 'blightfang'
                            ? '34%'
                            : z3ShowcaseChar === 'malakor'
                              ? '28%'
                              : '32%',
                      transform: 'translate(-50%, -50%)',
                    }}
                  >
                    {z3ShowcaseChar === 'glaciermaw'
                      ? 'MOUTH LOCK (60.6%, 36.5%)'
                      : z3ShowcaseChar === 'blightfang'
                        ? 'PALM LOCK (82.1%, 40.9%)'
                        : z3ShowcaseChar === 'malakor'
                          ? 'PALM LOCK (72.5%, 34.5%)'
                          : 'PALM (827, 396)'}
                  </div>
                </div>

                <p className="text-center text-[11px] text-[#b8aa93] leading-relaxed">
                  Both horns, crown, wings, clenched fist, and casting palm are 100% preserved.
                  In battle and in the sandbox, fiery boulders emanate directly from the highlighted palm!
                </p>
              </div>
            </div>
          )}

          {/* SubTab 3: Blueprint & Prompt Rules */}
          {z3SubTab === 'blueprint' && (
            <div className="space-y-4">
              <div className="fantasy-panel rounded-xl p-5 space-y-4 border border-emerald-500/40">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold tracking-wider text-emerald-300 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    THE 3 GOLDEN RULES FOR FLAWLESS EXTRACT Z3 CUTOUTS
                  </h3>
                  <span className="text-[10px] font-display font-bold px-2.5 py-0.5 rounded bg-emerald-950/80 border border-emerald-500/40 text-emerald-200">
                    ZERO MISSING PARTS &middot; BULLETPROOF
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-lg border border-[#503b27] bg-[#140e0a] space-y-1.5">
                    <div className="font-display text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px]">1</span>
                      SOLID #000000 CANVAS
                    </div>
                    <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                      Always require <strong>solid pitch-black (#000000)</strong> with zero gradient, fog, or floor shadows.
                      Boundary flood-fill only carves pixels starting from the image edges, leaving interior dark obsidian armor 100% solid.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-[#503b27] bg-[#140e0a] space-y-1.5">
                    <div className="font-display text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px]">2</span>
                      &gt;= 15% SAFE MARGINS
                    </div>
                    <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                      Always prompt for <strong>centered full-body with generous empty margin on all four sides</strong>.
                      This guarantees horn tips, floating crown stones, wing tips, and outstretched fingertips never collide with canvas borders.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-lg border border-[#503b27] bg-[#140e0a] space-y-1.5">
                    <div className="font-display text-xs font-bold text-amber-300 flex items-center gap-1.5">
                      <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px]">3</span>
                      EXPLICIT TWO-HAND ANATOMY
                    </div>
                    <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                      Explicitly define both arms: <strong>left hand clenched gauntlet fist in guard; right arm extended with open palm to cast</strong>.
                      Explicit prompting prevents the AI from generating severed arms or extra disembodied hands.
                    </p>
                  </div>
                </div>
              </div>

              {/* Copyable Master Prompt Box */}
              <div className="fantasy-panel rounded-xl p-5 space-y-3 border border-amber-500/40 bg-[#150f0b]">
                <div className="flex items-center justify-between gap-3">
                  <div className="font-display text-xs font-bold tracking-wider text-amber-200 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-orange-400" />
                    EXTRACT Z3 MASTER PROMPT TEMPLATE (PROVEN WORKING)
                  </div>
                  <button
                    type="button"
                    onClick={copyZ3Prompt}
                    className="btn-bronze-gold px-3 py-1.5 rounded-lg text-xs font-display font-bold tracking-wider flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    {copiedZ3Prompt ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-300" /> COPIED!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> COPY PROMPT
                      </>
                    )}
                  </button>
                </div>

                <div className="p-3 rounded-lg bg-black/60 border border-[#4a3622] font-mono text-[11px] text-[#f3ead8] leading-relaxed select-all overflow-x-auto">
                  Full-body AAA dark fantasy character sprite of Terrabane Level 6 (Caldera Apex), matching the exact obsidian volcanic armor, curved helmet horns, blazing fire crown, glowing magma chest fissure, spiked obsidian shoulder pauldrons, twin fiery magma wings, and orbiting boulders. Full body from head horns down to both armored boots, completely centered with generous empty margin against solid #000000 pure black. Both arms and hands completely intact and uncropped: left arm held in a ready stance with clenched armored gauntlet; right arm extended outward to the right with open five-fingered hand and glowing molten palm facing right. Solid #000000 background, zero smoke haze, zero floor shadow.
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===== 2. THREE CHANNELS (reference) ===== */}
      {activeSection === 'attack-sequences' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 fantasy-panel rounded-xl p-5 space-y-4">
            <h3 className="font-display text-base font-bold tracking-wider text-[#f5cf87] flex items-center gap-2">
              <Video className="w-4 h-4 text-orange-400" />
              THREE ACTION CHANNELS — WHERE TO CHOOSE &amp; PLAY THEM
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="p-3 rounded bg-[#100d0a] border border-[#4a3622]">
                <span className="font-bold text-emerald-200">Summon-to-Field (Z)</span>
                <p className="mt-1 text-[#e0d3be] leading-snug">
                  Field arrival animation (Terrabane Earth Vortex &amp; Malakor Caldera Rift).
                  Matches the battlefield frame 1:1.
                </p>
              </div>
              <div className="p-3 rounded bg-[#100d0a] border border-[#4a3622]">
                <span className="font-bold text-sky-200">Ability Activation</span>
                <p className="mt-1 text-[#e0d3be] leading-snug">
                  Wheel-slot cast (Terrabane Slot 2 Draw 1 Card). Scroll the wheel over a field
                  card to highlight, then click to trigger.
                </p>
              </div>
              <div className="p-3 rounded bg-[#100d0a] border border-[#4a3622]">
                <span className="font-bold text-orange-200">Combat Strike (Z)</span>
                <p className="mt-1 text-[#e0d3be] leading-snug">
                  Basic attack animation with 3D frame breakout (Terrabane Hammer Slam &amp; Malakor Twin Maul).
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-emerald-500/45 bg-[#0d1710] p-3.5 space-y-2">
              <div className="font-display text-xs font-bold text-emerald-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
                Terrabane LVL 1 — Sheet XXV Breakout Strike
              </div>
              <p className="text-[11px] text-[#d6e8d8] leading-relaxed">
                The card <strong>frame never changes</strong>: only the character moves. He raises
                the hammer, swings out <strong>outside the frame in 3D toward you</strong>, slams,
                shockwaves — then settles back inside the card.
              </p>
            </div>

            <div className="rounded-lg border border-cyan-500/45 bg-[#0c151a] p-3.5 space-y-2">
              <div className="font-display text-xs font-bold text-cyan-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Sword className="w-3.5 h-3.5 text-cyan-300" />
                Terrabane LVL 3 &amp; LVL 4 — Extract Z1 (Character Only) &amp; Extract Z2 (Character + Location)
              </div>
              <p className="text-[11px] text-[#cde3ec] leading-relaxed">
                Both <strong>Extract Z1</strong> and <strong>Extract Z2</strong> permanently lock the
                card tile <strong>100% static</strong> while the character leaps far outside the frame.
                <strong>Card Location starts toggled ON by default across ALL cards</strong> (Rule #9), showing
                each card&apos;s character-removed portrait location inside the static frame, with the
                Action Studio toggle available to switch to <strong>Character Only (OFF)</strong> anytime.
              </p>
            </div>

            <div className="rounded-lg border border-amber-500/40 bg-[#171008] p-3.5 space-y-2">
              <div className="font-display text-xs font-bold text-amber-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                Terrabane Strike Progression (Z · Z1 · Z2 · Z3) &amp; Abilities
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {[
                  {
                    badge: 'LVL 2 · EXTRACT Z',
                    spec: cardAttackSequenceSpec('terrabane-hammer-strike'),
                  },
                  {
                    badge: 'LVL 3 · EXTRACT Z1 (STATIC)',
                    spec: cardAttackSequenceSpec(TERRABANE_EXTRACT_Z1_ID),
                  },
                  {
                    badge: 'LVL 4 & 6 · EXTRACT Z2 (LOCATION)',
                    spec: cardAttackSequenceSpec(TERRABANE_EXTRACT_Z2_ID),
                  },
                  {
                    badge: 'LVL 6 · EXTRACT Z3 SUPER POWER',
                    spec: {
                      id: 'terrabane-z3-super-power',
                      label: 'SUPER POWER (HOLD 2s→4s→6s)',
                      subtitle: 'Hold-to-charge rock barrage + Upgrade +2s',
                      durationMs: 6000,
                    },
                  },
                  {
                    badge: 'DRAW CARD · EXTRACT Z',
                    spec: cardAbilitySequenceSpec('terrabane-ability-draw'),
                  },
                ].map(({ badge, spec }) => (
                  <div key={spec.id} className="p-2.5 rounded-lg border border-[#4a3723] bg-[#100d0a]">
                    <div className="text-[10px] font-display font-bold text-amber-400">
                      {badge}
                    </div>
                    <div className="font-display text-[11px] font-bold text-[#f5d28c] mt-0.5">
                      {spec.label}
                    </div>
                    <p className="text-[10px] text-[#a9987e] leading-snug mt-0.5">
                      {spec.subtitle} · {spec.durationMs}ms
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-6">
            <span className="font-display font-bold tracking-wider text-amber-300 text-xs mb-3 flex items-center gap-1.5 self-start">
              <Flame className="w-3.5 h-3.5 text-orange-400" /> REFERENCE DEMO · EXTRACT Z2 (LVL 4)
            </span>
            <div className="relative w-full aspect-[3/4] max-w-[280px] rounded-xl overflow-visible flex items-center justify-center bg-[#090b10] border-2 border-[#5a422a] shadow-[0_16px_36px_rgba(0,0,0,0.85)] p-4">
              <div className="relative z-10 w-[184px] h-[256px] flex items-center justify-center">
                {z2PreviewCard ? (
                  <BattleCardTile
                    card={{
                      ...z2PreviewCard,
                      attackBreakoutShowLocation: true,
                    }}
                    cachedArtMap={cachedArtMap}
                    variant="board"
                    cardScale={1.25}
                    currentHealth={z2PreviewCard.health}
                    maxHealth={z2PreviewCard.health}
                    attackSequenceActive
                    attackSequenceLoop
                  />
                ) : (
                  <CardAttackSequenceOverlay
                    mode="attack"
                    sequenceId={TERRABANE_EXTRACT_Z2_ID}
                    loop
                    speed={1}
                    smoothness={75}
                  />
                )}
              </div>
            </div>
            <p className="mt-2 text-center text-[11px] text-[#b8aa93]">
              Terrabane LVL 4 · Extract Z2 (Static Card + Volcanic Location &amp; Extended Breakout)
            </p>
          </div>
        </div>
      )}

      {/* ===== 3. 6 Battlefield VFX layers (reference) ===== */}
      {activeSection === 'battlefield-vfx' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 fantasy-panel rounded-xl p-5 space-y-3">
            <h3 className="font-display text-base font-bold tracking-wider text-[#f5cf87] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              THE 6 EXTRACT Y BATTLEFIELD LAYERS
            </h3>
            <p className="text-xs text-[#a9987e] leading-relaxed">
              Each panel is a reusable battlefield layer. In the Abilities tab you tune the matching
              channel (Step 5) and watch it on the field preview (Step 6).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EXTRACT_Y_CATEGORIES.map((cat) => {
                const isSelected = selectedVfxCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      setSelectedVfxCategory(cat.id);
                    }}
                    className={`p-3 rounded-lg border text-left cursor-pointer transition-all flex flex-col gap-1 ${
                      isSelected
                        ? 'border-amber-400 bg-[#2b1c10] shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                        : 'border-[#4a3723] bg-[#15120f] hover:border-amber-400/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-display font-bold tracking-wider text-amber-400">
                        PANEL {cat.panelNumber}
                      </span>
                      <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-black/40 border border-amber-500/30 text-amber-200">
                        {cat.badgeLabel}
                      </span>
                    </div>
                    <div className="font-display text-xs font-bold text-[#f5d28c]">{cat.title}</div>
                    <p className="text-[11px] text-[#a9987e] leading-snug">{cat.summary}</p>
                    <ul className="space-y-0.5 mt-1">
                      {cat.extractedComponents.map((comp) => (
                        <li key={comp} className="flex items-center gap-1.5 text-[10.5px] text-[#d6c9b2]">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
                          <span>{comp}</span>
                        </li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-6">
            <span className="font-display font-bold tracking-wider text-amber-300 text-xs mb-3 flex items-center gap-1.5 self-start">
              <Sparkles className="w-3.5 h-3.5" /> REFERENCE DEMO · {activeVfxCategory.title.toUpperCase()}
            </span>
            <div className="relative w-full aspect-[3/4] max-w-[280px] rounded-xl overflow-visible flex items-center justify-center bg-[#090b10] border-2 border-[#5a422a] shadow-[0_16px_36px_rgba(0,0,0,0.85)] p-4">
              {terrabaneCard && (
                <div className="relative z-10 transform scale-90 w-full flex items-center justify-center">
                  <GameCard card={terrabaneCard} cachedArtMap={cachedArtMap} socketLayout="none" compact />
                  {selectedVfxCategory === 'summoning-effect' && (
                    <SummoningVfxOverlay primaryColor="#f97316" secondaryColor="#fde047" mode="loop" />
                  )}
                  {selectedVfxCategory === 'ability-trigger-effect' && (
                    <AbilityTriggerVfxOverlay primaryColor="#f59e0b" secondaryColor="#38bdf8" mode="loop" />
                  )}
                  {selectedVfxCategory === 'death-effect' && (
                    <DeathEffectVfxOverlay primaryColor="#a855f7" secondaryColor="#ec4899" mode="loop" />
                  )}
                  {selectedVfxCategory === 'touched-by-effect' && (
                    <TouchedByEffectVfxOverlay primaryColor="#3b82f6" secondaryColor="#06b6d4" mode="loop" />
                  )}
                  {selectedVfxCategory === 'scroll-wheel-interaction' && (
                    <ScrollWheelInteractionVfxOverlay primaryColor="#8b5cf6" secondaryColor="#c084fc" mode="loop" />
                  )}
                  {selectedVfxCategory === 'effect-impact' && (
                    <EffectImpactVfxOverlay primaryColor="#ef4444" secondaryColor="#f97316" mode="loop" />
                  )}
                </div>
              )}
            </div>
            <p className="mt-2 text-center text-[11px] text-[#b8aa93] leading-relaxed">
              {activeVfxCategory.summary}
            </p>
          </div>
        </div>
      )}

      {/* ===== 4. Movie Studio builder (how-to) ===== */}
      {activeSection === 'movie-studio' && (
        <div className="fantasy-panel rounded-xl p-5 space-y-4">
          <h3 className="font-display text-base font-bold tracking-wider text-[#f5cf87] flex items-center gap-2">
            <Film className="w-4 h-4 text-sky-400" />
            MOVIE STUDIO — THE WEBP BUILDER YOU CAN ALWAYS USE
          </h3>
          <p className="text-xs text-[#d6c9b2] leading-relaxed">
            The builder is the <strong>first surface</strong> in the Movie tab. It stacks cleanly
            on a laptop and the preview stays pinned while you tweak.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { num: 1, title: 'Slice the sheet', body: 'Add a sheet image or pick a preset, set grid (2×3 / 6×1), HD frame size up to 512px, trims and auto-crop bounds.' },
              { num: 2, title: 'Cut out the background', body: 'Edge-flood black/white removal with feathering keeps armor and weapons intact and kills boxy artifacts.' },
              { num: 3, title: 'Play & export', body: 'Preview on the 60fps canvas (smoothstep blending), then export Animated WebP, a WebP strip, or WebM.' },
              { num: 4, title: 'Install on a card', body: 'Choose card + role (Strike / Summon / Ability), tune speed/smoothness/box, and equip. It then plays in the Abilities field preview and in battle.' },
            ].map((step) => (
              <div key={step.num} className="p-3 rounded-lg border border-[#4a3622] bg-[#15120f]">
                <div className="font-display text-xs font-bold text-amber-300">{step.num}. {step.title}</div>
                <p className="text-[11px] text-[#cbb89a] leading-relaxed mt-1">{step.body}</p>
              </div>
            ))}
          </div>
          {onNavigateToArtForge && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNavigateToArtForge('movie');
              }}
              className="btn-bronze-gold px-4 py-2 rounded-lg font-display text-xs font-bold tracking-wider flex items-center gap-1.5 cursor-pointer"
            >
              Launch Movie Studio <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* ===== 5. LVL 2 Fury + WebGL2 morph (reference) ===== */}
      {activeSection === 'next-gen-upgrades' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 fantasy-panel rounded-xl p-5 flex flex-col items-center">
            <h3 className="font-display text-sm font-bold tracking-wider text-sky-300 flex items-center gap-2 self-start mb-3">
              <Layers className="w-4 h-4 text-amber-300" />
              HOLLOW-CENTER WEBGL2 + WEBP MORPH (REFERENCE)
            </h3>
            <div className="relative w-full max-w-[270px] aspect-[3/4] rounded-xl bg-[#090b10] border border-[#5a422a] flex items-center justify-center overflow-visible p-4">
              {terrabaneLv2Card && (
                <div className="relative z-10 scale-90 w-full h-full flex items-center justify-center">
                  <GameCard card={terrabaneLv2Card} cachedArtMap={cachedArtMap} socketLayout="none" compact />
                  <TransformationWebGLOverlay loop durationMs={2200} primaryColor="#f59e0b" secondaryColor="#d97706" />
                </div>
              )}
            </div>
            <p className="mt-3 text-[11px] text-[#c8b99f] leading-relaxed text-center">
              Auto-looping reference of the LV1 → LVL 2 transformation: hollow-interior shader +
              perimeter sparks keep the portrait crisp.
            </p>
          </div>

          <div className="lg:col-span-7 fantasy-panel rounded-xl p-5 space-y-3 border border-rose-500/35">
            <h3 className="font-display text-sm font-bold tracking-wider text-rose-300 flex items-center gap-2">
              <Flame className="w-4 h-4 text-amber-300" />
              TERRABANE LVL 2 · SLOT 3 FURY (+20% ATK DEFAULT)
            </h3>
            <p className="text-xs text-[#d6c9b2] leading-relaxed">
              LVL 2 preserves Slot 1 Strike and Slot 2 Draw 1 Card, and unlocks{' '}
              <strong>Slot 3 Fury</strong> — a +20% attack surge by default (18 ATK → 22 ATK).
            </p>
          </div>
        </div>
      )}
      {/* Live Extract Z3 Super Power Hold Overlay triggered from Tutorial sandbox */}
      <SuperPowerHoldOverlay
        active={z3HoldActive}
        holdMs={z3HoldMs}
        unitCapMs={z3CapMs}
        effectiveMaxHoldMs={z3CapMs}
        launching={z3Launching}
        launchProgress={z3LaunchProgress}
        fromPos={z3Positions.fromPos}
        toPos={z3Positions.toPos}
        casterName={
          activeZ3Card?.name ??
          (z3ShowcaseChar === 'glaciermaw'
            ? 'GLACIERMAW LVL 6'
            : z3ShowcaseChar === 'blightfang'
              ? 'BLIGHTFANG LVL 6'
              : z3ShowcaseChar === 'malakor'
                ? 'MALAKOR LVL 6'
                : 'TERRABANE LVL 6')
        }
        baseDamage={
          z3ShowcaseChar === 'glaciermaw'
            ? 96
            : z3ShowcaseChar === 'blightfang'
              ? 90
              : z3ShowcaseChar === 'malakor'
                ? 95
                : 85
        }
        casterAttack={
          activeZ3Card?.attack ??
          (z3ShowcaseChar === 'glaciermaw'
            ? 88
            : z3ShowcaseChar === 'blightfang'
              ? 74
              : z3ShowcaseChar === 'malakor'
                ? 84
                : 62)
        }
        heroUrl={activeZ3HeroOverride?.url ?? null}
        heroCenterXPct={activeZ3HeroOverride?.centerXPct ?? null}
        heroHandXPct={activeZ3HeroOverride?.handXPct ?? null}
        heroHandYPct={activeZ3HeroOverride?.handYPct ?? null}
        introStripUrl={activeZ3HeroOverride?.introStripUrl ?? null}
        introFrameCount={activeZ3HeroOverride?.introFrameCount}
        introHoldFrameIndex={activeZ3HeroOverride?.introHoldFrameIndex}
        rocksStripUrl={activeZ3HeroOverride?.rocksStripUrl ?? null}
        rocksFrameCount={activeZ3HeroOverride?.rocksFrameCount}
        themeVariant={activeZ3HeroOverride?.themeVariant}
        chargeStyle={activeZ3HeroOverride?.chargeStyle}
      />
    </div>
  );
};
