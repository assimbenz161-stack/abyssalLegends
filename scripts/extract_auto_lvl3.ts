#!/usr/bin/env tsx
/**
 * Extract Auto — LVL 3 full pipeline for all library characters (Z1 strike + Z2 location + Z3 hero).
 *
 * For every character family's LVL 3 card this queue generates the complete Extract Auto suite
 * with SandBase (FLUX 3.1 Fast, 1K = $0.015/call):
 *   z1  strike sheet  2x3 action grid -> 6-frame strip + animated WebP + archived sheet
 *   z2  location bg   1:1 empty cinematic location scene (ZERO characters / animals / creatures)
 *      -> public/assets/aistudio/<family>_lvl3_extract_z2_location.webp
 *   z3  hero sprite   1:1 full-body hero on pure #000000 (3 Golden Rules, single character only)
 *      -> transparent webp + palm metrics for the hold-to-charge Super Power overlay
 *      -> public/assets/aistudio/<family>_lvl3_extract_z3_hero.webp
 *
 * Every tick either starts the next pending job or polls the one running SandBase job.
 * On completion the raw PNG is kept under scripts/.extract_auto_lvl3_tmp/ and
 * src/game/extractAutoLvl3Registry.ts is regenerated so the game plays/wires the new assets.
 *
 * SandBase accounts are read (never logged) from
 *   ~/.config/opencode/opencode.json  ->  providers.{tcoderex,assim,tkoderex,tcoderex2}.settings.apiKey
 * plus optional scripts/.sandbase_accounts.json, tried in order, skipping zero-balance accounts.
 *
 * Commands:
 *   npx tsx scripts/extract_auto_lvl3.ts init                 build/merge queue + registry
 *   npx tsx scripts/extract_auto_lvl3.ts next                 one tick (start next job OR poll running)
 *   npx tsx scripts/extract_auto_lvl3.ts loop --interval 10 --duration 50
 *   npx tsx scripts/extract_auto_lvl3.ts status               queue summary (Z1 / Z2 / Z3)
 *   npx tsx scripts/extract_auto_lvl3.ts adopt <family> <png> import an existing Z1 sheet
 *   npx tsx scripts/extract_auto_lvl3.ts reset <family> [z1|z2|z3|all]
 *   npx tsx scripts/extract_auto_lvl3.ts reprocess [z1|z2|z3] [family...]
 *   npx tsx scripts/extract_auto_lvl3.ts sync-registry
 *   npx tsx scripts/extract_auto_lvl3.ts prompt <family> [z1|z2|z3]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { SEED_CARDS } from '../src/data/seedCards';
import { AI_ART_PROMPTS } from '../src/data/artRegistry';
import type { CardData } from '../src/types/game';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STATE_PATH = path.join(ROOT, 'scripts', 'extract_auto_lvl3_state.json');
const LOCK_PATH = path.join(ROOT, 'scripts', 'extract_auto_lvl3.lock');
const REGISTRY_PATH = path.join(ROOT, 'src', 'game', 'extractAutoLvl3Registry.ts');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'aistudio');
const TMP_DIR = path.join(ROOT, 'scripts', '.extract_auto_lvl3_tmp');
const PY_PROCESSOR = path.join(ROOT, 'scripts', 'build_extract_sheet.py');
const PY_LOCATION = path.join(ROOT, 'scripts', 'build_location_scene.py');
const PY_HERO = path.join(ROOT, 'scripts', 'build_z3_hero.py');

const MODEL_TOOL = 'sandbase_bfl_flux_3_1_fast_text_to_image';
const COST_PER_CALL = 0.015;
const SANDBASE_ACCOUNTS = ['tcoderex', 'assim', 'tkoderex', 'tcoderex2'];
const EXTRA_ACCOUNTS_PATH = path.join(ROOT, 'scripts', '.sandbase_accounts.json');
const OPENCODE_CONFIG = path.join(os.homedir(), '.config', 'opencode', 'opencode.json');
const LOCK_STALE_MS = 20_000;
const INSUFFICIENT_BACKOFF_MS = 60_000; // wait 60s before re-probing accounts after all report no credit
const RUN_TIMEOUT_MS = 6 * 60_000;

const TERRABANE_OFFICIAL_LOCATION_URL = '/assets/aistudio/terrabane_lvl3_location_bg.jpg';
const TERRABANE_OFFICIAL_Z3_HERO_URL =
  '/src/assets/images/terrabane_lvl6_z3_hero_final_1797424992020.jpg';

export type QueueStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped';
export type AssetKind = 'z1' | 'z2' | 'z3';
const ASSET_KINDS: AssetKind[] = ['z1', 'z2', 'z3'];

export interface ExtractAutoHeroMetrics {
  centerXPct: number;
  handXPct: number;
  handYPct: number;
  width?: number;
  height?: number;
}

export interface ExtractAutoAssetTask {
  status: QueueStatus;
  attempts: number;
  runId?: string;
  account?: string;
  startedAt?: number;
  lastCheckedAt?: number;
  error?: string;
  skipReason?: string;
  url?: string;
  completedAt?: number;
  metrics?: ExtractAutoHeroMetrics;
}

export interface ExtractAutoLvl3QueueItem {
  family: string;
  cardId: string;
  displayName: string;
  cardName: string;
  element: string;
  classification: string;
  subtitle: string;
  artKey: string;
  libraryPrompt: string;
  /** Z1 strike (legacy top-level mirror kept in sync with tasks.z1). */
  status: QueueStatus;
  attempts: number;
  runId?: string;
  account?: string;
  startedAt?: number;
  lastCheckedAt?: number;
  error?: string;
  skipReason?: string;
  sheetUrl?: string;
  stripUrl?: string;
  gifUrl?: string;
  completedAt?: number;
  /** Z1 (strike), Z2 (location scene), Z3 (full-body hero sprite). */
  tasks?: Record<AssetKind, ExtractAutoAssetTask>;
}

export interface ExtractAutoLvl3State {
  version: 1;
  updatedAt: string;
  lastTickAt?: string;
  blockedUntil?: number;
  blockedReason?: string;
  lastBalanceHint?: string;
  items: Record<string, ExtractAutoLvl3QueueItem>;
}

// ---------------------------------------------------------------- prompt builders

