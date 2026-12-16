import React from 'react';
import {
  CheckCircle2,
  Compass,
  Crown,
  Layers,
  Map as MapIcon,
  Package,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import {
  CAMPAIGN_ACTS,
  CAMPAIGN_FIRST_CARDS_LIMIT,
  CAMPAIGN_MAX_DECK_SIZE,
  CAMPAIGN_PACK_CARD_COUNT,
  CAMPAIGN_TOTAL_STAGES,
} from '../game/campaignLogic';

interface CampaignModeGuidePanelProps {
  onOpenCampaign?: () => void;
  onOpenCampaignArt?: () => void;
}

export const CampaignModeGuidePanel: React.FC<CampaignModeGuidePanelProps> = ({
  onOpenCampaign,
  onOpenCampaignArt,
}) => {
  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="fantasy-panel rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2.5">
            <Compass className="w-6 h-6 text-amber-300 shrink-0" />
            <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wider text-[#f3cf88]">
              CAMPAIGN MODE · RULES, REWARDS, ACTIONS &amp; UPGRADE STEPS
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#c8b99f] leading-relaxed">
            Central specification and upgrade tracker for Abyssal Legends Campaign Mode. Every campaign rule, progression milestone, pack reward economy, player action, and upcoming field-hero upgrade step is recorded here so each campaign expansion stays consistent.
          </p>
        </div>

        {(onOpenCampaign || onOpenCampaignArt) && (
          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenCampaignArt && (
              <button
                type="button"
                onClick={onOpenCampaignArt}
                className="btn-bronze-stone px-4 py-2.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-amber-300" />
                Customize Map &amp; Banner Art
              </button>
            )}
            {onOpenCampaign && (
              <button
                type="button"
                onClick={onOpenCampaign}
                className="btn-bronze-gold px-5 py-2.5 rounded-lg font-display text-xs sm:text-sm font-bold tracking-wider flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-4 h-4 text-amber-200" />
                Open Campaign Map
              </button>
            )}
          </div>
        )}
      </div>

      {/* Rules & Rewards 2-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Core Campaign Rules */}
        <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
            <Shield className="w-5 h-5 text-amber-300" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              1. CAMPAIGN RULES &amp; DECK CONSTRAINTS
            </h3>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm text-[#d6c9b2]">
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">Empty Starter Deck:</strong>{' '}
              Campaign Deck Edit starts completely empty (0 / {CAMPAIGN_MAX_DECK_SIZE} cards, no Lead Hero selected) instead of auto-filling a 50-card free-play deck.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">10-Card Maximum Limit:</strong>{' '}
              Campaign decks are strictly capped at <strong>{CAMPAIGN_MAX_DECK_SIZE} cards max</strong>, drawing only from the <strong>first {CAMPAIGN_FIRST_CARDS_LIMIT} cards</strong> pool as unlocked through packs and stage milestones.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">Sequential 1-by-1 Mission Unlock:</strong>{' '}
              Players progress stage by stage from Stage 1 (Forest Crossing) up to Stage {CAMPAIGN_TOTAL_STAGES} (Final Boss). Defeating Stage N unlocks Stage N+1.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">Empty Character &amp; Boss Placeholders:</strong>{' '}
              Unconfigured bosses, enemy decks, and future hero slots stay empty/TBD until explicitly assigned per stage. A single Test Hero card is available so Stage 1 combat and pack earning can be tested immediately.
            </li>
          </ul>
        </div>

        {/* Rewards & Pack Opening */}
        <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
            <Package className="w-5 h-5 text-sky-300" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              2. REWARDS &amp; PACK OPENING SYSTEM
            </h3>
          </div>

          <ul className="space-y-2.5 text-xs sm:text-sm text-[#d6c9b2]">
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-sky-300 font-display">Standard Mission Victory:</strong>{' '}
              Awards <strong>1x Card Pack ({CAMPAIGN_PACK_CARD_COUNT} cards)</strong>, Campaign Gold (+50 in Act I, scaling per Act), and unlocks the next sequential stage.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-amber-300 font-display">Tier &amp; Act Boss Victories (Every 10th / 50th Stage):</strong>{' '}
              Awards <strong>3x Card Packs</strong> (5x on Final Boss Stage {CAMPAIGN_TOTAL_STAGES}), bonus Gold, and dedicated Hero / Ally unlock slots.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-purple-300 font-display">3-Slot Rune Altar Pack Opening:</strong>{' '}
              Earned packs queue on the Reserve Packs shelf. Opening a pack unseals 3 cards onto SLOT 1, SLOT 2 (Center Showcase), and SLOT 3 with rarity reveals (Common to Legendary) and adds them to the player&apos;s unlocked Campaign Pool.
            </li>
            <li className="fantasy-inset rounded-lg p-3">
              <strong className="text-emerald-300 font-display">No Generated Audio Rule:</strong>{' '}
              Campaign navigation, map selection, and pack reveals run silently without generating new sound effects.
            </li>
          </ul>
        </div>
      </div>

      {/* Actions & World Structure */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
            <Swords className="w-5 h-5 text-emerald-300" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              3. CAMPAIGN ACTIONS &amp; NAVIGATION FLOW
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#d6c9b2]">
            <div className="fantasy-inset rounded-lg p-3.5 space-y-1">
              <div className="font-display font-bold text-amber-300">MAP MISSIONS</div>
              <p>Browse Acts I–X and 10-stage sub-tiers (1–10 through 41–50), inspect mission rewards, and click any unlocked stage node.</p>
            </div>
            <div className="fantasy-inset rounded-lg p-3.5 space-y-1">
              <div className="font-display font-bold text-amber-300">DECK EDIT (10 MAX)</div>
              <p>Equip a Lead Hero and slot up to 10 unlocked cards. Cannot start with unowned cards or exceed 10 cards.</p>
            </div>
            <div className="fantasy-inset rounded-lg p-3.5 space-y-1">
              <div className="font-display font-bold text-sky-300">REWARD &amp; PACKS</div>
              <p>Open earned 3-card packs on the Rune Altar to expand your usable Campaign card pool.</p>
            </div>
            <div className="fantasy-inset rounded-lg p-3.5 space-y-1">
              <div className="font-display font-bold text-rose-300">ENEMY DECK PREVIEW</div>
              <p>Inspect the selected mission&apos;s boss slot and 10 enemy card slots (empty/TBD until assigned).</p>
            </div>
          </div>
        </div>

        {/* 10 Acts Progression Overview */}
        <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
            <Crown className="w-5 h-5 text-amber-300" />
            <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
              4. WORLD MAP STRUCTURE (10 ACTS · 500 STAGES)
            </h3>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
            {CAMPAIGN_ACTS.map((act) => (
              <div
                key={`guide-act-${act.actNumber}`}
                className="fantasy-inset rounded-lg p-2.5 text-center space-y-0.5"
              >
                <div className="font-display font-bold text-amber-300">{act.title}</div>
                <div className="text-[#f3ead8] font-medium truncate">{act.subtitle}</div>
                <div className="font-mono-nums text-[#9c8c74]">
                  {act.startStage}–{act.endStage}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Upgrade Steps Roadmap */}
      <div className="fantasy-panel rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-[#5b472f]/60 pb-3">
          <Sparkles className="w-5 h-5 text-amber-300" />
          <h3 className="font-display text-base sm:text-lg font-bold tracking-wider text-[#f5d28c]">
            5. CAMPAIGN UPGRADE STEPS &amp; ROADMAP
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#d6c9b2]">
          <div className="fantasy-inset rounded-lg p-4 space-y-2 border border-emerald-500/35">
            <div className="flex items-center gap-2 font-display font-bold text-emerald-300">
              <CheckCircle2 className="w-4 h-4" />
              STEP 1 · CORE CAMPAIGN SHELL
            </div>
            <p>
              Main Menu Campaign button beside Start Play, 10-Act 500-stage World Map, sequential 1-by-1 unlocking, empty 10-card Deck Edit, 3-card Pack Opening Altar, and Enemy Deck Preview placeholders.
            </p>
          </div>

          <div className="fantasy-inset rounded-lg p-4 space-y-2 border border-amber-500/35">
            <div className="flex items-center gap-2 font-display font-bold text-amber-300">
              <Layers className="w-4 h-4" />
              STEP 2 · HERO &amp; BOSS ASSIGNMENTS
            </div>
            <p>
              Populate each Act&apos;s specific Heroes, Ally encounters (Outcast Hunter, Druid of the Wild), Tier Bosses (Sylvanus, Malakor), and custom enemy 10-card decks once character rosters are finalized.
            </p>
          </div>

          <div className="fantasy-inset rounded-lg p-4 space-y-2 border border-sky-500/35">
            <div className="flex items-center gap-2 font-display font-bold text-sky-300">
              <Crown className="w-4 h-4" />
              STEP 3 · FIELD HERO UPGRADE SYSTEM
            </div>
            <p>
              Implement in-battle / campaign Hero field upgrading (replacing the temporary Test Hero card workflow) with persistent Hero level scaling, ability unlocks, and boss-citadel progression rewards.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
