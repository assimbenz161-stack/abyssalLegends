import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATTACK_ART_OPTIONS,
  attackArtSpec,
  cardAttackVisualSpec,
  cardWheelAttackSpec,
  computePreviewHitDamage,
  resolveBattleModeActionVisual,
} from './attackVisuals';
import { SEED_CARDS } from '../data/seedCards';

test('ATTACK_ART_OPTIONS collects both elemental beams and socket skill attack arts', () => {
  const ids = new Set(ATTACK_ART_OPTIONS.map((o) => o.id));
  assert.ok(ATTACK_ART_OPTIONS.length >= 16);
  assert.ok(ids.has('element'));
  assert.ok(ids.has('frost-beam'));
  assert.ok(ids.has('shadow-beam'));
  assert.ok(ids.has('storm-lightning'));
  assert.ok(ids.has('void-rift'));
  assert.ok(ids.has('crimson-slash'));
  assert.ok(ids.has('skull-curse'));
  assert.ok(ids.has('blood-pact'));
});

test('attackArtSpec follows card element when artId is element or omitted', () => {
  const frostSpec = attackArtSpec('element', 'FROST');
  assert.equal(frostSpec.beamColor, '#7dd3fc');
  assert.equal(frostSpec.beamSecondary, '#ffffff');
  assert.equal(frostSpec.vfxType, 'dark');

  const lightningSpec = attackArtSpec(undefined, 'LIGHTNING');
  assert.equal(lightningSpec.beamColor, '#38bdf8');
  assert.equal(lightningSpec.vfxType, 'lightning');
});

test('cardAttackVisualSpec prefers per-mode art, then card attackArt, then element', () => {
  const frostveil = SEED_CARDS.find((c) => c.id === 'card-frostveil-lvl1')!;
  const customCard = {
    ...frostveil,
    attackMode: 'curse' as const,
    attackArt: 'crimson-slash' as const,
    attackArtByMode: {
      curse: 'void-rift' as const,
    },
  };

  const curseSpec = cardAttackVisualSpec(customCard);
  assert.equal(curseSpec.id, 'void-rift');
  assert.equal(curseSpec.vfxType, 'void');

  const strikeSpec = cardAttackVisualSpec(customCard, 'strike');
  assert.equal(strikeSpec.id, 'crimson-slash');
  assert.equal(strikeSpec.vfxType, 'slash');
  assert.equal(strikeSpec.isCrit, true);
});

test('resolveBattleModeActionVisual produces distinct visuals per wheel mode', () => {
  const card = SEED_CARDS[0];

  const strikeSpec = resolveBattleModeActionVisual(card, 'strike');
  const healSpec = resolveBattleModeActionVisual(card, 'heal');
  const shieldSpec = resolveBattleModeActionVisual(card, 'shield');
  const lightningSpec = resolveBattleModeActionVisual(card, 'lightning');
  const curseSpec = resolveBattleModeActionVisual(card, 'curse');

  assert.equal(strikeSpec.vfxType, 'shield');
  assert.equal(healSpec.label, 'HEALING MODE');
  assert.equal(healSpec.beamColor, '#38bdf8');
  assert.equal(shieldSpec.label, 'SHIELD MODE');
  assert.equal(shieldSpec.beamColor, '#60a5fa');
  assert.equal(lightningSpec.label, 'CHAIN LIGHTNING');
  assert.equal(lightningSpec.isCrit, true);
  assert.equal(curseSpec.label, 'CURSE MODE');
  assert.equal(curseSpec.spawnSkulls, true);
  assert.notEqual(strikeSpec.beamColor, healSpec.beamColor);
  assert.notEqual(healSpec.beamColor, curseSpec.beamColor);
});

test('computePreviewHitDamage calculates bounded tactical preview damage', () => {
  const terrabane = SEED_CARDS[0];
  const malakor = SEED_CARDS.find((c) => c.id === 'card-malakor-lvl1') ?? SEED_CARDS[1];
  const normal = computePreviewHitDamage(terrabane, malakor, false);
  const crit = computePreviewHitDamage(terrabane, malakor, true);
  assert.ok(normal >= 45 && normal <= 520);
  assert.ok(crit > normal);
});

test('cardWheelAttackSpec applies explicit beam art for configured wheel abilities such as Draw Cards', () => {
  const terrabane = SEED_CARDS[0];
  const drawElement = {
    ...terrabane,
    attackArtByWheel: { draw: 'element' as const },
  };
  const elementBeam = cardWheelAttackSpec(drawElement, 'draw');
  assert.equal(elementBeam.beamColor, '#facc15');

  const drawWithStorm = {
    ...drawElement,
    attackArtByWheel: { draw: 'storm-lightning' as const },
  };
  const stormBeam = cardWheelAttackSpec(drawWithStorm, 'draw');
  assert.equal(stormBeam.id, 'storm-lightning');
  assert.equal(stormBeam.vfxType, 'lightning');
});

