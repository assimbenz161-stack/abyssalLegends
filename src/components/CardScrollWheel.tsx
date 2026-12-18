import React from 'react';
import type { CardWheelSlot, WheelEffectId, WheelShapeId } from '../types/game';
import {
  WHEEL_EFFECT_META,
  getCardWheelSlots,
  getSlotRequiredTurns,
  isWheelSlotActive,
  isWheelSlotUnlocked,
  resolveSlotValue,
} from '../game/effectVisuals';
import { EXTRACT_Y_TEXTURE_URLS } from '../game/battlefieldVfxExtractY';

export interface ScrollWheelSlotDef {
  id: 'strike' | 'heal' | 'shield' | 'lightning' | 'curse';
  label: string;
  modeTitle: string;
  color: string;
  secondary: string;
  glow: string;
}

export const SCROLL_WHEEL_SLOTS: ScrollWheelSlotDef[] = [
  {
    id: 'strike',
    label: 'Strike',
    modeTitle: 'STRIKE MODE',
    color: '#d97706',
    secondary: '#fbbf24',
    glow: 'rgba(251, 191, 36, 0.92)',
  },
  {
    id: 'heal',
    label: 'Heal',
    modeTitle: 'HEALING MODE',
    color: '#be123c',
    secondary: '#fb7185',
    glow: 'rgba(244, 63, 94, 0.9)',
  },
  {
    id: 'shield',
    label: 'Shield',
    modeTitle: 'SHIELD MODE',
    color: '#1d4ed8',
    secondary: '#60a5fa',
    glow: 'rgba(96, 165, 250, 0.9)',
  },
  {
    id: 'lightning',
    label: 'Lightning',
    modeTitle: 'CHAIN LIGHTNING',
    color: '#0284c7',
    secondary: '#7dd3fc',
    glow: 'rgba(56, 189, 248, 0.92)',
  },
  {
    id: 'curse',
    label: 'Curse',
    modeTitle: 'CURSE MODE',
    color: '#9333ea',
    secondary: '#d8b4fe',
    glow: 'rgba(192, 132, 252, 0.96)',
  },
];

export function getScrollWheelModeTitle(index: number, slots?: CardWheelSlot[]): string {
  if (slots && slots.length > 0) {
    return getWheelSlotTitle(slots, index);
  }
  const safeIdx =
    ((index % SCROLL_WHEEL_SLOTS.length) + SCROLL_WHEEL_SLOTS.length) % SCROLL_WHEEL_SLOTS.length;
  return SCROLL_WHEEL_SLOTS[safeIdx].modeTitle;
}

export function getWheelSlotTitle(slots: CardWheelSlot[], index: number): string {
  const safeIdx = ((index % slots.length) + slots.length) % slots.length;
  const slot = slots[safeIdx];
  if (!slot || !slot.enabled || !slot.effectId) return 'EMPTY SLOT';
  return WHEEL_EFFECT_META[slot.effectId]?.modeTitle ?? 'STRIKE MODE';
}

const HEX_CLIP = 'polygon(50% 2%, 94% 25%, 94% 75%, 50% 98%, 6% 75%, 6% 25%)';
const OCT_CLIP =
  'polygon(30% 3%, 70% 3%, 97% 30%, 97% 70%, 70% 97%, 30% 97%, 3% 70%, 3% 30%)';
const CIRCLE_CLIP = 'circle(48% at 50% 50%)';
const DIAMOND_CLIP = 'polygon(50% 2%, 98% 50%, 50% 98%, 2% 50%)';
const SHIELD_CLIP = 'polygon(50% 2%, 94% 18%, 90% 64%, 50% 98%, 10% 64%, 6% 18%)';

export const WHEEL_SHAPE_OPTIONS: {
  id: WheelShapeId;
  label: string;
  clipPath: string;
}[] = [
  { id: 'octagon', label: 'Octagon', clipPath: OCT_CLIP },
  { id: 'hexagon', label: 'Hexagon', clipPath: HEX_CLIP },
  { id: 'circle', label: 'Circle Orb', clipPath: CIRCLE_CLIP },
  { id: 'diamond', label: 'Diamond', clipPath: DIAMOND_CLIP },
  { id: 'shield', label: 'Shield', clipPath: SHIELD_CLIP },
];

