import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  EXTRACT_Y_CATEGORIES,
  EXTRACT_Y_TEXTURE_URLS,
} from '../game/battlefieldVfxExtractY';
import {
  BUILTIN_EXTRACT_Y_PRESETS,
  MALAKOR_SUMMON_GIF_URL,
  MALAKOR_SUMMON_RGBA_SHEET_URL,
  MALAKOR_SUMMON_SHEET_URL,
  MALAKOR_SUMMON_STAGES,
  TERRABANE_ABILITY_DRAW_GIF_URL,
  TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
  TERRABANE_ABILITY_DRAW_SHEET_URL,
  TERRABANE_ABILITY_DRAW_STAGES,
  TERRABANE_ATTACK_GIF_URL,
  TERRABANE_ATTACK_RGBA_SHEET_URL,
  TERRABANE_ATTACK_SHEET_URL,
  TERRABANE_ATTACK_STAGES,
  TERRABANE_SUMMON_GIF_URL,
  TERRABANE_SUMMON_RGBA_SHEET_URL,
  TERRABANE_SUMMON_SHEET_URL,
  TERRABANE_SUMMON_STAGES,
} from '../game/attackSequences';

test('Extract Y tutorial data exposes all 6 HD 3D Battlefield VFX categories', () => {
  assert.equal(EXTRACT_Y_CATEGORIES.length, 6);
  const ids = EXTRACT_Y_CATEGORIES.map((c) => c.id);
  assert.deepEqual(ids, [
    'summoning-effect',
    'ability-trigger-effect',
    'death-effect',
    'touched-by-effect',
    'scroll-wheel-interaction',
    'effect-impact',
  ]);

  EXTRACT_Y_CATEGORIES.forEach((cat, idx) => {
    assert.equal(cat.panelNumber, idx + 1);
    assert.ok(cat.title.length > 0);
    assert.ok(cat.badgeLabel.length > 0);
    assert.ok(cat.extractedComponents.length >= 2, `Panel ${cat.panelNumber} should list extracted components`);
    assert.ok(cat.presets.length >= 2, `Panel ${cat.panelNumber} should provide preset color schemes`);
  });
});

test('Extract Y textures resolve to real valid PNG assets on disk in public/', () => {
  const keys = Object.keys(EXTRACT_Y_TEXTURE_URLS) as (keyof typeof EXTRACT_Y_TEXTURE_URLS)[];
  assert.equal(keys.length, 12);

  keys.forEach((key) => {
    const url = EXTRACT_Y_TEXTURE_URLS[key];
    const absPath = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(absPath), `Texture ${key} missing at ${absPath}`);
    const stat = fs.statSync(absPath);
    assert.ok(stat.size > 500, `Texture ${key} should be a non-empty image file`);
  });
});

test('Extract Y attack, summon, and ability sequence assets (Terrabane & Malakor 6 stages, clean GIFs, RGBA strips) exist', () => {
  assert.equal(TERRABANE_ATTACK_STAGES.length, 6);
  assert.equal(TERRABANE_SUMMON_STAGES.length, 6);
  assert.equal(MALAKOR_SUMMON_STAGES.length, 6);
  assert.equal(TERRABANE_ABILITY_DRAW_STAGES.length, 6);
  assert.equal(BUILTIN_EXTRACT_Y_PRESETS.length, 3);

  for (const url of [
    TERRABANE_ATTACK_GIF_URL,
    TERRABANE_ATTACK_RGBA_SHEET_URL,
    TERRABANE_ATTACK_SHEET_URL,
    TERRABANE_SUMMON_GIF_URL,
    TERRABANE_SUMMON_RGBA_SHEET_URL,
    TERRABANE_SUMMON_SHEET_URL,
    MALAKOR_SUMMON_GIF_URL,
    MALAKOR_SUMMON_RGBA_SHEET_URL,
    MALAKOR_SUMMON_SHEET_URL,
    TERRABANE_ABILITY_DRAW_GIF_URL,
    TERRABANE_ABILITY_DRAW_RGBA_SHEET_URL,
    TERRABANE_ABILITY_DRAW_SHEET_URL,
  ]) {
    const disk = path.join(process.cwd(), 'public', url);
    assert.ok(fs.existsSync(disk), `Missing Extract Y asset at ${disk}`);
  }
});

test('Extract Y tutorial categories match required 6 battlefield layer specifications', () => {
  const categoryIds = EXTRACT_Y_CATEGORIES.map((c) => c.id);
  assert.equal(categoryIds.length, 6);
  assert.ok(categoryIds.includes('summoning-effect'));
  assert.ok(categoryIds.includes('ability-trigger-effect'));
  assert.ok(categoryIds.includes('death-effect'));
  assert.ok(categoryIds.includes('touched-by-effect'));
  assert.ok(categoryIds.includes('scroll-wheel-interaction'));
  assert.ok(categoryIds.includes('effect-impact'));
});