export function titleCaseName(raw: string): string {
  const base = raw.replace(/\s*LVL\s*\d+\s*$/i, '').trim();
  return base
    .toLowerCase()
    .replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

function humanElement(element: string): string {
  const cleaned = (element || '')
    .replace(/\s*\/\s*/g, ' and ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
  return cleaned || 'elemental';
}

export function cleanLibrarySubject(libraryPrompt: string, displayName: string, classification: string): string {
  let s = (libraryPrompt || '').trim();
  s = s.replace(/^dark fantasy trading card portrait of\s+/i, '');
  s = s.replace(/^portrait of\s+/i, '');
  if (!s) s = `${displayName} ${classification}`.trim();
  if (!s.toLowerCase().startsWith(displayName.toLowerCase())) {
    s = `${displayName}, ${s}`;
  }
  return s;
}

export function buildExtractAutoLvl3Prompt(item: {
  displayName: string;
  element: string;
  classification: string;
  libraryPrompt: string;
}): string {
  const subject = cleanLibrarySubject(item.libraryPrompt, item.displayName, item.classification);
  const el = humanElement(item.element);
  return [
    `A 2x3 grid of 6 panels (2 columns, 3 rows) on a PURE SOLID BLACK background (#000000), showing the same character in every panel: ${subject}.`,
    `Same face, armor, outfit, weapon and proportions in all 6 panels.`,
    `The 6 action stages in reading order (left-to-right, top-to-bottom):`,
    `Panel 1 - combat guard stance, weapon lowered and ready;`,
    `Panel 2 - explosive leap upward, weapon raised overhead;`,
    `Panel 3 - mid-air sweeping attack arc, glowing ${el} energy trail swirling around the weapon;`,
    `Panel 4 - devastating downward slam impact, ground shattering, burst of debris and energy;`,
    `Panel 5 - shockwave eruption after impact, embers and shards flying outward;`,
    `Panel 6 - calm guard return, weapon at rest, standing victorious.`,
    `Character only, no card frame, no text, no numbers, no captions, no panel borders, no watermark.`,
    `Only this single character: no animals, no pets, no extra creatures, no turtles, no birds, no beasts.`,
    `Dark fantasy AAA painterly style, dramatic lighting, glowing ${el} energy.`,
    `Pure solid black background in every panel, no scenery behind the character.`,
  ].join(' ');
}

const ELEMENT_LOCATION_THEME: Record<string, string> = {
  FIRE: 'Caldera Rift Sanctum',
  EARTH: 'Obsidian Verdant Cavern',
  FROST: 'Glacial Rune Sanctum',
  DARK: 'Abyssal Shadow Vault',
  LIGHT: 'Radiant Temple Sanctum',
  LIGHTNING: 'Stormglass Spire Sanctum',
  WATER: 'Tidal Grotto Sanctum',
  WIND: 'Tempest Peak Sanctum',
  NATURE: 'Verdant Grove Sanctum',
  POISON: 'Venomroot Fen Sanctum',
  METAL: 'Ironforge Bastion Sanctum',
  ARCANA: 'Arcane Observatory Sanctum',
};

const ELEMENT_LOCATION_DETAILS: Record<string, string> = {
  FIRE: 'volcanic caldera cavern with glowing lava rivers, jagged basalt pillars, molten fissures and drifting ember light',
  EARTH: 'ancient moss-covered obsidian cavern with emerald crystals, weathered stone arches and luminous root veins',
  FROST: 'frozen glacial cavern with translucent blue ice pillars, snow drifts, frozen waterfalls and pale aurora light',
  DARK: 'shadowed abyssal vault with towering obsidian spires, violet mist, dim rune braziers and deep purple crystal veins',
  LIGHT: 'radiant celestial sanctum with golden marble arches, floating light motes, stained-glass glow and ivory columns',
  LIGHTNING: 'storm-swept cliffside spire with crackling arcane runes, thunderclouds, copper conduits and violet lightning glow',
  WATER: 'flooded tidal grotto with turquoise pools, coral-encrusted stone arches, cascading waterfalls and bioluminescent mist',
  WIND: 'windswept mountain terrace with circling cloud ribbons, ancient wind chimes, carved stone pylons and sunlit haze',
  NATURE: 'verdant overgrown sanctuary with giant roots, emerald moss, glowing blossoms, stone terraces and soft sunbeams',
  POISON: 'misty toxic fen with gnarled mangroves, luminous green spores, twisted roots and murky reflecting pools',
  METAL: 'colossal forge-bastion hall with iron ribs, bronze gears, hanging chains and blazing furnace light',
  ARCANA: 'floating arcane observatory with orbiting stone rings, star charts, glowing ley lines and deep indigo nebula light',
};

function elementKey(item: { element?: string }): string {
  return String(item.element || '')
    .toUpperCase()
    .split(/[\/,]/)[0]
    .trim();
}

export function locationThemeForItem(item: { element?: string; displayName: string }): string {
  const el = elementKey(item);
  return ELEMENT_LOCATION_THEME[el] ?? `${titleCaseName(el || 'Elemental')} Rift Sanctum`;
}

export function locationNameForItem(item: { element?: string; displayName: string }): string {
  return `${item.displayName} · ${locationThemeForItem(item)}`;
}

/** Extract Z2: empty location scene backdrop prompt (strictly no characters or animals). */
export function buildExtractAutoLocationPrompt(item: {
  displayName: string;
  element: string;
  classification: string;
  libraryPrompt: string;
}): string {
  const el = humanElement(item.element);
  const theme = locationThemeForItem(item);
  const details =
    ELEMENT_LOCATION_DETAILS[elementKey(item)] ??
    `ancient ${el} elemental sanctum with carved stone arches, glowing ley crystals and atmospheric mist`;
  return [
    `Empty cinematic dark fantasy environment backdrop of the ${theme}, the signature ${el} realm of ${item.displayName} (${item.classification}).`,
    `Setting: ${details}.`,
    `Wide square interior vista with strong foreground, midground and background depth, dramatic volumetric god rays, rich ${el} color palette, painterly AAA game environment concept art.`,
    `No UI, no text, no caption, no card frame, no border, no logo, no watermark.`,
    `STRICT — COMPLETELY EMPTY UNINHABITED LOCATION: ZERO characters, ZERO people, ZERO humanoids, ZERO creatures, ZERO monsters, ZERO animals, ZERO pets, ZERO turtles, ZERO birds, ZERO fish, ZERO snakes, ZERO beasts, ZERO insects, ZERO statues of living beings.`,
    `Only terrain, architecture, rocks, crystals, plants and elemental light.`,
  ].join(' ');
}

/** Extract Z3: full-body hero sprite on pure #000000 following the 3 Golden Rules. */
export function buildExtractAutoZ3HeroPrompt(item: {
  displayName: string;
  element: string;
  classification: string;
  libraryPrompt: string;
}): string {
  const subject = cleanLibrarySubject(item.libraryPrompt, item.displayName, item.classification);
  const el = humanElement(item.element);
  return [
    `Full-body AAA dark fantasy character sprite of ${subject} — exactly ONE single character alone, the ${item.displayName} (${el} ${item.classification}).`,
    `GOLDEN RULE 1: Solid #000000 pure black canvas background, completely flat with zero gradient, zero smoke, zero haze, zero floor shadow, zero scenery.`,
    `GOLDEN RULE 2: Centered full-body from head crest/horns down to both feet/boots with generous >= 15% empty black margin on all four edges so horns, wings and feet never touch the canvas boundaries.`,
    `GOLDEN RULE 3: Explicit intact two-hand anatomy: viewer-left arm held in a ready defensive guard with a clenched armored gauntlet fist; viewer-right arm extended outward to the side at upper-chest height with an open five-fingered hand and a brightly glowing ${el} casting palm facing outward.`,
    `Complete intact body, both hands and all fingers clearly visible, signature weapon and armor intact, glowing ${el} accents, dramatic rim lighting.`,
    `Single character ONLY: NO second character, NO allies, NO enemies, NO animals, NO pets, NO mounts, NO creatures, NO turtles, NO birds, NO fish, NO beasts, NO text, NO logos, NO frame, NO border.`,
    `Lossless high-detail AAA game character sprite, 1024x1024, pure #000000 backdrop for clean edge-flood transparency.`,
  ].join(' ');
}

// ---------------------------------------------------------------- queue

function familyOfLvl3Card(card: CardData): string | null {
  const m = card.id.match(/^card-([a-z0-9]+)-lvl3$/i);
  return m ? m[1].toLowerCase() : null;
}

function buildQueueItem(card: CardData): ExtractAutoLvl3QueueItem | null {
  const family = familyOfLvl3Card(card);
  if (!family) return null;
  const displayName = titleCaseName(card.name);
  const artKey = card.artKey || '';
  const libraryPrompt =
    (AI_ART_PROMPTS as Record<string, { prompt?: string } | undefined>)[artKey]?.prompt ??
    (AI_ART_PROMPTS as Record<string, { prompt?: string } | undefined>)[`${family}-lvl3`]?.prompt ??
    '';
  const isTerrabane = family === 'terrabane';
  return {
    family,
    cardId: card.id,
    displayName,
    cardName: card.name,
    element: String(card.element ?? ''),
    classification: String(card.classification ?? ''),
    subtitle: String(card.subtitle ?? ''),
    artKey,
    libraryPrompt,
    status: isTerrabane ? 'skipped' : 'pending',
    attempts: 0,
    ...(isTerrabane ? { skipReason: 'terrabane-lvl3 already ships the official Extract Z1 strike' } : {}),
  };
}

function makeInitialTasks(item: ExtractAutoLvl3QueueItem): Record<AssetKind, ExtractAutoAssetTask> {
  const isTerrabane = item.family === 'terrabane';
  const z1: ExtractAutoAssetTask = {
    status: item.status,
    attempts: item.attempts ?? 0,
    ...(item.runId ? { runId: item.runId } : {}),
    ...(item.account ? { account: item.account } : {}),
    ...(item.startedAt ? { startedAt: item.startedAt } : {}),
    ...(item.lastCheckedAt ? { lastCheckedAt: item.lastCheckedAt } : {}),
    ...(item.error ? { error: item.error } : {}),
    ...(item.skipReason ? { skipReason: item.skipReason } : {}),
    ...(item.stripUrl ? { url: item.stripUrl } : {}),
    ...(item.completedAt ? { completedAt: item.completedAt } : {}),
  };
  const z2: ExtractAutoAssetTask = isTerrabane
    ? {
        status: 'skipped',
        attempts: 0,
        url: TERRABANE_OFFICIAL_LOCATION_URL,
        skipReason: 'terrabane-lvl3 already ships the official location scene',
        completedAt: Date.now(),
      }
    : { status: 'pending', attempts: 0 };
  const z3: ExtractAutoAssetTask = isTerrabane
    ? {
        status: 'skipped',
        attempts: 0,
        url: TERRABANE_OFFICIAL_Z3_HERO_URL,
        skipReason: 'terrabane-lvl6 already ships the official Extract Z3 hero sprite',
        completedAt: Date.now(),
      }
    : { status: 'pending', attempts: 0 };
  return { z1, z2, z3 };
}

/** Adds tasks {z1,z2,z3} to legacy queue items and reconciles top-level z1 mirrors. */
function ensureItemTasks(item: ExtractAutoLvl3QueueItem): boolean {
  let changed = false;
  if (!item.tasks || !item.tasks.z1 || !item.tasks.z2 || !item.tasks.z3) {
    const fresh = makeInitialTasks(item);
    item.tasks = item.tasks
      ? {
          z1: item.tasks.z1 ?? fresh.z1,
          z2: item.tasks.z2 ?? fresh.z2,
          z3: item.tasks.z3 ?? fresh.z3,
        }
      : fresh;
    changed = true;
  }
  const tasks = item.tasks!;
  // Keep Terrabane official assets skipped even in older migrated states.
  if (item.family === 'terrabane') {
    if (tasks.z2.status === 'pending') {
      tasks.z2 = {
        status: 'skipped',
        attempts: 0,
        url: TERRABANE_OFFICIAL_LOCATION_URL,
        skipReason: 'terrabane-lvl3 already ships the official location scene',
        completedAt: Date.now(),
      };
      changed = true;
    }
    if (tasks.z3.status === 'pending') {
      tasks.z3 = {
        status: 'skipped',
        attempts: 0,
        url: TERRABANE_OFFICIAL_Z3_HERO_URL,
        skipReason: 'terrabane-lvl6 already ships the official Extract Z3 hero sprite',
        completedAt: Date.now(),
      };
      changed = true;
    }
  }
  // A legacy worker process may still finish a z1 job via the old top-level fields.
  if (item.status === 'done' && item.stripUrl && tasks.z1.status !== 'done') {
    tasks.z1.status = 'done';
    tasks.z1.url = item.stripUrl;
    tasks.z1.completedAt = item.completedAt ?? Date.now();
    delete tasks.z1.runId;
    delete tasks.z1.account;
    delete tasks.z1.startedAt;
    delete tasks.z1.lastCheckedAt;
    delete tasks.z1.error;
    changed = true;
  } else if (item.status === 'running' && item.runId && tasks.z1.status === 'pending') {
    tasks.z1.status = 'running';
    tasks.z1.runId = item.runId;
    tasks.z1.account = item.account;
    tasks.z1.startedAt = item.startedAt;
    tasks.z1.attempts = Math.max(1, item.attempts ?? 1);
    tasks.z1.lastCheckedAt = item.lastCheckedAt;
    changed = true;
  }
  return changed;
}

function ensureAllTasks(state: ExtractAutoLvl3State): boolean {
  let changed = false;
  for (const item of Object.values(state.items)) {
    if (ensureItemTasks(item)) changed = true;
  }
  return changed;
}

function readState(): ExtractAutoLvl3State | null {
  try {
    if (!fs.existsSync(STATE_PATH)) return null;
    return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8')) as ExtractAutoLvl3State;
  } catch {
    return null;
  }
}

function writeState(state: ExtractAutoLvl3State): void {
  state.updatedAt = new Date().toISOString();
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2) + '\n', 'utf8');
}