export function wheelShapeClipPath(shape?: WheelShapeId): string {
  return WHEEL_SHAPE_OPTIONS.find((s) => s.id === shape)?.clipPath ?? OCT_CLIP;
}

// Horizontal curve offsets forming the C-arc alongside the card edge (top/bottom closer, middle curved out)
const ARC_X_OFFSETS = [0, 14, 21, 14, 0];

export function WheelEffectGlyph({
  effectId,
  active = true,
}: {
  effectId: WheelEffectId | 'lightning';
  active?: boolean;
}) {
  switch (effectId) {
    case 'strike':
      return (
        <svg viewBox="0 0 28 28" className="w-[64%] h-[64%]" fill="none">
          <path
            d="M19.8 4.2 L23.4 4.8 L22.2 8.4 L13.4 17.2 L10.8 14.6 Z"
            fill={active ? '#fde68a' : '#d97706'}
            stroke="#271608"
            strokeWidth="1.1"
            strokeLinejoin="round"
          />
          <path d="M21.4 6.2 L12.2 15.4" stroke="#fffbeb" strokeWidth="1" opacity="0.9" />
          <path
            d="M8.4 13.4 L14.6 19.6"
            stroke={active ? '#fbbf24' : '#d97706'}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M11 16.8 L6.2 21.6"
            stroke="#b45309"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="5.6" cy="22.2" r="1.5" fill={active ? '#fef08a' : '#d97706'} />
        </svg>
      );

    case 'draw':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          {/* Left card */}
          <rect
            x="4.5"
            y="7.2"
            width="9"
            height="13.5"
            rx="1.6"
            transform="rotate(-16 9 14)"
            fill={active ? '#78350f' : '#451a03'}
            stroke={active ? '#fde68a' : '#d97706'}
            strokeWidth="1.3"
          />
          {/* Right card */}
          <rect
            x="14.5"
            y="7.2"
            width="9"
            height="13.5"
            rx="1.6"
            transform="rotate(16 19 14)"
            fill={active ? '#78350f' : '#451a03'}
            stroke={active ? '#fde68a' : '#d97706'}
            strokeWidth="1.3"
          />
          {/* Center highlighted card */}
          <rect
            x="9.5"
            y="5.6"
            width="9.4"
            height="14.8"
            rx="1.8"
            fill={active ? '#b45309' : '#78350f'}
            stroke={active ? '#fffbeb' : '#fbbf24'}
            strokeWidth="1.4"
          />
          <path
            d="M14.2 9.4 L16.2 13 L14.2 16.6 L12.2 13 Z"
            fill={active ? '#fef08a' : '#f59e0b'}
          />
        </svg>
      );

    case 'heal':
      return (
        <svg viewBox="0 0 28 28" className="w-[66%] h-[66%]" fill="none">
          <path
            d="M14 23.6 C14 23.6 4.8 17.6 4.8 11.1 C4.8 7.7 7.5 5.3 10.6 5.3 C12.5 5.3 13.5 6.3 14 7.5 C14.5 6.3 15.5 5.3 17.4 5.3 C20.5 5.3 23.2 7.7 23.2 11.1 C23.2 17.6 14 23.6 14 23.6 Z"
            fill={active ? '#22c55e' : '#15803d'}
            stroke={active ? '#dcfce7' : '#86efac'}
            strokeWidth="1.3"
          />
          <path
            d="M14 10.4 V17.2 M10.6 13.8 H17.4"
            stroke="#f0fdf4"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'shield':
      return (
        <svg viewBox="0 0 28 28" className="w-[64%] h-[64%]" fill="none">
          <path
            d="M14 3.4 L22.4 6.8 V13.6 C22.4 18.8 18.6 22.8 14 24.7 C9.4 22.8 5.6 18.8 5.6 13.6 V6.8 Z"
            fill={active ? '#2563eb' : '#1e3a8a'}
            stroke={active ? '#dbeafe' : '#93c5fd'}
            strokeWidth="1.4"
          />
          <path
            d="M14 6.4 L19.2 8.7 V13.5 C19.2 17 16.8 19.8 14 21.1 C11.2 19.8 8.8 17 8.8 13.5 V8.7 Z"
            fill={active ? '#60a5fa' : '#3b82f6'}
            stroke="#eff6ff"
            strokeWidth="0.95"
            opacity="0.9"
          />
          <path d="M14 6.8 V20.8 M10 12.2 H18" stroke="#eff6ff" strokeWidth="1.15" opacity="0.9" />
        </svg>
      );

    case 'burn':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          <path
            d="M14.6 3.2 C16.6 6.8 19.5 8.4 20.6 12.2 C21.6 15.6 19.8 20.6 15.8 22.8 C15.2 23.1 12.8 23.6 10.6 22.4 C7.2 20.6 6.4 15.8 8.2 11.6 C9.1 9.5 10.2 8.5 10.4 6.8 C11.6 8 12.3 9.2 12.8 10.6 C13.2 8.1 13.5 5.4 14.6 3.2 Z"
            fill={active ? '#f97316' : '#c2410c'}
            stroke={active ? '#fef08a' : '#fdba74'}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M14.1 12.2 C15.5 14 16.8 15.6 16.4 18 C16.1 19.9 14.4 21.1 12.6 20.7 C11 20.3 10.2 18.6 10.8 16.6 C11.3 15 12.9 14 14.1 12.2 Z"
            fill={active ? '#fef08a' : '#fb923c'}
          />
        </svg>
      );

    case 'curse':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          {/* Curved Demon Horns */}
          <path
            d="M7.8 10.5 C5.2 9.4 4.2 6.8 5.2 4.3 C6.5 6 7.8 7.2 9.4 7.8"
            fill={active ? '#c084fc' : '#6b21a8'}
            stroke={active ? '#faf5ff' : '#d8b4fe'}
            strokeWidth="1.1"
          />
          <path
            d="M20.2 10.5 C22.8 9.4 23.8 6.8 22.8 4.3 C21.5 6 20.2 7.2 18.6 7.8"
            fill={active ? '#c084fc' : '#6b21a8'}
            stroke={active ? '#faf5ff' : '#d8b4fe'}
            strokeWidth="1.1"
          />
          {/* Skull Dome & Jaw */}
          <path
            d="M14 6.5 C9.4 6.5 6.8 9.6 6.8 13.6 C6.8 16.2 8.2 18.2 9.8 19.4 V22.8 H18.2 V19.4 C19.8 18.2 21.2 16.2 21.2 13.6 C21.2 9.6 18.6 6.5 14 6.5 Z"
            fill={active ? '#e9d5ff' : '#9333ea'}
            stroke={active ? '#ffffff' : '#d8b4fe'}
            strokeWidth="1.2"
          />
          <circle cx="11.2" cy="13.8" r="1.8" fill="#1e0635" />
          <circle cx="16.8" cy="13.8" r="1.8" fill="#1e0635" />
          <circle cx="11.2" cy="13.8" r="0.7" fill="#f0abfc" />
          <circle cx="16.8" cy="13.8" r="0.7" fill="#f0abfc" />
          <path d="M12 20 V22.6 M14 20 V22.6 M16 20 V22.6" stroke="#1e0635" strokeWidth="1.2" />
        </svg>
      );

    case 'poison':
      return (
        <svg viewBox="0 0 28 28" className="w-[66%] h-[66%]" fill="none">
          <path
            d="M14 3.4 C17.5 8.2 21.2 12.1 21.2 16.5 C21.2 20.8 18 24.2 14 24.2 C10 24.2 6.8 20.8 6.8 16.5 C6.8 12.1 10.5 8.2 14 3.4 Z"
            fill={active ? '#22c55e' : '#15803d'}
            stroke={active ? '#dcfce7' : '#86efac'}
            strokeWidth="1.3"
          />
          <circle cx="11.5" cy="17.2" r="1.4" fill="#bbf7d0" />
          <circle cx="16.4" cy="15.2" r="1.1" fill="#bbf7d0" />
          <circle cx="14.6" cy="19.6" r="0.9" fill="#f0fdf4" />
        </svg>
      );

    case 'acidic-corrosion':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          <rect
            x="6.5"
            y="4.5"
            width="15"
            height="19"
            rx="2"
            fill="#0d1f14"
            stroke={active ? '#a3e635' : '#65a30d'}
            strokeWidth="1.4"
          />
          <path
            d="M5.5 9 L6.5 4.5 H11 M17 4.5 H21.5 L22.5 9.5 M22.5 18 L21.5 23.5 H16.5 M11.5 23.5 H6.5 L5.5 18.5"
            stroke={active ? '#d9f99d' : '#a3e635'}
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="13.5" r="2.6" fill={active ? '#84cc16' : '#4d7c0f'} />
          <circle cx="14" cy="13.5" r="1.1" fill="#ecfccb" />
          <circle cx="7.5" cy="6.2" r="1" fill="#d9f99d" />
          <circle cx="20.6" cy="21.8" r="1" fill="#bef264" />
        </svg>
      );

    case 'drain':
      return (
        <svg viewBox="0 0 28 28" className="w-[66%] h-[66%]" fill="none">
          <circle
            cx="14"
            cy="14"
            r="8.8"
            stroke={active ? '#e9d5ff' : '#a855f7'}
            strokeWidth="1.6"
            strokeDasharray="4 2"
            fill={active ? '#4c1d95' : '#2e1065'}
          />
          <path
            d="M14 7.5 C17.6 7.5 20.5 10.4 20.5 14 C20.5 17.6 17.6 20.5 14 20.5 C11.4 20.5 9.2 18.4 9.2 15.8 C9.2 13.7 10.9 12 13 12 C14.6 12 15.8 13.2 15.8 14.8"
            stroke={active ? '#f3e8ff' : '#c084fc'}
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="13.8" cy="14.4" r="1.8" fill={active ? '#ffffff' : '#d8b4fe'} />
        </svg>
      );

    case 'blood':
      return (
        <svg viewBox="0 0 28 28" className="w-[66%] h-[66%]" fill="none">
          <path
            d="M14 3.4 C17.8 8.4 21.4 12.6 21.4 16.9 C21.4 21 18.1 24.3 14 24.3 C9.9 24.3 6.6 21 6.6 16.9 C6.6 12.6 10.2 8.4 14 3.4 Z"
            fill={active ? '#ef4444' : '#991b1b'}
            stroke={active ? '#fecaca' : '#f87171'}
            strokeWidth="1.3"
          />
          <path
            d="M10.4 15.6 C10.4 18.4 12.1 20.2 14 20.4"
            stroke="#fee2e2"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'fury':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          <path
            d="M6.2 7.2 L12.4 13.4 M21.8 7.2 L15.6 13.4 M7.8 20.8 L20.2 8.4 M20.2 20.8 L7.8 8.4"
            stroke={active ? '#fed7aa' : '#fb923c'}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <polygon
            points="14,5 17.5,11 14,15 10.5,11"
            fill={active ? '#f97316' : '#c2410c'}
            stroke={active ? '#fff7ed' : '#fdba74'}
            strokeWidth="1.1"
          />
        </svg>
      );

    case 'thorns':
      return (
        <svg viewBox="0 0 28 28" className="w-[66%] h-[66%]" fill="none">
          <path
            d="M14 4.2 L21.4 7.4 V13.8 C21.4 18.6 18.2 22.3 14 24.1 C9.8 22.3 6.6 18.6 6.6 13.8 V7.4 Z"
            fill={active ? '#b45309' : '#78350f'}
            stroke={active ? '#fde68a' : '#f59e0b'}
            strokeWidth="1.3"
          />
          <path
            d="M6.6 10.5 L3.6 9 M21.4 10.5 L24.4 9 M6.8 16 L3.8 16.8 M21.2 16 L24.2 16.8 M14 4.2 V2"
            stroke={active ? '#fef08a' : '#fbbf24'}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'crit':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          <path
            d="M14 3.2 L16.7 10.5 L24.2 8.8 L18.5 14.5 L22.5 21.8 L15.2 18.2 L10.2 24.2 L10.8 16.4 L3.8 14 L10.6 10.8 Z"
            fill={active ? '#ef4444' : '#991b1b'}
            stroke={active ? '#fee2e2' : '#fca5a5'}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'summon-burst':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          <polygon
            points="14,2.8 16.8,10.2 24.6,10.2 18.2,14.9 20.6,22.6 14,17.8 7.4,22.6 9.8,14.9 3.4,10.2 11.2,10.2"
            fill={active ? '#c084fc' : '#7e22ce'}
            stroke={active ? '#faf5ff' : '#d8b4fe'}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="13.8" r="2.6" fill={active ? '#ffffff' : '#e9d5ff'} />
        </svg>
      );

    case 'summon-bless':
      return (
        <svg viewBox="0 0 28 28" className="w-[66%] h-[66%]" fill="none">
          <ellipse
            cx="14"
            cy="7.4"
            rx="6.6"
            ry="2.2"
            stroke={active ? '#fef08a' : '#eab308'}
            strokeWidth="1.8"
          />
          <path
            d="M9.5 12 H18.5 L16.6 19.2 C16.2 20.8 15.2 21.8 14 21.8 C12.8 21.8 11.8 20.8 11.4 19.2 Z"
            fill={active ? '#facc15' : '#a16207'}
            stroke={active ? '#fef9c3' : '#fde047'}
            strokeWidth="1.2"
          />
          <path d="M14 21.8 V24.5 M10.5 24.5 H17.5" stroke={active ? '#fef08a' : '#eab308'} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );

    case 'transform':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          <polygon
            points="14,3.2 22.8,14 14,24.8 5.2,14"
            fill={active ? '#0284c7' : '#0c4a6e'}
            stroke={active ? '#fde047' : '#7dd3fc'}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M14 7.4 L18.4 11.8 M14 7.4 L9.6 11.8 M14 7.4 V20.4"
            stroke={active ? '#fef9c3' : '#bae6fd'}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="14" r="2.2" fill={active ? '#fef08a' : '#38bdf8'} />
        </svg>
      );

    case 'drag':
      return (
        <svg viewBox="0 0 28 28" className="w-[68%] h-[68%]" fill="none">
          <path
            d="M14 3.5 V24.5 M3.5 14 H24.5"
            stroke={active ? '#99f6e4' : '#2dd4bf'}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path
            d="M11 6.5 L14 3.5 L17 6.5 M11 21.5 L14 24.5 L17 21.5 M6.5 11 L3.5 14 L6.5 17 M21.5 11 L24.5 14 L21.5 17"
            stroke={active ? '#f0fdfa' : '#5eead4'}
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="14" r="2.4" fill={active ? '#f0fdfa' : '#5eead4'} />
        </svg>
      );

    case 'super-power':
      return (
        <svg viewBox="0 0 28 28" className="w-[70%] h-[70%]" fill="none">
          <path
            d="M4.2 18.4 L11.5 11.4 L9.8 8.8 L19.2 4.6 L23.4 9.8 L19.8 18.6 L16.8 16.9 L9.8 23.6 Z"
            fill={active ? '#f97316' : '#c2410c'}
            stroke={active ? '#fef08a' : '#fdba74'}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <circle
            cx="17.2"
            cy="11.2"
            r="4.2"
            fill={active ? '#fef08a' : '#fb923c'}
            stroke="#7c2d12"
            strokeWidth="1"
          />
          <circle cx="7.4" cy="20.6" r="1.6" fill={active ? '#fde047' : '#f97316'} />
        </svg>
      );

    case 'upgrade-super-power':
      return (
        <svg viewBox="0 0 28 28" className="w-[70%] h-[70%]" fill="none">
          <path
            d="M6.4 13.6 L14 6.2 L21.6 13.6"
            stroke={active ? '#fef08a' : '#fbbf24'}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M6.4 20.6 L14 13.2 L21.6 20.6"
            stroke={active ? '#f97316' : '#d97706'}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="14" cy="22.8" r="2.1" fill={active ? '#fef9c3' : '#f59e0b'} />
        </svg>
      );

    case 'overcharge':
    case 'lightning':
    default:
      return (
        <svg viewBox="0 0 28 28" className="w-[66%] h-[66%]" fill="none">
          <path
            d="M16.4 2.8 L7.4 14.8 H13.4 L11.2 25.2 L21 12.6 H14.8 Z"
            fill={active ? '#67e8f9' : '#0891b2'}
            stroke={active ? '#ffffff' : '#a5f3fc'}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M15.2 6 L10.1 13.8 H14.1 L12.7 21.4 L18.3 13.6 H14.3 Z"
            fill={active ? '#ecfeff' : '#22d3ee'}
            opacity="0.9"
          />
        </svg>
      );
  }
}

