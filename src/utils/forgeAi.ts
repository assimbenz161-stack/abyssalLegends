import type { CardType, ElementType, RarityTier } from '../types/game';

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
  name: string;
  element: ElementType;
  power: number;
  attack: number;
  health: number;
  rarity: RarityTier;
  effectText: string;
  artPrompt: string;
  cardType?: CardType;
  spellSchool?: string;
}

export interface ForgeAnalysis {
  summary: string;
  synergyTags: string[];
  alternateArtPrompts: string[];
  balanceNote: string;
}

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

const ELEMENT_SYNERGIES: Record<ElementType, string[]> = {
  DARK: ['SHADOW ASSAULT', 'SOUL DRAIN', 'VOID VEIL'],
  FIRE: ['BURN SCALING', 'AGGRO PRESSURE', 'INFERNO CASCADE'],
  LIGHT: ['HOLY RETRIBUTION', 'GUARDIAN STANCE', 'AURA CLEANSING'],
  'POISON / DARK': ['TOXIN STACKS', 'CORROSION', 'VENOM MIASMA'],
  LIGHTNING: ['STORM SURGE', 'BURST DAMAGE', 'STATIC OVERLOAD'],
  FROST: ['DEEP CHILL', 'CONTROL LOCK', 'GLACIAL EMBRACE'],
  EARTH: ['TANK FRONTLINE', 'THORNS WALL', 'STONE BULWARK'],
};

/**
 * Call the backend Gemini text generation API.
 */
async function callGenerateText(system: string, prompt: string): Promise<string> {
  const res = await fetch('/api/generate-text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ system, prompt }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    text?: string;
    error?: string;
  };

  if (!res.ok || !data.text) {
    throw new Error(data.error || 'Failed to generate text from Gemini.');
  }

  return data.text;
}

/**
 * Extract JSON object from Gemini response string.
 */
function extractJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    const start = raw.indexOf('{');
    const end = raw.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(raw.slice(start, end + 1)) as T;
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Generate a complete or partial card draft for the requested fields.
 */
export async function generateForgeDraft(
  concept: string,
  fields: ForgeFieldKey[],
  cardType: 'unit' | 'spell' = 'unit'
): Promise<Partial<ForgeCardDraft>> {
  const systemPrompt = `You are an expert card designer for Abyssal Legends, a AAA dark fantasy card battler.
Return a single JSON object containing only the requested fields from this list:
${fields.join(', ')}

Field rules:
- name: string, evocative dark fantasy title (e.g. "Vesperion the Soulweaver", "Obsidian Golem")
- element: one of ["DARK", "FIRE", "LIGHT", "POISON / DARK", "LIGHTNING", "FROST", "EARTH"]
- power: integer 1 to 10 (deploy/mana cost)
- attack: integer 1 to 15 (if spell, can be 0 or direct spell damage)
- health: integer 1 to 20 (if spell, can be 0)
- rarity: one of ["COMMON", "UNCOMMON", "RARE", "EPIC", "LEGENDARY"]
- effectText: concise tactical card ability rules (e.g. "On Summon: Burn target enemy for 3 turns.")
- artPrompt: vivid descriptive prompt for painting dark fantasy character artwork`;

  const userPrompt = `Card Type: ${cardType}
Requested Fields: ${JSON.stringify(fields)}
Concept/Idea:
${concept}`;

  try {
    const text = await callGenerateText(systemPrompt, userPrompt);
    const parsed = extractJson<Record<string, unknown>>(text);
    if (parsed) {
      const draft: Partial<ForgeCardDraft> = {};
      if (fields.includes('name') && typeof parsed.name === 'string') {
        draft.name = parsed.name.trim();
      }
      if (fields.includes('element') && typeof parsed.element === 'string') {
        const el = parsed.element.toUpperCase();
        if (FORGE_ELEMENTS.includes(el as ElementType)) {
          draft.element = el as ElementType;
        }
      }
      if (fields.includes('power') && typeof parsed.power === 'number') {
        draft.power = Math.max(1, Math.min(10, Math.round(parsed.power)));
      }
      if (fields.includes('attack') && typeof parsed.attack === 'number') {
        draft.attack = Math.max(0, Math.min(20, Math.round(parsed.attack)));
      }
      if (fields.includes('health') && typeof parsed.health === 'number') {
        draft.health = Math.max(0, Math.min(30, Math.round(parsed.health)));
      }
      if (fields.includes('rarity') && typeof parsed.rarity === 'string') {
        const rar = parsed.rarity.toUpperCase();
        if (FORGE_RARITIES.includes(rar as RarityTier)) {
          draft.rarity = rar as RarityTier;
        }
      }
      if (fields.includes('effectText') && typeof parsed.effectText === 'string') {
        draft.effectText = parsed.effectText.trim();
      }
      if (fields.includes('artPrompt') && typeof parsed.artPrompt === 'string') {
        draft.artPrompt = parsed.artPrompt.trim();
      }
      return draft;
    }
  } catch (err) {
    // If backend text API is unavailable, construct flavorful fallback
    console.warn('[forgeAi] AI draft generation failed, using fallback:', err);
  }

  // Fallback heuristic generator
  const fallback: Partial<ForgeCardDraft> = {};
  const isSpell = cardType === 'spell';

  if (fields.includes('name')) {
    fallback.name = isSpell ? 'Abyssal Cataclysm' : 'Vanguard of the Abyss';
  }
  if (fields.includes('element')) {
    fallback.element = 'DARK';
  }
  if (fields.includes('power')) {
    fallback.power = isSpell ? 3 : 4;
  }
  if (fields.includes('attack')) {
    fallback.attack = isSpell ? 4 : 5;
  }
  if (fields.includes('health')) {
    fallback.health = isSpell ? 0 : 6;
  }
  if (fields.includes('rarity')) {
    fallback.rarity = 'RARE';
  }
  if (fields.includes('effectText')) {
    fallback.effectText = isSpell
      ? 'Deal 4 Dark damage to target enemy unit and weaken its attack by 2.'
      : 'On Summon: Deal 2 Dark damage to adjacent enemies and grant 1 Armor to self.';
  }
  if (fields.includes('artPrompt')) {
    fallback.artPrompt = `${fallback.name || 'Abyssal Warrior'}, dark fantasy digital painting, dramatic cinematic lighting`;
  }

  return fallback;
}

