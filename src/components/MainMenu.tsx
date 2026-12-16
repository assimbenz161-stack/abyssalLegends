import React, { useEffect } from 'react';
import {
  BookOpen,
  Cloud,
  Layers,
  LogIn,
  Settings,
  Shield,
  Swords,
} from 'lucide-react';
import { MainMenuBackdrop } from './MainMenuBackdrop';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { soundEngine } from '../audio/soundEngine';
import { enterFullscreenOnPlay } from '../utils/fullscreen';
import type { CloudUserSummary } from './OptionsModal';

interface MainMenuProps {
  adminActivated: boolean;
  chosenHeroCount: number;
  unopenedPacksCount?: number;
  menuBackgroundUrl?: string;
  cardBackUrl?: string;
  cloudUser?: CloudUserSummary | null;
  cloudSyncStatus?: 'signed-out' | 'syncing' | 'synced' | 'error';
  onCloudSignIn?: () => void;
  onStartPlay: () => void;
  onStartCampaign: () => void;
  onOpenPacks: () => void;
  onDeckEdit: () => void;
  onOpenOptions: () => void;
  onOpenLibraries: () => void;
  onOpenTutorial?: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  adminActivated,
  chosenHeroCount,
  unopenedPacksCount = 0,
  menuBackgroundUrl,
  cardBackUrl,
  cloudUser = null,
  cloudSyncStatus = 'signed-out',
  onCloudSignIn,
  onStartPlay,
  onStartCampaign,
  onOpenPacks,
  onDeckEdit,
  onOpenOptions,
  onOpenLibraries,
  onOpenTutorial,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'INPUT') return;
        e.preventDefault();
        soundEngine.playClick();
        enterFullscreenOnPlay();
        onStartPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartPlay]);

  const packCardSrc = cardBackUrl || BUNDLED_ART_URLS.cardBack;

  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-hidden overflow-y-auto">
      <MainMenuBackdrop backgroundUrl={menuBackgroundUrl} />

      {/* Top Centered Ornate Title Plaque + Top-Right Cloud Sync */}
      <header className="relative z-10 pt-3 sm:pt-4 px-4 sm:px-6 flex flex-col items-center text-center">
        <div className="w-full max-w-[1400px] flex justify-end mb-2 sm:mb-0 sm:absolute sm:top-4 sm:right-6">
          {cloudUser ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onOpenOptions();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#0b1018]/90 border border-[#5d738a]/70 hover:border-sky-300 text-xs font-display font-bold tracking-wider text-sky-100 shadow-lg cursor-pointer transition-colors"
              title="Open Cloud Save Sync in Options"
            >
              <Cloud className="w-3.5 h-3.5 text-emerald-300" />
              <span className="max-w-[140px] truncate">
                {cloudUser.displayName || cloudUser.email || 'Cloud Sync'}
              </span>
              <span className="text-[10px] text-emerald-300">
                {cloudSyncStatus === 'syncing'
                  ? '· Syncing'
                  : cloudSyncStatus === 'error'
                    ? '· Error'
                    : '· Synced'}
              </span>
            </button>
          ) : onCloudSignIn ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onCloudSignIn();
              }}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md bg-[#0b1018]/90 border border-[#5d738a]/70 hover:border-sky-300 text-xs font-display font-bold tracking-wider text-sky-100 shadow-lg cursor-pointer transition-colors"
              title="Sign in with Google to auto-sync your cards, decks & settings across PCs"
            >
              <LogIn className="w-3.5 h-3.5 text-sky-300" />
              Cloud Sync Sign-In
            </button>
          ) : null}
        </div>

        {/* Ornate Pointed Banner Plaque: ABYSSAL LEGENDS */}
        <div className="relative inline-flex items-center justify-center px-8 sm:px-14 py-2 sm:py-2.5 bg-gradient-to-b from-[#171c24]/95 to-[#0b0e14]/95 border-2 border-[#a88249] rounded-md shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -left-2 w-3.5 h-3.5 rotate-45 bg-[#12161e] border-b-2 border-l-2 border-[#a88249]"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block absolute -right-2 w-3.5 h-3.5 rotate-45 bg-[#12161e] border-t-2 border-r-2 border-[#a88249]"
          />
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rotate-45 bg-cyan-400 border border-amber-200 mr-3 shadow-[0_0_8px_rgba(34,211,238,0.85)]"
          />
          <h1 className="font-display text-lg sm:text-2xl font-extrabold tracking-[0.22em] text-transparent bg-clip-text bg-gradient-to-b from-[#fef08a] via-[#e2a94b] to-[#a96b20] whitespace-nowrap">
            ABYSSAL LEGENDS
          </h1>
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rotate-45 bg-cyan-400 border border-amber-200 ml-3 shadow-[0_0_8px_rgba(34,211,238,0.85)]"
          />
        </div>
      </header>

      {/* Main Split Stage: Left Navigation Stack + Center Dragon Negative Space + Right Packs Frame */}
      <main className="relative z-10 flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-8 py-6 flex flex-col lg:flex-row items-center justify-between gap-8">
        {/* LEFT COLUMN: Ornate Vertical Menu Stack */}
        <nav
          aria-label="Main Menu Actions"
          className="w-full max-w-[320px] sm:max-w-[340px] flex flex-col items-stretch gap-3"
        >
          {/* 1. START PLAY — Fiery Bronze-Orange Ornate Plaque */}
          <button
            type="button"
            data-start="true"
            onClick={() => {
              soundEngine.playClick();
              enterFullscreenOnPlay();
              onStartPlay();
            }}
            className="group relative btn-bronze-orange px-6 py-4 rounded-lg flex items-center justify-center gap-3 font-display text-xl sm:text-2xl font-extrabold tracking-[0.14em] text-[#fff8eb] cursor-pointer whitespace-nowrap shadow-[0_0_26px_rgba(234,88,12,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <span
              aria-hidden="true"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-amber-300 border border-[#4a230b]"
            />
            <span
              aria-hidden="true"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-amber-300 border border-[#4a230b]"
            />
            <Swords className="w-6 h-6 text-amber-200 shrink-0" />
            <span>START PLAY</span>
          </button>

          {/* 2. CAMPAIGN — Burnished Amber-Bronze Plaque */}
          <button
            type="button"
            onClick={onStartCampaign}
            className="relative px-6 py-3.5 rounded-lg border-2 border-[#b48447] bg-gradient-to-b from-[#49301c] via-[#311f12] to-[#21150d] hover:brightness-115 active:translate-y-px transition-all flex items-center justify-center gap-2.5 font-display text-lg font-bold tracking-[0.14em] text-[#f9e7c8] cursor-pointer whitespace-nowrap shadow-[0_8px_20px_rgba(0,0,0,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <span
              aria-hidden="true"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rotate-45 bg-amber-400"
            />
            <span
              aria-hidden="true"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rotate-45 bg-amber-400"
            />
            <Shield className="w-5 h-5 text-amber-300 shrink-0" />
            <span>CAMPAIGN</span>
          </button>

          {/* 3. DECK EDIT — Warm Carved Bronze Plaque */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onDeckEdit();
            }}
            className="relative px-6 py-3 rounded-lg border-2 border-[#997342] bg-gradient-to-b from-[#3d2d20] via-[#281e15] to-[#1b140e] hover:brightness-115 active:translate-y-px transition-all flex items-center justify-center gap-2.5 font-display text-base sm:text-lg font-bold tracking-[0.12em] text-[#f1dec0] cursor-pointer whitespace-nowrap shadow-[0_8px_20px_rgba(0,0,0,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <Layers className="w-4 h-4 text-amber-300 shrink-0" />
            <span>DECK EDIT</span>
          </button>

          {/* 4. OPTION — Amethyst-Purple Beveled Plaque */}
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onOpenOptions();
            }}
            className="relative btn-bronze-purple px-6 py-3.5 rounded-lg flex items-center justify-center gap-2.5 font-display text-lg sm:text-xl font-bold tracking-[0.14em] text-[#f8f2ff] cursor-pointer whitespace-nowrap shadow-[0_0_24px_rgba(147,51,234,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
          >
            <span
              aria-hidden="true"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-purple-200 border border-[#3a1f58]"
            />
            <span
              aria-hidden="true"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-2 h-2 rotate-45 bg-purple-200 border border-[#3a1f58]"
            />
            <Settings className="w-5 h-5 text-purple-200 shrink-0" />
            <span>OPTION</span>
          </button>

          {/* 5 & 6. CARDS LIBRARIES + TUTORIAL GUIDE — Secondary Stone-Bronze Plaques */}
          {adminActivated && (
            <div className="pt-1 flex flex-col gap-2.5 items-center">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onOpenLibraries();
                }}
                className="w-[88%] px-5 py-2.5 rounded-md border border-[#8a6a3e] bg-[#1b1713]/95 hover:border-amber-400 hover:brightness-115 transition-all flex items-center justify-center gap-2 font-display text-xs sm:text-sm font-bold tracking-wider text-[#ebd7b5] cursor-pointer whitespace-nowrap shadow-lg"
              >
                <Layers className="w-4 h-4 text-amber-300 shrink-0" />
                <span>CARDS LIBRARIES</span>
              </button>

              {onOpenTutorial && (
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playClick();
                    onOpenTutorial();
                  }}
                  className="w-[88%] px-5 py-2.5 rounded-md border border-[#8a6a3e] bg-[#1b1713]/95 hover:border-amber-400 hover:brightness-115 transition-all flex items-center justify-center gap-2 font-display text-xs sm:text-sm font-bold tracking-wider text-[#ebd7b5] cursor-pointer whitespace-nowrap shadow-lg"
                >
                  <BookOpen className="w-4 h-4 text-amber-300 shrink-0" />
                  <span>TUTORIAL GUIDE</span>
                </button>
              )}
            </div>
          )}
        </nav>

        {/* CENTER NEGATIVE SPACE: Preserves the Crystal-Horned Dragon Face */}
        <div className="hidden lg:block flex-1 pointer-events-none" aria-hidden="true" />

        {/* RIGHT COLUMN: Ornate Framed "Packs — Claim & Open Rewards" Shrine Button */}
        <div className="w-full max-w-[270px] sm:max-w-[290px] flex justify-center lg:justify-end">
          <button
            type="button"
            onClick={onOpenPacks}
            className="group relative w-full rounded-xl border-2 border-[#9f7a46] bg-gradient-to-b from-[#1d1815]/95 via-[#13100e]/95 to-[#0b0908]/95 p-5 sm:p-6 flex flex-col items-center text-center gap-3 shadow-[0_20px_48px_rgba(0,0,0,0.88)] hover:border-amber-300 hover:-translate-y-0.5 transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            {/* Corner Ornate Rivets */}
            <span
              aria-hidden="true"
              className="absolute top-2 left-2 w-2 h-2 rotate-45 bg-[#cfa35f] border border-[#3d2a12]"
            />
            <span
              aria-hidden="true"
              className="absolute top-2 right-2 w-2 h-2 rotate-45 bg-[#cfa35f] border border-[#3d2a12]"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-2 left-2 w-2 h-2 rotate-45 bg-[#cfa35f] border border-[#3d2a12]"
            />
            <span
              aria-hidden="true"
              className="absolute bottom-2 right-2 w-2 h-2 rotate-45 bg-[#cfa35f] border border-[#3d2a12]"
            />

            {/* Glowing Card Pack Emblem with Orbital Arcane Ring */}
            <div className="relative w-32 h-36 flex items-center justify-center my-1">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full border-2 border-amber-300/60 shadow-[0_0_26px_rgba(251,191,36,0.45)] rotate-[-16deg] scale-y-50"
              />
              <div className="relative w-24 aspect-[3/4] rounded-lg overflow-hidden border-2 border-amber-300 shadow-[0_0_24px_rgba(251,191,36,0.5)] group-hover:scale-105 transition-transform duration-150">
                <img
                  src={packCardSrc}
                  alt="Reward Card Pack"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="font-display text-2xl font-extrabold tracking-wider text-[#f3cf88]">
                Packs
              </div>
              <div className="text-xs font-medium text-[#d5c3a3]">
                {unopenedPacksCount > 0
                  ? `Claim & Open Rewards · ${unopenedPacksCount} Ready`
                  : 'Claim & Open Rewards'}
              </div>
            </div>
          </button>
        </div>
      </main>

      {/* Bottom Hint Bar */}
      <footer className="relative z-10 pb-3 sm:pb-4 px-4 text-center">
        <p className="text-[11px] sm:text-xs text-[#cfc0a7] tracking-wide">
          Press Enter or Space to Start · Click Option for Sound &amp; Admin Tools
          {chosenHeroCount > 0 ? ` · ${chosenHeroCount} Heroes Ready` : ''}
        </p>
      </footer>
    </div>
  );
};
