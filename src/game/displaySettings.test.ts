import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CARD_DISPLAY_SETTINGS,
  cardDisplaySettingsFromSettings,
  isFieldCardHoverScaleDisabled,
  isFieldRarityEffectDisabled,
  isRarityEffectButtonDisabled,
  shouldShowCardSubtitle,
  shouldShowHandCardName,
} from './displaySettings';
import { DEFAULT_SETTINGS, sanitizeSettings } from './cardLogic';

test('cardDisplaySettingsFromSettings defaults to showing subtitles with field rarity disabled and global rarity enabled', () => {
  assert.deepEqual(cardDisplaySettingsFromSettings(undefined), DEFAULT_CARD_DISPLAY_SETTINGS);
  assert.deepEqual(cardDisplaySettingsFromSettings({}), DEFAULT_CARD_DISPLAY_SETTINGS);
  assert.deepEqual(
    cardDisplaySettingsFromSettings({
      disableSubtitleInHand: true,
      disableNameInHand: true,
      disableSubtitleInField: true,
      disableFieldCardHoverScale: true,
      disableRarityEffectInField: false,
      disableRarityEffectButton: true,
    }),
    {
      disableSubtitleInHand: true,
      disableNameInHand: true,
      disableSubtitleInField: true,
      disableFieldCardHoverScale: true,
      disableRarityEffectInField: false,
      disableRarityEffectButton: true,
      heroNoAttack: false,
      heroNames: DEFAULT_CARD_DISPLAY_SETTINGS.heroNames,
    }
  );
});

test('shouldShowCardSubtitle honors hand/field toggles independently; previews hide only when both disabled', () => {
  const handOnly = { disableSubtitleInHand: true, disableSubtitleInField: false };
  assert.equal(shouldShowCardSubtitle(handOnly, 'hand'), false);
  assert.equal(shouldShowCardSubtitle(handOnly, 'field'), true);
  assert.equal(shouldShowCardSubtitle(handOnly, 'preview'), true);

  const fieldOnly = { disableSubtitleInHand: false, disableSubtitleInField: true };
  assert.equal(shouldShowCardSubtitle(fieldOnly, 'hand'), true);
  assert.equal(shouldShowCardSubtitle(fieldOnly, 'field'), false);
  assert.equal(shouldShowCardSubtitle(fieldOnly, 'preview'), true);

  const both = { disableSubtitleInHand: true, disableSubtitleInField: true };
  assert.equal(shouldShowCardSubtitle(both, 'preview'), false);
  assert.equal(shouldShowCardSubtitle(undefined, 'hand'), true);
  assert.equal(shouldShowCardSubtitle(undefined, 'field'), true);
  assert.equal(shouldShowCardSubtitle(undefined, 'preview'), true);
});

test('isFieldCardHoverScaleDisabled reflects disableFieldCardHoverScale (field card scale on hover)', () => {
  assert.equal(isFieldCardHoverScaleDisabled({ disableFieldCardHoverScale: true }), true);
  assert.equal(isFieldCardHoverScaleDisabled({ disableFieldCardHoverScale: false }), false);
  assert.equal(isFieldCardHoverScaleDisabled(undefined), false);
  assert.equal(isFieldCardHoverScaleDisabled({}), false);
});

test('isFieldRarityEffectDisabled defaults to true and honors explicit false', () => {
  assert.equal(isFieldRarityEffectDisabled(undefined), true);
  assert.equal(isFieldRarityEffectDisabled({}), true);
  assert.equal(isFieldRarityEffectDisabled({ disableRarityEffectInField: true }), true);
  assert.equal(isFieldRarityEffectDisabled({ disableRarityEffectInField: false }), false);
});

test('isRarityEffectButtonDisabled reflects the toggle', () => {
  assert.equal(isRarityEffectButtonDisabled({ disableRarityEffectButton: true }), true);
  assert.equal(isRarityEffectButtonDisabled({ disableRarityEffectButton: false }), false);
  assert.equal(isRarityEffectButtonDisabled(undefined), false);
});

test('shouldShowHandCardName reflects disableNameInHand (name text in hand)', () => {
  assert.equal(shouldShowHandCardName({ disableNameInHand: true }), false);
  assert.equal(shouldShowHandCardName({ disableNameInHand: false }), true);
  assert.equal(shouldShowHandCardName(undefined), true);
  assert.equal(shouldShowHandCardName({}), true);
});

test('sanitizeSettings defaults and preserves the new display toggles; card-display section starts collapsed', () => {
  const fresh = sanitizeSettings({});
  assert.equal(fresh.disableSubtitleInHand, false);
  assert.equal(fresh.disableNameInHand, false);
  assert.equal(fresh.disableSubtitleInField, false);
  assert.equal(fresh.disableFieldCardHoverScale, false);
  assert.equal(fresh.disableRarityEffectInField, true);
  assert.equal(fresh.disableRarityEffectButton, false);
  assert.equal(DEFAULT_SETTINGS.disableSubtitleInHand, false);
  assert.equal(DEFAULT_SETTINGS.disableNameInHand, false);
  assert.equal(DEFAULT_SETTINGS.disableFieldCardHoverScale, false);
  assert.equal(DEFAULT_SETTINGS.disableRarityEffectInField, true);
  assert.equal(DEFAULT_SETTINGS.optionsSectionsOpen['card-display'], false);

  const restored = sanitizeSettings({
    disableSubtitleInHand: true,
    disableNameInHand: true,
    disableFieldCardHoverScale: true,
    disableRarityEffectInField: false,
    disableRarityEffectButton: true,
  });
  assert.equal(restored.disableSubtitleInHand, true);
  assert.equal(restored.disableNameInHand, true);
  assert.equal(restored.disableSubtitleInField, false);
  assert.equal(restored.disableFieldCardHoverScale, true);
  assert.equal(restored.disableRarityEffectInField, false);
  assert.equal(restored.disableRarityEffectButton, true);
});