/** Glowing octagonal emblem badge cloned from the Effect Gallery screenshots. */
export const WheelEffectBadge: React.FC<{
  effectId: WheelEffectId;
  size?: 'sm' | 'md' | 'lg';
}> = ({ effectId, size = 'md' }) => {
  const meta = WHEEL_EFFECT_META[effectId];
  const dims =
    size === 'lg' ? 'w-14 h-14' : size === 'sm' ? 'w-8 h-8' : 'w-11 h-11';

  return (
    <div
      className={`relative ${dims} flex items-center justify-center shrink-0`}
      style={{
        filter: `drop-shadow(0 0 ${size === 'lg' ? '12px' : '7px'} ${meta.glow})`,
      }}
    >
      <div
        className="w-full h-full flex items-center justify-center p-[2.5px]"
        style={{
          clipPath: OCT_CLIP,
          background: `linear-gradient(155deg, ${meta.secondary} 0%, ${meta.color} 58%, #16111e 100%)`,
        }}
      >
        <div
          className="w-full h-full flex items-center justify-center"
          style={{
            clipPath: OCT_CLIP,
            background: `radial-gradient(circle at 50% 42%, ${meta.color}aa 0%, #15121a 72%, #0a090e 100%)`,
          }}
        >
          <WheelEffectGlyph effectId={effectId} active />
        </div>
      </div>
    </div>
  );
};

