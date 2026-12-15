import React, { useMemo, useState } from 'react';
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
  TERRABANE_LVL2_ATTACK_SEQUENCE_IDS,
  TERRABANE_SUMMON_GIF_URL,
  TERRABANE_SUMMON_STAGES,
  TERRABANE_XXV_BREAKOUT_ID,
  cardAttackSequenceSpec,
} from '../game/attackSequences';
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
 * Read-only Extract Z Masterclass guide. Explains the revolutionary battlefield-frame
 * cinema WebP standard, 3D character breakouts, and live reference demos.
 */
export const TutorialExtractYShowcase: React.FC<TutorialExtractYShowcaseProps> = ({
  cards,
  cachedArtMap,
  onNavigateToArtForge,
}) => {
  const [activeSection, setActiveSection] = useState<ExtractTutorialSection>('extract-z-showcase');
  const [demoAction, setDemoAction] = useState<
    'terrabane-summon' | 'terrabane-attack' | 'malakor-summon' | 'malakor-attack'
  >('terrabane-attack');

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
          <strong>The Extract Z Revolution:</strong> All summon arrivals and combat strikes now render
          the <strong>exact compact battlefield card frame</strong> (matching the live field tile
          with top-left emblem, top-right power seal, and bottom stat row — zero hand card header bars).
          Weapons, magical arcs, and character momentum break out into <strong>3D perspective outside
          the frame</strong> and settle cleanly back into place!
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
              THE 4 GOLDEN RULES OF EXTRACT Z
            </h3>

            <div className="space-y-3">
              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-amber-500/40 space-y-1">
                <div className="font-display text-xs font-bold text-amber-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-300 flex items-center justify-center text-[10px]">1</span>
                  BATTLEFIELD FRAME ONLY (ELIMINATES HAND-CARD MISMATCHES)
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  Old sheets used the hand preview card frame (tall header bar, oversized top border),
                  which caused borders to jump when played on the battlefield. <strong>Extract Z</strong>{' '}
                  mandates generating sprite sheets directly from the compact <strong>BattleCardTile</strong>:
                  top-left elemental emblem, top-right power seal, full-bleed artwork, and bottom stats.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-orange-500/40 space-y-1">
                <div className="font-display text-xs font-bold text-orange-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-orange-500/20 text-orange-300 flex items-center justify-center text-[10px]">2</span>
                  3D BREAKOUT &amp; CLEAN RECOVERY
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  Stage 1 begins in guard inside the frame. In Stage 3, the character or weapon sweeps{' '}
                  <strong>out in 3D past the card border</strong> (e.g. Terrabane’s hammer arc, Malakor’s
                  leaping twin mauls). Stage 4 slams the ground, Stage 5 detonates the shockwave, and
                  Stage 6 settles cleanly back into the unbroken field frame.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-emerald-500/40 space-y-1">
                <div className="font-display text-xs font-bold text-emerald-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px]">3</span>
                  PURE SOLID BLACK (#000000) EDGE-FLOOD EXTRACTION
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  Sheets are generated on pure pitch-black background. Our edge-flood flood-fill cuts
                  connected background pixels to alpha = 0 with 55-feathering without eroding dark armor,
                  dark hair, or glowing molten interiors.
                </p>
              </div>

              <div className="p-3.5 rounded-lg bg-[#140f0b] border border-sky-500/40 space-y-1">
                <div className="font-display text-xs font-bold text-sky-300 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-sky-500/20 text-sky-300 flex items-center justify-center text-[10px]">4</span>
                  LOSSLESS 60FPS WEBP &amp; RGBA STRIP PIPELINE
                </div>
                <p className="text-[11.5px] text-[#d6c9b2] leading-relaxed">
                  Outputs transparent 60fps animated WebP (no 256-color GIF dither) and a 6×1 RGBA WebP
                  strip for instant hardware-accelerated canvas scrubbing in Action Studio.
                </p>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[#110d0a] border border-[#503b27] flex items-center justify-between">
              <span className="text-xs text-[#a9987e]">
                Ready to generate your own cards? Check the new lore codex:
              </span>
              <span className="px-2.5 py-1 rounded bg-[#241a12] border border-amber-500/40 text-[11px] font-display font-bold text-amber-200">
                GENERAL ARCHIVES → STORY &amp; EXTRACT Z CODEX
              </span>
            </div>
          </div>

          {/* Interactive Live Extract Z Demo */}
          <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-6 space-y-4">
            <div className="w-full flex items-center justify-between">
              <span className="font-display font-bold tracking-wider text-amber-300 text-xs flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> LIVE EXTRACT Z REFERENCE PLAYER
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

            {/* Live Playback Viewport */}
            <div className="relative w-full aspect-[3/4] max-w-[280px] rounded-xl overflow-visible flex items-center justify-center bg-[#090b10] border-2 border-[#5a422a] shadow-[0_16px_36px_rgba(0,0,0,0.85)] p-4">
              <div className="relative z-10 w-[184px] h-[256px] flex items-center justify-center">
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
              {demoAction === 'terrabane-attack' &&
                'Terrabane LVL 1 Extract Z Field Strike: hammer sweeps outside the frame in 3D and slams the ground.'}
              {demoAction === 'terrabane-summon' &&
                'Terrabane LVL 1 Extract Z Field Summon: golden runic vortex fissures open on the field tile.'}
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
                Terrabane LVL 1 — Sheet XXV Breakout Strike (Sheet XXV WebP)
              </div>
              <p className="text-[11px] text-[#d6e8d8] leading-relaxed">
                The card <strong>frame never changes</strong>: only the character moves. He raises
                the hammer, swings out <strong>outside the frame in 3D toward you</strong>, slams,
                shockwaves — then settles back inside the card.
              </p>
            </div>

            <div className="rounded-lg border border-amber-500/40 bg-[#171008] p-3.5 space-y-2">
              <div className="font-display text-xs font-bold text-amber-300 flex items-center gap-1.5 uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                Terrabane LVL 2 — two attacks, equip one
              </div>
              <p className="text-[11px] text-[#d6c9b2] leading-relaxed">
                LVL 2 has <strong>Attack 1</strong> and <strong>Attack 2</strong>. Choose one in the
                Abilities tab (Step 4) — that equipped attack is what plays in battle.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {TERRABANE_LVL2_ATTACK_SEQUENCE_IDS.map((id, idx) => {
                  const spec = cardAttackSequenceSpec(id);
                  return (
                    <div key={id} className="p-2.5 rounded-lg border border-[#4a3723] bg-[#100d0a]">
                      <div className="text-[10px] font-display font-bold text-amber-400">
                        ATTACK {idx + 1} / 2
                      </div>
                      <div className="font-display text-[11px] font-bold text-[#f5d28c] mt-0.5">
                        {spec.label}
                      </div>
                      <p className="text-[10px] text-[#a9987e] leading-snug mt-0.5">
                        {spec.subtitle} · {spec.durationMs}ms
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col items-center fantasy-panel rounded-xl p-6">
            <span className="font-display font-bold tracking-wider text-amber-300 text-xs mb-3 flex items-center gap-1.5 self-start">
              <Flame className="w-3.5 h-3.5 text-orange-400" /> REFERENCE DEMO
            </span>
            <div className="relative w-full aspect-[3/4] max-w-[280px] rounded-xl overflow-visible flex items-center justify-center bg-[#090b10] border-2 border-[#5a422a] shadow-[0_16px_36px_rgba(0,0,0,0.85)] p-4">
              <div className="relative z-10 w-[184px] h-[256px] flex items-center justify-center">
                <CardAttackSequenceOverlay
                  mode="attack"
                  sequenceId="terrabane-hammer-strike"
                  loop
                  speed={1}
                  smoothness={75}
                />
              </div>
            </div>
            <p className="mt-2 text-center text-[11px] text-[#b8aa93]">
              Terrabane LVL 1 · Extract Z Hammer Strike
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
