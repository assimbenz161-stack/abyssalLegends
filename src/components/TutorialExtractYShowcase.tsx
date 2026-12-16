import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Film,
  Flame,
  HelpCircle,
  Layers,
  Monitor,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sword,
  Video,
  Zap,
} from 'lucide-react';
import type { CardData } from '../types/game';
import { EXTRACT_Y_CATEGORIES } from '../game/battlefieldVfxExtractY';
import { CardAttackSequenceOverlay } from './CardAttackSequenceOverlay';
import { SuperPowerHoldOverlay } from './SuperPowerHoldOverlay';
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
  MALAKOR_ATTACK_GIF_URL,
  MALAKOR_ATTACK_STAGES,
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
} from '../game/attackSequences';
import {
  loadPersistedTutorialShowcaseState,
  savePersistedTutorialShowcaseState,
} from '../game/uiStatePersistence';
import { BattleCardTile } from './BattleCardTile';
import { GameCard } from './GameCard';
import { soundEngine } from '../audio/soundEngine';

export type ExtractTutorialSection =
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

  // Interactive Extract Z3 hold-to-charge sandbox state
  const [z3CapMs, setZ3CapMs] = useState<number>(MAX_SUPER_POWER_CAP_MS);
  const [z3HoldActive, setZ3HoldActive] = useState(false);
  const [z3HoldMs, setZ3HoldMs] = useState(0);
  const [z3Launching, setZ3Launching] = useState(false);
  const [z3LaunchProgress, setZ3LaunchProgress] = useState(0);
  const [z3LastStrikeSummary, setZ3LastStrikeSummary] = useState<string | null>(null);
  const [z3SubTab, setZ3SubTab] = useState<'sandbox' | 'inspector' | 'blueprint'>('sandbox');
  const [z3CutoutBg, setZ3CutoutBg] = useState<'checkerboard' | 'pure-black' | 'battlefield'>('checkerboard');
  const [copiedZ3Prompt, setCopiedZ3Prompt] = useState(false);
  const [z3PreviewStrike, setZ3PreviewStrike] = useState(false);
  const [z3Positions, setZ3Positions] = useState<{
    fromPos: { x: number; y: number } | null;
    toPos: { x: number; y: number } | null;
  }>({ fromPos: null, toPos: null });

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
  const z3PreviewCard = useMemo<CardData | null>(
    () =>
      terrabaneLv6Card
        ? {
            ...terrabaneLv6Card,
            attackSequence: TERRABANE_EXTRACT_Z2_ID,
            attackBreakoutShowLocation: tutorialShowLocation,
          }
        : null,
    [terrabaneLv6Card, tutorialShowLocation]
  );

  const sectionTabs: { id: ExtractTutorialSection; label: string; icon: React.ReactNode }[] = [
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
                  Extract Z3 Evolution &middot; Terrabane LVL 6 Caldera Apex
                </div>
                <div className="text-sm font-display font-bold text-[#f5cf87]">
                  FULL-BODY MODEL, TRANSPARENT CUTOUT &amp; SUPER POWER COMBAT
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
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
                        src={TERRABANE_LVL4_LOCATION_BG_URL}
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
                    PALM: (827, 396) &middot; CHEST: (518, 413)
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
                      ? { backgroundImage: "url('/src/assets/images/battle_cavern_bg_1796799135508.jpg')" }
                      : undefined
                  }
                >
                  <img
                    src={EXTRACT_Z3_HERO_URL}
                    alt="Terrabane Level 6 Extract Z3 Full Hero"
                    className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_0_24px_rgba(249,115,22,0.4)]"
                  />
                  {/* Visual Hand Indicator Ring */}
                  <div
                    className="absolute w-8 h-8 rounded-full border-2 border-amber-300 animate-ping pointer-events-none"
                    style={{ left: '80.7%', top: '38.6%', transform: 'translate(-50%, -50%)' }}
                  />
                  <div
                    className="absolute px-1.5 py-0.5 rounded bg-black/80 border border-amber-400/70 text-[9px] font-mono-nums font-bold text-amber-200 pointer-events-none"
                    style={{ left: '80.7%', top: '32%', transform: 'translate(-50%, -50%)' }}
                  >
                    PALM (827, 396)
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
                Both <strong>Extract Z1</strong> (Terrabane LVL 3) and <strong>Extract Z2</strong> (Terrabane
                LVL 4) permanently lock the card tile <strong>100% static</strong> while the character leaps
                far outside the frame. Use the <strong>Location ON/OFF</strong> option in Action Studio to
                show either <strong>Character Only</strong> (Z1 default) or <strong>Character + Location</strong>{' '}
                (Z2 default).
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
              {EXTRACT_Y_CATEGORIES.map((cat) => (
                <div
                  key={cat.id}
                  className="p-3 rounded-lg border border-[#4a3723] bg-[#15120f] flex flex-col gap-1"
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
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-6">
            <span className="font-display font-bold tracking-wider text-amber-300 text-xs mb-3 flex items-center gap-1.5 self-start">
              <Sparkles className="w-3.5 h-3.5" /> REFERENCE DEMO · SUMMONING LAYER
            </span>
            <div className="relative w-full aspect-[3/4] max-w-[280px] rounded-xl overflow-visible flex items-center justify-center bg-[#090b10] border-2 border-[#5a422a] shadow-[0_16px_36px_rgba(0,0,0,0.85)] p-4">
              {terrabaneCard && (
                <div className="relative z-10 transform scale-90">
                  <GameCard card={terrabaneCard} cachedArtMap={cachedArtMap} socketLayout="none" compact />
                </div>
              )}
            </div>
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
                <div className="relative z-10 scale-90">
                  <GameCard card={terrabaneLv2Card} cachedArtMap={cachedArtMap} socketLayout="none" compact />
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
        casterName={terrabaneLv6Card?.name ?? 'TERRABANE LVL 6'}
        baseDamage={85}
        casterAttack={terrabaneLv6Card?.attack ?? 62}
      />
    </div>
  );
};
