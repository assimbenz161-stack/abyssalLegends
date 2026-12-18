import type { CardType, ElementType, RarityTier } from '../types/game';

export const FORGE_ELEMENTS: ElementType[] = [
  'DARK',
  'FIRE',
  'LIGHT',
  'POISON / DARK',
  'LIGHTNING',
  'FROST',
  'EARTH',
];

export const FORGE_RARITIES: RarityTier[] = [
  'COMMON',
  'UNCOMMON',
  'RARE',
  'EPIC',
  'LEGENDARY',
];

export type ForgeFieldKey =
  | 'name'
  | 'element'
  | 'power'
  | 'attack'
  | 'health'
  | 'rarity'
  | 'effectText'
  | 'artPrompt';

export interface ForgeCardDraft {
  cardType?: CardType;
  spellSchool?: string;
  name: string;
  element: ElementType;
  power: number;
  attack: number;
  health: number;
  rarity: RarityTier;
  effectText: string;
  artPrompt: string;
}

export interface ForgeAnalysis {
  summary: string;
  synergyTags: string[];
  alternateArtPrompts: string[];
  balanceNote: string;
}

async function callGenerateTextJson<T>(system: string, prompt: string): Promise<T> {
  const res = await fetch('/api/generate-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system, prompt }),
  });

  let payload: { text?: string; error?: string } | null = null;
  try {
    payload = (await res.json()) as { text?: string; error?: string };
  } catch {
    payload = null;
  }

  if (!res.ok || !payload?.text) {
    throw new Error(
      payload?.error || 'Gemini text generation failed. Check GEMINI_API_KEY configuration.'
    );
  }

  const raw = payload.text.trim();
  try {
    return JSON.parse(raw) as T;
  } catch {
    const cleaned = raw
      .replace(/^```(?:json)?/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  }
}

function normalizeElement(val: unknown): ElementType | undefined {
  if (typeof val !== 'string') return undefined;
  const upper = val.trim().toUpperCase();
  if (upper === 'POISON' || upper === 'POISON/DARK' || upper === 'POISON / DARK') {
    return 'POISON / DARK';
  }
  return FORGE_ELEMENTS.find((el) => el === upper);
}

function normalizeRarity(val: unknown): RarityTier | undefined {
  if (typeof val !== 'string') return undefined;
  const upper = val.trim().toUpperCase();
  return FORGE_RARITIES.find((r) => r === upper);
}

function clampInt(val: unknown, min: number, max: number): number | undefined {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export async function generateForgeDraft(
  concept: string,
  fields: ForgeFieldKey[],
  cardType: CardType = 'unit'
): Promise<Partial<ForgeCardDraft>> {
  const system = [
    'You are a dark fantasy trading card designer for Abyssal Legends.',
    'Always respond with valid JSON containing ONLY the requested field keys.',
    `Allowed elements: ${FORGE_ELEMENTS.join(', ')}.`,
    `Allowed rarities: ${FORGE_RARITIES.join(', ')}.`,
    cardType === 'spell'
      ? 'For spell cards: power is 1-10, attack is 0, health is 0, effectText describes a concise tactical spell effect.'
      : 'For unit cards: power (deploy cost) is 1-10 (or up to 100 for boss scale), attack is 100-1200, health is 100-1400, effectText is 1-2 punchy dark-fantasy sentences.',
    'artPrompt should describe a dramatic dark fantasy digital painting portrait with no text, letters, or card border.',
  ].join(' ');

  const prompt = [
    `Card type: ${cardType}.`,
    `Requested JSON keys: ${fields.join(', ')}.`,
    `Concept:\n${concept}`,
  ].join('\n\n');

  const raw = await callGenerateTextJson<Record<string, unknown>>(system, prompt);
  const out: Partial<ForgeCardDraft> = {};

  if (fields.includes('name') && typeof raw.name === 'string' && raw.name.trim()) {
    out.name = raw.name.trim().toUpperCase().slice(0, 36);
  }
  if (fields.includes('element')) {
    const el = normalizeElement(raw.element);
    if (el) out.element = el;
  }
  if (fields.includes('rarity')) {
    const r = normalizeRarity(raw.rarity);
    if (r) out.rarity = r;
  }
  if (fields.includes('power')) {
    const p = clampInt(raw.power, 0, 120);
    if (p !== undefined) out.power = p;
  }
  if (fields.includes('attack')) {
    const a = clampInt(raw.attack, 0, 2000);
    if (a !== undefined) out.attack = a;
  }
  if (fields.includes('health')) {
    const h = clampInt(raw.health, cardType === 'spell' ? 0 : 50, 2500);
    if (h !== undefined) out.health = h;
  }
  if (fields.includes('effectText') && typeof raw.effectText === 'string' && raw.effectText.trim()) {
    out.effectText = raw.effectText.trim().slice(0, 280);
  }
  if (fields.includes('artPrompt') && typeof raw.artPrompt === 'string' && raw.artPrompt.trim()) {
    out.artPrompt = raw.artPrompt.trim().slice(0, 360);
  }

  return out;
}

export async function generateForgeArtPrompt(
  name: string,
  element: ElementType,
  effectText: string,
  cardType: CardType = 'unit'
): Promise<string> {
  const system =
    'You write concise, vivid dark fantasy art prompts. Return JSON: { "artPrompt": "..." }. No text, letters, or card borders in the image description.';
  const prompt = `Create an art prompt for a ${cardType} card named "${name || 'Abyssal Champion'}", element ${element}, ability: "${effectText || 'Dark fantasy warrior'}".`;
  const data = await callGenerateTextJson<{ artPrompt?: string }>(system, prompt);
  if (typeof data.artPrompt === 'string' && data.artPrompt.trim()) {
    return data.artPrompt.trim();
  }
  return `${name || 'Abyssal Champion'}, ${element} dark fantasy ${cardType} portrait, dramatic lighting, moody atmosphere, no text, no border`;
}

export async function analyzeForgedCard(draft: ForgeCardDraft): Promise<ForgeAnalysis> {
  const system = [
    'You are a card game balance analyst for Abyssal Legends.',
    'Respond with JSON: { "summary": string, "synergyTags": string[], "alternateArtPrompts": string[], "balanceNote": string }.',
    'Provide 3-5 uppercase synergyTags and 2 distinct alternateArtPrompts.',
  ].join(' ');

  const prompt = [
    `Analyze this ${draft.cardType ?? 'unit'} card:`,
    `Name: ${draft.name}`,
    `Element: ${draft.element}`,
    `Rarity: ${draft.rarity}`,
    `Power Cost: ${draft.power}`,
    `Attack: ${draft.attack}, Health: ${draft.health}`,
    `Effect: ${draft.effectText}`,
  ].join('\n');

  const data = await callGenerateTextJson<Partial<ForgeAnalysis>>(system, prompt);
  return {
    summary: typeof data.summary === 'string' ? data.summary : '',
    synergyTags: Array.isArray(data.synergyTags)
      ? data.synergyTags.filter((t): t is string => typeof t === 'string').slice(0, 5)
      : [],
    alternateArtPrompts: Array.isArray(data.alternateArtPrompts)
      ? data.alternateArtPrompts.filter((p): p is string => typeof p === 'string').slice(0, 3)
      : [],
    balanceNote: typeof data.balanceNote === 'string' ? data.balanceNote : '',
  };
}