interface CardScrollWheelProps {
  selectedIndex: number;
  slots?: CardWheelSlot[];
  shape?: WheelShapeId;
  showRuneHalo?: boolean;
  haloColor?: string;
  alignLeft?: boolean;
  anchorOffsetX?: number;
  anchorOffsetY?: number;
  compact?: boolean;
  inline?: boolean;
  interactive?: boolean;
  turnsSurvived?: number;
  onSelectSlot?: (index: number) => void;
  onHoldStartSlot?: (index: number, e: React.MouseEvent<HTMLButtonElement>) => void;
  onHoldEndSlot?: (index: number) => void;
}

/**
 * Dark-fantasy curved scroll wheel displayed beside a field card or studio preview.
 * Supports selectable node shapes (octagon, hexagon, circle, diamond, shield) and renders
 * the Extract Y arcane rune halo centered cleanly on the active socket.
 */
export const CardScrollWheel: React.FC<CardScrollWheelProps> = ({
  selectedIndex,
  slots,
  shape = 'octagon',
  showRuneHalo = true,
  haloColor,
  alignLeft = false,
  anchorOffsetX = 0,
  anchorOffsetY = 0,
  compact = false,
  inline = false,
  interactive = false,
  turnsSurvived,
  onSelectSlot,
  onHoldStartSlot,
  onHoldEndSlot,
}) => {
  const resolvedSlots: CardWheelSlot[] =
    slots && slots.length === 5
      ? slots
      : getCardWheelSlots(null).map((slot, i) => ({
          ...slot,
          effectId:
            i === 0
              ? 'strike'
              : i === 1
              ? 'heal'
              : i === 2
              ? 'shield'
              : i === 3
              ? 'overcharge'
              : 'curse',
          enabled: true,
        }));

  const safeIndex =
    ((selectedIndex % resolvedSlots.length) + resolvedSlots.length) % resolvedSlots.length;
  const activeSlot = resolvedSlots[safeIndex];
  const activeModeAttr = activeSlot?.enabled && activeSlot.effectId ? activeSlot.effectId : 'empty';
  const nodeClipPath = wheelShapeClipPath(shape);

  const containerStyle: React.CSSProperties = inline
    ? undefined!
    : {
        transform: `translate3d(${alignLeft ? -anchorOffsetX : anchorOffsetX}px, ${anchorOffsetY}px, 88px) translateY(-50%) scale(var(--scroll-wheel-scale, 1))`,
        opacity: 'var(--scroll-wheel-opacity, 1)' as unknown as number,
        transformOrigin: alignLeft ? 'right center' : 'left center',
      };

  return (
    <div
      data-testid="card-scroll-wheel"
      data-selected-index={safeIndex}
      data-selected-mode={activeModeAttr}
      data-wheel-shape={shape}
      aria-hidden={interactive ? undefined : 'true'}
      style={containerStyle}
      className={`${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      } ${
        inline
          ? 'relative z-[85] select-none shrink-0 ml-1.5 pr-5'
          : `absolute top-1/2 z-[85] select-none transition-transform duration-150 ${
              alignLeft ? 'right-[calc(100%+4px)]' : 'left-[calc(100%+4px)]'
            }`
      }`}
    >
      <div
        className={`animate-scroll-wheel relative flex flex-col items-center gap-1.5 py-1 ${
          compact ? 'scale-[0.86]' : 'scale-95 sm:scale-100'
        }`}
      >
        {/* Curved Metallic Dark-Bronze Arc Rail */}
        <svg
          viewBox="0 0 64 210"
          className={`pointer-events-none absolute -top-1 -bottom-1 w-14 h-[calc(100%+8px)] ${
            alignLeft ? 'right-0 -scale-x-100' : 'left-0'
          }`}
          fill="none"
        >
          <path
            d="M 10 18 Q 52 105 10 192"
            stroke="#0d0b0e"
            strokeWidth="6.5"
            strokeLinecap="round"
            opacity="0.92"
          />
          <path
            d="M 10 18 Q 52 105 10 192"
            stroke="#786346"
            strokeWidth="3.2"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M 10 18 Q 52 105 10 192"
            stroke="#d4a964"
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>

        {resolvedSlots.map((slot, idx) => {
          const active = isWheelSlotActive(slot);
          const effectId = active ? slot.effectId! : null;
          const meta = effectId ? WHEEL_EFFECT_META[effectId] : null;
          const unlocked = !active || isWheelSlotUnlocked(slot, turnsSurvived);
          const reqTurns = effectId === 'transform' ? getSlotRequiredTurns(slot) : 0;
          const isSelected = idx === safeIndex && active && unlocked;
          const xCurve = ARC_X_OFFSETS[idx] ?? 0;
          const tx = alignLeft ? -xCurve : xCurve;
          const activeGlow = haloColor ?? meta?.glow ?? 'rgba(168,85,247,0.9)';

          const nodeContent = (
            <div
              className="relative w-9 h-9 flex items-center justify-center"
              style={{
                clipPath: nodeClipPath,
                background: !active
                  ? 'linear-gradient(155deg, #3c404b 0%, #1d2027 60%, #101216 100%)'
                  : !unlocked
                  ? 'linear-gradient(155deg, #525866 0%, #262932 60%, #111318 100%)'
                  : isSelected && meta
                  ? `linear-gradient(155deg, ${meta.secondary} 0%, ${meta.color} 55%, #190d26 100%)`
                  : 'linear-gradient(155deg, #8b7e6b 0%, #37322c 55%, #171514 100%)',
                padding: '2.5px',
              }}
            >
              {/* Inner Dark Beveled Socket Well */}
              <div
                className="w-full h-full flex items-center justify-center"
                style={{
                  clipPath: nodeClipPath,
                  background: !active
                    ? 'radial-gradient(circle at 50% 42%, #181a20 0%, #0d0e13 85%)'
                    : !unlocked
                    ? 'radial-gradient(circle at 50% 42%, #1f222c 0%, #0d0f14 85%)'
                    : isSelected && meta
                    ? `radial-gradient(circle at 50% 42%, ${meta.color}cc 0%, #1d102b 78%, #0c0812 100%)`
                    : 'radial-gradient(circle at 50% 35%, #2b2926 0%, #171619 75%, #0e0e13 100%)',
                }}
              >
                {active && effectId ? (
                  <div className={`w-full h-full flex items-center justify-center ${!unlocked ? 'opacity-45 grayscale-[35%]' : ''}`}>
                    <WheelEffectGlyph effectId={effectId} active={isSelected} />
                  </div>
                ) : (
                  <svg viewBox="0 0 28 28" className="w-[52%] h-[52%]" fill="none">
                    <circle
                      cx="14"
                      cy="14"
                      r="8"
                      stroke="#343844"
                      strokeWidth="1.3"
                      strokeDasharray="2.5 2"
                      opacity="0.7"
                    />
                  </svg>
                )}
              </div>
            </div>
          );

          return (
            <div
              key={`slot-${slot.slotNumber}`}
              data-testid={`scroll-wheel-node-${effectId ?? `empty-${slot.slotNumber}`}`}
              data-slot-number={slot.slotNumber}
              data-empty={active ? 'false' : 'true'}
              data-locked={active && !unlocked ? 'true' : 'false'}
              data-selected={isSelected ? 'true' : 'false'}
              style={{
                transform: `translate3d(${tx}px, 0px, ${isSelected ? 26 : active ? 10 : 4}px) scale(${
                  isSelected ? 1.24 : active && unlocked ? 0.94 : 0.86
                })`,
                transformStyle: 'preserve-3d',
                opacity: !active ? 0.72 : !unlocked ? 0.62 : 1,
                filter:
                  isSelected && meta
                    ? `drop-shadow(0 0 12px ${meta.glow}) drop-shadow(0 4px 10px rgba(0,0,0,0.95))`
                    : 'drop-shadow(0 3px 6px rgba(0,0,0,0.9))',
              }}
              className={`relative flex items-center justify-center transition-all duration-200 ${
                isSelected ? 'z-20' : 'z-10'
              }`}
            >
              {active && !unlocked && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-1 left-1/2 -translate-x-1/2 z-30 w-4 h-4 rounded-full bg-[#0b0e14]/95 border border-slate-500/70 flex items-center justify-center shadow"
                >
                  <svg viewBox="0 0 16 16" className="w-2.5 h-2.5 text-slate-300" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="3.5" y="7" width="9" height="6.5" rx="1.2" />
                    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                  </svg>
                </span>
              )}

              {interactive && onSelectSlot ? (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    if (e.button !== 0 || !active || !unlocked) return;
                    if (effectId === 'super-power' && onHoldStartSlot) {
                      e.preventDefault();
                      e.stopPropagation();
                      onHoldStartSlot(idx, e);
                    }
                  }}
                  onMouseUp={() => {
                    if (effectId === 'super-power' && onHoldEndSlot) {
                      onHoldEndSlot(idx);
                    }
                  }}
                  onClick={(e) => {
                    if (effectId === 'super-power' && onHoldStartSlot) {
                      e.preventDefault();
                      e.stopPropagation();
                      return;
                    }
                    onSelectSlot(idx);
                  }}
                  disabled={!active || !unlocked}
                  title={
                    !active
                      ? `Slot ${slot.slotNumber}: Empty Slot`
                      : !unlocked
                        ? `Slot ${slot.slotNumber}: Locked — Survive ${reqTurns} Turns (${turnsSurvived ?? 0}/${reqTurns})`
                        : meta
                          ? effectId === 'super-power'
                            ? `Slot ${slot.slotNumber}: ${meta.label} — Hold Left-Click to charge & launch rocks!`
                            : `Slot ${slot.slotNumber}: ${meta.label} (${meta.formatShortDetail(
                                resolveSlotValue(slot)
                              )})`
                          : `Slot ${slot.slotNumber}`
                  }
                  className={
                    active && unlocked ? 'cursor-pointer focus:outline-none' : 'cursor-not-allowed'
                  }
                >
                  {nodeContent}
                </button>
              ) : (
                nodeContent
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};