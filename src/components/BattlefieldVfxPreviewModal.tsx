import React, { useEffect, useState } from 'react';
import { Eye, RotateCcw, Sparkles, X } from 'lucide-react';
import type {
  BattlefieldVfxCategoryId,
  BattlefieldVfxSlotConfig,
  CardData,
} from '../types/game';
import {
  EXTRACT_Y_PRESET_SHEET_URL,
  battlefieldVfxCategoryMeta,
} from '../game/battlefieldVfxExtractY';
import { BattleCardTile } from './BattleCardTile';
import { CardScrollWheel } from './CardScrollWheel';
import { BUNDLED_ART_URLS } from '../data/artRegistry';
import { getCardWheelSlots } from '../game/effectVisuals';
import { soundEngine } from '../audio/soundEngine';

interface BattlefieldVfxPreviewModalProps {
  categoryId: BattlefieldVfxCategoryId;
  config: BattlefieldVfxSlotConfig;
  card: CardData;
  cachedArtMap: Record<string, string>;
  onClose: () => void;
}

export const BattlefieldVfxPreviewModal: React.FC<BattlefieldVfxPreviewModalProps> = ({
  categoryId,
  config,
  card,
  cachedArtMap,
  onClose,
}) => {
  const [replayToken, setReplayToken] = useState(0);
  const [showPresetRef, setShowPresetRef] = useState(false);
  const [previewSlotIdx, setPreviewSlotIdx] = useState(4);
  const [stage3dTilt, setStage3dTilt] = useState({ rx: 4, ry: -6 });

  const meta = battlefieldVfxCategoryMeta(categoryId);
  const arenaBg = cachedArtMap['bg-arena'] || BUNDLED_ART_URLS.arenaBg;
  const slots = getCardWheelSlots(card);
  const showWheel =
    categoryId === 'ability-trigger-effect' ||
    categoryId === 'touched-by-effect' ||
    categoryId === 'scroll-wheel-interaction';

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/82 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={`Extract Y VFX Preview: ${meta.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[680px] fantasy-panel rounded-xl p-4 sm:p-5 text-[#f3ead8] shadow-[0_24px_70px_rgba(0,0,0,0.95)] border border-[#8e6f43]">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="font-display text-sm sm:text-base font-bold tracking-wider text-[#f5cf87]">
                EXTRACT Y VFX STAGE · {meta.title}
              </h3>
              <span
                className="px-2 py-0.5 rounded border font-display text-[10px] font-bold tracking-wider text-amber-100"
                style={{
                  backgroundColor: `${config.primaryColor}30`,
                  borderColor: config.primaryColor,
                }}
              >
                {meta.badgeLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#cbb89a] mt-0.5">{meta.summary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close VFX preview"
            className="w-7 h-7 rounded bg-[#99382f] hover:bg-[#b54238] text-white flex items-center justify-center font-bold cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className={`grid gap-4 ${
            showPresetRef ? 'grid-cols-1 md:grid-cols-[1.2fr_0.9fr]' : 'grid-cols-1'
          }`}
        >
          {/* Live Cavern Stage (3D Perspective Showcase) */}
          <div
            data-testid="battlefield-vfx-preview-stage"
            onWheel={(e) => {
              if (!showWheel) return;
              if (Math.abs(e.deltaY) < 1 && Math.abs(e.deltaX) < 1) return;
              e.preventDefault();
              soundEngine.playClick();
              setPreviewSlotIdx((prev) => (prev + (e.deltaY >= 0 ? 1 : 4)) % 5);
            }}
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width <= 0 || rect.height <= 0) return;
              const px = (e.clientX - rect.left) / rect.width - 0.5;
              const py = (e.clientY - rect.top) / rect.height - 0.5;
              setStage3dTilt({
                rx: Number((-py * 20).toFixed(2)),
                ry: Number((px * 24).toFixed(2)),
              });
            }}
            onMouseLeave={() => setStage3dTilt({ rx: 4, ry: -6 })}
            className="relative w-full h-[380px] sm:h-[410px] rounded-xl overflow-hidden border border-[#6a5233] bg-[#090b10] shadow-inner select-none flex items-center justify-center"
            style={{ perspective: '980px' }}
          >
            <img
              src={arenaBg}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover opacity-75 scale-105"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-b from-black/55 via-[#0d0a12]/25 to-black/78"
            />

            <div
              key={`stage-fx-${categoryId}-${replayToken}`}
              className={`relative z-10 inline-flex items-center transition-transform duration-150 ease-out ${
                showWheel ? '-ml-4' : ''
              }`}
              style={{
                transform: `rotateX(${stage3dTilt.rx}deg) rotateY(${stage3dTilt.ry}deg)`,
              }}
            >
              <div className="relative">
                <BattleCardTile
                  card={card}
                  cachedArtMap={cachedArtMap}
                  variant="board"
                  cardScale={1.26}
                  currentHealth={card.health}
                  maxHealth={card.health}
                  ariaLabel={`Extract Y stage preview ${card.name}`}
                />
              </div>

              {showWheel && (
                <CardScrollWheel
                  selectedIndex={previewSlotIdx}
                  slots={slots}
                  shape={card.wheelShape ?? 'octagon'}
                  showRuneHalo={false}
                  haloColor={config.primaryColor}
                  inline
                  compact
                  interactive
                  onSelectSlot={(idx) => {
                    soundEngine.playClick();
                    setPreviewSlotIdx(idx);
                  }}
                />
              )}
            </div>
          </div>

          {/* Preset Reference Sheet Comparison */}
          {showPresetRef && (
            <div className="fantasy-inset rounded-xl p-3 flex flex-col gap-2">
              <div className="font-display text-[11px] font-bold tracking-wider text-amber-200">
                EXTRACT Y PRESET REFERENCE SHEET
              </div>
              <div className="rounded-lg overflow-hidden border border-[#5b472f] bg-black/60">
                <img
                  src={EXTRACT_Y_PRESET_SHEET_URL}
                  alt="Card Battlefield VFX Showcase Preset Sheet"
                  className="w-full h-auto max-h-[340px] object-contain mx-auto"
                />
              </div>
              <p className="text-[10.5px] text-[#b5a58d] leading-snug">
                Panel {meta.panelNumber} extracted directly from the preset sheet into HD 3D transparent artwork layers.
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-3.5">
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              setShowPresetRef((v) => !v);
            }}
            className="btn-bronze-stone px-3 py-1.5 rounded font-display text-[11px] font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 text-amber-300" />
            {showPresetRef ? 'HIDE PRESET SHEET' : 'COMPARE PRESET SHEET'}
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setReplayToken((t) => t + 1);
              }}
              className="btn-bronze-stone px-3.5 py-1.5 rounded font-display text-xs font-bold tracking-wider inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              REPLAY
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-bronze-gold px-4 py-1.5 rounded font-display text-xs font-bold tracking-wider cursor-pointer"
            >
              CLOSE
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