function syncZ1LegacyFields(item: ExtractAutoLvl3QueueItem, task: ExtractAutoAssetTask): void {
  item.status = task.status;
  item.attempts = task.attempts;
  item.runId = task.runId;
  item.account = task.account;
  item.startedAt = task.startedAt;
  item.lastCheckedAt = task.lastCheckedAt;
  item.error = task.error;
  if (task.skipReason) item.skipReason = task.skipReason;
  if (task.status === 'done') item.completedAt = task.completedAt;
}

function cmdInit(): void {
  const existing = readState();
  const state: ExtractAutoLvl3State = existing ?? {
    version: 1,
    updatedAt: new Date().toISOString(),
    items: {},
  };
  let added = 0;
  for (const card of SEED_CARDS) {
    const item = buildQueueItem(card);
    if (!item) continue;
    const prev = state.items[item.family];
    if (!prev) {
      state.items[item.family] = item;
      added++;
    } else {
      prev.cardId = item.cardId;
      prev.displayName = item.displayName;
      prev.cardName = item.cardName;
      prev.element = item.element;
      prev.classification = item.classification;
      prev.subtitle = item.subtitle;
      prev.artKey = item.artKey;
      prev.libraryPrompt = item.libraryPrompt;
      if (item.status === 'skipped' && prev.status !== 'done') {
        prev.status = 'skipped';
        prev.skipReason = item.skipReason;
      }
    }
  }
  ensureAllTasks(state);
  writeState(state);
  syncRegistry(state);
  console.log(
    `init: ${Object.keys(state.items).length} characters (${added} added) — ${ASSET_KINDS.map(
      (k) => `${k} ${fmtCounts(countTasks(state, k))}`
    ).join(' | ')}`
  );
}

