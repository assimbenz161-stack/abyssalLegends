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

async function callGenerateText(system: string, prompt: string): Promise<string> {
  const res = await fetch('/api/generate-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system, prompt }),
  });
  const data = (await res.json().catch(() => ({}))) as { text?: string; error?: string };
  if (!res.ok || !data.text) {
    throw new Error(data.error || 'Failed to generate card text via Gemini API.');
  }
  return data.text;
}

function parseJsonObject(raw: string): Record<string, unknown> {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate) as Record<string, unknown>;
}

export async function generateForgeDraft(
  concept: string,
  fields: ForgeFieldKey[],
  cardType: CardType = 'unit'
): Promise<Partial<ForgeCardDraft>> {
  const system =
    'You are a dark fantasy trading card game designer for Abyssal Legends. Return ONLY a valid JSON object containing the requested fields. Valid elements: "DARK", "FIRE", "LIGHT", "POISON / DARK", "LIGHTNING", "FROST", "EARTH". Valid rarities: "COMMON", "RARE", "EPIC", "LEGENDARY". power is integer 1-10, attack is integer 0-20, health is integer 1-30.';
  const prompt = `Card type: ${cardType}. Concept:\n${concept}\n\nGenerate JSON with ONLY these keys: ${fields.join(', ')}.`;
  const text = await callGenerateText(system, prompt);
  const parsed = parseJsonObject(text);
  const out: Partial<ForgeCardDraft> = {};

  for (const field of fields) {
    const val = parsed[field];
    if (val === undefined || val === null) continue;
    if (field === 'name' && typeof val === 'string') out.name = val.trim();
    if (field === 'effectText' && typeof val === 'string') out.effectText = val.trim();
    if (field === 'artPrompt' && typeof val === 'string') out.artPrompt = val.trim();
    if (field === 'element' && typeof val === 'string') {
      const upper = val.trim().toUpperCase() as ElementType;
      if (FORGE_ELEMENTS.includes(upper)) out.element = upper;
    }
    if (field === 'rarity' && typeof val === 'string') {
      const upper = val.trim().toUpperCase() as RarityTier;
      if (FORGE_RARITIES.includes(upper)) out.rarity = upper;
    }
    if (field === 'power' && Number.isFinite(Number(val))) {
      out.power = Math.max(1, Math.min(10, Math.round(Number(val))));
    }
    if (field === 'attack' && Number.isFinite(Number(val))) {
      out.attack = Math.max(0, Math.min(99, Math.round(Number(val))));
    }
    if (field === 'health' && Number.isFinite(Number(val))) {
      out.health = Math.max(1, Math.min(99, Math.round(Number(val))));
    }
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
    'You write vivid dark fantasy digital painting prompts for trading card art. Return JSON: { "artPrompt": "..." }. No text, no borders, no watermark instructions included.';
  const prompt = `Create a portrait art prompt for a ${cardType} card named "${name || 'Unnamed Legend'}" (${element}). Effect: "${effectText || 'Dark fantasy champion'}".`;
  const text = await callGenerateText(system, prompt);
  const parsed = parseJsonObject(text);
  if (typeof parsed.artPrompt === 'string' && parsed.artPrompt.trim().length > 4) {
    return parsed.artPrompt.trim();
  }
  return `${name || 'Dark Fantasy Champion'}, ${element} elemental portrait, dramatic rim lighting, obsidian ruins, painterly style, no text, no border`;
}

export async function analyzeForgedCard(draft: ForgeCardDraft): Promise<ForgeAnalysis> {
  const system =
    'You are a trading card balance analyst. Return ONLY JSON with keys: "summary" (string), "synergyTags" (array of 2-5 short uppercase tags), "alternateArtPrompts" (array of 2 dark fantasy art prompt strings), "balanceNote" (string).';
  const prompt = `Analyze this card:\n${JSON.stringify(draft)}`;
  const text = await callGenerateText(system, prompt);
  const parsed = parseJsonObject(text);
  return {
    summary:
      typeof parsed.summary === 'string'
        ? parsed.summary
        : `${draft.name} is a ${draft.rarity} ${draft.element} card.`,
    synergyTags: Array.isArray(parsed.synergyTags)
      ? parsed.synergyTags.filter((t): t is string => typeof t === 'string').slice(0, 5)
      : [draft.element],
    alternateArtPrompts: Array.isArray(parsed.alternateArtPrompts)
      ? parsed.alternateArtPrompts
          .filter((t): t is string => typeof t === 'string')
          .slice(0, 3)
      : [
          `${draft.name}, ${draft.element} champion in an alternate battle stance, dark fantasy painting, no text`,
          `${draft.name}, ${draft.element} hero channeling arcane power, dramatic lighting, no text`,
        ],
    balanceNote:
      typeof parsed.balanceNote === 'string'
        ? parsed.balanceNote
        : `Power ${draft.power} with ${draft.attack}/${draft.health} stats.`,
  };
}
