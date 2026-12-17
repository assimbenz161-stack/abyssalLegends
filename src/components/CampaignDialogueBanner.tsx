import React, { useEffect, useState } from 'react';
import type { CampaignDialogueLine, CardData, DialogueSpeed } from '../types/game';
import { formatDialogueSpeakerHeading } from '../game/campaignDialogue';
import { FantasyArt } from './FantasyArt';

interface CampaignDialogueBannerProps {
  line: CampaignDialogueLine;
  lineIndex: number;
  totalLines: number;
  allCards: CardData[];
  cachedArtMap: Record<string, string>;
  dialogueSpeed?: DialogueSpeed;
  onAdvance: () => void;
  onPrevious?: () => void;
  onSkip?: () => void;
  compactPreview?: boolean;
}

const DIALOGUE_CHAR_INTERVAL_MS: Record<DialogueSpeed, number> = {
  slow: 44,
  normal: 22,
  fast: 9,
  instant: 0,
};

export const CampaignDialogueBanner: React.FC<CampaignDialogueBannerProps> = ({
  line,
  lineIndex,
  totalLines,
  allCards,
  cachedArtMap,
  dialogueSpeed = 'normal',
  onAdvance,
  onPrevious,
  onSkip,
  compactPreview = false,
}) => {
  const fullText = line.text ?? '';
  const intervalMs = DIALOGUE_CHAR_INTERVAL_MS[dialogueSpeed] ?? 22;

  const [revealedCount, setRevealedCount] = useState<number>(() =>
    intervalMs <= 0 ? fullText.length : 0
  );

  useEffect(() => {
    if (intervalMs <= 0) {
      setRevealedCount(fullText.length);
      return;
    }
    setRevealedCount(0);
    if (fullText.length === 0) return;

    const timer = window.setInterval(() => {
      setRevealedCount((prev) => {
        if (prev >= fullText.length) {
          window.clearInterval(timer);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [line.id, fullText, intervalMs]);

  const isComplete = revealedCount >= fullText.length;
  const visibleText = isComplete ? fullText : fullText.slice(0, revealedCount);

  const isLastLine = lineIndex >= totalLines - 1;
  const speakerCard = allCards.find((c) => c.id === line.speakerCardId) ?? null;
  const speakerHeading = formatDialogueSpeakerHeading(line, allCards);
  const defaultCta = isLastLine ? 'PREPARE FOR BATTLE!' : 'CONTINUE';
  const ctaText = (line.ctaLabel?.trim() || defaultCta).toUpperCase();

  const handlePrimaryClick = () => {
    if (!isComplete) {
      setRevealedCount(fullText.length);
      return;
    }
    onAdvance();
  };

  return (
    <div
      data-testid="campaign-dialogue-banner"
      className="relative w-full max-w-[760px] mx-auto select-none"
      role="region"
      aria-label={`Dialogue from ${speakerHeading}`}
    >
      {/* Top-right subtle controls (line counter / back / skip) cleanly seated above parchment */}
      {(totalLines > 1 || onSkip) && (
        <div className="flex items-center justify-end gap-2 mb-1.5 pr-2">
          {totalLines > 1 && (
            <span className="text-[10px] font-display font-bold tracking-[0.14em] text-[#e7d4b3] bg-[#140f0b]/88 border border-[#6e5332]/80 rounded px-2 py-0.5 tabular-nums">
              LINE {lineIndex + 1} / {totalLines}
            </span>
          )}
          {onPrevious && lineIndex > 0 && (
            <button
              type="button"
              onClick={onPrevious}
              className="text-[10px] font-display font-bold tracking-wider text-[#e8d7b7] hover:text-amber-200 bg-[#18120d]/90 border border-[#755836] rounded px-2 py-0.5 cursor-pointer transition-colors"
            >
              PREV
            </button>
          )}
          {onSkip && (
            <button
              type="button"
              data-testid="campaign-dialogue-skip-btn"
              onClick={onSkip}
              className="text-[10px] font-display font-bold tracking-wider text-[#d9c39b] hover:text-amber-200 bg-[#18120d]/90 border border-[#755836] rounded px-2 py-0.5 cursor-pointer transition-colors"
            >
              SKIP
            </button>
          )}
        </div>
      )}

      {/* Parchment Scroll Bar + Overlapping Circular Portrait Medallion */}
      <div
        className={`relative flex items-center ${
          compactPreview ? 'pl-[54px] sm:pl-[68px]' : 'pl-[58px] sm:pl-[74px]'
        }`}
      >
        {/* Aged Cream Parchment Horizontal Panel */}
        <div
          onClick={() => {
            if (!isComplete) setRevealedCount(fullText.length);
          }}
          className={`relative flex-1 rounded-xl border-[3px] border-[#4d3921] shadow-[0_18px_46px_rgba(0,0,0,0.88),inset_0_1px_0_rgba(255,248,232,0.85)] overflow-hidden ${
            compactPreview
              ? 'pl-[64px] sm:pl-[78px] pr-5 py-3.5 min-h-[108px]'
              : 'pl-[72px] sm:pl-[86px] pr-6 py-4 min-h-[120px]'
          } flex flex-col justify-between gap-2 ${!isComplete ? 'cursor-pointer' : ''}`}
          style={{
            background:
              'linear-gradient(180deg, #f3e8d2 0%, #ead7b7 56%, #dac296 100%)',
          }}
        >
          {/* Subtle inner ruled trim & weathered corner bronze filigree matching reference */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[3px] rounded-[9px] border border-[#b4976b]/70"
          />
          <svg
            viewBox="0 0 28 28"
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 right-0.5 w-6 h-6 text-[#5f4d35]/85"
          >
            <path
              d="M4 2 H26 V24 C21 20 19 16 18 11 C13 10 9 7 4 2 Z"
              fill="currentColor"
              opacity="0.22"
            />
            <path
              d="M6 3 H25 V22 M12 7 C17 7 21 11 21 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <svg
            viewBox="0 0 28 28"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0.5 right-0.5 w-6 h-6 text-[#5f4d35]/85 rotate-90"
          >
            <path
              d="M4 2 H26 V24 C21 20 19 16 18 11 C13 10 9 7 4 2 Z"
              fill="currentColor"
              opacity="0.22"
            />
            <path
              d="M6 3 H25 V22 M12 7 C17 7 21 11 21 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>

          {/* Speaker Name Header & Typewriter Dialogue Body */}
          <div className="relative z-10 space-y-1">
            <h3
              className="font-display text-base sm:text-[19px] font-black tracking-[0.04em] text-[#1b140d] leading-tight"
              style={{ textShadow: '0 1px 0 rgba(255,250,240,0.6)' }}
            >
              {speakerHeading}
            </h3>
            <p className="text-[13px] sm:text-[15.5px] font-medium text-[#241b12] leading-snug min-h-[1.5em]">
              {visibleText}
              {!isComplete && (
                <span
                  aria-hidden="true"
                  className="inline-block w-[2px] h-[0.95em] ml-0.5 align-middle bg-[#4d3921] animate-pulse"
                />
              )}
            </p>
          </div>

          {/* Bottom-Right Interactive Continue / Prepare For Battle Action */}
          <div className="relative z-10 flex justify-end pt-0.5">
            <button
              type="button"
              data-testid="campaign-dialogue-next-btn"
              onClick={(e) => {
                e.stopPropagation();
                handlePrimaryClick();
              }}
              className="font-display text-xs sm:text-[14px] font-black tracking-[0.06em] text-[#1c130b] hover:text-[#6b390d] active:scale-[0.98] transition-transform cursor-pointer inline-flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7a4b1d] rounded px-1.5 py-0.5"
            >
              [{isComplete ? ctaText : 'REVEAL'} <span aria-hidden="true">&#9654;</span>]
            </button>
          </div>
        </div>

        {/* Left Circular Bronze Medallion Portrait (Extends above & below parchment bar) */}
        <div
          className={`absolute left-0 top-1/2 -translate-y-1/2 z-20 ${
            compactPreview
              ? 'w-[116px] h-[116px] sm:w-[132px] sm:h-[132px]'
              : 'w-[126px] h-[126px] sm:w-[144px] sm:h-[144px]'
          } shrink-0`}
        >
          {/* Outer Layered Antique Bronze Bezel */}
          <div
            className="w-full h-full rounded-full p-[6px] shadow-[0_12px_30px_rgba(0,0,0,0.92),inset_0_2px_4px_rgba(255,235,195,0.45)]"
            style={{
              background:
                'linear-gradient(155deg, #d7be8f 0%, #866a41 36%, #3f2f1c 70%, #b59762 100%)',
              border: '2px solid #2b1f12',
            }}
          >
            {/* Inner recessed bronze rim + Portrait */}
            <div className="w-full h-full rounded-full p-[3px] bg-[#2a1f13] shadow-[inset_0_2px_6px_rgba(0,0,0,0.85)]">
              <div
                className="w-full h-full rounded-full overflow-hidden relative"
                style={{
                  background:
                    line.side === 'enemy'
                      ? 'radial-gradient(circle at 50% 42%, #395c52 0%, #172a25 68%, #070b0a 100%)'
                      : 'radial-gradient(circle at 50% 42%, #4a3b29 0%, #1d160f 70%, #090807 100%)',
                }}
              >
                {line.extractedAvatarUrl ? (
                  <img
                    src={line.extractedAvatarUrl}
                    alt={speakerHeading}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-[50%_18%] scale-[1.15]"
                  />
                ) : speakerCard ? (
                  <FantasyArt
                    artKey={speakerCard.artKey}
                    customArtUrl={speakerCard.customArtUrl}
                    cachedArtMap={cachedArtMap}
                    alt={speakerHeading}
                    artScale={speakerCard.artScale ?? 138}
                    artPanX={speakerCard.artPanX}
                    artPanY={speakerCard.artPanY ?? 14}
                    className="object-[50%_16%]"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center font-display text-2xl font-black text-amber-200">
                    {speakerHeading.slice(0, 1)}
                  </div>
                )}

                {/* Soft circular inner rim shadow for portrait depth */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full shadow-[inset_0_0_16px_rgba(0,0,0,0.7)]"
                />
              </div>
            </div>
          </div>

          {/* Bottom Bronze Diamond Clasp (matches reference bottom medallion gem) */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-4 h-4 rotate-45 rounded-[2px] border border-[#2d2013] shadow-md"
            style={{
              background:
                'linear-gradient(135deg, #d7be8f 0%, #8a6c40 60%, #4d3921 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