function countTasks(state: ExtractAutoLvl3State, kind: AssetKind): Record<QueueStatus, number> {
  const counts: Record<QueueStatus, number> = {
    pending: 0,
    running: 0,
    done: 0,
    failed: 0,
    skipped: 0,
  };
  for (const item of Object.values(state.items)) {
    const task = item.tasks?.[kind];
    if (task) counts[task.status]++;
  }
  return counts;
}

function fmtCounts(c: Record<QueueStatus, number>): string {
  return `done=${c.done} pending=${c.pending} running=${c.running} failed=${c.failed} skipped=${c.skipped}`;
}

function cmdStatus(): void {
  const state = readState();
  if (!state) {
    console.log('no state — run `init` first');
    return;
  }
  ensureAllTasks(state);
  console.log(
    `status: Extract Auto LVL3 — ${Object.keys(state.items).length} characters (Z1 strike + Z2 location + Z3 hero)`
  );
  for (const kind of ASSET_KINDS) {
    const label = kind === 'z1' ? 'strike  (Z1)' : kind === 'z2' ? 'location(Z2)' : 'hero    (Z3)';
    console.log(`  ${label}: ${fmtCounts(countTasks(state, kind))}`);
  }
  for (const item of Object.values(state.items)) {
    for (const kind of ASSET_KINDS) {
      const task = item.tasks![kind];
      if (task.status === 'running') {
        console.log(
          `  running: ${item.family} ${kind} run=${task.runId} account=${task.account} age=${Math.round(
            (Date.now() - (task.startedAt ?? 0)) / 1000
          )}s`
        );
      }
    }
  }
  const doneZ1 = Object.values(state.items)
    .filter((i) => i.tasks?.z1.status === 'done')
    .map((i) => i.family);
  if (doneZ1.length) console.log(`  Z1 done (${doneZ1.length}): ${doneZ1.join(', ')}`);
  const doneZ2 = Object.values(state.items)
    .filter((i) => i.tasks?.z2.status === 'done')
    .map((i) => i.family);
  if (doneZ2.length) console.log(`  Z2 locations done (${doneZ2.length}): ${doneZ2.join(', ')}`);
  const doneZ3 = Object.values(state.items)
    .filter((i) => i.tasks?.z3.status === 'done')
    .map((i) => i.family);
  if (doneZ3.length) console.log(`  Z3 heroes done (${doneZ3.length}): ${doneZ3.join(', ')}`);

  for (const item of Object.values(state.items)) {
    for (const kind of ASSET_KINDS) {
      const task = item.tasks![kind];
      if (task.status === 'failed') {
        console.log(`  failed: ${item.family} ${kind} — ${task.error ?? 'unknown'}`);
      }
    }
  }
  if (state.blockedUntil && state.blockedUntil > Date.now()) {
    console.log(
      `  blocked: ${state.blockedReason} (retry in ${Math.ceil((state.blockedUntil - Date.now()) / 1000)}s)`
    );
  }
  const next = findNextPendingTask(state);
  if (next) {
    const kindLabel = next.kind === 'z1' ? 'strike Z1' : next.kind === 'z2' ? 'location Z2' : 'hero Z3';
    console.log(`  next: ${next.item.family} ${next.kind} (${kindLabel})`);
  }
  let pendingAll = 0;
  for (const kind of ASSET_KINDS) pendingAll += countTasks(state, kind).pending;
  console.log(`  est. remaining cost: $${(pendingAll * COST_PER_CALL).toFixed(3)} (${pendingAll} calls)`);
}

// ---------------------------------------------------------------- registry TS

export function renderRegistryModule(state: ExtractAutoLvl3State): string {
  const done = Object.values(state.items)
    .filter((i) => i.tasks?.z1.status === 'done' && i.stripUrl && i.gifUrl && i.sheetUrl)
    .sort((a, b) => a.family.localeCompare(b.family));
  const lines: string[] = [];
  lines.push('// AUTO-GENERATED by scripts/extract_auto_lvl3.ts - do not edit by hand.');
  lines.push('// Rebuilt every time an Extract Auto LVL 3 asset (Z1 strike / Z2 location / Z3 hero) is installed.');
  lines.push('/* eslint-disable */');
  lines.push('export interface ExtractAutoLvl3StrikeAsset {');
  lines.push('  family: string;');
  lines.push('  cardId: string;');
  lines.push('  name: string;');
  lines.push('  stripUrl: string;');
  lines.push('  gifUrl: string;');
  lines.push('  sheetUrl: string;');
  lines.push('  /** Extract Z2: character-removed empty location scene backdrop. */');
  lines.push('  locationBgUrl: string | null;');
  lines.push('  locationName: string | null;');
  lines.push('  /** Extract Z3: full-body transparent hero sprite for hold-to-charge Super Power. */');
  lines.push('  z3HeroUrl: string | null;');
  lines.push('  z3HeroCenterXPct: number | null;');
  lines.push('  z3HeroHandXPct: number | null;');
  lines.push('  z3HeroHandYPct: number | null;');
  lines.push('}');
  lines.push('');
  lines.push('export const EXTRACT_AUTO_LVL3_STRIKES: Record<string, ExtractAutoLvl3StrikeAsset> = {');
  for (const item of done) {
    const loc = item.tasks?.z2;
    const locationBgUrl = loc?.status === 'done' && loc.url ? loc.url : null;
    const locationName = locationBgUrl ? locationNameForItem(item) : null;
    const hero = item.tasks?.z3;
    const z3HeroUrl = hero?.status === 'done' && hero.url ? hero.url : null;
    const metrics = z3HeroUrl ? hero?.metrics : undefined;
    lines.push(
      `  ${JSON.stringify(item.family)}: { family: ${JSON.stringify(item.family)}, cardId: ${JSON.stringify(
        item.cardId
      )}, name: ${JSON.stringify(item.displayName)}, stripUrl: ${JSON.stringify(
        item.stripUrl
      )}, gifUrl: ${JSON.stringify(item.gifUrl)}, sheetUrl: ${JSON.stringify(
        item.sheetUrl
      )}, locationBgUrl: ${JSON.stringify(locationBgUrl)}, locationName: ${JSON.stringify(
        locationName
      )}, z3HeroUrl: ${JSON.stringify(z3HeroUrl)}, z3HeroCenterXPct: ${
        metrics ? metrics.centerXPct : 'null'
      }, z3HeroHandXPct: ${metrics ? metrics.handXPct : 'null'}, z3HeroHandYPct: ${
        metrics ? metrics.handYPct : 'null'
      } },`
    );
  }
  lines.push('};');
  lines.push('');
  return lines.join('\n');
}

function syncRegistry(state: ExtractAutoLvl3State): void {
  const content = renderRegistryModule(state);
  const prev = fs.existsSync(REGISTRY_PATH) ? fs.readFileSync(REGISTRY_PATH, 'utf8') : '';
  if (prev !== content) fs.writeFileSync(REGISTRY_PATH, content, 'utf8');
}

