import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Film,
  Flame,
  Layers,
  Monitor,
  Sparkles,
  Sword,
  Video,
  Zap,
} from 'lucide-react';
import type { CardData } from '../types/game';
import { EXTRACT_Y_CATEGORIES } from '../game/battlefieldVfxExtractY';
import { CardAttackSequenceOverlay } from './CardAttackSequenceOverlay';
import {
  MALAKOR_ATTACK_GIF_URL,
  MALAKOR_ATTACK_STAGES,
  MALAKOR_SUMMON_GIF_URL,
  MALAKOR_SUMMON_STAGES,
  TERRABANE_ATTACK_GIF_URL,
  TERRABANE_ATTACK_STAGES,
  TERRABANE_EXTRACT_Z1_ID,
  TERRABANE_EXTRACT_Z2_ID,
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
 * Read-only Extract Z / Z1 / Z2 Masterclass guide. Explains battlefield-frame cinema WebP,
 * Extract Z1 static-card extended breakouts, Extract Z2 toggleable location backdrops, and live demos.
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
    | 'terrabane-summon'
    | 'malakor-attack'
    | 'malakor-summon'
  >(initialShowcaseState.demoAction);
  const [tutorialShowLocation, setTutorialShowLocation] = useState(
    initialShowcaseState.showLocation
  );

  useEffect(() => {
    savePersistedTutorialShowcaseState({
      activeSection,
      demoAction,
      showLocation: tutorialShowLocation,
    });
  }, [activeSection, demoAction, tutorialShowLocation]);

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

  const sectionTabs: { id: ExtractTutorialSection; label: string; icon: React.ReactNode }[] = [
    { id: 'extract-z-showcase', label: '1. EXTRACT Z STANDARD (FIELD FRAME)', icon: <Sword className="w-4 h-4 text-amber-300" /> },
    { id: 'attack-sequences', label: '2. SUMMON, ABILITY & STRIKE CHANNELS', icon: <Video className="w-4 h-4 text-orange-400" /> },
    { id: 'battlefield-vfx', label: '3. 6 BATTLEFIELD VFX LAYERS', icon: <Sparkles className="w-4 h-4 text-amber-300" /> },
    { id: 'movie-studio', label: '4. MOVIE STUDIO WEBP BUILDER', icon: <Film className="w-4 h-4 text-sky-400" /> },
    { id: 'next-gen-upgrades', label: '5. LVL 2 FURY & WEBGL2 MORPH', icon: <Zap className="w-4 h-4 text-emerald-300" /> },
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
          <strong>The Extract Z, Z1 &amp; Z2 Evolution:</strong> <strong>Extract Z</strong> matches the
          compact battlefield card frame 1:1. <strong>Extract Z1</strong> (Terrabane LVL 3) locks the
          card <strong>100% static (no card lunge, tilt, or hover motion)</strong> so only the character
          leaps far outside the border. <strong>Extract Z2</strong> (Terrabane LVL 4) adds a{' '}
          <strong>Location Backdrop toggle</strong> in Action Studio so you can choose{' '}
          <strong>Character Only</strong> or <strong>Character + Location</strong> inside the static frame!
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
              EXTRACT Z, EXTRACT Z1 &amp; EXTRACT Z2 RULES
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
                  STATIC CARD + TOGGLEABLE LOCATION BACKDROP (TERRABANE LVL 4)
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  <strong>Extract Z2</strong> keeps the exact Z1 static-card extended character breakout and
                  adds a <strong>Location ON / OFF</strong> switch in <strong>Action Studio</strong> (Step 4 &amp;
                  Step 5 → Combat Strike). Turn Location <strong>OFF</strong> for Character Only, or{' '}
                  <strong>ON</strong> to keep the character-removed volcanic/temple location scene visible inside the card!
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-emerald-500/40 space-y-1">
                <div className="font-display text-xs font-bold text-emerald-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px]">✓</span>
                  SPEED SCALING, PURE BLACK (#000000) CUTOUT &amp; DECK ENABLE TEST
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  Every Z, Z1, and Z2 sheet uses pure solid black edge-flood extraction + lossless 6×1 RGBA WebP strips with real click-triggered speed scaling across Attack, Summon, and Ability channels. In <strong>Deck Edit</strong>, turn on <strong>Enable Test</strong> to equip any LVL 1–6 card directly and test Extract Z, Z1, or Z2 right in Battle Mode.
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

          {/* Interactive Live Extract Z / Z1 / Z2 Demo */}
          <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-6 space-y-4">
            <div className="w-full flex items-center justify-between">
              <span className="font-display font-bold tracking-wider text-amber-300 text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> LIVE EXTRACT Z / Z1 / Z2 PLAYER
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

            {(demoAction === 'terrabane-z1' || demoAction === 'terrabane-z2') && (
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

            <p className="text-center text-[11px] text-[#b8aa93] leading-relaxed">
              {demoAction === 'terrabane-z1' &&
                'Terrabane LVL 3 Extract Z1: Card stays 100% static while the character leaps far out. Toggle Location ON/OFF above to compare.'}
              {demoAction === 'terrabane-z2' &&
                'Terrabane LVL 4 Extract Z2: Card stays 100% static with the empty lava cavern scene inside while Crag Titan Terrabane leaps forward.'}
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
                Terrabane Strike Progression (Z · Z1 · Z2) &amp; Draw Card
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
                    badge: 'LVL 4 · EXTRACT Z2 (LOCATION)',
                    spec: cardAttackSequenceSpec(TERRABANE_EXTRACT_Z2_ID),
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
    </div>
  );
};
