import type { GameSettings, HeroRoleProfile } from '../types/game';
import { DEFAULT_HERO_NAMES } from './heroLogic';

/**
 * Card-display toggles derived from GameSettings (Options → Card Text & Effect Button).
 * - disableSubtitleInHand: hide subtitle text on cards in hand
 * - disableNameInHand: hide the card name text (e.g. "TERRABANE LV1") on hand cards
 * - disableSubtitleInField: hide subtitle text on cards on the field
 * - disableFieldCardHoverScale: field cards never scale/lift/tilt on hover
 *   ("FIELD CARD SCALE ON HOVER" off) — hovering a field card is inert and
 *   never triggers tilt re-renders
 * - disableRarityEffectInField: rarity/crest button on field cards & heroes
 *   cannot open or display the effect text overlay (default true)
 * - disableRarityEffectButton: rarity/crest button no longer toggles the effect
 *   overlay anywhere (hand, field, small/normal/big previews)
 * - heroNoAttack: hides Attack stat & icon on designated Hero cards when unarmed (0 Attack)
 */
export interface CardDisplaySettings {
  disableSubtitleInHand: boolean;
  disableNameInHand: boolean;
  disableSubtitleInField: boolean;
  disableFieldCardHoverScale: boolean;
  disableRarityEffectInField: boolean;
  disableRarityEffectButton: boolean;
  heroNoAttack: boolean;
  heroOverridesEnabled: boolean;
  heroNames: readonly string[];
  heroCardIds?: readonly string[];
  heroProfilesByCardId?: Record<string, HeroRoleProfile>;
  spellHandWidthScale: number;
  spellHandHeightScale: number;
  spellHighlightThickness: number;
}

export const DEFAULT_CARD_DISPLAY_SETTINGS: CardDisplaySettings = {
  disableSubtitleInHand: false,
  disableNameInHand: false,
  disableSubtitleInField: false,
  disableFieldCardHoverScale: false,
  disableRarityEffectInField: true,
  disableRarityEffectButton: false,
  heroNoAttack: false,
  heroOverridesEnabled: true,
  heroNames: DEFAULT_HERO_NAMES,
  heroCardIds: undefined,
  heroProfilesByCardId: undefined,
  spellHandWidthScale: 1.0,
  spellHandHeightScale: 1.0,
  spellHighlightThickness: 1.5,
};

export function cardDisplaySettingsFromSettings(
  settings: Partial<GameSettings> | null | undefined
): CardDisplaySettings {
  return {
    disableSubtitleInHand: Boolean(settings?.disableSubtitleInHand),
    disableNameInHand: Boolean(settings?.disableNameInHand),
    disableSubtitleInField: Boolean(settings?.disableSubtitleInField),
    disableFieldCardHoverScale: Boolean(settings?.disableFieldCardHoverScale),
    disableRarityEffectInField:
      typeof settings?.disableRarityEffectInField === 'boolean'
        ? settings.disableRarityEffectInField
        : true,
    disableRarityEffectButton: Boolean(settings?.disableRarityEffectButton),
    heroNoAttack: Boolean(settings?.heroConfig?.heroNoAttack),
    heroOverridesEnabled:
      typeof settings?.heroConfig?.heroOverridesEnabled === 'boolean'
        ? settings.heroConfig.heroOverridesEnabled
        : true,
    heroNames: settings?.heroConfig?.heroNames ?? DEFAULT_HERO_NAMES,
    heroCardIds: settings?.heroConfig?.heroCardIds,
    heroProfilesByCardId: settings?.heroConfig?.heroProfilesByCardId,
    spellHandWidthScale: Math.max(0.7, Math.min(1.5, settings?.spellHandWidthScale ?? 1.0)),
    spellHandHeightScale: Math.max(0.7, Math.min(1.5, settings?.spellHandHeightScale ?? 1.0)),
    spellHighlightThickness: Math.max(0, Math.min(6, settings?.spellHighlightThickness ?? 1.5)),
  };
}

/**
 * Where a rendered card sits:
 * - 'hand': in-hand cards (+ hand-origin previews)
 * - 'field': battlefield cards (+ field-origin previews, heroes)
 * - 'preview': standalone previews with no hand/field origin (library, forge,
 *   tutorial, inspect popovers) — hidden only when disabled in BOTH places.
 */
export type CardSubtitleContext = 'hand' | 'field' | 'preview';

export function shouldShowCardSubtitle(
  settings: Partial<CardDisplaySettings> | null | undefined,
  context: CardSubtitleContext
): boolean {
  if (context === 'hand') return !settings?.disableSubtitleInHand;
  if (context === 'field') return !settings?.disableSubtitleInField;
  return !(settings?.disableSubtitleInHand && settings?.disableSubtitleInField);
}

/** Hand cards only: hide the always-visible name plate printed over the artwork. */
export function shouldShowHandCardName(
  settings: Partial<CardDisplaySettings> | null | undefined
): boolean {
  return !settings?.disableNameInHand;
}

/**
 * Field cards only: true when "FIELD CARD SCALE ON HOVER" is switched off —
 * battlefield cards then never scale, lift or tilt on hover, and hovering
 * them never triggers tilt re-renders.
 */
export function isFieldCardHoverScaleDisabled(
  settings: Partial<CardDisplaySettings> | null | undefined
): boolean {
  return Boolean(settings?.disableFieldCardHoverScale);
}

export function isFieldRarityEffectDisabled(
  settings: Partial<CardDisplaySettings> | null | undefined
): boolean {
  return typeof settings?.disableRarityEffectInField === 'boolean'
    ? settings.disableRarityEffectInField
    : true;
}

export function isRarityEffectButtonDisabled(
  settings: Partial<CardDisplaySettings> | null | undefined
): boolean {
  return Boolean(settings?.disableRarityEffectButton);
}