// ---------------------------------------------------------------- sandbase accounts

interface SandboxAccount {
  id: string;
  key: string;
}

function loadAccounts(): SandboxAccount[] {
  const found = new Map<string, string>();
  try {
    const raw = fs.readFileSync(OPENCODE_CONFIG, 'utf8').replace(/^\uFEFF/, '');
    const cfg = JSON.parse(raw);
    for (const id of SANDBASE_ACCOUNTS) {
      const p = cfg?.providers?.[id];
      const key = p?.settings?.apiKey ?? p?.apiKey;
      if (typeof key === 'string' && key.trim()) found.set(id, key.trim());
    }
  } catch {
    /* fall through to extra accounts file */
  }
  try {
    const raw = fs.readFileSync(EXTRA_ACCOUNTS_PATH, 'utf8').replace(/^\uFEFF/, '');
    const extra = JSON.parse(raw) as Record<string, unknown>;
    for (const id of SANDBASE_ACCOUNTS) {
      const key = extra?.[id];
      if (typeof key === 'string' && key.trim() && !found.has(id)) found.set(id, key.trim());
    }
  } catch {
    /* optional file */
  }
  const out: SandboxAccount[] = [];
  for (const id of SANDBASE_ACCOUNTS) {
    const key = found.get(id);
    if (key) out.push({ id, key });
  }
  return out;
}

function keyForAccount(accounts: SandboxAccount[], id: string | undefined): string | undefined {
  if (!id) return undefined;
  return accounts.find((a) => a.id === id)?.key;
}