/**
 * Generate a detailed image generation prompt from card attributes.
 */
export async function generateForgeArtPrompt(
  name: string,
  element: ElementType | string,
  effectText: string,
  cardType: 'unit' | 'spell' = 'unit'
): Promise<string> {
  const systemPrompt = `You are a visual director for AAA dark fantasy games. Create a single concise art prompt (1-2 sentences) for an image generator (like Imagen / Midjourney) portraying this card without borders or text.`;
  const userPrompt = `Card Name: ${name}
Element: ${element}
Type: ${cardType}
Effect/Flavor: ${effectText}`;

  try {
    const text = await callGenerateText(systemPrompt, userPrompt);
    const parsed = extractJson<{ prompt?: string }>(text);
    if (parsed?.prompt) {
      return parsed.prompt.trim();
    }
    if (text && text.trim().length > 10) {
      return text.trim();
    }
  } catch {
    // Ignore and fallback below
  }

  return `Majestic ${element.toLowerCase()} ${cardType === 'spell' ? 'magic incantation' : 'warrior hero'}, ${name}, AAA dark fantasy concept art, dynamic cinematic lighting, rich brushwork`;
}

/**
 * Analyze a card's strategic strengths, synergies, and balance.
 */
export async function analyzeForgedCard(draft: ForgeCardDraft): Promise<ForgeAnalysis> {
  const systemPrompt = `You are a grandmaster game balance designer for a dark fantasy card battler.
Given a card draft, return a JSON object with:
{
  "summary": "1-2 sentence overview of tactical combat role",
  "synergyTags": ["TAG 1", "TAG 2", "TAG 3"],
  "alternateArtPrompts": ["Art concept 1", "Art concept 2"],
  "balanceNote": "Evaluation of cost vs stats & effect"
}`;

  const userPrompt = JSON.stringify(draft);

  try {
    const text = await callGenerateText(systemPrompt, userPrompt);
    const parsed = extractJson<ForgeAnalysis>(text);
    if (parsed && parsed.summary && Array.isArray(parsed.synergyTags)) {
      return {
        summary: parsed.summary,
        synergyTags: parsed.synergyTags.slice(0, 5),
        alternateArtPrompts: Array.isArray(parsed.alternateArtPrompts)
          ? parsed.alternateArtPrompts.slice(0, 3)
          : [],
        balanceNote: parsed.balanceNote || `Power ${draft.power} provides good balance for this card's stats.`,
      };
    }
  } catch {
    // Ignore and fallback
  }

  const tags = [...(ELEMENT_SYNERGIES[draft.element] || ['BATTLEGROUND PRESSURE'])];
  if (draft.rarity === 'LEGENDARY') tags.push('APEX THREAT');
  if (draft.rarity === 'COMMON') tags.push('SWARM FILLER');

  return {
    summary: `${draft.name} is a ${draft.rarity} ${draft.element} combatant forged for tactical front line dominance.`,
    synergyTags: tags.slice(0, 5),
    alternateArtPrompts: [
      `${draft.name}, dramatic alternate combat stance amid obsidian runes, cinematic dark fantasy painting, no text`,
      `${draft.name}, channeling deep elemental energy on a misty cliff, AAA dark fantasy concept art, no text`,
    ],
    balanceNote: `Power ${draft.power} aligns with ${draft.rarity} tier curve; ATK ${draft.attack} / HP ${draft.health} provides stable board presence.`,
  };
}