interface CliResult {
  ok: boolean;
  exitCode: number | null;
  json: unknown;
  stdout: string;
  stderr: string;
  errorCode?: string;
  errorMessage?: string;
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    // fall through: try to find the first JSON object/array inside mixed output
  }
  const start = trimmed.search(/[[{]/);
  if (start < 0) return null;
  const lastClose = Math.max(trimmed.lastIndexOf('}'), trimmed.lastIndexOf(']'));
  if (lastClose <= start) return null;
  try {
    return JSON.parse(trimmed.slice(start, lastClose + 1));
  } catch {
    return null;
  }
}

function quoteShellArg(arg: string): string {
  if (/^[A-Za-z0-9_./:=+-]+$/.test(arg)) return arg;
  return `"${arg.replace(/"/g, '\\"')}"`;
}

function runSandbase(args: string[], apiKey: string, timeoutMs = 60_000): CliResult {
  const command = `sandbase ${args.map(quoteShellArg).join(' ')}`;
  const res = spawnSync(command, {
    env: { ...process.env, SANDBASE_API_KEY: apiKey },
    encoding: 'utf8',
    shell: true,
    timeout: timeoutMs,
    windowsHide: true,
    cwd: ROOT,
  });
  const stdout = String(res.stdout ?? '');
  const stderr = String(res.stderr ?? '');
  const json = extractJson(stdout) ?? extractJson(stderr);
  let errorCode: string | undefined;
  let errorMessage: string | undefined;
  if (json && typeof json === 'object' && 'error' in (json as Record<string, unknown>)) {
    const err = (json as { error?: { code?: string; message?: string } }).error;
    errorCode = err?.code;
    errorMessage = err?.message ?? JSON.stringify(err);
  }
  const combined = `${stdout}\n${stderr}`;
  if (!errorCode) {
    if (/INSUFFICIENT_BALANCE|insufficient credit/i.test(combined)) errorCode = 'INSUFFICIENT_BALANCE';
    else if (/SPENDING_LIMIT|spending limit/i.test(combined)) errorCode = 'SPENDING_LIMIT';
    else if (/AUTH_FAILED|sign-in expired|401/i.test(combined)) errorCode = 'AUTH_FAILED';
  }
  const ok = res.status === 0;
  return {
    ok,
    exitCode: res.status, // eslint-disable-line @typescript-eslint/no-unnecessary-condition
    json,
    stdout,
    stderr,
    errorCode,
    errorMessage: errorMessage ?? (ok ? undefined : combined.trim().split(/\r?\n/).slice(-3).join(' | ')),
  };
}

function findUrlInOutput(output: unknown): string | null {
  if (!output) return null;
  if (typeof output === 'string') {
    if (/^https?:\/\//.test(output)) return output;
    const m = output.match(/https?:\/\/[^\s"'<>]+/);
    return m ? m[0] : null;
  }
  if (Array.isArray(output)) {
    for (const item of output) {
      const u = findUrlInOutput(item);
      if (u) return u;
    }
    return null;
  }
  if (typeof output === 'object') {
    const rec = output as Record<string, unknown>;
    if (typeof rec.url === 'string') return rec.url;
    for (const key of ['output', 'outputs', 'files', 'data', 'result', 'images']) {
      if (key in rec) {
        const u = findUrlInOutput(rec[key]);
        if (u) return u;
      }
    }
    for (const v of Object.values(rec)) {
      if (typeof v === 'string' && /^https?:\/\//.test(v)) return v;
    }
  }
  return null;
}

// ---------------------------------------------------------------- processing

function rawPathFor(family: string, kind: AssetKind): string {
  if (kind === 'z1') return path.join(TMP_DIR, `${family}_raw.png`);
  return path.join(TMP_DIR, `${family}_${kind}_raw.png`);
}

function runPython(script: string, args: string[]): { stdout: string; stderr: string } {
  const res = spawnSync('python', [script, ...args], {
    encoding: 'utf8',
    timeout: 180_000,
    windowsHide: true,
    cwd: ROOT,
  });
  if (res.status !== 0) {
    throw new Error(
      `${path.basename(script)} failed: ${(res.stderr || res.stdout || '').trim().split(/\r?\n/).slice(-4).join(' | ')}`
    );
  }
  return { stdout: String(res.stdout ?? ''), stderr: String(res.stderr ?? '') };
}

function installSheetFromFile(item: ExtractAutoLvl3QueueItem, sourceImagePath: string): void {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const base = `${item.family}_lvl3_extract_z1`;
  const sheetWebp = path.join(OUT_DIR, `${base}_sheet.webp`);
  runPython(PY_PROCESSOR, [
    sourceImagePath,
    '--base',
    base,
    '--out-dir',
    OUT_DIR,
    '--archive-sheet-webp',
    sheetWebp,
  ]);
  const stripPath = path.join(OUT_DIR, `${base}_rgba_sheet.webp`);
  const cleanPath = path.join(OUT_DIR, `${base}_clean.webp`);
  for (const p of [sheetWebp, stripPath, cleanPath]) {
    if (!fs.existsSync(p) || fs.statSync(p).size < 2000) {
      throw new Error(`processed asset missing or too small: ${path.basename(p)}`);
    }
  }
  item.sheetUrl = `/assets/aistudio/${base}_sheet.webp`;
  item.stripUrl = `/assets/aistudio/${base}_rgba_sheet.webp`;
  item.gifUrl = `/assets/aistudio/${base}_clean.webp`;
}

function processLocationFromFile(item: ExtractAutoLvl3QueueItem, sourceImagePath: string): string {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const base = `${item.family}_lvl3_extract_z2_location`;
  const dest = path.join(OUT_DIR, `${base}.webp`);
  runPython(PY_LOCATION, [sourceImagePath, '--base', base, '--out-dir', OUT_DIR]);
  if (!fs.existsSync(dest) || fs.statSync(dest).size < 3000) {
    throw new Error(`processed location scene missing or too small: ${path.basename(dest)}`);
  }
  return `/assets/aistudio/${base}.webp`;
}

function processHeroFromFile(
  item: ExtractAutoLvl3QueueItem,
  sourceImagePath: string
): { url: string; metrics: ExtractAutoHeroMetrics } {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const base = `${item.family}_lvl3_extract_z3_hero`;
  const dest = path.join(OUT_DIR, `${base}.webp`);
  const { stdout } = runPython(PY_HERO, [sourceImagePath, '--base', base, '--out-dir', OUT_DIR]);
  if (!fs.existsSync(dest) || fs.statSync(dest).size < 2000) {
    throw new Error(`processed hero sprite missing or too small: ${path.basename(dest)}`);
  }
  const metricsLine = stdout
    .split(/\r?\n/)
    .reverse()
    .find((line) => line.trim().startsWith('METRICS '));
  if (!metricsLine) throw new Error('hero processor did not report METRICS');
  let metrics: ExtractAutoHeroMetrics;
  try {
    metrics = JSON.parse(metricsLine.trim().slice('METRICS '.length)) as ExtractAutoHeroMetrics;
  } catch {
    throw new Error(`invalid METRICS json from hero processor: ${metricsLine}`);
  }
  if (
    !Number.isFinite(metrics.centerXPct) ||
    !Number.isFinite(metrics.handXPct) ||
    !Number.isFinite(metrics.handYPct)
  ) {
    throw new Error('hero processor returned non-finite metrics');
  }
  return { url: `/assets/aistudio/${base}.webp`, metrics };
}

function installTaskFromFile(
  item: ExtractAutoLvl3QueueItem,
  kind: AssetKind,
  task: ExtractAutoAssetTask,
  sourceImagePath: string
): void {
  if (kind === 'z1') {
    installSheetFromFile(item, sourceImagePath);
    task.url = item.stripUrl;
  } else if (kind === 'z2') {
    task.url = processLocationFromFile(item, sourceImagePath);
  } else {
    const hero = processHeroFromFile(item, sourceImagePath);
    task.url = hero.url;
    task.metrics = hero.metrics;
  }
}

async function downloadImage(url: string, destPath: string, attempts = 3): Promise<void> {
  let lastErr: unknown = null;
  for (let i = 1; i <= attempts; i++) {
    try {
      const resp = await fetch(url, { signal: AbortSignal.timeout(45_000) });
      if (!resp.ok) throw new Error(`image download failed: HTTP ${resp.status}`);
      const buf = Buffer.from(await resp.arrayBuffer());
      if (buf.length < 5000) throw new Error(`downloaded image too small (${buf.length} bytes)`);
      fs.mkdirSync(path.dirname(destPath), { recursive: true });
      fs.writeFileSync(destPath, buf);
      return;
    } catch (e) {
      lastErr = e;
      if (i < attempts) await new Promise((resolve) => setTimeout(resolve, 1500 * i));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

async function completeTaskFromUrl(
  state: ExtractAutoLvl3State,
  item: ExtractAutoLvl3QueueItem,
  kind: AssetKind,
  task: ExtractAutoAssetTask,
  url: string,
  runCost?: string
): Promise<void> {
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const rawPath = rawPathFor(item.family, kind);
  await downloadImage(url, rawPath);
  installTaskFromFile(item, kind, task, rawPath);
  task.status = 'done';
  task.completedAt = Date.now();
  task.error = undefined;
  task.runId = undefined;
  task.startedAt = undefined;
  task.lastCheckedAt = undefined;
  if (kind === 'z1') {
    syncZ1LegacyFields(item, task);
    delete item.runId;
    delete item.startedAt;
    delete item.lastCheckedAt;
    item.error = undefined;
  }
  delete state.blockedUntil;
  delete state.blockedReason;
  writeState(state);
  syncRegistry(state);
  const target = kind === 'z1' ? item.stripUrl : task.url;
  console.log(
    `[done:${kind}] ${item.family} (${item.displayName}) via ${task.account ?? '?'} cost=${
      runCost ?? `$${COST_PER_CALL.toFixed(3)}`
    } -> ${target}`
  );
}

// ---------------------------------------------------------------- tick

function acquireLock(): boolean {
  try {
    if (fs.existsSync(LOCK_PATH)) {
      const raw = fs.readFileSync(LOCK_PATH, 'utf8');
      let ts = 0;
      try {
        ts = Number(JSON.parse(raw).ts ?? 0);
      } catch {
        ts = 0;
      }
      if (Date.now() - ts < LOCK_STALE_MS) return false;
      fs.unlinkSync(LOCK_PATH);
    }
    fs.writeFileSync(LOCK_PATH, JSON.stringify({ pid: process.pid, ts: Date.now() }), 'utf8');
    return true;
  } catch {
    return false;
  }
}

function releaseLock(): void {
  try {
    if (fs.existsSync(LOCK_PATH)) fs.unlinkSync(LOCK_PATH);
  } catch {
    /* ignore */
  }
}

function refreshLock(): void {
  try {
    fs.writeFileSync(LOCK_PATH, JSON.stringify({ pid: process.pid, ts: Date.now() }), 'utf8');
  } catch {
    /* ignore */
  }
}

async function cmdReprocess(families: string[], kinds: AssetKind[]): Promise<void> {
  const lockDeadline = Date.now() + 25_000;
  let locked = false;
  while (Date.now() < lockDeadline) {
    if (acquireLock()) {
      locked = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!locked) throw new Error('worker lock busy — try again');
  try {
    const state = readState();
    if (!state) throw new Error('no state — run init');
    ensureAllTasks(state);
    const wantedKinds = kinds.length ? kinds : ASSET_KINDS;
    let rebuilt = 0;
    let skipped = 0;
    for (const item of Object.values(state.items)) {
      if (families.length && !families.includes(item.family)) continue;
      for (const kind of wantedKinds) {
        const task = item.tasks![kind];
        if (task.status !== 'done') continue;
        const raw = rawPathFor(item.family, kind);
        if (!fs.existsSync(raw)) {
          console.log(`[skip] ${item.family} ${kind}: raw image not found at ${raw}`);
          skipped++;
          continue;
        }
        installTaskFromFile(item, kind, task, raw);
        refreshLock();
        rebuilt++;
        const target = kind === 'z1' ? item.stripUrl : task.url;
        console.log(`[reprocessed:${kind}] ${item.family} -> ${target}`);
      }
    }
    writeState(state);
    syncRegistry(state);
    console.log(`reprocess complete: ${rebuilt} rebuilt, ${skipped} skipped`);
  } finally {
    releaseLock();
  }
}

function failTask(
  state: ExtractAutoLvl3State,
  item: ExtractAutoLvl3QueueItem,
  kind: AssetKind,
  task: ExtractAutoAssetTask,
  message: string
): void {
  task.error = message;
  task.runId = undefined;
  task.account = undefined;
  task.startedAt = undefined;
  task.lastCheckedAt = undefined;
  if (task.attempts >= 2) {
    task.status = 'failed';
    console.log(`[failed:${kind}] ${item.family} after ${task.attempts} attempts: ${message}`);
  } else {
    task.status = 'pending';
    console.log(`[retry:${kind}] ${item.family} attempt ${task.attempts} failed: ${message}`);
  }
  if (kind === 'z1') syncZ1LegacyFields(item, task);
  writeState(state);
}

interface RunningTaskRef {
  item: ExtractAutoLvl3QueueItem;
  kind: AssetKind;
  task: ExtractAutoAssetTask;
}

function findRunningTask(state: ExtractAutoLvl3State): RunningTaskRef | null {
  for (const item of Object.values(state.items)) {
    for (const kind of ASSET_KINDS) {
      const task = item.tasks?.[kind];
      if (task && task.status === 'running') return { item, kind, task };
    }
  }
  return null;
}

function findNextPendingTask(state: ExtractAutoLvl3State): RunningTaskRef | null {
  for (const item of Object.values(state.items)) {
    for (const kind of ASSET_KINDS) {
      const task = item.tasks?.[kind];
      if (task && task.status === 'pending') return { item, kind, task };
    }
  }
  return null;
}

function buildTaskParams(item: ExtractAutoLvl3QueueItem, kind: AssetKind): Record<string, unknown> {
  if (kind === 'z1') {
    return {
      prompt: buildExtractAutoLvl3Prompt(item),
      aspect_ratio: '2:3',
      resolution: '1k',
      output_format: 'png',
    };
  }
  if (kind === 'z2') {
    return {
      prompt: buildExtractAutoLocationPrompt(item),
      aspect_ratio: '1:1',
      resolution: '1k',
      output_format: 'png',
    };
  }
  return {
    prompt: buildExtractAutoZ3HeroPrompt(item),
    aspect_ratio: '1:1',
    resolution: '1k',
    output_format: 'png',
  };
}

async function pollTask(
  state: ExtractAutoLvl3State,
  ref: RunningTaskRef,
  accounts: SandboxAccount[]
): Promise<void> {
  const { item, kind, task } = ref;
  const now = Date.now();
  if (task.startedAt && now - task.startedAt < 2500) return; // give the job a moment before first poll
  if (task.startedAt && now - task.startedAt > RUN_TIMEOUT_MS) {
    failTask(state, item, kind, task, 'run timed out after 6 minutes');
    return;
  }
  const key = keyForAccount(accounts, task.account);
  if (!key) {
    failTask(state, item, kind, task, `missing key for account ${task.account ?? '?'}`);
    return;
  }
  const res = runSandbase(['runs', 'get', '-r', task.runId ?? '', '-j'], key, 25_000);
  task.lastCheckedAt = now;
  if (kind === 'z1') syncZ1LegacyFields(item, task);
  if (!res.ok && !res.json) {
    // transient CLI/network error — keep running, next tick retries
    writeState(state);
    return;
  }
  const json = (res.json ?? {}) as Record<string, unknown>;
  const status = String(json.status ?? '').toLowerCase();
  if (status === 'completed' || status === 'succeeded') {
    const url = findUrlInOutput(json.output) ?? findUrlInOutput(json);
    if (!url) {
      failTask(state, item, kind, task, 'completed run returned no image URL');
      return;
    }
    try {
      await completeTaskFromUrl(
        state,
        item,
        kind,
        task,
        url,
        typeof json.cost === 'string' ? `$${json.cost}` : undefined
      );
    } catch (e) {
      failTask(state, item, kind, task, e instanceof Error ? e.message : String(e));
    }
    return;
  }
  if (status === 'failed' || status === 'timeout' || status === 'cancelled' || status === 'error') {
    const errObj = json.error as { message?: string; code?: string } | string | undefined;
    const msg =
      typeof errObj === 'string'
        ? errObj
        : errObj?.message ?? (json.error as string | undefined) ?? `run ${status}`;
    failTask(state, item, kind, task, msg);
    return;
  }
  // still pending/running
  writeState(state);
}

async function startNextTask(state: ExtractAutoLvl3State, accounts: SandboxAccount[]): Promise<void> {
  const now = Date.now();
  if (state.blockedUntil && state.blockedUntil > now) return;
  const next = findNextPendingTask(state);
  if (!next) {
    const allDone = Object.values(state.items).every((i) =>
      ASSET_KINDS.every((k) => ['done', 'skipped'].includes(i.tasks![k].status))
    );
    if (allDone) console.log('[idle] queue complete (Z1 + Z2 + Z3 for every character)');
    return;
  }
  const { item, kind, task } = next;
  if (accounts.length === 0) {
    state.blockedReason = 'no sandbase accounts configured in opencode.json';
    state.blockedUntil = now + INSUFFICIENT_BACKOFF_MS;
    writeState(state);
    console.log(`[blocked] ${state.blockedReason}`);
    return;
  }
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const params = buildTaskParams(item, kind);
  const paramsPath = path.join(TMP_DIR, `${item.family}_${kind}_params.json`);
  fs.writeFileSync(paramsPath, JSON.stringify(params), 'utf8');

  let lastErr = 'no sandbase account available';
  let sawInsufficient = false;
  for (const acct of accounts) {
    const res = runSandbase(['run', MODEL_TOOL, '-f', paramsPath, '-j'], acct.key, 60_000);
    if (res.errorCode === 'INSUFFICIENT_BALANCE' || res.errorCode === 'SPENDING_LIMIT') {
      sawInsufficient = true;
      lastErr = `${acct.id}: ${res.errorMessage ?? res.errorCode}`;
      continue;
    }
    if (res.errorCode === 'AUTH_FAILED') {
      lastErr = `${acct.id}: auth failed`;
      continue;
    }
    if (!res.ok) {
      // Could still have started a run (exit code non-zero with run id in text) — try to parse
      const m = `${res.stdout}\n${res.stderr}`.match(
        /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i
      );
      if (!m) {
        lastErr = `${acct.id}: ${res.errorMessage ?? 'sandbase run failed'}`;
        continue;
      }
    }
    const json = (res.json ?? {}) as Record<string, unknown>;
    const runIdRaw = json.run_id ?? json.runId ?? json.id;
    let runId = typeof runIdRaw === 'string' ? runIdRaw : undefined;
    const status = String(json.status ?? '').toLowerCase();
    if (!runId) {
      const m = `${res.stdout}\n${res.stderr}`.match(/Run:\s*([0-9a-f-]{36})/i);
      if (m) runId = m[1];
    }
    if (!runId) {
      const nested = json.run as Record<string, unknown> | undefined;
      if (nested && typeof nested.id === 'string') runId = nested.id;
    }
    if (!runId) {
      lastErr = `${acct.id}: no run id in response (${res.stdout.trim().split(/\r?\n/).slice(-1)[0] ?? ''})`;
      continue;
    }
    task.attempts += 1;
    task.account = acct.id;
    task.startedAt = Date.now();
    task.lastCheckedAt = undefined;
    task.error = undefined;
    if (status === 'completed' || status === 'succeeded') {
      const url = findUrlInOutput(json.output) ?? findUrlInOutput(json);
      if (url) {
        task.runId = runId;
        task.status = 'running';
        if (kind === 'z1') syncZ1LegacyFields(item, task);
        writeState(state);
        try {
          await completeTaskFromUrl(
            state,
            item,
            kind,
            task,
            url,
            typeof json.cost === 'string' ? `$${json.cost}` : undefined
          );
        } catch (e) {
          failTask(state, item, kind, task, e instanceof Error ? e.message : String(e));
        }
        return;
      }
    }
    if (status === 'failed' || status === 'error') {
      lastErr = `${acct.id}: run failed immediately`;
      task.attempts -= 1;
      continue;
    }
    task.runId = runId;
    task.status = 'running';
    if (kind === 'z1') syncZ1LegacyFields(item, task);
    delete state.blockedUntil;
    delete state.blockedReason;
    writeState(state);
    console.log(
      `[start:${kind}] ${item.family} (${item.displayName}) run=${runId} account=${acct.id}`
    );
    return;
  }

  if (sawInsufficient) {
    state.blockedReason = `insufficient SandBase balance on all accounts (${lastErr})`;
    state.blockedUntil = now + INSUFFICIENT_BACKOFF_MS;
    state.lastBalanceHint = lastErr;
    writeState(state);
    console.log(`[blocked] ${state.blockedReason} — retrying in ${INSUFFICIENT_BACKOFF_MS / 1000}s`);
  } else {
    console.log(`[warn] could not start ${item.family} ${kind}: ${lastErr}`);
  }
}

async function runTickOnce(): Promise<void> {
  if (!acquireLock()) return; // another tick is active
  try {
    const state = readState();
    if (!state) {
      console.log('no state — run init');
      return;
    }
    ensureAllTasks(state);
    state.lastTickAt = new Date().toISOString();
    const accounts = loadAccounts();
    const running = findRunningTask(state);
    if (running) {
      await pollTask(state, running, accounts);
      return;
    }
    await startNextTask(state, accounts);
  } finally {
    releaseLock();
  }
}

async function cmdLoop(intervalSec: number, durationSec: number): Promise<void> {
  const intervalMs = Math.max(2, intervalSec) * 1000;
  const endAt = Date.now() + Math.max(intervalMs, durationSec * 1000);
  console.log(`[loop] ticking every ${intervalSec}s for ${durationSec}s`);
  while (Date.now() < endAt) {
    try {
      await runTickOnce();
    } catch (e) {
      console.log(`[loop] tick error: ${e instanceof Error ? e.message : String(e)}`);
    }
    const remaining = endAt - Date.now();
    if (remaining <= 0) break;
    await new Promise((resolve) => setTimeout(resolve, Math.min(intervalMs, remaining)));
  }
}

async function cmdAdopt(family: string, file: string): Promise<void> {
  const state = readState();
  if (!state) throw new Error('no state — run init');
  ensureAllTasks(state);
  const item = state.items[family.toLowerCase()];
  if (!item) throw new Error(`unknown family ${family}`);
  const abs = path.resolve(file);
  if (!fs.existsSync(abs)) throw new Error(`file not found: ${abs}`);
  const task = item.tasks!.z1;
  installSheetFromFile(item, abs);
  task.status = 'done';
  task.attempts = Math.max(1, task.attempts);
  task.completedAt = Date.now();
  task.error = undefined;
  delete task.runId;
  delete task.account;
  delete task.startedAt;
  delete task.lastCheckedAt;
  task.url = item.stripUrl;
  syncZ1LegacyFields(item, task);
  writeState(state);
  syncRegistry(state);
  console.log(`[done:z1] adopted ${item.family} -> ${item.stripUrl}`);
}

function parseKindArg(raw: string | undefined): AssetKind | 'all' | null {
  if (!raw) return null;
  const v = raw.toLowerCase();
  if (v === 'z1' || v === 'strike') return 'z1';
  if (v === 'z2' || v === 'location') return 'z2';
  if (v === 'z3' || v === 'hero') return 'z3';
  if (v === 'all') return 'all';
  return null;
}

function resetOneTask(item: ExtractAutoLvl3QueueItem, kind: AssetKind): void {
  const task = item.tasks![kind];
  task.status = 'pending';
  task.attempts = 0;
  delete task.runId;
  delete task.account;
  delete task.startedAt;
  delete task.lastCheckedAt;
  delete task.error;
  delete task.completedAt;
  delete task.url;
  if (kind === 'z3') delete task.metrics;
  if (kind === 'z1') {
    delete item.stripUrl;
    delete item.gifUrl;
    delete item.sheetUrl;
    delete item.completedAt;
    syncZ1LegacyFields(item, task);
  }
}

function cmdReset(family: string, kindArg?: string): void {
  const state = readState();
  if (!state) throw new Error('no state — run init');
  ensureAllTasks(state);
  const item = state.items[family.toLowerCase()];
  if (!item) throw new Error(`unknown family ${family}`);
  const kind = parseKindArg(kindArg) ?? 'z1';
  const kinds: AssetKind[] = kind === 'all' ? ASSET_KINDS : [kind];
  for (const k of kinds) resetOneTask(item, k);
  writeState(state);
  syncRegistry(state);
  console.log(`reset ${item.family} ${kinds.join(', ')} -> pending`);
}

async function main(): Promise<void> {
  const [cmd = 'next', ...rest] = process.argv.slice(2);
  switch (cmd) {
    case 'init':
      cmdInit();
      break;
    case 'status':
      cmdStatus();
      break;
    case 'next':
      await runTickOnce();
      break;
    case 'loop': {
      const intervalFlag = rest.indexOf('--interval');
      const durationFlag = rest.indexOf('--duration');
      const intervalSec = intervalFlag >= 0 ? Number(rest[intervalFlag + 1]) : 10;
      const durationSec = durationFlag >= 0 ? Number(rest[durationFlag + 1]) : 50;
      await cmdLoop(
        Number.isFinite(intervalSec) && intervalSec > 0 ? intervalSec : 10,
        Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 50
      );
      break;
    }
    case 'adopt':
      if (!rest[0] || !rest[1]) throw new Error('usage: adopt <family> <image-file>');
      await cmdAdopt(rest[0], rest[1]);
      break;
    case 'reset':
      if (!rest[0]) throw new Error('usage: reset <family> [z1|z2|z3|all]');
      cmdReset(rest[0], rest[1]);
      break;
    case 'reprocess': {
      const kinds: AssetKind[] = [];
      const families: string[] = [];
      for (const token of rest) {
        if (token.startsWith('--')) continue;
        const k = parseKindArg(token);
        if (k === 'all') kinds.push(...ASSET_KINDS);
        else if (k) kinds.push(k);
        else families.push(token.toLowerCase());
      }
      const uniqueKinds = Array.from(new Set(kinds));
      await cmdReprocess(families, uniqueKinds);
      break;
    }
    case 'sync-registry': {
      const s = readState();
      if (s) {
        ensureAllTasks(s);
        syncRegistry(s);
      }
      console.log('registry synced');
      break;
    }
    case 'prompt': {
      const s = readState();
      const fam = rest[0]?.toLowerCase();
      const item = s?.items[fam ?? ''];
      if (!item) throw new Error('usage: prompt <family> [z1|z2|z3]');
      const kind = parseKindArg(rest[1]) ?? 'z1';
      if (kind === 'z2') console.log(buildExtractAutoLocationPrompt(item));
      else if (kind === 'z3') console.log(buildExtractAutoZ3HeroPrompt(item));
      else console.log(buildExtractAutoLvl3Prompt(item));
      break;
    }
    default:
      throw new Error(`unknown command: ${cmd}`);
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exitCode = 1;
});
